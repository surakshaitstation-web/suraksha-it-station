-- AdReach: increase introductory campaign credits and require advertiser contact number.
-- This migration is proposed in a feature PR and is not applied to production.

alter table public.advertiser_profiles
  drop constraint if exists advertiser_profiles_trial_submissions_used_check;

alter table public.advertiser_profiles
  add constraint advertiser_profiles_trial_submissions_used_check
  check (trial_submissions_used between 0 and 5);

-- NOT VALID preserves legacy profiles without a number while requiring a valid number
-- on every new or updated profile row. Existing owners will be prompted to add one.
alter table public.advertiser_profiles
  add constraint advertiser_profiles_phone_required_check
  check (phone is not null and char_length(trim(phone)) between 7 and 25) not valid;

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
  if new.status is not distinct from old.status then return new; end if;
  if actor is null then raise exception 'Authentication required' using errcode = '28000'; end if;
  if public.is_org_operator('52b5e9bc-0243-468c-85cd-0a03f4952276'::uuid) then
    if not ((old.status = 'submitted' and new.status in ('approved','rejected')) or (old.status = 'approved' and new.status = 'published')) then
      raise exception 'Invalid operator campaign status transition' using errcode = '42501';
    end if;
    return new;
  end if;
  if old.status <> 'draft' or new.status <> 'submitted' or old.user_id <> actor or new.user_id <> actor then
    raise exception 'Only your own draft can be submitted' using errcode = '42501';
  end if;
  select * into profile_row from public.advertiser_profiles
    where id = new.advertiser_id and user_id = actor for update;
  if not found or profile_row.verification_status <> 'verified' then
    raise exception 'Your business must be verified before submitting an advertisement' using errcode = 'P0001';
  end if;
  if profile_row.trial_submissions_used >= 5 then
    raise exception 'Your five free submissions have been used. Contact SURAKSHA for campaign support.' using errcode = 'P0001';
  end if;
  update public.advertiser_profiles set trial_submissions_used = trial_submissions_used + 1, updated_at = now()
    where id = profile_row.id;
  new.submitted_at := now(); new.updated_at := now();
  return new;
end;
$function$;

revoke all on function adreach_private.guard_campaign_status() from public, anon, authenticated;
