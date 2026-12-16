const json = (data, status = 200) => new Response(JSON.stringify(data), {
  status, headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" }
});

const SUPABASE_URL = "https://fdydvukyarrnrojpcyum.supabase.co";
const SUPABASE_PUBLISHABLE_KEY = "sb_publishable_ZhNj-Kru4TTt6Bc2yZpUwg_Wg706wd8";
const MAX_RESULT = 60000;

function workerToken(env) {
  const token = String(env.JARVIS_WORKER_TOKEN || "");
  if (token.length < 32) throw new Error("Worker bridge is not configured.");
  return token;
}

async function sameSecret(a, b) {
  if (!a || !b || a.length !== b.length) return false;
  const enc = new TextEncoder();
  const [left, right] = await Promise.all([
    crypto.subtle.digest("SHA-256", enc.encode(a)),
    crypto.subtle.digest("SHA-256", enc.encode(b))
  ]);
  const x = new Uint8Array(left), y = new Uint8Array(right);
  let diff = 0;
  for (let i = 0; i < x.length; i++) diff |= x[i] ^ y[i];
  return diff === 0;
}

async function rpc(name, token, payload = {}) {
  const response = await fetch(SUPABASE_URL + "/rest/v1/rpc/" + name, {
    method: "POST",
    headers: {
      apikey: SUPABASE_PUBLISHABLE_KEY,
      Authorization: "Bearer " + SUPABASE_PUBLISHABLE_KEY,
      "Content-Type": "application/json",
      "Cache-Control": "no-store"
    },
    body: JSON.stringify({ p_worker_token: token, ...payload })
  });
  const raw = await response.text();
  let data = null;
  try { data = raw ? JSON.parse(raw) : null; } catch { data = null; }
  if (!response.ok) {
    console.error("JARVIS worker RPC failed", response.status);
    if (response.status === 401 || response.status === 403) throw new Error("Worker authentication failed.");
    throw new Error("Worker operation temporarily unavailable.");
  }
  return data;
}

export async function onRequest({ request, env }) {
  if (request.method === "OPTIONS") return new Response(null, {
    status: 204, headers: { "Allow": "GET, POST, OPTIONS", "Cache-Control": "no-store" }
  });
  if (!["GET", "POST"].includes(request.method)) return json({ error: "Method not allowed." }, 405);
  if (request.headers.get("Origin")) return json({ error: "Browser-origin requests are not accepted." }, 403);

  try {
    const token = workerToken(env);
    const match = (request.headers.get("Authorization") || "").match(/^Bearer\\s+(.+)$/i);
    if (!match || !(await sameSecret(match[1], token)))
      return json({ error: "Worker authentication failed." }, 401);
    if (request.method === "GET") {
      const result = await rpc("jarvis_worker_claim", token);
      return json(result && typeof result === "object" ? result : { task: null });
    }

    const raw = await request.text();
    if (raw.length > MAX_RESULT + 3000) return json({ error: "Request is too large." }, 413);
    let body;
    try { body = JSON.parse(raw); } catch { return json({ error: "Invalid JSON." }, 400); }
    if (body.action !== "complete") return json({ error: "Unsupported worker action." }, 400);
    const taskId = String(body.task_id || "");
    if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(taskId))
      return json({ error: "A valid task_id is required." }, 400);
    if (!["completed", "failed"].includes(body.status)) return json({ error: "Invalid task status." }, 400);
    if (body.status === "completed" && !String(body.result || "").trim())
      return json({ error: "A non-empty result is required." }, 400);

    const result = await rpc("jarvis_worker_complete", token, {
      p_task_id: taskId,
      p_status: body.status,
      p_result: String(body.result || "").slice(0, MAX_RESULT),
      p_error: String(body.error || "").slice(0, 500),
      p_execution_model: String(body.execution_model || "Hermes local API").slice(0, 120)
    });
    return json(result || { ok: true, task_id: taskId, status: body.status });
  } catch (error) {
    const status = error.message === "Worker bridge is not configured." ? 503 :
      error.message === "Worker authentication failed." ? 401 : 503;
    return json({ error: error.message || "Worker bridge temporarily unavailable." }, status);
  }
}
