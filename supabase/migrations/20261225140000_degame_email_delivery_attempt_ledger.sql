create table if not exists public.email_delivery_attempts(
 id uuid primary key default gen_random_uuid(),
 event_key text,
 template_id uuid references public.email_templates(id) on delete set null,
 template_slug text,
 provider_binding_id uuid,
 provider_key text,
 provider_message_id text,
 recipient_hash text not null check(recipient_hash ~ '^[a-f0-9]{64}$'),
 idempotency_key text,
 status text not null default 'queued' check(status in ('queued','accepted','delivered','delivery_delayed','bounced','complained','failed','suppressed','opened','clicked')),
 rendered_subject text,
 html_sha256 text,
 text_sha256 text,
 error_code text,
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now()
);
create index if not exists email_delivery_attempts_status_idx on public.email_delivery_attempts(status,updated_at desc);
create index if not exists email_delivery_attempts_provider_message_idx on public.email_delivery_attempts(provider_key,provider_message_id) where provider_message_id is not null;
alter table public.email_delivery_attempts enable row level security;
drop policy if exists email_delivery_attempts_admin_read on public.email_delivery_attempts;
create policy email_delivery_attempts_admin_read on public.email_delivery_attempts for select to authenticated using(exists(select 1 from public.user_roles ur where ur.user_id=(select auth.uid()) and ur.role='super_admin'));
revoke all on public.email_delivery_attempts from anon;
revoke insert,update,delete on public.email_delivery_attempts from authenticated;
grant select on public.email_delivery_attempts to authenticated;
grant all on public.email_delivery_attempts to service_role;