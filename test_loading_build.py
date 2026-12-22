"""Check the two steps of the Pages build that make the museum open sooner."""
from gzip import decompress
from pathlib import Path
import sys
import unittest
from unittest.mock import patch

with patch.object(sys, 'path', [str(Path(__file__).resolve().parent/'site'), *sys.path]):
    from installation import pack_light, preload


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


if __name__ == '__main__':
    unittest.main()
