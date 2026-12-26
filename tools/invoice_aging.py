"""Bucket unpaid invoices by age."""
from dataclasses import dataclass
from datetime import date

BUCKETS = ("current", "1-30", "31-60", "61-90", "90+")

@dataclass(frozen=True)
class Invoice:
    invoice_id: str
    customer: str
    amount_cents: int
    due: date
    paid: bool = False

def bucket_for(days_overdue):
    if days_overdue <= 0: return "current"
    if days_overdue <= 30: return "1-30"
    if days_overdue <= 60: return "31-60"
    if days_overdue <= 90: return "61-90"
    return "90+"

def aging_report(invoices, today):
    report = {b: {"count": 0, "total_cents": 0} for b in BUCKETS}
    for inv in invoices:
        if inv.paid: continue
        b = bucket_for((today - inv.due).days)
        report[b]["count"] += 1; report[b]["total_cents"] += inv.amount_cents
    report["total_outstanding_cents"] = sum(v["total_cents"] for v in report.values() if isinstance(v, dict))
    report["total_outstanding_count"] = sum(v["count"] for v in report.values() if isinstance(v, dict))
    return report

def overdue_by_customer(invoices, today):
    out = {}
    for inv in invoices:
        if inv.paid or inv.due >= today: continue
        out[inv.customer] = out.get(inv.customer, 0) + inv.amount_cents
    return dict(sorted(out.items(), key=lambda kv: -kv[1]))
