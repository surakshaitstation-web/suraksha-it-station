export async function onRequestPost({ request, env }) {
  if (!env.ELEVENLABS_API_KEY) return new Response(JSON.stringify({error:"ElevenLabs API key is not configured"}), {status:503,headers:{"Content-Type":"application/json"}});
  let body;
  try { body = await request.json(); } catch { return new Response(JSON.stringify({error:"Invalid JSON"}), {status:400,headers:{"Content-Type":"application/json"}}); }
  const text = String(body.text || "").trim();
  if (!text || text.length > 5000) return new Response(JSON.stringify({error:"Text is required and must be under 5000 characters"}), {status:400,headers:{"Content-Type":"application/json"}});
  const voiceId = "qZCqzgsdxAHYGdLgJhis";
  const upstream = await fetch("https://api.elevenlabs.io/v1/text-to-speech/" + voiceId, {
    method:"POST",
    headers:{"xi-api-key":env.ELEVENLABS_API_KEY,"Content-Type":"application/json","Accept":"audio/mpeg"},
    body:JSON.stringify({text,model_id:"eleven_multilingual_v2",voice_settings:{stability:0.48,similarity_boost:0.82,style:0.35,use_speaker_boost:true}})
  });
  if (!upstream.ok) return new Response(JSON.stringify({error:"ElevenLabs speech request failed",status:upstream.status}), {status:502,headers:{"Content-Type":"application/json"}});
  return new Response(upstream.body,{headers:{"Content-Type":"audio/mpeg","Cache-Control":"no-store"}});
}