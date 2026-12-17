# SURAKSHA JARVIS — Activation Readiness Audit

Audit date: 2026-12-17
Target: existing SURAKSHA IT STATION repository and Supabase project
Branch: feat/jarvis-intelligence-security-delegation
Scope: read-only production verification and staged implementation plan

## Executive decision

Proceed with a cloud-operated architecture, but do not activate production task execution yet. The existing Windows PC has 3.77 GB RAM, an Intel i3-1005G1 (2 cores / 4 logical processors), and Intel UHD integrated graphics reporting 1 GB. It is not an appropriate always-on host for the production AI inference service. Keep it as an operator console and emergency local control point.

Use one central Hermes orchestrator with provider adapters, rather than separate model servers for each of the 16 employee roles. Run the orchestrator/worker on an always-on cloud runtime only after the provider, hosting cost, and secrets are explicitly approved. Use Supabase as the system of record and Cloudflare for public APIs and durable asynchronous orchestration where supported.

## Verified live state

- Supabase project `suraksha-jarvis-ai` (`fdydvukyarrnrojpcyum`) reports `ACTIVE_HEALTHY`, region `ap-south-1`, PostgreSQL 17.12.
- Supabase Edge Functions listing is empty.
- Live database has one organisation, 16 AI employee records, 0 active employees, 16 planned employees, 4 queued top-level tasks, 0 delegation rows, and 0 worker credential rows.
- The migration's hard-coded organisation UUID exists and owns the 16 employee records and four queued tasks.
- `public.agent_tasks` and `public.agent_task_delegations` have RLS enabled. `jarvis_private.worker_credentials` currently has RLS disabled; its table grants observed in the audit were postgres-only.
- Live public RPC functions exist: `jarvis_worker_claim(text)` and `jarvis_worker_complete(text, uuid, text, text, text, text)`. They are SECURITY INVOKER wrappers. Their internal counterparts are SECURITY DEFINER functions in `jarvis_private`.
- Both public RPCs currently have EXECUTE grants to `anon`, `postgres`, and `service_role`; internal functions have EXECUTE grants to `anon` and `postgres`. The worker bridge authenticates a high-entropy bearer token before calling the RPCs, and the database functions compare its digest to a private credential record. This is a sensitive design that needs independent penetration-style tests and review of schema exposure/grants before enabling any worker.
- The branch migration file `migrations/202612170001_jarvis_delegation_foundation.sql` exists. A lookup for migration versions `202612170001` and `202612140001` returned no rows in `supabase_migrations.schema_migrations`, even though delegation tables and related task columns exist in the live schema. This indicates schema/migration-history drift or a differently named migration record; reconcile before applying any migration. Do not reapply blindly.
- Supabase security advisor currently reports leaked-password protection disabled.
- Supabase performance advisor reports 21 unindexed foreign keys, 46 unused indexes, and 16 multiple-permissive-policy findings. These are review items, not permission to make broad changes.
- Existing branch worker code polls Cloudflare Pages `/api/jarvis/bridge` and calls the Hermes OpenAI-compatible endpoint. It is configured with a default model value that must be explicitly aligned with the local Hermes API model alias `hermes-agent`.
- Existing bridge source rejects browser-origin requests, validates a bearer token, limits completion payloads, and calls only claim/complete RPCs. Existing worker system prompt is draft-only and forbids external actions.
- The existing branch design documentation says migration not applied, Cloudflare secrets not created, local worker not started, and no employees activated. Those statements must be reconciled against current live schema and current Cloudflare state.
- Cloudflare Pages secrets, project configuration, production deployment state, and billing could not be independently verified through the connected tools in this audit. Do not infer their status.

## Provider and compute finding

The configured DeepSeek model returned HTTP 402 Insufficient Balance through the running local Hermes gateway. This proves the local gateway/API path accepted the request and forwarded it to DeepSeek; it does not prove successful model inference. Gemini previously hit its free-tier quota. The local PC is not a viable production inference host.

Before choosing a hosted provider, compare subscription entitlements, model availability, tool/function calling compatibility, rate limits, data handling, and monthly spend caps. No provider subscription, API credits, VPS, or other paid service is approved by this audit.

## Required architecture

1. Existing Cloudflare Pages site remains the public web and control-plane entry point.
2. Supabase Auth, RLS, database and audit records remain the identity and system-of-record layer.
3. A durable queue/workflow layer dispatches work asynchronously; browser requests must not be responsible for long-running tasks.
4. One cloud-hosted Hermes orchestrator/worker handles task routing and bounded delegation.
5. Provider adapters select models per task class with an explicit allowlist, fallback only to pre-approved providers, timeouts, bounded retries, and cost ceilings.
6. Six initial departments (Executive Orchestration, Research & Intelligence, Marketing & Growth, Business Development, Technology & Production, Operations & Finance) map to the existing 16 employee records. Department mapping is configuration, not 16 independent model installations.
7. All external actions remain approval-gated. Since the founder selected approval for all external actions, default every outbound operation (email, messages, publishing, advertising spend, customer commitments, purchases, payments, contracts, production changes, data exports) to blocked pending a recorded founder approval. Internal drafts/research may run within least-privilege permissions.
8. Keep Windows as the operator console, not the production worker host.

## Staged implementation and gates

### Stage 0 — Audit and reconcile (current)
- Preserve production and existing website/Academy/payment routes.
- Reconcile live database schema against migration history and branch migrations.
- Inspect all RLS policies, RPC definitions, grants, schema exposure, trigger/function search paths, approval endpoint, and task lifecycle constraints.
- Verify Cloudflare Pages project/branch/secrets and existing deployed commit through an authorised Cloudflare account connection or dashboard review.
- Establish backup/recovery evidence before any database write.

### Stage 1 — Safe provider and runtime proof
- Select a provider only after the founder approves its terms and any cost.
- Test a minimal completion through the target Hermes gateway.
- Create a preview/staging cloud runtime only after the founder approves the exact provider, hosting plan, region, and maximum recurring spend.
- Keep all secrets in provider secret stores; never put Hermes API credentials in browser code or Supabase rows.
- No production worker polling.

### Stage 2 — Security and reliability hardening
- Resolve migration-history drift without blindly reapplying existing DDL.
- Review whether the private schema should be exposed at all; ensure internal SECURITY DEFINER functions are not directly reachable through PostgREST.
- Review RPC grants and the token validation path, including token rotation, rate limits, replay resistance, and timing-safe comparisons.
- Add tests for missing/wrong tokens, browser Origin, cross-org isolation, inactive employees, duplicate claims, concurrent claims, expired leases, retry exhaustion, and forged completion.
- Ensure all external actions are denied by default and require a founder approval record and audit event.
- Test the approval API; do not rely on direct browser updates to approval rows.

### Stage 3 — Preview worker vertical slice
- Use one designated test employee and a synthetic internal task, not the four existing production queue entries.
- Claim one child task, produce a draft, persist it, and verify audit/status transitions.
- Confirm provider failure does not silently fall back to an unapproved paid provider.
- Verify cancellation, restart recovery, bounded retries and idempotency.

### Stage 4 — Department activation
- Map the 16 existing employees into six departments.
- Activate only after per-role permissions, model routing, budget ceilings, and acceptance tests pass.
- Start with internal research, planning and draft generation.
- Keep all external actions approval-gated.

### Stage 5 — Business operations rollout
- Enable customer research, lead qualification, proposal drafts, website/app delivery drafts, marketing plans and revenue reporting.
- Integrate CRM, social publishing, email, payment and advertising systems one at a time with explicit approval gates.
- Monitor cost, task success, human review backlog, lead conversion and revenue outcomes.

## Explicit non-actions

This audit did not:
- apply or alter any Supabase migration or table;
- change RLS, grants, policies, functions, or Auth settings;
- create or rotate any secrets or credentials;
- configure a provider key;
- buy credits, subscriptions, VPS hosting, or other paid services;
- deploy Cloudflare Pages, Workers, Queues or Workflows;
- merge a branch or change production code;
- activate employees, create delegations, or process queued tasks;
- send messages, publish content, spend money, or make external commitments.

## Immediate next blockers

1. A usable, explicitly approved hosted model/provider with verified balance/quota.
2. An approved always-on runtime and maximum monthly budget. The lowest-cost design may use a managed container/worker platform, but a continuously running Hermes process is not assumed to be free.
3. Read access to the Cloudflare Pages project and environment configuration to verify existing production state and secrets without revealing their values.
4. A reviewed migration reconciliation and security test plan before production task execution.
