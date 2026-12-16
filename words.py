"""Build the table that lets the photographs answer a word.

Two models give every print an opinion about every word. CLIP looks at the
photograph. BGE reads the museum's title for it. A print is only as convinced as
the less convinced of the two, and only sure when its title names the thing too.

Usage: python words.py installation.zip CLIP_DIR BGE_DIR dino-full.npy
CLIP_DIR holds openai/clip-vit-base-patch32, BGE_DIR holds BAAI/bge-small-en-v1.5.
dino-full.npy comes from embed_images.py. Nothing is downloaded, and no model
reaches the browser. The museum reads site/words.bin.
"""
import argparse
from hashlib import sha256
import json
from pathlib import Path
import re
import struct
from zipfile import ZipFile

import numpy as np

SITE = Path(__file__).resolve().parent / 'site'
HASHES = {
    'pytorch_model.bin': 'a63082132ba4f97a80bea76823f544493bffa8082296d62d71581a4feff1576f',
    'model.safetensors': '3c9f31665447c8911517620762200d2245a2518d6e7208acc78cd9db317e21ad',
}
LIKE, FLOOR = 8, .5        # lookalikes per print, and the DINOv2 cosine where they start to count
EYE, TITLE = 64, 40        # columns kept of each opinion matrix
# Logistic weights for the weaker opinion, for a title that names the thing, and
# the offset. Fitted on the 1,056 pairs under fit in site/judged.json and not changed since.
WEIGHTS = (1.142, 3.239, -2.718)
# Two models can share a mistake. Their agreement alone stops here, at a chance of .89.
ALONE = 2.1

# What a title says is in the picture. Viewpoints, errands and place names go,
# and the two ships lose names that a text model takes for a bird and a country.
SHOWN = (
    (r"^From Eagle's window at Tranquility Base, ?", 'Through a window: '),
    (r'^A view from Columbia in lunar orbit', 'The surface of the Moon from lunar orbit'),
    (r'^Looking west from lunar orbit|^Lunar terrain to the north', 'The surface of the Moon from lunar orbit'),
    (r'viewed from Columbia', 'on the Moon'),
    (r', seen from (Columbia|Eagle|the lunar module)', ''),
    (r' seen from (inside )?(Eagle|the lunar module)', ''),
    (r' (from|aboard|from aboard) (inside )?Eagle$', ''),
    (r' after the burn for Earth', ' on the Moon'),
    (r' as Columbia reaches the Pacific', ' above a capsule in the Pacific Ocean'),
    (r'^Lunar soil before a boot touched it', 'Lunar soil'),
    (r'^An airborne tracking camera follows the bright plume of Apollo 11', 'The bright plume of the Saturn V rocket'),
    (r'passes the tower camera', 'rises'),
    (r'past the camera', ''),
    (r'Apollo 11 pulls away', 'the rocket pulls away'),
    (r'the tip of Apollo 11', 'the tip of the rocket'),
    (r'behind Apollo 11', ''),
    (r'\bEagle\b', 'the lunar module'),
    (r'\bColumbia\b', 'the command module'))

# A shadow, a destination or a view out of the window is not the thing itself.
CREW = "astronaut(?!'s shadow)|crew|aldrin|armstrong"
FOLK = CREW + '|director|controllers|engineers|david scott'
LANDER = (r"^(?!the shadows|.*(?:through a window of|module's window|module descent)).*"
          r"(?:(?<!shadow of the )(?<!beside the )(?<!near the )(?<!past the )(?<!around the )"
          r"(?:lunar module|lander)(?!'s shadow| cast)|ascent stage|descent engine)")
COMMAND = '(?<!returns to the )command module'
LAUNCH = 'saturn v|tip of the rocket|pad 39a|plume of|the rocket pulls'
SCREENS = 'screen above|wall display|wide view across|clifford'
TOOLS = 'seismic|seismometer|instruments|reflector|collector|experiment'
# Words for things the titles already name. Written by hand from the 422 titles,
# and each pattern read against every title it matches.
ALSO = {
    'man men person people human humans someone somebody': FOLK,
    'astronaut astronauts spaceman explorer crew': CREW,
    'spacecraft spaceship ship craft vehicle': LANDER + '|command module|spacecraft thruster|saturn|the rocket|capsule|interior of the spacecraft|inside the spacecraft',
    'lander lem machine': LANDER,
    'module': LANDER + '|' + COMMAND,
    'capsule': 'capsule|' + COMMAND,
    'rocket': LAUNCH,
    'launch liftoff takeoff': LAUNCH,
    'fire flame flames smoke exhaust steam vapor': LAUNCH,
    'footprint footprints footstep footsteps step steps track tracks': 'boot print',
    'boot boots shoe shoes': "astronaut's boot",
    'leg legs foot feet strut struts': r'(?<!shadow of a )landing (strut|gear|pad)|leg of|foot of|strut of',
    'landing': r'(?<!shadow of a )landing (strut|gear|pad)',
    'ladder stairs': 'ladder',
    'plaque sign inscription': 'plaque',
    'flag flags': '^(?!the shadows).*flag',
    'camera cameras': 'television camera',
    'television': 'television camera|screen|wall display',
    'tv': 'screen|wall display',
    'rock rocks stone stones pebble': r'rocks?\b|stones?\b',
    'dust soil dirt ground powder': r'soil|dust|\bground|powder',
    'sand': 'soil|dust|powder',
    'land landscape terrain surface': r'surface|landing site|terrain|plain|\bground',
    'crater craters hole holes pit': 'crater|pits',
    'hill hills ridge ridges mountain mountains': 'ridges',
    'moon lunar luna': r'(?<!way to the )(?<!flight from the )(?<!work on the )\bmoon\b|lunar (surface|crater|horizon|plain|terrain)|sea of tranquility',
    'earth planet world globe': r'\bearth\b|africa|clouds',
    'cloud clouds weather': 'clouds',
    'africa continent': 'africa',
    'arabia': 'arab',
    'ocean sea water waves': 'ocean|pacific|white water|mediterranean|upside down',
    'splash splashdown': 'white water',
    'parachute parachutes': 'parachutes',
    'helicopter': 'helicopter',
    'sun': 'sunlight flares|corona',
    'sunlight sunshine': 'sunlight|sunlit',
    'light lights': 'light and shadow|sunlight|sunlit|day and night sides|bright plume',
    'sky': 'dark sky|earth in the sky|florida coast|helicopter|horizon',
    'helmet visor': 'helmet|visor',
    'reflection reflections': 'reflected|reflections in',
    'computer computers monitor monitors screen screens': SCREENS,
    'console consoles desk': SCREENS + '|headsets and consoles',
    'controls': SCREENS + '|headsets and consoles|panels',
    'office room': 'mission control|firing room|consoles|wall display',
    'headset headsets headphones': 'headsets|david scott|director',
    'cabin cockpit inside interior': r'(?<!dark )interior|inside (the|the lunar module) (spacecraft|with the crew)|in the cabin|command module$',
    'panel panels switch switches button buttons': 'panels|(?<!dark )interior of the spacecraft',
    'glass': 'glass glints',
    'engine engines nozzle': r'\bengine\b|thruster nozzle|thrusters?\b',
    'thruster thrusters': 'thruster',
    'experiment experiments science': TOOLS,
    'instrument instruments': TOOLS + '|panels',
    'equipment': TOOLS + '|equipment',
    'seismometer': 'seismometer|seismic',
    'reflector': 'laser reflector|, the reflector',
    'day night': 'day and night',
    'circle circles round sphere ball disk disc': r'\bdisk\b|earth from space',
    'aircraft': 'helicopter',
    'airplane plane jet': '(?!)',
    'face faces portrait portraits': 'neil armstrong|aldrin in the cabin|david scott|director|with the crew|crew member',
    'work working': 'at work|setting up|carrying|placing|controllers',
    'moonwalk walk walking': 'astronaut (with|carrying|at work|on the moon|beside|and)|aldrin on the moon|setting up',
    'climb climbing climbs': 'descends the ladder|climbs',
    'crowd': 'firing room|wide view across',
    'photographer photographers': 'photographer reflected',
}
ALSO = {word: re.compile(pattern, re.I) for words, pattern in ALSO.items() for word in words.split()}
ALSO |= {'american flag': ALSO['flag'], 'moon rock': ALSO['rock'], 'boot print': ALSO['footprint'],
         'lunar module': ALSO['lander'], 'command module': re.compile(COMMAND, re.I)}
# Titles use these words for something the photograph does not show: Tranquility Base,
# a view from the launch tower, a tracking aircraft, the firing room.
UNSEEN = set('base bases tower towers watches firing flats gears tracking command lens'.split()) | {'launch tower'}
# Names answer only from titles. No model is asked to recognise anyone.
NAMES = {'collins': 'collins', 'michael': 'collins', 'buzz': 'aldrin', 'aldrin': 'aldrin', 'neil': 'armstrong', 'armstrong': 'armstrong', 'scott': 'david scott',
         'charlesworth': 'charlesworth', 'houston': 'houston|mission control', 'florida': 'florida|pad 39a|firing room',
         'kennedy': 'kennedy|pad 39a|launch tower', 'pacific': 'pacific|helicopter', 'saturn': 'saturn|launch tower|pad 39a',
         'eagle': LANDER, 'columbia': r'command module(?! with earth)|helicopter',
         'tranquility': 'tranquility', 'indian': 'indian ocean', 'arabian': 'arabian', 'apollo': 'saturn v|the rocket|pad 39a'}
# People and things a visitor may well ask for. If no title has them, the room says so.
NAMES |= {w: w for w in 'kranz cronkite nixon kubrick gagarin laika snoopy hamilton glenn hasselblad walter'.split()}
# A colour needs no opinion. It is the share of the picture between two hues, with
# limits on saturation and brightness. Then the share that counts as even odds, and
# how sharply the odds change around it.
COLOURS = {
    'red': (344, 16, .42, 1, .25, 1, .0015, 1.5), 'orange': (16, 36, .5, 1, .4, 1, .03, 1.5), 'brown': (12, 42, .3, 1, .12, .5, .2, 1.5),
    'yellow': (42, 68, .35, 1, .5, 1, .03, 1.5), 'gold golden': (18, 50, .45, 1, .35, 1, .006, 1.5), 'green': (75, 165, .25, 1, .15, 1, .08, 1.5),
    'teal cyan turquoise': (165, 195, .25, 1, .15, 1, .15, 1.5), 'blue': (195, 260, .22, 1, .25, 1, .03, 1.5),
    'purple violet': (260, 310, .2, 1, .2, 1, .05, 1.5), 'pink': (310, 344, .15, 1, .5, 1, .05, 1.5),
    'black': (0, 360, 0, 1, 0, .09, .4, 4), 'white': (0, 360, 0, .15, .88, 1, .08, 1.5), 'grey gray': (0, 360, 0, .14, .2, .85, .55, 5),
    'dark': (0, 360, 0, 1, 0, .16, .6, 5), 'bright': (0, 360, 0, 1, .7, 1, .4, 4),
}
# Prints where somebody could be recognised. These, and any print whose title names
# or shows a person, answer only to their titles and to the words marked + below.
SOMEONE = re.compile(r"aldrin|armstrong|scott|director|crew|astronaut(?!'s| descends)", re.I)
FACES = {'AS11-36-' + n for n in '5291 5292 5388 5390 5391 5393 5396 5397'.split()} | {
    'AS11-37-' + n for n in '5528 5529 5530 5531 5532 5533 5534'.split()} | {
    'S69-' + n for n in '39370 39590 39593 39600 39601 40595'.split()}
# Words that vouch for the landing or question it. Looking alike can settle neither,
# so the photographs decline both rather than lend a likeness as evidence.
CLAIMS = '''fake fakes faked faking hoax hoaxes fraud fraudulent conspiracy conspiracies false falsely lie lied lies
lying liar liars sham staged staging forged forgery counterfeit fictional fiction alleged allegedly
allegations studio studios pretend pretending pretends parody prank pranks untrue bogus phony nonsense real
really realistic genuine genuinely authentic legitimate proof prove proved proves proven truth truths true
truly fact facts evidence reality actual actually debunk myth myths hollywood movie movies film films filmed
filming acted actor actors acting scripted controversy suspect suspected suspects convincing confirmed
confirms unverified verified verify deny denied denies trick tricks tricked hack hacked hacker hacking hacks
deceive deception misleading rumor rumors rumour rumours cover-up illusion illusions'''.split()
PHRASES = '''solar wind;lunar module;command module;mission control;space suit;boot print;moon rock;full moon;crescent earth;
first step;far side;outer space;empty space;deep space;night side;american flag;landing site;launch tower;
control room;television camera;space station;black hole;shooting star;milky way;long shadow;window frame'''.replace('\n', '').split(';')
LEFT_OUT = set('''the and for with from this that into over under above below near past after before during while where when
its his her their out off down way upon among between beyond toward against along across around behind beside directly itself
used seen looks looking viewed view still very used part left right upper lower north south east west northwest southwest southeast
area side site through visible setting placing carrying works work watch appear appears'''.split())


def digest(path):
    h = sha256()
    with path.open('rb') as stream:
        for block in iter(lambda: stream.read(1 << 22), b''):
            h.update(block)
    return h.hexdigest()


def collection(path):
    """The photographs in the order they hang, and that order."""
    known = {key: sha for sha, key in (line.split() for line in (SITE/'SHA256SUMS').read_text().splitlines())}
    if digest(path) != known['installation.zip']:
        raise ValueError('Check SHA-256 of installation.zip')
    with ZipFile(path) as z:
        rows = json.loads(z.read('plates.json'))['rows']
    order = json.loads((SITE/'gallery.json').read_bytes())['order']
    return [rows[i] for i in order], order


def hang(rows):
    """A table made for one hang must never answer for another."""
    return sha256('\n'.join(r['frame'] for r in rows).encode()).hexdigest()


def shown(title):
    title = title.replace('’', "'").split(' · ')[0]
    for pattern, text in SHOWN:
        title = re.sub(pattern, text, title)
    return title


def said(word, titles):
    """Indices of the titles that say this thing is in the picture."""
    if word in UNSEEN:
        return []
    pattern = ALSO.get(word)
    if pattern is None:
        base = word[:-1] if word.endswith('s') and not word.endswith('ss') else word
        pattern = re.compile(r'\b' + re.escape(base) + r'(e?s)?\b', re.I)
    return [i for i, title in enumerate(titles) if pattern.search(title)]


def named(rows, titles, title, words):
    result = {}
    for word, pattern in NAMES.items():
        r = re.compile(pattern, re.I)
        result[word] = [i for i in range(len(rows)) if r.search(titles[title[i]])]
    for i, row in enumerate(rows):
        for token in set(re.findall(r"[a-z']{4,}", ' '.join(row['label'].lower().split(' · ')[1:]))):
            token = token.replace("'", '')
            if token not in words and token not in LEFT_OUT and token not in NAMES:
                result.setdefault(token, []).append(i)
    return result


def vocabulary():
    """One word or phrase a line. A question mark follows words nobody can point at.
    A plus sign follows the neutral or kind words that may call up somebody's portrait."""
    lines = (SITE/'vocabulary.txt').read_text().splitlines()
    words = [line.rstrip(' ?+') for line in lines]
    if len(set(words)) != len(words) or '' in words:
        raise ValueError('Repeated or empty line in vocabulary.txt')
    if set(words) & set(CLAIMS):
        raise ValueError('No model can judge these: ' + ', '.join(sorted(set(words) & set(CLAIMS))))
    return words, [line[len(word):] for line, word in zip(lines, words)]


def unit(x):
    return x / np.linalg.norm(x, axis=1, keepdims=True)


def colours(archive, rows):
    """How much of each photograph, inside its border, is each colour."""
    from io import BytesIO
    from PIL import Image
    table = np.zeros((len(COLOURS), len(rows)))
    with ZipFile(archive) as z:
        for i, row in enumerate(rows):
            picture = Image.open(BytesIO(z.read('media/'+row['src']))).convert('RGB')
            w, h = picture.size
            picture = picture.crop((w//12, h//12, w-w//12, h-h//12)).resize((320, 320), Image.Resampling.BOX)
            hue, saturation, value = np.asarray(picture.convert('HSV'), float).reshape(-1, 3).T/255
            for j, (a, b, s0, s1, v0, v1, even, power) in enumerate(COLOURS.values()):
                turn = (hue*360-a) % 360 <= (b-a) % 360 if (a, b) != (0, 360) else True
                share = np.mean(turn & (saturation >= s0) & (saturation <= s1) & (value >= v0) & (value <= v1))
                table[j, i] = 1/(1+(even/max(share, 1e-6))**power)
    return table


def lookalikes(dino):
    """Each print asks its eight nearest neighbours. Weight grows with real resemblance."""
    s = dino @ dino.T
    np.fill_diagonal(s, -9)
    near = np.argsort(-s, axis=1, kind='stable')[:, :LIKE]
    weight = np.clip((np.take_along_axis(s, near, 1) - FLOOR)/(1-FLOOR), 0, 1)
    return near, weight


def pack(opinion, columns):
    """Opinions minus their rounding error: int8 factors and one scale per column."""
    u, s, v = np.linalg.svd(opinion, full_matrices=False)
    a, b = u[:, :columns]*np.sqrt(s[:columns]), v[:columns].T*np.sqrt(s[:columns])
    p, q = np.abs(a).max(0)/127, np.abs(b).max(0)/127
    return np.round(a/p).astype(np.int8), np.round(b/q).astype(np.int8), (p*q).astype(np.float32)


def write(path, head, arrays):
    body, layout = b'', {}
    for name, value in arrays.items():
        body += b'\0' * (-len(body) % 4)
        layout[name] = [value.dtype.name, len(body), list(value.shape)]
        body += value.tobytes()
    text = json.dumps(dict(head, arrays=layout), ensure_ascii=False, sort_keys=True, separators=(',', ':')).encode()
    text += b' ' * (-(len(text)+8) % 4)
    path.write_bytes(b'WORD' + struct.pack('<I', len(text)) + text + body)


def read(path):
    raw = path.read_bytes()
    if raw[:4] != b'WORD':
        raise ValueError('Expected a word table')
    size = struct.unpack('<I', raw[4:8])[0]
    head = json.loads(raw[8:8+size])
    return head, {name: np.frombuffer(raw, kind, int(np.prod(shape)), 8+size+start).reshape(shape)
                  for name, (kind, start, shape) in head['arrays'].items()}


def settle(opinion, near, weight, trust=2., rounds=12):
    """Every print moves toward what its lookalikes think, and keeps its own opinion too."""
    b, total = opinion.copy(), 1 + trust*weight.sum(1)
    for _ in range(rounds):
        b = (opinion + trust*(weight*b[near]).sum(1))/total
    return b


def chance(head, table, word):
    """The same calculation as walk/words.js, for checking the shipped table."""
    w = head['words'].split('\n').index(word)
    if word in head['colours']:
        p = table['colour'][head['colours'][word]]/255
        p[head['people']] = 0
        return p
    eye = table['eyePrint'].astype(float) @ (table['eyeWord'][w]*table['eyeScale'])
    title = (table['titleText'].astype(float) @ (table['titleWord'][w]*table['titleScale']))[table['title']]
    near, weight = table['near'].astype(int), table['weight']/255
    fact = np.isin(table['title'], head['said'].get(word, []))
    a, b, c = head['weights']
    x = a*np.minimum(settle(eye, near, weight), settle(title, near, weight)) + c
    x = np.where(fact, x + b, np.where(x > 0, head['alone']*np.tanh(x/head['alone']), x))
    p = 1/(1+np.exp(-x))
    if not table['mark'][w] & 1:
        shut = np.zeros(len(p), bool)
        shut[head['people']] = True
        p[shut & ~fact] = 0
    return p


def opinions(args, rows, words, titles):
    """Run both models. Standardise each print against a fixed bank of ordinary words."""
    import torch
    from io import BytesIO
    from PIL import Image
    from transformers import AutoModel, AutoTokenizer, CLIPImageProcessor, CLIPModel, CLIPTokenizer
    for path in (args.clip/'pytorch_model.bin', args.bge/'model.safetensors'):
        if digest(path) != HASHES[path.name]:
            raise ValueError('Check SHA-256 of ' + path.name)
    clip, tokens = CLIPModel.from_pretrained(args.clip).eval().to(args.device), CLIPTokenizer.from_pretrained(args.clip)
    prepare = CLIPImageProcessor.from_pretrained(args.clip)
    bge, reader = AutoModel.from_pretrained(args.bge).eval().to(args.device), AutoTokenizer.from_pretrained(args.bge)

    def batches(items, run, size=256):
        with torch.no_grad():
            return unit(np.vstack([run(items[i:i+size]).float().cpu().numpy() for i in range(0, len(items), size)]))

    def spoken(batch):
        return clip.get_text_features(**tokens(batch, return_tensors='pt', padding=True).to(args.device))

    def printed(batch):
        return bge(**reader(batch, return_tensors='pt', padding=True, truncation=True).to(args.device)).last_hidden_state[:, 0]

    with ZipFile(args.archive) as z:
        def seen(batch):
            pictures = [Image.open(BytesIO(z.read('media/'+r['src']))).convert('RGB') for r in batch]
            return clip.get_image_features(prepare(pictures, return_tensors='pt')['pixel_values'].to(args.device))
        image = batches(rows, seen, 32)
    word = unit(sum(batches([t.format(w) for w in words], spoken)
                    for t in ('a photo of {}', '{}', 'a black and white photo of {}')))
    meaning, text = batches(['a photograph of ' + w for w in words], printed), batches(titles, printed)
    bank = np.arange(0, args.bank, 5)
    eye, read_ = image @ word.T, text @ meaning.T
    return [(m - m[:, bank].mean(1, keepdims=True))/m[:, bank].std(1, keepdims=True) for m in (eye, read_)]


def main():
    cli = argparse.ArgumentParser(description=__doc__)
    for name in ('archive', 'clip', 'bge', 'dino'):
        cli.add_argument(name, type=Path)
    cli.add_argument('--device', choices=['cpu', 'mps', 'cuda'], default='cpu')
    cli.add_argument('--output', type=Path, default=SITE/'words.bin')
    args = cli.parse_args()
    rows, order = collection(args.archive)
    words, marks = vocabulary()
    args.bank = len(words)
    titles = sorted({shown(r['label']) for r in rows})
    title = np.array([titles.index(shown(r['label'])) for r in rows], np.uint8)
    # A title that says "the far side" proves nothing about far.
    facts = {w: hit for w, m in zip(words, marks) if '?' not in m and (hit := said(w, titles))}
    eye, text = opinions(args, rows, words, titles)
    dino = unit(np.load(args.dino, allow_pickle=False).astype(np.float64)[order])
    near, weight = lookalikes(dino)
    a, b, s = pack(eye, EYE)
    c, d, t = pack(text, TITLE)
    head = dict(version=1, frames=hang(rows), words='\n'.join(words), weights=WEIGHTS, alone=ALONE, said=facts,
                colours={w: j for j, names in enumerate(COLOURS) for w in names.split()},
                named=named(rows, titles, title, set(words)), claims=CLAIMS,
                people=[i for i, r in enumerate(rows) if r['frame'] in FACES or SOMEONE.search(titles[title[i]])],
                models=dict(picture='openai/clip-vit-base-patch32', title='BAAI/bge-small-en-v1.5', likeness='facebook/dinov2-small'))
    if not FACES <= {r['frame'] for r in rows} or len(titles) > 256:
        raise ValueError('Check the titles and the portraits')
    write(args.output, head, dict(
        mark=np.array([2*('?' in m) + ('+' in m) for m in marks], np.uint8), title=title,
        colour=np.round(255*colours(args.archive, rows)).astype(np.uint8),
        near=near.astype(np.uint16), weight=np.round(255*weight).astype(np.uint8),
        eyePrint=a, eyeWord=b, eyeScale=s, titleText=c, titleWord=d, titleScale=t))
    print(args.output.name, args.output.stat().st_size, 'bytes', digest(args.output))


if __name__ == '__main__':
    main()
