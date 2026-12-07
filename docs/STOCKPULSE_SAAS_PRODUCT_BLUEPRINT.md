# STOCKPULSE — SaaS product blueprint

## Product thesis

STOCKPULSE is an operations-intelligence SaaS for small and medium-sized product businesses, distributors, wholesalers and multi-site operators. It is not intended to replace a full ERP. Its job is to sit above fragmented operational data and help teams answer four questions:

1. What is happening to stock, orders and suppliers?
2. What needs attention now?
3. What action should the team take, and why?
4. Did the action actually improve service, cash tied in stock or supplier performance?

**Positioning:** the operational decision and automation layer for inventory-led businesses.

**Primary value proposition:** fewer stockouts, less excess inventory, faster purchasing follow-up and clearer accountability — using the company's existing Excel files and systems as the starting point.

## Ideal customer profile

Start with one repeatable segment rather than every company:
- Spanish/EU small and mid-sized wholesalers, distributors and product businesses.
- Approximately 100–10,000 active SKUs.
- One to ten warehouses or stock locations.
- Purchasing currently coordinated through spreadsheets, email and a basic ERP/accounting package.
- Recurring supplier lead-time variability and manual replenishment work.
- An operations manager, buyer or owner who can approve purchasing decisions.

Avoid positioning as a generic ERP, accounting system, ecommerce platform or autonomous purchasing agent in the first release.

## Core product pillars

### 1. Inventory intelligence
- Multi-warehouse stock ledger and traceable movements.
- Available, reserved, incoming and safety-stock quantities kept distinct.
- Stock coverage, reorder point, days of supply and excess-stock exposure.
- Sales history import with data coverage and freshness indicators.
- Forecasts must show method, period, confidence/data quality and assumptions.
- SKU-level drill-down and saved operational views.

### 2. Procurement control
- Purchase requisitions and approval queue.
- Supplier-linked replenishment proposals with quantity, expected spend and reason.
- Purchase orders with partial receipts, rejected/damaged units and promised dates.
- Supplier lead-time and on-time/in-full performance based on completed, observed orders only.
- Follow-up drafts for overdue orders; never send without an explicit configured integration and approval.
- Change history for every order and receipt.

### 3. Supplier intelligence
- Supplier directory, contacts, product coverage, terms and verified locations.
- Observed lead time, OTIF, delay frequency, defect/rejection rate and spend.
- Separate declared supplier metrics from measured performance.
- Risk alerts with evidence and sample size; do not overstate conclusions from small samples.
- Supplier comparison by SKU/category and landed cost when source data exists.

### 4. Operations automation
- Rule-based triggers for low stock, late deliveries, supplier risk, excess stock and missing data.
- Tasks generated with a reason, affected entity, priority, owner, due date and status.
- Human approval for purchase commitments, supplier messages and other external actions.
- Retry/error handling and a durable execution log.
- Automation can be disabled per organization and per rule.

### 5. Operations copilot
- Ask questions over the authenticated organization's own data.
- Answers cite the underlying SKUs, orders, receipts, dates and calculations.
- Explain why a recommendation exists and show assumptions.
- Generate drafts and proposed actions; approval gates remain outside the model.
- No fabricated data, hidden calculations or autonomous money movement.

### 6. Data Desk and integrations
- CSV/XLSX import with mapping, preview, validation, duplicate handling and downloadable error report.
- Sales, stock, purchase-order and receipt import paths.
- Export and full organization data portability.
- Integration roadmap: CSV/XLSX first; then accounting/ERP, ecommerce, email and carrier APIs according to validated customer demand.
- Every import records source, timestamp, row counts, errors and mapping version.

## Product information architecture

1. Command Center — daily priorities, stock exposure, open purchasing, overdue deliveries, data freshness.
2. Inventory — SKU catalogue, stock by warehouse, movement ledger, snapshots and saved views.
3. Demand & Planning — observed demand, forecasting assumptions, replenishment calculations and scenario simulation.
4. Purchase Planning — ranked recommendations, proposed spend and approval queue.
5. Purchasing — purchase orders, receipts, partial deliveries, discrepancies and commitments.
6. Suppliers — supplier directory, performance, risk, contacts and locations.
7. Automation Center — rules, task queue, approval gates, drafts, run history and failures.
8. Insights — stock health, working capital, service level, supplier performance and trends.
9. Data Desk — imports, mappings, exports, backups and integration status.
10. Organization Settings — company, locations, users, roles, plan, usage, integrations and audit log.

Keep the current seven-view app's working features. Introduce this structure progressively; do not delete the map, existing purchasing flows, movement ledger, imports, sales history or saved data.

## SaaS requirements (release blockers)

- Real authentication and organization onboarding.
- Organization membership and roles: owner, admin, manager, operator, viewer.
- Strict tenant isolation enforced in PostgreSQL Row Level Security, not only in front-end filters.
- All business records include organization_id; warehouse-scoped records also include warehouse_id.
- No shared demo/localStorage state in production accounts.
- Durable database persistence, server-side authorization and audit events.
- Backups, export, deletion and retention policies.
- Usage limits, plan entitlements and subscription state.
- Error monitoring, structured logs and operational health checks.
- Responsive desktop/tablet/mobile layouts and accessible keyboard workflows.
- Security review, RLS tests and tenant-isolation tests before real customer data.

## Metrics that prove value

Track baseline and post-adoption:
- Stockout incidents and lost-sales proxy (only when sales data supports it).
- Inventory days of supply and excess stock value.
- Replenishment recommendation acceptance rate.
- Time from low-stock signal to approved purchase order.
- Supplier OTIF and observed lead-time variance.
- Overdue purchase-order lines and time to resolution.
- Import success rate and data freshness.
- Automation task completion rate, false-positive rate and human override rate.
- Weekly active operators and retained organizations.

## Commercial validation

Do not assume willingness to pay from feature interest. Interview 10–15 target operators, observe their current spreadsheet/email process, and ask for a real sample file or a paid pilot. Test packaging around number of SKUs, locations, orders and automation volume rather than charging only per seat.

Indicative hypotheses to test, not market facts:
- Starter: single location, basic inventory and import/export.
- Growth: purchasing, suppliers, automation rules and multiple users.
- Scale: multiple warehouses, advanced permissions, integrations, audit and analytics.

Only publish prices after testing onboarding effort, support cost, hosting and willingness to pay.

## Product principles

- Operational truth before decorative AI.
- Explain every recommendation.
- Separate demo data, imported data and verified operational data.
- Never count a proposed or ordered quantity as received stock.
- Never send an external message or commit spend without explicit authorization.
- Preserve data and provide reversible actions.
- Build a reusable SaaS core, not customer-specific forks.
