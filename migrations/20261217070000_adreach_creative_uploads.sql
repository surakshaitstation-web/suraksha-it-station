-- AdReach creative upload and advertiser contact details.
-- Uploaded promotional banners are intentionally public assets; private account and campaign records remain protected by RLS.
alter table public.adreach_campaigns
  add column if not exists contact_email text,
  add column if not exists contact_phone text,
  add column if not exists banner_format text not null default 'landscape',
  add column if not exists creative_path text;

alter table public.advertiser_profiles
  add column if not exists marketing_consent boolean not null default false;

alter table public.adreach_campaigns
  add constraint adreach_campaign_contact_email_check
    check (contact_email is null or position('@' in contact_email) > 1 and position('.' in split_part(contact_email, '@', 2)) > 1),
  add constraint adreach_campaign_contact_phone_check
    check (contact_phone is null or char_length(contact_phone) <= 40),
  add constraint adreach_campaign_banner_format_check
    check (banner_format in ('landscape','square','portrait')),
  add constraint adreach_campaign_creative_path_check
    check (creative_path is null or creative_path ~ '^[0-9a-f-]{36}/[A-Za-z0-9._-]+$');

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('adreach-creatives', 'adreach-creatives', true, 5242880, array['image/jpeg','image/png','image/webp'])
on conflict (id) do update
set public = excluded.public,
    file_size_limit = excluded.file_size_limit,
    allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "AdReach advertisers upload own creative files" on storage.objects;
create policy "AdReach advertisers upload own creative files"
on storage.objects for insert to authenticated
with check (
  bucket_id = 'adreach-creatives'
  and (storage.foldername(name))[1] = (select auth.uid()::text)
  and owner_id = (select auth.uid()::text)
);

drop policy if exists "AdReach advertisers delete own creative files" on storage.objects;
create policy "AdReach advertisers delete own creative files"
on storage.objects for delete to authenticated
using (
  bucket_id = 'adreach-creatives'
  and owner_id = (select auth.uid()::text)
);

-- Preserve the existing column-level least-privilege model while allowing only the new customer-facing fields.
grant insert (marketing_consent) on public.advertiser_profiles to authenticated;
grant update (marketing_consent) on public.advertiser_profiles to authenticated;

grant insert (contact_email, contact_phone, banner_format, creative_path)
  on public.adreach_campaigns to authenticated;
grant update (contact_email, contact_phone, banner_format, creative_path)
  on public.adreach_campaigns to authenticated;
