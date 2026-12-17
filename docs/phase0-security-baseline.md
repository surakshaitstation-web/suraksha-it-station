# Phase 0 security baseline

Branch: `fix/phase0-security-baseline`

This change set is limited to the existing JARVIS task lifecycle and founder approval controls. It does not apply migrations, change production settings, deploy Cloudflare Pages, or modify the live Supabase database.

## Included changes

- Adds `running` and `failed` to the allowed `agent_tasks.status` values used by the existing executor.
- Makes task result/failure writes conditional on the task still being `running`, preventing a late model response from overwriting a newer state such as cancellation.
- Rejects execution when a task is assigned to an AI employee that is not `active`.
- Shows only active AI employees in the assignment selector; unassigned work is explicitly assigned to the central JARVIS manager.
- Replaces the operator-wide approval UPDATE/DELETE policy with founder-only decisions.
- Restricts approval UPDATE privileges to decision fields and makes the submitted action payload immutable.
- Records approved/rejected decisions in `audit_logs`, including a SHA-256 fingerprint of the submitted payload.
- Adds Node built-in tests and a focused GitHub Actions workflow.

## Database migration review

File: `migrations/202612170001_phase0_task_and_approval_security.sql`

The migration is transactional and is not automatically applied by the application. It must be reviewed and applied separately by the project owner after this branch is accepted.

Before applying:
1. Confirm the target project is `fdydvukyarrnrojpcyum`.
2. Confirm the live schema still matches the inspected `agent_tasks`, `approvals`, `org_memberships`, and `audit_logs` definitions.
3. Confirm `pgcrypto` is installed in the `extensions` schema.
4. Test the migration against a non-production Supabase branch or disposable clone.
5. Verify founder approval, admin/manager denial, requester insert, payload immutability, and audit-log creation with authenticated test identities.

## Rollback and recovery

- The migration does not delete rows or drop application tables.
- The task status constraint can be restored to the former list only after confirming there are no `running` or `failed` task rows. Otherwise, first reconcile those tasks to a supported state.
- Do not restore the former operator-wide approval `ALL` policy or broad UPDATE/DELETE grants as a rollback shortcut. If the approval migration needs reversal, preserve founder-only decision authority and use a reviewed forward-fix.
- The audit trigger can be disabled only after confirming an alternative immutable audit mechanism is in place.

## Checks

Run locally with Node.js 22 or newer:

```sh
node --check functions/api/jarvis/task-lifecycle.mjs
node --experimental-default-type=module --check functions/api/jarvis/execute.js
node --test tests/phase0-security.test.mjs
```

## Explicitly not included

- No live Supabase migration execution.
- No Cloudflare Pages deployment or production configuration change.
- No Cashfree changes.
- No activation of the 16 planned AI employee roles.
- No external actions, publishing, email, spending, or deployment permissions.
