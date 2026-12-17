# Cashfree Payments — Suraksha IT Station

This site uses Cashfree hosted checkout with Cloudflare Pages Functions. The browser never receives the Cashfree client secret.

## 1. Configure Cloudflare Pages

In Cloudflare Dashboard, open **Workers & Pages → surakshitstation → Settings → Variables and Secrets**. Add these as **encrypted secrets**:

- `CASHFREE_CLIENT_ID`: your Cashfree App ID / Client ID
- `CASHFREE_CLIENT_SECRET`: your Cashfree secret key

Add this regular variable:

- `CASHFREE_ENV`: keep `sandbox` while testing; change to `production` only after live testing is approved.

For production credentials, add these separate encrypted secrets:

- `CASHFREE_PROD_CLIENT_ID`: your live Cashfree App ID / Client ID
- `CASHFREE_PROD_CLIENT_SECRET`: your live Cashfree Secret Key

Keep the existing `CASHFREE_CLIENT_ID` and `CASHFREE_CLIENT_SECRET` as sandbox credentials. The server selects the matching pair from `CASHFREE_ENV`; never place either secret in browser code.

Set the variables for the correct environment (Preview and Production as needed), then redeploy the Pages project.

## 2. Cashfree dashboard

In Cashfree merchant dashboard, enable/complete website verification and payment gateway activation. Configure the webhook URL:

`https://surakshitstation.pages.dev/checkout/webhook`

Subscribe to payment success and failure events as offered in your Cashfree dashboard. The webhook endpoint verifies Cashfree's HMAC signature. The website independently fetches the order status from Cashfree before showing a successful payment.

## 3. Test in sandbox

1. Set `CASHFREE_ENV=sandbox` and use sandbox App ID and secret.
2. Redeploy.
3. Make a small test payment using Cashfree's current sandbox test instruments.
4. Confirm the return page reports **Payment successful** only when Cashfree reports `PAID`.
5. Check the order in the Cashfree sandbox dashboard.

Do not test with real customer funds while in sandbox.

## 4. Go live

After Cashfree approves the merchant account and provides live credentials, add the two `CASHFREE_PROD_*` secrets above, verify both names and encrypted values in Cloudflare, then obtain Founder approval before changing `CASHFREE_ENV` to `production`. Redeploy and verify a low-value live transaction before accepting customer payments.

## Routes

- `POST /checkout/create-order`: validates customer details and amount, then creates a Cashfree order.
- `GET /checkout/payment-status?order_id=...`: fetches authoritative order status from Cashfree.
- `POST /checkout/webhook`: validates the webhook signature and acknowledges the event.

The checkout form permits payments from ₹1 to ₹1,00,000 for an agreed service/invoice. Adjust the server-side cap in `functions/checkout/create-order.js` if your approved business use case needs a different limit. The amount is supplied by the payer; reconcile it against your quotation/invoice before delivering paid services.
