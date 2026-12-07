import { createClient } from "npm:@supabase/supabase-js@2";
const cors=(origin:string)=>({"Access-Control-Allow-Origin":origin,"Access-Control-Allow-Headers":"authorization, x-client-info, apikey, content-type","Access-Control-Allow-Methods":"POST, OPTIONS","Vary":"Origin"});
Deno.serve(async req=>{
 const origin=req.headers.get("origin")||"";
 const allowed=Deno.env.get("APP_BASE_URL")||"";
 if(req.method==="OPTIONS")return new Response("ok",{headers:cors(origin===allowed?origin:allowed)});
 if(req.method!=="POST")return Response.json({error:"Method not allowed"},{status:405});
 if(allowed&&origin&&origin!==allowed)return Response.json({error:"Origin not allowed"},{status:403,headers:cors(allowed)});
 try{
  const url=Deno.env.get("SUPABASE_URL")!,anon=Deno.env.get("SUPABASE_ANON_KEY")!,service=Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
  const token=(req.headers.get("Authorization")||"").replace(/^Bearer\s+/i,"");if(!token)throw new Error("Authentication required");
  const auth=createClient(url,anon,{global:{headers:{Authorization:"Bearer "+token}}});
  const {data:{user},error:authError}=await auth.auth.getUser();if(authError||!user)throw new Error("Invalid session");
  const admin=createClient(url,service);
  const body=await req.json();const org=String(body.organization_id||"");const email=String(body.email||"").trim().toLowerCase();const role=String(body.role||"viewer");
  if(!org||!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))throw new Error("Organization and valid email are required");
  if(!["viewer","operator","manager","admin"].includes(role))throw new Error("Invalid role");
  const {data:membership,error:memberError}=await admin.from("organization_members").select("role").eq("organization_id",org).eq("user_id",user.id).maybeSingle();
  if(memberError)throw memberError;if(!membership||!["owner","admin"].includes(membership.role))throw new Error("Admin permission required");
  if(membership.role==="admin"&&role==="admin")throw new Error("Only an owner can invite another admin");
  let invited:any=null;
  const {data:inviteData,error:inviteError}=await admin.auth.admin.inviteUserByEmail(email,{data:{organization_id:org,invited_role:role}});
  if(inviteError){
   if(!/already|registered|exists/i.test(inviteError.message))throw inviteError;
   for(let page=1;page<=10&&!invited;page++){const {data,error}=await admin.auth.admin.listUsers({page,perPage:200});if(error)throw error;invited=data.users.find(u=>u.email?.toLowerCase()===email)||null;if(data.users.length<200)break}
   if(!invited)throw new Error("Existing account found but could not be resolved. Ask the user to contact the organization owner.");
  }else invited=inviteData.user;
  if(!invited?.id)throw new Error("Invitation did not return a user ID");
  const {error:insertError}=await admin.from("organization_members").upsert({organization_id:org,user_id:invited.id,role},{onConflict:"organization_id,user_id"});
  if(insertError)throw insertError;
  await admin.from("activity_events").insert({organization_id:org,actor_id:user.id,event_type:"member_invited",entity_type:"user",summary:"Invitation sent to "+email,metadata:{role}});
  return Response.json({ok:true,email,role},{headers:cors(allowed||origin)});
 }catch(e){return Response.json({error:e instanceof Error?e.message:"Unexpected error"},{status:400,headers:cors(allowed||origin)})}
});
