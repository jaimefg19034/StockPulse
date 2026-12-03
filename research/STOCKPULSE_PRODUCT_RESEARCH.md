# STOCKPULSE — Product and implementation research
Updated: 2026-12-03

## Executive direction
Build a dependable spreadsheet-first inventory decision workspace for small product businesses. The differentiator should be explainable actions and trustworthy data handling, not a long list of speculative AI features.

## Findings and implementation implications

### 1. Spreadsheet import/export is a trust-critical workflow
- SheetJS documents browser parsing from user-selected file bytes via `XLSX.read`, and workbook sheets are explicitly addressable by name. STOCKPULSE should keep file processing in the browser, show the selected worksheet, preview mapped columns, validate before committing, and never silently choose an unexpected sheet.
- Excel date cells can be stored as serial numbers or date objects depending on parser options. Date conversion must be tested with Excel serials, local dates, and timezone boundaries.
- CSV exports can trigger formula injection when untrusted text begins with formula-like characters. OWASP calls out `=`, `+`, `-`, `@`, control characters and locale variants. CSV exports now prefix suspicious text cells with a tab inside the quoted field. This is a spreadsheet-viewing mitigation, not a universal interchange format; keep numeric values numeric and test Excel/LibreOffice behavior.

Sources:
- SheetJS parsing options: https://docs.sheetjs.com/docs/api/parse-options/
- SheetJS dates: https://docs.sheetjs.com/docs/csf/features/dates/
- SheetJS browser import: https://docs.sheetjs.com/docs/solutions/input/
- OWASP CSV Injection: https://wstg.owasp.org/latest/11-Injection/20-CSV_Injection/

### 2. Replenishment needs explainable assumptions
A basic reorder point is average daily demand multiplied by supplier lead time, plus safety stock. The current demo expresses safety stock as demand multiplied by a user-maintained buffer in days:
`reorder point = daily demand × (lead time + buffer days)`.
This is transparent but does not estimate variability. Do not describe it as an AI forecast or claim a service level. A more advanced model should only be introduced after enough complete daily demand and actual lead-time observations exist.

Source:
- Shopify min/max inventory and reorder point guide: https://www.shopify.com/blog/min-max-inventory

### 3. Supplier performance should be based on actual events
The supplier scorecard currently uses manually maintained reliability, order count, and delay count. These are inputs, not verified delivery performance. Next useful data model:
- Purchase order: order ID, supplier, SKU, ordered quantity, order date, promised date, unit cost, status.
- Receipt: order ID, received date, received quantity, rejected/damaged quantity.
- Derived measures: on-time-in-full rate, average and median lead time, lead-time variability, short-ship rate, and price variance.
- Always show sample size and period; do not score suppliers from tiny samples.

### 4. Map integrity
The current map is a stylized network visualization with illustrative city anchors. The next genuine map iteration requires user-supplied supplier/warehouse addresses or coordinates, explicit permission to geocode them, and a real map provider. Until then, label geography as illustrative and do not imply live tracking, actual route distances, or shipment status.

### 5. Alerting
Alerts should be deterministic, actionable, and traceable:
- Critical stock: estimated coverage compared with lead time.
- Reorder point: on-hand plus inbound compared with reorder point.
- Excess stock: coverage threshold and cost value.
- Supplier warning: clearly label reliability/delay inputs and their source.
Each alert should link to the relevant workflow and explain the rule that triggered it. Avoid push-alert claims while the app is local-only.

## Prioritized next build sequence

| Priority | Feature | Why it matters | Acceptance criteria |
|---|---|---|---|
| P0 | Browser QA for Excel/CSV | Prevents data loss and false confidence | Test CSV separators, quoted fields, duplicates, malformed rows, Excel serial dates, multiple sheets, large files, empty sheets, formula-like strings, exports in Excel/LibreOffice |
| P0 | Import preview quality report | Builds trust before modifying stock | Show rows scanned/accepted/rejected, duplicate SKUs, unknown suppliers, missing optional values, and before/after counts |
| P1 | Purchase order + receipt import | Turns supplier data into operational history | Import and reconcile ordered vs received quantities, dates, partial deliveries and duplicate IDs |
| P1 | Supplier performance scorecard | Converts manually entered ratings into measurable performance | Display sample count, time period, on-time-in-full and lead-time statistics |
| P1 | Working-capital analysis | Explains cash tied up in stock | Separate stock value, inbound value, excess-stock estimate and proposed purchase spend; label all calculations |
| P2 | Configurable sales history window | Avoids hiding partial-period bias | User selects start/end dates; show coverage and warn if full period cannot be verified |
| P2 | Real geographic map | Makes supplier network genuinely useful | Address/coordinate fields, explicit geocoding consent, provider attribution and no false tracking claims |

## Validation gates
Before charging customers or connecting live business systems:
1. Interview at least 10 small product-business operators.
2. Observe at least 3 real inventory spreadsheet workflows with permission and anonymized data.
3. Run 2 supervised pilots.
4. Measure import success rate, time to first useful recommendation, recommendation acceptance, stockout/overstock impact, and correction rate.
5. Keep customer data private and obtain adult/guardian support before contracts, paid services, public commercial launch, or handling real business data.


## Sales-history completeness control — 2026-12-03
A sales export is not necessarily a complete observation window. The import workflow now requires the user to state the covered start/end dates. Daily demand is normalized by the inclusive number of covered calendar days, not a hard-coded 30-day denominator. The user must separately confirm either (a) that history is complete for each SKU represented, or (b) that the export covers the full catalogue, including SKUs with zero sales. With neither confirmation, imported transactions remain available for the chart/history but existing demand inputs are preserved; the import cannot silently change reorder recommendations. A full-catalogue confirmation permits absent SKUs to be set to zero for that period. This is still an explicit user assertion, not an independently verified completeness check. Browser testing with overlapping periods and duplicate exports remains outstanding.


## Imported-text rendering safety — 2026-12-03
Product and supplier fields can originate in user-supplied CSV/XLSX files. Dynamic values in the main inventory, command-centre queue, purchasing recommendations, scenario table and supplier cards are now HTML-escaped before insertion into markup. This reduces stored HTML/script injection risk in those principal views. It is not a complete security audit: all render paths, attributes, map labels, modal content and future features still require a systematic review and browser-based harmless-payload testing.


## Network visualization and visual system — 2026-12-03
The supplier network view has been upgraded as a stylized operational visualization: layered ocean/grid/terrain textures, restrained HUD metadata, stronger panel hierarchy, animated route pulses, a pulsing central hub, and more deliberate node/risk styling. Existing interactions remain: selecting a supplier, route visibility, pan/zoom, keyboard selection, and risk coloration based on manually entered supplier fields.

This remains a conceptual network map. City anchors are illustrative and are not geocoded supplier addresses. Animated route particles are decorative direction cues, not vehicle/shipment telemetry. Do not describe the map as a real geographic map or live tracking. A true map iteration should begin only after collecting supplier addresses/coordinates with permission and selecting a tile provider with clear attribution, privacy, and usage terms. MapLibre GL JS is a credible open-source rendering option for a future genuine vector map; it renders vector tiles in-browser and supports custom styles and interactive controls (https://maplibre.org/maplibre-gl-js/docs/; https://maplibre.org/projects/gl-js/). A tile source and its terms are still required; the library itself does not provide production map data.

Design direction follows decision-centric dashboard principles: calm density, strong typographic hierarchy, restrained color, purposeful motion, and fewer decorative elements that do not help interpret operational state. Motion must remain optional through the prefers-reduced-motion media query. References: https://www.thisisuntapped.com/insights/dashboard-and-digital-product-trends-for-2026 ; https://www.aydesign.ai/blog/saas-ui-design-trends-2026 ; https://www.triamorphsystems.com/insights/ui-ux-design-saas-dashboards-data-visualization .

Outstanding: browser-based visual QA on desktop and iPhone; validate touch drag and SVG animation performance; inspect all views for consistency and contrast. No screenshot-based visual QA has been completed in this iteration.
