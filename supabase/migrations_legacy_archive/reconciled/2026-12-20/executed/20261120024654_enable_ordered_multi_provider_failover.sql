-- Provider fabric requires ordered active peers so adapters can fail over without rebuilds.
drop index if exists public.service_provider_one_active_per_capability;
create index if not exists service_provider_active_route_idx
  on public.service_provider_bindings(capability,priority,provider_key)
  where enabled=true and removed_at is null and health_status='healthy';

do $$
declare
  v_signature text:='public.admin_configure_service_provider_modes(text,text,boolean,boolean,text,jsonb,jsonb,text,text,text,text,boolean)';
  v_definition text;
  v_old text:='(''payments'',''identity'',''bank_verification'',''video_delivery'',''email'',''live_streaming'',''fx_rates'',''ai_text'',''ai_moderation'',''ai_embeddings'')';
  v_new text:='(''payments'',''identity'',''bank_verification'',''video_delivery'',''email'',''live_streaming'',''fx_rates'',''storage'',''cdn'',''drm'',''sms'',''push'',''geolocation'',''analytics'',''ai_text'',''ai_moderation'',''ai_embeddings'')';
begin
  v_definition:=pg_get_functiondef(v_signature::regprocedure);
  if position(v_old in v_definition)=0 then
    raise exception 'provider_capability_guard_definition_changed; inspect before applying';
  end if;
  v_definition:=replace(v_definition,v_old,v_new);
  execute v_definition;
end $$;

comment on table public.service_provider_bindings is
'Vault-backed provider control plane. Multiple enabled healthy providers per capability are permitted; routing is deterministic by priority then provider_key and adapters fail over after provider health failures.';
