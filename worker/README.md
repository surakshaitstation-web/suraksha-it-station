# JARVIS local Hermes worker — setup and safety

## What this component does

The Python worker runs on the founder's Windows computer and makes outbound HTTPS
requests to the existing Cloudflare Pages site. It polls only child tasks assigned
to the Hermes orchestrator, calls the Hermes API on loopback, and posts the
draft result back to the authenticated bridge.

Network direction:

`Windows worker → HTTPS Cloudflare Pages bridge → Supabase`

`Windows worker → http://127.0.0.1:8642/v1/chat/completions`

The Hermes API remains loopback-only. Neither the Hermes API key nor the worker
token is placed in browser JavaScript or committed to Git.

## Required secrets (not configured by this code change)

Cloudflare Pages environment secrets, Production and Preview as appropriate:

- `JARVIS_WORKER_TOKEN`: a new random high-entropy token used only by the local
  worker to authenticate to the bridge.
- `SUPABASE_SERVICE_ROLE_KEY`: Supabase service-role secret used only inside the
  server-side Cloudflare Function to access the narrowly scoped worker queue.

The service-role key bypasses Supabase RLS. The bridge therefore hardcodes the
existing organisation ID, accepts only a narrow poll/complete contract, only
returns Hermes child tasks, and never exposes database credentials or arbitrary
SQL. This is a high-privilege integration and must receive an independent security
review before configuring or deploying it. Prefer replacing the service-role
access with a dedicated least-privilege Supabase worker function/credential if
the deployment supports it.

Local file `worker/.env` (never commit):

- `JARVIS_BRIDGE_URL`: existing Cloudflare Pages origin.
- `JARVIS_BRIDGE_TOKEN`: same random worker token as the Cloudflare secret.
- `HERMES_API_BASE`: `http://127.0.0.1:8642`.
- `HERMES_API_KEY`: local Hermes API server key.
- `HERMES_MODEL`: model name accepted by the local Hermes OpenAI-compatible API.

Do not reuse the Hermes API key as the bridge token. Do not send the Hermes API
key to Cloudflare. Do not paste either secret into chat or GitHub.

## Windows setup (after the migration and bridge secrets are separately approved)

1. Install Python 3.10 or later if not already installed.
2. Open PowerShell in the repository's `worker` folder.
3. Copy `.env.example` to `.env`.
4. Edit `.env` locally and enter the required values. Never share the file.
5. Confirm the Hermes API is listening only on `127.0.0.1:8642`.
6. Start the worker manually with `py -3 .\jarvis_worker.py`.
7. Stop it with Ctrl+C. It is not installed as a Windows service or scheduled task.

## Current implementation boundaries

- The worker has no browser, terminal, filesystem, payment, publishing or email
  tools. It sends only bounded task text to Hermes chat completions.
- Generated outputs are drafts; the worker cannot approve external actions.
- A failed task is recorded as failed. Automatic retry/backoff and stale lease
  recovery are not yet enabled.
- The current bridge needs the delegation migration to be applied before use.
- The Cloudflare bridge needs both secrets configured before it can serve requests.
- Do not enable the worker until the migration, server-side secret configuration,
  access review and smoke tests have been completed.

## Required pre-activation tests

- Unauthenticated bridge request returns 401.
- Browser-origin request is rejected.
- Wrong worker token returns 401.
- Worker receives no parent task, non-Hermes task, or cross-organisation task.
- Two workers cannot claim the same queued delegation.
- Child completion updates only the matching running child and delegation.
- Failed Hermes calls are recorded without exposing secrets.
- A parent/child cross-organisation insert is rejected by the database trigger.
