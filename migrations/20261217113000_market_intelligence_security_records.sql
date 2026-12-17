-- SURAKSHA Market Intelligence and Cybersecurity Centre operational records.
-- All records are private to authorised SURAKSHA organisation operators.
create table if not exists public.market_research_briefs (
 id uuid primary key default gen_random_uuid(),
 org_id uuid not null references public.organizations(id) on delete cascade,
 created_by uuid not null references auth.users(id),
 title text not null check(char_length(trim(title)) between 3 and 180),
 research_question text not null check(char_length(trim(research_question)) between 10 and 5000),
 geography text,
 industry text,
 decision_supported text,
 status text not null default 'draft' check(status in ('draft','in_review','reviewed','approved','archived')),
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now()
);
create index if not exists market_research_briefs_org_status_idx on public.market_research_briefs(org_id,status,created_at desc);

create table if not exists public.market_source_records (
 id uuid primary key default gen_random_uuid(),
 org_id uuid not null references public.organizations(id) on delete cascade,
 brief_id uuid not null references public.market_research_briefs(id) on delete cascade,
 created_by uuid not null references auth.users(id),
 publisher text not null,
 title text not null,
 source_url text not null check (source_url ~* '^https?://'),
 source_type text not null default 'official_disclosure' check(source_type in ('official_disclosure','company_ir','government','news','research','other')),
 publication_date date,
 retrieved_at timestamptz not null default now(),
 reporting_period text,
 reuse_status text not null default 'link_only' check(reuse_status in ('link_only','manual_review','licensed','not_permitted','unknown')),
 notes text,
 created_at timestamptz not null default now()
);
create index if not exists market_source_records_brief_idx on public.market_source_records(org_id,brief_id,retrieved_at desc);

create table if not exists public.security_findings (
 id uuid primary key default gen_random_uuid(),
 org_id uuid not null references public.organizations(id) on delete cascade,
 created_by uuid not null references auth.users(id),
 owner_id uuid references auth.users(id),
 title text not null check(char_length(trim(title)) between 3 and 180),
 description text not null check(char_length(trim(description)) between 5 and 5000),
 affected_service text not null,
 severity text not null default 'medium' check(severity in ('info','low','medium','high','critical')),
 status text not null default 'open' check(status in ('open','in_progress','mitigated','closed')),
 evidence_url text check (evidence_url is null or evidence_url ~* '^https?://'),
 remediation text,
 verified_at timestamptz,
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now()
);
create index if not exists security_findings_org_status_idx on public.security_findings(org_id,status,severity,created_at desc);

create table if not exists public.security_incidents (
 id uuid primary key default gen_random_uuid(),
 org_id uuid not null references public.organizations(id) on delete cascade,
 reported_by uuid not null references auth.users(id),
 incident_commander uuid references auth.users(id),
 title text not null check(char_length(trim(title)) between 3 and 180),
 description text not null check(char_length(trim(description)) between 5 and 5000),
 affected_systems text not null,
 severity text not null default 'medium' check(severity in ('low','medium','high','critical')),
 status text not null default 'open' check(status in ('open','triage','contained','recovering','closed')),
 detected_at timestamptz not null default now(),
 closed_at timestamptz,
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now()
);
create index if not exists security_incidents_org_status_idx on public.security_incidents(org_id,status,created_at desc);

create table if not exists public.security_incident_events (
 id uuid primary key default gen_random_uuid(),
 org_id uuid not null references public.organizations(id) on delete cascade,
 incident_id uuid not null references public.security_incidents(id) on delete cascade,
 created_by uuid not null references auth.users(id),
 event_type text not null check(event_type in ('reported','triage','containment','recovery','communication','evidence','closure','note')),
 details text not null check(char_length(trim(details)) between 2 and 3000),
 event_at timestamptz not null default now(),
 created_at timestamptz not null default now()
);
create index if not exists security_incident_events_incident_idx on public.security_incident_events(org_id,incident_id,event_at desc);

create or replace function public.suraksha_enforce_brief_source_org()
returns trigger language plpgsql set search_path to '' as $$
declare brief_org uuid;
begin
 select org_id into brief_org from public.market_research_briefs where id=new.brief_id;
 if brief_org is null or brief_org<>new.org_id then
  raise exception 'Research source must belong to the same organisation as its brief.' using errcode='23514';
 end if;
 return new;
end; $$;
drop trigger if exists market_source_brief_org_guard on public.market_source_records;
create trigger market_source_brief_org_guard before insert or update of brief_id,org_id on public.market_source_records
for each row execute function public.suraksha_enforce_brief_source_org();

create or replace function public.suraksha_enforce_incident_event_org()
returns trigger language plpgsql set search_path to '' as $$
declare incident_org uuid;
begin
 select org_id into incident_org from public.security_incidents where id=new.incident_id;
 if incident_org is null or incident_org<>new.org_id then
  raise exception 'Incident event must belong to the same organisation as its incident.' using errcode='23514';
 end if;
 return new;
end; $$;
drop trigger if exists security_incident_event_org_guard on public.security_incident_events;
create trigger security_incident_event_org_guard before insert or update of incident_id,org_id on public.security_incident_events
for each row execute function public.suraksha_enforce_incident_event_org();

drop trigger if exists market_research_briefs_updated_at on public.market_research_briefs;
create trigger market_research_briefs_updated_at before update on public.market_research_briefs for each row execute function public.suraksha_set_updated_at();
drop trigger if exists security_findings_updated_at on public.security_findings;
create trigger security_findings_updated_at before update on public.security_findings for each row execute function public.suraksha_set_updated_at();
drop trigger if exists security_incidents_updated_at on public.security_incidents;
create trigger security_incidents_updated_at before update on public.security_incidents for each row execute function public.suraksha_set_updated_at();

alter table public.market_research_briefs enable row level security;
alter table public.market_source_records enable row level security;
alter table public.security_findings enable row level security;
alter table public.security_incidents enable row level security;
alter table public.security_incident_events enable row level security;

drop policy if exists market_research_briefs_operator_access on public.market_research_briefs;
create policy market_research_briefs_operator_access on public.market_research_briefs for all to authenticated using(public.is_org_operator(org_id)) with check(public.is_org_operator(org_id));
drop policy if exists market_source_records_operator_access on public.market_source_records;
create policy market_source_records_operator_access on public.market_source_records for all to authenticated using(public.is_org_operator(org_id)) with check(public.is_org_operator(org_id));
drop policy if exists security_findings_operator_access on public.security_findings;
create policy security_findings_operator_access on public.security_findings for all to authenticated using(public.is_org_operator(org_id)) with check(public.is_org_operator(org_id));
drop policy if exists security_incidents_operator_access on public.security_incidents;
create policy security_incidents_operator_access on public.security_incidents for all to authenticated using(public.is_org_operator(org_id)) with check(public.is_org_operator(org_id));
drop policy if exists security_incident_events_operator_access on public.security_incident_events;
create policy security_incident_events_operator_access on public.security_incident_events for all to authenticated using(public.is_org_operator(org_id)) with check(public.is_org_operator(org_id));

grant select,insert,update,delete on public.market_research_briefs to authenticated;
grant select,insert,update,delete on public.market_source_records to authenticated;
grant select,insert,update,delete on public.security_findings to authenticated;
grant select,insert,update,delete on public.security_incidents to authenticated;
grant select,insert,update,delete on public.security_incident_events to authenticated;
revoke all on public.market_research_briefs,public.market_source_records,public.security_findings,public.security_incidents,public.security_incident_events from anon;

comment on table public.market_research_briefs is 'Private research briefs; source facts, calculations and interpretation must remain distinguishable.';
comment on table public.market_source_records is 'Dated source register; public availability does not imply commercial redistribution rights.';
comment on table public.security_findings is 'Private security findings and remediation tracker; not a scanner or certification.';
comment on table public.security_incidents is 'Private incident register for authorised incident response.';
