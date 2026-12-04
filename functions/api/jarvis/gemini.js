const json = (data, status = 200) => new Response(JSON.stringify(data), {
  status,
  headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" }
});

const SUPABASE_URL = "https://fdydvukyarrnrojpcyum.supabase.co";
const SUPABASE_PUBLISHABLE_KEY = "sb_publishable_ZhNj-Kru4TTt6Bc2yZpUwg_Wg706wd8";
const ORG_ID = "52b5e9bc-0243-468c-85cd-0a03f4952276";
const ALLOWED_ORIGIN = "https://surakshitstation.pages.dev";

export async function onRequestPost({ request, env }) {
  if (request.headers.get("Origin") !== ALLOWED_ORIGIN) {
    return json({ error: "Request origin is not allowed." }, 403);
  }
  if (!env.GEMINI_API_KEY) {
    return json({ error: "Gemini is not configured. Add GEMINI_API_KEY as a Production secret in Cloudflare Pages." }, 503);
  }

  const authorization = request.headers.get("Authorization") || "";
  const tokenMatch = authorization.match(/^Bearer\s+(.+)$/i);
  if (!tokenMatch) return json({ error: "Please sign in to the JARVIS workspace." }, 401);
  const accessToken = tokenMatch[1];

  try {
    const userResponse = await fetch(SUPABASE_URL + "/auth/v1/user", {
      headers: { apikey: SUPABASE_PUBLISHABLE_KEY, Authorization: "Bearer " + accessToken }
    });
    if (!userResponse.ok) return json({ error: "Your session is invalid or expired. Sign in again." }, 401);
    const user = await userResponse.json();
    if (!user || !user.id || !user.email_confirmed_at) {
      return json({ error: "A verified workspace account is required." }, 403);
    }

    const membershipUrl = SUPABASE_URL + "/rest/v1/org_memberships?select=role&org_id=eq." +
      ORG_ID + "&user_id=eq." + encodeURIComponent(user.id);
    const membershipResponse = await fetch(membershipUrl, {
      headers: {
        apikey: SUPABASE_PUBLISHABLE_KEY,
        Authorization: "Bearer " + accessToken
      }
    });
    if (!membershipResponse.ok) return json({ error: "Workspace access could not be verified." }, 403);
    const memberships = await membershipResponse.json();
    const role = Array.isArray(memberships) && memberships[0] ? memberships[0].role : null;
    if (!["founder", "admin", "manager"].includes(role)) {
      return json({ error: "Only authorised SURAKSHA workspace managers can use this AI test." }, 403);
    }

    const rawBody = await request.text();
    if (rawBody.length > 6000) return json({ error: "Request is too large." }, 413);
    let body;
    try { body = JSON.parse(rawBody); } catch { return json({ error: "Invalid JSON request." }, 400); }
    const prompt = String(body.prompt || "").trim();
    if (!prompt || prompt.length > 3000) {
      return json({ error: "Enter a prompt of 1–3,000 characters." }, 400);
    }

    const geminiResponse = await fetch(
      "https://generativelanguage.googleapis.com/v1beta/models/gemini-3.8-flash:generateContent",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-goog-api-key": env.GEMINI_API_KEY
        },
        body: JSON.stringify({
          systemInstruction: {
            parts: [{
              text: "You are SURAKSHA JARVIS, an AI assistant for Suraksha Skills and Management Services and SURAKSHA IT STATION. Help with planning, research, drafting and analysis. Do not claim to have executed external actions. You cannot publish, send messages, spend money, make payments, sign contracts, change records or execute business tasks. All consequential external actions require explicit founder approval. Be clear about uncertainty and never invent facts."
            }]
          },
          contents: [{ role: "user", parts: [{ text: prompt }] }],
          generationConfig: { temperature: 0.35, maxOutputTokens: 512 }
        })
      }
    );

    if (!geminiResponse.ok) {
      const status = geminiResponse.status;
      console.error("Gemini API request failed with status", status);
      if (status === 401 || status === 403) return json({ error: "Gemini rejected the API key. Check the Cloudflare GEMINI_API_KEY secret." }, 502);
      if (status === 429) return json({ error: "Gemini quota or rate limit reached. Try again later or review your AI Studio usage." }, 429);
      return json({ error: "Gemini could not complete the request. Please try again." }, 502);
    }

    const result = await geminiResponse.json();
    const text = (result.candidates?.[0]?.content?.parts || [])
      .map(part => part.text || "")
      .join("")
      .trim();
    if (!text) return json({ error: "Gemini returned no text. Try a different prompt." }, 502);
    return json({ ok: true, model: "gemini-3.8-flash", text });
  } catch (error) {
    console.error("JARVIS Gemini function error", error);
    return json({ error: "The AI service is temporarily unavailable." }, 502);
  }
}

export async function onRequest({ request }) {
  if (request.method === "OPTIONS") return new Response(null, {
    status: 204,
    headers: { "Allow": "POST, OPTIONS", "Cache-Control": "no-store" }
  });
  return json({ error: "Method not allowed." }, 405);
}
