import sys, unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "scripts"))
from collect import update


class Test(unittest.TestCase):
    def test_revisions_and_absence(self):
        a = [1, "2026-03-20 10:00:00", "", "P", "[-72,46]", "", "", "", "t"]
        d = update({}, [a], "20260320110000", 90)
        a[2] = "2026-03-20 15:00:00"
        d = update(d, [a], "20260320120000", 90)
        d = update(d, [a], "20260320130000", 90)
        d = update(d, [], "20260320140000", 90)
        self.assertEqual(len(d["events"][0]["history"]), 2)
        self.assertEqual(d["events"][0]["last"], "20260320130000")
        self.assertNotIn("restored", d["events"][0])
        self.assertEqual(update({}, [a, a], "20260320140000", 90)["ambiguous"], 2)
