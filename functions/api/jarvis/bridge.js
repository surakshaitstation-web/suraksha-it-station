const json = (data, status = 200) => new Response(JSON.stringify(data), {
  status, headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" }
});
const SUPABASE_URL = "https://fdydvukyarrnrojpcyum.supabase.co";
const ORG_ID = "52b5e9bc-0243-468c-85cd-0a03f4952276";
const MAX_RESULT = 60000;

async function equalSecret(a,b) {
  if (!a || !b || a.length !== b.length) return false;
  const enc = new TextEncoder();
  const [da,db] = await Promise.all([
    crypto.subtle.digest("SHA-256",enc.encode(a)),
    crypto.subtle.digest("SHA-256",enc.encode(b))
  ]);
  const x=new Uint8Array(da), y=new Uint8Array(db);
  let diff=0; for(let i=0;i<x.length;i++) diff|=x[i]^y[i];
  return diff===0;
}
function secrets(env) {
  if(!env.JARVIS_WORKER_TOKEN || !env.SUPABASE_SERVICE_ROLE_KEY) throw new Error("Bridge is not configured.");
  return { worker:env.JARVIS_WORKER_TOKEN, service:env.SUPABASE_SERVICE_ROLE_KEY };
}
async function authorised(request,env) {
  const s=secrets(env);
  const match=(request.headers.get("Authorization")||"").match(/^Bearer\s+(.+)$/i);
  return !!match && await equalSecret(match[1],s.worker);
}
async function db(path,service,options={}) {
  const response=await fetch(SUPABASE_URL+"/rest/v1/"+path,{
    ...options,
    headers:{apikey:service,Authorization:"Bearer "+service,"Content-Type":"application/json",
      ...(options.headers||{})}
  });
  const raw=await response.text(); let data=null;
  try{data=raw?JSON.parse(raw):null;}catch{data=raw;}
  if(!response.ok){console.error("JARVIS bridge database error",response.status);throw new Error("Database operation failed ("+response.status+").");}
  return data;
}
function uuid(value){return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(String(value||""));}
async function poll(service) {
  // Recover abandoned child tasks after their five-minute execution lease expires.
  const expired=await db("agent_tasks?select=id,execution_attempts&org_id=eq."+ORG_ID+
    "&status=eq.running&parent_task_id=not.is.null&lease_expires_at=lt."+encodeURIComponent(new Date().toISOString())+
    "&limit=10",service);
  for(const task of (expired||[])){
    const now=new Date().toISOString();
    const delegations=await db("agent_task_delegations?select=id&org_id=eq."+ORG_ID+
      "&child_task_id=eq."+task.id+"&state=eq.running&limit=1",service);
    const delegation=Array.isArray(delegations)?delegations[0]:null;
    if(!delegation) continue;
    if(Number(task.execution_attempts||0)<3){
      await db("agent_tasks?id=eq."+task.id+"&org_id=eq."+ORG_ID+"&status=eq.running",service,{
        method:"PATCH",body:JSON.stringify({status:"queued",execution_owner:null,lease_expires_at:null,updated_at:now})
      });
      await db("agent_task_delegations?id=eq."+delegation.id+"&org_id=eq."+ORG_ID+"&state=eq.running",service,{
        method:"PATCH",body:JSON.stringify({state:"queued",updated_at:now})
      });
    } else {
      await db("agent_tasks?id=eq."+task.id+"&org_id=eq."+ORG_ID+"&status=eq.running",service,{
        method:"PATCH",body:JSON.stringify({status:"failed",error_message:"Worker lease expired after the retry limit.",completed_at:now,lease_expires_at:null,updated_at:now})
      });
      await db("agent_task_delegations?id=eq."+delegation.id+"&org_id=eq."+ORG_ID+"&state=eq.running",service,{
        method:"PATCH",body:JSON.stringify({state:"failed",updated_at:now})
      });
    }
  }
  const rows=await db("agent_task_delegations?select=id,org_id,parent_task_id,child_task_id,orchestrator,provider,state,depth,idempotency_key&org_id=eq."+ORG_ID+"&state=eq.queued&orchestrator=eq.hermes&order=created_at.asc&limit=5",service);
  for(const delegation of (rows||[])){
    const claimed=await db("agent_task_delegations?id=eq."+delegation.id+"&org_id=eq."+ORG_ID+"&state=eq.queued&select=id,child_task_id,parent_task_id,provider,depth",service,{
      method:"PATCH",headers:{Prefer:"return=representation"},
      body:JSON.stringify({state:"running",updated_at:new Date().toISOString()})
    });
    if(!Array.isArray(claimed)||claimed.length!==1) continue;
    const taskRows=await db("agent_tasks?select=id,org_id,agent_id,title,instructions,status,priority,execution_attempts,parent_task_id&id=eq."+delegation.child_task_id+"&org_id=eq."+ORG_ID+"&limit=1",service);
    const task=Array.isArray(taskRows)?taskRows[0]:null;
    if(!task || task.parent_task_id!==delegation.parent_task_id || task.status!=="queued"){
      await db("agent_task_delegations?id=eq."+delegation.id+"&org_id=eq."+ORG_ID,service,{method:"PATCH",body:JSON.stringify({state:"failed",updated_at:new Date().toISOString()})});
      continue;
    }
    const agentRows=task.agent_id?await db("ai_agents?select=id,name,role_title,purpose,status&id=eq."+task.agent_id+"&org_id=eq."+ORG_ID+"&limit=1",service):[];
    const agent=Array.isArray(agentRows)?agentRows[0]:null;
    if(task.agent_id && !agent){
      await db("agent_task_delegations?id=eq."+delegation.id+"&org_id=eq."+ORG_ID,service,{method:"PATCH",body:JSON.stringify({state:"failed",updated_at:new Date().toISOString()})});
      continue;
    }
    const now=new Date().toISOString();
    const taskClaim=await db("agent_tasks?id=eq."+task.id+"&org_id=eq."+ORG_ID+"&status=eq.queued",service,{
      method:"PATCH",headers:{Prefer:"return=representation"},
      body:JSON.stringify({status:"running",execution_owner:"hermes-local-worker",started_at:now,
        completed_at:null,error_message:null,execution_attempts:Number(task.execution_attempts||0)+1,
        lease_expires_at:new Date(Date.now()+5*60*1000).toISOString(),updated_at:now})
    });
    if(!Array.isArray(taskClaim)||taskClaim.length!==1){
      await db("agent_task_delegations?id=eq."+delegation.id+"&org_id=eq."+ORG_ID+"&state=eq.running",service,{method:"PATCH",body:JSON.stringify({state:"queued",updated_at:now})});
      continue;
    }
    return {task:{id:task.id,title:task.title,instructions:task.instructions,priority:task.priority,
      role_title:agent?.role_title||"SURAKSHA Specialist",purpose:agent?.purpose||"Internal business support"}};
  }
  return {task:null};
}
async function complete(service,body) {
  const id=String(body.task_id||"");
  const status=String(body.status||"");
  if(!uuid(id)||!["completed","failed"].includes(status)) return json({error:"Valid task_id and completed/failed status are required."},400);
  const now=new Date().toISOString();
  const rows=await db("agent_task_delegations?select=id,child_task_id&org_id=eq."+ORG_ID+"&child_task_id=eq."+id+"&state=eq.running&limit=1",service);
  const delegation=Array.isArray(rows)?rows[0]:null;
  if(!delegation) return json({error:"No running delegation exists for this child task."},409);
  if(status==="completed"){
    const result=String(body.result||"").trim();
    if(!result) return json({error:"A non-empty result is required."},400);
    await db("agent_tasks?id=eq."+id+"&org_id=eq."+ORG_ID+"&status=eq.running",service,{
      method:"PATCH",body:JSON.stringify({status:"completed",result_summary:result.slice(0,MAX_RESULT),
        execution_model:String(body.execution_model||"Hermes local API").slice(0,120),
        result_metadata:{provider:"hermes",orchestrator:"hermes",human_review_required:true,external_actions_performed:false},
        error_message:null,completed_at:now,lease_expires_at:null,updated_at:now})
    });
    await db("agent_task_delegations?id=eq."+delegation.id+"&org_id=eq."+ORG_ID,service,{
      method:"PATCH",body:JSON.stringify({state:"succeeded",updated_at:now})
    });
  } else {
    const message=String(body.error||"Hermes worker failed.").slice(0,500);
    await db("agent_tasks?id=eq."+id+"&org_id=eq."+ORG_ID+"&status=eq.running",service,{
      method:"PATCH",body:JSON.stringify({status:"failed",error_message:message,completed_at:now,
        lease_expires_at:null,updated_at:now})
    });
    await db("agent_task_delegations?id=eq."+delegation.id+"&org_id=eq."+ORG_ID,service,{
      method:"PATCH",body:JSON.stringify({state:"failed",updated_at:now})
    });
  }
  return json({ok:true,task_id:id,status});
}
export async function onRequest({request,env}) {
  if(request.method==="OPTIONS") return new Response(null,{status:204,headers:{"Allow":"GET, POST, OPTIONS","Cache-Control":"no-store"}});
  if(!["GET","POST"].includes(request.method)) return json({error:"Method not allowed."},405);
  if(request.headers.get("Origin")) return json({error:"Browser-origin requests are not accepted by the worker bridge."},403);
  try {
    if(!await authorised(request,env)) return json({error:"Worker authentication failed."},401);
    const {service}=secrets(env);
    if(request.method==="GET") return json(await poll(service));
    const raw=await request.text();
    if(raw.length>MAX_RESULT+3000) return json({error:"Request is too large."},413);
    let body;try{body=JSON.parse(raw);}catch{return json({error:"Invalid JSON."},400);}
    if(body.action!=="complete") return json({error:"Unsupported worker action."},400);
    return await complete(service,body);
  } catch(error) {
    console.error("JARVIS worker bridge error",error.message);
    return json({error:error.message==="Bridge is not configured."?error.message:"Worker bridge temporarily unavailable."},503);
  }
}
