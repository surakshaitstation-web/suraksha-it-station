const json=(data,status=200)=>new Response(JSON.stringify(data),{status,headers:{"content-type":"application/json; charset=utf-8","cache-control":"no-store"}});
const SUPABASE_URL="https://fdydvukyarrnrojpcyum.supabase.co";
const SUPABASE_KEY="sb_publishable_ZhNj-Kru4TTt6Bc2yZpUwg_Wg706wd8";
const ORG_ID="52b5e9bc-0243-468c-85cd-0a03f4952276";
function isAllowedOrigin(value){
 try{
  const origin=new URL(value);
  return origin.protocol==="https:" &&
   (origin.hostname==="surakshitstation.pages.dev" || origin.hostname.endsWith(".surakshitstation.pages.dev")) &&
   origin.origin===value;
 }catch{return false;}
}
async function db(path,token,options={}){
 const response=await fetch(SUPABASE_URL+"/rest/v1/"+path,{...options,headers:{apikey:SUPABASE_KEY,Authorization:"Bearer "+token,"Content-Type":"application/json",...(options.headers||{})}});
 const raw=await response.text();let data=null;try{data=raw?JSON.parse(raw):null;}catch{data=raw;}
 if(!response.ok){const error=new Error("Workspace database request failed ("+response.status+").");error.status=response.status;throw error;}return data;
}
export async function onRequestPost({request}){
 if(!isAllowedOrigin(request.headers.get("Origin")||""))return json({error:"Request origin is not allowed."},403);
 const match=(request.headers.get("Authorization")||"").match(/^Bearer\s+(.+)$/i);
 if(!match)return json({error:"Please sign in."},401);
 const token=match[1];
 try{
  const userResponse=await fetch(SUPABASE_URL+"/auth/v1/user",{headers:{apikey:SUPABASE_KEY,Authorization:"Bearer "+token}});
  if(!userResponse.ok)return json({error:"Session invalid or expired."},401);
  const user=await userResponse.json();
  if(!user?.id||!user.email_confirmed_at)return json({error:"Verified account required."},403);
  const memberships=await db("org_memberships?select=role&org_id=eq."+ORG_ID+"&user_id=eq."+encodeURIComponent(user.id),token);
  const role=Array.isArray(memberships)?memberships[0]?.role:null;
  if(!["founder","admin","manager"].includes(role))return json({error:"Only workspace operators may delegate tasks."},403);
  let body;try{body=await request.json();}catch{return json({error:"Invalid JSON."},400);}
  const parentId=String(body.parent_task_id||"");
  const agentId=String(body.agent_id||"");
  const title=String(body.title||"").trim().slice(0,180);
  const instructions=String(body.instructions||"").trim().slice(0,12000);
  const idempotency=String(body.idempotency_key||"").trim();
  const priority=String(body.priority||"normal");
  if(!["low","normal","high","urgent"].includes(priority))return json({error:"Priority must be low, normal, high or urgent."},400);
  if(!/^[0-9a-f-]{36}$/i.test(parentId)||!/^[0-9a-f-]{36}$/i.test(agentId)||!title||!instructions||idempotency.length<8||idempotency.length>120)
    return json({error:"parent_task_id, agent_id, title, instructions and an 8–120 character idempotency_key are required."},400);
  const parents=await db("agent_tasks?select=id,status&org_id=eq."+ORG_ID+"&id=eq."+parentId+"&limit=1",token);
  if(!Array.isArray(parents)||!parents.length)return json({error:"Parent task not found in this organisation."},404);
  const parent=parents[0];
  if(["cancelled","blocked"].includes(parent.status))return json({error:"This parent task cannot accept child work in its current state."},409);
  const agents=await db("ai_agents?select=id,name,role_title,purpose,status&org_id=eq."+ORG_ID+"&id=eq."+agentId+"&limit=1",token);
  if(!Array.isArray(agents)||!agents.length)return json({error:"Selected AI employee does not belong to this organisation."},404);
  const agent=agents[0];
  if(agent.status!=="active")return json({error:"This AI employee is not active. Only explicitly activated employees with verified provider configuration can receive delegated work."},409);
  const existing=await db("agent_tasks?select=id,title,status&org_id=eq."+ORG_ID+"&idempotency_key=eq."+encodeURIComponent(idempotency)+"&limit=1",token);
  if(Array.isArray(existing)&&existing.length)return json({ok:true,duplicate:true,task:existing[0]},200);
  const created=await db("agent_tasks?select=id,title,status&org_id=eq."+ORG_ID,token,{
   method:"POST",headers:{Prefer:"return=representation"},
   body:JSON.stringify({org_id:ORG_ID,agent_id:agentId,created_by:user.id,parent_task_id:parentId,
    idempotency_key:idempotency,title,instructions,priority,
    status:"queued",execution_owner:"hermes"})
  });
  const child=Array.isArray(created)?created[0]:null;
  if(!child?.id)throw new Error("Child task could not be created.");
  try{
   await db("agent_task_delegations?select=id,child_task_id,state&org_id=eq."+ORG_ID,token,{
    method:"POST",headers:{Prefer:"return=representation"},
    body:JSON.stringify({org_id:ORG_ID,parent_task_id:parentId,child_task_id:child.id,
      orchestrator:"hermes",provider:"hermes",state:"queued",depth:1,idempotency_key:idempotency})
   });
  }catch(error){
   try{await db("agent_tasks?id=eq."+child.id+"&org_id=eq."+ORG_ID,token,{method:"DELETE"});}catch(cleanupError){console.error("Child task cleanup failed",cleanupError.message);}
   throw error;
  }
  return json({ok:true,task:{id:child.id,title:child.title,status:child.status,agent:agent.name,orchestrator:"hermes"}},201);
 }catch(error){console.error("JARVIS delegation request failed",error.message);return json({error:error.message||"Delegation request failed."},error.status||502);}
}
export async function onRequest({request}){
 if(request.method==="OPTIONS")return new Response(null,{status:204,headers:{"Allow":"POST, OPTIONS","Cache-Control":"no-store"}});
 return json({error:"Method not allowed."},405);
}
