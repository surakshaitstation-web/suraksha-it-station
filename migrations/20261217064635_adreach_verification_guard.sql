-- Ensure business identity edits return the profile to pending review.
-- Also allow an authorised SURAKSHA founder to use their own advertiser profile.

create or replace function adreach_private.reset_advertiser_verification()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $function$
begin
  if new.business_name is distinct from old.business_name
    or new.contact_name is distinct from old.contact_name
    or new.contact_email is distinct from old.contact_email
    or new.website is distinct from old.website
    or new.business_category is distinct from old.business_category
    or new.country is distinct from old.country then
    new.verification_status := 'pending';
    new.verification_note := 'Business details changed. SURAKSHA must review the updated profile.';
  end if;
  new.updated_at := now();
  return new;
end;
$function$;

revoke all on function adreach_private.reset_advertiser_verification() from public, anon, authenticated;
drop trigger if exists adreach_profile_reset_verification on public.advertiser_profiles;
create trigger adreach_profile_reset_verification
before update on public.advertiser_profiles
for each row execute function adreach_private.reset_advertiser_verification();

create or replace function adreach_private.guard_campaign_status()
returns trigger
language plpgsql
security definer
set search_path = ''
as $function$
declare
  actor uuid := auth.uid();
  profile_row public.advertiser_profiles%rowtype;
  operator_user boolean := false;
begin
  if new.status is not distinct from old.status then
    return new;
  end if;

  if actor is null then
    raise exception 'Authentication required' using errcode = '28000';
  end if;

  operator_user := public.is_org_operator('52b5e9bc-0243-468c-85cd-0a03f4952276'::uuid);

  if operator_user and (
    (old.status = 'submitted' and new.status in ('approved','rejected'))
    or (old.status = 'approved' and new.status = 'published')
  ) then
    new.updated_at := now();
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
