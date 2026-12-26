import sys; sys.path.insert(0, "tools")
from hiring_plan import Role, loaded_monthly, monthly_costs, total_cost, headcount_by_month, first_month_over_budget

ROLES = [Role("eng", 10000, 1), Role("designer", 8000, 3, count=2)]

def test_loaded_monthly():
    assert loaded_monthly(ROLES[0]) == 12500.0
    assert loaded_monthly(ROLES[1]) == 20000.0

def test_monthly_costs_and_total():
    costs = monthly_costs(ROLES, months=4)
    assert costs == [12500.0, 12500.0, 32500.0, 32500.0]
    assert total_cost(ROLES, months=4) == 90000.0

def test_headcount_and_budget():
    assert headcount_by_month(ROLES, months=3) == [1, 1, 3]
    assert first_month_over_budget(ROLES, 20000) == 3
    assert first_month_over_budget(ROLES, 999999) is None
