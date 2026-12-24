-- Durable provider event side effects: email delivery telemetry/suppression,
-- plus routing metadata consumed by the provider-neutral runtime.
begin;

do $email_suppression_secret$
begin
  if not exists (
    select 1 from vault.decrypted_secrets where name='degame-email-suppression-hmac-key'
  ) then
    perform vault.create_secret(
      encode(gen_random_bytes(32),'hex'),
      'degame-email-suppression-hmac-key',
      'Stable HMAC key for privacy-preserving email suppression identifiers.'
    );
  end if;
end;
$email_suppression_secret$;

create or replace function public.get_email_suppression_hmac_key()
returns text
language sql
security definer
set search_path = public, vault, pg_temp
as $function$
  select decrypted_secret from vault.decrypted_secrets
  where name='degame-email-suppression-hmac-key'
  limit 1;
$function$;
revoke all on function public.get_email_suppression_hmac_key() from public,anon,authenticated;
grant execute on function public.get_email_suppression_hmac_key() to service_role;

create table if not exists public.email_delivery_messages (
  id uuid primary key default gen_random_uuid(),
  provider_binding_id uuid not null references public.service_provider_bindings(id) on delete restrict,
  provider_key text not null check (provider_key ~ '^[a-z][a-z0-9_-]{1,63}$'),
  provider_message_id text not null check (length(provider_message_id) between 1 and 255),
  recipient_hash text not null check (recipient_hash ~ '^[a-f0-9]{64}$'),
  idempotency_key te¶»§q«^