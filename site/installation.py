"""Build the complete walk from its pinned source and the published installation pack."""
from gzip import compress
from hashlib import sha256
from pathlib import Path
from urllib.request import urlopen
from tempfile import TemporaryFile
from zipfile import ZipFile
import json
import os
import posixpath
import re

from gallery_install import apply

SITE = Path(__file__).resolve().parent
ROOT = SITE.parent
CHECKSUMS = {key: sha for sha, key in (line.split() for line in (SITE/'SHA256SUMS').read_text().splitlines())}
SHA = CHECKSUMS['installation.zip']
ARCHIVE_BYTES = 485_778_125
URL = 'https://huggingface.co/datasets/MuratcanKoylan/soundings-apollo-11/resolve/24258a69ae873321d53519ac78b3b43add3fc1ee/installation.zip'


def records():
    path = os.environ.get('SOUNDINGS_ARCHIVE')
    with (open(path, 'rb') if path else TemporaryFile()) as stream:
        if not path:
            print('Downloading the 486 MB museum archive. Set SOUNDINGS_ARCHIVE to reuse a local copy.', flush=True)
            with urlopen(URL, timeout=180) as response:
                for block in iter(lambda: response.read(1 << 20), b''):
                    if stream.tell() + len(block) > ARCHIVE_BYTES:
                        raise ValueError('Installation download exceeds its verified size')
                    stream.write(block)
            stream.seek(0)
        sha = sha256()
        for block in iter(lambda: stream.read(1 << 20), b''):
            sha.update(block)
        if sha.hexdigest() != SHA:
            raise ValueError('Wrong installation archive. Check the SHA-256 in site/SHA256SUMS.')
        with ZipFile(stream) as z:
            data = {}
            for key in z.namelist():
                if key in data or key.startswith('/') or '..' in key or not re.fullmatch('[A-Za-z0-9_./-]+', key):
                    raise ValueError('Unexpected museum path')
                data[key] = z.read(key)
            return data


def change(source, before, after):
    if source.count(before) != 1:
        raise ValueError('Review the installed client near ' + before[:55])
    return source.replace(before, after)


def entry(source):
    # The static site uses explicit module URLs. All navigation stays under
    # the same project prefix, including illustrated notes in the pause menu.
    source = re.sub('<script type="importmap">.*?</script>', '<link rel="icon" href="../mark.svg">', source)
    source = source.replace('/paper/#', './illustrations/#').replace('href="/tranquility/"', 'href="../tranquility/"')
    source = change(source, 'id="pause-title" tabindex="-1" autofocus>Soundings',
                    'id="pause-title" tabindex="-1" autofocus>Paused')
    source = change(source, '<p class="figures">Infographics',
                    '<p class="figures"><a href="../">Project</a> · '
                    '<a href="../paper/" target="_blank" rel="noopener">Paper</a> · '
                    '<a href="../tranquility/" target="_blank" rel="noopener">Map of the walk on the Moon</a> · '
                    '<a href="../credits/" target="_blank" rel="noopener">What is real here</a></p>\n'
                    '<p class="figures">Original study')
    source = source.replace(' Hold V to speak in the original rooms.', '')
    source = change(source, 'The V shortcut records on this computer only while held, for up to seven seconds.',
                    'Outside Investigations, hold V for up to seven seconds if your browser supports on-device English recognition. '
                    'The V shortcut and typed questions stay on this device.')
    source = change(source, '<a href="./">Retry</a>',
                    '<a href="./">Retry</a><a href="../#tour">Watch the film</a>')
    # The first picture waits for no file but the photographs themselves.
    source = change(source, ' src="./cloud.js"></script>', '>\n' + (ROOT/'walk/cloud.js').read_text(encoding='utf-8') + '</script>')
    return change(source, '<script type="module" src="./walk.js"></script>', '<script type="module">\n' +
                  (SITE/'start.js').read_text(encoding='utf-8') + "start(() => import('./walk.js'))\n</script>")


def module(name, source, parts):
    up = '../' * name.count('/')
    parent, local = up + '../', up or './'
    source = source.replace("from 'three'", f"from '{parent}vendor/three.module.js'")
    source = source.replace("from 'three/addons/geometries/", f"from '{parent}vendor/")
    if name == 'address.js':
        return (SITE/'browser-address.js').read_text(encoding='utf-8')
    if 'fetch(' in source:
        source = f"import {{archiveFetch as fetch}} from '{local}archive.js'\n" + source
    # A photograph has both a catalogue ID and a display index. Resolve the
    # index for the wall texture and the source link to the same file.
    if name == 'lab/stage.js':
        source = change(source, "checked('/walk/lab'+path,hashes[path])",
                        "checked(path.startsWith('/scan/') ? scanPath(parseInt(path.slice(6),10)) : '/walk/lab'+path,hashes[path])")
        source += '\nconst scans=' + json.dumps(parts['scans']) + '\n'
        source += "export const scanPath = ix => './media/' + scans[ix]\n"
    if name == 'museum.js':
        source = change(source, "link.href='/paper/#'", "link.href='./illustrations/#'")
        source = change(source, "'./lab/scan/'+ix+'.jpg'", "scanPath(ix)")
        source = "import {scanPath} from './lab/stage.js'\n" + source
    if name == 'repeat.js':
        source = change(source, 'const index={} // Use the standard video fallback without the private MP4 index.',
                        'const index=' + json.dumps(parts['table'], separators=(',', ':')))
    if name == 'example.js':
        source = 'export const example=' + json.dumps(parts['example']) + '\n'
    if name == 'finish.js':
        direct, bounce = parts['curves']
        code = '''  const apply=(texture,width,s)=>{
    const a=texture.image.data
    const values=atob(s)
    for(let k=0;k<values.length;k++)a[4*(k%width+Math.floor(k/width)*1024)+3]=values.charCodeAt(k)
    texture.needsUpdate=true
  }
'''
        code += f'  apply(media.direct,65,{json.dumps(direct)})\n  apply(media.bounce,97,{json.dumps(bounce)})\n'
        source = change(source, '  const recipes=', code+'  const recipes=')
    return source


def together(data):
    """Write into the page and into its script that they belong together. The end of walk.js looks at it."""
    page = data['index.html'].decode()
    mark = sha256(page.encode()).hexdigest()[:8]
    data['index.html'] = change(page, '<html lang="en">', f'<html lang="en" data-page="{mark}">').encode()
    data['walk.js'] = change(data['walk.js'].decode(), "const PAGE=''", f"const PAGE='{mark}'").encode()


def shelf(data):
    """The cuts that lie on the site itself, so that archive.js need not look them up."""
    here = {}
    for name in sorted(data):
        if cut := re.fullmatch(r'radio/radio-(\d-\d\d-\d+)-(\d+)\.mp3', name):
            here.setdefault(cut[1], []).append(cut[2])
    return {stretch: ' '.join(starts) for stretch, starts in here.items()}


def pack_light(body):
    """Each row as its difference from the row above, for archive.js to restore."""
    row = 4096
    return compress(body[:row]+bytes((a-b) & 255 for a, b in zip(body[row:], body)), 9, mtime=0)


def preload(data):
    """Name every module of the first screen in the page, so that none waits to be discovered."""
    found, queue = [], ['museum/walk.js']
    while queue:
        name = queue.pop(0)
        if name in found:
            continue
        found.append(name)
        for link in re.findall(r"^(?:import|export)\b[^'\n]*?from\s*'(\.[^']+)'|^import '(\.[^']+)'", data[name].decode(), re.M):
            queue.append(posixpath.normpath(posixpath.join(posixpath.dirname(name), link[0] or link[1])))
    links = ''.join(f'<link rel="modulepreload" href="{posixpath.relpath(name, "museum")}">' for name in found)
    page = data['museum/index.html'].decode()
    data['museum/index.html'] = change(page, '</head>', links+'</head>').encode()


def gallery_plan():
    content = (SITE/'gallery.json').read_bytes()
    if sha256(content).hexdigest() != '6e085a91d36f7c63fc1a60fc3f65d77f166877d366b20cda3ef4f0d20a97adae':
        raise ValueError('Unreviewed placements. Verify the model outputs and gallery measurements.')
    return json.loads(content)


def word_table(data):
    """What each photograph makes of each word. Built offline by words.py."""
    table = (SITE/'words.bin').read_bytes()
    if b"const WORDS='" + sha256(table).hexdigest().encode() + b"'" not in data['photographs.js']:
        raise ValueError('Review the new word table, then update its SHA-256 in walk/photographs.js')
    head = json.loads(table[8:8+int.from_bytes(table[4:8], 'little')])
    rows = json.loads(data['plates.json'])['rows']
    if head['frames'] != sha256('\n'.join(row['frame'] for row in rows).encode()).hexdigest():
        raise ValueError('Rebuild the word table for this gallery order')
    return table


def lean_scans(data, replacements):
    """The scanned surfaces again as AVIF, in less than half the bytes. Older browsers take the JPEG."""
    before = sha256(data['room.json']).hexdigest()
    room = json.loads(data['room.json'])
    for name, sha in CHECKSUMS.items():
        if not re.fullmatch('room/.*[.]avif', name):
            continue
        body, key = (ROOT/'museum'/name).read_bytes(), name.removeprefix('room/')
        if key in data or key.replace('.avif', '.jpg') not in room['files'] or sha256(body).hexdigest() != sha:
            raise ValueError('Check the scan ' + name)
        data[key] = body
        room['files'][key] = sha
    data['room.json'] = json.dumps(room, separators=(',', ':'), sort_keys=True, ensure_ascii=False).encode()
    pinned = next(old for old, new in replacements.items() if new == before)
    replacements[pinned] = sha256(data['room.json']).hexdigest()


def install(result, vendor, plan):
    data = records()
    parts = json.loads(data.pop('calibration.json'))
    parts['scans'] = json.loads(data.pop('scans.json'))
    rows = json.loads(data['plates.json'])['rows']
    if len(rows) != 1361 or parts['scans'] != [row['src'] for row in rows]:
        raise ValueError('The gallery and the comparison table disagree on photograph order')
    for row in rows:
        if sha256(data['media/'+row['src']]).hexdigest() != row['sha']:
            raise ValueError('Changed photograph ' + row['id'])
    replacements = apply(data, parts, plan)
    lean_scans(data, replacements)
    hashes = json.loads((ROOT/'tests/walk-hashes.json').read_bytes())
    for key, expected in hashes.items():
        body = (ROOT/'walk'/key).read_bytes()
        if sha256(body).hexdigest() != expected or key in data:
            raise ValueError('Unreviewed museum module ' + key)
        if key == 'cloud.js':
            continue  # It stands in the page itself: see entry().
        source = body.decode()
        for old, new in replacements.items():
            source = source.replace(old, new)
        if key == 'index.html':
            source = entry(source)
        elif key.endswith('.js'):
            source = module(key, source, parts)
        elif key == 'dark.css':
            source += '\n#pause-title{font-size:26px}\n'
        data[key] = source.encode()
    together(data)
    # Notes in the museum lead to the sheets of the second edition. The walls have been hung anew since then.
    sheets = 'illustrations/index.html'
    data[sheets] = change(data[sheets].decode(), '<body>', '<body><style>.today{max-width:820px;margin:0 auto;padding:18px 65px 0;'
                          'font:15px/1.5 -apple-system,BlinkMacSystemFont,Arial,sans-serif}'
                          '@media(max-width:720px){.today{padding:14px 6vw 0}}@media print{.today{display:none}}</style>'
                          '<p class="today">These eleven sheets are the second edition of the article. Many prints hang elsewhere today. '
                          'Frames 5930 and 5931, 7.87 metres apart on these pages, are now 45 centimetres apart. '
                          '<a href="../../paper/">Read the current edition</a> or go <a href="../">back to the museum</a>.</p>').encode()
    for name in ('archive.js', 'questions.js'):
        data[name] = (SITE/name).read_bytes()
    data['archive.js'] = change(data['archive.js'].decode(), 'const here = {}',
                                'const here = ' + json.dumps(shelf(data), separators=(',', ':'))).encode()
    data['words.bin'] = word_table(data)
    for name in ('light-DIRECT.bin', 'light-INDIRECT.bin'):
        data[name+'.pack'] = pack_light(data[name])
    # Contemporary music ships separately from the pinned Apollo records.
    for room in ('shadow', 'photographs', 'descent', 'step', 'investigations'):
        name = f'music/{room}.mp3'
        body = (ROOT/'museum'/name).read_bytes()
        if name in data or sha256(body).hexdigest() != CHECKSUMS[name]:
            raise ValueError('Check the room score ' + name)
        data[name] = body
    # So do the companion's sentences, which a computer's voice reads: see companion/.
    table = (ROOT/'museum/companion/lines.json').read_bytes()
    if sha256(table).hexdigest().encode() not in data['friend-aloud.js']:
        raise ValueError('Check the table of the recorded voice')
    data['companion/lines.json'] = table
    for digest, _ in json.loads(table)['clips'].values():
        name = f'companion/{digest[:16]}.mp3'
        data[name] = (ROOT/'museum'/name).read_bytes()
        if sha256(data[name]).hexdigest() != digest:
            raise ValueError('Check the recording ' + name)
    if os.environ.get('SOUNDINGS_RADIO'):
        data['archive.js'] = re.sub(rb"^const packs = '[^']+'", b"const packs = './packs/'",
                                    data['archive.js'], count=1, flags=re.M)
        if b"const packs = './packs/'" not in data['archive.js']:
            raise ValueError('Missing local radio path')
    result.update({'museum/'+name: body for name,body in data.items()})
    addon = 'RoundedBoxGeometry.js'
    result['vendor/'+addon] = (vendor/'examples/jsm/geometries'/addon).read_bytes().replace(
        b"from 'three'", b"from './three.module.js'")
    preload(result)


def local_packs():
    """Optional offline build. Only the named packs can enter the site."""
    directory = os.environ.get('SOUNDINGS_RADIO')
    if not directory:
        return {}
    files = {}
    for i in range(137):
        name = f'{i:04d}.bin'
        path = Path(directory)/name
        if path.is_symlink() or not path.is_file() or path.stat().st_size > 21_000_000:
            raise ValueError('Check the radio pack ' + name)
        files['museum/packs/'+name] = (path, CHECKSUMS['radio/'+name])
    return files
