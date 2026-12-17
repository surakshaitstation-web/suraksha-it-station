# SURAKSHA JARVIS — Zero-Spend Activation Plan

Decision recorded: 2026-12-17
Budget ceiling: ₹0 recurring and ₹0 one-time until founder changes this decision.
Authority: founder approval required for every external action and all paid services.

## Operating principle

Build and verify the control plane before paying for model inference or always-on compute. Reuse the existing SURAKSHA IT STATION Cloudflare Pages site, existing Supabase project, GitHub repository and local Hermes installation. Do not create a second website, database project, cloud runtime, or paid subscription.

## What can run at zero spend

- Existing Cloudflare Pages static site and lightweight Pages Functions within the account's actual Free-plan limits.
- Existing Supabase project and schema within the account's actual plan/quotas. Confirm the project's billing plan and current usage in the dashboard before assuming a quota.
- GitHub development branch and documentation.
- Local development, static checks, synthetic task lifecycle tests and security review.
- Task intake, prioritisation, validation, assignment planning, approval records, audit views and draft templates without paid model inference.
- Provider readiness checks that do not make billable model calls.
- A manually started local Hermes process only when a provider is confirmed to have free usable quota. No continuous polling and no paid fallback.

## What must remain disabled until free access is verified

- DeepSeek inference: the most recent request returned HTTP 402 Insufficient Balance.
- Gemini inference: prior account hit free-tier quota and transient 503 errors.
- Any provider fallback that could incur a charge.
- Always-on cloud containers, VPS, managed AI runtime or paid queue/workflow features.
- Paid connectors, paid research APIs, advertising spend, messaging credits and other third-party usage charges.

## Zero-spend technical shape

1. Keep the current Cloudflare Pages website as the UI and API boundary.
2. Keep Supabase as the system of record, subject to verification of current plan and usage.
3. Keep the existing Hermes local API on loopback for controlled tests only. The Hermes API key remains local and must never be exposed to browser code or Cloudflare.
4. Build a task controller that can validate, classify, queue, assign, and track tasks without calling an LLM.
5. Add a provider preflight that checks configured provider identity and readiness without printing credentials or initiating a paid completion.
6. If no approved free provider is ready, mark the task as waiting_for_free_provider (or an equivalent supported safe state) and retain it; do not repeatedly retry, switch providers, or spend.
7. Use synthetic tasks for testing. Do not claim or process the four existing queued production tasks during the test phase.
8. Run the local worker manually only for a synthetic task after all authentication and security tests pass. No startup service or continuous polling is enabled.

## External action policy

Every external action requires a specific founder approval before execution, including customer email/messages, publishing, social posts, advertising, purchases, payments, contracts, commitments, production deployments, permissions/security changes, and data exports. Default is deny. Draft creation and internal research may proceed within existing access permissions.

## Stages

### Z0 — Free-tier verification
- Confirm Cloudflare account plan, Pages Functions status, bindings and current usage.
- Confirm Supabase organisation plan, project billing status, current storage/egress/function usage, and inactivity pause state.
- Confirm GitHub development branch and repository protection rules.
- Confirm local Hermes gateway state and test the provider readiness path without exposing keys.
- Do not alter billing, secrets, production settings or database schema.

### Z1 — No-LLM control plane
- Implement and test input validation, task classification, idempotency design, status transitions, approval gate and audit event design.
- Add a simulation mode that never calls providers or external systems.
- Verify the JARVIS console can display task states and approval requirements.
- Use synthetic data only.

### Z2 — Free-provider qualification
- Check available free provider access, account quota, terms, rate limits and data handling.
- Run one small inference test only after verifying the call cannot incur charges and the user explicitly approves the provider.
- If no zero-cost inference is available, keep the system in no-LLM mode.

### Z3 — Controlled local worker test
- Reconcile live schema and migration history.
- Complete security tests for token handling, Origin rejection, cross-org isolation, employee activation, duplicate claims, claim races, leases, retries and completion forgery.
- Use one synthetic child task, manually start the worker, and stop it after the test.
- Do not enable automatic processing of existing queued tasks.

### Z4 — Limited operational activation
- Activate only approved employee roles for internal drafts/research.
- Keep all external actions blocked pending a separate founder approval record.
- Monitor usage and remain at ₹0. Stop if any service requests payment or could generate a bill.

### Z5 — Revenue-funded expansion
- Consider paid inference or always-on hosting only after actual revenue is earned and the founder approves a specific service and spend ceiling.

## Explicit restrictions

No paid service, API credits, subscription, cloud runtime, purchase, database migration, destructive change, production deployment, branch merge, external communication, publishing, payment, or customer commitment is authorised by this plan.

No claim of zero cost should be made until the provider/account dashboards confirm the applicable free plan and no billable add-ons are active. Free plans may pause, throttle, or reject workloads when limits are reached.
