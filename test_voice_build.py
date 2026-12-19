"""Exercise the Pages voice opt-in without downloading the museum or writing _site."""
from pathlib import Path
import os
import re
import sys
import unittest
from unittest.mock import patch
from urllib.parse import urljoin

ROOT = Path(__file__).resolve().parent
SDK = ROOT / 'guide-server/node_modules/openai'
with patch.object(sys, 'path', [str(ROOT / 'site'), *sys.path]):
    import build
    from installation import entry


class VoiceBuild(unittest.TestCase):
    def setUp(self):
        self.page = entry((ROOT / 'walk/index.html').read_text(encoding='utf-8')).encode()
        self.assets = {'museum/index.html': self.page}

    def test_default_does_not_touch_sdk_or_html(self):
        # An undefined repository variable expands to an empty string on Actions.
        with patch.dict(os.environ, clear=True), patch.object(build, 'ROOT', None):
            for settings in ({}, {'SOUNDINGS_VOICE_ORIGIN': ''}):
                with self.subTest(settings=settings), patch.dict(os.environ, settings):
                    build.add_voice(self.assets, build.voice_origin())
                    self.assertEqual(self.assets, {'museum/index.html': self.page})
                    self.assertNotIn(b'voice-pilot', self.page)

    def test_rejects_ambiguous_or_non_https_origins(self):
        invalid = [
            ' ', 'voice.example.org', 'http://voice.example.org', 'HTTPS://voice.example.org',
            'https://Voice.example.org', 'https://localhost', 'https://voice.localhost',
            'https://127.0.0.1', 'https://[::1]', 'https://127.1', 'https://0x7f.0x1',
            'https://example.org:443', 'https://example.org/', 'https://example.org/api',
            'https://example.org?', 'https://example.org#', 'https://name:pass@example.org',
            'https://example.org.', 'https://-bad.example', 'https://bad-.example',
            'https://example..org', 'https://ex_ample.org', 'https://ex\nample.org',
            'https://example.org\n', 'https://example.org"><script>', 'https://example%2eorg',
            'https://' + 'a' * 64 + '.org', 'https://' + ('a' * 63 + '.') * 4 + 'org',
        ]
        for bad in invalid:
            with self.subTest(origin=bad), patch.dict(os.environ, SOUNDINGS_VOICE_ORIGIN=bad):
                with self.assertRaisesRegex(ValueError, 'SOUNDINGS_VOICE_ORIGIN'):
                    build.voice_origin()

    def test_accepted_origin_is_unchanged(self):
        for origin in ('https://voice.example.org', 'https://a.b-c1.example.com', 'https://example.org'):
            with self.subTest(origin=origin), patch.dict(os.environ, SOUNDINGS_VOICE_ORIGIN=origin):
                self.assertEqual(build.voice_origin(), origin)

    @unittest.skipUnless(SDK.is_dir(), 'Install guide-server dependencies to test the browser SDK graph')
    def test_opt_in_includes_only_the_webrtc_graph_and_license(self):
        with patch.dict(os.environ, SOUNDINGS_VOICE_ORIGIN='https://voice.example.org'):
            build.add_voice(self.assets, build.voice_origin())
        tag = b'<meta name="voice-pilot" content="https://voice.example.org">'
        page = self.assets.pop('museum/index.html')
        self.assertEqual(page.count(tag), 1)
        self.assertEqual(page.replace(tag, b''), self.page)
        self.assertEqual(self.assets.pop('museum/sdk/LICENSE'), (SDK / 'LICENSE').read_bytes())
        pending = ['museum/sdk/live/webrtc.mjs']
        reached = set()
        while pending:
            name = pending.pop()
            if name in reached:
                continue
            reached.add(name)
            self.assertIn(name, self.assets)
            source = self.assets[name]
            self.assertEqual(source, (SDK / name.removeprefix('museum/sdk/')).read_bytes())
            for link in re.findall(rb"""^(?:import|export)\b[^;\n]*?['"]([^'"]+)['"]""", source, re.M):
                pending.append(urljoin(name, link.decode('ascii')))
        self.assertEqual(reached, set(self.assets))
