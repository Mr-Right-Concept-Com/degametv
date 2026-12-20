insert into public.platform_settings(setting_key,setting_value,description,is_public)
values(
  'public_site_url',
  to_jsonb('https://id-preview--3b6cff5a-cd3d-4328-b5eb-c06e0a4fdce3.lovable.app'::text),
  'Canonical HTTPS application origin used for secure payment return URLs',
  false
)
on conflict (setting_key) do nothing;
