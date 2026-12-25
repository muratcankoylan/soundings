"""Build the static site for a GitHub Pages project subdirectory."""
from hashlib import sha256
from pathlib import Path
from html.parser import HTMLParser
from urllib.parse import urljoin, urlsplit
import json
import os
import posixpath
import re

from paper import render
from installation import CHECKSUMS, gallery_plan, install, local_packs
from plan import publish, tapes
from lists import lists
from cloud import check

ROOT = Path(__file__).resolve().parents[1]
SITE = ROOT / 'site'


def wall_map(report):
    """Flatten each wall along the direction of travel. Preserve the serpentine order."""
    values = report['wall']
    ten = next(row for row in report['results'] if row['k'] == 10)
    if len(values) != 1361 or sum(values) != ten['installed'] or values.count(0) != 179:
        raise ValueError('Check the gallery counts before publishing')
    if report['examples'] != {'AS11-40-5930': 56, 'AS11-40-5931': 695, 'AS11-44-6674': 1360}:
        raise ValueError('Check frame labels against new placement')
    if max(values) != 7 or [values[i] for i in (56,695,1360)] != [0,2,0]:
        raise ValueError('Update the legend and the three example counts')
    paths = [[] for _ in range(8)]
    markers = []
    labels = set(report['examples'].values())
    for slot, count in enumerate(values):
        if type(count) is not int or not 0 <= count < len(paths):
            raise ValueError('Invalid neighbour count')
        side, index = divmod(slot, 680)
        column, row = divmod(index, 8)
        bay, col = divmod(column, 5)
        x = 5 + bay * 60 + col * 11
        y = 8 + side * 120 + (row if column % 2 else 7-row) * 11
        size = 9
        if slot == 1360:
            x, y, size = 1056, 97, 27
        paths[count].append(f'M{x} {y}h{size}v{size}h-{size}Z')
        if slot in labels:
            # Leaders sit outside the banks. Labels remain legible as the cells shrink.
            markers.append(f'<rect x="{x-2}" y="{y-2}" width="{size+4}" height="{size+4}"/>')
            if side < 2:
                end = 219 if side else 0
                markers.append(f'<path d="M{x+4.5} {y+size+2 if side else y-2}V{end}"/>')
    cells = ''.join(f'<path data-count="{n}" fill="var(--c{n})" d="{"".join(p)}"/>'
                    for n,p in enumerate(paths) if p)
    return f'''<div class="wall-map">
      <span class="first">5930</span><span class="second">5931</span><span class="end">6674</span>
      <svg viewBox="0 0 1100 220" role="img" aria-label="Frame 5930 is high on the first wall with no matches. Frame 5931 is low on the opposite wall with two. Earth, frame 6674, has none.">
        {cells}
        <g stroke="#fff9e8" stroke-width="2.3" fill="none">{''.join(markers)}</g>
      </svg>
    </div>'''


def voice_origin():
    origin = os.environ.get('SOUNDINGS_VOICE_ORIGIN', '')
    if not origin:
        return ''
    # Accept only a canonical origin. A URL parser may silently drop controls,
    # normalize hostnames, or accept credentials and ports in the authority.
    host = origin.removeprefix('https://')
    labels = host.split('.')
    if (host == origin or len(host) > 253 or len(labels) < 2 or labels[-1] == 'localhost'
            or not re.fullmatch('[a-z]{2,63}', labels[-1])
            or any(not re.fullmatch('[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?', label) for label in labels)):
        raise ValueError('SOUNDINGS_VOICE_ORIGIN must be an HTTPS origin like https://voice.example.org')
    return origin


def add_voice(assets, origin):
    if not origin:
        return
    page = assets['museum/index.html']
    if page.count(b'<head>') != 1 or b'voice-pilot' in page:
        raise ValueError('Review the museum voice configuration')
    guide = ROOT / 'guide-server'
    sdk = guide / 'node_modules/openai'
    pin = json.loads((guide / 'package-lock.json').read_bytes())['packages']['node_modules/openai']['version']
    if json.loads((sdk / 'package.json').read_bytes())['version'] != pin:
        raise ValueError('Run npm ci --ignore-scripts in guide-server to install the pinned SDK')
    # Share the loopback server's allowlist. No other server files go to Pages.
    for name in json.loads((guide / 'sdk.json').read_bytes()):
        if not re.fullmatch(r'(?:[a-z0-9-]+/)+[a-z0-9-]+\.mjs', name):
            raise ValueError('Invalid browser SDK path')
        assets['museum/sdk/' + name] = (sdk / name).read_bytes()
    assets['museum/sdk/LICENSE'] = (sdk / 'LICENSE').read_bytes()
    meta = f'<meta name="voice-pilot" content="{origin}">'.encode('ascii')
    assets['museum/index.html'] = page.replace(b'<head>', b'<head>' + meta)


def files():
    origin = voice_origin()
    result = {}
    for name in ['index.html', 'mark.svg', 'index.js', 'listening.js', 'lunar.js', 'style.css', 'figures.js',
                 'film.js', 'film.css', 'projection.js', 'deck.js', 'research.vtt', 'dialogue.vtt', 'bands.json', 'layout.json']:
        result[name] = (SITE / name).read_bytes()
    plan = gallery_plan()
    result['access.json'] = json.dumps(plan['access'], sort_keys=True, indent=2).encode()
    # These three small tables also ship as downloads. Render from the same
    # snapshot before the browser positions a bookmarked figure.
    tables = {key: json.loads(result[key + '.json']) for key in ('layout', 'access', 'bands')}
    report = tables['layout']
    for name in ['paper.css', 'paper.js', 'figures.css', 'pull.js', 'crossing.js', 'descent.js']:
        # The source is tested where it lies, beside walk/. On the site that folder is the museum.
        result['paper/' + name] = (SITE / name).read_bytes().replace(b"'../walk/", b"'../museum/").replace(b"'./deck.js'", b"'../deck.js'")
    paper = render((ROOT/'PAPER.md').read_text(encoding='utf-8'), tables)
    if paper.count('<!-- wall-map -->') != 1:
        raise ValueError('Expected a single wall map in the paper')
    result['paper/index.html'] = paper.replace('<!-- wall-map -->', wall_map(report)).encode()
    result['credits/index.html'] = (SITE/'credits.html').read_bytes()
    result['credits/credits.css'] = (SITE/'credits.css').read_bytes()
    result['film/index.html'] = (SITE/'watch.html').read_bytes()
    for name in ('watch.css', 'soundings.mp4', 'soundings.jpg'):
        result['film/' + name] = (SITE/name).read_bytes()
    for name in ['demo/index.html', 'demo/plates.js', 'demo/room.js', 'demo/score.js',
                 'walk/programme.js', 'walk/body.js', 'walk/proximity.js',
                 'docs/museum.svg', 'docs/access.svg', 'docs/cover.jpg', 'docs/doorways.jpg', 'docs/asking.jpg', 'docs/rooms.jpg',
                 'docs/frames.jpg', 'docs/alignment.jpg', 'docs/plan.jpg', 'docs/tranquility.jpg', 'docs/friend.jpg',
                 'docs/ours-5930.webp', 'docs/ours-5931.webp', 'docs/ours-5874.webp', 'docs/descent.webp',
                 'docs/window.webp', 'LICENSE']:
        result[name] = (ROOT/name).read_bytes()
    vendor = ROOT / 'node_modules/three'
    for name in ['three.module.js', 'three.core.js']:
        result['vendor/' + name] = (vendor/'build'/name).read_bytes()
    result['vendor/LICENSE'] = (vendor/'LICENSE').read_bytes()
    for path in sorted((ROOT/'museum/licences').glob('*.txt')):
        result['museum/licences/' + path.name] = path.read_bytes()
    result['demo/room.js'] = result['demo/room.js'].replace(b'../node_modules/three/build/', b'../vendor/')
    install(result, vendor, plan)
    result['paper/tape.json'] = landing_tape(result)
    add_voice(result, origin)
    result.update(publish(result))
    result.update(lists(result))
    rows = json.loads(result['museum/plates.json'])['rows']
    points = json.loads((SITE/'projection.json').read_bytes())
    if len(points) != 1361 or [p[0] for p in points] != [row['frame'] for row in rows]:
        raise ValueError('Rebuild the film projection for this gallery order')
    if any(len(p) != 9 or not all(0 <= j < len(rows) and j != i for j in p[-2:])
           for i, p in enumerate(points)):
        raise ValueError('Check DINOv2 neighbour indices')
    for name in ('cloud.avif', 'cloud.bin'):
        result[name] = (SITE/name).read_bytes()
        if sha256(result[name]).hexdigest() != CHECKSUMS[name]:
            raise ValueError('Check the photographs of the opening ' + name)
    check(result['cloud.avif'], result['cloud.bin'], points, json.loads(result['museum/plates.json']))
    comparisons = json.loads(result['museum/comparison.json'])
    cases = [dict(frame=row['frame'], label=row['label'], src=row['src'],
                  reason=row['reason'], support=row['support'], picks=[row['partner'], *pair])
             for row, pair in zip(rows, comparisons, strict=True)]
    result['cases.json'] = json.dumps(cases, separators=(',', ':'), ensure_ascii=False).encode()
    result['demo/index.html'] = result['demo/index.html'].replace(
        b'<small>Listening study \xc2\xb7 generated sound</small>',
        b'<a class="museum" href="../museum/">Enter museum \xe2\x86\x92</a>')
    ask_again(result)
    name_by_content(result)
    validate(result)
    return result


def landing_tape(assets):
    """Where each cut of the landing lies in the archive. The last figure of the paper plays them: see descent.js."""
    code, start = assets['museum/moon/landing.js'].decode(), 'export const tape='
    (_, desk, segment, _, _, cuts, _), _ = json.JSONDecoder().raw_decode(code, code.index(start) + len(start))
    found = tapes([dict(desk=desk, segment=segment, cuts=cuts)], lambda name: assets['museum/' + name])
    return json.dumps(found, separators=(',', ':')).encode()


def ask_again(assets):
    """Put patience.js into the head of every page, before the page asks for anything."""
    code = (SITE/'patience.js').read_text(encoding='utf-8')
    for page in [name for name in assets if name.endswith('.html')]:
        html = assets[page].decode()
        if html.count('</title>') != 1 or '</script' in code or re.search(r'<(script|link|img)\b(?![^>]*"data:)', html.split('</title>')[0]):
            raise ValueError('Review the head of ' + page)
        assets[page] = html.replace('</title>', f'</title><script>\n{code}</script>').encode()


def name_by_content(assets):
    """Give each script and style in a page a name that changes with what is in it.

    GitHub Pages lets a browser keep every file for ten minutes. Whoever came back just after a
    release would run the old scripts in the new page. An import map carries the names, so the
    modules stay as they are. A browser that does not know import maps takes the plain names.
    """
    def marked(name):
        return '?v=' + sha256(assets[name]).hexdigest()[:8]

    def named(folder, link):
        name = posixpath.normpath(posixpath.join(folder, link))
        return name if name in assets else None

    def asked(folder, code):
        links = re.findall(r"""(?:\bsrc=|\bimport\s*\(?\s*|\bfrom\s*)['"]([^'"]+\.js)['"]""", code)
        return [name for link in links if (name := named(folder, link))]

    for page in [name for name in assets if name.endswith('.html')]:
        html, folder = assets[page].decode(), posixpath.dirname(page)
        scripts = ''.join(re.findall(r'<script type="module"[^>]*>.*?</script>', html, re.S))
        queue, modules = asked(folder, scripts), set()
        while queue:
            name = queue.pop()
            if name not in modules:
                modules.add(name)
                queue += asked(posixpath.dirname(name), assets[name].decode())
        links = r'(<(?:script|link)\b[^>]*? (?:src|href)=")([^":?#]+\.(?:js|css))(?=")'
        html = re.sub(links, lambda m: m[0] + marked(named(folder, m[2])) if named(folder, m[2]) else m[0], html)
        if modules:
            paths = {name: posixpath.relpath(name, folder or '.') for name in sorted(modules)}
            paths = {name: path if path.startswith('../') else './' + path for name, path in paths.items()}
            table = json.dumps({'imports': {path: path + marked(name) for name, path in paths.items()}}, separators=(',', ':'))
            # The browser has to know the names before it loads the first module.
            start = re.search(r'<script\b|<link rel="modulepreload"', html).start()
            html = html[:start] + f'<script type="importmap">{table}</script>' + html[start:]
        assets[page] = html.encode()


class Page(HTMLParser):
    def __init__(self):
        super().__init__()
        self.links = []
        self.media = []
        self.ids = set()

    def handle_starttag(self, tag, attrs):
        props = dict(attrs)
        if 'id' in props:
            self.ids.add(props['id'])
        if tag in ('img', 'audio') and 'src' in props:
            self.media.append(props['src'])
        for attr in ['src','href']:
            if attr in props:
                self.links.append(props[attr])


def check_exhibits(assets, page):
    """A valid URL can still point to the wrong photograph or recorder channel."""
    lab = json.loads(assets['museum/lab/data.json'])
    atlas = lab['atlas']
    start = atlas['a']
    shelf = atlas['shelves'][start]
    choices = [start] + [shelf[key][0] for key in ('image', 'mixed', 'next')]
    earth = next(i for i, cell in enumerate(atlas['cells']) if cell[0] == 'AS11-44-6674')
    prints = [atlas['cells'][i][0].lower() for i in choices]
    prints.extend(['as11-40-5878', 'as11-40-5880', atlas['cells'][earth][0].lower()])
    voices = json.loads(assets['museum/room.json'])['panel']['voices']['voices']
    call = next(v for v in voices if v['anchor'] == earth)
    tapes = [call['id'], lab['voice']['source'], lab['voice']['target']]
    images = [f'../museum/media/record-{key}.jpg' for key in prints]
    audio = [f'../museum/radio/{key}.mp3' for key in tapes]
    crossing = [f'../museum/media/record-as11-40-{frame}.jpg' for frame in (5930, 5931, 5874)]
    if [src for src in page.media if src.startswith('../museum/')] != images + audio + crossing:
        raise ValueError('Review the paper examples against the installed museum')


def validate(assets):
    """Reject missing assets and paths that would escape a project site."""
    base = 'https://example.org/soundings/'
    pages = {}
    for name, data in assets.items():
        if name.endswith('.html'):
            pages[name] = Page()
            pages[name].feed(data.decode())
    check_exhibits(assets, pages['paper/index.html'])
    # What the museum and the map read behind the #, joined with &: PARTS in walk/outside.js, and recall() in site/plan.js.
    moments = {
        'museum/index.html': r'photo=[\w-]{20}(?:[\w-]{2})?|frame=as11-40-5[89]\d\da?|tour=1[\w-]{8,8000}|'
                             r'walk=[\w-]{6,9000}|eagle=[\w-]{11,40}|ride=eagle|find=(?:[1-9]|1\d|2[0-4])|from=plan',
        'tranquility/index.html': r'at=(?:109|110|111):[0-5]\d:[0-5]\d|tour=1[\w-]{8,8000}|photo=as11-40-5[89]\d\da?|'
                                  r'(?:spot|beside|thing|land)=[\w.,-]+|ground=real|laid=flat',
    }

    def arrives(path, fragment):
        """A visitor finds the page, and on it the section or the moment behind the #."""
        if path.endswith('/') or not path:
            path += 'index.html'
        if path not in assets:
            return False
        return (not fragment or path not in pages or fragment in pages[path].ids
                or path in moments and all(re.fullmatch(moments[path], part) for part in fragment.split('&')))

    # Catch broken citations before releasing a renamed page, section or figure.
    address = re.compile(r'https://muratcankoylan\.github\.io/soundings/([^\s<>()\[\]"\'`“”‘’|—–…]*)')
    for doc in [*ROOT.glob('*.md'), *ROOT.glob('docs/*.md'), *(ROOT/f'{d}/README.md' for d in ('demo', 'guide-server', 'survey')),
                ROOT/'museum/CREDITS.md']:
        for link in address.findall(doc.read_text(encoding='utf-8')):
            path, _, fragment = link.replace('&amp;', '&').rstrip('.,;:!?*').partition('#')
            if not arrives(path.partition('?')[0], fragment):
                raise ValueError(f'{doc.name} cites {link[:120]}, which is not on the site')
    for name, data in assets.items():
        if not data or b'127.0.0.1' in data or b'localhost:' in data or re.search(rb'/(Users|home|private)/', data):
            raise ValueError('Check build output ' + name)
        if name in pages:
            links = pages[name].links
        elif name.endswith('.js') and not name.startswith('vendor/'):
            links = re.findall(r"""(?:^\s*import\s+[^\n]*?from\s*|new URL\()['"]([^'"]+)['"](?!\s*\+)""",data.decode(),re.M)
        else:
            continue
        for link in links:
            if link in ('', '.') or link.startswith(('https://','data:,')):
                continue
            if name == 'museum/illustrations/index.html' and link.startswith(('data:image/', 'data:audio/')):
                continue
            target = urljoin(base + name, link)
            path = urlsplit(target).path.removeprefix('/soundings/')
            if not target.startswith(base) or not arrives(path, urlsplit(target).fragment):
                raise ValueError(f'Check {link[:120]} in {name}')


def build(output,write):
    packs = local_packs()
    assets = files()
    # A dirty output folder must never leak files into a Pages artifact.
    allowed = assets.keys() | packs.keys()
    if output.is_symlink() or any(
        p.is_symlink() or (not p.is_dir() and p.relative_to(output).as_posix() not in allowed)
        for p in output.rglob('*')
    ):
        raise ValueError('Use a clean build directory')
    for name, data in assets.items():
        path = output/name
        path.parent.mkdir(parents=True, exist_ok=True)
        write(path, data)
    # Bound peak memory to one pack beyond the Pages build.
    for name, (source, expected) in packs.items():
        data = source.read_bytes()
        if sha256(data).hexdigest() != expected:
            raise ValueError('Wrong digest for ' + name)
        path = output/name
        path.parent.mkdir(parents=True, exist_ok=True)
        write(path, data)
    print('Built', len(allowed), 'files including the connected museum, the paper and the listening room')


if __name__ == '__main__':
    build(ROOT / '_site', Path.write_bytes)
