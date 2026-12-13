"""Exercise the layout comparison with four invented prints or the research packet."""
import json
from pathlib import Path
import unittest

import numpy as np

from geometry import neighbours
from layout_experiment import compare, image_ranks, mount_ties, projection, retained, run, shuffles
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

    def test_only_ties_across_the_cutoff_can_change_retention(self):
        one, two = compare(self.image, np.arange(4), sizes=(1, 2), draws=1)['results']
        # At k=1 the end mounts contribute one hit together. Each middle
        # mount can keep either of two candidates, one of which is a hit.
        self.assertEqual(one['ties'], dict(mounts=2, low=1, high=3, expected=2.0))
        self.assertEqual(one['installed'], 3)
        # Both middle candidates fit at k=2. Choosing their order has no effect.
        self.assertEqual(two['ties'], dict(mounts=0, low=6, high=6, expected=6.0))

    def test_two_open_slots_among_three_equal_distances(self):
        # With two hits in each group of three, we must keep at least one.
        distance = np.ones((4, 4))
        np.fill_diagonal(distance, np.inf)
        ranking = np.argsort(distance, axis=1, kind='stable')[:, :2]
        ties = mount_ties(distance, ranking, ranking, 2)
        self.assertEqual(ties, dict(mounts=4, low=4, high=8, expected=16/3))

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

    def test_projection_keeps_every_link_when_three_axes_suffice(self):
        vectors = np.array([[1, 0, 0], [3, 4, 0], [0, 2, 3], [-1, 1, 0]])
        report = projection(vectors, (1, 2, 3))
        self.assertEqual(report['retained'], {'1': 4, '2': 8, '3': 12})
        self.assertAlmostEqual(sum(report['variance']), 1)
        self.assertEqual(projection(vectors * [[2], [4], [8], [1]], (1, 2, 3)), report)

    def test_variance_can_hide_a_neighbour_change(self):
        # For the first four points the fourth coordinate separates two pairs.
        # Dropping it collapses each point onto the member of the other pair.
        points = np.array([[1, 0, 0, .4], [1, 0, 0, -.4],
                           [1, .3, 0, .4], [1, .3, 0, -.4],
                           [0, 1, 0, 0], [0, -1, 0, 0],
                           [0, 0, 1, 0], [0, 0, -1, 0], [-1, 0, 0, 0]])
        report = projection(points, (1, 8))
        self.assertGreater(sum(report['variance']), .9)
        self.assertLessEqual(report['retained']['1'], 5)
        self.assertEqual(report['retained']['8'], 72)

    def test_projection_excludes_undefined_comparisons(self):
        for x in (np.zeros((4, 3)), np.ones((4, 3)), np.full((4, 3), np.inf)):
            with self.assertRaises(ValueError):
                projection(x, (1,))
        with self.assertRaises(ValueError):
            projection(np.eye(4), (4,))

    def test_public_comparison_has_one_common_denominator(self):
        report = json.loads((Path(__file__).parent / 'site/layout.json').read_text())
        cloud = report['projection']
        self.assertEqual(cloud['dimensions'], 512)
        self.assertEqual(round(100 * sum(cloud['variance']), 1), 41.5)
        for row in report['results']:
            self.assertEqual(row['links'], report['prints'] * row['k'])
            self.assertTrue(0 <= cloud['retained'][str(row['k'])] <= row['links'])
            ties = row['ties']
            self.assertTrue(0 <= ties['mounts'] <= report['prints'])
            self.assertTrue(0 <= ties['low'] <= row['installed'] <= ties['high'] <= row['links'])
            self.assertTrue(ties['low'] <= ties['expected'] <= ties['high'])
        one = next(row for row in report['results'] if row['k'] == 1)
        self.assertEqual(one['ties'], dict(mounts=1020, low=83, high=551, expected=317.0))
        ten = next(row for row in report['results'] if row['k'] == 10)
        self.assertEqual(ten['ties'], dict(mounts=132, low=3333, high=3357, expected=3345.0))
        self.assertEqual((cloud['retained']['10'], sum(report['wall'])), (3889, 3349))
        self.assertEqual(sum(report['wall']), ten['installed'])

    @unittest.skipUnless((DATA / 'catalogue.json').is_file(), 'full replay needs the research packet')
    def test_replay_matches_published_results(self):
        published = Path(__file__).parent / 'site' / 'layout.json'
        self.assertEqual(run(DATA), json.loads(published.read_text(encoding='utf-8')))


if __name__ == '__main__':
    unittest.main()
