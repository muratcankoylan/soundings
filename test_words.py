import json
import re
import unittest
from pathlib import Path

import numpy as np

import words

ROOT = Path(__file__).resolve().parent


class Words(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.head, cls.table = words.read(ROOT/'site/words.bin')

    def test_vocabulary_and_table_agree(self):
        listed, marks = words.vocabulary()
        self.assertEqual(self.head['words'].split('\n'), listed)
        expected = [2*('?' in m) + ('+' in m) for m in marks]
        self.assertEqual(self.table['mark'].tolist(), expected)
        self.assertTrue(all(re.fullmatch("[a-z' ]+", w) for w in listed))

    def test_every_print_has_eight_other_lookalikes(self):
        near = self.table['near']
        self.assertEqual(near.shape, (1361, words.LIKE))
        for i, row in enumerate(near):
            self.assertEqual(len(set(row.tolist()) - {i}), words.LIKE)

    def test_consulting_keeps_agreement_and_softens_an_outlier(self):
        near = np.array([[1, 2], [0, 2], [0, 1], [0, 1]])
        weight = np.ones((4, 2))
        same = np.full(4, 1.7)
        np.testing.assert_allclose(words.settle(same, near, weight), same)
        odd = words.settle(np.array([3., 0, 0, 0]), near, weight)
        self.assertTrue(0 < odd[1] < odd[0] < 3)
        # With no resemblance nobody is asked.
        own = np.array([3., -1, .5, 0])
        np.testing.assert_allclose(words.settle(own, near, weight*0), own)

    def test_packing_is_faithful(self):
        rng = np.random.default_rng(11)
        opinion = rng.normal(size=(60, 8)) @ rng.normal(size=(8, 90))
        a, b, scale = words.pack(opinion, 8)
        self.assertLess(np.abs((a.astype(float)*scale) @ b.T - opinion).max(), .2)

    def test_titles_name_what_is_in_the_picture(self):
        self.assertEqual(words.shown('Lunar soil before a boot touched it'), 'Lunar soil')
        titles = ["The flag at Tranquility Base", "The lander's shadow", 'Boot prints beside a crater']
        self.assertEqual(words.said('flag', titles), [0])
        self.assertEqual(words.said('footprint', titles), [2])
        self.assertEqual(words.said('lander', titles), [])
        self.assertEqual(words.said('airplane', titles), [])

    def test_a_mention_is_not_a_sighting(self):
        for word, title in (
                ('spacecraft', 'The shadows of the lunar module and flag'), ('flag', 'The shadows of the lunar module and flag'),
                ('lunar module', 'Headsets and consoles. Flight controllers during lunar module descent.'),
                ('astronaut', "An astronaut's shadow on the Moon"), ('moon', 'Earth on the way to the Moon'),
                ('engine', 'Engineers in the Kennedy firing room'), ('ground', 'A thruster in the foreground'),
                ('command module', 'the lunar module returns to the command module'), ('base', 'Terrain at Tranquility Base'),
                ('launch tower', 'From the launch tower, the tip of the rocket rises')):
            self.assertEqual(words.said(word, [title]), [], word)
        self.assertEqual(words.said('spacecraft', ['The lunar module in low light']), [0])
        self.assertEqual(words.said('moon', ['The disk of the Moon receding']), [0])

    def test_no_print_is_sure_without_its_title(self):
        title, marks = self.table['title'][:1360], self.table['mark']
        listed = self.head['words'].split('\n')
        for word, mark in zip(listed, marks):
            if mark & 2:
                self.assertNotIn(word, self.head['said'])
            elif word not in self.head['colours']:
                sure = words.chance(self.head, self.table, word)[:1360] >= .9
                self.assertTrue(np.isin(title[sure], self.head['said'].get(word, [])).all(), word)

    def test_known_photographs(self):
        for word in ('footprint', 'flag', 'ladder', 'crater'):
            p = words.chance(self.head, self.table, word)
            self.assertGreaterEqual(p.max(), .9, word)
        for word in ('dog', 'tree', 'bicycle'):
            self.assertLess(words.chance(self.head, self.table, word)[:1360].max(), .25, word)

    def test_published_accuracy(self):
        # DATA.md quotes these counts. A new table has to earn its own.
        judged = json.loads((ROOT/'site/judged.json').read_text())
        mounts = json.loads((ROOT/'site/projection.json').read_text())
        at = {row[0]: i for i, row in enumerate(mounts)}
        listed = set(self.head['words'].split('\n'))

        def right(name):
            p, shows = [], []
            for word, (yes, no) in judged[name].items():
                if word in listed:
                    chance = words.chance(self.head, self.table, word)
                    p += [chance[at[frame]] for frame in yes + no]
                    shows += [1]*len(yes) + [0]*len(no)
            p, shows = np.array(p), np.array(shows)
            return ['%d of %d' % (shows[band].sum(), band.sum()) for low, high in
                    ((.9, 1.1), (.75, .9), (.5, .75), (.25, .5), (0, .25)) for band in [(p >= low) & (p < high)]]

        self.assertEqual(right('blind'), ['23 of 26', '12 of 13', '6 of 9', '14 of 52', '2 of 188'])
        self.assertEqual(right('random'), ['62 of 64', '28 of 43', '1 of 2', '15 of 73', '10 of 106'])
        self.assertEqual(right('sure')[0], '373 of 377')
        self.assertEqual(sum(len(yes + no) for yes, no in judged['fit'].values()), 1056)


if __name__ == '__main__':
    unittest.main()
