"""Deterministic runway scenarios. No model call, so founders can audit the math."""
from dataclasses import dataclass
@dataclass
class Month: month:int; cash:float; revenue:float; burn:float
def project(cash, revenue, expenses, months=18, revenue_growth=0.0, expense_growth=0.0, hires=None):
    if cash<0 or revenue<0 or expenses<0: raise ValueError("inputs must be non-negative")
    if months<1 or months>60: raise ValueError("months must be 1..60")
    hires=hires or {}; out=[]
    for m in range(1,months+1):
        if m>1: revenue*=1+revenue_growth; expenses*=1+expense_growth
        expenses+=hires.get(m,0)
        burn=expenses-revenue; cash-=burn
        out.append(Month(m,round(cash,2),round(revenue,2),round(burn,2)))
        if cash<0: break
    return out
def runway_months(rows):
    for r in rows:
        if r.cash<0: return r.month-1
    return len(rows)
