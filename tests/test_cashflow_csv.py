
import unittest,sys; sys.path.insert(0,"tools")
from cashflow_csv import monthly_totals, to_csv
ROWS=[{"month":"2026-11","amount":100.0},{"month":"2026-11","amount":-40.0},{"month":"2026-12","amount":75.5}]
class T(unittest.TestCase):
 def test_totals(self): self.assertEqual(monthly_totals(ROWS),{"2026-11":60.0,"2026-12":75.5})
 def test_csv(self):
  out=to_csv(ROWS); self.assertIn("2026-11,60.00",out); self.assertIn("month,total",out)
if __name__=="__main__": unittest.main()
