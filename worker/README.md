# JARVIS local Hermes worker — setup and safety

## What this component does

The Python worker runs on the founder's Windows computer and makes outbound HTTPS
requests to the existing Cloudflare Pages site. It polls only child tasks assigned
to the Hermes orchestrator, calls the Hermes API on loopback, and posts draft
results back through two narrowly scoped Supabase RPC functions.

Network direction:

`Windows worker → HTTPS Cloudflare Pages bridge → Supabase worker RPCs`

`Windows worker → http://127.0.0.1:8642/v1/chat/completions`

The Hermes API remains loopback-only. Neither the Hermes API key nor the worker
token is placed in browser JavaScript or committed to Git.

## Security design

The Cloudflare bridge does **not** use the Supabase service-role key. It calls
only `jarvis_worker_claim` and `jarvis_worker_complete` using the project's
publishable key. These database functions are SECURITY DEFINER, hard-scoped to
the existing organisation, and validate a high-entropy worker token against a
SHA-256 digest held in a private schema. The raw token is not stored in Supabase.
The functions atomically claim and complete tasks, and cannot run arbitrary SQL.

The two RPCs are executable by the Supabase `anon` role because the local worker
has no Supabase user session. Their only authority is the token-checked,
organisation-scoped function body. The credential table and private schema have
no grants to `anon` or `authenticated`.

## Required secrets (not configured by this code change)

Cloudflare Pages environment secret:

- `JARVIS_WORKER_TOKEN`: a new random high-entropy token used only by the local
  worker and the scoped Supabase RPCs.

Local file `worker/.env` (never commit):

- `JARVIS_BRIDGE_URL`: existing Cloudflare Pages origin.
- `JARVIS_BRIDGE_TOKEN`: same random worker token as the Cloudflare secret.
- `HERMES_API_BASE`: `http://127.0.0.1:8642`.
- `HERMES_API_KEY`: local Hermes API server key.
- `HERMES_MODEL`: model name accepted by the local Hermes OpenAI-compatible API.

Do not reuse the Hermes API key as the bridge token. Do not send the Hermes API
key to Cloudflare. Do not paste either secret into chat or GitHub.

## One-time database credential registration

After reviewing and separately approving the migration, generate a fresh random
token locally (at least 32 random bytes). Configure the same value as the
Cloudflare Pages secret `JARVIS_WORKER_TOKEN` and local `JARVIS_BRIDGE_TOKEN`.
Then, in the Supabase SQL editor, run the following statement after replacing
the placeholder locally. Never put the raw token in a migration or commit:

```sql
INSERT INTO jarvis_private.worker_credentials (org_id, token_hash, active)
VALUES (
  '52b5e9bc-0243-468c-85cd-0a03f4952276',
  extensions.digest(convert_to('PASTE_TOKEN_LOCALLY_HERE', 'UTF8'), 'sha256'),
  true
)
ON CONFLICT (org_id) DO UPDATE
SET token_hash = EXCLUDED.token_hash, active = true, rotated_at = now();
```

Do not send the token to ChatGPT, GitHub, or another person. Rotate by replacing
the Cloudflare secret, local token and stored digest together. Deactivate by
setting the credential row's `active` field to false.

## Windows setup (only after migration and secrets are separately approved)

1. Install Python 3.10 or later if not already installed.
2. Open PowerShell in the repository's `worker` folder.
3. Copy `.env.example` to `.env`.
4. Edit `.env` locally and enter the required values. Never share the file.
5. Confirm the Hermes API is listening only on `127.0.0.1:8642`.
6. Start the worker manually with `py -3 .\\jarvis_worker.py`.
7. Stop it with Ctrl+C. It is not installed as a Windows service or scheduled task.

## Current implementation boundaries

- The worker has no browser, terminal, filesystem, payment, publishing or email
  tools. It sends only bounded task text to Hermes chat completions.
- Generated outputs are drafts; the worker cannot approve external actions.
- Claims and completion are atomic database transactions. Expired leases are
  recovered with a bounded three-attempt limit.
- Only AI employee records with status `active` are eligible. Existing records
  currently marked `planned` are not activated by this code.
- The bridge requires the delegation migration and token digest registration.
- Do not enable the worker until migration review, secret configuration,
  security review and smoke tests have been completed.

## Required pre-activation tests

- Unauthenticated bridge request returns 401.
- Browser-origin request is rejected.
- Wrong worker token returns 401/403 and cannot claim or complete work.
- Worker receives no parent task, non-Hermes task, inactive employee task, or
  cross-organisation task.
- Two workers cannot claim the same queued delegation.
- Child completion updates only the matching running child and delegation.
- Failed Hermes calls are recorded without exposing secrets.
- A parent/child cross-organisation insert is rejected by the database trigger.
