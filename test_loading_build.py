"""Check the steps of the Pages build that make the museum open sooner, and whole."""
from gzip import decompress
from hashlib import sha256
from pathlib import Path
from tempfile import TemporaryDirectory
import json
import re
import sys
import unittest
from unittest.mock import patch

ROOT = Path(__file__).resolve().parent
with patch.object(sys, 'path', [str(Path(__file__).resolve().parent/'site'), *sys.path]):
    from build import ask_again, name_by_content, validate
    from cloud import check, table
    from installation import CHECKSUMS, entry, lean_scans, module, pack_light, preload, shelf, together


class Loading(unittest.TestCase):
    def test_packed_light_restores_every_byte(self):
        light = bytes((x*x+7*y) & 255 for y in range(5) for x in range(4096))
        rows = decompress(pack_light(light))
        self.assertEqual(len(rows), len(light))
        above, restored = bytearray(4096), bytearray()
        for at, step in enumerate(rows):
            above[at % 4096] = (above[at % 4096]+step) & 255
            restored.append(above[at % 4096])
        self.assertEqual(bytes(restored), light)
        # The same light must give the same file on every build.
        self.assertEqual(pack_light(light), pack_light(light))

    def test_the_reader_is_told_which_cuts_lie_on_the_site(self):
        names = ['radio/radio-1-15-369000-7982592.mp3', 'radio/radio-2-02-369000-512.mp3', 'radio/radio-1-15-369000-1024.mp3',
                 'radio/369000.json', 'companion/radio-1-15-369000-0.mp3', 'radio/radio-1-15-369600-0.mp3.txt', 'voice/flight.mp3']
        self.assertEqual(shelf(dict.fromkeys(names)), {'1-15-369000': '1024 7982592', '2-02-369000': '512'})
        # The build fills this line of the reader. Without it every cut would wait for an index again.
        self.assertEqual((ROOT/'site/archive.js').read_text(encoding='utf-8').count('const here = {}'), 1)

    def test_page_names_each_module_of_the_first_screen_once(self):
        data = {
            'museum/index.html': b'<head><title>Soundings</title></head>',
            'museum/walk.js': b"import {a} from './a.js'\nimport './lab/b.js'\nconst later=()=>import('./music.js')\n",
            'museum/a.js': b"export {T} from './vendor/three.js'\n",
            'museum/lab/b.js': b"import {\n  a\n} from '../a.js'\n",
            'museum/vendor/three.js': b"import {x} from './core.js';\n",
            'museum/vendor/core.js': b'export const x=1',
        }
        preload(data)
        page = data['museum/index.html'].decode()
        for name in ('walk.js', 'a.js', 'lab/b.js', 'vendor/three.js', 'vendor/core.js'):
            self.assertEqual(page.count(f'<link rel="modulepreload" href="{name}">'), 1, name)
        # Music comes later, after the pictures.
        self.assertNotIn('music.js', page)
        self.assertLess(page.index('modulepreload'), page.index('</head>'))

    def test_the_photographs_of_the_opening_wait_for_nothing(self):
        data = {'museum/index.html': entry((ROOT/'walk/index.html').read_text(encoding='utf-8')).encode(), 'museum/walk.js': b''}
        preload(data)
        page = data['museum/index.html'].decode()
        for name in ('cloud.bin', 'cloud.avif'):
            self.assertLess(page.index(f'<link rel="preload" href="../{name}" as="fetch" crossorigin'), page.index('modulepreload'))
        # Their script stands in the page, above the one that opens the museum, and asks for no other.
        self.assertNotIn('cloud.js"', page)
        self.assertLess(page.index('function flight('), page.index("start(() => import('./walk.js'))"))
        self.assertEqual(page.count('</script>'), page.count('<script'))

    def test_the_opening_shows_this_gallery_and_no_other(self):
        points = json.loads((ROOT/'site/projection.json').read_bytes())
        rows = [dict(frame=p[0], crop=[0, 0, 98, 103]) for p in points]
        numbers, plates = table(points, rows), dict(rows=rows, atlas='a'*64)
        check(b'..'+b'a'*64, numbers, points, plates)
        moved = [points[1], points[0], *points[2:]]
        with self.assertRaises(ValueError):
            table(moved, rows)
        with self.assertRaises(ValueError):
            check(b'..'+b'a'*64, numbers, moved, dict(plates, rows=[rows[1], rows[0], *rows[2:]]))
        with self.assertRaises(ValueError):
            check(b'another contact sheet', numbers, points, plates)

    def test_a_module_finds_its_way_from_any_folder(self):
        source = "import * as T from 'three'\nconst a=()=>fetch('/loops/media/x')\n"
        for name, up, here in (('a.js', '../', './'), ('lab/a.js', '../../', '../'), ('moon/a.js', '../../', '../')):
            text = module(name, source, {})
            self.assertIn(f"from '{up}vendor/three.module.js'", text)
            self.assertIn(f"import {{archiveFetch as fetch}} from '{here}archive.js'", text)

    def test_every_page_is_patient_before_it_asks_for_anything(self):
        head = b'<head><meta charset="utf-8"><title>Soundings</title>'
        site = {'museum/index.html': head+b'<link rel="modulepreload" href="walk.js"></head>',
                'credits/index.html': b'<link rel="icon" href="data:,">'+head+b'</head>',
                'museum/walk.js': b"document.title='<title></title>'"}
        assets = dict(site)
        ask_again(assets)
        for name in ('museum/index.html', 'credits/index.html'):
            page = assets[name].decode()
            self.assertEqual(page.count('window.fetch ='), 1)
            self.assertLess(page.index('charset'), page.index('window.fetch ='))
            self.assertTrue(page.endswith(site[name].decode().split('</title>')[1]))
        self.assertLess(assets['museum/index.html'].index(b'window.fetch ='), assets['museum/index.html'].index(b'modulepreload'))
        self.assertEqual(assets['museum/walk.js'], site['museum/walk.js'])
        # A page that asks for something above its title would ask without patience.
        for wrong in (b'<head><link rel="stylesheet" href="a.css"><title>A</title></head>', b'<head></head>'):
            with self.assertRaises(ValueError):
                ask_again({'index.html': wrong})

    def test_a_document_cites_only_what_is_on_the_site(self):
        page = b'<h2 id="signal">Signal</h2>'
        site = {name: page for name in ('index.html', 'cases.json', 'paper/index.html', 'museum/index.html', 'tranquility/index.html')}
        with TemporaryDirectory() as folder, patch('build.ROOT', Path(folder)), patch('build.check_exhibits'):
            for name in ('demo/README.md', 'guide-server/README.md', 'survey/README.md', 'museum/CREDITS.md'):
                (Path(folder)/name).parent.mkdir()
                (Path(folder)/name).write_text('')
            def cite(link):
                (Path(folder)/'README.md').write_text(f'See [this](https://muratcankoylan.github.io/soundings/{link}).')
                validate(site)
            for link in ('', 'cases.json', 'paper/', 'paper/#signal', 'museum/#frame=as11-40-5903&from=plan', 'tranquility/#at=109:24:15',
                         # As the museum and the map write them, as HTML wants them, and in a sentence.
                         'tranquility/#at=109:43:16&photo=as11-40-5874&ground=real', 'tranquility/#at=109:43:16&spot=10,-5.25,90',
                         'museum/?moon=low#ride=eagle&eagle=AAAAAAAAAAAA', 'museum/#frame=as11-40-5903&amp;from=plan', 'paper/”, not “paper'):
                cite(link)
            for link in ('papr', 'papr/', 'papr/?moon=low', 'paper#signal', 'paper/#nope', 'museum/#frame=as11-40-9999', 'tranquility/#at=999:99:99',
                         'tranquility/#at=109:43:16&foto=as11-40-5874', 'papr/”, not “paper'):
                with self.assertRaises(ValueError, msg=link):
                    cite(link)

    def test_nobody_runs_half_of_one_release_and_half_of_the_next(self):
        site = {
            'museum/index.html': b'<head><meta charset="utf-8"><link href="./dark.css" rel="stylesheet"><link rel="icon" href="../mark.svg">'
                                 b'<link rel="modulepreload" href="walk.js"></head><script type="module">\nimport(\'./walk.js\').catch(()=>{})\n</script>',
            'museum/walk.js': b"import {a} from './a.js'\nconst later=()=>import('./moon/index.js'),no=()=>import('./sdk/none.js')\n",
            'museum/a.js': b"export * from '../vendor/three.js'\n",
            'museum/moon/index.js': b"import '../a.js'\n",
            'vendor/three.js': b'export const T=1\n',
            'museum/dark.css': b'a{}', 'mark.svg': b'<svg/>', 'museum/unused.js': b'1',
            'index.html': b'<head><link rel="stylesheet" href="./style.css"></head><script defer src="./old.js"></script>',
            'style.css': b'b{}', 'old.js': b'2',
        }
        def build(**changed):
            assets = {**site, **{name.replace('__', '/'): body for name, body in changed.items()}}
            name_by_content(assets)
            return assets, assets['museum/index.html'].decode()
        def names(page):
            return json.loads(page.split('<script type="importmap">')[1].split('</script>')[0])['imports']

        assets, page = build()
        table = names(page)
        self.assertEqual(sorted(table), ['../vendor/three.js', './a.js', './moon/index.js', './walk.js'])
        for path, name in table.items():
            self.assertRegex(name, '^' + path.replace('.', r'\.') + r'\?v=[0-9a-f]{8}$')
        # What is fetched ahead has the same name as what is run later, and the names come first.
        self.assertIn('<link rel="modulepreload" href="' + table['./walk.js'].removeprefix('./') + '">', page)
        self.assertLess(page.index('importmap'), page.index('modulepreload'))
        self.assertLess(page.index('charset'), page.index('importmap'))
        self.assertRegex(page, r'href="\./dark\.css\?v=[0-9a-f]{8}" rel="stylesheet"')
        self.assertIn('href="../mark.svg"', page)
        # A page without modules needs no table, and no script is touched.
        home = assets['index.html'].decode()
        self.assertNotIn('importmap', home)
        self.assertRegex(home, r'\./style\.css\?v=\w{8}".*\./old\.js\?v=\w{8}"')
        self.assertEqual({k: v for k, v in assets.items() if not k.endswith('.html')},
                         {k: v for k, v in site.items() if not k.endswith('.html')})
        # The same files give the same page, and a changed one gets another name, alone.
        self.assertEqual(build()[1], page)
        later = names(build(**{'museum/a.js': b"export * from '../vendor/three.js'\nexport const more=1\n"})[1])
        self.assertEqual([path for path in table if table[path] != later[path]], ['./a.js'])

    def test_the_page_and_its_script_know_that_they_belong_together(self):
        walk = module('walk.js', (ROOT/'walk/walk.js').read_text(encoding='utf-8'), {})
        page = entry((ROOT/'walk/index.html').read_text(encoding='utf-8'))
        def marks(page, walk=walk):
            data = {'index.html': page.encode(), 'walk.js': walk.encode()}
            together(data)
            return (re.search(r'<html lang="en" data-page="(\w{8})">', data['index.html'].decode())[1],
                    re.search(r"const PAGE='(\w{8})'", data['walk.js'].decode())[1])
        first = marks(page)
        self.assertEqual(first[0], first[1])
        # A new script alone fits the old page. A page that has changed asks for its own.
        self.assertEqual(marks(page, walk+'\n'), first)
        self.assertNotEqual(marks(page.replace('id="hear"', 'id="heard"'))[0], first[0])

    def test_every_scan_ships_as_avif_under_its_own_digest(self):
        names = [name.removeprefix('room/') for name in CHECKSUMS if name.startswith('room/') and name.endswith('.avif')]
        self.assertEqual(len(names), 9)
        room = json.dumps({'files': {name.replace('.avif', '.jpg'): 'jpeg' for name in names}}).encode()
        data, digests = {'room.json': room}, {'pinned': sha256(room).hexdigest(), 'other': 'x'}
        lean_scans(data, digests)
        files = json.loads(data['room.json'])['files']
        self.assertEqual(len(files), 18)
        for name in names:
            self.assertEqual(data[name][4:12], b'ftypavif')
            self.assertEqual(files[name], sha256(data[name]).hexdigest())
        # The client pins room.json, so its digest has to follow.
        self.assertEqual(digests, {'pinned': sha256(data['room.json']).hexdigest(), 'other': 'x'})
        # A scan without its JPEG has no way back for older browsers.
        with self.assertRaises(ValueError):
            lean_scans({'room.json': b'{"files":{}}'}, {})


if __name__ == '__main__':
    unittest.main()
