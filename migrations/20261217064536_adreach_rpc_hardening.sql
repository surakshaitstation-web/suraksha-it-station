-- Harden AdReach RPCs: keep exposed API functions SECURITY INVOKER.
-- A non-exposed trigger function performs the atomic credit decrement check.

create schema if not exists adreach_private;
revoke all on schema adreach_private from public, anon, authenticated;

create or replace function adreach_private.guard_campaign_status()
returns trigger
language plpgsql
security definer
set search_path = ''
as $function$
declare
  actor uuid := auth.uid();
  profile_row public.advertiser_profiles%rowtype;
begin
  if new.status is not distinct from old.status then
    return new;
  end if;

  if actor is null then
    raise exception 'Authentication required' using errcode = '28000';
  end if;

  if public.is_org_operator('52b5e9bc-0243-468c-85cd-0a03f4952276'::uuid) then
    if not (
      (old.status = 'submitted' and new.status in ('approved','rejected'))
      or (old.status = 'approved' and new.status = 'published')
    ) then
      raise exception 'Invalid operator campaign status transition' using errcode = '42501';
    end if;
    return new;
  end if;

  if old.status <> 'draft' or new.status <> 'submitted' or old.user_id <> actor or new.user_id <> actor then
    raise exception 'Only your own draft can be submitted' using errcode = '42501';
  end if;

  select * into profile_row
  from public.advertiser_profiles
  where id = new.advertiser_id and user_id = actor
  for update;

  if not found or profile_row.verification_status <> 'verified' then
    raise exception 'Your business must be verified before submitting an advertisement' using errcode = 'P0001';
  end if;
  if profile_row.trial_submissions_used >= 3 then
    raise exception 'Your three free submissions have been used. Contact SURAKSHA to upgrade.' using errcode = 'P0001';
  end if;

  update public.advertiser_profiles
  set trial_submissions_used = trial_submissions_used + 1, updated_at = now()
  where id = profile_row.id;

  new.submitted_at := now();
  new.updated_at := now();
  return new;
end;
$function$;

revoke all on function adreach_private.guard_campaign_status() from public, anon, authenticated;

drop trigger if exists adreach_campaign_status_guard on public.adreach_campaigns;
create trigger adreach_campaign_status_guard
before update of status on public.adreach_campaigns
for each row execute function adreach_private.guard_campaign_status();

drop policy if exists adreach_profiles_admin_update on public.advertiser_profiles;
create policy adreach_profiles_admin_update
on public.advertiser_profiles for update to authenticated
using (public.is_org_operator('52b5e9bc-0243-468c-85cd-0a03f4952276'::uuid))
with check (public.is_org_operator('52b5e9bc-0243-468c-85cd-0a03f4952276'::uuid));

grant update (verification_status, verification_note) on public.advertiser_profiles to authenticated;

drop policy if exists adreach_campaigns_update_owner_draft on public.adreach_campaigns;
create policy adreach_campaigns_update_owner_draft
on public.adreach_campaigns for update to authenticated
using (user_id = (select auth.uid()) and status = 'draft')
with check (user_id = (select auth.uid()) and status in ('draft','submitted'));

drop policy if exists adreach_campaigns_admin_update on public.adreach_campaigns;
create policy adreach_campaigns_admin_update
on public.adreach_campaigns for update to authenticated
using (public.is_org_operator('52b5e9bc-0243-468c-85cd-0a03f4952276'::uuid))
with check (public.is_org_operator('52b5e9bc-0243-468c-85cd-0a03f4952276'::uuid));

grant update (status, moderation_note, reviewed_at) on public.adreach_campaigns to authenticated;
grant insert on public.adreach_publications to authenticated;

drop policy if exists adreach_publications_admin_insert on public.adreach_publications;
create policy adreach_publications_admin_insert
on public.adreach_publications for insert to authenticated
with check (
  public.is_org_operator('52b5e9bc-0243-468c-85cd-0a03f4952276'::uuid)
  and recorded_by = (select auth.uid())
);

create or replace function public.submit_adreach_campaign(target_campaign uuid)
returns uuid
language plpgsql
security invoker
set search_path = ''
as $function$
begin
  if auth.uid() is null then
    raise exception 'Authentication required' using errcode = '28000';
  end if;
  update public.adreach_campaigns
  set status = 'submitted'
  where id = target_campaign
    and user_id = (select auth.uid())
    and status = 'draft';
  if not found then
    raise exception 'Only your saved draft campaigns can be submitted' using errcode = 'P0001';
  end if;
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
security invoker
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
security invoker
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
security invoker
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
