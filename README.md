# AliveLedger

Founder-grade runway and cash snapshots without the $1,000/mo FP&A bill: validated inputs, dynamic monthly cash curves, low-cash warnings, and assumption-traced scenarios built from your own numbers. **Deterministic calculations, not financial advice.**

- **Live URL:** https://startup-finance-copilot.vercel.app
- **Stack:** Next.js 16 (App Router, React 19, TypeScript, Tailwind CSS v4), Node `crypto` session auth, optional Anthropic CFO commentary, Python deterministic finance tools, and Spring Boot / Kotlin ledger backend (`backend/`).

## Routes & Architecture

| Route | Auth | Purpose |
| --- | --- | --- |
| `/` | Public | Landing page addressing founder pain points, workflow, features, and honest disclaimer |
| `/sign-in` | Public | Email/password sign-in plus one-click **Continue with Demo Account** |
| `/sign-up` | Public | Account registration (`scryptSync` + random salt password hashing) |
| `/app` | Protected | **Runway Dashboard** — KPI cards, low-cash warning banner, SVG monthly cash curve, validated inputs panel, forecast table |
| `/app/scenarios` | Protected | **Scenario Lab** — create, edit, duplicate, and compare hiring/revenue/burn scenarios side-by-side with assumption provenance |
| `/app/ledger` | Protected | **Cash Ledger** — log MRR, expenses, and one-off cash events, filter/search, delete, and export CSV |
| `/app/settings` | Protected | **Alerts & Workspace** — low-cash alert threshold, company profile, role badge, session info, reset sample data, sign out |
| `/app/admin` | Protected (`admin` only) | **Admin Console** — server-side RBAC gate (`403 Access Denied` for non-admins), role matrix, env-driven admin config status, audit summary |

### API Routes

- `POST /api/auth/register` — validates input, hashes password with `crypto.scryptSync`, assigns standard `member` role, sets HMAC-SHA256 signed `HttpOnly; SameSite=Lax` cookie
- `POST /api/auth/login` — email/password login (including env-seeded `admin`) or `{ demo: true }` demo login (`member` role)
- `POST /api/auth/logout` — clears session cookie
- `GET /api/auth/me` — verifies signed session cookie and returns active user including `role` (`"admin" | "member" | "viewer"`)
- `GET /api/admin/overview` — protected by server-side `requireRole("admin")`; returns `401` when logged out, `403` for `member`/`viewer`, and RBAC/audit metadata for `admin`
- `POST /api/analyze-finances` — validates inputs, computes deterministic runway projection first, and optionally enriches commentary via Anthropic (`claude-sonnet-4-6`) when `ANTHROPIC_API_KEY` is configured

Route protection for `/app/:path*` uses Next.js 16 `src/proxy.ts` plus defense-in-depth server checks in `src/app/app/layout.tsx`, `src/app/app/admin/page.tsx`, and `src/lib/rbac.ts`.

## Local Development

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

Demo credentials on `/sign-in`:
- **Email:** `founder@aliveledger.dev`
- **Password:** `demo1234`
- Or click **Continue with Demo Account**.

## Environment Variables

Copy `.env.example` to `.env.local` for local development.

| Variable | Required | Description |
| --- | --- | --- |
| `AUTH_SECRET` | Recommended in production | Secret used for HMAC-SHA256 session cookie signing (min 16 chars). Falls back to a deterministic dev key when unset for local/preview builds. |
| `ADMIN_EMAIL` | Optional | Email for the idempotently seeded default `admin` account. Never hardcode credentials in source control. |
| `ADMIN_PASSWORD` | Optional | Password for the seeded `admin` account (min 8 chars). Required alongside `ADMIN_EMAIL` to activate the admin account. |
| `ADMIN_NAME` | Optional | Display name for the seeded `admin` account (defaults to `Workspace Admin`). |
| `ANTHROPIC_API_KEY` | Optional | Enables AI CFO commentary in `/api/analyze-finances`. When unset (or if the upstream call fails), the endpoint cleanly returns deterministic engine output. |

## Role-Based Access Control (RBAC)

AliveLedger enforces a hierarchical server-side RBAC model (`viewer` < `member` < `admin`) via `src/lib/rbac.ts`:
- **`admin`**: Full workspace access plus `/app/admin` and `GET /api/admin/overview`.
- **`member`**: Standard founder/operator workspace access (default for Demo Account and public sign-ups). Blocked from admin routes with HTTP `403`.
- **`viewer`**: Read-only role (also the least-privilege fallback for legacy tokens without a role claim). Blocked from admin routes with HTTP `403`.

## Persistence Note (Local/Demo vs. Production Backend)

To deploy immediately on Vercel without requiring an external database:
- **Sessions** are stateless HMAC-SHA256 signed `HttpOnly` cookies.
- **Registered users** are stored in an in-memory map seeded with the demo account (per warm serverless instance).
- **Workspace data** (snapshot inputs, scenarios, cash ledger, alert settings) persists in `localStorage` keyed by user ID through `src/lib/storage.ts`.

For durable multi-device team sync, swap `src/lib/storage.ts` and the user lookup helpers in `src/lib/auth.ts` to Postgres or the Spring Boot / Kotlin API in `backend/`.

## Deterministic Python Tools & Verification

```bash
npx tsc --noEmit
npm run lint
npm run build
node --test tests/test_rbac_smoke.mjs
python -m unittest discover -s tests -v
```

`src/lib/finance.ts` mirrors the deterministic runway math in `tools/runway.py` so projections remain auditable across web and CLI tooling.
