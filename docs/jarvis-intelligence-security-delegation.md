# SURAKSHA JARVIS — Intelligence, Security and Delegation

## Current implementation

The existing production repository contains the JARVIS task executor, founder approval endpoint, Hermes bridge, delegation endpoint, worker implementation and founder console. This document describes the current architecture; it is not a claim that all services are configured or running.

- DURGA is the founder-facing executive interface.
- Hermes is the intended top-level execution/delegation orchestrator.
- Gemini currently powers the synchronous top-level task executor.
- A local Windows worker can call the Hermes OpenAI-compatible API on loopback at `127.0.0.1:8642`.
- Cloudflare Pages Functions authenticate workspace users and enforce organisation roles.
- Supabase is the source of truth for organisation membership, tasks, delegation records, approvals and related business data.
- The existing D1-backed DURGA task board remains separate from Supabase `agent_tasks`; neither is silently migrated or replaced.

## Delegation contract

1. A founder/admin/manager creates a top-level task.
2. An authorised operator creates a child task for an existing AI employee.
3. Only employees whose database status is explicitly `active` can receive work.
4. The worker polls the Cloudflare bridge using a high-entropy worker token.
5. Claim and completion are performed by narrowly scoped Postgres RPCs. The worker token is stored hashed in a private schema; the raw token belongs only in Cloudflare/local secret storage.
6. Each child has a bounded retry count and lease expiry. Expired leases are recovered by the claim routine.
7. Child outputs are drafts and require human review. The worker cannot publish, send communications, spend money, make payments, sign contracts or deploy software.

The current database snapshot shows 16 employee records, all `planned`, and no active worker credential rows. The delegation UI therefore remains disabled until an employee is explicitly activated and the worker credential/local worker setup is completed.

## Approval boundary

Founder approval is mandatory before external email/messages, publishing, payments or spending, contracts, financial commitments, production deployments, security/permission changes, destructive data operations or sensitive data export.

The server endpoint `POST /api/jarvis/approval` validates the designated founder role and updates only a pending approval. The operations console now calls this endpoint instead of writing approval decisions directly from browser JavaScript. The approval record stores decision actor, time and optional note. Verify whether a separate append-only audit event is required before enabling any external-action adapter.

## Provider availability

Gemini is the only provider currently wired to the top-level task execution endpoint. Claude and OpenAI-compatible providers are not automatically available merely because desktop apps or local accounts exist. Each provider requires an explicit server-side adapter, credential, model configuration, access controls, cost limits and tests. A provider must not silently switch to a paid service.

## Market Intelligence and Cybersecurity Centre

- Market Intelligence is a workspace shell for research briefs, source records, competitor observations, opportunity assessments and dated analysis. It must label data as live, imported, manually entered or AI-generated. No live feed is claimed until a provider is connected and verified.
- Cybersecurity Centre is a workspace shell for security posture checks, incident records, findings, remediation ownership and review history. It does not claim to scan infrastructure or monitor continuously until a scanner or telemetry source is explicitly integrated and tested.

## Operational limits

- The top-level Gemini executor is currently synchronous from the JARVIS browser console. It is not a durable background queue consumer.
- The Hermes worker is a local process and stops when its Windows computer or Hermes gateway stops.
- Cloudflare Pages Git integration can automatically deploy commits to configured branches and create preview deployments. Production deployment settings must be verified in the Cloudflare dashboard.
- ChatGPT cannot control Claude Desktop or OpenCode on a powered-off computer unless a separately configured cloud runner or agent endpoint exists.

## Production verification gates

- Test RLS for founder, admin, manager, staff and cross-organisation users.
- Test approval decisions for founder, manager, unauthenticated and cross-organisation requests.
- Test task claim races, idempotency, lease expiry, retry caps and child failure.
- Test provider timeouts and missing credentials without leaking secrets.
- Verify worker authentication and loopback-only Hermes access.
- Verify Cloudflare secrets by name/presence without exposing values.
- Reconcile the live Supabase migration history with version-controlled SQL before applying further migrations.
- Run regression tests for Academy, Cashfree, website and existing JARVIS routes.
- Merge and deploy only after review and explicit approval.

## Known Supabase advisor findings

The 21 Dec 2026 advisor snapshot reported leaked-password protection disabled, eight auth RLS init-plan findings, sixteen multiple-permissive-policy findings, twenty-two unindexed foreign keys and fifty unused indexes. These require careful review; do not drop policies or indexes based only on lint output. See `docs/jarvis-readiness-audit-20261221.md` for the evidence and remediation order.

## Migration history note

Supabase's live migration history reports `jarvis_delegation_foundation` at version `20261217074159`. The current `main` branch has a same-named SQL file with a different timestamp. The remote database contains the delegation tables and worker RPCs. Do not reapply or rename this migration until the remote schema and canonical SQL are compared.

## Change history

The initial design was developed on `feat/jarvis-intelligence-security-delegation`. That branch is now substantially behind and diverged from `main`; do not merge it wholesale. Relevant implementation files have since been incorporated into the main repository. The latest readiness snapshot is recorded in `docs/jarvis-readiness-audit-20261221.md`.
