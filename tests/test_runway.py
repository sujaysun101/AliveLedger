import unittest,sys; sys.path.insert(0,"tools")
from runway import project,runway_months
class T(unittest.TestCase):
 def test_flat_burn(self):
  r=project(120000,10000,30000,months=12); self.assertEqual(runway_months(r),6)
 def test_hiring_shortens(self):
  a=runway_months(project(300000,0,20000,months=24))
  b=runway_months(project(300000,0,20000,months=24,hires={3:10000}))
  self.assertLess(b,a)
 def test_rejects_negative(self):
  with self.assertRaises(ValueError): project(-1,0,1)
if __name__=="__main__": unittest.main()
