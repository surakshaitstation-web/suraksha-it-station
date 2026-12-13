# SURAKSHA JARVIS — Autonomous task execution (Phase 3)

## What changed

The existing authenticated JARVIS Operations Console now submits newly created tasks to a server-side Cloudflare Pages Function at `POST /api/jarvis/execute`.

The function:
1. Verifies the Supabase access token against Auth and checks the user's SURAKSHA organisation membership and role.
2. Loads the queued task and its assigned AI employee from the existing `agent_tasks` and `ai_agents` tables.
3. Claims the task with a conditional status update so two browser requests cannot normally execute the same queued task.
4. Sends the task instructions and employee role context to Gemini using the server-side `GEMINI_API_KEY` secret.
5. Saves the generated draft, model, attempt count, timestamps and execution metadata to `agent_tasks`.
6. Marks failures as `failed`, records a safe error message and exposes a retry action in the console.

The existing application, Supabase project, task queue, authentication and employee directory are reused. No separate application or database is created.

## Required Cloudflare configuration

The existing Gemini connection test already uses `GEMINI_API_KEY`. Confirm it remains configured as a **Production Secret** in Cloudflare Pages:

- Cloudflare Dashboard → Workers & Pages → your existing Pages project → Settings → Variables and Secrets.
- Add or retain `GEMINI_API_KEY` as a Secret for Production.
- Optional: set `GEMINI_MODEL` as a text variable if you want to override the default model identifier (`gemini-3.8-flash`).
- Redeploy the Pages project after changing environment variables.

Do not put AI keys in browser JavaScript, GitHub files, or public environment variables.

## How to use

1. Open `/jarvis-admin/` on the production site and sign in with an authorised founder, admin or manager account.
2. Select an AI employee, enter a task title and detailed instructions, and click **Queue & run task**.
3. The console creates the task, calls the server-side execution endpoint, and refreshes the task queue.
4. Expand **View AI result** to review the generated draft.
5. If execution fails, use **Run / retry task** after resolving the displayed issue.

Previously queued tasks can be run from the same retry control.

## Scope and safety boundaries

- This first execution provider is Gemini. The assigned employee's role and purpose are included in the prompt; the employee registry itself remains unchanged.
- The model can prepare plans, research-style drafts from its existing knowledge, calculations, reports, proposals and other text deliverables.
- This endpoint has no external-action tools. It does not send email, publish posts, browse the live web, deploy code, modify third-party systems, make payments, spend money or sign contracts.
- Results are AI-generated drafts and require human review. Any consequential external action remains subject to explicit founder approval.
- The endpoint currently runs synchronously from the console after task creation. It is not yet a durable background queue consumer, scheduled worker, multi-provider router or multi-agent delegation graph.
- If the browser is closed before the request completes, check the task status before retrying. A task marked `running` may need operational recovery if the request was interrupted.

## Database

The Supabase migration `jarvis_task_execution_fields` adds:
- `started_at`, `completed_at`
- `execution_attempts`
- `error_message`
- `execution_model`
- `result_metadata`

The existing `result_summary` field stores the generated draft. RLS and the existing organisation operator policies continue to control task access.
