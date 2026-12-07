import { useEffect, useState } from "react";
import { adjustLegacyStock, saveLegacyProduct, readLegacyAutomation, readLegacyInventory, readLegacyOverview, readLegacyPurchaseOrders, readLegacySales, readLegacyStockMovements, readLegacySuppliers, type AutomationRunRow, type AutomationTaskRow, type InventoryRow, type PurchaseOrderRow, type SaleRow, type StockMovementRow, type SupplierRow } from "./lib/legacy-data";
import { AnimatePresence, motion } from "framer-motion";
import {
  Activity, AlertTriangle, ArrowUpRight, Boxes, BrainCircuit, Plus,
  Building2, Check, ChevronDown, CircleHelp, Database, Download,
  Gauge, LayoutDashboard, Menu, PackageCheck, Search, Settings2, ShoppingCart,
  Sparkles, Truck, X, Zap,
} from "lucide-react";

type View = "overview" | "automations" | "buy" | "orders" | "suppliers" | "sales" | "insights" | "forecast" | "inventory" | "data" | "simulator" | "saas";
type Signal = { id: string; title: string; detail: string; level: "Crítico" | "Atención" | "Estable"; sku: string; metric: string; note: string };

const nav: { id: View; label: string; icon: typeof LayoutDashboard; group?: string }[] = [
  { id: "overview", label: "Centro de mando", icon: LayoutDashboard },
  { id: "automations", label: "Automatizaciones", icon: Zap },
  { id: "buy", label: "Plan de compra", icon: ShoppingCart },
  { id: "orders", label: "Centro de compras", icon: PackageCheck },
  { id: "suppliers", label: "Proveedores", icon: Truck },
  { id: "sales", label: "Ventas", icon: ArrowUpRight },
  { id: "insights", label: "Insights", icon: BrainCircuit },
  { id: "forecast", label: "Demand intelligence", icon: Activity },
  { id: "inventory", label: "Inventario", icon: Boxes, group: "DATOS Y CONFIGURACIÓN" },
  { id: "data", label: "Data desk", icon: Database },
  { id: "simulator", label: "Simulador", icon: Gauge },
  { id: "saas", label: "SaaS & Conexiones", icon: Settings2 },
];

const initialSignals: Signal[] = [
  { id: "SIG-1042", title: "Cobertura insuficiente en Válvula X-200", detail: "La demanda supera el ritmo previsto de consumo", level: "Crítico", sku: "SKU-1042", metric: "3,5 días", note: "Tiempo estimado hasta agotar existencias" },
  { id: "SIG-019", title: "Desviación de plazo · Suministros Levante", detail: "El plazo medio aumenta en los últimos cuatro envíos", level: "Atención", sku: "SUP-019", metric: "+4,2 días", note: "Desviación frente al plazo habitual" },
  { id: "SIG-7721", title: "Recepción pendiente · PO-7721", detail: "Pedido vencido sin confirmación de entrada", level: "Atención", sku: "PO-7721", metric: "48 h", note: "Retraso respecto a la fecha prevista" },
  { id: "SIG-DATA", title: "Datos maestros incompletos", detail: "Referencias sin proveedor o parámetros de reposición", level: "Estable", sku: "23 SKU", metric: "23", note: "Referencias pendientes de completar" },
];

const viewTitles: Record<View, string> = {
  overview: "Centro de mando", automations: "Automatizaciones", buy: "Plan de compra", orders: "Centro de compras",
  suppliers: "Proveedores", sales: "Ventas", insights: "Insights", forecast: "Demand intelligence",
  inventory: "Inventario", data: "Data desk", simulator: "Simulador", saas: "SaaS & Conexiones",
};

function Sparkline({ color = "#54e2df" }: { color?: string }) {
  return <svg viewBox="0 0 120 34" className="h-9 w-28 overflow-visible" aria-hidden="true"><path d="M1 27 C12 26 12 20 23 22 S38 28 48 17 64 18 73 12 88 17 98 7 110 9 119 3" fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" /><path d="M1 27 C12 26 12 20 23 22 S38 28 48 17 64 18 73 12 88 17 98 7 110 9 119 3 L119 34 L1 34Z" fill={color} opacity=".08" /></svg>;
}

function StockChart() {
  return <svg viewBox="0 0 680 210" className="h-full w-full" role="img" aria-label="Evolución ilustrativa de cobertura de inventario">
    <defs><linearGradient id="chartFill" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor="#54e2df" stopOpacity=".2"/><stop offset="1" stopColor="#54e2df" stopOpacity="0"/></linearGradient></defs>
    {[35,78,121,164].map(y => <line key={y} x1="38" x2="665" y1={y} y2={y} stroke="#243449" strokeDasharray="3 7" />)}
    <path d="M38 40 C90 48 104 50 145 66 S205 79 246 88 308 110 352 119 415 134 455 147 535 160 575 174 626 183 665 192 L665 196 L38 196Z" fill="url(#chartFill)" />
    <path d="M38 40 C90 48 104 50 145 66 S205 79 246 88 308 110 352 119 415 134 455 147 535 160 575 174 626 183 665 192" fill="none" stroke="#54e2df" strokeWidth="2.5" strokeLinecap="round"/>
    <path d="M38 40 C90 48 104 50 145 66 S205 79 246 88 308 110 352 119 415 134 455 147" fill="none" stroke="#4b8cff" strokeWidth="2" strokeDasharray="5 6" opacity=".8"/>
    {["HOY","DÍA 3","DÍA 6","DÍA 9","DÍA 12","DÍA 14"].map((x,i)=><text key={x} x={38+i*125} y="207" fill="#62758d" fontSize="9" fontFamily="DM Mono">{x}</text>)}
    <circle cx="455" cy="147" r="5" fill="#f59e0b"/><circle cx="455" cy="147" r="10" fill="#f59e0b" opacity=".13"/>
  </svg>;
}


function InventoryView({ rows, query }: { rows: InventoryRow[]; query: string }) {
  const [editing, setEditing] = useState<InventoryRow | null>(null);
  const [creating, setCreating] = useState(false);
  const [productDialogOpen, setProductDialogOpen] = useState(false);
  const [nextStock, setNextStock] = useState("");
  const [reason, setReason] = useState("");
  const [error, setError] = useState("");
  const [form, setForm] = useState({ sku: "", name: "", stock: "0", daily: "0", lead: "0", buffer: "0", cost: "0", supplier: "" });
  const visible = rows.filter((row) => (row.sku + " " + row.name).toLocaleLowerCase().includes(query.toLocaleLowerCase()));
  const critical = rows.filter((row) => row.status === "Crítico").length;
  const reorder = rows.filter((row) => row.status === "Reponer").length;
  const stockValue = rows.reduce((sum, row) => sum + row.stock * row.cost, 0);
  const money = new Intl.NumberFormat("es-ES", { style: "currency", currency: "EUR", maximumFractionDigits: 0 });
  const closeProduct = () => { setCreating(false); setProductDialogOpen(false); setEditing(null); setError(""); };
  const openProduct = (row?: InventoryRow) => {
    setEditing(row || null);
    setCreating(!row);
    setProductDialogOpen(true);
    setError("");
    setForm(row ? { sku: row.sku === "—" ? "" : row.sku, name: row.name, stock: String(row.stock), daily: String(row.daily), lead: String(row.lead), buffer: "0", cost: String(row.cost), supplier: "" } : { sku: "", name: "", stock: "0", daily: "0", lead: "0", buffer: "0", cost: "0", supplier: "" });
  };
  const saveProduct = (event: React.FormEvent) => {
    event.preventDefault();
    const values = [form.stock, form.daily, form.lead, form.buffer, form.cost];
    if (values.some((value) => value.trim() === "")) { setError("Completa todos los campos numéricos."); return; }
    const result = saveLegacyProduct({
      id: editing?.id, sku: form.sku, name: form.name,
      stock: Number(form.stock), daily: Number(form.daily), lead: Number(form.lead),
      buffer: Number(form.buffer), cost: Number(form.cost), supplier: form.supplier,
    });
    if (!result.ok) { setError(result.error); return; }
    window.dispatchEvent(new Event("stockpulse:refresh"));
    closeProduct();
  };
  return <motion.div key="inventory" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}>
    <div className="mb-7">
      <div className="mb-3 font-mono text-[9px] tracking-[.2em] text-cyanpulse/80">OPERATIONS INTELLIGENCE / 02</div>
      <h1 className="text-3xl font-semibold tracking-[-.055em] text-white md:text-[42px]">Radar de inventario.</h1>
      <p className="mt-3 max-w-2xl text-[12px] leading-6 text-slate-400">Inventario local con alta y edición de referencias, recuentos y trazabilidad de movimientos. No sustituye una sincronización con ERP.</p>
    </div>
    <div className="mb-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
      {[{label:"REFERENCIAS",value:String(rows.length),sub:"Productos guardados en este navegador"},{label:"RIESGO DE ROTURA",value:String(critical),sub:"Cobertura igual o inferior al plazo"},{label:"REPOSICIÓN",value:String(reorder),sub:"Por debajo del punto de pedido"},{label:"VALOR A COSTE",value:money.format(stockValue),sub:"Estimación con coste unitario registrado"}].map((item)=><div key={item.label} className="rounded-xl border border-white/[.07] bg-panel/80 p-4 shadow-panel"><div className="font-mono text-[8px] tracking-[.16em] text-slate-500">{item.label}</div><div className="mt-4 font-mono text-[25px] tracking-tight text-slate-100">{item.value}</div><div className="mt-1 text-[9px] text-slate-500">{item.sub}</div></div>)}
    </div>
    <section className="overflow-hidden rounded-xl border border-white/[.08] bg-panel/70 shadow-panel">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/[.06] px-5 py-4"><div><div className="font-mono text-[9px] tracking-[.16em] text-slate-500">INVENTORY INTELLIGENCE</div><h2 className="mt-1 text-[14px] font-semibold">Existencias y cobertura</h2></div><div className="flex items-center gap-2"><span className="rounded-md border border-cyanpulse/15 bg-cyanpulse/[.06] px-2 py-1 font-mono text-[8px] text-cyanpulse">LECTURA Y EDICIÓN LOCAL</span><button onClick={()=>openProduct()} className="inline-flex items-center gap-2 rounded-lg bg-cyanpulse px-3 py-2 text-[10px] font-bold text-[#07131a] hover:brightness-110"><Plus size={13}/> Nuevo producto</button></div></div>
      <div className="overflow-x-auto"><table className="w-full min-w-[790px] text-left"><thead className="bg-black/20 font-mono text-[8px] tracking-wider text-slate-500"><tr>{["REFERENCIA","PRODUCTO","STOCK","ENTRANTE","CONSUMO / DÍA","PLAZO","COBERTURA","ESTADO"].map((head)=><th key={head} className="px-4 py-3 font-medium">{head}</th>)}<th className="px-4 py-3 font-medium">ACCIÓN</th></tr></thead><tbody className="divide-y divide-white/[.05]">{visible.map((row)=><tr key={row.id} className="transition hover:bg-white/[.025]"><td className="px-4 py-3 font-mono text-[10px] text-cyan-100">{row.sku}</td><td className="max-w-[230px] truncate px-4 py-3 text-[10px] font-semibold text-slate-200">{row.name}</td><td className="px-4 py-3 font-mono text-[10px] text-slate-200">{row.stock.toLocaleString("es-ES")}</td><td className="px-4 py-3 font-mono text-[10px] text-slate-400">{row.incoming.toLocaleString("es-ES")}</td><td className="px-4 py-3 font-mono text-[10px] text-slate-400">{row.daily.toLocaleString("es-ES")}</td><td className="px-4 py-3 font-mono text-[10px] text-slate-400">{row.lead} d</td><td className="px-4 py-3 font-mono text-[10px] text-slate-200">{row.cover === null ? "—" : row.cover.toLocaleString("es-ES",{maximumFractionDigits:1})+" d"}</td><td className="px-4 py-3"><span className={row.status === "Crítico" ? "rounded px-2 py-1 text-[8px] bg-rose-400/10 text-rose-200" : row.status === "Reponer" ? "rounded px-2 py-1 text-[8px] bg-amber-300/10 text-amber-200" : "rounded px-2 py-1 text-[8px] bg-cyanpulse/10 text-cyan-100"}>{row.status}</span></td><td className="px-4 py-3"><div className="flex gap-1"><button onClick={()=>openProduct(row)} className="rounded-md border border-white/10 px-2.5 py-1.5 text-[9px] text-slate-200 hover:bg-white/[.05]">Editar</button><button onClick={()=>{setEditing(row);setNextStock(String(row.stock));setReason("");setError("");}} className="rounded-md border border-white/10 px-2.5 py-1.5 text-[9px] text-slate-200 hover:bg-white/[.05]">Recuento</button></div></td></tr>)}</tbody></table></div>
      {visible.length===0&&<div className="p-10 text-center text-[11px] text-slate-500">{rows.length===0?"No se han encontrado datos de inventario locales. Abre primero la aplicación clásica y guarda un espacio de trabajo.":"No hay referencias que coincidan con la búsqueda."}</div>}
      <div className="border-t border-white/[.06] px-5 py-3 text-[9px] text-slate-500">Datos procedentes de <code className="text-slate-300">stockpulse_demo_v1</code> · altas, ediciones y recuentos registrados en el libro de movimientos · almacenamiento local</div>
    </section>
    {productDialogOpen && <div className="fixed inset-0 z-[80] flex items-center justify-center bg-black/75 p-4" onClick={closeProduct}><form onSubmit={saveProduct} onClick={(event)=>event.stopPropagation()} className="max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-white/10 bg-[#101827] p-6 shadow-2xl"><div className="font-mono text-[9px] tracking-[.18em] text-cyanpulse">INVENTORY MASTER DATA</div><h2 className="mt-2 text-xl font-semibold text-white">{editing ? "Editar producto" : "Nueva referencia"}</h2><p className="mt-2 text-[11px] text-slate-400">Completa los datos operativos para calcular cobertura y necesidades de reposición.</p><div className="mt-5 grid gap-4 sm:grid-cols-2">{([{key:"sku",label:"REFERENCIA / SKU",type:"text"},{key:"name",label:"NOMBRE DEL PRODUCTO",type:"text"},{key:"stock",label:"STOCK DISPONIBLE",type:"number"},{key:"daily",label:"CONSUMO DIARIO",type:"number"},{key:"lead",label:"PLAZO DE ENTREGA (DÍAS)",type:"number"},{key:"buffer",label:"COLCHÓN DE SEGURIDAD (DÍAS)",type:"number"},{key:"cost",label:"COSTE UNITARIO (€)",type:"number"},{key:"supplier",label:"PROVEEDOR",type:"text"}] as const).map(field=><label key={field.key} className="block"><span className="font-mono text-[8px] tracking-wider text-slate-400">{field.label}</span><input required={field.key==="sku"||field.key==="name"} type={field.type} min={field.type==="number"?"0":undefined} step={field.type==="number"?"any":undefined} value={form[field.key]} onChange={(event)=>setForm(current=>({...current,[field.key]:event.target.value}))} className="mt-2 w-full rounded-lg border border-white/10 bg-black/20 px-3 py-2.5 text-[11px] text-white outline-none focus:border-cyanpulse/50"/></label>)}</div>{error&&<p className="mt-4 text-[10px] text-rose-300">{error}</p>}<div className="mt-6 flex justify-end gap-2"><button type="button" onClick={closeProduct} className="rounded-lg border border-white/10 px-4 py-2.5 text-[10px] text-slate-300">Cancelar</button><button type="submit" className="rounded-lg bg-cyanpulse px-4 py-2.5 text-[10px] font-bold text-[#07131a]">Guardar producto</button></div><p className="mt-4 text-[9px] leading-4 text-slate-500">Se guardará en este navegador. El coste y el consumo son datos operativos introducidos manualmente; no se sincronizan con servicios externos.</p></form></div>}
    {editing && !productDialogOpen && <div className="fixed inset-0 z-[80] flex items-center justify-center bg-black/70 p-4" onClick={()=>setEditing(null)}><form onSubmit={(event)=>{event.preventDefault();if(!nextStock.trim()){setError("Introduce el nuevo stock disponible.");return;}const result=adjustLegacyStock(editing.id,Number(nextStock),reason);if(!result.ok){setError(result.error);return;}window.dispatchEvent(new Event("stockpulse:refresh"));setEditing(null);}} onClick={(event)=>event.stopPropagation()} className="w-full max-w-md rounded-2xl border border-white/10 bg-[#101827] p-6 shadow-2xl"><div className="font-mono text-[9px] tracking-[.18em] text-cyanpulse">INVENTORY CONTROL</div><h2 className="mt-2 text-xl font-semibold text-white">Recuento físico</h2><p className="mt-2 text-[11px] text-slate-400">{editing.name} · {editing.sku}</p><label className="mt-5 block text-[9px] font-mono tracking-wider text-slate-400">STOCK CONTADO</label><input autoFocus type="number" min="0" step="1" value={nextStock} onChange={(event)=>setNextStock(event.target.value)} className="mt-2 w-full rounded-lg border border-white/10 bg-black/20 px-3 py-3 font-mono text-lg text-white outline-none focus:border-cyanpulse/50"/><label className="mt-4 block text-[9px] font-mono tracking-wider text-slate-400">MOTIVO DEL RECUENTO</label><input value={reason} onChange={(event)=>setReason(event.target.value)} placeholder="Recuento físico, corrección…" className="mt-2 w-full rounded-lg border border-white/10 bg-black/20 px-3 py-3 text-[11px] text-white outline-none focus:border-cyanpulse/50"/>{error&&<p className="mt-3 text-[10px] text-rose-300">{error}</p>}<div className="mt-6 flex justify-end gap-2"><button type="button" onClick={()=>setEditing(null)} className="rounded-lg border border-white/10 px-4 py-2.5 text-[10px] text-slate-300">Cancelar</button><button type="submit" className="rounded-lg bg-cyanpulse px-4 py-2.5 text-[10px] font-bold text-[#07131a]">Guardar recuento</button></div><p className="mt-4 text-[9px] leading-4 text-slate-500">Se registrará un movimiento local. No modifica datos en la nube.</p></form></div>}
  </motion.div>;
}

function SuppliersView({ rows, query }: { rows: SupplierRow[]; query: string }) {
  const visible = rows.filter((row) => (row.name + " " + row.category + " " + row.contact).toLocaleLowerCase().includes(query.toLocaleLowerCase()));
  const review = rows.filter((row) => row.status === "Revisar").length;
  const avgReliability = rows.length ? rows.reduce((sum, row) => sum + row.reliability, 0) / rows.length : 0;
  return <motion.div key="suppliers" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}>
    <div className="mb-7"><div className="mb-3 font-mono text-[9px] tracking-[.2em] text-cyanpulse/80">OPERATIONS INTELLIGENCE / 03</div><h1 className="text-3xl font-semibold tracking-[-.055em] text-white md:text-[42px]">Red de proveedores.</h1><p className="mt-3 max-w-2xl text-[12px] leading-6 text-slate-400">Visibilidad sobre plazos, fiabilidad y retrasos registrados. Los indicadores se calculan localmente y no verifican por sí mismos el rendimiento real del proveedor.</p></div>
    <div className="mb-5 grid gap-3 sm:grid-cols-3">{[{label:"PROVEEDORES",value:String(rows.length),sub:"Registros locales"},{label:"SEÑALES A REVISAR",value:String(review),sub:"Fiabilidad menor al 85% o retrasos ≥ 20%"},{label:"FIABILIDAD MEDIA",value:rows.length ? avgReliability.toLocaleString("es-ES",{maximumFractionDigits:1})+"%" : "—",sub:"Media simple de valores registrados"}].map((item)=><div key={item.label} className="rounded-xl border border-white/[.07] bg-panel/80 p-4 shadow-panel"><div className="font-mono text-[8px] tracking-[.16em] text-slate-500">{item.label}</div><div className="mt-4 font-mono text-[25px] tracking-tight text-slate-100">{item.value}</div><div className="mt-1 text-[9px] text-slate-500">{item.sub}</div></div>)}</div>
    <section className="overflow-hidden rounded-xl border border-white/[.08] bg-panel/70 shadow-panel"><div className="flex items-center justify-between border-b border-white/[.06] px-5 py-4"><div><div className="font-mono text-[9px] tracking-[.16em] text-slate-500">SUPPLIER NETWORK</div><h2 className="mt-1 text-[14px] font-semibold">Rendimiento registrado</h2></div><span className="rounded-md border border-cyanpulse/15 bg-cyanpulse/[.06] px-2 py-1 font-mono text-[8px] text-cyanpulse">LECTURA LOCAL</span></div>
    <div className="overflow-x-auto"><table className="w-full min-w-[780px] text-left"><thead className="bg-black/20 font-mono text-[8px] tracking-wider text-slate-500"><tr>{["PROVEEDOR","CATEGORÍA","PLAZO","FIABILIDAD","PEDIDOS","RETRASOS","CONTACTO","ESTADO"].map((head)=><th key={head} className="px-4 py-3 font-medium">{head}</th>)}</tr></thead><tbody className="divide-y divide-white/[.05]">{visible.map((row)=><tr key={row.id} className="hover:bg-white/[.025]"><td className="px-4 py-3 text-[10px] font-semibold text-slate-200">{row.name}</td><td className="px-4 py-3 text-[10px] text-slate-400">{row.category}</td><td className="px-4 py-3 font-mono text-[10px] text-slate-300">{row.lead} d</td><td className="px-4 py-3 font-mono text-[10px] text-slate-300">{row.reliability}%</td><td className="px-4 py-3 font-mono text-[10px] text-slate-300">{row.orders}</td><td className="px-4 py-3 font-mono text-[10px] text-slate-300">{row.late}</td><td className="px-4 py-3 text-[10px] text-slate-400">{row.contact}</td><td className="px-4 py-3"><span className={row.status === "Revisar" ? "rounded px-2 py-1 text-[8px] bg-amber-300/10 text-amber-200" : "rounded px-2 py-1 text-[8px] bg-cyanpulse/10 text-cyan-100"}>{row.status}</span></td></tr>)}</tbody></table></div>
    {visible.length===0&&<div className="p-10 text-center text-[11px] text-slate-500">{rows.length===0?"No hay proveedores guardados en el espacio local.":"No hay proveedores que coincidan con la búsqueda."}</div>}
    <div className="border-t border-white/[.06] px-5 py-3 text-[9px] text-slate-500">Solo lectura · no se envían correos ni se modifican fichas de proveedor</div></section>
  </motion.div>;
}


function PurchaseOrdersView({ rows, query }: { rows: PurchaseOrderRow[]; query: string }) {
  const visible = rows.filter((row) => (row.reference + " " + row.supplier + " " + row.sku + " " + row.product).toLocaleLowerCase().includes(query.toLocaleLowerCase()));
  const overdue = rows.filter((row) => row.status === "Retrasado");
  const open = rows.filter((row) => row.pending > 0);
  const pendingUnits = open.reduce((sum, row) => sum + row.pending, 0);
  return <motion.div key="orders" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}>
    <div className="mb-7"><div className="mb-3 font-mono text-[9px] tracking-[.2em] text-cyanpulse/80">OPERATIONS INTELLIGENCE / 04</div><h1 className="text-3xl font-semibold tracking-[-.055em] text-white md:text-[42px]">Centro de compras.</h1><p className="mt-3 max-w-2xl text-[12px] leading-6 text-slate-400">Seguimiento de pedidos de compra y cantidades pendientes de recepción. Esta vista no crea, modifica ni envía pedidos.</p></div>
    <div className="mb-5 grid gap-3 sm:grid-cols-3">{[{label:"PEDIDOS REGISTRADOS",value:String(rows.length),sub:"Órdenes guardadas"},{label:"PEDIDOS ABIERTOS",value:String(open.length),sub:"Con unidades pendientes"},{label:"UNIDADES PENDIENTES",value:pendingUnits.toLocaleString("es-ES"),sub:overdue.length+" pedidos retrasados"}].map((item)=><div key={item.label} className="rounded-xl border border-white/[.07] bg-panel/80 p-4 shadow-panel"><div className="font-mono text-[8px] tracking-[.16em] text-slate-500">{item.label}</div><div className="mt-4 font-mono text-[25px] tracking-tight text-slate-100">{item.value}</div><div className="mt-1 text-[9px] text-slate-500">{item.sub}</div></div>)}</div>
    <section className="overflow-hidden rounded-xl border border-white/[.08] bg-panel/70 shadow-panel"><div className="flex items-center justify-between border-b border-white/[.06] px-5 py-4"><div><div className="font-mono text-[9px] tracking-[.16em] text-slate-500">PURCHASING CONTROL</div><h2 className="mt-1 text-[14px] font-semibold">Pedidos y recepciones</h2></div><span className="rounded-md border border-cyanpulse/15 bg-cyanpulse/[.06] px-2 py-1 font-mono text-[8px] text-cyanpulse">LECTURA LOCAL</span></div>
    <div className="overflow-x-auto"><table className="w-full min-w-[850px] text-left"><thead className="bg-black/20 font-mono text-[8px] tracking-wider text-slate-500"><tr>{["PEDIDO","PROVEEDOR","REFERENCIA","PEDIDAS","RECIBIDAS","PENDIENTES","ENTREGA PREVISTA","ESTADO"].map((head)=><th key={head} className="px-4 py-3 font-medium">{head}</th>)}</tr></thead><tbody className="divide-y divide-white/[.05]">{visible.map((row)=><tr key={row.id} className="hover:bg-white/[.025]"><td className="px-4 py-3 font-mono text-[10px] text-cyan-100">{row.reference}</td><td className="px-4 py-3 text-[10px] text-slate-300">{row.supplier}</td><td className="px-4 py-3 text-[10px] text-slate-400">{row.sku} · {row.product}</td><td className="px-4 py-3 font-mono text-[10px] text-slate-300">{row.quantity.toLocaleString("es-ES")}</td><td className="px-4 py-3 font-mono text-[10px] text-slate-300">{row.received.toLocaleString("es-ES")}</td><td className="px-4 py-3 font-mono text-[10px] text-slate-100">{row.pending.toLocaleString("es-ES")}</td><td className="px-4 py-3 font-mono text-[10px] text-slate-400">{row.expectedDate || "—"}</td><td className="px-4 py-3"><span className={row.status === "Retrasado" ? "rounded px-2 py-1 text-[8px] bg-rose-400/10 text-rose-200" : row.status === "En plazo" ? "rounded px-2 py-1 text-[8px] bg-amber-300/10 text-amber-200" : "rounded px-2 py-1 text-[8px] bg-cyanpulse/10 text-cyan-100"}>{row.status}</span></td></tr>)}</tbody></table></div>
    {visible.length===0&&<div className="p-10 text-center text-[11px] text-slate-500">{rows.length===0?"No hay pedidos de compra guardados en el espacio local.":"No hay pedidos que coincidan con la búsqueda."}</div>}
    <div className="border-t border-white/[.06] px-5 py-3 text-[9px] text-slate-500">Solo lectura · las recepciones y modificaciones continúan en la aplicación clásica</div></section>
  </motion.div>;
}


function BuyPlanView({ rows, query }: { rows: InventoryRow[]; query: string }) {
  const suggestions = rows.map((row) => ({ ...row, suggested: Math.max(0, Math.ceil(row.daily * (row.lead + 7) - row.stock - row.incoming)) }))
    .filter((row) => row.suggested > 0 && (row.sku + " " + row.name).toLocaleLowerCase().includes(query.toLocaleLowerCase()))
    .sort((a, b) => b.suggested * b.cost - a.suggested * a.cost);
  const estimated = suggestions.reduce((sum, row) => sum + row.suggested * row.cost, 0);
  const money = new Intl.NumberFormat("es-ES", { style: "currency", currency: "EUR", maximumFractionDigits: 0 });
  return <motion.div key="buy" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}>
    <div className="mb-7"><div className="mb-3 font-mono text-[9px] tracking-[.2em] text-cyanpulse/80">OPERATIONS INTELLIGENCE / 05</div><h1 className="text-3xl font-semibold tracking-[-.055em] text-white md:text-[42px]">Plan de compra.</h1><p className="mt-3 max-w-2xl text-[12px] leading-6 text-slate-400">Propuesta de reposición calculada desde consumo, plazo, stock y entradas pendientes. Es una sugerencia matemática local, no una orden de compra validada.</p></div>
    <div className="mb-5 grid gap-3 sm:grid-cols-3">{[{label:"REFERENCIAS A REPONER",value:String(suggestions.length),sub:"Con cantidad sugerida positiva"},{label:"UNIDADES PROPUESTAS",value:suggestions.reduce((sum,row)=>sum+row.suggested,0).toLocaleString("es-ES"),sub:"Suma de cantidades calculadas"},{label:"COSTE ORIENTATIVO",value:money.format(estimated),sub:"Coste unitario actual × cantidad sugerida"}].map((item)=><div key={item.label} className="rounded-xl border border-white/[.07] bg-panel/80 p-4 shadow-panel"><div className="font-mono text-[8px] tracking-[.16em] text-slate-500">{item.label}</div><div className="mt-4 font-mono text-[25px] tracking-tight text-slate-100">{item.value}</div><div className="mt-1 text-[9px] text-slate-500">{item.sub}</div></div>)}</div>
    <section className="overflow-hidden rounded-xl border border-white/[.08] bg-panel/70 shadow-panel"><div className="flex items-center justify-between border-b border-white/[.06] px-5 py-4"><div><div className="font-mono text-[9px] tracking-[.16em] text-slate-500">REPLENISHMENT ENGINE</div><h2 className="mt-1 text-[14px] font-semibold">Necesidades de reposición</h2></div><span className="rounded-md border border-amber-300/15 bg-amber-300/[.05] px-2 py-1 font-mono text-[8px] text-amber-100">PROPUESTA · NO EJECUTADA</span></div>
    <div className="overflow-x-auto"><table className="w-full min-w-[780px] text-left"><thead className="bg-black/20 font-mono text-[8px] tracking-wider text-slate-500"><tr>{["REFERENCIA","PRODUCTO","STOCK","ENTRANTE","CONSUMO / DÍA","PLAZO","CANTIDAD SUGERIDA","COSTE ORIENTATIVO"].map((head)=><th key={head} className="px-4 py-3 font-medium">{head}</th>)}</tr></thead><tbody className="divide-y divide-white/[.05]">{suggestions.map((row)=><tr key={row.id} className="hover:bg-white/[.025]"><td className="px-4 py-3 font-mono text-[10px] text-cyan-100">{row.sku}</td><td className="px-4 py-3 text-[10px] text-slate-200">{row.name}</td><td className="px-4 py-3 font-mono text-[10px] text-slate-400">{row.stock}</td><td className="px-4 py-3 font-mono text-[10px] text-slate-400">{row.incoming}</td><td className="px-4 py-3 font-mono text-[10px] text-slate-400">{row.daily}</td><td className="px-4 py-3 font-mono text-[10px] text-slate-400">{row.lead} d</td><td className="px-4 py-3 font-mono text-[11px] font-semibold text-cyan-100">{row.suggested.toLocaleString("es-ES")} uds.</td><td className="px-4 py-3 font-mono text-[10px] text-slate-300">{money.format(row.suggested*row.cost)}</td></tr>)}</tbody></table></div>
    {suggestions.length===0&&<div className="p-10 text-center text-[11px] text-slate-500">No hay referencias con reposición sugerida para los datos actuales.</div>}
    <div className="border-t border-white/[.06] px-5 py-3 text-[9px] text-slate-500">Fórmula: consumo diario × (plazo + 7 días) − stock − entradas pendientes · revisar MOQ, múltiplos, presupuesto y proveedor antes de convertir en pedido</div></section>
  </motion.div>;
}


function SalesView({ rows, query }: { rows: SaleRow[]; query: string }) {
  const visible = rows.filter((row) => [row.ref,row.customer,row.sku,row.productName].join(" ").toLocaleLowerCase().includes(query.toLocaleLowerCase()));
  const completed = rows.filter((row) => row.status === "completed");
  const revenue = completed.reduce((sum,row)=>sum+row.revenue,0);
  const margin = completed.reduce((sum,row)=>sum+row.margin,0);
  const units = completed.reduce((sum,row)=>sum+row.quantity,0);
  const money = new Intl.NumberFormat("es-ES",{style:"currency",currency:"EUR",maximumFractionDigits:0});
  return <motion.div key="sales" initial={{opacity:0,y:8}} animate={{opacity:1,y:0}}>
    <div className="mb-7"><div className="mb-3 font-mono text-[9px] tracking-[.2em] text-cyanpulse/80">OPERATIONS INTELLIGENCE / 06</div><h1 className="text-3xl font-semibold tracking-[-.055em] text-white md:text-[42px]">Centro de ventas.</h1><p className="mt-3 max-w-2xl text-[12px] leading-6 text-slate-400">Registro comercial guardado en el navegador, vinculado a las referencias de inventario. No emite facturas ni procesa pagos.</p></div>
    <div className="mb-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">{[{label:"FACTURACIÓN REGISTRADA",value:money.format(revenue),sub:"Solo ventas completadas"},{label:"MARGEN BRUTO EST.",value:money.format(margin),sub:"Antes de gastos e impuestos"},{label:"UNIDADES VENDIDAS",value:units.toLocaleString("es-ES"),sub:"Operaciones completadas"},{label:"OPERACIONES",value:String(rows.length),sub:rows.filter(x=>x.status==="cancelled").length+" canceladas"}].map(item=><div key={item.label} className="rounded-xl border border-white/[.07] bg-panel/80 p-4 shadow-panel"><div className="font-mono text-[8px] tracking-[.16em] text-slate-500">{item.label}</div><div className="mt-4 font-mono text-[23px] tracking-tight text-slate-100">{item.value}</div><div className="mt-1 text-[9px] text-slate-500">{item.sub}</div></div>)}</div>
    <section className="overflow-hidden rounded-xl border border-white/[.08] bg-panel/70 shadow-panel"><div className="border-b border-white/[.06] px-5 py-4"><div className="font-mono text-[9px] tracking-[.16em] text-slate-500">REVENUE OPERATIONS</div><h2 className="mt-1 text-[14px] font-semibold">Registro comercial</h2></div>
    <div className="overflow-x-auto"><table className="w-full min-w-[850px] text-left"><thead className="bg-black/20 font-mono text-[8px] tracking-wider text-slate-500"><tr>{["REFERENCIA / FECHA","CLIENTE","PRODUCTO / SKU","UNIDADES","PRECIO UNIT.","FACTURACIÓN","MARGEN BRUTO","ESTADO"].map(x=><th key={x} className="px-4 py-3 font-medium">{x}</th>)}</tr></thead><tbody className="divide-y divide-white/[.05]">{visible.map(row=><tr key={row.id} className="hover:bg-white/[.025]"><td className="px-4 py-3 font-mono text-[10px] text-cyan-100">{row.ref}<small className="block text-slate-500">{row.date}</small></td><td className="px-4 py-3 text-[10px] text-slate-300">{row.customer}</td><td className="px-4 py-3 text-[10px] text-slate-300">{row.productName}<small className="block text-slate-500">{row.sku}</small></td><td className="px-4 py-3 font-mono text-[10px]">{row.quantity}</td><td className="px-4 py-3 font-mono text-[10px]">{money.format(row.unitPrice)}</td><td className="px-4 py-3 font-mono text-[10px]">{money.format(row.revenue)}</td><td className={row.margin>=0?"px-4 py-3 font-mono text-[10px] text-emerald-200":"px-4 py-3 font-mono text-[10px] text-rose-200"}>{money.format(row.margin)}</td><td className="px-4 py-3"><span className={row.status==="completed"?"rounded px-2 py-1 text-[8px] bg-cyanpulse/10 text-cyan-100":"rounded px-2 py-1 text-[8px] bg-rose-400/10 text-rose-200"}>{row.status==="completed"?"Completada":"Cancelada"}</span></td></tr>)}</tbody></table></div>
    {visible.length===0&&<div className="p-10 text-center text-[11px] text-slate-500">No hay ventas registradas que coincidan con la búsqueda.</div>}
    <div className="border-t border-white/[.06] px-5 py-3 text-[9px] text-slate-500">Lectura local · la creación, edición y cancelación de ventas continúa en la aplicación clásica</div></section>
  </motion.div>;
}

function InsightsView({ inventory, sales, suppliers, orders }: { inventory: InventoryRow[]; sales: SaleRow[]; suppliers: SupplierRow[]; orders: PurchaseOrderRow[] }) {
  const money = new Intl.NumberFormat("es-ES",{style:"currency",currency:"EUR",maximumFractionDigits:0});
  const capital = inventory.reduce((sum,row)=>sum+row.stock*row.cost,0);
  const inbound = inventory.reduce((sum,row)=>sum+row.incoming*row.cost,0);
  const excess = inventory.filter(row=>row.cover!==null&&row.cover>90);
  const excessCapital = excess.reduce((sum,row)=>sum+row.stock*row.cost,0);
  const critical = inventory.filter(row=>row.status==="Crítico");
  const pendingOrders = orders.filter(row=>row.pending>0);
  const completedSales = sales.filter(row=>row.status==="completed");
  const revenue = completedSales.reduce((sum,row)=>sum+row.revenue,0);
  const grossMargin = completedSales.reduce((sum,row)=>sum+row.margin,0);
  const dataGaps = inventory.filter(row=>row.daily<=0||row.lead<=0||row.cost<=0);
  const metrics = [
    {label:"CAPITAL EN STOCK",value:money.format(capital),sub:"Coste estimado de existencias actuales"},
    {label:"CAPITAL ENTRANTE",value:money.format(inbound),sub:"Coste de las unidades entrantes registradas"},
    {label:"CAPITAL CON +90 DÍAS",value:money.format(excessCapital),sub:excess.length+" referencias con cobertura superior a 90 días"},
    {label:"RIESGO DE ROTURA",value:String(critical.length),sub:"Referencias con cobertura ≤ plazo"},
    {label:"VENTAS REGISTRADAS",value:money.format(revenue),sub:"Ventas completadas en el histórico local"},
    {label:"MARGEN BRUTO EST.",value:money.format(grossMargin),sub:"Sin gastos operativos ni impuestos"},
    {label:"PEDIDOS PENDIENTES",value:String(pendingOrders.length),sub:pendingOrders.reduce((sum,row)=>sum+row.pending,0).toLocaleString("es-ES")+" unidades por recibir"},
    {label:"DATOS POR COMPLETAR",value:String(dataGaps.length),sub:"Referencias sin consumo, plazo o coste"}
  ];
  return <motion.div key="insights" initial={{opacity:0,y:8}} animate={{opacity:1,y:0}}>
    <div className="mb-7"><div className="mb-3 font-mono text-[9px] tracking-[.2em] text-cyanpulse/80">OPERATIONS INTELLIGENCE / 08</div><h1 className="text-3xl font-semibold tracking-[-.055em] text-white md:text-[42px]">Insights operativos.</h1><p className="mt-3 max-w-2xl text-[12px] leading-6 text-slate-400">Lectura económica y operativa derivada de los datos locales. Los importes son estimaciones al coste registrado, no valoración contable.</p></div>
    <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">{metrics.map(item=><div key={item.label} className="rounded-xl border border-white/[.07] bg-panel/80 p-4 shadow-panel"><div className="font-mono text-[8px] tracking-[.16em] text-slate-500">{item.label}</div><div className="mt-4 font-mono text-[23px] tracking-tight text-slate-100">{item.value}</div><div className="mt-1 text-[9px] text-slate-500">{item.sub}</div></div>)}</div>
    <div className="mt-5 grid gap-4 xl:grid-cols-2">
      <section className="rounded-xl border border-white/[.08] bg-panel/70 p-5"><div className="font-mono text-[9px] tracking-[.16em] text-slate-500">CAPITAL EXPOSURE</div><h2 className="mt-1 text-[14px] font-semibold">Concentración de capital por categoría</h2>{Object.entries(inventory.reduce<Record<string,number>>((acc,row)=>{acc[row.status]=(acc[row.status]||0)+row.stock*row.cost;return acc},{})).map(([key,value])=><div key={key} className="mt-4"><div className="mb-1 flex justify-between text-[10px]"><span className="text-slate-300">{key}</span><b className="font-mono text-slate-100">{money.format(value)}</b></div><div className="h-1.5 overflow-hidden rounded-full bg-white/[.06]"><div className="h-full rounded-full bg-cyanpulse" style={{width:(capital>0?value/capital*100:0)+"%"}}/></div></div>)}</section>
      <section className="rounded-xl border border-white/[.08] bg-panel/70 p-5"><div className="font-mono text-[9px] tracking-[.16em] text-slate-500">SUPPLIER EXPOSURE</div><h2 className="mt-1 text-[14px] font-semibold">Proveedores que requieren revisión</h2>{suppliers.filter(row=>row.status==="Revisar").slice(0,6).map(row=><div key={row.id} className="flex items-center justify-between gap-3 border-b border-white/[.05] py-3"><div><div className="text-[10px] font-semibold text-slate-200">{row.name}</div><div className="mt-1 text-[9px] text-slate-500">{row.late} retrasos · {row.orders} pedidos</div></div><span className="font-mono text-[10px] text-amber-100">{row.reliability}%</span></div>)}{suppliers.every(row=>row.status!=="Revisar")&&<p className="mt-4 text-[10px] text-slate-500">No hay señales de proveedor con los umbrales actuales.</p>}</section>
    </div>
    <p className="mt-4 text-[9px] leading-5 text-slate-500">Los cálculos se basan en stock × coste, unidades entrantes × coste y ventas completadas registradas. No sustituyen contabilidad, previsión validada ni análisis financiero completo.</p>
  </motion.div>;
}

function DataDeskView({ inventory, movements }: { inventory: InventoryRow[]; movements: StockMovementRow[] }) {
  const money = new Intl.NumberFormat("es-ES",{style:"currency",currency:"EUR",maximumFractionDigits:0});
  const incomplete = inventory.filter(row=>row.daily<=0||row.lead<=0||row.cost<=0);
  const exportRows = () => {
    const rows = [["Fecha","SKU","Producto","Tipo","Antes","Después","Variación","Motivo","Referencia"],...movements.map(row=>[row.date,row.sku,row.name,row.type,String(row.before),String(row.after),String(row.delta),row.reason,row.sourceRef])];
    const csv = rows.map(row=>row.map(value=>'"'+String(value).replace(/"/g,'""')+'"').join(";")).join("\\n");
    const url = URL.createObjectURL(new Blob(["\\uFEFF"+csv],{type:"text/csv;charset=utf-8"}));
    const link = document.createElement("a"); link.href=url; link.download="stockpulse-movimientos.csv"; link.click(); URL.revokeObjectURL(url);
  };
  return <motion.div key="data" initial={{opacity:0,y:8}} animate={{opacity:1,y:0}}>
    <div className="mb-7 flex flex-wrap items-end justify-between gap-4"><div><div className="mb-3 font-mono text-[9px] tracking-[.2em] text-cyanpulse/80">OPERATIONS INTELLIGENCE / 09</div><h1 className="text-3xl font-semibold tracking-[-.055em] text-white md:text-[42px]">Data desk.</h1><p className="mt-3 max-w-2xl text-[12px] leading-6 text-slate-400">Calidad de datos maestros y trazabilidad de movimientos del inventario local.</p></div><button onClick={exportRows} className="rounded-lg border border-white/10 px-4 py-2.5 text-[10px] text-slate-200 hover:bg-white/[.04]"><Download size={13} className="mr-2 inline"/>Exportar movimientos</button></div>
    <div className="mb-5 grid gap-3 sm:grid-cols-3">{[{label:"REFERENCIAS",value:String(inventory.length),sub:"Productos en el espacio local"},{label:"FICHAS INCOMPLETAS",value:String(incomplete.length),sub:"Sin consumo, plazo o coste"},{label:"MOVIMIENTOS",value:String(movements.length),sub:"Últimos 200 registros"}].map(item=><div key={item.label} className="rounded-xl border border-white/[.07] bg-panel/80 p-4 shadow-panel"><div className="font-mono text-[8px] tracking-[.16em] text-slate-500">{item.label}</div><div className="mt-4 font-mono text-[25px] text-slate-100">{item.value}</div><div className="mt-1 text-[9px] text-slate-500">{item.sub}</div></div>)}</div>
    <section className="mb-5 overflow-hidden rounded-xl border border-white/[.08] bg-panel/70 shadow-panel"><div className="border-b border-white/[.06] px-5 py-4"><div className="font-mono text-[9px] tracking-[.16em] text-slate-500">MASTER DATA QUALITY</div><h2 className="mt-1 text-[14px] font-semibold">Referencias que necesitan completar datos</h2></div><div className="overflow-x-auto"><table className="w-full min-w-[620px] text-left"><thead className="bg-black/20 font-mono text-[8px] tracking-wider text-slate-500"><tr>{["SKU","PRODUCTO","CONSUMO / DÍA","PLAZO","COSTE","ESTADO"].map(x=><th key={x} className="px-4 py-3 font-medium">{x}</th>)}</tr></thead><tbody className="divide-y divide-white/[.05]">{incomplete.slice(0,100).map(row=><tr key={row.id}><td className="px-4 py-3 font-mono text-[10px] text-cyan-100">{row.sku}</td><td className="px-4 py-3 text-[10px] text-slate-200">{row.name}</td><td className="px-4 py-3 font-mono text-[10px]">{row.daily||"—"}</td><td className="px-4 py-3 font-mono text-[10px]">{row.lead||"—"}</td><td className="px-4 py-3 font-mono text-[10px]">{row.cost?money.format(row.cost):"—"}</td><td className="px-4 py-3 text-[9px] text-amber-100">Revisar ficha</td></tr>)}</tbody></table></div>{incomplete.length===0&&<div className="p-6 text-[10px] text-slate-500">No se detectan carencias en los campos básicos revisados.</div>}</section>
    <section className="overflow-hidden rounded-xl border border-white/[.08] bg-panel/70 shadow-panel"><div className="border-b border-white/[.06] px-5 py-4"><div className="font-mono text-[9px] tracking-[.16em] text-slate-500">INVENTORY AUDIT TRAIL</div><h2 className="mt-1 text-[14px] font-semibold">Libro de movimientos</h2></div><div className="overflow-x-auto"><table className="w-full min-w-[760px] text-left"><thead className="bg-black/20 font-mono text-[8px] tracking-wider text-slate-500"><tr>{["FECHA","SKU / PRODUCTO","TIPO","ANTES → DESPUÉS","VARIACIÓN","MOTIVO / REFERENCIA"].map(x=><th key={x} className="px-4 py-3 font-medium">{x}</th>)}</tr></thead><tbody className="divide-y divide-white/[.05]">{movements.map(row=><tr key={row.id}><td className="px-4 py-3 font-mono text-[9px] text-slate-400">{row.date?new Date(row.date.length===10?row.date+"T12:00:00":row.date).toLocaleString("es-ES"):"—"}</td><td className="px-4 py-3 text-[10px] text-slate-200">{row.sku}<small className="block text-slate-500">{row.name}</small></td><td className="px-4 py-3 text-[9px] text-slate-300">{row.type}</td><td className="px-4 py-3 font-mono text-[10px]">{row.before} → {row.after}</td><td className={row.delta>=0?"px-4 py-3 font-mono text-[10px] text-emerald-200":"px-4 py-3 font-mono text-[10px] text-rose-200"}>{row.delta>0?"+":""}{row.delta}</td><td className="px-4 py-3 text-[9px] text-slate-400">{row.reason}<small className="block text-slate-500">{row.sourceRef}</small></td></tr>)}</tbody></table></div>{movements.length===0&&<div className="p-8 text-center text-[10px] text-slate-500">Todavía no hay movimientos registrados.</div>}</section>
    <p className="mt-4 text-[9px] text-slate-500">La exportación contiene los últimos 200 movimientos leídos. Los datos se mantienen en el navegador; no se ha conectado una base de datos central.</p>
  </motion.div>;
}

function AutomationsView({ tasks, runs, query }: { tasks: AutomationTaskRow[]; runs: AutomationRunRow[]; query: string }) {
  const open = tasks.filter(task=>!["completed","dismissed"].includes(task.status));
  const visible = open.filter(task=>(task.title+" "+task.description+" "+task.type).toLocaleLowerCase().includes(query.toLocaleLowerCase()));
  const critical = open.filter(task=>task.priority==="critical").length;
  const moneyDate = (date:string) => date ? new Date(date).toLocaleString("es-ES",{dateStyle:"medium",timeStyle:"short"}) : "—";
  return <motion.div key="automations" initial={{opacity:0,y:8}} animate={{opacity:1,y:0}}>
    <div className="mb-7 flex flex-wrap items-end justify-between gap-4"><div><div className="mb-3 font-mono text-[9px] tracking-[.2em] text-cyanpulse/80">OPERATIONS INTELLIGENCE / 07</div><h1 className="text-3xl font-semibold tracking-[-.055em] text-white md:text-[42px]">Automatizaciones.</h1><p className="mt-3 max-w-2xl text-[12px] leading-6 text-slate-400">Cola de tareas y ejecuciones del motor local de reglas. Las acciones externas requieren revisión y aprobación humana.</p></div><span className="rounded-md border border-amber-300/15 bg-amber-300/[.05] px-3 py-2 font-mono text-[8px] tracking-wider text-amber-100">MOTOR LOCAL · NO PROGRAMADO</span></div>
    <div className="mb-5 grid gap-3 sm:grid-cols-3">{[{label:"TAREAS ABIERTAS",value:String(open.length),sub:"Pendientes, en curso o borrador"},{label:"PRIORIDAD CRÍTICA",value:String(critical),sub:"Revisión prioritaria"},{label:"EJECUCIONES REGISTRADAS",value:String(runs.length),sub:"Historial local"}].map(item=><div key={item.label} className="rounded-xl border border-white/[.07] bg-panel/80 p-4 shadow-panel"><div className="font-mono text-[8px] tracking-[.16em] text-slate-500">{item.label}</div><div className="mt-4 font-mono text-[25px] text-slate-100">{item.value}</div><div className="mt-1 text-[9px] text-slate-500">{item.sub}</div></div>)}</div>
    <section className="overflow-hidden rounded-xl border border-white/[.08] bg-panel/70 shadow-panel"><div className="border-b border-white/[.06] px-5 py-4"><div className="font-mono text-[9px] tracking-[.16em] text-slate-500">WORK QUEUE</div><h2 className="mt-1 text-[14px] font-semibold">Tareas que requieren atención</h2></div>
    <div className="divide-y divide-white/[.05]">{visible.map(task=><article key={task.id} className="grid gap-3 p-5 md:grid-cols-[1fr_auto]"><div><div className="mb-2 flex flex-wrap items-center gap-2"><span className={task.priority==="critical"?"rounded px-2 py-1 text-[8px] bg-rose-400/10 text-rose-200":task.priority==="high"?"rounded px-2 py-1 text-[8px] bg-amber-300/10 text-amber-100":"rounded px-2 py-1 text-[8px] bg-white/[.06] text-slate-300"}>{task.priority.toUpperCase()}</span><span className="font-mono text-[8px] text-slate-500">{task.type.replaceAll("_"," ").toUpperCase()}</span><span className="font-mono text-[8px] text-slate-500">{task.status.toUpperCase()}</span></div><h3 className="text-[12px] font-semibold text-slate-100">{task.title}</h3><p className="mt-1 text-[10px] leading-5 text-slate-400">{task.description}</p><p className="mt-2 text-[10px] leading-5 text-cyan-100/80"><b>Siguiente paso:</b> {task.recommendation}</p>{task.result&&<p className="mt-1 text-[9px] text-slate-500">Resultado: {task.result}</p>}</div><div className="self-center text-right font-mono text-[8px] text-slate-500">{moneyDate(task.createdAt)}</div></article>)}
    {visible.length===0&&<div className="p-10 text-center text-[11px] text-slate-500">No hay tareas abiertas para esta búsqueda. El análisis y la gestión de reglas siguen disponibles en la aplicación clásica.</div>}</div></section>
    <section className="mt-5 overflow-hidden rounded-xl border border-white/[.08] bg-panel/70 shadow-panel"><div className="border-b border-white/[.06] px-5 py-4"><div className="font-mono text-[9px] tracking-[.16em] text-slate-500">EXECUTION LOG</div><h2 className="mt-1 text-[14px] font-semibold">Historial de análisis</h2></div><div className="divide-y divide-white/[.05]">{runs.slice(0,8).map(run=><div key={run.id} className="flex flex-wrap justify-between gap-2 px-5 py-4"><div><div className="text-[10px] font-semibold text-slate-200">{moneyDate(run.date)} · {run.created} tareas nuevas</div><div className="mt-1 text-[9px] text-slate-500">{run.matched} señales detectadas · {run.scanned} registros revisados · {run.source}</div></div><span className="font-mono text-[8px] text-cyan-100">LOCAL</span></div>)}{runs.length===0&&<div className="p-8 text-center text-[10px] text-slate-500">Todavía no hay ejecuciones registradas.</div>}</div></section>
  </motion.div>;
}

export default function App() {
  const [view, setView] = useState<View>("overview");
  const [signals, setSignals] = useState(initialSignals);
  const [workspaceSource, setWorkspaceSource] = useState<"demo" | "workspace">("demo");
  const [workspaceCounts, setWorkspaceCounts] = useState({ products: 0, suppliers: 0, openOrders: 0 });
  const [inventoryRows, setInventoryRows] = useState<InventoryRow[]>([]);
  const [supplierRows, setSupplierRows] = useState<SupplierRow[]>([]);
  const [purchaseOrderRows, setPurchaseOrderRows] = useState<PurchaseOrderRow[]>([]);\n  const [salesRows, setSalesRows] = useState<SaleRow[]>([]);\n  const [automationTasks, setAutomationTasks] = useState<AutomationTaskRow[]>([]);\n  const [automationRuns, setAutomationRuns] = useState<AutomationRunRow[]>([]);\n  const [stockMovements, setStockMovements] = useState<StockMovementRow[]>([]);
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<"Todas" | "Críticas" | "Atención">("Todas");
  const [selected, setSelected] = useState("SIG-1042");
  const [menuOpen, setMenuOpen] = useState(false);
  const [detailOpen, setDetailOpen] = useState(false);
  const [notice, setNotice] = useState("");
  useEffect(() => {
    const refreshFromClassicWorkspace = () => {
      setInventoryRows(readLegacyInventory());
      setSupplierRows(readLegacySuppliers());
      setPurchaseOrderRows(readLegacyPurchaseOrders());\n      setSalesRows(readLegacySales());\n      setStockMovements(readLegacyStockMovements());\n      const automation = readLegacyAutomation();\n      setAutomationTasks(automation?.tasks ?? []);\n      setAutomationRuns(automation?.runs ?? []);
      const overview = readLegacyOverview();
      if (!overview) {
        setWorkspaceSource("demo");
        setWorkspaceCounts({ products: 0, suppliers: 0, openOrders: 0 });
        setSignals(initialSignals);
        return;
      }
      setWorkspaceSource("workspace");
      setWorkspaceCounts({ products: overview.productCount, suppliers: overview.supplierCount, openOrders: overview.openOrders });
      setSignals(overview.signals.length ? overview.signals : [{
        id: "WORKSPACE-OK", title: "Sin incidencias según las reglas actuales",
        detail: "El espacio de trabajo no presenta señales críticas o de atención con los criterios básicos de cobertura y retrasos.",
        level: "Estable", sku: "WORKSPACE", metric: "En observación",
        note: "Resultado calculado localmente a partir de los datos guardados",
      }]);
    };
    refreshFromClassicWorkspace();
    window.addEventListener("storage", refreshFromClassicWorkspace);
    window.addEventListener("stockpulse:refresh", refreshFromClassicWorkspace);
    const sync = window.setInterval(refreshFromClassicWorkspace, 3000);
    return () => {
      window.removeEventListener("storage", refreshFromClassicWorkspace);
      window.removeEventListener("stockpulse:refresh", refreshFromClassicWorkspace);
      window.clearInterval(sync);
    };
  }, []);

  const current = signals.find((s) => s.id === selected) ?? signals[0];
  const filtered = useMemo(() => signals.filter((s) => {
    const matches = (s.title + s.detail + s.sku).toLocaleLowerCase().includes(query.toLocaleLowerCase());
    return matches && (filter === "Todas" || s.level === (filter === "Críticas" ? "Crítico" : "Atención"));
  }), [signals, query, filter]);
  const critical = signals.filter((s) => s.level === "Crítico").length;
  const attention = signals.filter((s) => s.level === "Atención").length;

  const selectView = (id: View) => { setView(id); setMenuOpen(false); setNotice(""); };
  const runAnalysis = () => {
    setNotice("Análisis local completado · se han actualizado las señales de demostración.");
    window.setTimeout(() => setNotice(""), 4200);
  };
  const resolveSignal = () => {
    setSignals((old) => old.map((s) => s.id === selected ? { ...s, level: "Estable", note: "Revisado en esta sesión de demostración" } : s));
    setNotice("Señal marcada como revisada en esta sesión local.");
    setDetailOpen(false);
  };

  return <div className="min-h-screen bg-obsidian text-slate-100">
    <div className="flex min-h-screen">
      <aside className={`fixed inset-y-0 left-0 z-40 flex w-[248px] flex-col border-r border-white/[.07] bg-[#090f1a] px-4 py-5 transition-transform lg:static lg:translate-x-0 ${menuOpen ? "translate-x-0" : "-translate-x-full"}`}>
        <div className="mb-9 flex items-center gap-3 px-2">
          <div className="grid h-10 w-10 place-items-center rounded-xl border border-cyanpulse/25 bg-cyanpulse/[.08] text-cyanpulse shadow-glow"><Activity size={21}/></div>
          <div><div className="text-[13px] font-extrabold tracking-[.2em]">STOCKPULSE</div><div className="mt-1 text-[9px] tracking-[.16em] text-slate-500">OPERATIONS INTELLIGENCE</div></div>
        </div>
        <div className="mb-3 px-3 font-mono text-[9px] tracking-[.18em] text-slate-600">WORKSPACE</div>
        <nav className="flex-1 space-y-1 overflow-y-auto">
          {nav.map((item) => <div key={item.id}>
            {item.group && <div className="mb-2 mt-6 border-t border-white/[.07] px-3 pt-5 font-mono text-[9px] tracking-[.16em] text-slate-600">{item.group}</div>}
            <button onClick={() => selectView(item.id)} className={`group flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left text-[12px] transition-all ${view === item.id ? "border border-cyanpulse/15 bg-cyanpulse/[.09] text-cyan-100 shadow-[inset_2px_0_0_#54e2df]" : "text-slate-400 hover:bg-white/[.04] hover:text-slate-100"}`}>
              <item.icon size={16} strokeWidth={1.7} className={view === item.id ? "text-cyanpulse" : "text-slate-500 group-hover:text-slate-300"}/>{item.label}
            </button>
          </div>)}
        </nav>
        <div className="mt-4 rounded-xl border border-white/[.07] bg-white/[.025] p-3"><div className="flex items-center gap-2 text-[10px] text-slate-300"><span className="h-1.5 w-1.5 rounded-full bg-cyanpulse shadow-[0_0_10px_#54e2df]"/> Entorno de demostración</div><div className="mt-1.5 text-[9px] text-slate-600">Datos locales · sin conexión ERP</div></div>
      </aside>

      <main className="min-w-0 flex-1">
        <header className="sticky top-0 z-30 flex h-[68px] items-center justify-between border-b border-white/[.06] bg-obsidian/85 px-5 backdrop-blur-xl md:px-8">
          <div className="flex items-center gap-3"><button onClick={() => setMenuOpen(!menuOpen)} className="rounded-lg border border-white/10 p-2 text-slate-400 lg:hidden"><Menu size={17}/></button><div className="text-[11px] text-slate-500">Workspace <span className="mx-2 text-slate-700">/</span><b className="font-semibold text-slate-200">{viewTitles[view]}</b></div></div>
          <div className="flex items-center gap-2">
            <label className="hidden h-9 w-[270px] items-center gap-2 rounded-lg border border-white/[.08] bg-white/[.025] px-3 md:flex"><Search size={14} className="text-slate-500"/><input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Buscar referencia o proveedor..." className="w-full bg-transparent text-[10px] outline-none placeholder:text-slate-600"/><kbd className="rounded border border-white/10 px-1.5 py-0.5 font-mono text-[9px] text-slate-600">⌘ K</kbd></label>
            <span className={`hidden rounded-md border px-2.5 py-1.5 font-mono text-[8px] tracking-wider sm:inline-flex ${workspaceSource === "workspace" ? "border-cyanpulse/20 bg-cyanpulse/[.05] text-cyan-100/80" : "border-amber-400/15 bg-amber-400/[.05] text-amber-200/80"}`}>{workspaceSource === "workspace" ? "DATOS LOCALES · SIN VERIFICAR" : "DATOS DE DEMOSTRACIÓN"}</span>
            <button onClick={runAnalysis} className="rounded-lg border border-cyanpulse/20 bg-cyanpulse/[.08] px-3 py-2 text-[10px] font-semibold text-cyan-100 transition hover:bg-cyanpulse/[.14]"><span className="flex items-center gap-2"><Sparkles size={13}/> Analizar</span></button>
          </div>
        </header>

        <div className="mx-auto max-w-[1680px] px-5 py-7 md:px-8 md:py-9">
          {view === "overview" ? <motion.div key="overview" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: .35 }}>
            <div className="mb-7 flex flex-wrap items-end justify-between gap-5">
              <div><div className="mb-3 flex items-center gap-2 font-mono text-[9px] tracking-[.2em] text-cyanpulse/80"><span className="h-1.5 w-1.5 rounded-full bg-cyanpulse"/> OPERATIONS INTELLIGENCE / 01</div><h1 className="max-w-3xl text-3xl font-semibold tracking-[-.055em] text-white md:text-[42px]">Tu operación. Un paso por delante.</h1><p className="mt-3 max-w-2xl text-[12px] leading-6 text-slate-400">Detecta incidencias antes de que cuesten dinero. Prioriza compras, anticipa retrasos y convierte cada señal operativa en una acción controlada.</p></div>
              <div className="flex gap-2"><button onClick={() => setNotice("Exportación disponible cuando conectemos el modelo de datos de producción.")} className="rounded-lg border border-white/10 px-3 py-2.5 text-[10px] text-slate-300 hover:bg-white/[.04]"><Download size={13}/></button><button onClick={runAnalysis} className="rounded-lg bg-cyanpulse px-4 py-2.5 text-[10px] font-bold text-[#07131a] shadow-glow transition hover:brightness-110">Analizar operaciones <ArrowUpRight size={13} className="ml-1 inline"/></button></div>
            </div>

            <section className="mb-5 overflow-hidden rounded-xl border border-cyanpulse/20 bg-gradient-to-r from-[#10313a]/70 via-[#0d1b2b] to-[#0d1421] p-5 shadow-panel">
              <div className="flex flex-wrap items-center justify-between gap-4"><div className="flex items-center gap-3"><div className="grid h-10 w-10 place-items-center rounded-lg border border-cyanpulse/20 bg-cyanpulse/[.08] text-cyanpulse"><Zap size={18}/></div><div><div className="font-mono text-[9px] tracking-[.17em] text-cyanpulse/75">CONTROL OPERATIVO</div><h2 className="mt-1 text-[14px] font-semibold">Automatización operativa</h2><p className="mt-1 text-[10px] text-slate-400">Reglas transparentes para reposiciones, entregas atrasadas y riesgos de proveedor.</p></div></div><div className="flex items-center gap-3"><span className="rounded-full border border-white/10 px-3 py-1.5 font-mono text-[9px] text-slate-400">{signals.length} señales {workspaceSource === "workspace" ? "del espacio local" : "ilustrativas"}</span><button onClick={() => selectView("automations")} className="rounded-lg border border-cyanpulse/20 px-3 py-2 text-[10px] text-cyan-100 hover:bg-cyanpulse/[.08]">Abrir automatizaciones <ArrowUpRight size={12} className="ml-1 inline"/></button></div></div>
            </section>

            <div className="mb-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
              {[
                { label: "SEÑALES OPERATIVAS", value: String(signals.length).padStart(2,"0"), sub: "Casos ilustrativos", icon: Activity, color: "text-cyanpulse" },
                { label: "RIESGO CRÍTICO", value: String(critical).padStart(2,"0"), sub: "Requieren atención prioritaria", icon: AlertTriangle, color: "text-rose-300" },
                { label: "EN OBSERVACIÓN", value: String(attention).padStart(2,"0"), sub: "Desviaciones detectadas", icon: Gauge, color: "text-amber-300" },
                { label: "REFERENCIAS", value: workspaceSource === "workspace" ? workspaceCounts.products.toLocaleString("es-ES") : "2.000", sub: workspaceSource === "workspace" ? "Productos del espacio local" : "Volumen ilustrativo de demo", icon: Boxes, color: "text-blue-300" },
              ].map((k) => <div key={k.label} className="rounded-xl border border-white/[.07] bg-panel/80 p-4 shadow-panel"><div className="flex items-center justify-between"><span className="font-mono text-[8px] tracking-[.16em] text-slate-500">{k.label}</span><k.icon size={15} className={k.color}/></div><div className="mt-4 font-mono text-[28px] tracking-tight text-slate-100">{k.value}</div><div className="mt-1 text-[9px] text-slate-500">{k.sub}</div></div>)}
            </div>

            <div className="grid gap-4 2xl:grid-cols-[minmax(0,1.08fr)_minmax(380px,.92fr)]">
              <section className="overflow-hidden rounded-xl border border-white/[.08] bg-panel/70 shadow-panel">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/[.06] px-5 py-4"><div><div className="font-mono text-[9px] tracking-[.16em] text-slate-500">01 / OPERATIONS SIGNALS</div><h2 className="mt-1 text-[14px] font-semibold">Decisiones prioritarias</h2></div><div className="flex gap-1 rounded-lg border border-white/[.07] bg-black/20 p-1">{(["Todas","Críticas","Atención"] as const).map(f=><button key={f} onClick={()=>setFilter(f)} className={`rounded-md px-2.5 py-1.5 text-[9px] ${filter===f?"bg-white/[.09] text-white":"text-slate-500 hover:text-slate-200"}`}>{f}</button>)}</div></div>
                <div className="divide-y divide-white/[.05]">{filtered.map((s)=><button key={s.id} onClick={()=>{setSelected(s.id);setDetailOpen(true)}} className="group flex w-full items-center gap-4 px-5 py-4 text-left transition hover:bg-white/[.025]"><span className={`h-9 w-[3px] rounded-full ${s.level==="Crítico"?"bg-rose-400":s.level==="Atención"?"bg-amber-300":"bg-cyanpulse"}`}/><div className="min-w-0 flex-1"><div className="flex flex-wrap items-center gap-2"><span className="font-mono text-[9px] text-slate-500">{s.id}</span><span className={`rounded px-1.5 py-0.5 text-[8px] ${s.level==="Crítico"?"bg-rose-400/10 text-rose-200":s.level==="Atención"?"bg-amber-300/10 text-amber-200":"bg-cyanpulse/10 text-cyan-100"}`}>{s.level}</span></div><div className="mt-1 truncate text-[11px] font-semibold text-slate-200">{s.title}</div><div className="mt-1 truncate text-[9px] text-slate-500">{s.detail}</div></div><div className="hidden text-right sm:block"><div className="font-mono text-[13px] text-slate-200">{s.metric}</div><div className="mt-1 text-[8px] text-slate-600">{s.sku}</div></div><div className="hidden xl:block"><Sparkline color={s.level==="Crítico"?"#fb7185":s.level==="Atención"?"#fbbf24":"#54e2df"}/></div><ChevronDown size={14} className="-rotate-90 text-slate-600 transition group-hover:translate-x-0.5 group-hover:text-cyanpulse"/></button>)}</div>
                {filtered.length===0&&<div className="p-8 text-center text-[11px] text-slate-500">No hay señales que coincidan con la búsqueda.</div>}
              </section>

              <div className="space-y-4">
                <section className="rounded-xl border border-white/[.08] bg-panel/70 p-5 shadow-panel"><div className="flex items-start justify-between"><div><div className="font-mono text-[9px] tracking-[.16em] text-slate-500">02 / INVENTORY RADAR</div><h2 className="mt-1 text-[14px] font-semibold">Radar de exposición</h2><p className="mt-1 text-[9px] text-slate-500">Cobertura estimada · escenario ilustrativo</p></div><span className="rounded-md border border-cyanpulse/15 bg-cyanpulse/[.06] px-2 py-1 font-mono text-[8px] text-cyanpulse">SEÑAL LOCAL</span></div><div className="mt-5 h-[185px]"><StockChart/></div><div className="mt-2 flex justify-between text-[8px] text-slate-600"><span>Existencias proyectadas</span><span>Horizonte 14 días</span></div></section>
                <section className="rounded-xl border border-white/[.08] bg-panel/70 p-5 shadow-panel"><div className="flex items-center justify-between"><div><div className="font-mono text-[9px] tracking-[.16em] text-slate-500">03 / SUPPLIER NETWORK</div><h2 className="mt-1 text-[14px] font-semibold">Estado de suministro</h2></div><Building2 size={16} className="text-cyanpulse"/></div><div className="mt-4 grid grid-cols-3 gap-2">{[{v:workspaceSource === "workspace" ? String(workspaceCounts.suppliers) : "30",l:"Proveedores"},{v:workspaceSource === "workspace" ? String(workspaceCounts.openOrders) : "12",l:"Pedidos abiertos"},{v:workspaceSource === "workspace" ? String(workspaceCounts.openOrders) : "04",l:"Líneas pendientes"}].map(x=><div key={x.l} className="rounded-lg border border-white/[.05] bg-black/20 p-3"><div className="font-mono text-[19px] text-slate-100">{x.v}</div><div className="mt-1 text-[8px] text-slate-500">{x.l}</div></div>)}</div><div className="mt-4 flex items-center justify-between text-[9px] text-slate-500"><span>{workspaceSource === "workspace" ? "Lectura local de stockpulse_demo_v1 · sin sincronización cloud" : "Resumen ilustrativo de red"}</span><button onClick={()=>selectView("suppliers")} className="text-cyanpulse hover:text-white">Ver proveedores <ArrowUpRight size={11} className="inline"/></button></div></section>
              </div>
            </div>
            <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-white/[.06] bg-white/[.02] px-4 py-3 text-[9px] text-slate-500"><span className="flex items-center gap-2"><span className="h-1.5 w-1.5 rounded-full bg-cyanpulse"/> Motor de reglas transparente · decisiones bajo control humano</span><span className="font-mono">ÚLTIMA ACTUALIZACIÓN · SESIÓN LOCAL</span></div>
          </motion.div> : view === "inventory" ? <InventoryView rows={inventoryRows} query={query}/> : view === "suppliers" ? <SuppliersView rows={supplierRows} query={query}/> : view === "orders" ? <PurchaseOrdersView rows={purchaseOrderRows} query={query}/> : view === "buy" ? <BuyPlanView rows={inventoryRows} query={query}/> : view === "sales" ? <SalesView rows={salesRows} query={query}/> : view === "automations" ? <AutomationsView tasks={automationTasks} runs={automationRuns} query={query}/> : view === "insights" ? <InsightsView inventory={inventoryRows} sales={salesRows} suppliers={supplierRows} orders={purchaseOrderRows}/> : view === "data" ? <DataDeskView inventory={inventoryRows} movements={stockMovements}/> : <motion.section key={view} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="rounded-xl border border-white/[.08] bg-panel/70 p-8 shadow-panel"><div className="mb-3 font-mono text-[9px] tracking-[.18em] text-cyanpulse/80">STOCKPULSE / MÓDULO</div><h1 className="text-3xl font-semibold tracking-tight">{viewTitles[view]}</h1><p className="mt-3 max-w-xl text-[12px] leading-6 text-slate-400">Este módulo se migrará a React conservando los flujos y datos de la versión operativa actual. La pantalla de Centro de mando ya está construida en React; el resto de módulos se incorporará por etapas.</p><div className="mt-7 flex items-center gap-2 rounded-lg border border-amber-300/15 bg-amber-300/[.05] p-4 text-[10px] text-amber-100/80"><CircleHelp size={15}/> Migración en curso · el módulo antiguo sigue disponible en la versión clásica.</div></motion.section>}
        </div>
      </main>
    </div>

    <AnimatePresence>{detailOpen&&<motion.div className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4 backdrop-blur-sm" initial={{opacity:0}} animate={{opacity:1}} exit={{opacity:0}} onClick={()=>setDetailOpen(false)}><motion.div initial={{opacity:0,y:14,scale:.98}} animate={{opacity:1,y:0,scale:1}} exit={{opacity:0,y:10}} onClick={(e)=>e.stopPropagation()} className="w-full max-w-lg rounded-2xl border border-cyanpulse/20 bg-[#101a29] p-6 shadow-2xl"><div className="flex items-start justify-between"><div><div className="font-mono text-[9px] tracking-[.18em] text-cyanpulse">SEÑAL OPERATIVA · {current.id}</div><h2 className="mt-3 text-xl font-semibold">{current.title}</h2></div><button onClick={()=>setDetailOpen(false)} className="rounded-lg p-2 text-slate-500 hover:bg-white/5 hover:text-white"><X size={17}/></button></div><p className="mt-3 text-[11px] leading-6 text-slate-400">{current.detail}. {current.note}.</p><div className="mt-5 grid grid-cols-2 gap-3"><div className="rounded-lg border border-white/[.07] bg-black/20 p-3"><div className="text-[8px] text-slate-500">REFERENCIA</div><div className="mt-2 font-mono text-sm">{current.sku}</div></div><div className="rounded-lg border border-white/[.07] bg-black/20 p-3"><div className="text-[8px] text-slate-500">INDICADOR</div><div className="mt-2 font-mono text-sm">{current.metric}</div></div></div><div className="mt-6 flex justify-end gap-2"><button onClick={()=>setDetailOpen(false)} className="rounded-lg border border-white/10 px-4 py-2 text-[10px] text-slate-300">Cerrar</button><button onClick={resolveSignal} className="rounded-lg bg-cyanpulse px-4 py-2 text-[10px] font-bold text-[#07131a]"><Check size={13} className="mr-1 inline"/> Marcar revisada</button></div></motion.div></motion.div>}</AnimatePresence>
    <AnimatePresence>{notice&&<motion.div initial={{opacity:0,y:10}} animate={{opacity:1,y:0}} exit={{opacity:0,y:8}} className="fixed bottom-5 right-5 z-[60] flex max-w-sm items-center gap-3 rounded-xl border border-cyanpulse/20 bg-[#101c2b] px-4 py-3 text-[10px] text-cyan-50 shadow-2xl"><Check size={15} className="text-cyanpulse"/>{notice}<button onClick={()=>setNotice("")} className="ml-2 text-slate-500"><X size={13}/></button></motion.div>}</AnimatePresence>
  </div>;
}