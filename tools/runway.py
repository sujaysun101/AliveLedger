"""Deterministic runway scenarios. No model call, so founders can audit the math."""
from dataclasses import dataclass
import math


@dataclass
class Month:
    month: int
    cash: float
    revenue: float
    burn: float


def _require_finite(name, value):
    if not isinstance(value, (int, float)) or isinstance(value, bool) or not math.isfinite(value):
        raise ValueError(f"{name} must be a finite number")


def project(cash, revenue, expenses, months=18, revenue_growth=0.0, expense_growth=0.0, hires=None):
    for name, val in (
        ("cash", cash),
        ("revenue", revenue),
        ("expenses", expenses),
        ("revenue_growth", revenue_growth),
        ("expense_growth", expense_growth),
    ):
        _require_finite(name, val)
    if cash < 0 or revenue < 0 or expenses < 0:
        raise ValueError("inputs must be non-negative")
    if months < 1 or months > 60:
        raise ValueError("months must be 1..60")
    if revenue_growth < -1.0 or expense_growth < -1.0:
        raise ValueError("growth rates must be >= -1.0")
    hires = hires or {}
    for m, cost in hires.items():
        if not isinstance(m, int) or isinstance(m, bool) or m < 1 or m > months:
            raise ValueError("hire month must be within 1..months")
        _require_finite(f"hires[{m}]", cost)
        if cost < 0:
            raise ValueError("hire cost must be non-negative")
    out = []
    for m in range(1, months + 1):
        if m > 1:
            revenue *= 1 + revenue_growth
            expenses *= 1 + expense_growth
        expenses += hires.get(m, 0)
        burn = expenses - revenue
        cash -= burn
        out.append(Month(m, round(cash, 2), round(revenue, 2), round(burn, 2)))
        if cash < 0:
            break
    return out


def runway_months(rows):
    for r in rows:
        if r.cash < 0:
            return r.month - 1
    return len(rows)


def low_point(rows):
    """Return the Month with the lowest projected cash balance, or None if empty."""
    if not rows:
        return None
    return min(rows, key=lambda r: r.cash)


def low_cash_warning(rows, threshold=0.0):
    """Return a warning dict when projected cash falls below threshold, else None."""
    _require_finite("threshold", threshold)
    lowest = low_point(rows)
    if lowest is None or lowest.cash >= threshold:
        return None
    return {
        "month": lowest.month,
        "cash": lowest.cash,
        "threshold": threshold,
        "breached": True,
        "shortfall": round(threshold - lowest.cash, 2),
    }
