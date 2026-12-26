"""Hiring plan cost projector."""
from dataclasses import dataclass

@dataclass
class Role:
    title: str
    monthly_salary: float
    start_month: int
    count: int = 1
    burden_rate: float = 0.25

def loaded_monthly(role):
    return round(role.monthly_salary * (1 + role.burden_rate) * role.count, 2)

def monthly_costs(roles, months=12):
    costs = []
    for m in range(1, months + 1):
        costs.append(round(sum(loaded_monthly(r) for r in roles if r.start_month <= m), 2))
    return costs

def total_cost(roles, months=12):
    return round(sum(monthly_costs(roles, months)), 2)

def headcount_by_month(roles, months=12):
    return [sum(r.count for r in roles if r.start_month <= m) for m in range(1, months + 1)]

def first_month_over_budget(roles, monthly_budget, months=12):
    for i, c in enumerate(monthly_costs(roles, months), start=1):
        if c > monthly_budget:
            return i
    return None
