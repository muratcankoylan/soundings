"""The plain lists on the page credits/ name every record, and stay light."""
import gzip
import json
from pathlib import Path
import re
import sys
import unittest

ROOT = Path(__file__).parent
sys.path.append(str(ROOT/'site'))
from lists import lists


class Lists(unittest.TestCase):
    def setUp(self):
        shot = dict(credit='NASA/Goddard Space Flight Center · SVS 10461 · Partially restored by Lowry Digital',
                    duration=12.4, text='A boot on the ladder', url='/screen/a.mp4')
        tape = 'A11_T884_HR1U_CH15_18-39-15_01-56-57-2015-09-17Recording.wav'
        frames = ['AS11-40-5903', 'AS11-36-5291', 'S69-39593']
        self.assets = {'museum/' + name: json.dumps(data).encode() for name, data in {
            'plates.json': {'rows': [dict(frame=f, label='<Title> of ' + f, src=f'record-{f.lower()}.jpg') for f in frames]
                            + [dict(frame='AS11-45-6704', label='Lunar soil', src='record-witness-as11-45-6704.jpg')]},
            'credits.json': {**{f'record-{f.lower()}': dict(credit='', url='https://example.org/' + f) for f in frames},
                             'record-witness-source-as11-45-6704': dict(credit='', url='https://example.org/6704')},
            'films.json': {'shots': [shot]},
            'radio/sources.json': [dict(id='radio-' + tape, channel='HR1.15 CAPCOM R', tape='T884', url=f'https://archive.org/download/{tape}/{tape}')]}.items()}

    def test_every_record_has_a_number_a_title_and_its_original(self):
        made = {name: data.decode() for name, data in lists(self.assets).items()}
        photos = made['credits/photographs.html']
        self.assertEqual(re.findall(r'<li><a href="https://example\.org/([\w-]+)">([\w-]+)</a> ([^\n]+)', photos),
                         [('AS11-36-5291', 'AS11-36-5291', '&lt;Title&gt; of AS11-36-5291'), ('AS11-40-5903', 'AS11-40-5903', '&lt;Title&gt; of AS11-40-5903'),
                          ('6704', 'AS11-45-6704', 'Lunar soil'), ('S69-39593', 'S69-39593', '&lt;Title&gt; of S69-39593')])
        # The archive’s own page has a player. The file behind it is hours long.
        self.assertRegex(made['credits/recordings.html'], r'<b>HR1\.15 CAPCOM R</b> <a href="https://archive\.org/details/A11_T884_[^"/]+">T884, 18:39 to 01:56</a>')
        self.assertIn('https://svs.gsfc.nasa.gov/10461/', made['credits/film.html'])
        self.assertIn('<a href="../museum/screen/a.mp4">12 seconds</a> A boot on the ladder', made['credits/film.html'])
        about = re.search(r'name="description" content="([^"]+)"', (ROOT/'site/credits.html').read_text(encoding='utf-8'))[1]
        for name, page in made.items():
            self.assertEqual((page.count('<h1>'), page.count('<title>'), page.count('<main'), page.count('</main>')), (1, 1, 1, 1), name)
            self.assertNotRegex(page, r'<script|<img|og:|twitter:')
            # What the credits page says about itself would be wrong here. Each list has a sentence of its own.
            self.assertEqual(page.count('name="description"'), 1, name)
            self.assertNotIn(about, page)

    def test_the_real_lists_are_complete_and_light(self):
        museum = ROOT/'_site/museum'
        if not (museum/'plates.json').exists():
            self.skipTest('no build here')
        made = lists({'museum/' + n: (museum/n).read_bytes() for n in ('plates.json', 'credits.json', 'films.json', 'radio/sources.json')})
        counts = {name: len(re.findall(r'<li>', data.decode())) for name, data in made.items()}
        self.assertEqual(counts, {'credits/photographs.html': 1361, 'credits/recordings.html': 52, 'credits/film.html': 96})
        self.assertEqual(made['credits/recordings.html'].count(b'archive.org/details/'), 284)
        for name, data in made.items():
            self.assertLess(len(gzip.compress(data)), 20000, name)


if __name__ == '__main__':
    unittest.main()
