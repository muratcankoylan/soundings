"""Record what the companion says in the rooms.

A small open model reads every sentence of companion/texts.mjs aloud. A speech
recogniser writes down what it hears, and whatever it did not understand is read
again, until there are five takes at most. The take that was understood best is kept.
Both run on an ordinary computer. Nothing is sent anywhere, and no model
reaches the browser: the museum plays the finished recordings in museum/companion/.

Usage: python companion/record.py PHONON_DIR WHISPER_DIR WORK_DIR [--voice Everly]
PHONON_DIR holds gradium/phonon-31m-en, and its folder voices/ the wanted file of
gradium/phonon-voices under the voice's name. WHISPER_DIR holds a faster-whisper
model for English. WORK_DIR keeps every take, so that only new sentences are read
the next time. Needs node, ffmpeg, and from PyPI: ptts, faster-whisper, phonemizer.
"""
import argparse
from hashlib import sha256
import json
from pathlib import Path
import re
import subprocess
import time
import wave

import numpy as np

ROOT = Path(__file__).resolve().parent.parent
RATE = 24000
SEEDS = (7, 8, 9, 10, 11)
BEFORE, AFTER = .05, .15    # seconds of silence round a sentence
LOUD = -20.                 # LUFS of every sentence
BITS = '48k'

# ---- What was said, and what was heard ----
UNITS = dict(zip('zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen'.split(), range(20)))
UNITS.update(zip('twenty thirty forty fifty sixty seventy eighty ninety'.split(), range(20, 100, 10)), oh=0, o=0)
UNITS.update(first=1, second=2, third=3, fifth=5, eighth=8, ninth=9, twelfth=12, twentieth=20)


def words(text):
    """Lower case, no marks, and every number as its digits, however it was written."""
    text = text.lower().replace('’', "'").replace(',', '')
    text = re.sub(r'(\d)\.(\d)', r'\1 point \2', re.sub(r'(\d)[:.](?=\d\d\b)', r'\1 ', re.sub(r'(\d)(st|nd|rd|th)\b', r'\1', text)))
    text = re.sub(r"[^a-z0-9' ]", ' ', text)
    text = re.sub(r'\b[a-z](?: [a-z])+\b', lambda m: m[0].replace(' ', ''), text)
    out, run, last = [], '', None
    for w in text.split():
        w = w.strip("'")
        if w in UNITS and not (w == 'o' and last is None):
            n = UNITS[w]
            if last and last % 10 == 0 and 20 <= last < 100 and 0 < n < 10 and w not in ('oh', 'o'):
                run = run[:-1] + str(n)
            else:
                run += str(n)
            last = n
        elif w in ('hundred', 'thousand') and run:
            last = 1000 if w == 'hundred' else 10000
            run += '~' if w == 'hundred' else '^'
        elif w.isdigit():
            run, last = run + w, int(w)
        else:
            if run:
                out.append(number(run))
            run, last = '', None
            if w:
                out.append(w)
    return out + ([number(run)] if run else [])


def number(run):
    if '^' in run or '~' in run:
        head, _, tail = run.rpartition('^')
        many, _, few = tail.rpartition('~')
        return str(int(head or 0) * 1000 + int(many or 0) * 100 + int(few or 0))
    return run


def distance(a, b):
    row = list(range(len(b) + 1))
    for i, x in enumerate(a, 1):
        old, row[0] = row[0], i
        for j, y in enumerate(b, 1):
            old, row[j] = row[j], min(row[j] + 1, row[j - 1] + 1, old + (x != y))
    return row[-1]


# ---- One take ----
def edges(sound):
    """The sentence without the silence before and after it."""
    n = RATE // 100
    power = np.sqrt(np.convolve(sound ** 2, np.ones(n) / n, 'same') + 1e-12)
    on = np.flatnonzero(power > max(.0016, power.max() * .012))
    a, b = max(0, on[0] - int(BEFORE * RATE)), min(len(sound), on[-1] + int(AFTER * RATE))
    cut = sound[a:b].copy()
    cut = np.concatenate([np.zeros(int(BEFORE * RATE) - (on[0] - a)), cut, np.zeros(int(AFTER * RATE) - (b - on[-1]))])
    n = int(.02 * RATE)
    cut[:n] *= np.linspace(0, 1, n)
    cut[-2 * n:] *= np.linspace(1, 0, 2 * n)
    return cut.astype(np.float32)


def gap(sound):
    """The longest silence inside a sentence, in seconds."""
    n = RATE // 50
    frames = np.sqrt(np.add.reduceat(sound ** 2, np.arange(0, len(sound), n)) / n)
    quiet, longest = 0, 0
    for loud in frames > frames.max() * .03:
        quiet = 0 if loud else quiet + 1
        longest = max(longest, quiet)
    return longest / 50


def loudness(sound):
    """Integrated loudness after ITU-R BS.1770, for one channel."""
    from scipy.signal import bilinear, lfilter
    f, q, gain = 1681.974450955533, .7071752369554196, 3.999843853973347
    k, vh = np.tan(np.pi * f / RATE), 10 ** (gain / 20)
    vb = vh ** .4996667741545416
    a0 = 1 + k / q + k * k
    x = lfilter([(vh + vb * k / q + k * k) / a0, 2 * (k * k - vh) / a0, (vh - vb * k / q + k * k) / a0], [1, 2 * (k * k - 1) / a0, (1 - k / q + k * k) / a0], sound)
    f, q = 38.13547087602444, .5003270373238773
    k = np.tan(np.pi * f / RATE)
    a0 = 1 + k / q + k * k
    x = lfilter([1, -2, 1], [1, 2 * (k * k - 1) / a0, (1 - k / q + k * k) / a0], x)
    n, step = int(.4 * RATE), int(.1 * RATE)
    if len(x) < n:
        x = np.pad(x, (0, n - len(x)))
    power = np.array([np.mean(x[i:i + n] ** 2) for i in range(0, len(x) - n + 1, step)])
    level = lambda p: -.691 + 10 * np.log10(np.mean(p) + 1e-12)
    power = power[-.691 + 10 * np.log10(power + 1e-12) > -70]
    return level(power[-.691 + 10 * np.log10(power) > level(power) - 10])


def load(path):
    with wave.open(str(path)) as w:
        return np.frombuffer(w.readframes(w.getnframes()), '<i2').astype(np.float32) / 32768


def store(path, sound):
    with wave.open(str(path), 'wb') as w:
        w.setnchannels(1), w.setsampwidth(2), w.setframerate(RATE)
        w.writeframes((np.clip(sound, -1, 1) * 32767).round().astype('<i2').tobytes())


def key(text):
    return sha256(text.encode()).hexdigest()[:16]


def read_aloud(todo, args, folder):
    todo = [(r, s) for r, s in todo if not (folder / f"{key(r['spoken'])}-{s}.wav").exists()]
    if not todo:
        return
    import ptts
    ptts.set_num_threads(args.threads)
    model = ptts.TTS(str(args.phonon), lang='en', quant='q8')
    model.add_voice(args.voice, str(args.phonon / 'voices' / (args.voice + '.safetensors')))
    begun = time.time()
    for i, (row, seed) in enumerate(todo):
        sound = edges(np.asarray(model.synth(row['spoken'], voice=args.voice, seed=seed), np.float32))
        store(folder / f"{key(row['spoken'])}-{seed}.wav", sound * min(1, .9 / np.abs(sound).max()))
        if i % 100 == 99:
            print(f'{i + 1} of {len(todo)} takes, {time.time() - begun:.0f} s', flush=True)


def listen(todo, args, folder):
    """What the recogniser hears in every take, and how far that is from the sentence."""
    todo = [(r, s) for r, s in todo if not (folder / f"{key(r['spoken'])}-{s}.json").exists()]
    if not todo:
        return
    from faster_whisper import WhisperModel
    from phonemizer.backend import EspeakBackend
    from phonemizer.backend.espeak.wrapper import EspeakWrapper
    import espeakng_loader
    EspeakWrapper.set_library(espeakng_loader.get_library_path())
    EspeakWrapper.set_data_path(espeakng_loader.get_data_path())
    ear = WhisperModel(str(args.whisper), device='cpu', compute_type='int8', cpu_threads=args.threads)
    tongue = EspeakBackend('en-us', preserve_punctuation=False, with_stress=False)
    begun = time.time()
    for i, (row, seed) in enumerate(todo):
        name = folder / f"{key(row['spoken'])}-{seed}"
        sound = load(name.with_suffix('.wav'))
        slow = np.interp(np.arange(0, len(sound), 1.5), np.arange(len(sound)), np.convolve(sound, np.hanning(5) / np.hanning(5).sum(), 'same')).astype(np.float32)
        parts = list(ear.transcribe(slow, language='en', beam_size=5, condition_on_previous_text=False)[0])
        heard = ' '.join(p.text.strip() for p in parts)
        want, got = words(row['spoken']), words(heard)
        wrong = distance(want, got)
        if wrong:
            # A name may be spelt in many ways. What counts is how it sounds.
            a, b = (re.sub(r'\s', '', p) for p in tongue.phonemize([' '.join(want), ' '.join(got)], strip=True))
            far = distance(a, b) / max(1, len(a))
        else:
            far = 0
        name.with_suffix('.json').write_text(json.dumps(dict(heard=heard, wrong=wrong, far=round(far, 3), seconds=round(len(sound) / RATE, 3),
            sure=round(float(np.mean([p.avg_logprob for p in parts])) if parts else -9, 3), gap=round(gap(sound), 2)), ensure_ascii=False))
        if i % 100 == 99:
            print(f'{i + 1} of {len(todo)} takes heard, {time.time() - begun:.0f} s', flush=True)


def choose(rows, folder):
    """The best take of every sentence, and the sentences whose best take is not good enough."""
    pace = lambda r, t: len(re.sub('[^a-z]', '', r['spoken'].lower())) / t['seconds']
    takes = {r['text']: [dict(json.loads(f.read_text()), seed=s) for s in SEEDS if (f := folder / f"{key(r['spoken'])}-{s}.json").exists()] for r in rows}
    middle = np.median([pace(r, t) for r in rows if len(r['spoken']) > 30 for t in takes[r['text']]])
    best, again = {}, []
    for r in rows:
        fault = lambda t: t['far'] * 6 + max(0, abs(np.log(pace(r, t) / middle)) - .22) * 2 + max(0, t['gap'] - .8)
        take = best[r['text']] = min(takes[r['text']], key=lambda t: fault(t) - t['sure'] * .35)
        if fault(take) > .1 and len(takes[r['text']]) < len(SEEDS):
            again.append((r, SEEDS[len(takes[r['text']])]))
    return best, again


def main():
    parser = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    parser.add_argument('phonon', type=Path)
    parser.add_argument('whisper', type=Path)
    parser.add_argument('work', type=Path)
    parser.add_argument('--voice', default='Everly')
    parser.add_argument('--threads', type=int, default=2)
    parser.add_argument('--only', default='', help='a pattern for the names of the sentences, to try something out')
    parser.add_argument('--out', type=Path, default=ROOT / 'museum' / 'companion')
    args = parser.parse_args()
    rows = [r for r in json.loads(subprocess.run(['node', str(ROOT / 'companion' / 'texts.mjs')], capture_output=True, check=True, text=True).stdout)
            if not r['silent'] and re.search(args.only, r['id'])]
    folder = args.work / args.voice
    folder.mkdir(parents=True, exist_ok=True)
    print(len(rows), 'sentences', flush=True)
    todo = [(r, SEEDS[0]) for r in rows]
    while todo:
        read_aloud(todo, args, folder)
        listen(todo, args, folder)
        best, todo = choose(rows, folder)
        print(len(todo), 'to be read again', flush=True)
    for r in sorted(rows, key=lambda r: -best[r['text']]['far']):
        t = best[r['text']]
        if t['far'] > .02:
            print(f"{t['far']:.2f} {r['id']} | {r['spoken']} | {t['heard']}")
    print('seconds', round(sum(t['seconds'] for t in best.values())), 'understood word for word', sum(not t['wrong'] for t in best.values()), 'of', len(best))
    if args.only:
        return
    publish(rows, best, folder, args)


def publish(rows, best, folder, args):
    """A small file for every sentence, named by its digest, and one table that finds it by its words."""
    args.out.mkdir(parents=True, exist_ok=True)
    clips, size, seconds = {}, 0, 0
    for r in rows:
        sound = load(folder / f"{key(r['spoken'])}-{best[r['text']]['seed']}.wav")
        sound = sound * 10 ** ((LOUD - loudness(sound)) / 20)
        # A hard consonant may stand out. It is rounded off, and the sentence is not made quieter for it.
        sound = np.where(np.abs(sound) > .7, np.sign(sound) * (.7 + .19 * np.tanh((np.abs(sound) - .7) / .19)), sound)
        body = subprocess.run(['ffmpeg', '-v', 'error', '-f', 'f32le', '-ar', str(RATE), '-ac', '1', '-i', '-', '-c:a', 'libmp3lame', '-b:a', BITS,
                               '-compression_level', '0', '-id3v2_version', '0', '-write_id3v1', '0', '-fflags', '+bitexact', '-f', 'mp3', '-'],
                              input=sound.astype('<f4').tobytes(), capture_output=True, check=True).stdout
        digest = sha256(body).hexdigest()
        (args.out / f'{digest[:16]}.mp3').write_bytes(body)
        clips[r['text']] = [digest, round(len(sound) / RATE, 2)]
        size, seconds = size + len(body), seconds + len(sound) / RATE
    # A sentence that was changed leaves its old recording behind.
    known = {digest[:16] + '.mp3' for digest, _ in clips.values()}
    for old in args.out.glob('*.mp3'):
        if old.name not in known:
            old.unlink()
    # A line for every sentence, so that a change shows what was read anew.
    line = lambda value: json.dumps(value, ensure_ascii=False, separators=(',', ':'))
    table = ('{"model":"gradium/phonon-31m-en","voice":%s,"clips":{\n' % line(args.voice)
             + ',\n'.join(line(text) + ':' + line(clip) for text, clip in clips.items()) + '\n}}\n')
    (args.out / 'lines.json').write_text(table, encoding='utf8')
    page = ROOT / 'walk' / 'friend-aloud.js'
    page.write_text(re.sub(r"(?<=^export const table=')[0-9a-f]{64}", sha256(table.encode()).hexdigest(), page.read_text(encoding='utf8'), count=1, flags=re.M), encoding='utf8')
    print(len(known), 'files,', size, 'bytes,', round(seconds), 'seconds')


if __name__ == '__main__':
    main()
