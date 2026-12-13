"""Build the static, site for a GitHub Pages project subdirectory."""
from hashlib import sha256
from pathlib import Path
from html.parser import HTMLParser
from urllib.parse import urljoin, urlsplit
import json
import re

from paper import render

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


def opening_room(result, vendor):
    """Copy only the installation modules and exhibits used by Shadow."""
    modules = ('room', 'finish', 'practical', 'light', 'reading', 'interval', 'dial', 'drum',
               'objects', 'sleeves', 'projector', 'changer', 'shade-clearance', 'acoustics')
    for name in modules:
        key = 'walk/' + name + '.js'
        result[key] = (ROOT/key).read_bytes()
    for name in ['index.html', 'room.css', 'shadow.js', 'sound.js', 'displays.js']:
        result['museum/' + name] = (ROOT/'museum'/name).read_bytes()

    # The room and the listening study share one pinned Three.js build.
    addon = 'RoundedBoxGeometry.js'
    result['vendor/' + addon] = (vendor/'examples/jsm/geometries'/addon).read_bytes()
    for key, data in result.items():
        if key.endswith('.js') and (key.startswith(('walk/', 'museum/')) or key == 'vendor/' + addon):
            result[key] = data.replace(b"from 'three'", b"from '../vendor/three.module.js'").replace(
                b"from 'three/addons/geometries/", b"from '../vendor/")

    # Unrelated files placed in either asset directory must never be published.
    exhibits = ['media/' + name for name in (
        'portrait.jpg', 'shadow.jpg', '317.jpg', '318.jpg', '1.mp3', '2.mp3', 'surface.mp4')]
    surfaces = ['room/' + kind + '/' + channel + '_1k.jpg'
                for kind in ('dark_wooden_planks', 'metal_plate_02', 'sandstone_blocks_04')
                for channel in ('diff', 'arm', 'nor_gl')]
    room = ['room/room.json', 'room/light-DIRECT.bin.gz', 'room/light-INDIRECT.bin.gz']
    digests = json.loads((ROOT/'museum/checksums.json').read_bytes())
    if set(digests) != set(exhibits + surfaces + room):
        raise ValueError('Unexpected Shadow inventory')
    for key, expected in digests.items():
        data = (ROOT/'museum'/key).read_bytes()
        if sha256(data).hexdigest() != expected:
            raise ValueError('Exhibit checksum mismatch: ' + key)
        result['museum/' + key] = data


def files():
    result = {}
    for name in ['index.html', 'mark.svg', 'index.js', 'lunar.js', 'style.css', 'figures.js',
                 'film.js', 'film.css', 'dialogue.vtt', 'bands.json', 'layout.json', 'access.json']:
        result[name] = (SITE / name).read_bytes()
    report = json.loads(result['layout.json'])
    result['index.html'] = result['index.html'].replace(b'<!-- wall-map -->', wall_map(report).encode())
    for name in ['paper.css', 'paper.js']:
        result['paper/' + name] = (SITE / name).read_bytes()
    result['paper/index.html'] = render((ROOT/'PAPER.md').read_text(encoding='utf-8')).encode()
    for name in ['demo/index.html', 'demo/plates.js', 'demo/room.js', 'demo/score.js',
                 'walk/programme.js', 'walk/body.js', 'walk/proximity.js',
                 'docs/museum.svg', 'docs/access.svg', 'docs/cover.jpg',
                 'docs/frames.jpg', 'docs/alignment.jpg', 'LICENSE']:
        result[name] = (ROOT/name).read_bytes()
    vendor = ROOT / 'node_modules/three'
    for name in ['three.module.js', 'three.core.js']:
        result['vendor/' + name] = (vendor/'build'/name).read_bytes()
    result['vendor/LICENSE'] = (vendor/'LICENSE').read_bytes()
    result['demo/room.js'] = result['demo/room.js'].replace(b'../node_modules/three/build/', b'../vendor/')
    opening_room(result, vendor)
    result['demo/index.html'] = result['demo/index.html'].replace(
        b'<small>Listening study \xc2\xb7 generated sound</small>',
        b'<a class="museum" href="../museum/">Shadow preview \xe2\x86\x92</a>')
    validate(result)
    return result


class Page(HTMLParser):
    def __init__(self):
        super().__init__()
        self.links = []
        self.ids = set()

    def handle_starttag(self, tag, attrs):
        props = dict(attrs)
        if 'id' in props:
            self.ids.add(props['id'])
        for attr in ['src','href']:
            if attr in props:
                self.links.append(props[attr])


def validate(assets):
    """Reject missing assets and paths that would escape a project site."""
    base = 'https://example.org/soundings/'
    pages = {}
    for name, data in assets.items():
        if name.endswith('.html'):
            pages[name] = Page()
            pages[name].feed(data.decode())
    for name, data in assets.items():
        if not data or b'127.0.0.1' in data or b'localhost:' in data or re.search(rb'/(Users|home|private)/', data):
            raise ValueError('Check build output ' + name)
        if name in pages:
            links = pages[name].links
        elif name.endswith('.js') and not name.startswith('vendor/'):
            links = re.findall(r"""(?:^\s*import\s+[^\n]*?from\s*|new URL\()['"]([^'"]+)['"]""",data.decode(),re.M)
        else:
            continue
        for link in links:
            if link.startswith(('https://','data:,')):
                continue
            target = urljoin(base + name, link)
            path = urlsplit(target).path.removeprefix('/soundings/')
            if path.endswith('/') or not path:
                path += 'index.html'
            if not target.startswith(base) or path not in assets:
                raise ValueError(f'Check {link} in {name}')
            fragment = urlsplit(target).fragment
            if fragment and path in pages and fragment not in pages[path].ids:
                raise ValueError(f'Missing section {link} in {name}')


def build(output,write):
    assets = files()
    # A dirty output folder must never leak files into a Pages artifact.
    if output.is_symlink() or any(
        p.is_symlink() or (not p.is_dir() and p.relative_to(output).as_posix() not in assets)
        for p in output.rglob('*')
    ):
        raise ValueError('Use a clean build directory')
    for name, data in assets.items():
        path = output/name
        path.parent.mkdir(parents=True, exist_ok=True)
        write(path, data)
    print('Built', len(assets), 'files including Shadow, the paper and the listening room')


if __name__ == '__main__':
    build(ROOT / '_site', Path.write_bytes)
