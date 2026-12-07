import { createClient } from "npm:@supabase/supabase-js@2";
import Stripe from "npm:stripe@17.7.0";
const cors=(origin:string)=>({"Access-Control-Allow-Origin":origin,"Access-Control-Allow-Headers":"authorization, x-client-info, apikey, content-type","Access-Control-Allow-Methods":"POST, OPTIONS","Vary":"Origin"});
Deno.serve(async req=>{
 const appUrl=Deno.env.get("APP_BASE_URL")||"";const origin=req.headers.get("origin")||"";
 if(req.method==="OPTIONS")return new Response("ok",{headers:cors(appUrl||origin)});
 if(req.method!=="POST")return Response.json({error:"Method not allowed"},{status:405});
 if(appUrl&&origin&&origin!==appUrl)return Response.json({error:"Origin not allowed"},{status:403,headers:cors(appUrl)});
 try{
  const url=Deno.env.get("SUPABASE_URL")!,anon=Deno.env.get("SUPABASE_ANON_KEY")!,service=Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,secret=Deno.env.get("STRIPE_SECRET_KEY")!;
  const token=(req.headers.get("Authorization")||"").replace(/^Bearer\s+/i,"");if(!token)throw new Error("Authentication required");
  const auth=createClient(url,anon,{global:{headers:{Authorization:"Bearer "+token}}});const {data:{user},error:ae}=await auth.auth.getUser();if(ae||!user)throw new Error("Invalid session");
  const admin=createClient(url,service);const {organization_id,plan}=await req.json();
  const prices:Record<string,string|undefined>={starter:Deno.env.get("STRIPE_PRICE_STARTER"),growth:Deno.env.get("STRIPE_PRICE_GROWTH"),scale:Deno.env.get("STRIPE_PRICE_SCALE")};
  if(!prices[plan])throw new Error("Plan is not configured in Stripe");
  const {data:m,error:me}=await admin.from("organization_members").select("role").eq("organization_id",organization_id).eq("user_id",user.id).maybeSingle();
  if(me)throw me;if(!m||!["owner","admin"].includes(m.role))throw new Error("Only an organization owner or admin can manage billing");
  const {data:org,error:oe}=await admin.from("organizations").select("name").eq("id",organization_id).single();if(oe)throw oe;
  const {data:sub}=await admin.from("organization_subscriptions").select("provider_customer_id").eq("organization_id",organization_id).maybeSingle();
  const stripe=new Stripe(secret,{apiVersion:"2025-02-24.acacia"});
  const session=await stripe.checkout.sessions.create({mode:"subscription",line_items:[{price:prices[plan]!,quantity:1}],customer:sub?.provider_customer_id||undefined,customer_email:sub?.provider_customer_id?undefined:user.email||undefined,client_reference_id:organization_id,metadata:{organization_id,plan_key:plan},subscription_data:{metadata:{organization_id,plan_key:plan}},success_url:appUrl+"?billing=success",cancel_url:appUrl+"?billing=cancelled"});
  return Response.json({url:session.url},{headers:cors(appUrl||origin)});
 }catch(e){return Response.json({error:e instanceof Error?e.message:"Unexpected error"},{status:400,headers:cors(appUrl||origin)})}
});
