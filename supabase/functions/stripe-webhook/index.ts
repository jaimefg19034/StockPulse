import { createClient } from "npm:@supabase/supabase-js@2";
import Stripe from "npm:stripe@17.7.0";
Deno.serve(async req=>{
 if(req.method!=="POST")return new Response("Method not allowed",{status:405});
 const signature=req.headers.get("stripe-signature");if(!signature)return new Response("Missing signature",{status:400});
 try{
  const stripe=new Stripe(Deno.env.get("STRIPE_SECRET_KEY")!,{apiVersion:"2025-02-24.acacia"});
  const cryptoProvider=Stripe.createSubtleCryptoProvider();
  const event=await stripe.webhooks.constructEventAsync(await req.text(),signature,Deno.env.get("STRIPE_WEBHOOK_SECRET")!,undefined,cryptoProvider);
  const admin=createClient(Deno.env.get("SUPABASE_URL")!,Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
  if(event.type==="checkout.session.completed"){
   const session=event.data.object as Stripe.Checkout.Session;const org=String(session.metadata?.organization_id||session.client_reference_id||"");const plan=String(session.metadata?.plan_key||"starter");
   if(org&&session.subscription){const sub=await stripe.subscriptions.retrieve(String(session.subscription));const {error}=await admin.from("organization_subscriptions").upsert({organization_id:org,billing_provider:"stripe",provider_customer_id:String(session.customer),provider_subscription_id:sub.id,plan_key:plan,status:sub.status,current_period_start:new Date(sub.current_period_start*1000).toISOString(),current_period_end:new Date(sub.current_period_end*1000).toISOString(),cancel_at_period_end:sub.cancel_at_period_end,updated_at:new Date().toISOString()},{onConflict:"organization_id"});if(error)throw error;}
  }else if(event.type==="customer.subscription.updated"||event.type==="customer.subscription.deleted"){
   const sub=event.data.object as Stripe.Subscription;const org=String(sub.metadata?.organization_id||"");const row={billing_provider:"stripe",provider_customer_id:String(sub.customer),provider_subscription_id:sub.id,plan_key:String(sub.metadata?.plan_key||"starter"),status:sub.status,current_period_start:new Date(sub.current_period_start*1000).toISOString(),current_period_end:new Date(sub.current_period_end*1000).toISOString(),cancel_at_period_end:sub.cancel_at_period_end,updated_at:new Date().toISOString()};
   if(org){const {error}=await admin.from("organization_subscriptions").upsert({organization_id:org,...row},{onConflict:"organization_id"});if(error)throw error;}else{const {error}=await admin.from("organization_subscriptions").update(row).eq("provider_subscription_id",sub.id);if(error)throw error;}
  }
  return Response.json({received:true});
 }catch(e){console.error("Stripe webhook error",e);return new Response("Webhook signature or processing failed",{status:400})}
});
