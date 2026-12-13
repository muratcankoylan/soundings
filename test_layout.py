"""Exercise the layout comparison with four invented prints or the research packet."""
import json
from pathlib import Path
import unittest

import numpy as np

from geometry import neighbours
from layout_experiment import compare, image_ranks, retained, run, shuffles
from replay import DATA


class Layout(unittest.TestCase):
    def setUp(self):
        # The four image vectors sit at compass points. Each has two equally
        # similar neighbours. The first four gallery mounts form a vertical line.
        vectors = np.array([[1., 0.], [0., 1.], [-1., 0.], [0., -1.]])
        self.image = vectors @ vectors.T

    def test_ties_resolve_by_print_and_slot_independently(self):
        distance, visual, physical = neighbours(self.image, 2)
        self.assertEqual(distance[1, 0], distance[1, 2])
        self.assertEqual(visual.tolist(), [[1, 3], [0, 2], [1, 3], [0, 2]])
        self.assertEqual(physical.tolist(), [[1, 2], [0, 2], [1, 3], [2, 1]])
        rank = image_ranks(visual)
        # Installed top-one links are 0→1, 1→0 and 2→1. Mutual links count twice.
        self.assertEqual(retained(rank, physical, np.arange(4), (1, 2)), [3, 6])
        # Read the permutation from slot to print. Now only 2→1 and 3→0 survive.
        # Print 3 stays at the last mount but its neighbour changes.
        placement = np.array([1, 2, 0, 3])
        self.assertEqual(retained(rank, physical, placement, (1, 2)), [2, 6])
        self.assertEqual(retained(rank, physical, np.argsort(placement), (1, 2)), [1, 4])

    def test_both_shuffles_pin_the_last_print_even_when_its_group_can_move(self):
        groups = np.array([2, 9, 2, 9, 2])
        slots = np.arange(len(groups))
        pairs = np.array(list(shuffles(groups, 16, 361)))
        self.assertEqual(pairs.shape, (16, 2, 5))
        np.testing.assert_array_equal(pairs, list(shuffles(groups, 16, 361)))
        for free, within in pairs:
            for order in (free, within):
                np.testing.assert_array_equal(np.sort(order), slots)
                self.assertEqual(order[-1], slots[-1])
            np.testing.assert_array_equal(groups[within], groups)
        self.assertTrue(np.any(groups[pairs[:, 0]] != groups))
        self.assertTrue(np.any(pairs[:, 1] != slots))

    def test_singleton_blocks_preserve_all_installed_counts(self):
        result = compare(self.image, np.arange(4), sizes=(1, 2, 3), draws=16)
        self.assertEqual([r['links'] for r in result['results']], [4, 8, 12])
        for row, hits in zip(result['results'], [3, 6, 12]):
            self.assertEqual(row['installed'], hits)
            self.assertEqual(row['within'], dict(mean=hits, low=hits, high=hits))
        self.assertLess(result['results'][0]['free']['low'], 3)
        self.assertEqual(result['results'][2]['free'], dict(mean=12, low=12, high=12))

    def test_rejects_self_inclusive_cutoff_and_nonfinite_scores(self):
        with self.assertRaisesRegex(ValueError, 'layout parameters'):
            compare(self.image, np.arange(4), sizes=(4,))
        self.image[0, 1] = np.nan
        with self.assertRaisesRegex(ValueError, 'image score matrix'):
            compare(self.image, np.arange(4), sizes=(1,))

    @unittest.skipUnless((DATA / 'catalogue.json').is_file(), 'full replay needs the research packet')
    def test_replay_matches_published_results(self):
        published = Path(__file__).parent / 'site' / 'layout.json'
        self.assertEqual(run(DATA), json.loads(published.read_text(encoding='utf-8')))


if __name__ == '__main__':
    unittest.main()
