-- Phase 0: align the live task lifecycle and enforce founder-only approval decisions.
-- Additive/reversible in intent: no rows are deleted and no existing business tables are replaced.
-- Apply only after review; this file is NOT applied automatically by the application.

begin;

-- The executor atomically claims queued/failed tasks as running and records failed
-- attempts. The live constraint previously rejected both lifecycle states.
alter table public.agent_tasks
  drop constraint if exists agent_tasks_status_check;

alter table public.agent_tasks
  add constraint agent_tasks_status_check
  check (status = any (array[
    'queued'::text,
    'running'::text,
    'failed'::text,
    'in_progress'::text,
    'review'::text,
    'blocked'::text,
    'completed'::text,
    'cancelled'::text
  ]));

comment on constraint agent_tasks_status_check on public.agent_tasks is
  'Supports both the current JARVIS executor lifecycle and legacy review states.';

-- Explicit founder predicate. This is an invoker function and therefore observes
-- the caller's authenticated identity and existing membership RLS.
create or replace function public.is_org_founder(target_org uuid)
returns boolean
language sql
stable
set search_path to ''
as $$
  select exists (
    select 1
    from public.org_memberships m
    where m.org_id = target_org
      and m.user_id = (select auth.uid())
      and m.role = 'founder'
  );
$$;

revoke all on function public.is_org_founder(uuid) from public, anon;
grant execute on function public.is_org_founder(uuid) to authenticated;

-- Remove the former operator-wide ALL policy. Operators may read and request
-- approvals, but only the founder may decide them. No authenticated DELETE policy.
drop policy if exists approvals_manage_operators on public.approvals;
drop policy if exists approvals_read_operators on public.approvals;
drop policy if exists approvals_insert_operators on public.approvals;
drop policy if exists approvals_founder_decide on public.approvals;

create policy approvals_read_operators
  on public.approvals
  for select
  to authenticated
  using (public.is_org_operator(org_id));

create policy approvals_insert_operators
  on public.approvals
  for insert
  to authenticated
  with check (
    public.is_org_operator(org_id)
    and requested_by = (select auth.uid())
    and status = 'pending'
    and decided_by is null
    and decided_at is null
  );

create policy approvals_founder_decide
  on public.approvals
  for update
  to authenticated
  using (public.is_org_founder(org_id))
  with check (public.is_org_founder(org_id));

-- Column-level UPDATE is deliberate: a founder can record a decision but cannot
-- rewrite the action, organisation, requester, task, or approved payload.
revoke update, delete on public.approvals from public, anon, authenticated;
grant update (status, decided_by, decided_at, decision_note)
  on public.approvals to authenticated;

-- Guard the transition even if a future endpoint accidentally broadens its
-- update statement. Decisions are one-way and tied to the signed-in founder.
create or replace function public.guard_approval_decision()
returns trigger
language plpgsql
set search_path to ''
as $$
begin
  if not public.is_org_founder(old.org_id) then
    raise exception 'Only the organisation founder may decide an approval.'
      using errcode = '42501';
  end if;

  if old.status <> 'pending' or new.status not in ('approved', 'rejected') then
    raise exception 'Only pending approvals can be approved or rejected.'
      using errcode = '23514';
  end if;

  if new.org_id is distinct from old.org_id
     or new.task_id is distinct from old.task_id
     or new.requested_by is distinct from old.requested_by
     or new.action_type is distinct from old.action_type
     or new.action_summary is distinct from old.action_summary
     or new.payload is distinct from old.payload
     or new.created_at is distinct from old.created_at then
    raise exception 'Approval details and payload are immutable after submission.'
      using errcode = '23514';
  end if;

  if new.decided_by is distinct from (select auth.uid()) or new.decided_at is null then
    raise exception 'A founder identity and decision timestamp are required.'
      using errcode = '42501';
  end if;

  return new;
end;
$$;

drop trigger if exists approvals_guard_decision on public.approvals;
create trigger approvals_guard_decision
before update on public.approvals
for each row execute function public.guard_approval_decision();

-- Immutable audit evidence for every accepted founder decision. The payload itself
-- remains in approvals; the audit event stores its SHA-256 fingerprint.
create or replace function public.audit_approval_decision()
returns trigger
language plpgsql
security definer
set search_path to ''
as $$
begin
  insert into public.audit_logs (
    org_id, actor_user_id, event_type, entity_type, entity_id, details
  ) values (
    new.org_id,
    new.decided_by,
    'approval.' || new.status,
    'approval',
    new.id::text,
    jsonb_build_object(
      'action_type', new.action_type,
      'action_summary', new.action_summary,
      'decision_note', new.decision_note,
      'payload_sha256',
        encode(extensions.digest(convert_to(new.payload::text, 'UTF8'), 'sha256'), 'hex')
    )
  );
  return new;
end;
$$;

revoke all on function public.audit_approval_decision() from public, anon, authenticated;

drop trigger if exists approvals_audit_decision on public.approvals;
create trigger approvals_audit_decision
after update of status on public.approvals
for each row
when (old.status is distinct from new.status)
execute function public.audit_approval_decision();

commit;
