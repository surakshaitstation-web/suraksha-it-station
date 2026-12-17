-- SURAKSHA Business Growth CRM and AdReach Publisher Network.
-- Internal business data only: no public/anonymous read or write access.
create table if not exists public.business_leads (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.organizations(id) on delete cascade,
  created_by uuid not null references auth.users(id),
  assigned_to uuid references auth.users(id),
  company_name text not null check (char_length(trim(company_name)) between 2 and 180),
  contact_name text,
  contact_email text,
  contact_phone text,
  website text,
  country text not null default 'India',
  region text,
  source_type text not null default 'voluntary_enquiry'
    check (source_type in ('voluntary_enquiry','referral','independently_sourced','inbound_event','maps_search_link')),
  source_url text,
  consent_status text not null default 'pending'
    check (consent_status in ('explicit','service_request','pending','not_required','withdrawn','do_not_contact')),
  consent_at timestamptz,
  consent_note text,
  service_interest text,
  status text not null default 'new'
    check (status in ('new','qualified','contacted','meeting','proposal','won','lost','do_not_contact')),
  estimated_value numeric(14,2) check (estimated_value is null or estimated_value >= 0),
  currency text not null default 'INR' check (currency ~ '^[A-Z]{3}$'),
  next_follow_up_at timestamptz,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (consent_status <> 'explicit' or consent_at is not null)
);
create index if not exists business_leads_org_status_idx on public.business_leads(org_id,status,created_at desc);
create index if not exists business_leads_followup_idx on public.business_leads(org_id,next_follow_up_at) where next_follow_up_at is not null;
create index if not exists business_leads_assignee_idx on public.business_leads(org_id,assigned_to);

create table if not exists public.business_opportunities (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.organizations(id) on delete cascade,
  lead_id uuid not null references public.business_leads(id) on delete cascade,
  owner_id uuid references auth.users(id),
  title text not null check (char_length(trim(title)) between 2 and 180),
  service_line text not null,
  stage text not null default 'discovery'
    check (stage in ('discovery','qualified','proposal','negotiation','won','lost')),
  amount numeric(14,2) check (amount is null or amount >= 0),
  currency text not null default 'INR' check (currency ~ '^[A-Z]{3}$'),
  probability integer not null default 10 check (probability between 0 and 100),
  expected_close_at date,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists business_opportunities_org_stage_idx on public.business_opportunities(org_id,stage,created_at desc);
create index if not exists business_opportunities_lead_idx on public.business_opportunities(lead_id);

create table if not exists public.business_lead_activities (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.organizations(id) on delete cascade,
  lead_id uuid not null references public.business_leads(id) on delete cascade,
  created_by uuid not null references auth.users(id),
  activity_type text not null check (activity_type in ('note','call','email','meeting','proposal','follow_up','status_change')),
  summary text not null check (char_length(trim(summary)) between 2 and 3000),
  due_at timestamptz,
  completed_at timestamptz,
  created_at timestamptz not null default now()
);
create index if not exists business_lead_activities_lead_idx on public.business_lead_activities(org_id,lead_id,created_at desc);

create table if not exists public.adreach_publishers (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.organizations(id) on delete cascade,
  name text not null check (char_length(trim(name)) between 2 and 180),
  website_url text not null check (website_url ~* '^https?://'),
  submission_url text check (submission_url is null or submission_url ~* '^https?://'),
  region text not null default 'India',
  categories text[] not null default '{}',
  publisher_type text not null default 'directory'
    check (publisher_type in ('directory','classifieds','community','social','media','other')),
  integration_status text not null default 'review_required'
    check (integration_status in ('manual_only','review_required','approved_api','inactive')),
  api_documentation_url text check (api_documentation_url is null or api_documentation_url ~* '^https?://'),
  terms_url text check (terms_url is null or terms_url ~* '^https?://'),
  requirements text,
  last_reviewed_at timestamptz,
  enabled boolean not null default false,
  created_by uuid not null references auth.users(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (integration_status <> 'approved_api' or (api_documentation_url is not null and terms_url is not null and last_reviewed_at is not null))
);
create unique index if not exists adreach_publishers_org_name_idx on public.adreach_publishers(org_id,lower(name));
create index if not exists adreach_publishers_org_status_idx on public.adreach_publishers(org_id,integration_status,enabled);

alter table public.adreach_publications
  add column if not exists publisher_id uuid references public.adreach_publishers(id) on delete set null;

create index if not exists adreach_publications_publisher_idx on public.adreach_publications(publisher_id);

create or replace function public.suraksha_enforce_crm_org_link()
returns trigger language plpgsql set search_path to '' as $$
declare lead_org uuid;
begin
  select org_id into lead_org from public.business_leads where id = new.lead_id;
  if lead_org is null or lead_org <> new.org_id then
    raise exception 'CRM linked lead must belong to the same organisation.' using errcode = '23514';
  end if;
  return new;
end;
$$;
drop trigger if exists business_opportunity_org_guard on public.business_opportunities;
create trigger business_opportunity_org_guard before insert or update of lead_id,org_id
on public.business_opportunities for each row execute function public.suraksha_enforce_crm_org_link();
drop trigger if exists business_activity_org_guard on public.business_lead_activities;
create trigger business_activity_org_guard before insert or update of lead_id,org_id
on public.business_lead_activities for each row execute function public.suraksha_enforce_crm_org_link();

create or replace function public.suraksha_set_updated_at()
returns trigger language plpgsql set search_path to '' as $$
begin new.updated_at := now(); return new; end;
$$;
drop trigger if exists business_leads_updated_at on public.business_leads;
create trigger business_leads_updated_at before update on public.business_leads for each row execute function public.suraksha_set_updated_at();
drop trigger if exists business_opportunities_updated_at on public.business_opportunities;
create trigger business_opportunities_updated_at before update on public.business_opportunities for each row execute function public.suraksha_set_updated_at();
drop trigger if exists adreach_publishers_updated_at on public.adreach_publishers;
create trigger adreach_publishers_updated_at before update on public.adreach_publishers for each row execute function public.suraksha_set_updated_at();

alter table public.business_leads enable row level security;
alter table public.business_opportunities enable row level security;
alter table public.business_lead_activities enable row level security;
alter table public.adreach_publishers enable row level security;

drop policy if exists business_leads_operator_access on public.business_leads;
create policy business_leads_operator_access on public.business_leads for all to authenticated
using (public.is_org_operator(org_id)) with check (public.is_org_operator(org_id));
drop policy if exists business_opportunities_operator_access on public.business_opportunities;
create policy business_opportunities_operator_access on public.business_opportunities for all to authenticated
using (public.is_org_operator(org_id)) with check (public.is_org_operator(org_id));
drop policy if exists business_lead_activities_operator_access on public.business_lead_activities;
create policy business_lead_activities_operator_access on public.business_lead_activities for all to authenticated
using (public.is_org_operator(org_id)) with check (public.is_org_operator(org_id));
drop policy if exists adreach_publishers_operator_access on public.adreach_publishers;
create policy adreach_publishers_operator_access on public.adreach_publishers for all to authenticated
using (public.is_org_operator(org_id)) with check (public.is_org_operator(org_id));

grant select,insert,update,delete on public.business_leads to authenticated;
grant select,insert,update,delete on public.business_opportunities to authenticated;
grant select,insert,update,delete on public.business_lead_activities to authenticated;
grant select,insert,update,delete on public.adreach_publishers to authenticated;
revoke all on public.business_leads,public.business_opportunities,public.business_lead_activities,public.adreach_publishers from anon;

comment on table public.business_leads is 'Private SURAKSHA CRM. Store only consented enquiries, referrals, or independently sourced contacts where outreach is permitted. Never populate by scraping Google Maps.';
comment on table public.adreach_publishers is 'Internal publisher register. Manual workflow by default; API publishing requires documented terms review and explicit operational approval.';
