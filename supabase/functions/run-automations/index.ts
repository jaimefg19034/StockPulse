import { createClient } from "npm:@supabase/supabase-js@2";
const json=(body:unknown,status=200)=>Response.json(body,{status});
Deno.serve(async req=>{
 if(req.method!=="POST")return new Response("Method not allowed",{status:405});
 const expected=Deno.env.get("AUTOMATION_CRON_SECRET");if(!expected||req.headers.get("x-cron-secret")!==expected)return json({error:"Unauthorized"},401);
 try{
  const db=createClient(Deno.env.get("SUPABASE_URL")!,Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
  const {data:orgs,error:oe}=await db.from("organizations").select("id");if(oe)throw oe;
  const summary:any[]=[];const now=new Date(),dateKey=now.toISOString().slice(0,13);
  for(const org of orgs||[]){
   const runKey="scheduled:"+dateKey;const {data:run,error:re}=await db.from("automation_runs").upsert({organization_id:org.id,status:"running",started_at:now.toISOString(),idempotency_key:runKey},{onConflict:"organization_id,idempotency_key",ignoreDuplicates:true}).select("id").maybeSingle();
   if(re)throw re;if(!run){summary.push({organization_id:org.id,skipped:"already processed"});continue}
   let scanned=0,created=0;
   const {data:products,error:pe}=await db.from("products").select("id,sku,name,safety_stock,reorder_point,unit_cost,supplier_id").eq("organization_id",org.id).eq("active",true);if(pe)throw pe;
   const {data:balances,error:be}=await db.from("inventory_balances").select("product_id,on_hand,reserved").eq("organization_id",org.id);if(be)throw be;
   const stock=new Map<string,{on:number,res:number}>();for(const b of balances||[]){const v=stock.get(b.product_id)||{on:0,res:0};v.on+=Number(b.on_hand||0);v.res+=Number(b.reserved||0);stock.set(b.product_id,v)}
   const {data:suppliers,error:se}=await db.from("suppliers").select("id,name,declared_reliability,lead_time_days").eq("organization_id",org.id);if(se)throw se;const supplierMap=new Map((suppliers||[]).map(s=>[s.id,s]));
   const {data:orders,error:oe2}=await db.from("purchase_orders").select("id,order_reference,supplier_id,expected_date,status").eq("organization_id",org.id).in("status",["approved","sent","partially_received"]);if(oe2)throw oe2;
   const {data:sales,error:saleErr}=await db.from("sales_history").select("product_id,quantity,sold_on").eq("organization_id",org.id).gte("sold_on",new Date(now.getTime()-28*86400000).toISOString().slice(0,10));if(saleErr)throw saleErr;
   const demand=new Map<string,number>();for(const x of sales||[])demand.set(x.product_id,(demand.get(x.product_id)||0)+Number(x.quantity||0)/28);
   const tasks:any[]=[];
   for(const p of products||[]){scanned++;const bal=stock.get(p.id)||{on:0,res:0};const available=bal.on-bal.res;const point=Number(p.reorder_point??p.safety_stock??0);const supplier=supplierMap.get(p.supplier_id);if(point>0&&available<=point){tasks.push({organization_id:org.id,run_id:run.id,task_type:"replenishment",entity_type:"product",entity_id:p.id,title:"Revisar reposición · "+p.sku,evidence:{available,stock:bal.on,reserved:bal.res,reorder_point:point,daily_demand:demand.get(p.id)||0,lead_time_days:supplier?.lead_time_days??null},proposed_action:{action:"prepare_purchase_order",approval_required:true,sku:p.sku},priority:available<=0?"critical":"high",status:"pending",idempotency_key:run.id+":replenishment:"+p.id})}
    if(supplier&&supplier.declared_reliability!==null&&Number(supplier.declared_reliability)<80){tasks.push({organization_id:org.id,run_id:run.id,task_type:"supplier_declared_risk",entity_type:"supplier",entity_id:supplier.id,title:"Revisar fiabilidad declarada · "+supplier.name,evidence:{declared_reliability:Number(supplier.declared_reliability),metric_type:"declared_not_observed"},proposed_action:{action:"review_supplier_record",approval_required:true},priority:"normal",status:"pending",idempotency_key:run.id+":supplier:"+supplier.id})}
    if(demand.get(p.id)>0&&available/demand.get(p.id)>90){tasks.push({organization_id:org.id,run_id:run.id,task_type:"excess_stock",entity_type:"product",entity_id:p.id,title:"Revisar exceso de inventario · "+p.sku,evidence:{available,daily_demand:demand.get(p.id),coverage_days:available/demand.get(p.id)},proposed_action:{action:"review_replenishment_parameters",approval_required:true},priority:"normal",status:"pending",idempotency_key:run.id+":excess:"+p.id})}
   }
   for(const o of orders||[]){scanned++;if(o.expected_date&&o.expected_date<now.toISOString().slice(0,10)){const supplier=supplierMap.get(o.supplier_id);tasks.push({organization_id:org.id,run_id:run.id,task_type:"late_order_followup",entity_type:"purchase_order",entity_id:o.id,title:"Seguimiento de entrega · "+o.order_reference,evidence:{expected_date:o.expected_date,supplier:supplier?.name||"Proveedor"},proposed_action:{action:"draft_supplier_followup",approval_required:true},priority:"high",status:"pending",idempotency_key:run.id+":late:"+o.id})}}
   if(tasks.length){const {data:inserted,error:ie}=await db.from("automation_tasks").upsert(tasks,{onConflict:"organization_id,idempotency_key",ignoreDuplicates:true}).select("id");if(ie)throw ie;created=inserted?.length||0}
   const {error:ue}=await db.from("automation_runs").update({status:"succeeded",finished_at:new Date().toISOString(),scanned_count:scanned,created_task_count:created}).eq("organization_id",org.id).eq("id",run.id);if(ue)throw ue;
   summary.push({organization_id:org.id,scanned,created});
  }
  return json({ok:true,organizations:summary.length,summary});
 }catch(e){console.error("STOCKPULSE automation scheduler:",e);return json({error:e instanceof Error?e.message:"Unexpected error"},500)}
});
