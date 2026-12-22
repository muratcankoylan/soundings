"""Check the two steps of the Pages build that make the museum open sooner."""
from gzip import decompress
from hashlib import sha256
from pathlib import Path
import json
import sys
import unittest
from unittest.mock import patch

with patch.object(sys, 'path', [str(Path(__file__).resolve().parent/'site'), *sys.path]):
    from installation import CHECKSUMS, lean_scans, module, pack_light, preload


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

    def test_a_module_finds_its_way_from_any_folder(self):
        source = "import * as T from 'three'\nconst a=()=>fetch('/loops/media/x')\n"
        for name, up, here in (('a.js', '../', './'), ('lab/a.js', '../../', '../'), ('moon/a.js', '../../', '../')):
            text = module(name, source, {})
            self.assertIn(f"from '{up}vendor/three.module.js'", text)
            self.assertIn(f"import {{archiveFetch as fetch}} from '{here}archive.js'", text)

    def test_every_scan_ships_as_avif_under_its_own_digest(self):
        names = [name.removeprefix('room/') for name in CHECKSUMS if name.endswith('.avif')]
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
