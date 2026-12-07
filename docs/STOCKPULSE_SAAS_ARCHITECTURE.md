# STOCKPULSE — SaaS architecture and security

## Current application baseline

The current prototype is a single-page HTML application at `prototype/stockpulse/index.html`. It includes inventory, stock movements, sales-history imports, purchase recommendations, purchase orders, partial receipts, supplier records, insights, scenario simulation, Data Desk and a MapLibre map. Its current persistence key is browser localStorage (`stockpulse_demo_v1`).

That is useful for a local prototype, but it is **not multi-user SaaS persistence**. Local browser storage is device-specific, is not a source of truth, and does not provide organization isolation, roles, server-side authorization, durable audit or subscription management. The demo must remain clearly labelled until a real backend is configured and verified.

## Recommended stack

- Frontend: retain the current HTML prototype during the first transition; move to a typed React/Next.js application when the product architecture is stable.
- Database and Auth: Supabase Postgres + Supabase Auth.
- Tenant authorization: Postgres Row Level Security (RLS) on every tenant-owned table.
- Server-side operations: Supabase Edge Functions or Vercel server routes for privileged workflows and integrations.
- Automation: begin with durable database-backed rule evaluation and scheduled jobs; add n8n only where external orchestration materially reduces maintenance.
- Billing: Stripe subscriptions and customer portal, implemented server-side with signed webhook verification.
- Observability: structured event logs, error tracking and uptime checks.
- File storage: private object storage buckets with organization-scoped paths and policies.

Do not expose a Supabase secret/service-role key, Stripe secret key or email provider credentials in browser code.

## Multi-tenant data model

Every business table has a non-null `organization_id` foreign key. Users access an organization through `organization_members`; membership is the authority for tenant access. Do not trust a client-supplied organization ID without verifying membership in the database.

Core tables:
- organizations
- organization_members
- warehouses
- suppliers
- products
- inventory_balances (authoritative on-hand and reserved balance per SKU and warehouse)
- stock_movements (append-only movement ledger)
- sales_history
- purchase_orders
- purchase_order_receipts
- automation_rules
- automation_tasks
- automation_runs
- activity_events
- integrations
- subscriptions / entitlement snapshots

Use UUID primary keys, timestamptz for event times, numeric for money and quantities, explicit currency codes, constraints for non-negative quantities and indexes for organization_id + common filters.

## Authorization model

Roles:
- owner: organization ownership, billing and all configuration.
- admin: users, settings, integrations and all operational records.
- manager: approve purchasing and manage operational data.
- operator: record inventory, orders and receipts; cannot manage billing or organization membership.
- viewer: read-only access.

RLS must enforce organization membership on SELECT, INSERT, UPDATE and DELETE. For role-restricted actions, use explicit role checks in policies or server-side RPCs. Audit records should be append-only for normal users. Test both allowed and denied cross-tenant access.

Never rely only on a React route guard, hidden button or a client-side organization filter. Never put service-role credentials in frontend JavaScript.

## Data integrity and domain rules

- Inventory balance changes are recorded as append-only stock movement events and applied atomically to inventory_balances.
- The migration exposes apply_stock_movement() for idempotent, role-checked ledger + balance updates; clients cannot write the ledger or balance table directly.
- Purchase-order approval is manager-gated through approve_purchase_order().
- Receipts are posted through receive_purchase_order_line(), which locks the order line, validates quantities and posts only accepted units to stock in the same transaction; damaged/rejected quantities remain excluded. Direct client inserts into receipt records are blocked.
- Incoming quantity is reduced by accepted receipts, not by gross units received.
- Purchase orders and receipts are distinct entities; a purchase order does not increase on-hand stock.
- Supplier metrics use completed observed orders and expose sample size.
- Forecast outputs store source window, method, timestamp and data-quality metadata.
- Every import has a batch record and row-level validation result.
- Use idempotency keys for imports, scheduled rules and external webhooks.
- Use optimistic concurrency/version columns for stock and order updates where needed.

## Automation execution model

1. A scheduler or domain event identifies eligible rules.
2. The rule evaluator reads one organization's records under a trusted server context.
3. It creates an idempotent automation_run and one or more automation_tasks.
4. Each task contains trigger evidence, proposed action, severity, entity reference, owner, status and timestamps.
5. Actions with financial or external impact enter an approval state.
6. Approved work executes through a server-side integration with idempotency and retry limits.
7. Success/failure and provider response are written to an append-only log.
8. A failed run can be retried safely; a repeated trigger must not duplicate tasks or orders.

The browser prototype's automation rules are local demonstration logic only. Production scheduling and actions must run server-side. The migration is a database foundation and must be applied and tested in a separate Supabase project before the frontend is connected. The migration is a database foundation and must be applied and tested in a separate Supabase project before the frontend is connected.

## Security checklist

- Supabase Auth session validation.
- RLS enabled on all exposed tenant tables.
- Policies tested with at least two organizations and multiple roles.
- Private storage buckets and organization-scoped object policies.
- Rate limits for login, imports and AI endpoints.
- File type/size checks, CSV formula-injection protection and malware scanning strategy.
- Input validation on server, not just browser.
- Audit trail for role changes, exports, imports, approvals and destructive actions.
- Secrets in deployment environment variables.
- No personal or customer data in demo seeds, logs or model prompts without a defined lawful basis and retention policy.
- Data export and organization deletion workflow.
- Incident response and backup restore tests.

## Deployment transition

Current Vercel project context: `rightsdesk-stockpulse`; repository `jaimefg19034/rightsdesk`; app path `prototype/stockpulse`. Verify Vercel Root Directory points to `prototype/stockpulse` before assuming a deployment serves the intended app.

Before connecting Supabase:
1. Create/identify the Supabase project.
2. Apply the SQL migration in `supabase/migrations/`.
3. Configure Auth redirect URLs and email settings.
4. Set the project URL and publishable key as Vercel environment variables (never a secret key).
5. Implement sign-in, organization creation and membership onboarding.
6. Replace localStorage as production persistence only after migration/import and tenant tests.
7. Run RLS and end-to-end tests before inviting real companies.

No real cloud sync, user authentication or billing is claimed by this document or by the current prototype.


## Implemented foundation and current boundary · 7 December 2026

The feature branch adds saas.js and forecast.js to the browser workspace. The SaaS control plane supports Supabase Auth, organization creation/switching, invitations, role changes, explicit cloud snapshot upload/download, optimistic concurrency, a cloud task review queue and subscription status. The forecast workspace uses an explainable 28-day moving average with bounded trend adjustment and data-quality labels; it is a baseline, not a validated ML forecast.

Three migrations now define the relational schema, tenant-scoped JSONB snapshots and version-checked snapshot writes. Edge Functions cover invitations, manual/daily automation, approved supplier follow-up, Stripe checkout/portal and signed webhook processing. The daily scheduler is idempotent and honors automation toggles in the snapshot.

**Important:** cloud snapshots currently preserve the full browser workspace as JSONB. The normalized relational tables and transactional stock/purchasing RPCs are a separate database foundation; a full bidirectional sync/import pipeline between snapshots and every normalized table remains required before public launch. The app still has localStorage as its operational state until cloud is configured and selected. No backend is live until a Supabase project is provisioned, migrations applied, functions deployed and secrets configured.

The automation worker reads cloud snapshots, creates explainable tasks and waits for human approval. It does not create purchase orders or send supplier messages autonomously. Email requires an approved late-delivery task and a configured Resend sender. Stripe requires server-side Price IDs and a verified webhook.
