import { createClient } from "npm:@supabase/supabase-js@2";
const json=(body:unknown,status=200)=>Response.json(body,{status});
const n=(v:unknown)=>Number.isFinite(Number(v))?Number(v):0;
Deno.serve(async req=>{
 if(req.method!=="POST")return new Response("Method not allowed",{status:405});
 const expected=Deno.env.get("AUTOMATION_CRON_SECRET");if(!expected||req.headers.get("x-cron-secret")!==expected)return json({error:"Unauthorized"},401);
 try{
  const db=createClient(Deno.env.get("SUPABASE_URL")!,Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
  const {data:orgs,error:oe}=await db.from("organizations").select("id");if(oe)throw oe;
  const summary:any[]=[];const now=new Date(),day=now.toISOString().slice(0,10),runKey="scheduled:"+day;
  for(const org of orgs||[]){
   const {data:snapshot,error:snapErr}=await db.from("workspace_snapshots").select("payload").eq("organization_id",org.id).maybeSingle();if(snapErr)throw snapErr;
   if(!snapshot?.payload){summary.push({organization_id:org.id,skipped:"no cloud workspace snapshot"});continue}
   const payload=snapshot.payload,products=Array.isArray(payload.products)?payload.products:[],suppliers=Array.isArray(payload.suppliers)?payload.suppliers:[],orders=Array.isArray(payload.purchaseOrders)?payload.purchaseOrders:[];
   const {data:run,error:re}=await db.from("automation_runs").upsert({organization_id:org.id,status:"running",started_at:now.toISOString(),idempotency_key:runKey},{onConflict:"organization_id,idempotency_key",ignoreDuplicates:true}).select("id").maybeSingle();
   if(re)throw re;if(!run){summary.push({organization_id:org.id,skipped:"already processed today"});continue}
   const supplierByName=new Map(suppliers.map((s:any)=>[String(s.name||"").trim().toLowerCase(),s]));
   const {data:openTasks,error:taskErr}=await db.from("automation_tasks").select("task_type,evidence,status").eq("organization_id",org.id).in("status",["pending","approved","in_progress"]);if(taskErr)throw taskErr;
   const exists=(type:string,key:string)=>!!(openTasks||[]).find((t:any)=>t.task_type===type&&String(t.evidence?.local_key||"")===key);
   const tasks:any[]=[];let scanned=0;
   for(const p of products){
    scanned++;const sku=String(p.sku||"").trim(),localKey=String(p.id??sku);if(!sku)continue;
    const supplier=supplierByName.get(String(p.supplier||"").trim().toLowerCase());
    const stock=n(p.stock),incoming=n(p.incoming),daily=Math.max(0,n(p.daily)),lead=Math.max(0,n(p.lead??supplier?.lead)),buffer=Math.max(0,n(p.buffer)),cover=daily>0?stock/daily:Infinity,point=daily*(lead+buffer),qty=Math.max(0,Math.ceil(daily*(lead+buffer+7)-stock-incoming));
    if((daily>0&&(cover<=lead||stock+incoming<=point))&&qty>0&&!exists("replenishment",localKey)){
     tasks.push({organization_id:org.id,run_id:run.id,task_type:"replenishment",entity_type:"product",entity_id:null,title:"Revisar reposición · "+sku,evidence:{local_key:localKey,sku,product_name:p.name||sku,stock,incoming,daily_demand:daily,lead_time_days:lead,safety_buffer_days:buffer,coverage_days:Number.isFinite(cover)?cover:null,source:"workspace_snapshot"},proposed_action:{action:"prepare_purchase_order",quantity:qty,approval_required:true},priority:cover<=lead?"critical":"high",status:"pending",idempotency_key:day+":replenishment:"+localKey});
    }
    if(daily>0&&cover>90&&!exists("excess_stock",localKey)){
     tasks.push({organization_id:org.id,run_id:run.id,task_type:"excess_stock",entity_type:"product",entity_id:null,title:"Revisar exceso de inventario · "+sku,evidence:{local_key:localKey,sku,product_name:p.name||sku,stock,daily_demand:daily,coverage_days:cover,inventory_value:stock*n(p.cost)},proposed_action:{action:"review_replenishment_parameters",approval_required:true},priority:"normal",status:"pending",idempotency_key:day+":excess:"+localKey});
    }
   }
   for(const supplier of suppliers){
    const reliability=n(supplier.reliability),ordersCount=n(supplier.orders),late=n(supplier.late),localKey=String(supplier.id??supplier.name);
    if(ordersCount>=3&&reliability>0&&reliability<80&&!exists("supplier_declared_risk",localKey)){
     tasks.push({organization_id:org.id,run_id:run.id,task_type:"supplier_declared_risk",entity_type:"supplier",entity_id:null,title:"Revisar fiabilidad de proveedor · "+String(supplier.name||"Proveedor"),evidence:{local_key:localKey,supplier_name:supplier.name,declared_reliability:reliability,orders:ordersCount,late_orders:late,metric_note:"Datos registrados en el espacio de trabajo; comprobar que son métricas observadas."},proposed_action:{action:"review_supplier_record",approval_required:true},priority:reliability<65?"high":"normal",status:"pending",idempotency_key:day+":supplier:"+localKey});
    }
   }
   for(const order of orders){
    scanned++;const remaining=Math.max(0,n(order.quantity)-n(order.acceptedQty??order.receivedQty));const expectedDate=String(order.expectedDate||"").slice(0,10);const localKey=String(order.id??order.orderRef);
    if(remaining>0&&expectedDate&&expectedDate<day&&!exists("late_order_followup",localKey)){
     const supplier=supplierByName.get(String(order.supplier||"").trim().toLowerCase());const email=String(supplier?.contact||"").includes("@")?String(supplier.contact).trim():"";
     tasks.push({organization_id:org.id,run_id:run.id,task_type:"late_order_followup",entity_type:"purchase_order",entity_id:null,title:"Seguimiento de entrega · "+String(order.orderRef||"Pedido"),evidence:{local_key:localKey,order_reference:order.orderRef,sku:order.sku,product_name:order.productName,supplier_name:order.supplier,supplier_email:email,expected_date:expectedDate,units_outstanding:remaining},proposed_action:{action:"draft_supplier_followup",approval_required:true,subject:"Seguimiento de entrega · "+String(order.orderRef||"Pedido"),body:"Hola,\n\nEstamos revisando el estado del pedido "+String(order.orderRef||"")+" previsto para el "+expectedDate+". ¿Podéis confirmarnos la nueva fecha estimada de entrega y si existe alguna incidencia?\n\nGracias."},priority:"high",status:"pending",idempotency_key:day+":late:"+localKey});
    }
   }
   let created=0;if(tasks.length){const {data:inserted,error:ie}=await db.from("automation_tasks").upsert(tasks,{onConflict:"organization_id,idempotency_key",ignoreDuplicates:true}).select("id");if(ie)throw ie;created=inserted?.length||0}
   const {error:ue}=await db.from("automation_runs").update({status:"succeeded",finished_at:new Date().toISOString(),scanned_count:scanned,created_task_count:created}).eq("organization_id",org.id).eq("id",run.id);if(ue)throw ue;
   summary.push({organization_id:org.id,scanned,created});
  }
  return json({ok:true,organizations:summary.length,summary});
 }catch(e){console.error("STOCKPULSE automation scheduler:",e);return json({error:e instanceof Error?e.message:"Unexpected error"},500)}
});
