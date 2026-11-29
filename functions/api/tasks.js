const cors = {"Content-Type":"application/json","Cache-Control":"no-store"};
function reply(data,status=200){return new Response(JSON.stringify(data),{status,headers:cors})}
function b64url(s){return Uint8Array.from(atob(s.replace(/-/g,'+').replace(/_/g,'/')),c=>c.charCodeAt(0))}
async function authorized(request,env){
 const token=request.headers.get("Cf-Access-Jwt-Assertion");
 if(!token||!env.ACCESS_TEAM_DOMAIN||!env.ACCESS_AUD) return false;
 try{
  const [h,p,s]=token.split('.');const head=JSON.parse(new TextDecoder().decode(b64url(h)));
  if(head.alg!=="RS256")return false;
  const domain=env.ACCESS_TEAM_DOMAIN.replace(/^https?:\/\//,'').replace(/\/$/,'');
  const jwks=await fetch('https://'+domain+'/cdn-cgi/access/certs').then(r=>r.json());
  const jwk=jwks.keys.find(k=>k.kid===head.kid);if(!jwk)return false;
  const key=await crypto.subtle.importKey('jwk',jwk,{name:'RSASSA-PKCS1-v1_5',hash:'SHA-256'},false,['verify']);
  const ok=await crypto.subtle.verify('RSASSA-PKCS1-v1_5',key,b64url(s),new TextEncoder().encode(h+'.'+p));if(!ok)return false;
  const claims=JSON.parse(new TextDecoder().decode(b64url(p)));
  return claims.aud?.includes(env.ACCESS_AUD)&&claims.iss==='https://'+domain&&claims.exp>Date.now()/1000;
 }catch(e){return false}
}
export async function onRequest({request,env}){
 if(request.method==='OPTIONS')return new Response(null,{status:204,headers:{...cors,'Access-Control-Allow-Methods':'GET,POST,PATCH,DELETE,OPTIONS','Access-Control-Allow-Headers':'Content-Type'}});
 if(!await authorized(request,env))return reply({error:'Authentication required. Sign in through the DURGA AI Cloudflare Access application.'},401);
 if(!env.DURGA_DB)return reply({error:'Database is not configured. Add the DURGA_DB D1 binding.'},503);
 const url=new URL(request.url),id=url.searchParams.get('id');
 try{
  if(request.method==='GET'){const {results}=await env.DURGA_DB.prepare('SELECT id,title,category,status,created,updated FROM tasks ORDER BY created DESC LIMIT 500').all();return reply({tasks:results})}
  if(request.method==='POST'){
   const b=await request.json();const title=String(b.title||'').trim();const category=String(b.category||'');
   if(!title||title.length>500||!['build','content','leads','revenue','approvals'].includes(category))return reply({error:'Valid task title and category are required.'},400);
   const taskId=crypto.randomUUID(),created=new Date().toISOString(),status=category==='approvals'?'Awaiting approval':'Assigned';
   await env.DURGA_DB.prepare('INSERT INTO tasks(id,title,category,status,created,updated,owner) VALUES(?,?,?,?,?,?,?)').bind(taskId,title,category,status,created,created,'access-user').run();
   return reply({task:{id:taskId,title,category,status,created}},201)
  }
  if(request.method==='PATCH'){
   if(!id)return reply({error:'Task id is required.'},400);const b=await request.json();const status=String(b.status||'');
   if(!['Assigned','Awaiting approval','Approved','Completed'].includes(status))return reply({error:'Invalid task status.'},400);
   const out=await env.DURGA_DB.prepare('UPDATE tasks SET status=?,updated=? WHERE id=?').bind(status,new Date().toISOString(),id).run();
   return reply({updated:out.meta.changes>0})
  }
  if(request.method==='DELETE'){if(!id)return reply({error:'Task id is required.'},400);const out=await env.DURGA_DB.prepare('DELETE FROM tasks WHERE id=?').bind(id).run();return reply({deleted:out.meta.changes>0})}
  return reply({error:'Method not allowed.'},405)
 }catch(e){return reply({error:'Task service error.'},500)}
}