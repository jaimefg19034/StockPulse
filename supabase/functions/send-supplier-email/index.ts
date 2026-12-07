import { createClient } from "npm:@supabase/supabase-js@2";
const cors=(origin:string)=>({"Access-Control-Allow-Origin":origin,"Access-Control-Allow-Headers":"authorization, x-client-info, apikey, content-type","Access-Control-Allow-Methods":"POST, OPTIONS","Vary":"Origin"});
Deno.serve(async req=>{
 const appUrl=Deno.env.get("APP_BASE_URL")||"",origin=req.headers.get("origin")||"";
 if(req.method==="OPTIONS")return new Response("ok",{headers:cors(appUrl||origin)});
 if(req.method!=="POST")return Response.json({error:"Method not allowed"},{status:405});
 try{
  const url=Deno.env.get("SUPABASE_URL")!,anon=Deno.env.get("SUPABASE_ANON_KEY")!,service=Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,resend=Deno.env.get("RESEND_API_KEY")!,from=Deno.env.get("FROM_EMAIL")!;
  const token=(req.headers.get("Authorization")||"").replace(/^Bearer\s+/i,"");if(!token)throw new Error("Authentication required");
  const auth=createClient(url,anon,{global:{headers:{Authorization:"Bearer "+token}}});const {data:{user},error:ae}=await auth.auth.getUser();if(ae||!user)throw new Error("Invalid session");
  const admin=createClient(url,service);const {organization_id,task_id,subject,text}=await req.json();
  const {data:m,error:me}=await admin.from("organization_members").select("role").eq("organization_id",organization_id).eq("user_id",user.id).maybeSingle();if(me)throw me;if(!m||!["owner","admin","manager","operator"].includes(m.role))throw new Error("Insufficient permissions");
  const {data:task,error:te}=await admin.from("automation_tasks").select("id,task_type,status,evidence,proposed_action,title").eq("organization_id",organization_id).eq("id",task_id).single();if(te)throw te;
  if(task.status!=="approved"||task.task_type!=="late_order_followup")throw new Error("Only an approved late-delivery follow-up task can send an email");
  const supplierEmail=String(task.evidence?.supplier_email||"").trim();if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(supplierEmail))throw new Error("The supplier email is missing or invalid in the approved task evidence");
  const supplierName=String(task.evidence?.supplier_name||"supplier");
  const body=String(text||task.proposed_action?.body||"").trim(),title=String(subject||task.proposed_action?.subject||task.title).trim();if(body.length<10||body.length>8000||title.length<3||title.length>180)throw new Error("Invalid email subject or body");
  const {data:claimed,error:claimError}=await admin.from("automation_tasks").update({status:"in_progress"}).eq("organization_id",organization_id).eq("id",task_id).eq("status","approved").select("id").maybeSingle();
  if(claimError)throw claimError;if(!claimed)throw new Error("This follow-up is already being processed or has already been sent");
  let result:any;
  try{
   const response=await fetch("https://api.resend.com/emails",{method:"POST",headers:{"Authorization":"Bearer "+resend,"Content-Type":"application/json"},body:JSON.stringify({from,to:[supplierEmail],subject:title,text:body})});
   result=await response.json();if(!response.ok)throw new Error(result.message||"Email provider rejected the message");
  }catch(sendError){await admin.from("automation_tasks").update({status:"approved"}).eq("organization_id",organization_id).eq("id",task_id).eq("status","in_progress");throw sendError}
  await admin.from("automation_tasks").update({status:"completed",completed_at:new Date().toISOString()}).eq("organization_id",organization_id).eq("id",task_id);
  await admin.from("activity_events").insert({organization_id,actor_id:user.id,event_type:"supplier_email_sent",entity_type:"automation_task",summary:"Approved follow-up email sent to "+supplierName,metadata:{task_id,email_id:result.id,recipient:supplierEmail}});
  return Response.json({ok:true,id:result.id},{headers:cors(appUrl||origin)});
 }catch(e){return Response.json({error:e instanceof Error?e.message:"Unexpected error"},{status:400,headers:cors(appUrl||origin)})}
});
