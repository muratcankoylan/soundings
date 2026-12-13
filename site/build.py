"""Build the static, archive-free site for a GitHub Pages project subdirectory."""
from pathlib import Path
from html.parser import HTMLParser
from urllib.parse import urljoin, urlsplit
import re

from paper import render

ROOT = Path(__file__).resolve().parents[1]
SITE = ROOT / 'site'


def files():
    result = {}
    for name in ['index.html', 'mark.svg', 'index.js', 'lunar.js', 'style.css']:
        result[name] = (SITE / name).read_bytes()
    for name in ['paper.css', 'paper.js']:
        result['paper/' + name] = (SITE / name).read_bytes()
    result['paper/index.html'] = render((ROOT/'PAPER.md').read_text(encoding='utf-8')).encode()
    for name in ['demo/index.html', 'demo/plates.js', 'demo/room.js', 'demo/score.js',
                 'walk/programme.js', 'walk/body.js', 'walk/proximity.js',
                 'docs/museum.svg', 'docs/access.svg', 'docs/cover.jpg', 'LICENSE']:
        result[name] = (ROOT/name).read_bytes()
    vendor = ROOT / 'node_modules/three'
    for name in ['three.module.js', 'three.core.js']:
        result['vendor/' + name] = (vendor/'build'/name).read_bytes()
    result['vendor/LICENSE'] = (vendor/'LICENSE').read_bytes()
    result['demo/room.js'] = result['demo/room.js'].replace(b'../node_modules/three/build/', b'../vendor/')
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
    for name, data in assets.items():
        if not data or b'127.0.0.1' in data or b'localhost:' in data or re.search(rb'/(Users|home|private)/', data):
            raise ValueError('Check build output ' + name)
        if name.endswith('.html'):
            page = Page()
            page.feed(data.decode())
            links = page.links
            for link in links:
                if link.startswith('#') and link[1:] not in page.ids:
                    raise ValueError('Missing section ' + link)
        elif name.endswith('.js') and not name.startswith('vendor/'):
            links = re.findall(r"""(?:from\s*|new URL\()['"]([^'"]+)['"]""",data.decode())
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
    print('Built', len(assets), 'files including the public paper and listening room')


if __name__ == '__main__':
    build(ROOT / '_site', Path.write_bytes)
