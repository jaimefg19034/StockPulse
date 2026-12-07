# STOCKPULSE — execution roadmap

## Phase 0 — protect the prototype (now)
- Work on a feature branch; do not overwrite the user's current main branch.
- Preserve all current working flows and seed/demo data.
- Add a transparent automation centre with local rules, approval queue and event history.
- Label local-only execution honestly.
- Run syntax, structural and browser checks.

## Phase 1 — validate the operational wedge
- Interview target wholesalers/distributors and operations managers.
- Collect anonymized examples of inventory, sales, supplier and purchase-order spreadsheets.
- Measure time spent on replenishment, overdue supplier follow-up and monthly stock reviews.
- Choose one initial ICP and one primary workflow.
- Secure 2–3 design partners and at least one paid pilot before expanding integrations.

## Phase 2 — SaaS foundation
- Supabase Auth and organization onboarding.
- Multi-tenant Postgres schema and RLS.
- Membership roles and invitations.
- Migrate inventory, supplier, warehouse, sales, purchase-order and receipt data.
- Cloud persistence, import batches, audit events and data export.
- Tenant-isolation tests and backup/restore test.

## Phase 3 — core product depth
- Multi-warehouse stock balances and reservations.
- Replenishment engine with configurable service level, safety stock, lead-time variability and MOQ/pack size.
- Purchasing approvals, budgets and order lifecycle.
- Supplier scorecards based on observed data and minimum sample size.
- Demand forecast comparison against naive baselines; display forecast error.
- Operational KPI dashboard with drill-down to source records.

## Phase 4 — reliable automations
- Rule builder with trigger, conditions, schedule, action, scope and approval policy.
- Durable job queue, retries, idempotency and dead-letter handling.
- Email drafts and later sending through a verified connected provider.
- Approved purchase order generation; never autonomous dispatch by default.
- Notification preferences and escalation rules.
- Execution monitoring and automation ROI metrics.

## Phase 5 — integrations and commercial readiness
- CSV/XLSX remains first-class.
- Prioritize integrations requested by design partners: accounting/ERP, ecommerce, email and shipping.
- Stripe billing, entitlements, usage metering and customer portal.
- Documentation, onboarding, support and status page.
- Security review, privacy documentation, GDPR processes and terms.
- Pricing tested with actual pilots.

## Definition of done for public SaaS launch
- Separate organizations cannot read or mutate each other's data.
- Auth, roles and billing enforced server-side.
- No critical operation depends on browser localStorage.
- Imports are reversible/auditable and tested against messy real files.
- Purchase orders and receipts reconcile exactly.
- Automations are idempotent, observable and approval-gated.
- A customer can onboard, import, invite colleagues, execute the main workflow and export their data without developer intervention.
- Error monitoring, backups, restore drills and support process exist.


## Delivery update · 7 December 2026

Implemented in the current feature branch: protected prototype changes; local automation centre; Demand Intelligence with a transparent 28-day moving-average baseline and bounded trend; Supabase browser connection; Auth; organization creation/switching; member invitations and role management; versioned cloud workspace snapshots with optimistic concurrency; cloud automation task queue; authenticated manual and daily scheduled Edge Function runs; approved supplier follow-up email; Stripe checkout, customer portal and signed webhook foundations; deployment documentation and CI checks.

**Deployment still pending:** no Supabase project has been provisioned, migrations have not been applied to a live database, Edge Functions and secrets are not deployed, Stripe/Resend are not configured, and no two-tenant production security test has run. Cloud snapshots are currently JSONB; normalized relational synchronization remains a launch milestone.

### Immediate next milestones
1. Create Supabase project; configure Auth URLs/SMTP; apply all three migrations in order.
2. Deploy Edge Functions and set secrets from docs/STOCKPULSE_SUPABASE_DEPLOYMENT.md.
3. Test two organizations, five roles, snapshot concurrency, invitation and automation permissions.
4. Test Stripe in test mode and Resend using a verified sender.
5. Implement snapshot-to-relational synchronization for products, suppliers, warehouses, sales, orders and receipts.
6. Validate the product with 2–3 design partners and at least one paid pilot before building Shopify/accounting integrations.
