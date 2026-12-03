# STOCKPULSE — Customer research and product thesis

**Date:** 3 December 2026  
**Status:** product hypothesis; no customer validation or paying customers yet.

## Executive decision

Build a decision-support layer for small product businesses that already track stock in spreadsheets or basic software. Do not attempt to replace accounting, POS, ecommerce, or ERP systems in v1.

The product's job: turn a messy stock/sales export into a short, explainable list of decisions:
- what is likely to run out and when;
- what is overstocked or slow-moving;
- what to reorder, in what quantity, and why;
- which supplier or data issue makes the recommendation uncertain.

The differentiator is not "AI inventory". It is low-friction setup, transparent maths, and recommendations that owners can challenge and act on.

## Evidence and what it does (and does not) prove

### Operator pain
An inFlow/OvationMR survey of 400 business owners, operations managers and general managers across 30 industries, conducted in March 2026, reports:
- 85% use spreadsheets to track inventory;
- 44% experience stockouts at least monthly;
- 44.8% identify inaccurate inventory data as a major challenge;
- 37.5% cite overstock;
- supplier reliability is cited by 52%;
- 92% report being satisfied or somewhat satisfied with their current approach.

Source: [inFlow, State of Inventory Management 2026](https://www.inflowinventory.com/blog/state-of-inventory-management-2026/).

**Interpretation:** spreadsheet usage and stock issues are real, but satisfaction is high. This is not proof that spreadsheet users want another tool or will pay to switch. We must sell measurable improvement, not a dashboard.

A Global Payments survey of 200 US small and mid-sized retailers (June 2025) found:
- 23% only discover an item is out of stock when a customer tries to buy it;
- 57% rely on manual inventory counts;
- one-third say inventory does not sync with their POS;
- 45% cite cost as a barrier to adopting inventory solutions and 28% cite training.

Source: [Global Payments, Unpacking the truth about retail inventory](https://www.globalpayments.com/insights/unpacking-the-truth-about-retail-inventory-report).

**Caveat:** US sample, vendor-sponsored research; directional only, not a Spain market estimate.

A 2026 small-business outlook summary reports inventory management time, manual data-entry errors, scanning challenges, learning curve and setup time as pain points/barriers.

Source: [HandiFox, Small Business Outlook 2026](https://www.handifox.com/handifox-blog/small-business-outlook-2026-report).

### Product feedback from existing software users
G2's small-business inventory category summarizes feedback including:
- setup and integrations can be complicated;
- data syncing may be slow;
- forecasting rules and reports can take time to learn;
- users want more customizable and useful dashboards.

Source: [G2, Inventory Control Software for Small Business](https://www.g2.com/categories/inventory-control-software/small-business).

**Interpretation:** onboarding, clarity, reliable imports, and explainable recommendations may be more defensible than adding more features.

## Spanish market and competition

The Spanish inventory category is crowded:
- **Zoho Inventory:** free tier with limits and paid plans; strong for shops/ecommerce.
- **Odoo:** inventory app available in a free single-app setup; broad configurable ERP.
- **Holded:** Spanish SME suite with inventory add-ons and invoicing/accounting.
- **Factusol / Sage 50:** established commercial and stock management options.
- **Stockagile:** retail inventory and omnichannel focus.
- **inFlow / Cin7 / Katana / Sortly:** international options for distribution, manufacturing, or asset/material tracking.

Useful comparison sources:
- [Hack'celeration, inventory software comparison 2026](https://www.hackceleration.com/es/labs/mejor/software-gestion-inventario)
- [Hack'celeration, small-business inventory software 2026](https://www.hackceleration.com/es/labs/mejor/programa-inventario-pequenas-empresas)
- [elige.software, inventory programs and pricing](https://elige.software/inventario/)
- [Capterra, inventory software pricing 2026](https://www.capterra.com/resources/inventory-management-software-pricing/)

**Positioning consequence:** do not compete on "we also track stock". Existing products already do that, often cheaply or free. Compete on a focused workflow for businesses whose stock data lives in Excel/CSV and who need a reliable purchasing decision without implementing a full ERP.

## Initial customer hypothesis

Test product-based micro and small businesses in Spain that:
- hold physical stock;
- have a small catalogue (initially 50–2,000 SKUs);
- have at least several months of sales history;
- currently use Excel, exports, or a basic POS;
- make replenishment decisions manually;
- do not need complex manufacturing, serial numbers, or multi-warehouse ERP in the first pilot.

Potential interview groups: independent retail, small distributors/wholesalers, specialist stores, and small ecommerce operators. Do not assume one segment is best until interviews show repeatable pain.

## What to build first

### Core workflow
1. Import a stock CSV and a sales-history CSV using a documented template.
2. Validate columns, dates, duplicates, negative stock and missing SKU mappings.
3. Calculate daily average demand using a transparent recent-history window.
4. Calculate lead-time demand and safety stock using editable assumptions.
5. Produce reorder suggestions with quantity, expected cover, urgency and an explanation.
6. Flag slow-moving/overstocked items separately.
7. Let the owner edit assumptions, dismiss/approve suggestions, and export a draft purchase order CSV.
8. Keep an audit trail of decisions and data freshness.

### MVP boundaries
- Local demo data first; no live integrations, supplier ordering, payment, or AI claims.
- No automatic purchase orders or autonomous buying.
- No accounting, invoicing, POS, ecommerce, barcode hardware, or multi-warehouse replacement.
- No legal/tax compliance claims.
- CSV import/export first; future connectors only after pilots show which ones matter.
- Forecasts are estimates; show assumptions and confidence/data-quality warnings.

## What companies may be missing (test, don't assume)
1. **Trustworthy stock accuracy:** reconcile physical counts, sales and receipts; show when data was last updated.
2. **Useful reorder alerts:** not merely "low stock"; explain demand, lead time and safety buffer.
3. **Supplier reliability visibility:** capture actual versus promised delivery times and short shipments.
4. **Cash tied up in slow stock:** identify items with no recent movement and estimated capital tied up.
5. **Simple onboarding:** import templates, mapping help, error explanations and sample data.
6. **Actionable daily view:** a short queue of decisions, not a complex ERP dashboard.
7. **Human override:** owner can change a recommendation and record why.
8. **Multi-channel mismatch:** highlight when store, ecommerce and spreadsheet numbers disagree (later, after integration access).

## Validation plan

Conduct 10 discovery interviews before charging or processing live customer data. Ask:
- Show me how you decide what to reorder.
- What was the last stockout or overstock incident? What did it cost or disrupt?
- How do you know the quantity on the spreadsheet is correct?
- Which systems or exports do you use, and how often are they updated?
- What happens when a supplier delivers late or short?
- What have you tried, and why did you keep or abandon it?
- Can you show a sanitized example of the file/process?
- Who decides and pays for inventory software?

Do not lead with the product or ask only "would you use this?"

Internal decision thresholds (targets, not market facts):
- 5/10 interviewees describe the same frequent, costly decision problem;
- 3 can share a sanitized workflow/export for a supervised prototype;
- 2 agree to a time-boxed pilot;
- at least 1 demonstrates credible willingness to pay or commits to a paid pilot once legal/guardian requirements are met.

If users are happy with Excel and cannot quantify a problem, pivot or stop.

## Metrics for a pilot

- time spent preparing replenishment decisions;
- stockout incidents for selected SKUs;
- excess stock / days of cover for selected SKUs;
- percentage of recommendations accepted, edited or rejected;
- forecast error versus actual demand;
- data freshness and discrepancy rate;
- value of stock purchases deferred or stockouts avoided (only when measured and attributable).

## Pricing hypotheses (not validated)

Do not publish a price yet. Test:
- one-off assisted setup / data cleanup;
- monthly decision-support subscription based on SKU count or locations;
- higher tier for multiple locations or supplier lead-time tracking.

Avoid charging per seat as the primary model if the owner values outcomes rather than user count. Test willingness to pay before setting numbers.

## Risks and mitigations

- **Crowded category:** narrow the first job to purchasing decisions from exports; don't build a generic ERP.
- **Bad input data:** validate imports and show warnings; never imply precise forecasts from incomplete data.
- **Seasonality and small samples:** label simple estimates; don't present them as advanced AI forecasting.
- **Supplier variability:** track actual lead times only when the customer supplies data.
- **Low willingness to switch:** coexist with existing POS/accounting systems; CSV in/out.
- **Trust:** never auto-order or alter stock records without explicit approval.
- **Founder age:** guardian/adult involvement before contracts, payments, public commercial activity or processing real business data.

## Sources
- inFlow / OvationMR, [State of Inventory Management 2026](https://www.inflowinventory.com/blog/state-of-inventory-management-2026/)
- Global Payments, [Unpacking the truth about retail inventory](https://www.globalpayments.com/insights/unpacking-the-truth-about-retail-inventory-report)
- G2, [Inventory Control Software for Small Business](https://www.g2.com/categories/inventory-control-software/small-business)
- HandiFox, [Small Business Outlook 2026](https://www.handifox.com/handifox-blog/small-business-outlook-2026-report)
- Hack'celeration, [Software comparison](https://www.hackceleration.com/es/labs/mejor/software-gestion-inventario)
- elige.software, [Spanish inventory software and pricing](https://elige.software/inventario/)


## Feature benchmark refresh — 3 December 2026

A current scan of small-business inventory tools reinforces that generic stock lists and low-stock alerts are table stakes, not differentiation:
- Entry-level tools commonly advertise low-stock thresholds, reorder quantities, CSV import/export and basic reports.
- More advanced systems compete on barcode/QR workflows, multi-location stock, purchase-order lifecycle, channel/POS synchronisation, supplier lead-time visibility and batch/serial traceability.
- Forecasting and integrations are often tier-gated or aimed at more complex operators; trying to replicate a full ERP would expand scope and cost before product-market fit.

Sources reviewed:
- [TomsGrid — Inventory management software comparison, updated 26 Nov 2026](https://tomsgrid.com/inventory-management-software)
- [Capterra — Inventory system capabilities and selection guidance](https://www.capterra.com/resources/recommendations-for-inventory-management-systems/)
- [StockFlow — Product feature overview](https://www.stockflowsystems.com/)
- [Shopify — Inventory management app features, 9 Mar 2026](https://www.shopify.com/blog/inventory-management-app)

**Product decision:** keep the CSV-first decision-support wedge. Prioritise trustworthy import validation, explainable risk alerts, an audit/activity timeline, and scenario testing before barcode scanning or live integrations. Multi-location and supplier purchase-order workflows should be tested in interviews, not assumed. This is desk research, not hands-on product testing or customer validation.


## Spreadsheet onboarding benchmark (3 December 2026)
Competitor research reinforces that spreadsheet import/export is expected functionality, not a standalone differentiator. Several inventory products support flexible column mapping, validation previews and exports; some add reversible imports or reusable templates. Examples reviewed: Cleverence documents XLSX/XLS/CSV imports and exports with column mapping (<https://www.cleverence.com/inventory/features/excel-csv-exchange/>); StockFlow describes flexible CSV/Excel imports and exports (<https://www.stockflowsystems.com/features/csv-bulk-import>); Vintaflow describes reusable mappings, row-level validation and rollback (<https://www.vintaflow.com/features/data-imports/>); Supply Chain Manager describes multi-file imports for products, inventory, suppliers, purchase orders and transactions (<https://supplychainmanager.app/features/data-importer>); CISS describes import mapping and validation before committing (<https://cissltd.com/features/import-export/>).

Product implication: Excel import is table stakes. The differentiator must be what happens after ingestion: explainable recommendations tied to source rows, data-quality scoring, actual sales-history-based demand, supplier delivery reliability and measurable business outcomes. Avoid claiming generic AI or predictive accuracy before a validated dataset and benchmark exist.
