import json
from pathlib import Path
import unittest
from coverage_pairs import coverage


class Access(unittest.TestCase):
    def setUp(self):
        self.rows=json.loads((Path(__file__).parent/'examples/pairs.json').read_text())

    def test_one_sided_access(self):
        result=coverage(self.rows)
        self.assertEqual(result['geometry'],dict(starts=3,pairs=2,directed=4))
        self.assertEqual(result['mixed'],dict(starts=3,pairs=2,directed=3))
        self.assertEqual(result['image+next'],dict(starts=1,pairs=1,directed=1))
        self.assertEqual(result['case'],result['geometry'])

    def test_unpaired_or_self_referential_edge(self):
        self.rows[2]['links']=[]
        with self.assertRaisesRegex(ValueError,'both directions'):
            coverage(self.rows)
        self.rows[2]['links']=[2]
        with self.assertRaisesRegex(ValueError,'invalid companion'):
            coverage(self.rows)
