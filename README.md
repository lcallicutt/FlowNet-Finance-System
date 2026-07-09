# FlowNet Finance System

A personal + business **cash flow command center** for a solo founder running
multiple business lines. Track income, expenses, subscriptions, debt, receipts,
and monthly cash flow across six buckets — FlowNet Automation, Savvy Coastal
Travel, AI With Net, Net Threads Co., Digital Products, and Personal.

Built with **Next.js 16 (App Router) · TypeScript · Tailwind CSS v4 · shadcn/ui
· Neon Postgres · Drizzle ORM · Clerk · UploadThing · Recharts**.

## What's inside

| Section | Route | What it does |
|---|---|---|
| Dashboard | `/dashboard` | 10 CEO-style stat cards (income, expenses, net cash flow, business profit, personal spending, upcoming bills, debt, subscriptions, cash available, financial health score), 6-month cash flow chart, weekly focus list, upcoming bills, recent activity |
| Income | `/income` | Full CRUD with bucket/status filters, pending/received/overdue badges |
| Expenses | `/expenses` | Full CRUD with tax-deductible flag, receipt upload/URL, bucket + deductible filters |
| Subscriptions | `/subscriptions` | Recurring costs, billing day, usage level, keep/review/cancel recommendation, cancellable savings total |
| Debt | `/debts` | Balances, APR, minimums, snowball/avalanche payoff ordering, payoff progress bar |
| Business Buckets | `/buckets` | Revenue/expenses/profit/ROI per bucket, best performer, top expense categories, this-month vs all-time |
| Documents | `/documents` | Upload receipts/invoices/statements/tax docs (UploadThing) and attach them to expenses |
| CSV Import | `/import` | Upload a bank/card CSV, map columns (date/description/amount/category/account), pick bucket + sign convention, preview, import; history log |
| Decision Helper | `/decide` | “Can I afford this?” — rule-based verdict (buy now / wait / skip / find cheaper) using your real cash position, saved to history |
| Reports | `/reports` | Any month: income, expenses, net, tax-deductible, subscription total, debt payments, profit by business, personal vs business; save snapshots |

All data is scoped to the signed-in Clerk user. On first sign-in the app
auto-creates your user row and the six default business buckets.

## Setup

### 1. Install dependencies

```bash
npm install
```

### 2. Neon Postgres

1. Create a free project at [neon.tech](https://neon.tech).
2. Copy the **connection string** (Dashboard → Connect; the pooled string is fine).
3. Put it in `.env` as `DATABASE_URL` (see below).

Any standard Postgres works too (the app uses the `pg` driver, so local
Postgres and Neon are interchangeable).

### 3. Clerk

1. Create an application at [clerk.com](https://clerk.com) (enable Email + any social providers you like).
2. From **API Keys**, copy the publishable key and secret key into `.env`.

### 4. UploadThing (optional, for file uploads)

1. Create an app at [uploadthing.com](https://uploadthing.com).
2. Copy the token into `.env` as `UPLOADTHING_TOKEN`.
3. Without it the app still runs — the Documents/Expenses pages fall back to
   paste-a-URL and show a notice.

### 5. Environment variables

```bash
cp .env.example .env
```

| Variable | Required | Purpose |
|---|---|---|
| `DATABASE_URL` | ✅ | Neon/Postgres connection string |
| `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY` | ✅ | Clerk frontend key |
| `CLERK_SECRET_KEY` | ✅ | Clerk backend key |
| `NEXT_PUBLIC_CLERK_SIGN_IN_URL` | ✅ | `/sign-in` |
| `NEXT_PUBLIC_CLERK_SIGN_UP_URL` | ✅ | `/sign-up` |
| `UPLOADTHING_TOKEN` | optional | Enables receipt/document uploads |
| `SEED_USER_ID` | optional | Clerk user id for `npm run db:seed` |

### 6. Create the schema

```bash
npm run db:push
```

### 7. (Optional) Seed sample data

Sign in once, grab your Clerk user id (Clerk dashboard → Users), then:

```bash
SEED_USER_ID=user_xxxxxxxx npm run db:seed
```

This creates the six default buckets (if missing) plus ~3 months of realistic
income, expenses, subscriptions, debts, and decision history. Without
`SEED_USER_ID` it seeds a `user_demo` account (useful for inspecting the DB).

### 8. Run it

```bash
npm run dev        # http://localhost:3000
npm run build && npm start   # production
npm run db:studio  # browse the database with Drizzle Studio
```

## Database

Tables (all user-scoped, cascade on delete): `users`, `business_buckets`,
`income`, `expenses`, `subscriptions`, `debts`, `documents`, `csv_imports`,
`decision_helper_entries`, `monthly_reports`. Schema lives in
`src/db/schema.ts`; aggregate queries in `src/server/queries.ts`; server
actions in `src/server/actions/`.

Notes on derived numbers:

- **Cash available** = all-time *received* income − all-time expenses (an
  estimate from tracked transactions, not a bank balance).
- **Financial health score** (0–100) weighs cash-flow margin (35), debt load vs
  income (30), cash runway (20), and subscription load (15) — see
  `src/lib/finance.ts`.
- **Upcoming bills** projects subscription billing days and debt due days over
  the next 14 days.

## What was completed

- Full schema + Drizzle setup with seed script and default buckets
- Clerk auth (middleware/proxy, sign-in/up, per-user data isolation, first-visit bootstrap)
- Dashboard with all 10 requested cards, cash-flow chart, weekly focus engine
- CRUD (create/edit/delete, filters, validation via Zod) for income, expenses, subscriptions, debts
- Business performance view with ROI, best performer, top categories, charts
- UploadThing receipt/document uploads with attach-to-expense + URL fallback
- CSV import with auto column mapping, date/amount normalization, sign conventions, preview, and import history
- Decision helper with rule-based recommendations persisted to history
- Monthly reports for any of the last 12 months with saveable snapshots
- Responsive layout (desktop sidebar, mobile drawer), dark-slate + teal FlowNet branding
- Verified locally: `next build` clean, ESLint clean, schema push + seed + all aggregate queries exercised against Postgres 16

## What to build next

1. **Debt payoff projections** — amortization timeline and "debt-free by" date per strategy
2. **Budgets & alerts** — per-bucket/category monthly budgets with over-budget warnings and bill reminders (email/push)
3. **Bank sync** — Plaid/Teller integration to replace manual CSV imports
4. **Receipt OCR** — auto-extract vendor/amount/date from uploaded receipts
5. **Invoicing & AR** — send invoices and auto-mark income received/overdue
6. **Quarterly tax estimates** — from tax-deductible totals and profit by business
7. **Multi-currency + Stripe/Gumroad/Etsy connectors** for automatic revenue ingestion
8. **Report export** — PDF/CSV export of monthly reports for your accountant
