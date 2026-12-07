(()=>{
"use strict";
const app=window.STOCKPULSE_APP;if(!app)return;
let state=app.getState();state.customers=Array.isArray(state.customers)?state.customers:[];state.serviceEngagements=Array.isArray(state.serviceEngagements)?state.serviceEngagements:[];state.serviceInvoices=Array.isArray(state.serviceInvoices)?state.serviceInvoices:[];
const statuses=["Propuesta","Planificado","En curso","En revisión","Completado","Cancelado"];
const esc=v=>app.escapeHTML(v==null?"":v);
const money=v=>new Intl.NumberFormat("es-ES",{style:"currency",currency:"EUR",maximumFractionDigits:0}).format(Number(v)||0);
const today=()=>{const d=new Date();return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0")};
const nav=document.getElementById("nav"),commercial=Array.from(nav.querySelectorAll(".nav-section-label")).find(x=>x.textContent.trim()==="COMERCIAL");
const navButton=document.createElement("button");navButton.type="button";navButton.dataset.view="serviceops";navButton.setAttribute("aria-controls","view-serviceops");navButton.innerHTML='<span class="ico" aria-hidden="true">◇</span>Clientes y proyectos';commercial.after(navButton);
const view=document.createElement("section");view.className="view";view.id="view-serviceops";
view.innerHTML='<div class="hero"><div><div class="eyebrow">CUSTOMER & SERVICE OPERATIONS</div><h1>Clientes y proyectos</h1><p>Cartera comercial independiente de las ventas de producto y seguimiento de proyectos para servicios, consultoría, tecnología y equipos que trabajan por encargo.</p></div><div class="actions"><button class="btn" id="svcExport">↓ Exportar datos</button><button class="btn" id="svcAddCustomer">＋ Nuevo cliente</button><button class="btn primary" id="svcAddProject">＋ Nuevo proyecto</button></div></div><div class="grid4" id="svcKpis"></div><div class="panel"><div class="panelhead"><div><h2>Cartera de clientes</h2><div class="sub">Fichas maestras que puedes crear antes de registrar ventas o proyectos.</div></div><span class="pill neutral" id="svcCustomerCount">0 CLIENTES</span></div><div class="toolbar"><input class="field search" id="svcCustomerSearch" placeholder="Buscar nombre, correo, teléfono o segmento"><button class="btn small" id="svcAddCustomer2">＋ Añadir</button></div><div class="tablewrap"><table><thead><tr><th>Cliente / empresa</th><th>Segmento</th><th>Contacto</th><th>Proyectos activos</th><th>Acciones</th></tr></thead><tbody id="svcCustomerRows"></tbody></table></div></div><div class="panel"><div class="panelhead"><div><h2>Proyectos y encargos</h2><div class="sub">Estado, responsable, plazo y valor previsto sin utilizar inventario.</div></div><span class="pill neutral" id="svcProjectCount">0 PROYECTOS</span></div><div class="toolbar"><input class="field search" id="svcProjectSearch" placeholder="Buscar proyecto, cliente o responsable"><select class="field select" id="svcProjectFilter"><option value="all">Todos los estados</option>'+statuses.map(x=>'<option>'+x+'</option>').join("")+'</select></div><div class="tablewrap"><table><thead><tr><th>Proyecto</th><th>Cliente</th><th>Responsable</th><th>Entrega prevista</th><th>Valor previsto</th><th>Estado</th><th>Acciones</th></tr></thead><tbody id="svcProjectRows"></tbody></table></div><div class="sales-note">El valor previsto no equivale a facturación ni crea facturas o cobros. Este módulo gestiona relaciones y entrega operativa.</div></div><div class="panel"><div class="panelhead"><div><h2>Facturación de servicios</h2><div class="sub">Facturas emitidas desde proyectos, vencimientos y cobros parciales conectados con tesorería.</div></div><span class="pill neutral" id="svcInvoiceCount">0 FACTURAS</span></div><div class="tablewrap"><table><thead><tr><th>Factura</th><th>Proyecto / cliente</th><th>Emisión</th><th>Vencimiento</th><th>Importe</th><th>Cobrado</th><th>Pendiente</th><th>Estado</th><th>Acciones</th></tr></thead><tbody id="svcInvoiceRows"></tbody></table></div><div class="sales-note">Registrar una factura crea una cuenta por cobrar, no un cobro. Los cobros confirmados se registran en tesorería y los pendientes quedan reservados hasta su confirmación. Este registro no sustituye un programa de facturación fiscal ni presenta declaraciones de IVA.</div></div>';
document.querySelector("main").insertBefore(view,document.querySelector("main .footer"));
const salesCustomers=()=>{const m=new Map();(state.salesOrders||[]).filter(x=>x.status==="completed").forEach(x=>{const n=String(x.customer||"").trim();if(n&&n.toLowerCase()!=="venta directa"&&!m.has(n.toLowerCase()))m.set(n.toLowerCase(),{name:n,source:"sales"})});return Array.from(m.values())};
const allCustomers=()=>{const m=new Map();salesCustomers().concat(state.customers).forEach(c=>{const n=String(c.name||"").trim();if(n)m.set(n.toLowerCase(),Object.assign({},m.get(n.toLowerCase())||{},c,{name:n}))});return Array.from(m.values()).sort((a,b)=>a.name.localeCompare(b.name,"es"))};
function render(){
 state=app.getState();state.customers=Array.isArray(state.customers)?state.customers:[];state.serviceEngagements=Array.isArray(state.serviceEngagements)?state.serviceEngagements:[];
 const customers=allCustomers(),projects=state.serviceEngagements,active=projects.filter(p=>!["Completado","Cancelado"].includes(p.status)),late=active.filter(p=>p.dueDate&&p.dueDate<today());
 const k=[["CLIENTES",customers.length,"Fichas y clientes históricos"],["PROYECTOS ACTIVOS",active.length,"Propuestas y trabajos abiertos"],["ENTREGAS ATRASADAS",late.length,"Plazo previsto superado"],["VALOR ACTIVO PREVISTO",money(active.reduce((n,p)=>n+Number(p.value||0),0)),"No equivale a facturación"]];
 document.getElementById("svcKpis").innerHTML=k.map(x=>'<div class="metric"><div class="label">'+x[0]+'</div><div class="value">'+x[1]+'</div><div class="foot">'+x[2]+'</div></div>').join("");
 document.getElementById("svcCustomerCount").textContent=customers.length+" CLIENTES";
 const cq=document.getElementById("svcCustomerSearch").value.toLowerCase(),cr=customers.filter(c=>(c.name+" "+(c.email||"")+" "+(c.phone||"")+" "+(c.segment||"")).toLowerCase().includes(cq));
 document.getElementById("svcCustomerRows").innerHTML=cr.length?cr.map(c=>{const count=projects.filter(p=>p.customerId===c.id&&!["Completado","Cancelado"].includes(p.status)).length;return '<tr><td><b>'+esc(c.name)+'</b></td><td>'+esc(c.segment||"—")+'</td><td>'+esc(c.email||"—")+'<br><small>'+esc(c.phone||"")+'</small></td><td>'+(c.id?count:"—")+'</td><td>'+(c.id?'<button class="btn small ghost" data-edit-customer="'+esc(c.id)+'">Editar</button> <button class="btn small warn" data-delete-customer="'+esc(c.id)+'">Eliminar</button>':'<span class="pill neutral">Venta histórica</span>')+'</td></tr>'}).join(""):'<tr><td colspan="5"><div class="empty">Todavía no hay clientes. Crea una ficha para empezar.</div></td></tr>';
 document.getElementById("svcProjectCount").textContent=projects.length+" PROYECTOS";
 const pq=document.getElementById("svcProjectSearch").value.toLowerCase(),filter=document.getElementById("svcProjectFilter").value,shown=projects.filter(p=>(filter==="all"||p.status===filter)&&(p.title+" "+p.customerName+" "+p.owner).toLowerCase().includes(pq)).sort((a,b)=>String(a.dueDate||"9999").localeCompare(String(b.dueDate||"9999")));
 document.getElementById("svcProjectRows").innerHTML=shown.length?shown.map(p=>'<tr><td><b>'+esc(p.title)+'</b><br><small>'+esc(p.notes||"")+'</small></td><td>'+esc(p.customerName)+'</td><td>'+esc(p.owner||"—")+'</td><td><span class="pill '+(p.dueDate&&p.dueDate<today()&&!["Completado","Cancelado"].includes(p.status)?"bad":"neutral")+'">'+esc(p.dueDate||"—")+'</span></td><td>'+money(p.value)+'</td><td><span class="pill '+(p.status==="Completado"?"good":p.status==="Cancelado"?"neutral":p.dueDate&&p.dueDate<today()?"bad":"warn")+'">'+esc(p.status)+'</span></td><td><button class="btn small" data-create-invoice="'+esc(p.id)+'">Facturar</button> <button class="btn small ghost" data-edit-project="'+esc(p.id)+'">Editar</button> <button class="btn small warn" data-delete-project="'+esc(p.id)+'">Eliminar</button></td></tr>').join(""):'<tr><td colspan="7"><div class="empty">No hay proyectos en este filtro. Crea el primer encargo.</div></td></tr>';
 const invoices=state.serviceInvoices.slice().sort((a,b)=>String(b.issueDate||"").localeCompare(String(a.issueDate||"")));
 document.getElementById("svcInvoiceCount").textContent=invoices.length+" FACTURAS";
 document.getElementById("svcInvoiceRows").innerHTML=invoices.length?invoices.map(inv=>{
  const movements=(state.cashMovements||[]).filter(x=>x.linkedType==="service_invoice"&&String(x.linkedId)===String(inv.id)),paid=movements.filter(x=>x.status==="Confirmado").reduce((n,x)=>n+Number(x.amount||0),0),pending=movements.filter(x=>x.status==="Pendiente").reduce((n,x)=>n+Number(x.amount||0),0),remaining=Math.max(0,Number(inv.amount||0)-paid-pending),overdue=inv.status!=="Anulada"&&remaining>0.005&&inv.dueDate&&inv.dueDate<today(),status=inv.status==="Anulada"?"Anulada":remaining<=0.005?"Cobro completo":overdue?"Vencida":pending>0?"Cobro pendiente":"Pendiente de cobro";
  return '<tr><td><b>'+esc(inv.invoiceNumber)+'</b></td><td>'+esc(inv.projectTitle)+'<br><small>'+esc(inv.customerName)+'</small></td><td>'+esc(inv.issueDate)+'</td><td><span class="pill '+(overdue?"bad":"neutral")+'">'+esc(inv.dueDate||"—")+'</span></td><td>'+money(inv.amount)+'</td><td>'+money(paid)+'</td><td><b>'+money(remaining)+'</b></td><td><span class="pill '+(inv.status==="Anulada"?"neutral":remaining<=0.005?"good":overdue?"bad":"warn")+'">'+status+'</span></td><td>'+(inv.status==="Anulada"?"—":'<button class="btn small" data-invoice-collect="'+esc(inv.id)+'" '+(remaining<=0.005?"disabled":"")+'>Registrar cobro</button> '+(movements.length?'':'<button class="btn small warn" data-invoice-void="'+esc(inv.id)+'">Anular</button>'))+'</td></tr>'
 }).join(""):'<tr><td colspan="9"><div class="empty">Todavía no hay facturas de servicios. Emite la primera desde un proyecto.</div></td></tr>';
}
function customerForm(id){
 const c=state.customers.find(x=>x.id===id)||{},editing=!!id;
 app.openModal(editing?"Editar cliente":"Nuevo cliente",[
  {name:"name",label:"Nombre / empresa",value:c.name||""},
  {name:"email",label:"Correo electrónico",type:"email",required:false,value:c.email||""},
  {name:"phone",label:"Teléfono",required:false,value:c.phone||""},
  {name:"segment",label:"Segmento / sector",required:false,value:c.segment||""},
  {name:"notes",label:"Notas internas",required:false,value:c.notes||""}
 ],d=>{
  const name=String(d.name||"").trim(),email=String(d.email||"").trim(),phone=String(d.phone||"").trim();
  if(name.length<2||name.length>120||email.length>180||phone.length>60){app.toast("Revisa el nombre y los datos de contacto.");return false}
  if(state.customers.some(x=>x.id!==id&&x.name.toLowerCase()===name.toLowerCase())){app.toast("Ya existe una ficha con ese nombre.");return false}
  const row={id:c.id||"cus_"+Date.now()+"_"+Math.random().toString(36).slice(2,7),name,email,phone,segment:String(d.segment||"").trim(),notes:String(d.notes||"").trim(),createdAt:c.createdAt||new Date().toISOString(),updatedAt:new Date().toISOString()};
  if(editing){const previousName=c.name;Object.assign(c,row);if(previousName!==name)state.serviceEngagements.forEach(project=>{if(project.customerId===row.id)project.customerName=name})}else state.customers.push(row);
  state.history=Array.isArray(state.history)?state.history:[];state.history.push({type:editing?"customer_updated":"customer_added",name,detail:email||phone||"Ficha comercial",date:new Date().toISOString()});
  app.toast(editing?"Cliente actualizado":"Cliente añadido");
 });
}
function projectForm(id){
 const p=state.serviceEngagements.find(x=>x.id===id)||{},editing=!!id,customers=allCustomers().map(c=>c.name);
 if(!customers.length){app.toast("Añade primero un cliente a la cartera.");return}
 app.openModal(editing?"Editar proyecto":"Nuevo proyecto / servicio",[
  {name:"title",label:"Nombre del proyecto o servicio",value:p.title||""},
  {name:"customerName",label:"Cliente",options:customers,value:p.customerName||customers[0]},
  {name:"owner",label:"Responsable",required:false,value:p.owner||""},
  {name:"status",label:"Estado",options:statuses,value:p.status||"Propuesta"},
  {name:"startDate",label:"Fecha de inicio",type:"date",value:p.startDate||today()},
  {name:"dueDate",label:"Entrega prevista",type:"date",required:false,value:p.dueDate||""},
  {name:"value",label:"Valor previsto (€)",type:"number",value:p.value??0},
  {name:"notes",label:"Alcance / notas",required:false,value:p.notes||""}
 ],d=>{
  const title=String(d.title||"").trim(),customerName=String(d.customerName||"").trim(),startDate=String(d.startDate||""),dueDate=String(d.dueDate||""),value=Number(d.value);
  const validDate=v=>!v||(/^\d{4}-\d{2}-\d{2}$/.test(v)&&Number.isFinite(Date.parse(v+"T00:00:00")));
  if(title.length<2||title.length>140||!customers.includes(customerName)||!statuses.includes(d.status)||!validDate(startDate)||!startDate||!validDate(dueDate)||(dueDate&&dueDate<startDate)||!Number.isFinite(value)||value<0||value>100000000){app.toast("Revisa nombre, cliente, fechas, estado e importe.");return false}
  const customer=allCustomers().find(c=>c.name===customerName),row={id:p.id||"srv_"+Date.now()+"_"+Math.random().toString(36).slice(2,7),title,customerName:customer.name,customerId:customer.id||"",owner:String(d.owner||"").trim(),status:d.status,startDate,dueDate,value,notes:String(d.notes||"").trim(),createdAt:p.createdAt||new Date().toISOString(),updatedAt:new Date().toISOString()};
  state.serviceEngagements=Array.isArray(state.serviceEngagements)?state.serviceEngagements:[];
  if(editing)Object.assign(p,row);else state.serviceEngagements.push(row);
  state.history=Array.isArray(state.history)?state.history:[];state.history.push({type:editing?"service_project_updated":"service_project_added",name:title,detail:customerName+" · "+d.status,date:new Date().toISOString()});
  app.toast(editing?"Proyecto actualizado":"Proyecto registrado");
 });
}
function createServiceInvoice(projectId){
 const project=state.serviceEngagements.find(x=>String(x.id)===String(projectId));if(!project)return;if(project.status==="Cancelado"){app.toast("No se pueden emitir facturas desde un proyecto cancelado.");return}
 state.serviceInvoices=Array.isArray(state.serviceInvoices)?state.serviceInvoices:[];
 const date=today(),due=new Date(date+"T12:00:00");due.setDate(due.getDate()+30);
 const dueDefault=due.getFullYear()+"-"+String(due.getMonth()+1).padStart(2,"0")+"-"+String(due.getDate()).padStart(2,"0");
 const suggested="FS-"+date.replace(/-/g,"")+"-"+String(state.serviceInvoices.length+1).padStart(3,"0");
 app.openModal("Emitir factura de servicio · "+project.title,[
  {name:"invoiceNumber",label:"Número de factura",value:suggested},
  {name:"issueDate",label:"Fecha de emisión",type:"date",value:date},
  {name:"dueDate",label:"Fecha de vencimiento",type:"date",value:dueDefault},
  {name:"amount",label:"Importe total (€)",type:"number",value:project.value||"",placeholder:"0,00"},
  {name:"description",label:"Concepto / descripción",value:project.title,required:false}
 ],d=>{
  const invoiceNumber=String(d.invoiceNumber||"").trim(),issueDate=String(d.issueDate||""),dueDate=String(d.dueDate||""),amount=Number(d.amount),description=String(d.description||"").trim(),validDate=v=>/^\d{4}-\d{2}-\d{2}$/.test(v)&&Number.isFinite(Date.parse(v+"T00:00:00"));
  if(invoiceNumber.length<2||invoiceNumber.length>60||state.serviceInvoices.some(x=>String(x.invoiceNumber).toLowerCase()===invoiceNumber.toLowerCase())||!validDate(issueDate)||!validDate(dueDate)||dueDate<issueDate||!Number.isFinite(amount)||amount<=0||amount>100000000||description.length>300){app.toast("Revisa número, fechas, concepto e importe. Comprueba que el número no esté duplicado.");return false}
  const invoice={id:"svi_"+Date.now()+"_"+Math.random().toString(36).slice(2,7),invoiceNumber,projectId:project.id,projectTitle:project.title,customerId:project.customerId||"",customerName:project.customerName,issueDate,dueDate,amount,description,status:"Emitida",createdAt:new Date().toISOString(),updatedAt:new Date().toISOString()};
  state.serviceInvoices.push(invoice);state.history=Array.isArray(state.history)?state.history:[];state.history.push({type:"service_invoice_issued",name:invoiceNumber,detail:project.customerName+" · "+money(amount)+" · vence "+dueDate,date:new Date().toISOString()});app.toast("Factura registrada. Ahora puedes registrar sus cobros desde esta tabla.");
 });
}
function voidServiceInvoice(id){
 const invoice=state.serviceInvoices.find(x=>String(x.id)===String(id));if(!invoice||invoice.status==="Anulada")return;
 const linked=(state.cashMovements||[]).filter(x=>x.linkedType==="service_invoice"&&String(x.linkedId)===String(id));
 if(linked.length){app.toast("No puedes anular una factura con cobros registrados. Revisa y regulariza sus movimientos primero.");return}
 if(!confirm("¿Anular la factura "+invoice.invoiceNumber+"? Se conservará en el historial."))return;
 invoice.status="Anulada";invoice.voidedAt=new Date().toISOString();state.history=Array.isArray(state.history)?state.history:[];state.history.push({type:"service_invoice_voided",name:invoice.invoiceNumber,detail:invoice.customerName,date:new Date().toISOString()});app.save();render();
}
function remove(kind,id){if(kind==="customer"){const c=state.customers.find(x=>x.id===id);if(!c)return;if(state.serviceEngagements.some(p=>p.customerId===id&&!["Completado","Cancelado"].includes(p.status))){app.toast("No puedes eliminar un cliente con proyectos activos.");return}if(state.serviceInvoices.some(i=>i.customerId===id&&i.status!=="Anulada")){app.toast("No puedes eliminar un cliente con facturas de servicio vigentes.");return}if(!confirm("¿Eliminar la ficha de "+c.name+"?"))return;state.customers=state.customers.filter(x=>x.id!==id)}else{const p=state.serviceEngagements.find(x=>x.id===id);if(!p)return;if(state.serviceInvoices.some(i=>i.projectId===id&&i.status!=="Anulada")){app.toast("No puedes eliminar un proyecto con facturas vigentes. Anula primero las facturas sin cobros.");return}if(!confirm("¿Eliminar el proyecto "+p.title+"?"))return;state.serviceEngagements=state.serviceEngagements.filter(x=>x.id!==id)}app.save();render()}
view.addEventListener("click",e=>{const inv=e.target.closest("[data-create-invoice]");if(inv)createServiceInvoice(inv.dataset.createInvoice);const collect=e.target.closest("[data-invoice-collect]");if(collect)app.openCashMovement(null,"service_invoice",collect.dataset.invoiceCollect);const voidBtn=e.target.closest("[data-invoice-void]");if(voidBtn)voidServiceInvoice(voidBtn.dataset.invoiceVoid);const x=e.target.closest("[data-edit-customer]");if(x)customerForm(x.dataset.editCustomer);const y=e.target.closest("[data-delete-customer]");if(y)remove("customer",y.dataset.deleteCustomer);const z=e.target.closest("[data-edit-project]");if(z)projectForm(z.dataset.editProject);const w=e.target.closest("[data-delete-project]");if(w)remove("project",w.dataset.deleteProject)});
document.getElementById("svcAddCustomer").onclick=()=>customerForm();document.getElementById("svcAddCustomer2").onclick=()=>customerForm();document.getElementById("svcAddProject").onclick=()=>projectForm();
["svcCustomerSearch","svcProjectSearch"].forEach(id=>document.getElementById(id).addEventListener("input",render));document.getElementById("svcProjectFilter").addEventListener("change",render);
document.getElementById("svcExport").onclick=()=>{const rows=[["Tipo","Nombre","Cliente","Responsable","Estado","Inicio","Entrega","Valor previsto EUR","Email","Teléfono","Segmento","Notas"],...state.customers.map(c=>["Cliente",c.name,"","","","","","",c.email,c.phone,c.segment,c.notes]),...state.serviceEngagements.map(p=>["Proyecto",p.title,p.customerName,p.owner,p.status,p.startDate,p.dueDate,p.value,"","","",p.notes]),...state.serviceInvoices.map(i=>["Factura servicio",i.invoiceNumber,i.customerName,i.projectTitle,i.status,i.issueDate,i.dueDate,i.amount,"","","",i.description])];app.download("stockpulse-clientes-proyectos.csv",app.csv(rows));app.toast("Cartera y proyectos exportados")};
document.getElementById("modalForm").addEventListener("submit",render);
const replace=app.replaceState.bind(app);app.replaceState=next=>{replace(next);state=app.getState();state.customers=Array.isArray(state.customers)?state.customers:[];state.serviceEngagements=Array.isArray(state.serviceEngagements)?state.serviceEngagements:[];render()};
navButton.addEventListener("click",render);render();
})();