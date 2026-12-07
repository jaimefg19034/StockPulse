# STOCKPULSE — execution roadmap

## Product direction

STOCKPULSE is an **operations intelligence and exception-automation platform**, not an inventory app. Its primary loop is detect → explain → recommend → approve → execute → verify. Inventory remains the operational data foundation, while the customer-facing value is fewer avoidable exceptions, better purchasing decisions and less manual follow-up.

See [STOCKPULSE Product Strategy](STOCKPULSE_PRODUCT_STRATEGY.md) for product hierarchy, automation safety rules, metrics and scope boundaries.

## Phase 0 — protect and reframe the product
- Preserve all existing inventory, map, supplier, sales, purchasing, import and analytics workflows.
- Make the home screen exception- and action-first; keep inventory metrics secondary.
- Promote the Operations Automation Center and purchasing/supplier workflows.
- Keep simulator, map and detailed SKU management as supporting tools.
- Make all local-only and demo data boundaries explicit.
- Run syntax, structural and browser checks after each change.

## Phase 1 — prove one operational wedge

Primary workflow: spreadsheet import → data validation → exception detection → human decision → approved purchase order → partial receipt → supplier follow-up → verified closure.
- Interview wholesalers, distributors and product-business purchasing managers.
- Observe weekly purchasing and supplier follow-up work rather than asking only for feature requests.
- Collect anonymized, messy CSV/XLSX files with products, sales, suppliers, orders and receipts.
- Measure time spent on replenishment, overdue supplier follow-up and stock reviews.
- Recruit 2–3 design partners and obtain at least one paid pilot before broad integrations.
- Track time-to-first-action, false positives, acceptance rate and task completion.

## Phase 2 — operational reliability
- Complete the snapshot-to-relational synchronization pipeline.
- Make CSV/XLSX import mapping, validation, preview, reversible import batches and audit trail first-class.
- Reconcile purchase orders, partial receipts, stock movements and balances exactly.
- Add source-record drill-down to every high-priority exception.
- Add data-quality checks for missing supplier links, lead times, units and identifiers.
- Establish stable task fingerprints, deduplication, retries, failure states and notification policy.

## Phase 3 — purchasing and supplier intelligence
- Replenishment engine with configurable service level, safety stock, lead-time variability, MOQ and pack size.
- Purchase approvals, budgets, approval limits and full order lifecycle.
- Supplier scorecards based on observed delivery events, minimum sample size and clearly separated declared metrics.
- Exception prioritization by urgency, impact and data confidence.
- Multi-warehouse balances and reservations.
- Demand forecast comparison against naive baselines; display forecast error and sample size.

## Phase 4 — reliable automation execution
- Rule configuration: trigger, conditions, schedule, scope, action, owner and approval policy.
- Durable job queue, retries, idempotency, dead-letter handling and execution history.
- Notification preferences and escalation rules.
- Draft supplier communications and later sending through a verified connected provider.
- Approved purchase-order generation; never autonomous dispatch by default.
- Automation ROI and quality metrics: acceptance, false positives, completion time and failures.

## Phase 5 — SaaS and integrations
- Supabase Auth, organization onboarding, roles, RLS and tenant-isolation tests.
- Relational cloud persistence, backups, restore drills and export.
- Stripe billing, entitlements, usage metering and customer portal.
- Prioritize only integrations requested by design partners: accounting/ERP, ecommerce, email and shipping.
- Security review, privacy documentation, GDPR processes, terms, support and status page.
- Pricing tested with actual pilots.

## Definition of done for public SaaS launch
- Separate organizations cannot read or mutate each other's data.
- Auth, roles and billing enforced server-side.
- No critical operation depends on browser localStorage.
- Imports are reversible/auditable and tested against messy real files.
- Purchase orders and receipts reconcile exactly.
- Automations are idempotent, observable, approval-gated and recoverable.
- Every recommendation links to source records and shows its assumptions.
- A customer can onboard, import, invite colleagues, execute the main workflow and export their data without developer intervention.
- Error monitoring, backups, restore drills and support process exist.

## Delivery status · 7 December 2026

Merged into main: local Operations Automation Center, Demand Intelligence moving-average baseline, Supabase SaaS foundation, organization/membership flows, versioned cloud snapshots, cloud automation task queue and Edge Functions, documentation and CI quality gate. The desktop sidebar scroll fix is also included.

A follow-up feature branch is reframing the dashboard and navigation around operations intelligence and adding a fifth data-quality automation rule, with duplicate suppression across dismissed tasks.

**Not deployed/configured:** no Supabase project has been provisioned; migrations and Edge Functions have not been applied to a live project; secrets, email and Stripe are not configured; no live two-tenant security test has run. Cloud persistence currently uses explicit JSONB workspace snapshots; normalized relational synchronization remains required before public SaaS launch.

## Immediate next milestones
1. Complete operations-first dashboard and exception queue hierarchy.
2. Validate local and cloud data-quality automation, task deduplication and permissions.
3. Run GitHub Actions and Vercel Preview checks on the feature branch.
4. Review the merged production deployment in the existing Vercel project.
5. Provision Supabase only after confirming the project owner, region and free-tier limits; apply migrations in order.
6. Complete snapshot-to-relational synchronization and live tenant-isolation tests.
7. Run the end-to-end purchasing and partial-receipt workflow on anonymized real workbooks.
8. Validate with design partners before adding broad integrations or marketing ROI claims.