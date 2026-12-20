# SURAKSHA JARVIS — Readiness and Security Audit (21 Dec 2026)

## Scope and evidence

This is a read-only snapshot of the connected GitHub repository and Supabase project, plus a code-level review of the JARVIS endpoints and console. It is not a penetration test and does not prove Cloudflare secrets, local Windows services, or authenticated user flows are configured.

- GitHub repository: `surakshaitstation-web/suraksha-it-station`
- Production branch inspected: `main`
- Supabase project: `suraksha-jarvis-ai` (`fdydvukyarrnrojpcyum`), region `ap-south-1`
- Supabase database reported `ACTIVE_HEALTHY`, PostgreSQL 17.12.
- Supabase security, performance and health checks all returned complete.

## Verified live database state

Read-only aggregate queries returned:

- 16 AI employee records, all `planned`; none are `active`.
- 4 top-level/queued tasks.
- No rows were returned for delegation records, worker credentials or approvals.
- The task status constraint currently allows `queued`, `running`, `failed`, `in_progress`, `review`, `blocked`, `completed` and `cancelled`.

Consequences:

- The Hermes worker cannot claim delegated work until at least one AI employee is explicitly activated and a valid worker credential is registered.
- The local worker also requires the Windows machine, Hermes gateway and `worker/.env` to be running. Shutting down the PC stops that local worker.
- The existing Gemini top-level executor is a synchronous browser-triggered request; it is not a durable always-on queue consumer.

## Code-level issues found and addressed in this branch

### 1. Founder approvals were writable directly from the browser

The JARVIS console previously called `client.from("approvals").update(...)` directly. This bypassed the stronger founder-only check implemented in `POST /api/jarvis/approval`.

Correction:
- Approval decisions now call the existing server endpoint with the current Supabase access token.
- The UI displays decision controls only to the designated `founder` role.
- An optional decision note is passed to the endpoint.
- The endpoint verifies the founder role and updates only an approval still in `pending` state.

This does not activate any external action adapter. Approvals are recorded decisions only; publishing, spending, payments and outbound communications remain disabled unless separately implemented and approved.

### 2. Delegation UI offered inactive employee records

The worker-claim RPC intentionally selects only employees whose status is `active`, but the delegation UI listed all 16 planned employees and the API did not reject inactive employees. This could create child tasks that would remain unclaimable.

Correction:
- The delegation API now returns HTTP 409 unless the selected employee is explicitly `active`.
- The UI lists only active employees and disables task creation when no active employee is available.
- No employee has been activated by this change.

## Supabase advisor findings

The current advisor snapshot reported:

| Finding | Count / status | Handling |
|---|---:|---|
| Leaked Password Protection disabled | 1 warning | Requires a Supabase Auth security-setting change; not changed in this code-only branch. |
| RLS auth-function init-plan warnings | 8 | Performance optimisation candidate; policy expressions must be reviewed and tested before migration. |
| Multiple permissive policies | 16 | Review for intended OR semantics and access scope; do not consolidate blindly. |
| Unindexed foreign keys | 22 | Performance candidate; confirm workload and add indexes through reviewed migrations. |
| Unused indexes | 50 | Do not drop solely on an early usage snapshot; check production workload and retention window. |
| RLS enabled with no policy on `jarvis_private.worker_credentials` | 1 informational finding | Private-schema isolation may be intentional; verify schema exposure and grants before changing. |

Supabase documentation explains that multiple permissive policies compose with OR semantics and can broaden access, and that wrapping stable auth helper calls as `(select auth.uid())` can avoid per-row re-evaluation:
- https://supabase.com/docs/guides/observability/advisors?queryGroups=lint&lint=0006_multiple_permissive_policies
- https://supabase.com/docs/guides/observability/advisors?queryGroups=lint&lint=0003_auth_rls_initplan

No production RLS policy, Auth setting, database index or credential was changed during this audit.

## Migration-history reconciliation

The live Supabase migration history reports a migration named `jarvis_delegation_foundation` at version `20261217074159`. The current `main` tree contains `migrations/20261217100000_jarvis_delegation_foundation.sql`; an older development branch contains another timestamped copy.

The live database also contains the worker RPCs and delegation tables. The previous documentation incorrectly stated that the migration had not been applied. Do not reapply, rename or reset this migration until the remote schema/function definitions and canonical migration contents have been compared and the history reconciled.

The previous statement that the task status constraint did not permit `running` and `failed` is also stale; the current database constraint does permit both.

## Branch and integration status

- `feat/jarvis-intelligence-security-delegation` is diverged from `main` (34 commits ahead and 472 behind at audit time).
- `feat/jarvis-autonomous-task-execution` is diverged from `main` (7 commits ahead and 475 behind at audit time).
- Do not merge either branch wholesale. The relevant implementation files already exist in `main`; selectively reconcile only changes proven missing after a file-by-file review.
- Claude Desktop and OpenCode are not exposed as execution tools in this ChatGPT session. Their local processes cannot be assumed to run when the PC is shut down.

## Remaining work — ordered

### P0 — security and reliability
1. Complete review of the founder approval endpoint and its database audit trail; test founder, manager, unauthenticated and cross-organisation cases.
2. Verify Cloudflare production secrets by name and presence without displaying values: `GEMINI_API_KEY`, `JARVIS_WORKER_TOKEN`, `SUPABASE` configuration, and any local-worker credentials. Do not add or rotate secrets without explicit setup and access.
3. Verify the deployed Cloudflare Pages Functions match `main`, then test authenticated endpoints in a safe test account.
4. Reconcile remote Supabase migration history with version-controlled migrations; export a canonical schema snapshot before further DDL.
5. Decide how to enable Supabase leaked-password protection in Auth settings and confirm the impact before applying.
6. Add a durable cloud queue consumer or scheduled recovery process only after cost, runtime, authentication, retry and cancellation design are approved. A local Hermes worker cannot run with the PC shut down.

### P1 — JARVIS functionality
1. Add tests for authorization denial, cross-org denial, idempotency races, retry caps, stale leases, missing credentials and approval gating.
2. Add an append-only audit event for each approval decision if the existing schema does not already record it.
3. Implement bounded multi-provider adapters for Gemini, Claude and OpenAI-compatible providers; each provider remains unavailable until server-side credentials are configured.
4. Add parent-task aggregation and clear parent states for child completion/failure.
5. Add task progress, timeouts, retry/backoff and safe recovery for top-level Gemini tasks.

### P2 — product completion
1. Audit all Online Academy routes, lessons, admissions, career pages and student flows.
2. Verify Cashfree sandbox checkout, webhook signature handling, idempotency and payment status reconciliation.
3. Verify Advertiser registration, five-free-publication rules, creative uploads, moderation and publisher workflow.
4. Verify Local Business Connect map search and enquiry handling.
5. Verify Market Watch and NIFTY data sources, timestamps, disclosures and fallbacks.
6. Run accessibility, SEO, performance, mobile and security regression checks across every public and private route.

## Payment and AdReach readiness notes

A code-only review of the Cashfree flow found:

- Cashfree client secrets are read from Cloudflare environment bindings, not browser code.
- The webhook verifies the HMAC signature and acknowledges the event. The customer return page separately queries Cashfree's order API before displaying a successful status.
- The public order-creation endpoint accepts the amount supplied by the browser (bounded to ₹1–₹1,00,000) and does not verify it against a server-side quotation, invoice or subscription record.
- The payment page tells customers to match the amount against an agreed quotation/invoice, but that is a user declaration rather than an enforceable server-side check.
- The API currently uses a fresh idempotency key and a fresh order ID per request. Duplicate submissions can therefore create multiple payment orders if the client retries or a user double-submits.
- Cloudflare Cashfree secret presence and the selected environment were not inspected, and no payment was initiated.

**Production gate:** Keep live payments disabled until order creation is tied to a server-side invoice/quote record with an authoritative amount, currency, customer and status; add idempotency/replay protection; confirm refund/cancellation handling; and complete sandbox end-to-end tests. Do not change `CASHFREE_ENV` to production without a separate explicit approval and merchant readiness confirmation.

The AdReach SQL includes role-gated moderation and trial-submission guards. The advisor's multiple-permissive-policy warnings include AdReach tables; these policies should be tested for the intended owner/admin OR semantics before consolidation. No AdReach policy or campaign data was changed.

## Change boundary

This audit and its code corrections are prepared on a feature branch for review. No production database, Cloudflare secret, billing, payment, external communication, employee activation or public campaign was changed. Production merge/deployment remains a separate review gate.
