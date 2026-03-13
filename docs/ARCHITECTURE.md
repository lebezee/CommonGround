# CommonGround - Body Corporate Administration Tool

## Context

A tool for trustees of small complexes (2-10 units) in South Africa to manage levy billing, track payments, and give owners visibility into their accounts. Replaces manual spreadsheets/emails with a proper web app.

**Stack**: Next.js 15 (App Router) + Supabase (Auth, Postgres, RLS) + Tailwind CSS + shadcn/ui
**Auth**: Email/password, trustees invite owners
**Currency**: ZAR (stored as cents to avoid floating-point issues)
**Levies**: Both fixed-amount and PQ-based (Participation Quota per Sectional Titles Act)

---

## Phase 1: Project Setup

Initialize Next.js in the existing repo, connect Supabase, install UI dependencies.

```bash
npx create-next-app@latest . --typescript --tailwind --eslint --app --src-dir --import-alias "@/*"
npm install @supabase/supabase-js @supabase/ssr
npx shadcn@latest init
npx shadcn@latest add button card input label table dialog select badge form toast tabs dropdown-menu sheet avatar separator
npm install zod react-hook-form @hookform/resolvers date-fns lucide-react recharts
```

Create Supabase client utilities:
- `src/lib/supabase/client.ts` — browser client
- `src/lib/supabase/server.ts` — server client (cookies-based)
- `middleware.ts` — auth token refresh, protects `/(dashboard)` routes

Create shared utilities:
- `src/lib/formatters.ts` — `formatZAR(cents)`, `formatDate()`
- `src/lib/constants.ts` — roles, statuses, payment methods, levy types
- `src/lib/validators.ts` — Zod schemas for all forms

---

## Phase 2: Database Schema + RLS

Migration files under `supabase/migrations/`:

### Tables

| Table | Purpose | Key Columns |
|---|---|---|
| `schemes` | The complex | name, address, num_units, financial_year_start |
| `units` | Individual units | unit_number, floor_area_m2, pq_value, owner_name, owner_email |
| `profiles` | Users (linked to auth) | scheme_id, role (`trustee`/`owner`), unit_id |
| `levy_configs` | Levy rules | levy_type (`fixed`/`pq_based`), total_budget, fixed_amount, is_special |
| `invoices` | Per-unit levy bills | unit_id, levy_config_id, period_start/end, amount_cents, status, due_date |
| `payments` | Payment records | invoice_id, unit_id, amount_cents, payment_date, payment_method, reference |

### DB Functions
- `recalculate_pq(scheme_id)` — recomputes PQ values from floor areas
- `get_unit_balance(unit_id)` — returns outstanding balance in cents
- `auth.scheme_id()` / `auth.is_trustee()` — RLS helpers

### RLS Rules
- All tables scoped by `scheme_id`
- Trustees: full CRUD on their scheme's data
- Owners: read-only, restricted to their own unit's invoices/payments

### Seed Data
- 1 test scheme, 4 units, 1 trustee, 2 owners, sample invoices + payments

---

## Phase 3: Auth Flow

| Route | Purpose |
|---|---|
| `(auth)/login/page.tsx` | Email/password login |
| `(auth)/register/page.tsx` | Create scheme + first trustee account |
| `(auth)/accept-invite/page.tsx` | Owner accepts email invite, sets password |
| `api/invitations/route.ts` | Trustee sends invite email (POST) |

Dashboard layout (`(dashboard)/layout.tsx`) acts as auth guard — redirects unauthenticated users, provides role/scheme context.

---

## Phase 4: Unit Management

| File | Purpose |
|---|---|
| `(dashboard)/units/page.tsx` | List all units with PQ summary |
| `(dashboard)/units/[unitId]/page.tsx` | Unit detail + invoice history |
| `components/units/unit-form.tsx` | Create/edit unit (triggers PQ recalc) |
| `components/units/unit-card.tsx` | Unit summary card |
| `components/units/pq-summary.tsx` | PQ distribution visualization |

---

## Phase 5: Levy Config + Invoice Generation

| File | Purpose |
|---|---|
| `(dashboard)/levies/page.tsx` | Manage levy configurations |
| `(dashboard)/invoices/page.tsx` | Filterable invoice list |
| `(dashboard)/invoices/generate/page.tsx` | Bulk generation wizard |
| `(dashboard)/invoices/[invoiceId]/page.tsx` | Invoice detail |
| `api/invoices/generate/route.ts` | Bulk create invoices (POST) |
| `lib/levy-calculator.ts` | `calculateUnitLevy()` — fixed: returns fixed_amount; PQ: returns total_budget × pq_value |

---

## Phase 6: Payment Recording

| File | Purpose |
|---|---|
| `(dashboard)/payments/page.tsx` | Payment list |
| `(dashboard)/payments/record/page.tsx` | Record payment form |
| `components/payments/payment-form.tsx` | Select unit → invoice → enter amount/method/ref |
| `components/payments/payment-table.tsx` | Reusable payment data table |

Auto-updates invoice status: `issued` → `partially_paid` → `paid`

---

## Phase 7: Trustee Dashboard (`/overview`)

KPI cards:
- Total Levies Raised (current month)
- Total Collected (current month)
- Outstanding Balance (all arrears)
- Collection Rate (%)

Plus: arrears table (units with outstanding balances) and 6-month collection chart (recharts bar chart).

---

## Phase 8: Owner Portal (`/my-account`)

Owners see:
- Outstanding balance (prominent card, green if R0, red if owing)
- List of their invoices with statuses
- Payment history

Navigation is role-aware — owners only see "My Account", trustees see the full menu.

---

## Verification

1. **Trustee flow**: Register → add units → verify PQ calc → create levy → generate invoices → record payments → check dashboard stats
2. **Owner flow**: Accept invite → login → see balance + payment history
3. **RLS**: Owner cannot see other units' data or write payments
4. **Mobile**: All pages responsive at 375px width
5. **Financial accuracy**: PQ levy amounts sum correctly to total budget; ZAR formatting shows "R" prefix with 2 decimals
