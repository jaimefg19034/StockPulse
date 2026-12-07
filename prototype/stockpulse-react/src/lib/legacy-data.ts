export type OperationalSignal = {
  id: string;
  title: string;
  detail: string;
  level: "Crítico" | "Atención" | "Estable";
  sku: string;
  metric: string;
  note: string;
};

type LegacyProduct = {
  id?: string | number; sku?: string; name?: string; stock?: number; daily?: number;
  lead?: number; buffer?: number; cost?: number; incoming?: number; supplier?: string;
};
type LegacySupplier = {
  id?: string | number; name?: string; lead?: number; reliability?: number;
  orders?: number; late?: number;
};
type LegacyOrder = {
  id?: string | number; orderRef?: string; sku?: string; productName?: string; supplier?: string;
  expectedDate?: string; quantity?: number; receivedQty?: number; acceptedQty?: number;
  status?: string;
};
type LegacyState = {
  products?: LegacyProduct[]; suppliers?: LegacySupplier[]; purchaseOrders?: LegacyOrder[];
};

const STORAGE_KEY = "stockpulse_demo_v1";

function safeNumber(value: unknown, fallback = 0): number {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
}

function levelFromStatus(status: string): OperationalSignal["level"] {
  if (status === "critical") return "Crítico";
  if (status === "reorder") return "Atención";
  return "Estable";
}

function isoToday(): string {
  const now = new Date();
  const local = new Date(now.getTime() - now.getTimezoneOffset() * 60000);
  return local.toISOString().slice(0, 10);
}

/**
 * Reads the classic STOCKPULSE workspace from the same-origin localStorage.
 * This is a migration bridge, not a cloud connection. The classic app remains
 * the writer until the React modules replace its workflows.
 */
export function readLegacyOverview(): { signals: OperationalSignal[]; source: "workspace" | "demo"; productCount: number; supplierCount: number; openOrders: number } | null {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const state = JSON.parse(raw) as LegacyState;
    if (!Array.isArray(state.products) || !Array.isArray(state.suppliers)) return null;

    const products = state.products;
    const suppliers = state.suppliers;
    const orders = Array.isArray(state.purchaseOrders) ? state.purchaseOrders : [];
    const signals: OperationalSignal[] = [];

    for (const product of products) {
      const daily = safeNumber(product.daily);
      const stock = safeNumber(product.stock);
      const lead = safeNumber(product.lead);
      const incoming = safeNumber(product.incoming);
      if (daily <= 0) continue;
      const cover = stock / daily;
      const reorderPoint = daily * (lead + safeNumber(product.buffer));
      const status = cover <= lead ? "critical" : stock + incoming <= reorderPoint ? "reorder" : "healthy";
      if (status === "healthy") continue;
      signals.push({
        id: `SKU-${String(product.sku || product.id || "SIN-REF")}`,
        title: status === "critical" ? `Riesgo de rotura · ${product.name || product.sku || "Producto"}` : `Reposición recomendada · ${product.name || product.sku || "Producto"}`,
        detail: `Stock disponible: ${stock.toLocaleString("es-ES")} · consumo: ${daily.toLocaleString("es-ES")}/día · plazo: ${lead} días`,
        level: levelFromStatus(status),
        sku: String(product.sku || product.id || "—"),
        metric: `${cover.toLocaleString("es-ES", { maximumFractionDigits: 1 })} días`,
        note: "Cobertura calculada con stock y consumo registrados en el espacio de trabajo",
      });
    }

    for (const supplier of suppliers) {
      const total = safeNumber(supplier.orders);
      const late = safeNumber(supplier.late);
      const reliability = safeNumber(supplier.reliability, 100);
      const lateRate = total > 0 ? late / total : 0;
      if (reliability >= 85 && lateRate < 0.2) continue;
      signals.push({
        id: `SUP-${String(supplier.id || supplier.name || "PROVEEDOR")}`,
        title: `Rendimiento de proveedor · ${supplier.name || "Proveedor"}`,
        detail: `${late} retrasos de ${total} pedidos · fiabilidad registrada ${reliability}%`,
        level: "Atención",
        sku: String(supplier.name || "Proveedor"),
        metric: `${reliability}%`,
        note: "Señal calculada con los indicadores registrados del proveedor",
      });
    }

    const today = isoToday();
    for (const order of orders) {
      const quantity = safeNumber(order.quantity);
      const received = safeNumber(order.acceptedQty ?? order.receivedQty);
      const outstanding = Math.max(0, quantity - received);
      const date = String(order.expectedDate || "");
      if (!outstanding || !date || date >= today) continue;
      signals.push({
        id: `PO-${String(order.orderRef || order.id || "PENDIENTE")}`,
        title: `Recepción retrasada · ${order.orderRef || order.sku || "Pedido"}`,
        detail: `${outstanding.toLocaleString("es-ES")} unidades pendientes · proveedor: ${order.supplier || "Sin asignar"}`,
        level: "Crítico",
        sku: String(order.sku || order.orderRef || "Pedido"),
        metric: "Vencido",
        note: `Fecha prevista de recepción: ${date}`,
      });
    }

    const ranked = signals.sort((a, b) => {
      const rank = (level: OperationalSignal["level"]) => level === "Crítico" ? 0 : level === "Atención" ? 1 : 2;
      return rank(a.level) - rank(b.level);
    });
    return {
      signals: ranked.slice(0, 30),
      source: "workspace",
      productCount: products.length,
      supplierCount: suppliers.length,
      openOrders: orders.filter((order) => safeNumber(order.quantity) > safeNumber(order.acceptedQty ?? order.receivedQty)).length,
    };
  } catch {
    return null;
  }
}

export type InventoryRow = {
  id: string;
  sku: string;
  name: string;
  stock: number;
  incoming: number;
  daily: number;
  lead: number;
  buffer: number;
  cost: number;
  supplier: string;
  cover: number | null;
  status: "Crítico" | "Reponer" | "Estable";
};

export function readLegacyInventory(): InventoryRow[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const state = JSON.parse(raw) as LegacyState;
    if (!Array.isArray(state.products)) return [];
    return state.products.map((product, index) => {
      const stock = safeNumber(product.stock);
      const daily = safeNumber(product.daily);
      const incoming = safeNumber(product.incoming);
      const lead = safeNumber(product.lead);
      const buffer = safeNumber((product as LegacyProduct & { buffer?: number }).buffer);
      const cover = daily > 0 ? stock / daily : null;
      const status = daily > 0 && cover !== null && cover <= lead
        ? "Crítico"
        : daily > 0 && stock + incoming <= daily * (lead + buffer)
          ? "Reponer"
          : "Estable";
      return {
        id: String(product.id ?? product.sku ?? index),
        sku: String(product.sku || "—"),
        name: String(product.name || "Producto sin nombre"),
        stock, incoming, daily, lead,
        buffer, cost: safeNumber(product.cost), supplier: String(product.supplier || ""),
        cover,
        status,
      };
    });
  } catch {
    return [];
  }
}

export type SupplierRow = {
  id: string;
  name: string;
  category: string;
  lead: number;
  reliability: number;
  orders: number;
  late: number;
  contact: string;
  status: "Revisar" | "Estable";
};

export function readLegacySuppliers(): SupplierRow[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const state = JSON.parse(raw) as LegacyState;
    if (!Array.isArray(state.suppliers)) return [];
    return state.suppliers.map((supplier, index) => {
      const orders = safeNumber(supplier.orders);
      const late = safeNumber(supplier.late);
      const reliability = safeNumber(supplier.reliability, 100);
      return {
        id: String(supplier.id ?? index),
        name: String(supplier.name || "Proveedor sin nombre"),
        category: String((supplier as LegacySupplier & { category?: string }).category || "Sin categoría"),
        lead: safeNumber(supplier.lead),
        reliability,
        orders,
        late,
        contact: String((supplier as LegacySupplier & { contact?: string }).contact || "—"),
        status: (reliability < 85 || (orders > 0 && late / orders >= 0.2) ? "Revisar" : "Estable") as SupplierRow["status"],
      };
    }).sort((a, b) => Number(b.status === "Revisar") - Number(a.status === "Revisar"));
  } catch {
    return [];
  }
}

export type PurchaseOrderRow = {
  id: string;
  reference: string;
  supplier: string;
  sku: string;
  product: string;
  quantity: number;
  received: number;
  pending: number;
  expectedDate: string;
  status: "Recibido" | "Retrasado" | "En plazo";
};

export function readLegacyPurchaseOrders(): PurchaseOrderRow[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const state = JSON.parse(raw) as LegacyState;
    if (!Array.isArray(state.purchaseOrders)) return [];
    const today = isoToday();
    return state.purchaseOrders.map((order, index) => {
      const quantity = safeNumber(order.quantity);
      const received = safeNumber(order.acceptedQty ?? order.receivedQty);
      const pending = Math.max(0, quantity - received);
      const expectedDate = String(order.expectedDate || "");
      const status: PurchaseOrderRow["status"] = pending <= 0 ? "Recibido" : expectedDate && expectedDate < today ? "Retrasado" : "En plazo";
      const product = (state.products || []).find((item) => String(item.sku || "") === String(order.sku || ""));
      return {
        id: String(order.id ?? index),
        reference: String(order.orderRef || order.id || "Sin referencia"),
        supplier: String(order.supplier || "Sin proveedor"),
        sku: String(order.sku || "—"),
        product: String(order.productName || product?.name || "Producto sin nombre"),
        quantity, received, pending, expectedDate, status,
      };
    }).sort((a, b) => Number(b.status === "Retrasado") - Number(a.status === "Retrasado"));
  } catch {
    return [];
  }
}

type LegacySale = {
  id?: string; ref?: string; date?: string; createdAt?: string; customer?: string;
  sku?: string; productName?: string; quantity?: number; unitPrice?: number;
  unitCost?: number; status?: string;
};
type LegacyAutomationTask = {
  id?: string; type?: string; priority?: string; title?: string; description?: string;
  recommendation?: string; status?: string; createdAt?: string; result?: string;
};
type LegacyAutomationRun = {
  id?: string; date?: string; scanned?: number; created?: number; matched?: number;
  status?: string; source?: string;
};
type LegacyAutomationDraft = {
  id?: string; subject?: string; to?: string; body?: string; createdAt?: string;
  status?: string;
};
type ExtendedLegacyState = LegacyState & {
  salesOrders?: LegacySale[];
  automationTasks?: LegacyAutomationTask[];
  automationRuns?: LegacyAutomationRun[];
  automationDrafts?: LegacyAutomationDraft[];
  automationSettings?: Record<string, boolean>;
};

export type SaleRow = {
  id: string; ref: string; date: string; customer: string; sku: string;
  productName: string; quantity: number; unitPrice: number; unitCost: number;
  revenue: number; margin: number; status: "completed" | "cancelled";
};
export function readLegacySales(): SaleRow[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const state = JSON.parse(raw) as ExtendedLegacyState;
    if (!Array.isArray(state.salesOrders)) return [];
    return state.salesOrders.map((sale, index) => {
      const quantity = safeNumber(sale.quantity);
      const unitPrice = safeNumber(sale.unitPrice);
      const unitCost = safeNumber(sale.unitCost);
      return {
        id: String(sale.id ?? index), ref: String(sale.ref || "Sin referencia"),
        date: String(sale.date || ""), customer: String(sale.customer || "Venta directa"),
        sku: String(sale.sku || "—"), productName: String(sale.productName || "Producto"),
        quantity, unitPrice, unitCost, revenue: quantity * unitPrice,
        margin: quantity * (unitPrice - unitCost),
        status: (sale.status === "cancelled" ? "cancelled" : "completed") as SaleRow["status"],
      };
    }).sort((a,b)=>b.date.localeCompare(a.date));
  } catch { return []; }
}

export type AutomationTaskRow = {
  id: string; type: string; priority: string; title: string; description: string;
  recommendation: string; status: string; createdAt: string; result: string;
};
export type AutomationRunRow = { id: string; date: string; scanned: number; created: number; matched: number; source: string };
export type AutomationDraftRow = { id: string; subject: string; to: string; body: string; createdAt: string; status: string };
export function readLegacyAutomation() {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const state = JSON.parse(raw) as ExtendedLegacyState;
    const tasks = Array.isArray(state.automationTasks) ? state.automationTasks : [];
    const runs = Array.isArray(state.automationRuns) ? state.automationRuns : [];
    const drafts = Array.isArray(state.automationDrafts) ? state.automationDrafts : [];
    const settings = state.automationSettings || {};
    return {
      tasks: tasks.map((task, index): AutomationTaskRow => ({
        id: String(task.id ?? index), type: String(task.type || "operational"),
        priority: String(task.priority || "normal"), title: String(task.title || "Tarea operativa"),
        description: String(task.description || ""), recommendation: String(task.recommendation || ""),
        status: String(task.status || "pending"), createdAt: String(task.createdAt || ""),
        result: String(task.result || ""),
      })),
      runs: runs.map((run, index): AutomationRunRow => ({
        id: String(run.id ?? index), date: String(run.date || ""),
        scanned: safeNumber(run.scanned), created: safeNumber(run.created),
        matched: safeNumber(run.matched), source: String(run.source || "Motor local"),
      })).sort((a,b)=>b.date.localeCompare(a.date)),
      drafts: drafts.map((draft, index): AutomationDraftRow => ({
        id: String(draft.id ?? index), subject: String(draft.subject || "Borrador"),
        to: String(draft.to || ""), body: String(draft.body || ""),
        createdAt: String(draft.createdAt || ""), status: String(draft.status || "draft"),
      })),
      settings: { replenishment: settings.replenishment !== false, lateOrders: settings.lateOrders !== false,
        supplierRisk: settings.supplierRisk !== false, excessStock: settings.excessStock !== false,
        dataQuality: settings.dataQuality !== false },
    };
  } catch { return null; }
}

export type StockAdjustmentResult = { ok: true } | { ok: false; error: string };
export function adjustLegacyStock(productId: string, nextStock: number, reason: string): StockAdjustmentResult {
  try {
    if (!Number.isFinite(nextStock) || nextStock < 0) return { ok:false, error:"El stock debe ser un número igual o superior a cero." };
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return { ok:false, error:"No se ha encontrado un espacio de trabajo local guardado." };
    const state = JSON.parse(raw) as LegacyState & { stockMovements?: Array<Record<string, unknown>>; history?: Array<Record<string, unknown>> };
    if (!Array.isArray(state.products)) return { ok:false, error:"El inventario guardado no tiene un formato válido." };
    const product = state.products.find((item)=>String(item.id ?? item.sku)===productId);
    if (!product) return { ok:false, error:"No se encuentra el producto seleccionado." };
    const before = safeNumber(product.stock);
    const delta = nextStock - before;
    if (Math.abs(delta) < 0.000001) return { ok:true };
    product.stock = nextStock;
    const now = new Date().toISOString();
    state.stockMovements = Array.isArray(state.stockMovements) ? state.stockMovements : [];
    state.stockMovements.push({
      id:"mov_react_"+Date.now(), date:now, documentDate:isoToday(),
      sku:String(product.sku || ""), name:String(product.name || ""),
      type:delta>0?"manual_edit":"stock_out", before, after:nextStock, delta,
      reason:reason.trim() || "Ajuste desde STOCKPULSE React", sourceRef:"REACT-LOCAL",
    });
    state.history = Array.isArray(state.history) ? state.history : [];
    state.history.push({type:"react_stock_adjustment",name:String(product.name||product.sku||"Producto"),detail:before+" → "+nextStock+" · "+(reason.trim()||"Ajuste manual"),date:now});
    window.localStorage.setItem(STORAGE_KEY,JSON.stringify(state));
    return {ok:true};
  } catch {
    return {ok:false,error:"No se pudo guardar el ajuste en el almacenamiento local."};
  }
}

export type StockMovementRow = {
  id: string; date: string; sku: string; name: string; type: string;
  before: number; after: number; delta: number; reason: string; sourceRef: string;
};
export function readLegacyStockMovements(): StockMovementRow[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const state = JSON.parse(raw) as { stockMovements?: Array<Record<string, unknown>> };
    if (!Array.isArray(state.stockMovements)) return [];
    return state.stockMovements.slice().reverse().slice(0,200).map((movement,index)=>({
      id:String(movement.id ?? index), date:String(movement.documentDate || movement.date || ""),
      sku:String(movement.sku || "—"), name:String(movement.name || ""),
      type:String(movement.type || "movement"), before:safeNumber(movement.before),
      after:safeNumber(movement.after), delta:safeNumber(movement.delta),
      reason:String(movement.reason || ""), sourceRef:String(movement.sourceRef || ""),
    }));
  } catch { return []; }
}


export type LegacyProductInput = {
  id?: string;
  sku: string;
  name: string;
  stock: number;
  daily: number;
  lead: number;
  buffer: number;
  cost: number;
  supplier: string;
};
export type ProductSaveResult = { ok: true } | { ok: false; error: string };

/** Creates or updates a product in the legacy local workspace, preserving fields
 * owned by the classic application. This is deliberately local-only. */
export function saveLegacyProduct(input: LegacyProductInput): ProductSaveResult {
  try {
    const sku = input.sku.trim();
    const name = input.name.trim();
    if (!sku || !name) return { ok: false, error: "La referencia y el nombre son obligatorios." };
    const numeric = [input.stock, input.daily, input.lead, input.buffer, input.cost];
    if (numeric.some((value) => !Number.isFinite(value) || value < 0)) {
      return { ok: false, error: "Stock, consumo, plazo, colchón y coste deben ser números iguales o superiores a cero." };
    }
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return { ok: false, error: "No existe un espacio de trabajo local. Abre primero la aplicación clásica y guarda los datos." };
    const state = JSON.parse(raw) as LegacyState & {
      stockMovements?: Array<Record<string, unknown>>;
      history?: Array<Record<string, unknown>>;
    };
    if (!Array.isArray(state.products)) return { ok: false, error: "El inventario guardado no tiene un formato válido." };
    const duplicate = state.products.find((item) =>
      String(item.sku || "").trim().toLocaleLowerCase() === sku.toLocaleLowerCase() &&
      String(item.id ?? item.sku) !== String(input.id ?? "")
    );
    if (duplicate) return { ok: false, error: "Ya existe un producto con esa referencia." };
    const existingIndex = input.id
      ? state.products.findIndex((item) => String(item.id ?? item.sku) === input.id)
      : -1;
    if (input.id && existingIndex < 0) return { ok: false, error: "No se encuentra el producto que quieres editar." };
    const previous = existingIndex >= 0 ? state.products[existingIndex] : undefined;
    const product: LegacyProduct = {
      ...previous,
      id: previous?.id ?? (input.id || "prod_react_" + Date.now()),
      sku, name, stock: input.stock, daily: input.daily, lead: input.lead,
      buffer: input.buffer, cost: input.cost, supplier: input.supplier.trim(),
    };
    if (existingIndex >= 0) state.products[existingIndex] = product;
    else state.products.push(product);
    const before = safeNumber(previous?.stock);
    const delta = input.stock - before;
    const now = new Date().toISOString();
    state.stockMovements = Array.isArray(state.stockMovements) ? state.stockMovements : [];
    state.history = Array.isArray(state.history) ? state.history : [];
    if (!previous || Math.abs(delta) > 0.000001) {
      state.stockMovements.push({
        id: "mov_react_" + Date.now(), date: now, documentDate: isoToday(),
        sku, name, type: previous ? (delta > 0 ? "manual_edit" : "stock_out") : "initial_stock",
        before: previous ? before : 0, after: input.stock, delta: previous ? delta : input.stock,
        reason: previous ? "Edición de ficha de producto" : "Alta inicial de producto",
        sourceRef: "REACT-LOCAL",
      });
    }
    state.history.push({
      type: previous ? "react_product_updated" : "react_product_created",
      name, detail: previous ? "Ficha de producto actualizada" : "Producto creado · stock inicial " + input.stock,
      date: now,
    });
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    return { ok: true };
  } catch {
    return { ok: false, error: "No se pudo guardar el producto en el almacenamiento local." };
  }
}
