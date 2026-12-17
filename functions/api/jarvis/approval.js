const json = (data, status = 200) => new Response(JSON.stringify(data), {
  status,
  headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" }
});

const SUPABASE_URL = "https://fdydvukyarrnrojpcyum.supabase.co";
const SUPABASE_PUBLISHABLE_KEY = "sb_publishable_ZhNj-Kru4TTt6Bc2yZpUwg_Wg706wd8";
const ORG_ID = "52b5e9bc-0243-468c-85cd-0a03f4952276";
function isAllowedOrigin(value) {
  try {
    const origin = new URL(value);
    return origin.protocol === "https:" &&
      (origin.hostname === "surakshitstation.pages.dev" || origin.hostname.endsWith(".surakshitstation.pages.dev")) &&
      origin.origin === value;
  } catch { return false; }
}

export async function onRequestPost({ request }) {
  if (!isAllowedOrigin(request.headers.get("Origin") || "")) return json({ error: "Request origin is not allowed." }, 403);
  const tokenMatch = (request.headers.get("Authorization") || "").match(/^Bearer\s+(.+)$/i);
  if (!tokenMatch) return json({ error: "Please sign in to the JARVIS workspace." }, 401);
  const token = tokenMatch[1];

  try {
    const userResponse = await fetch(SUPABASE_URL + "/auth/v1/user", {
      headers: { apikey: SUPABASE_PUBLISHABLE_KEY, Authorization: "Bearer " + token }
    });
    if (!userResponse.ok) return json({ error: "Your session is invalid or expired." }, 401);
    const user = await userResponse.json();
    if (!user?.id || !user.email_confirmed_at) return json({ error: "A verified workspace account is required." }, 403);

    const membershipResponse = await fetch(SUPABASE_URL + "/rest/v1/org_memberships?select=role&org_id=eq." +
      ORG_ID + "&user_id=eq." + encodeURIComponent(user.id), {
      headers: { apikey: SUPABASE_PUBLISHABLE_KEY, Authorization: "Bearer " + token }
    });
    if (!membershipResponse.ok) return json({ error: "Workspace access could not be verified." }, 403);
    const memberships = await membershipResponse.json();
    const role = Array.isArray(memberships) && memberships[0] ? memberships[0].role : null;
    if (role !== "founder") return json({ error: "Only the designated workspace founder can decide founder-level approvals." }, 403);

    let body;
    try { body = await request.json(); } catch { return json({ error: "Invalid JSON request." }, 400); }
    const approvalId = String(body.approval_id || "").trim();
    const decision = String(body.decision || "").trim().toLowerCase();
    const note = String(body.decision_note || "").trim().slice(0, 2000);
    if (!/^[0-9a-f-]{36}$/i.test(approvalId)) return json({ error: "A valid approval_id is required." }, 400);
    if (!["approved", "rejected"].includes(decision)) return json({ error: "Decision must be approved or rejected." }, 400);

    const url = SUPABASE_URL + "/rest/v1/approvals?id=eq." + encodeURIComponent(approvalId) +
      "&org_id=eq." + ORG_ID + "&status=eq.pending&select=id,status,decided_by,decided_at";
    const update = await fetch(url, {
      method: "PATCH",
      headers: {
        apikey: SUPABASE_PUBLISHABLE_KEY,
        Authorization: "Bearer " + token,
        "Content-Type": "application/json",
        Prefer: "return=representation"
      },
      body: JSON.stringify({
        status: decision,
        decided_by: user.id,
        decided_at: new Date().toISOString(),
        decision_note: note || null
      })
    });
    if (!update.ok) {
      console.error("JARVIS approval update failed", update.status);
      return json({ error: "The approval decision could not be saved. Check workspace permissions." }, 502);
    }
    const rows = await update.json();
    if (!Array.isArray(rows) || rows.length !== 1) return json({ error: "This approval is no longer pending or is not in your organisation." }, 409);
    return json({ ok: true, approval: rows[0] });
  } catch (error) {
    console.error("JARVIS approval endpoint failed", error);
    return json({ error: "The approval service is temporarily unavailable." }, 502);
  }
}

export async function onRequest({ request }) {
  if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: { "Allow": "POST, OPTIONS", "Cache-Control": "no-store" } });
  return json({ error: "Method not allowed." }, 405);
}
