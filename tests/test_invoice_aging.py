import unittest, sys; sys.path.insert(0, "tools")
from datetime import date
from invoice_aging import Invoice, bucket_for, aging_report, overdue_by_customer

TODAY = date(2026, 12, 25)
I = [Invoice("1", "Acme", 10000, date(2026, 12, 30)),
     Invoice("2", "Acme", 5000, date(2026, 12, 1)),
     Invoice("3", "Beta", 7000, date(2026, 10, 20)),
     Invoice("4", "Beta", 9000, date(2026, 8, 1)),
     Invoice("5", "Acme", 9999, date(2026, 1, 1), paid=True)]

class T(unittest.TestCase):
    def test_buckets(self):
        self.assertEqual(bucket_for(-3), "current"); self.assertEqual(bucket_for(0), "current")
        self.assertEqual(bucket_for(30), "1-30"); self.assertEqual(bucket_for(31), "31-60")
        self.assertEqual(bucket_for(90), "61-90"); self.assertEqual(bucket_for(91), "90+")
    def test_report(self):
        r = aging_report(I, TODAY)
        self.assertEqual(r["current"], {"count": 1, "total_cents": 10000})
        self.assertEqual(r["1-30"], {"count": 1, "total_cents": 5000})
        self.assertEqual(r["61-90"], {"count": 1, "total_cents": 7000})
        self.assertEqual(r["90+"], {"count": 1, "total_cents": 9000})
        self.assertEqual(r["total_outstanding_cents"], 31000); self.assertEqual(r["total_outstanding_count"], 4)
    def test_by_customer(self): self.assertEqual(overdue_by_customer(I, TODAY), {"Beta": 16000, "Acme": 5000})

if __name__ == "__main__": unittest.main()
