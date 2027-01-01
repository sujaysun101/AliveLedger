-- Standalone PostgreSQL 17 schema for Canary (formerly AliveLedger). No Supabase.
CREATE TABLE IF NOT EXISTS users (
    id UUID PRIMARY KEY,
    email TEXT NOT NULL UNIQUE,
    password_hash TEXT NOT NULL,
    role TEXT NOT NULL DEFAULT 'viewer' CHECK (role IN ('viewer', 'member', 'admin')),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS runway_scenarios (
    id UUID PRIMARY KEY,
    owner_user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    cash_balance_cents BIGINT NOT NULL CHECK (cash_balance_cents >= 0),
    monthly_revenue_cents BIGINT NOT NULL CHECK (monthly_revenue_cents >= 0),
    monthly_expenses_cents BIGINT NOT NULL CHECK (monthly_expenses_cents >= 0),
    monthly_growth_rate NUMERIC(6, 4) NOT NULL DEFAULT 0,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
