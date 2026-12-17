# SURAKSHA JARVIS — Intelligence, Security and Delegation Implementation

## Delivery boundary

This work is being developed on `feat/jarvis-intelligence-security-delegation`.
It does not alter `main`, production Cloudflare Pages, the live Supabase database,
Cashfree routes, Academy pages, or the existing DURGA task board.

The SQL in `migrations/202612170001_jarvis_delegation_foundation.sql` is a
reviewable proposal only. It has not been applied to Supabase.

## Architecture

- DURGA is the founder-facing executive interface.
- Hermes is the single top-level execution/delegation orchestrator.
- OpenAI, Gemini and Claude are specialist model providers behind a provider-neutral
  adapter boundary. A provider is unavailable until its server-side credential and
  configuration are present.
- A local Windows worker may poll a narrowly scoped Cloudflare/Supabase queue and
  call Hermes only on `127.0.0.1:8642`. The Hermes API key must never be sent to
  the browser or stored in Cloudflare.
- Cloudflare Pages Functions authenticate users and enforce organisation roles.
  Supabase remains the source of truth for organisation membership, tasks,
  delegation records, approvals and audit data.
- The existing D1-backed DURGA task board remains separate from Supabase
  `agent_tasks`; neither is silently migrated or replaced.

## Delegation contract

1. A founder/admin/manager creates a top-level task.
2. Hermes selects one of the existing 16 AI employee roles and creates bounded
   child tasks with organisation-scoped idempotency keys.
3. Each child has one owner, one provider selection, a maximum delegation depth,
   bounded retries and a lease expiry.
4. Child outputs are saved as drafts and consolidated into the parent task.
5. The parent remains in review until an authorised human accepts the result.
6. Provider failure, timeout or unavailable credentials produce a safe failure
   state; no provider may silently switch to an unapproved paid service.

The current employee records remain `planned`. This implementation does not
activate them or change their approval flags.

## Approval boundary

Founder approval remains mandatory before external email/messages, publishing,
payments or spending, contracts, financial commitments, production deployments,
security/permission changes, destructive data operations, or sensitive data export.
Internal research, planning, draft generation and bounded task delegation may run
within assigned permissions.

## Market Intelligence page

The first release is a secure workspace shell for research briefs, source records,
competitor observations, opportunity assessments and dated analysis. It must label
data as live, imported, manually entered or AI-generated. No live market feed is
claimed until a provider is connected and verified.

## Cybersecurity Centre page

The first release is a secure workspace shell for security posture checks,
incident records, findings, remediation ownership and review history. It does not
claim to scan infrastructure or monitor continuously until a scanner or telemetry
source is explicitly integrated and tested.

## Verification gates before production

- Validate RLS for founder, admin, manager, staff and cross-organisation users.
- Verify approval writes are restricted to authorised roles and recorded with
  actor, timestamp and decision note.
- Test task claim races, idempotency, lease expiry, retry caps and child failure.
- Test provider timeouts and missing credentials without leaking secrets.
- Verify local worker authentication and loopback-only Hermes access.
- Run security review and regression tests for Academy, Cashfree, website and
  existing JARVIS console.
- Apply the migration only after reviewing the SQL and confirming the production
  backup/recovery procedure.
- Merge and deploy only after a separate explicit approval.

## Known audit findings

- The current executor writes `running` and `failed`, while the live
  `agent_tasks_status_check` constraint does not yet allow those values.
- The approvals table has operator-scoped RLS, but the current browser UI performs
  direct table updates. This must be reviewed and replaced with a server-side
  decision endpoint plus audit evidence before external-action approvals are used.
- Supabase reports leaked-password protection disabled. Enablement is a separate
  authentication setting and is not changed by this branch.
- Supabase reports overlapping permissive SELECT policies on several tables.
  Review them for performance and least privilege; do not remove policies blindly.


## Hermes bridge implementation slice

The branch now includes:

- `POST /api/jarvis/delegate`: authenticated founder/admin/manager endpoint that
  creates an organisation-scoped child task and a Hermes delegation record.
- `GET /api/jarvis/bridge`: worker-token-only poll endpoint. It rejects browser
  Origin requests and returns only queued Hermes child tasks in the configured
  organisation.
- `POST /api/jarvis/bridge`: worker-token-only completion endpoint that stores
  draft output or a bounded failure result.
- `worker/jarvis_worker.py`: outbound-only Python worker using the local Hermes
  OpenAI-compatible chat-completions endpoint on loopback.
- `jarvis-admin/delegation.html`: authenticated UI to select a parent task and
  existing AI employee and create a child task.
- Five-minute child-task leases and bounded stale-lease recovery up to three
  attempts.

The bridge no longer uses the Supabase service-role key. It calls only two
narrowly scoped Postgres RPCs using the project's publishable key:
`jarvis_worker_claim` and `jarvis_worker_complete`. Both functions validate a
high-entropy worker token against a SHA-256 digest in a private schema, are
hard-scoped to the configured organisation, and perform claim/completion
atomically. The raw worker token is stored only as a Cloudflare secret and in
the local worker's ignored `.env`; Supabase stores only its digest. RPC execution
is granted to `anon` solely because the worker has no Supabase user session;
the RPCs expose no general table access or arbitrary SQL. Only AI employees
whose status is explicitly `active` can receive tasks. The migration and
credential registration are still pending review and explicit approval.

### Current status

The code is committed to the development branch only. It has not been deployed.
The migration has not been applied. Cloudflare secrets have not been created.
The local worker has not been started or installed as a service. No AI employee
has been activated and no provider key has been added.
