# SURAKSHA JARVIS — Phase 2 setup

## Supabase project
- Project: `suraksha-jarvis-ai`
- Project ref: `fdydvukyarrnrojpcyum`
- Region: Mumbai (`ap-south-1`)
- API URL: `https://fdydvukyarrnrojpcyum.supabase.co`
- Dashboard: https://supabase.com/dashboard/project/fdydvukyarrnrojpcyum

The browser console uses only the Supabase **publishable** key. Never add a Supabase secret/service-role key or an AI provider key to HTML, JavaScript served to browsers, GitHub, or any `NEXT_PUBLIC_*` variable.

## Database foundation deployed
The initial schema includes 21 RLS-enabled public tables covering:
- Organisation, profiles, membership and role assignments
- Departments, AI employee registry, task queue and founder approvals
- Leads, services, projects and business operations
- Courses, students, lessons, assignments, assessment results
- Employers, vacancies and candidate applications
- Invoices, transactions and audit logs

Seed data includes eight departments and 16 AI employee role definitions. All employee roles begin as `planned`; they are not connected to an AI execution provider yet.

## Authentication redirect configuration
Before creating the first account, open Supabase Dashboard → Authentication → URL Configuration:
- Set **Site URL** to `https://surakshitstation.pages.dev`.
- Add `https://surakshitstation.pages.dev/**` to the allowed Redirect URLs.
- If you use a different production/custom domain, add that domain too.

## First owner account bootstrap
1. Visit `/jarvis-admin/` after the Cloudflare Pages deployment completes.
2. Create an account using the founder's email and a strong unique password.
3. Verify the email if Supabase requests it, then sign in.
4. In Supabase Dashboard → SQL Editor, run the statement below after replacing the email with the exact verified founder email:

```sql
insert into public.org_memberships (org_id, user_id, role)
select '52b5e9bc-0243-468c-85cd-0a03f4952276'::uuid, id, 'founder'
from auth.users
where lower(email) = lower('YOUR_VERIFIED_FOUNDER_EMAIL')
on conflict (org_id, user_id)
do update set role = 'founder';
```

5. Refresh the JARVIS console. The founder account can now view the employee directory, create tasks and manage approval records.

Do not expose the founder role assignment as a public sign-up option. The membership table intentionally has no browser-side insert/update/delete policy.

## Cloudflare Pages
The repository is connected to Cloudflare Pages. This commit should trigger the configured Git integration deployment. Once the deployment succeeds, open:

`https://surakshitstation.pages.dev/jarvis-admin/`

If the project uses a different production domain, use that domain with `/jarvis-admin/`. No Cloudflare secret is needed for this first browser-only console; the publishable Supabase key is designed for browser use and is restricted by RLS.

## Current status and remaining Phase 2 work

The repository now contains a server-side Gemini task executor at `POST /api/jarvis/execute`, a founder approval endpoint at `POST /api/jarvis/approval`, and the Hermes delegation/bridge implementation. The Gemini executor is synchronous from the browser console; it is not a durable cloud queue consumer.

The live database currently reports 16 AI employee roles, all `planned`, and no active worker credential rows. Do not activate employees until the corresponding provider, worker, permission scope and test coverage have been verified.

Remaining work:
- Verify the designated founder membership and authentication redirect settings.
- Verify that `GEMINI_API_KEY` is configured as a Production Secret without exposing its value.
- Verify the approval flow is routed through the founder-only server endpoint and test it with founder and non-founder accounts.
- Reconcile the live migration history with version-controlled SQL before applying any further schema changes. The live history currently reports `jarvis_delegation_foundation` under version `20261217074159`, while the repository contains same-named SQL under a different timestamp.
- Add durable background execution/recovery for top-level tasks; the existing Hermes worker is local and stops when its host computer is shut down.
- Review MFA, backup/recovery, leaked-password protection and RLS advisor findings before inviting additional users.
- Add automated tests for role checks, cross-organisation isolation, retries, idempotency, worker leases and approval gating.

See `docs/jarvis-readiness-audit-20261221.md` for the latest read-only evidence and remediation priorities.

## Gemini connection test
The JARVIS console includes a Gemini test panel backed by the Cloudflare Pages Function at `/api/jarvis/gemini`.

- Set `GEMINI_API_KEY` as a **Secret** in Cloudflare Pages → Settings → Variables and secrets → Production. Never put this key in GitHub or browser JavaScript.
- The function validates the Supabase access token and checks the caller's membership in the SURAKSHA organisation. Only `founder`, `admin` and `manager` roles are allowed.
- The function calls the Gemini Developer API using `gemini-3.8-flash`; the API key is sent in the server-side `x-goog-api-key` header.
- Open `https://surakshitstation.pages.dev/jarvis-admin/`, sign in with an authorised account, and use **Gemini AI connection test**.
- This is a connection test only. It does not process the task queue or execute external actions. Publishing, payments, spending, contracts and outbound communications remain subject to founder approval.

The Pages Function currently allows the production origin `https://surakshitstation.pages.dev`. If the site moves to a custom domain, update the allowed origin in `functions/api/jarvis/gemini.js` before using the endpoint there.
