"""Check the published plan without weights, a network or the private research packet."""
from collections import Counter
import json
from pathlib import Path
import sys
import unittest

import numpy as np

from gallery import case, rank, unit, PHASES
from geometry import centre

ROOT = Path(__file__).parent
sys.path.append(str(ROOT/'site'))
from gallery_install import CORONA, EVENTS, TITLES


class Gallery(unittest.TestCase):
    def test_deterministic_ties_and_distinct_choices(self):
        scores = rank(np.ones((4, 4)))
        self.assertEqual(scores.tolist()[2], [1, 2, 0, 3])
        self.assertEqual(case(0, scores[2], scores[2]), [0, 1, 3])
        for bad in (np.zeros((1, 2)), np.array([[np.nan, 1]]), np.ones((2, 1))):
            with self.assertRaises(ValueError):
                unit(bad, (1, 2))

    def test_projection_matches_mounts_and_full_space_links(self):
        site = Path(__file__).parent / 'site'
        rows = json.loads((site / 'projection.json').read_bytes())
        plan = json.loads((site / 'gallery.json').read_bytes())
        self.assertEqual(len(rows), 1361)
        self.assertEqual(len({r[0] for r in rows}), len(rows))
        for slot, record in enumerate(rows):
            self.assertEqual(record[4:7], np.round(centre(slot), 4).tolist())
            self.assertTrue(np.isfinite(record[1:4]).all())
            self.assertEqual(len({slot, *record[7:]}), 3)
            source = plan['order'][slot]
            self.assertEqual(plan['order'][record[7]], plan['rows'][source]['visual'][0])

    def test_gallery(self):
        plan = json.loads((Path(__file__).parent/'site/gallery.json').read_bytes())
        self.assertEqual(plan['phases'], PHASES)
        order = plan['order']
        self.assertEqual(sorted(order), list(range(1361)))
        self.assertEqual(order[:2], [56, 695])
        self.assertEqual(order[-1], 1360)
        self.assertAlmostEqual(np.linalg.norm(np.subtract(centre(0), centre(1))), plan['metres'], places=5)
        self.assertEqual(plan['ranks'][695], [292, 725])
        self.assertEqual(plan['rows'][56]['case'], [695, 172, 58])
        self.assertEqual(len(plan['rows']), len(order))
        for i, record in enumerate(plan['rows']):
            self.assertEqual(len({i, *record['case']}), 4)
            for field in ('visual', 'title'):
                self.assertIn(record[field][0], record['case'])
            for ranks in record['geometry'] + ([record['next']] if record['next'] else []):
                self.assertEqual(len(ranks), 2)
                self.assertTrue(all(0 < r < 1361 for r in ranks))
        self.assertEqual(Counter('overlap' if r['geometry'] else 'next' if r['next'] else 'visual'
                                 for r in plan['rows']), {'overlap':270, 'next':1054, 'visual':37})
        self.assertEqual(sum(i is not None for i in plan['preferred']), 131)
        self.assertEqual(plan['access']['case']['pairs'], 246)
        self.assertEqual(plan['access']['next+case']['pairs'], 317)

    def test_corrected_titles(self):
        # One photograph has one title, on the wall, at its pin outside and on the map.
        shots = {c['id'].upper(): c for c in json.loads((ROOT/'site/tranquility.json').read_bytes())['cameras']}
        for frame in TITLES.keys() & shots.keys():
            self.assertEqual(shots[frame]['title'], TITLES[frame], frame)
        self.assertLessEqual({'AS11-40-5927', 'AS11-40-5929', 'AS11-40-5957', 'AS11-40-5959'}, TITLES.keys() & shots.keys())
        # What was photographed on the way there is no picture from lunar orbit.
        self.assertLessEqual(set(EVENTS.values()), set(PHASES))
        self.assertEqual({EVENTS[f] for f in CORONA}, {'Outbound flight'})
        for frame in ('AS11-40-5847', 'AS11-40-5848'):
            self.assertEqual(EVENTS[frame], 'Tranquility Base')
            self.assertLess(shots[frame]['t'], 109*3600)
