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


## Real geospatial map architecture — 2026-12-03

### Implementation in the prototype
The former hand-drawn Iberia silhouette and fictional supplier-city anchors have been removed. The Suppliers view now loads MapLibre GL JS 6.20.0 from its official ESM CDN and uses a real OpenStreetMap raster tile layer (`https://tile.openstreetmap.org/{z}/{x}/{y}.png`). The initial camera is centered on the Iberian Peninsula. The view switch changes to a world-scale globe projection. Map navigation, zoom, scale, live center/zoom readout, attribution, and a darkened low-saturation raster treatment are included.

Supplier markers are no longer fabricated. Existing demo supplier records have no verified coordinates and therefore remain unplotted. New supplier records can optionally include WGS84 latitude and longitude; only a valid pair in geographic range is rendered. The map shows counts for located and unlocated suppliers. Routes are intentionally absent until a real warehouse/hub coordinate and a routing source exist. This avoids presenting a decorative line as a real logistics route.

### Data, licensing and operational constraints
- MapLibre GL JS is an open-source WebGL map renderer; it does not itself supply map data. The implementation uses a real raster tile source. Official docs: https://maplibre.org/maplibre-gl-js/docs/ and https://maplibre.org/maplibre-gl-js/docs/examples/.
- OpenStreetMap data is open, but the public `tile.openstreetmap.org` servers are a separate community service. Their usage policy requires the HTTPS endpoint, visible attribution, appropriate caching, and prohibits bulk downloading/prefetching. Availability is best-effort and there is no SLA. This prototype makes ordinary interactive requests only; a production business with material traffic should use a provider with suitable terms/SLA or self-host tiles. Policy: https://operations.osmfoundation.org/policies/tiles/.
- CARTO's current Basemaps offer requires a CARTO-issued key and visible `© OpenStreetMap contributors, © CARTO` attribution. Its published 2026 terms describe free monthly limits of up to 1M tile requests for commercial use and 5M for non-commercial use; usage above commercial limits requires a paid plan. Keys are per-customer and must not be shared. This is a candidate for later evaluation, not currently integrated: https://carto.com/basemaps/apikey/ ; https://www.carto.com/legal/basemap-terms/ ; https://carto.com/attribution/.
- Natural Earth is another public-domain source for country polygons and is useful for low-dependency world outlines, but it is not a street-level basemap. Its 1:10m Admin-0 countries download is about 4.7 MB and 1:110m is about 210 KB: https://www.naturalearthdata.com/downloads/10m-cultural-vectors/ ; https://www.naturalearthdata.com/downloads/110m-cultural-vectors/.

### Next engineering steps
1. Browser QA on iPhone Safari and desktop: ESM import, WebGL support, OSM tile CORS/load, hidden-tab resize, touch gestures, globe projection, attribution visibility, marker focus/selection and offline states.
2. Add company/warehouse geolocation to settings, with a clear distinction between manually entered coordinates and geocoded addresses.
3. Choose an address-geocoding provider and review its usage policy before implementing address lookup. Avoid relying on public demo geocoders for production or bulk imports.
4. Add supplier-to-hub route lines only when both endpoints have verified coordinates and a real routing provider is selected. Distinguish straight-line distance from routed distance and never invent ETAs.
5. Choose a production tile service or self-hosted stack before commercial launch; the public OSM tile server is not a guaranteed production service.

No screenshot-based or browser end-to-end QA has been completed in this iteration. JavaScript syntax was checked, but actual map rendering and tile-provider behavior remain to be verified in a browser.


### Coordinate selection workflow
The user can click a point on the live map to select its exact WGS84 latitude/longitude. A temporary selection marker and coordinate detail appear; the user can pass that point into the new-supplier form. The supplier is not created until the user completes and submits the form. This avoids address geocoding in the prototype and keeps the selected point explicit and user-controlled. Coordinates should still be checked against the supplier's actual location before use.


## Purchase order and goods-receiving workflow — 2026-12-03

The local Data Desk now supports manual purchase-order line registration and partial goods receipts. A line records order reference, supplier, SKU, ordered quantity, order date, promised date and unit cost. Receipts capture gross quantity, accepted quantity, damaged/rejected quantity and receipt date. Only accepted units increase on-hand stock; only accepted units reduce the inbound quantity and the outstanding supplier obligation. Rejected units remain outstanding until accepted replacement units are received. This prevents a damaged delivery from being treated as a fully fulfilled line.

The supplier view derives an on-time completion percentage and actual elapsed lead time from fully accepted order lines, showing the number of completed lines. This is a limited line-level OTIF measure: it does not yet aggregate multi-SKU purchase orders, returns, credits, partial delivery commitments, freight, price variance or supplier-confirmed changes. Do not compare suppliers on tiny samples. Purchase and receipt records are local to the browser and are not sent to suppliers or external systems. CSV and XLSX exports are available.

Research implication: receiving must reconcile purchasing and inventory rather than simply adding all delivered units. Small-business inventory guidance emphasizes linking purchasing and receiving, while buyer research highlights the limitations of spreadsheet-based versioning and manual updates. Sources: https://www.smartsheet.com/content/inventory-control-small-business ; https://www.capterra.com/resources/inventory-management-excel/ .

Outstanding QA: test partial deliveries, damaged-only deliveries, replacement receipts, multiple lines sharing an order reference, old localStorage migration, date boundaries, and CSV/XLSX exports in desktop Excel and LibreOffice. This remains a browser-only prototype, not an ERP or supplier portal.


## Purchase workbook import and reconciliation — 2026-12-03

STOCKPULSE now supports CSV/XLS/XLSX imports for purchase-order lines and goods receipts, with worksheet selection, editable column mapping, sample preview, row validation and local-only processing. Orders are matched to existing supplier and SKU records; duplicate order-reference/SKU combinations are rejected. Receipt rows must resolve to one order line, and repeated imports use deterministic source keys. Rejected quantities do not enter stock. Replacements can fulfil previously rejected units, but accepted quantity cannot exceed the order quantity. Legacy saved receipt records are normalized to derive accepted quantities when possible.

Security research: OWASP warns that CSV formula injection is not universally neutralized by a single escaping approach and that Excel may normalize some mitigations after save/reopen. STOCKPULSE currently prefixes formula-like text with a tab for human-facing CSV exports, but this remains a compatibility trade-off and must be tested in the actual target spreadsheet applications. The new workbook import path does not execute formulas intentionally; workbook parsing is performed client-side through SheetJS. Source: https://owasp.org/www-project-web-security-testing-guide/latest/11-Client-side_Testing/20-Testing_for_CSV_Injection/ ; https://owasp.org/www-community/attacks/CSV_Injection .

QA still required: run actual XLSX/CSV samples through Chrome and iOS Safari, test multi-sheet workbooks, repeated import, damaged-only deliveries, replacement receipts, imported date formats, formula-like strings, Excel and LibreOffice export/reopen behavior. Static JavaScript syntax validation is not browser end-to-end testing.



## Import diagnostics, automated checks and map reliability — 2026-12-03

The inventory, sales-history, purchase-order and goods-receipt import validators now expose downloadable CSV error reports listing rejected rows and reasons. This makes correction and re-import auditable without implying that invalid rows were silently accepted. The importer continues to process files in the browser and only applies validated rows.

A repository quality gate was added: a Python checker detects duplicate static HTML IDs, verifies the inline app script and key implementation markers, and invokes Node.js syntax checking. GitHub Actions runs it on relevant pushes and pull requests. The workflow is committed, but its first successful run must be verified in Actions. This is a static quality gate, not a replacement for end-to-end testing.

The real map uses MapLibre GL JS 6.20.0 and OpenStreetMap raster tiles. MapLibre's official documentation describes its browser WebGL renderer, CDN quickstart and globe projection. MapLibre v6 requires WebGL2; unsupported devices need a visible fallback. The app now surfaces WebGL context interruption/recovery state, but actual iOS Safari/desktop rendering still needs hands-on testing. The OSM public tile endpoint must be treated as best-effort, not a commercial SLA. Sources: https://maplibre.org/maplibre-gl-js/docs/ ; https://maplibre.org/maplibre-gl-js/docs/examples/add-a-raster-tile-source/ ; https://maplibre.org/maplibre-gl-js/docs/examples/display-a-globe-with-a-vector-map/ .

Next implementation priorities remain: warehouse coordinates and verified supplier-to-hub routing (only after choosing a routing provider), multi-warehouse stock transfers, import overlap/completeness controls, richer PO-level OTIF and browser-based security/compatibility QA. Do not invent distances or ETAs. No live integrations, backend, multi-user sync or AI forecasting are present.


## Dynamic rendering review — 2026-12-03
A code-level pass over dynamic `innerHTML` renderers found malformed HTML tag construction in product rows and supplier cards, as well as insufficient escaping in modal form values and category options. The affected templates were repaired and imported text is escaped at those insertion points. This was a targeted review rather than a complete security audit; browser-based payload testing remains mandatory, especially for every future dynamic template and attribute.

The sales-history summary now uses the explicitly declared inclusive import coverage period for units, per-SKU grouping and daily average. It no longer labels a custom period as 30 days or divides its units by a hard-coded 30. When no coverage metadata exists, it uses and labels the last-30-calendar-day fallback.


## Map resilience and overlapping sales exports — 2026-12-03

The MapLibre initialization flow now performs a compatibility check, reports the initialization error and offers a manual retry. Repeated initial tile/network failures can also reveal a retry state. MapLibre GL JS v6 requires WebGL2; a device without a working WebGL2 context cannot render the map. Source: https://maplibre.org/maplibre-gl-js/docs/guides/v5-to-v6-migration-guide/ . The browser's actual GPU/context behavior still requires device-level QA.

The sales-history importer now detects existing rows inside the new file's declared coverage window and requires explicit confirmation before merging. It reports the existing-row count and warns about potential duplication. It deliberately does not pretend to deduplicate every overlapping transaction: SKU, date and quantity do not uniquely identify a sale, and identical rows may be valid separate transactions. A robust production import would need source transaction IDs or a controlled replace/merge reconciliation workflow.

OpenStreetMap's public tile service requires visible attribution, normal caching behavior and no bulk tile prefetch; availability is best-effort without an SLA. These conditions are respected in the current prototype at a basic level, but a production deployment should select a dedicated tile provider or host tiles itself. Source: https://operations.osmfoundation.org/policies/tiles/ .



## Warehouse-first logistics model — 2026-12-03

The first geospatial operational entity is now an optional primary warehouse/hub. It stores a user-entered name, optional address/reference and a manually verified WGS84 coordinate pair. The map uses a distinct hub marker and can center the camera on it. Supplier coordinates remain independently optional and user-entered. The implementation deliberately does not geocode addresses, infer locations from supplier names, connect points with decorative route lines, or claim road distances/ETAs.

This is a safe foundation rather than a multi-warehouse inventory model. Stock quantities remain company-level. Before adding multiple warehouses, introduce a versioned location-balance model and reconcile each existing product's aggregate stock into an explicitly chosen default location. Transfers must preserve conservation of stock: dispatch reduces available stock at origin and creates in-transit quantity; receipt moves accepted quantity to destination; cancellation can reverse only quantities still in transit. Partial receipt, loss/damage, duplicate actions and concurrent edits need explicit tests. Do not silently duplicate the current aggregate stock into every new warehouse.

Outstanding validation: manually test hub create/edit/remove, persistence across reload, backup/restore, map marker focus and camera, and mobile layout. Routing and geocoding remain separate provider decisions. A straight line between two verified points would only represent geodesic distance, not a road route; any such measure must be labelled and calculated explicitly.


The primary hub's coordinate pair is now checked during backup restore, and the general workbook export includes a dedicated warehouse worksheet plus supplier latitude/longitude columns. Older backups without a hub remain accepted. This matters because a map location is operational master data and should survive workspace recovery/export, not exist only in the current browser session. Actual spreadsheet round-trip compatibility and restore edge cases remain untested in a browser.


## Coherencia visual transversal y accesibilidad — 4 de diciembre de 2026

Se añadió una capa visual final para reducir divergencias entre dashboard, inventario, compras, proveedores, simulador, importación de datos e insights. Unifica superficies oscuras, bordes, jerarquía, estados de foco, controles, formularios, tablas y diálogos. En pantallas estrechas las métricas pasan a dos columnas y los paneles analíticos y tarjetas de proveedores se apilan; las tablas conservan desplazamiento horizontal dentro de su contenedor para no comprimir columnas críticas. Se refuerzan estados disabled, focus-visible y objetivos táctiles.

La revisión toma como criterios de diseño WCAG 2.2: contraste mínimo de 4.5:1 para texto normal y 3:1 para componentes/gráficos relevantes; no depender solo del color; navegación por teclado; reflow sin pérdida de contenido; foco visible. Referencias: https://www.w3.org/TR/WCAG22/ y https://www.w3.org/TR/WCAG22/#contrast-minimum . La implementación CSS no demuestra conformidad: faltan mediciones de contraste, pruebas de teclado, VoiceOver y validación visual en navegadores reales. Los cuadros de tabla pueden requerir desplazamiento horizontal por su naturaleza de datos densos.


La navegación principal ahora expone su nombre accesible y la sección activa mediante `aria-current="page"`; se añadió un enlace de salto al contenido principal para navegación por teclado. La semántica HTML/ARIA está implementada, pero debe validarse con VoiceOver y navegación real de teclado antes de considerar cerrada la auditoría.


## Interfaz de trabajo: búsqueda global y navegación contextual — 4 de diciembre de 2026

### Hallazgo de diseño
En una aplicación operativa con catálogo, compras, proveedores e informes, la navegación no debe obligar a recordar en qué sección vive cada registro. La búsqueda global reduce ese coste: permite localizar una referencia por nombre/SKU o un proveedor por nombre/categoría y abrir directamente la vista adecuada. La búsqueda local del directorio sigue disponible para acotar la lista una vez dentro de Proveedores.

### Decisiones implementadas
- Campo de búsqueda persistente en la cabecera, con resultados separados por tipo de entidad.
- Acceso rápido Ctrl/⌘ + K, selección del primer resultado con Enter y cierre con Escape.
- Al elegir un producto, abre Inventario y aplica su SKU como filtro; al elegir un proveedor, abre Proveedores y filtra su tarjeta.
- La lista de resultados distingue el tipo de entidad y muestra metadatos operativos breves.
- Estados vacíos específicos y escape HTML de los nombres/categorías importados.
- Directorio de proveedores con filtro por nombre y categoría.
- La cabecera cambia de disposición en tablet y móvil; el campo pasa a una segunda fila para no comprimir los controles de estado.

### Evidencia y criterios
La guía de diseño de dashboards del National Center for State Courts recomienda jerarquía clara, agrupación lógica, etiquetas descriptivas y pruebas de navegación con usuarios: https://www.ncsc.org/sites/default/files/media/document/Dashboard-Design-Guide_0.pdf. El checklist reciente de UX SaaS aconseja documentar la tarea principal, distinguir incidencias de rutina y dar contexto a métricas y periodos: https://assets.ctfassets.net/f7c5cf3am3tw/6Bl647HuYenhDK1O62slTr/f17cbc625984a221d5e6d478c5fe7ea1/SaaS_dashboard_UX_teardown_checklist.pdf. El patrón de divulgación progresiva propone mantener visibles los controles frecuentes o costosos de omitir y desplazar el resto un paso: https://www.tcules.com/insights/progressive-disclosure-in-b2b-saas.

Para accesibilidad, WCAG 2.2 AA requiere contraste de texto de 4.5:1 en texto normal, contraste no textual de 3:1 para componentes/estados relevantes y objetivos de puntero de 24×24 CSS px salvo excepciones; el reflow debe conservar la información a 320 CSS px: https://www.w3.org/TR/WCAG22/. La implementación incluye roles y etiquetas para el buscador, pero no se afirma conformidad: falta validación con lector de pantalla, teclado y mediciones de contraste.

### Límites y QA pendiente
La búsqueda es local al estado cargado en este navegador; no consulta una base remota ni otros usuarios. No se han implementado sugerencias por IA ni indexación externa. La navegación global no sustituye filtros avanzados. Falta probar en Safari iOS/Chrome escritorio, nombres largos, duplicados, estados vacíos, teclado y VoiceOver. La calidad del diseño debe medirse con tareas reales y no por la cantidad de efectos visuales.


## Vistas guardadas de inventario — 4 de diciembre de 2026

### Investigación y decisión
Las guías recientes de UX B2B coinciden en que los dashboards deben organizarse alrededor de tareas, excepciones y acciones, y que las vistas guardadas reducen trabajo repetitivo para usuarios recurrentes. La investigación de diseño de producto de octubre de 2026 destaca que las tablas deben facilitar encontrar, comparar, revisar y actuar sobre registros, y que las vistas guardadas ayudan a personalizar filtros y columnas: https://www.cosmos.studio/blog/b2b-saas-dashboard-design-patterns. Una guía de UX para B2B recomienda filtros y vistas guardadas para reducir esfuerzo en tareas recurrentes: https://b10.com.tr/en/insights/how-to-design-dashboard-ux-for-b2b-software/. Son fuentes de orientación, no evidencia de entrevistas con clientes de STOCKPULSE.

### Implementación
- El usuario puede guardar el estado actual de búsqueda, categoría y estado del inventario con un nombre propio.
- Puede volver a aplicar o eliminar esas vistas desde la misma tabla.
- Almacenamiento independiente en el navegador mediante localStorage; máximo 20 vistas y nombres de hasta 40 caracteres.
- No se sincronizan entre dispositivos ni usuarios. Limpiar el almacenamiento del navegador las elimina.
- El selector utiliza un diálogo nativo para nombrar una vista; puede sustituirse por un modal consistente si las pruebas lo justifican.

### Hipótesis y medición
Hipótesis: los usuarios que repiten búsquedas (por ejemplo, referencias críticas o una categoría concreta) completarán la revisión con menos pasos. Validar observando tareas: localizar SKU críticos, volver a una vista de categoría y cambiar filtros. Medir tiempo hasta primera referencia correcta, errores de filtro y número de interacciones. No asumir mejora sin pruebas.

### QA pendiente
Falta probar navegadores, móvil, almacenamiento lleno/bloqueado, nombres duplicados y lector de pantalla.


## Alertas operativas con drill-through — 4 de diciembre de 2026

### Hallazgo
Una alerta solo es operativa si permite llegar al registro que explica el problema. La investigación reciente sobre inventario recomienda priorizar excepciones accionables y conservar el contexto de SKU, ubicación, suministro y demanda al profundizar: https://inventorycontroller.org/inventory-dashboard-daily-exception-queue. La documentación de producto de Netstock separa el dashboard diario de los informes analíticos y utiliza listas de excepciones para llevar al usuario a los elementos que más contribuyen al problema: https://help.netstock.com/en/articles/12136304-dashboard-kpis-explained.

### Cambio
- Las alertas de producto abren Inventario con el SKU exacto filtrado y limpian los filtros incompatibles anteriores.
- Las alertas de proveedor abren el directorio con el nombre del proveedor filtrado.
- Los textos y valores dinámicos se escapan antes de insertarse en el HTML.

### Límites y validación
- El filtro de proveedor usa nombre, por lo que nombres duplicados pueden mostrar más de un registro; conviene migrar a identificadores internos en una siguiente iteración.
- No se registra una resolución ni se asigna responsable; el drill-through solo reduce el salto entre señal y registro.
- QA real de navegador, teclado y móvil sigue pendiente. La calidad del dato importado continúa siendo responsabilidad del usuario.


## Fotografías históricas del saldo de inventario — 5 de diciembre de 2026

### Investigación y decisión
Un histórico útil debe conservar el estado por SKU y fecha, con cantidades y coste de ese momento, y permitir reconciliar variaciones con evidencia. La guía de la GAO sobre recuentos destaca la planificación, el control de movimientos durante el corte y la reconciliación de diferencias; Microsoft Dynamics 365 también distingue los saldos/movimientos, las evidencias de recuento y los ajustes contabilizados. Fuentes: https://www.gao.gov/assets/gao-01-763g.pdf ; https://learn.microsoft.com/en-us/dynamics365/business-central/finance-prepare-audit-pbc-checklist. La rotación de inventario requiere coste de ventas y valor medio del inventario durante el mismo periodo; no puede inferirse de un único saldo final: https://openstax.org/books/principles-financial-accounting/pages/10-5-examine-the-efficiency-of-inventory-management.

### Implementación
- Captura manual del saldo de todos los productos cargados, conservando SKU, nombre, unidades y coste unitario vigentes al crear el corte.
- Una captura por día, confirmación explícita, límite de 365 cortes y almacenamiento local.
- Insights presenta las últimas 12 capturas y compara capital a coste entre cortes consecutivos.
- El histórico se incorpora a backup/restore y a la hoja XLSX Histórico inventario; las copias anteriores sin el campo nuevo siguen aceptándose.

### Interpretación y límites
Estas capturas registran lo que STOCKPULSE muestra, no certifican un recuento físico. Una variación entre cortes no identifica su causa y puede reflejar operaciones, importaciones o correcciones. No se implementa todavía un ledger inmutable de movimientos, reconciliación física, stock por ubicación ni rotación contable. Para rotación real hacen falta coste de ventas y saldos medios comparables durante el mismo intervalo. La serie histórica solo empieza cuando el usuario guarda la primera fotografía; nunca se fabrican saldos pasados.

### QA pendiente
Probar dos capturas en fechas diferentes, variaciones positivas/negativas, cambios de coste, SKU añadidos/eliminados, bloqueo de duplicados, límites, restauración de backups antiguos/nuevos, exportación XLSX y almacenamiento lleno. Falta prueba real de navegador.


## Competencia: control de recuentos y ajustes — 5 de diciembre de 2026

### Hallazgo competitivo
Zoho Inventory documenta ajustes de inventario comparando la cantidad contada con el saldo del sistema y registrando la variación con un motivo para auditoría. Su oferta también incluye stock por almacén, transferencias, códigos de barras, lotes/series, pedidos, recepciones y automatización. Fuentes oficiales: https://www.zoho.com/us/inventory/kb/general-overview/zom-feature-list.html ; https://www.zoho.com/us/inventory/whats-new/ ; https://www.zoho.com/us/inventory/features/ . Esto confirma que un ajuste por delta manual es menos útil que una conciliación explícita de cantidad física contra cantidad teórica.

### Decisión de producto
STOCKPULSE mantiene su foco en inteligencia para empresas que trabajan con hojas de cálculo, no intenta igualar toda la amplitud transaccional de Zoho, Cin7 o inFlow. Se ha mejorado la acción de ajuste para pedir saldo contado, calcular delta, capturar motivo y registrar saldo antes/después.

### Límites y oportunidad
El prototipo todavía no bloquea movimientos durante un recuento, no admite conteo ciego, recuento por zonas, aprobación, doble validación, adjuntos ni stock por ubicación. La siguiente mejora seria sería un flujo de recuento por lote/ubicación con sesión abierta y conciliación, pero requiere ledger de movimientos y modelo multi-almacén coherente. No simular estas capacidades con un simple formulario.


## Libro de movimientos: criterios de diseño y competencia — 5 de diciembre de 2026

La comparación de modelos de inventario y guías de control apunta a una diferencia esencial entre un saldo y su trazabilidad: el saldo indica cuánto hay; el libro de movimientos explica cómo se llegó a esa cantidad. El patrón recomendado es una línea por evento con cantidad firmada, saldo anterior/posterior, fecha, referencia documental y motivo para ajustes.

- SKU.io describe un ledger de solo lectura con filas para recepciones, ventas, ajustes, transferencias y recuentos, y correcciones mediante nuevos movimientos en lugar de editar filas antiguas: https://www.sku.io/docs/guides/inventory/stock-levels/the-movement-ledger/
- Microsoft Dynamics 365 Business Central destaca la trazabilidad de movimientos, resultados de recuentos físicos y evidencia de aprobación de diferencias: https://learn.microsoft.com/en-us/dynamics365/business-central/finance-prepare-audit-pbc-checklist
- La guía de GAO sobre recuentos de inventario distingue recuentos cíclicos y generales, y condiciona la fiabilidad de los recuentos a que los movimientos de inventario estén correctamente registrados: https://www.gao.gov/assets/gao-02-447g.pdf
- Las guías de stock-taking de Crowe recomiendan definir corte temporal, controlar movimientos durante el recuento, investigar diferencias y conservar evidencia: https://www.crowe.com/ye/insights/stock-taking-guidelines

Decisión de producto: implementar en STOCKPULSE un libro operativo local para los cambios cubiertos, sin fingir que reconstruye movimientos históricos ni que ofrece inmutabilidad, aprobaciones, usuarios o auditoría legal. El siguiente salto de calidad no es etiquetarlo como ERP/WMS, sino completar la cobertura de eventos, validar los flujos en navegador y diseñar una migración a backend con transacciones e identidad de usuario antes de ofrecer trazabilidad multiusuario.


## Salidas de stock y control del recuento — 5 de diciembre de 2026
- La guía 2026 de Shopify recomienda registrar movimientos de ubicación, devoluciones, mercancía dañada y ajustes, y contabilizar movimientos en el momento de la acción: https://www.shopify.com/blog/inventory-tracking
- La guía de recuento cíclico de Shopify identifica como disparadores de verificación la recepción, picking/packing, devoluciones, movimientos de ubicación y ajustes: https://www.shopify.com/blog/cycle-count
- La guía de GAO sobre inventarios físicos establece controles de corte, integridad del recuento, investigación y evaluación de diferencias; destaca el conteo ciego como práctica de control: https://www.gao.gov/assets/gao-02-447g.pdf
- Implementación: se añade una salida manual por SKU con cantidad positiva, motivo, fecha de operación y referencia opcional. Se impide que la salida supere el saldo actual. No se convierte la importación de ventas en descuento automático porque los ficheros de ventas pueden ser informativos, parciales o solapados, y no acreditan por sí mismos que el stock no se haya descontado ya en otro sistema.
