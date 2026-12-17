const json = (data, status = 200) => new Response(JSON.stringify(data), {
  status,
  headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" }
});

export async function onRequestGet({ env }) {
  const mode = env.CASHFREE_ENV === "production" ? "production" : "sandbox";
  const clientId = mode === "production" ? env.CASHFREE_PROD_CLIENT_ID : env.CASHFREE_CLIENT_ID;
  const clientSecret = mode === "production" ? env.CASHFREE_PROD_CLIENT_SECRET : env.CASHFREE_CLIENT_SECRET;
  return json({
    provider: "Cashfree",
    mode,
    configured: Boolean(clientId && clientSecret),
    checkoutAvailable: Boolean(clientId && clientSecret)
  });
}
