import sys, unittest
sys.path.insert(0, "tools")
from variance import LineItem, variance_report, over_budget, totals

ITEMS = [LineItem("venue", 1000.0, 1250.0), LineItem("food", 500.0, 450.0), LineItem("staff", 2000.0, 2000.0)]

class T(unittest.TestCase):
    def test_variance(self):
        self.assertEqual(ITEMS[0].variance, 250.0)
        self.assertEqual(ITEMS[0].variance_pct, 25.0)
        self.assertEqual(ITEMS[1].variance_pct, -10.0)
    def test_report(self):
        r = variance_report(ITEMS)
        self.assertEqual([row["category"] for row in r], ["food", "staff", "venue"])
        self.assertEqual(totals(ITEMS), {"budgeted": 3500.0, "actual": 3700.0, "variance": 200.0})
    def test_over_budget(self):
        self.assertEqual(over_budget(ITEMS), ["venue"])
        self.assertEqual(over_budget(ITEMS, 30.0), [])

if __name__ == "__main__":
    unittest.main()
