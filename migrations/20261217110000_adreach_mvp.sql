-- SURAKSHA AdReach production MVP
-- Additive schema only. Advertiser records are private; only authenticated owners
-- and authorised SURAKSHA operators can access them.

create table if not exists public.advertiser_profiles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references auth.users(id) on delete cascade,
  business_name text not null check (char_length(business_name) between 2 and 160),
  contact_name text not null check (char_length(contact_name) between 2 and 120),
  contact_email text not null,
  phone text,
  website text,
  business_category text not null,
  country text not null default 'India',
  verification_status text not null default 'pending'
    check (verification_status in ('pending','verified','rejected')),
  verification_note text,
  trial_submissions_used integer not null default 0
    check (trial_submissions_used between 0 and 3),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.adreach_campaigns (
  id uuid primary key default gen_random_uuid(),
  advertiser_id uuid not null references public.advertiser_profiles(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null check (char_length(title) between 5 and 140),
  ad_copy text not null check (char_length(ad_copy) between 30 and 3000),
  destination_url text not null,
  creative_url text,
  target_market text not null default 'India',
  status text not null default 'draft'
    check (status in ('draft','submitted','approved','rejected','published')),
  moderation_note text,
  submitted_at timestamptz,
  reviewed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint adreach_campaigns_destination_url_https
    check (destination_url ~* '^https?://'),
  constraint adreach_campaigns_creative_url_https
    check (creative_url is null or creative_url ~* '^https?://')
);

create table if not exists public.adreach_publications (
  id uuid primary key default gen_random_uuid(),
  campaign_id uuid not null references public.adreach_campaigns(id) on delete cascade,
  publisher_name text not null check (char_length(publisher_name) between 2 and 180),
  submission_url text,
  published_url text,
  status text not null default 'submitted'
    check (status in ('submitted','published','rejected','failed')),
  notes text,
  recorded_by uuid not null references auth.users(id),
  created_at timestamptz not null default now(),
  constraint adreach_publications_urls_https
    check ((submission_url is null or submission_url ~* '^https?://')
       and (published_url is null or published_url ~* '^https?://'))
);

create index if not exists adreach_campaigns_user_created_idx
  on public.adreach_campaigns(user_id, created_at desc);
create index if not exists adreach_campaigns_status_created_idx
  on public.adreach_campaigns(status, created_at desc);
create index if not exists adreach_publications_campaign_idx
  on public.adreach_publications(campaign_id, created_at desc);

alter table public.advertiser_profiles enable row level security;
alter table public.adreach_campaigns enable row level security;
alter table public.adreach_publications enable row level security;

drop policy if exists adreach_profiles_select_owner_or_operator on public.advertiser_profiles;
create policy adreach_profiles_select_owner_or_operator
on public.advertiser_profiles for select to authenticated
using (
  user_id = (select auth.uid())
  or public.is_org_operator('52b5e9bc-0243-468c-85cd-0a03f4952276'::uuid)
);

drop policy if exists adreach_profiles_insert_owner on public.advertiser_profiles;
create policy adreach_profiles_insert_owner
on public.advertiser_profiles for insert to authenticated
with check (user_id = (select auth.uid()));

drop policy if exists adreach_profiles_update_owner on public.advertiser_profiles;
create policy adreach_profiles_update_owner
on public.advertiser_profiles for update to authenticated
using (user_id = (select auth.uid()))
with check (user_id = (select auth.uid()));

drop policy if exists adreach_campaigns_select_owner_or_operator on public.adreach_campaigns;
create policy adreach_campaigns_select_owner_or_operator
on public.adreach_campaigns for select to authenticated
using (
  user_id = (select auth.uid())
  or public.is_org_operator('52b5e9bc-0243-468c-85cd-0a03f4952276'::uuid)
);

drop policy if exists adreach_campaigns_insert_owner_draft on public.adreach_campaigns;
create policy adreach_campaigns_insert_owner_draft
on public.adreach_campaigns for insert to authenticated
with check (
  user_id = (select auth.uid())
  and status = 'draft'
  and exists (
    select 1 from public.advertiser_profiles p
    where p.id = advertiser_id and p.user_id = (select auth.uid())
  )
);

drop policy if exists adreach_campaigns_update_owner_draft on public.adreach_campaigns;
create policy adreach_campaigns_update_owner_draft
on public.adreach_campaigns for update to authenticated
using (user_id = (select auth.uid()) and status = 'draft')
with check (user_id = (select auth.uid()) and status = 'draft');

drop policy if exists adreach_publications_select_owner_or_operator on public.adreach_publications;
create policy adreach_publications_select_owner_or_operator
on public.adreach_publications for select to authenticated
using (
  exists (
    select 1 from public.adreach_campaigns c
    where c.id = campaign_id
      and (
        c.user_id = (select auth.uid())
        or public.is_org_operator('52b5e9bc-0243-468c-85cd-0a03f4952276'::uuid)
      )
  )
);

-- Explicit grants are required for new tables on current Supabase Data API projects.
grant select on public.advertiser_profiles to authenticated;
revoke insert on public.advertiser_profiles from authenticated;
grant insert (user_id, business_name, contact_name, contact_email, phone, website, business_category, country)
  on public.advertiser_profiles to authenticated;
grant select on public.adreach_campaigns to authenticated;
revoke insert on public.adreach_campaigns from authenticated;
grant insert (advertiser_id, user_id, title, ad_copy, destination_url, creative_url, target_market)
  on public.adreach_campaigns to authenticated;
grant select on public.adreach_publications to authenticated;
revoke all on public.advertiser_profiles, public.adreach_campaigns, public.adreach_publications from anon;

-- Owners can only edit business details; verification and credit fields are server-controlled.
revoke update on public.advertiser_profiles from authenticated;
grant update (business_name, contact_name, contact_email, phone, website, business_category, country)
  on public.advertiser_profiles to authenticated;

-- Campaign owners can edit drafts only; status and moderation fields are RPC-controlled.
revoke update on public.adreach_campaigns from authenticated;
grant update (title, ad_copy, destination_url, creative_url, target_market)
  on public.adreach_campaigns to authenticated;

create or replace function public.submit_adreach_campaign(target_campaign uuid)
returns uuid
language plpgsql
security definer
set search_path = ''
as $function$
declare
  actor uuid := auth.uid();
  profile_row public.advertiser_profiles%rowtype;
  campaign_row public.adreach_campaigns%rowtype;
begin
  if actor is null then
    raise exception 'Authentication required' using errcode = '28000';
  end if;

  select * into profile_row
  from public.advertiser_profiles
  where user_id = actor
  for update;

  if not found then
    raise exception 'Create your advertiser profile first' using errcode = 'P0001';
  end if;
  if profile_row.verification_status <> 'verified' then
    raise exception 'Your business profile must be verified before submitting ads' using errcode = 'P0001';
  end if;
  if profile_row.trial_submissions_used >= 3 then
    raise exception 'Your three free submissions have been used. Contact SURAKSHA to upgrade.' using errcode = 'P0001';
  end if;

  select * into campaign_row
  from public.adreach_campaigns
  where id = target_campaign and advertiser_id = profile_row.id and user_id = actor
  for update;

  if not found or campaign_row.status <> 'draft' then
    raise exception 'Only your saved draft campaigns can be submitted' using errcode = 'P0001';
  end if;

  update public.adreach_campaigns
  set status = 'submitted', submitted_at = now(), updated_at = now()
  where id = target_campaign;

  update public.advertiser_profiles
  set trial_submissions_used = trial_submissions_used + 1, updated_at = now()
  where id = profile_row.id;

  return target_campaign;
end;
$function$;

create or replace function public.admin_review_adreach_advertiser(
  target_profile uuid,
  new_status text,
  review_note text default null
)
returns void
language plpgsql
security definer
set search_path = ''
as $function$
begin
  if auth.uid() is null
    or not public.is_org_operator('52b5e9bc-0243-468c-85cd-0a03f4952276'::uuid) then
    raise exception 'SURAKSHA operator access required' using errcode = '42501';
  end if;
  if new_status not in ('verified','rejected') then
    raise exception 'Invalid advertiser review status' using errcode = '22023';
  end if;
  update public.advertiser_profiles
  set verification_status = new_status,
      verification_note = left(coalesce(review_note,''),1000),
      updated_at = now()
  where id = target_profile;
  if not found then raise exception 'Advertiser profile not found'; end if;
end;
$function$;

create or replace function public.admin_review_adreach_campaign(
  target_campaign uuid,
  new_status text,
  review_note text default null
)
returns void
language plpgsql
security definer
set search_path = ''
as $function$
begin
  if auth.uid() is null
    or not public.is_org_operator('52b5e9bc-0243-468c-85cd-0a03f4952276'::uuid) then
    raise exception 'SURAKSHA operator access required' using errcode = '42501';
  end if;
  if new_status not in ('approved','rejected') then
    raise exception 'Invalid campaign review status' using errcode = '22023';
  end if;
  update public.adreach_campaigns
  set status = new_status,
      moderation_note = left(coalesce(review_note,''),1000),
      reviewed_at = now(),
      updated_at = now()
  where id = target_campaign and status = 'submitted';
  if not found then raise exception 'Submitted campaign not found'; end if;
end;
$function$;

create or replace function public.admin_record_adreach_publication(
  target_campaign uuid,
  publisher text,
  destination text,
  live_url text default null,
  publication_status text default 'submitted',
  publication_note text default null
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $function$
declare
  new_id uuid;
begin
  if auth.uid() is null
    or not public.is_org_operator('52b5e9bc-0243-468c-85cd-0a03f4952276'::uuid) then
    raise exception 'SURAKSHA operator access required' using errcode = '42501';
  end if;
  if publication_status not in ('submitted','published','rejected','failed') then
    raise exception 'Invalid publication status' using errcode = '22023';
  end if;
  if not exists (
    select 1 from public.adreach_campaigns
    where id = target_campaign and status in ('approved','published')
  ) then
    raise exception 'Campaign must be approved before recording external publication' using errcode = 'P0001';
  end if;
  insert into public.adreach_publications
    (campaign_id,publisher_name,submission_url,published_url,status,notes,recorded_by)
  values
    (target_campaign,left(publisher,180),nullif(destination,''),nullif(live_url,''),publication_status,left(coalesce(publication_note,''),1000),auth.uid())
  returning id into new_id;
  if publication_status = 'published' then
    update public.adreach_campaigns set status='published',updated_at=now()
    where id=target_campaign;
  end if;
  return new_id;
end;
$function$;

revoke all on function public.submit_adreach_campaign(uuid) from public, anon, authenticated;
revoke all on function public.admin_review_adreach_advertiser(uuid,text,text) from public, anon, authenticated;
revoke all on function public.admin_review_adreach_campaign(uuid,text,text) from public, anon, authenticated;
revoke all on function public.admin_record_adreach_publication(uuid,text,text,text,text,text) from public, anon, authenticated;
grant execute on function public.submit_adreach_campaign(uuid) to authenticated;
grant execute on function public.admin_review_adreach_advertiser(uuid,text,text) to authenticated;
grant execute on function public.admin_review_adreach_campaign(uuid,text,text) to authenticated;
grant execute on function public.admin_record_adreach_publication(uuid,text,text,text,text,text) to authenticated;
