# STOCKPULSE — Inventory intelligence lab

**Status: prototype built; customer demand not yet validated.**  
**Budget: 0 €. Demo uses fictional data only.**

STOCKPULSE is a decision-support concept for small product businesses. It turns inventory and sales data into explainable purchasing decisions: what may run out, what is overstocked, what to reorder, and why.

It is **not** a replacement for POS, accounting, ecommerce or ERP systems. The initial wedge is a simple CSV-first workflow for businesses that currently make replenishment decisions in spreadsheets or basic tools.

## Start here
- [Open the functional demo source](prototype/stockpulse/index.html)
- [Customer research, competition and validation](research/STOCKPULSE_CUSTOMER_RESEARCH.md)
- [MVP specification](product/STOCKPULSE_MVP.md)
- [CEO and company operating model](company/OPERATING_MODEL.md)
- [Build and validation board](TASKS.md)

## Demo
Open `prototype/stockpulse/index.html` in a browser. It is a standalone, browser-only prototype with fictional data and localStorage persistence. It includes a responsive command centre, inventory management, reorder suggestions, supplier cards, a schematic supplier-network map, SVG demand and stock-health charts, a what-if scenario simulator for demand shocks and supplier delays, insights, a local audit timeline, product editing, stock adjustments, quoted-field CSV import with row validation, an Excel/CSV Data Desk with automatic column mapping and preview-before-import, XLSX/CSV export and demo reset. Sales-history import (SKU/date/quantity) calculates a transparent 30-day average demand for matching SKUs and updates the demand chart. Excel parsing uses a browser-side SheetJS library; the first worksheet is read and the workbook is not uploaded to a STOCKPULSE server.

No real integrations, supplier orders, external API calls or AI forecasting are connected. Suggestions use a transparent baseline formula and are not guarantees. The scenario simulator is an assumption-based stress test, not a predictive model; changing its sliders does not modify inventory or send orders.

## Product thesis
The opportunity is not another generic inventory tracker. Existing systems already offer stock management, often with free tiers. The hypothesis is that smaller operators may value faster setup, reliable spreadsheet import, clear data-quality warnings and explainable purchase recommendations without adopting a full ERP.

## Validation before commercialization
Interview 10 operators, observe their current purchasing workflow, test sanitized/fictional data, and seek two supervised pilot expressions of interest. Measure recommendation acceptance, time spent, forecast error, stock discrepancies and stockout/overstock impact. Do not claim demand or revenue until measured.

## Company and CEO
The CEO and operating responsibilities are mapped in the MVP plan. No fictional executive appointments are made. Roles will initially be responsibilities held by the founder/advisors, and formal company/legal/payment decisions require an adult/guardian because the founder is a minor.

## Archived directions
SPARK and LEADBACK are retained as historical hypotheses, not active products.
