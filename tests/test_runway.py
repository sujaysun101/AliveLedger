import unittest
import sys

sys.path.insert(0, "tools")
from runway import low_cash_warning, low_point, project, runway_months


class TestRunway(unittest.TestCase):
    def test_flat_burn(self):
        r = project(120000, 10000, 30000, months=12)
        self.assertEqual(runway_months(r), 6)

    def test_hiring_shortens(self):
        a = runway_months(project(300000, 0, 20000, months=24))
        b = runway_months(project(300000, 0, 20000, months=24, hires={3: 10000}))
        self.assertLess(b, a)

    def test_rejects_negative_and_invalid_inputs(self):
        with self.assertRaises(ValueError):
            project(-1, 0, 1)
        with self.assertRaises(ValueError):
            project(float("nan"), 0, 1)
        with self.assertRaises(ValueError):
            project(10000, 0, 1000, revenue_growth=-1.5)
        with self.assertRaises(ValueError):
            project(10000, 0, 1000, months=6, hires={8: 5000})

    def test_low_point_and_threshold_warning(self):
        r = project(50000, 0, 10000, months=6)
        lp = low_point(r)
        self.assertEqual(lp.month, 6)
        self.assertEqual(lp.cash, -10000)
        warn = low_cash_warning(r, threshold=15000)
        self.assertIsNotNone(warn)
        self.assertEqual(warn["shortfall"], 25000)
        self.assertIsNone(low_cash_warning(project(200000, 20000, 10000, months=6), threshold=100000))


if __name__ == "__main__":
    unittest.main()
