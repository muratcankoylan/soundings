import unittest
import numpy as np
from replay import DATA, best, cosine, replay


class Gallery(unittest.TestCase):
    @unittest.skipUnless((DATA/'catalogue.json').is_file(), 'full replay needs the research packet')
    def test_layout_and_partners(self):
        r = replay()
        self.assertEqual([r["prints"],r["linked"],r["links"]], [1361,580,716])
        self.assertEqual(r["possible_cues"], ["radio-1-15-369000-7982592"])
        self.assertEqual([p["frame"] for p in r["companions"]],
                         ["AS11-44-6673","AS11-36-5372","AS11-36-5325"])
        self.assertEqual(r["spatial"]["retained"],3349)
        self.assertEqual(r["spatial"]["tie_range"],[3333,3357])
        self.assertEqual(r["shuffle_max"],[80,274])
        self.assertEqual(r["trials"]["installed"]["shared"],564)
        self.assertEqual(r["trials"]["installed"]["linked_same_title"],496)
        self.assertEqual(r["trials"]["image_alternative"]["shared"],326)
        self.assertEqual(r["trials"]["image_different_title"]["shared"],332)
        self.assertEqual(r["trials"]["hybrid_different_title"]["shared"],473)

    @unittest.skipUnless((DATA/'catalogue.json').is_file(), 'full replay needs the research packet')
    def test_subject_assignments_without_lexical_term(self):
        for frame, subject, example, score in [
            ('5930', 'Through the window', '39-5779', .727275),
            ('5931', 'Sea of Tranquility', '40-5924', .774899),
        ]:
            r = replay('AS11-40-' + frame)['grouping']
            self.assertEqual(r['changed_prints'], 355)
            self.assertEqual(r['example'], 'record-photo-as11-' + example)
            self.assertAlmostEqual(r['score'], score, places=5)
            self.assertEqual(r['subject'], subject)
            self.assertEqual(r['joint_only_subject'], subject)

    def test_titles_and_membership_use_different_masks(self):
        from replay import compare
        groups=np.repeat(np.arange(3),2)
        keys=np.array([0,0,1,2,3,4])
        mixed=np.eye(6)
        image=np.eye(6)
        image[0]=[1,.99,.5,.6,.8,.7]
        first,second,third=compare(mixed,image,groups,keys)
        self.assertEqual((first[0],second[0],third[0]),(1,4,5))
        self.assertTrue((groups[first]==groups).all())
        self.assertTrue((groups[third]!=groups).all())
        self.assertTrue((keys[second]!=keys).all())

    def test_reject_unsupported_comparison(self):
        with self.assertRaises(ValueError):
            best(np.ones((2,2)), np.zeros((2,2),dtype=bool))
        with self.assertRaises(ValueError):
            cosine(np.zeros((1,512)))

if __name__ == "__main__":
    unittest.main()
