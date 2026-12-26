"""Budget vs actual variance report."""
from dataclasses import dataclass

@dataclass
class LineItem:
    category: str
    budgeted: float
    actual: float

    @property
    def variance(self):
        return round(self.actual - self.budgeted, 2)

    @property
    def variance_pct(self):
        if self.budgeted == 0:
            return 0.0
        return round(100.0 * self.variance / self.budgeted, 1)

def variance_report(items):
    return [
        {"category": i.category, "budgeted": i.budgeted, "actual": i.actual,
         "variance": i.variance, "variance_pct": i.variance_pct}
        for i in sorted(items, key=lambda i: i.category)
    ]

def over_budget(items, threshold_pct=10.0):
    return [i.category for i in items if i.variance_pct > threshold_pct]

def totals(items):
    return {
        "budgeted": round(sum(i.budgeted for i in items), 2),
        "actual": round(sum(i.actual for i in items), 2),
        "variance": round(sum(i.variance for i in items), 2),
    }
