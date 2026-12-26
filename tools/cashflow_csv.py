
"""Monthly cash flow CSV export matching on-screen totals."""
import csv, io
def monthly_totals(rows):
    out={}
    for r in rows: out[r["month"]]=round(out.get(r["month"],0)+r["amount"],2)
    return out
def to_csv(rows):
    totals=monthly_totals(rows); buf=io.StringIO(); w=csv.writer(buf)
    w.writerow(["month","total"])
    for m in sorted(totals): w.writerow([m, f"{totals[m]:.2f}"])
    return buf.getvalue()
