


SET statement_timeout = 0;
SET lock_timeout = 0;
SET idle_in_transaction_session_timeout = 0;
SET client_encoding = 'UTF8';
SET standard_conforming_strings = on;
SELECT pg_catalog.set_config('search_path', '', false);
SET check_function_bodies = false;
SET xmloption = content;
SET client_min_messages = warning;
SET row_security = off;

-- Reproduce production extensions required by the scheduled notification worker.
-- This baseline is used only for isolated local replay; it is not a production migration.
CREATE EXTENSION IF NOT EXISTS pg_cron WITH SCHEMA pg_catalog;
GRANT USAGE ON SCHEMA cron TO postgres;
GRANT ALL PRIVILEGES ON ALL TABLES IN SCHEMA cron TO postgres;
CREATE EXTENSION IF NOT EXISTS pg_net WITH SCHEMA public;



CREATE SCHEMA IF NOT EXISTS "public";


ALTER SCHEMA "public" OWNER TO "pg_database_owner";


COMMENT ON SCHEMA "public" IS '@graphql({"introspection": false, "max_rows": 50})';



CREATE TYPE "public"."app_role" AS ENUM (
    'super_admin',
    'platform_admin',
    'licensee_admin',
    'creator',
    'moderator',
    'viewer'
);


ALTER TYPE "public"."app_role" OWNER TO "postgres";


CREATE TYPE "public"."broadcast_lifecycle_status" AS ENUM (
    'DRAFT',
    'SCHEDULED',
    'WAITING_FOR_ENCODER',
    'ENCODER_CONNECTED',
    'LIVE',
    'ENCODER_DISCONNECTED',
    'ENDING',
    'PROCESSING_REPLAY',
    'REPLAY_AVAILABLE',
    'PUBLISHED_VOD',
    'ARCHIVED',
    'PROVISIONING_FAILED',
    'REPLAY_FAILED',
    'CANCELLED'
);


ALTER TYPE "public"."broadcast_lifecycle_status" OWNER TO "postgres";


CREATE TYPE "public"."content_preset_type" AS ENUM (
    'FILM',
    'SERIES',
    'EPISODE',
    'SHORT',
    'TRAILER',
    'MUSIC_VIDEO',
    'PODCAST',
    'DOCUMENTARY',
    'EDUCATIONAL',
    'GAMING',
    'SPORTS',
    'RECORDED_EVENT'
);


ALTER TYPE "public"."content_preset_type" OWNER TO "postgres";


CREATE TYPE "public"."content_status" AS ENUM (
    'draft',
    'processing',
    'published',
    'scheduled',
    'archived',
    'deleted'
);


ALTER TYPE "public"."content_status" OWNER TO "postgres";


CREATE TYPE "public"."content_type" AS ENUM (
    'movie',
    'series',
    'episode',
    'trailer',
    'short',
    'live',
    'vod',
    'channel'
);


ALTER TYPE "public"."content_type" OWNER TO "postgres";


CREATE TYPE "public"."creator_content_lifecycle" AS ENUM (
    'DRAFT',
    'REVIEW',
    'APPROVED',
    'SCHEDULED',
    'PUBLISHED',
    'UPDATED',
    'WITHDRAWN',
    'ARCHIVED'
);


ALTER TYPE "public"."creator_content_lifecycle" OWNER TO "postgres";


CREATE TYPE "public"."creator_entity_type" AS ENUM (
    'INDIVIDUAL_CREATOR',
    'STUDIO',
    'PRODUCTION_COMPANY',
    'BUSINESS'
);


ALTER TYPE "public"."creator_entity_type" OWNER TO "postgres";


CREATE TYPE "public"."creator_verification_status" AS ENUM (
    'DRAFT',
    'SUBMITTED',
    'UNDER_REVIEW',
    'ADDITIONAL_INFO_REQUIRED',
    'APPROVED',
    'REJECTED',
    'SUSPENDED',
    'APPEAL_PENDING'
);


ALTER TYPE "public"."creator_verification_status" OWNER TO "postgres";


CREATE TYPE "public"."media_processing_status" AS ENUM (
    'INITIALIZED',
    'UPLOADING',
    'UPLOADED',
    'QUARANTINED',
    'SCANNING',
    'PROMOTING',
    'TRANSCODING',
    'READY',
    'RETRY_WAIT',
    'DEAD_LETTER',
    'CANCELLED',
    'FAILED'
);


ALTER TYPE "public"."media_processing_status" OWNER TO "postgres";


CREATE TYPE "public"."monetization_type" AS ENUM (
    'free',
    'svod',
    'tvod',
    'avod',
    'ppv',
    'ticket'
);


ALTER TYPE "public"."monetization_type" OWNER TO "postgres";


CREATE TYPE "public"."payment_status" AS ENUM (
    'pending',
    'completed',
    'failed',
    'refunded'
);


ALTER TYPE "public"."payment_status" OWNER TO "postgres";


CREATE TYPE "public"."production_domain_status" AS ENUM (
    'PENDING_DNS',
    'VERIFYING',
    'PROVISIONING_SSL',
    'ACTIVE',
    'FAILED',
    'SUSPENDED'
);


ALTER TYPE "public"."production_domain_status" OWNER TO "postgres";


CREATE TYPE "public"."stream_status" AS ENUM (
    'scheduled',
    'live',
    'ended',
    'cancelled'
);


ALTER TYPE "public"."stream_status" OWNER TO "postgres";


CREATE TYPE "public"."subscription_status" AS ENUM (
    'active',
    'cancelled',
    'expired',
    'paused',
    'trial'
);


ALTER TYPE "public"."subscription_status" OWNER TO "postgres";


CREATE TYPE "public"."tenant_type" AS ENUM (
    'platform',
    'licensee',
    'creator'
);


ALTER TYPE "public"."tenant_type" OWNER TO "postgres";


CREATE TYPE "public"."ticket_type" AS ENUM (
    'live',
    'replay',
    'combo',
    'screening'
);


ALTER TYPE "public"."ticket_type" OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."accept_studio_invitation"("p_invitation_id" "uuid", "p_user_id" "uuid", "p_email" "text") RETURNS "jsonb"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'public', 'auth', 'pg_temp'
    AS $$
declare
  v_invitation public.studio_invitations%rowtype;
  v_studio public.studio_accounts%rowtype;
  v_member_count integer;
  v_existing public.studio_memberships%rowtype;
  v_now timestamptz := now();
begin
  if auth.role() is distinct from 'service_role' then
    raise exception 'service_role_required' using errcode='42501';
  end if;
  if p_invitation_id is null or p_user_id is null or nullif(lower(trim(p_email)),'') is null then
    raise exception 'invitation_acceptance_arguments_required' using errcode='22023';
  end if;
  select * into v_invitation
  from public.studio_invitations
  where id=p_invitation_id
  for update;
  if not found then raise exception 'invitation_not_found' using errcode='P0002'; end if;
  if v_invitation.accepted_at is not null then
    if v_invitation.invited_user_id=p_user_id then
      return jsonb_build_object('success',true,'status','ACCEPTED','studioAccountId',v_invitation.studio_account_id,'role',v_invitation.role,'idempotent',true);
    end if;
    raise exception 'invitation_already_used' using errcode='23505';
  end if;
  if v_invitation.revoked_at is not null or v_invitation.expires_at<=v_now then
    raise exception 'invitation_expired_or_revoked' using errcode='P0001';
  end if;
  if lower(v_invitation.email)<>lower(trim(p_email)) then
    raise exception 'invited_email_mismatch' using errcode='42501';
  end if;
  if v_invitation.invited_user_id is not null and v_invitation.invited_user_id<>p_user_id then
    raise exception 'invitation_user_mismatch' using errcode='42501';
  end if;
  select * into v_studio from public.studio_accounts where id=v_invitation.studio_account_id for update;
  if not found or v_studio.status<>'approved' then raise exception 'studio_not_approved' using errcode='23514'; end if;
  select * into v_existing from public.studio_memberships
  where studio_account_id=v_studio.id and user_id=p_user_id and revoked_at is null and accepted_at is not null;
  if not found then
    select count(*) into v_member_count from public.studio_memberships
    where studio_account_id=v_studio.id and revoked_at is null and accepted_at is not null;
    if v_member_count>=coalesce(v_studio.seats,1) then raise exception 'studio_seat_limit_reached' using errcode='23514'; end if;
  end if;
  insert into public.studio_memberships(studio_account_id,user_id,role,invited_by,accepted_at,revoked_at)
  values(v_studio.id,p_user_id,v_invitation.role,v_invitation.invited_by,v_now,null)
  on conflict(studio_account_id,user_id) do update
    set role=excluded.role,invited_by=excluded.invited_by,accepted_at=excluded.accepted_at,revoked_at=null;
  update public.studio_invitations
  set invited_user_id=p_user_id,accepted_at=v_now
  where id=v_invitation.id;
  insert into public.audit_logs(user_id,action,entity_type,entity_id,new_data)
  values(p_user_id,'studio.invitation.accepted','studio_invitation',v_invitation.id,jsonb_build_object('studio_account_id',v_studio.id,'role',v_invitation.role));
  return jsonb_build_object('success',true,'status','ACCEPTED','studioAccountId',v_studio.id,'role',v_invitation.role);
end
$$;


ALTER FUNCTION "public"."accept_studio_invitation"("p_invitation_id" "uuid", "p_user_id" "uuid", "p_email" "text") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."accept_studio_invites"() RETURNS integer
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'public', 'pg_temp'
    AS $$
DECLARE
  accepted integer;
  signed_in_email text;
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;
  signed_in_email := lower(coalesce(auth.jwt() ->> 'email', ''));
  IF signed_in_email = '' THEN
    RETURN 0;
  END IF;
  UPDATE public.studio_members m
  SET member_user_id = auth.uid(), status = 'active'
  FROM public.studio_accounts a
  WHERE m.owner_id = a.user_id
    AND a.tier = 'business'
    AND a.status = 'approved'
    AND lower(m.member_email) = signed_in_email
    AND m.status = 'invited';
  GET DIAGNOSTICS accepted = ROW_COUNT;
  RETURN accepted;
END
$$;


ALTER FUNCTION "public"."accept_studio_invites"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."admin_configure_email_provider"("p_test_secret" "text" DEFAULT NULL::"text", "p_live_secret" "text" DEFAULT NULL::"text", "p_from_name" "text" DEFAULT NULL::"text", "p_from_email" "text" DEFAULT NULL::"text", "p_reply_to" "text" DEFAULT NULL::"text", "p_enabled" boolean DEFAULT false, "p_live" boolean DEFAULT false) RETURNS "jsonb"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'public', 'vault', 'pg_temp'
    AS $_$
declare v_user uuid:=auth.uid(); v_test_ref uuid; v_live_ref uuid; v_old_name text; v_old_email text; v_old_reply text;
begin
 if v_user is null or not public.has_role(v_user,'super_admin'::public.app_role) then raise exception 'forbidden'; end if;
 select test_secret_ref,live_secret_ref,from_name,from_email,reply_to into v_test_ref,v_live_ref,v_old_name,v_old_email,v_old_reply
 from public.email_provider_configs where provider='resend' for update;
 if p_enabled and not p_live and (v_test_ref is null and nullif(trim(p_test_secret),'') is null) then raise exception 'test_email_key_required'; end if;
 if p_enabled and p_live and (v_live_ref is null and nullif(trim(p_live_secret),'') is null) then raise exception 'live_email_key_required'; end if;
 if p_enabled and coalesce(nullif(trim(p_from_email),''),v_old_email) !~* '^[A-Z0-9._%+-]+@[A-Z0-9.-]+[.][A-Z]{2,}$' then raise exception 'verified_sender_email_required'; end if;
 if nullif(trim(p_test_secret),'') is not null then
  if v_test_ref is null then v_test_ref:=vault.create_secret(p_test_secret,'degame-resend-test-api-key','DeGameTV Resend test API key',null);
  else perform vault.update_secret(v_test_ref,p_test_secret,null,'DeGameTV Resend test API key',null); end if;
 end if;
 if nullif(trim(p_live_secret),'') is not null then
  if v_live_ref is null then v_live_ref:=vault.create_secret(p_live_secret,'degame-resend-live-api-key','DeGameTV Resend live API key',null);
  else perform vault.update_secret(v_live_ref,p_live_secret,null,'DeGameTV Resend live API key',null); end if;
 end if;
 insert into public.email_provider_configs(provider,is_enabled,is_live,test_secret_ref,live_secret_ref,from_name,from_email,reply_to,updated_at,updated_by)
 values('resend',p_enabled,p_live,v_test_ref,v_live_ref,coalesce(nullif(trim(p_from_name),''),v_old_name,'DeGameTV'),coalesce(nullif(trim(p_from_email),''),v_old_email),coalesce(nullif(trim(p_reply_to),''),v_old_reply),now(),v_user)
 on conflict(provider) do update set is_enabled=excluded.is_enabled,is_live=excluded.is_live,
 test_secret_ref=coalesce(excluded.test_secret_ref,public.email_provider_configs.test_secret_ref),
 live_secret_ref=coalesce(excluded.live_secret_ref,public.email_provider_configs.live_secret_ref),
 from_name=excluded.from_name,from_email=excluded.from_email,reply_to=excluded.reply_to,updated_at=now(),updated_by=v_user;
 insert into public.audit_logs(user_id,action,entity_type,new_data)
 values(v_user,'email.provider.configured','email_provider',jsonb_build_object('provider','resend','enabled',p_enabled,'live',p_live,'test_secret_rotated',nullif(trim(p_test_secret),'') is not null,'live_secret_rotated',nullif(trim(p_live_secret),'') is not null));
 return jsonb_build_object('provider','resend','enabled',p_enabled,'live',p_live);
end; $_$;


ALTER FUNCTION "public"."admin_configure_email_provider"("p_test_secret" "text", "p_live_secret" "text", "p_from_name" "text", "p_from_email" "text", "p_reply_to" "text", "p_enabled" boolean, "p_live" boolean) OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."admin_configure_payment_provider"("p_provider" "text", "p_test_public_key" "text" DEFAULT NULL::"text", "p_test_secret" "text" DEFAULT NULL::"text", "p_live_public_key" "text" DEFAULT NULL::"text", "p_live_secret" "text" DEFAULT NULL::"text", "p_webhook_secret" "text" DEFAULT NULL::"text", "p_enabled" boolean DEFAULT false, "p_live" boolean DEFAULT false) RETURNS "jsonb"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'public', 'vault', 'pg_temp'
    AS $$
declare v_user uuid:=auth.uid(); v_test_ref uuid; v_live_ref uuid; v_webhook_ref uuid;
 v_existing_test_public text; v_existing_live_public text; v_existing_live boolean; v_existing_enabled boolean;
begin
 if v_user is null or not public.has_role(v_user,'super_admin'::public.app_role) then raise exception 'forbidden'; end if;
 if p_provider not in ('paystack','flutterwave','stripe') then raise exception 'invalid_provider'; end if;
 if p_enabled and p_provider<>'paystack' then raise exception 'provider_adapter_not_available'; end if;
 select test_secret_ref,live_secret_ref,webhook_secret_ref,test_public_key,live_public_key,is_live,is_enabled
 into v_test_ref,v_live_ref,v_webhook_ref,v_existing_test_public,v_existing_live_public,v_existing_live,v_existing_enabled
 from public.payment_provider_configs where provider=p_provider for update;
 if exists(select 1 from public.guest_payment_orders where provider=p_provider and status='pending' and created_at>now()-interval '30 minutes')
   and (p_enabled is distinct from v_existing_enabled or p_live is distinct from v_existing_live) then
   raise exception 'pending_payment_orders';
 end if;
 if p_live and (coalesce(nullif(trim(p_live_public_key),''),v_existing_live_public) is null or (nullif(trim(p_live_secret),'') is null and v_live_ref is null)) then raise exception 'live_credentials_required'; end if;
 if p_enabled and not p_live and (coalesce(nullif(trim(p_test_public_key),''),v_existing_test_public) is null or (nullif(trim(p_test_secret),'') is null and v_test_ref is null)) then raise exception 'test_credentials_required'; end if;
 if nullif(trim(p_test_secret),'') is not null then
  if v_test_ref is null then v_test_ref:=vault.create_secret(p_test_secret,'degame-'||p_provider||'-test-secret','DeGameTV payment provider test credential',null);
  else perform vault.update_secret(v_test_ref,p_test_secret,null,'DeGameTV payment provider test credential',null); end if;
 end if;
 if nullif(trim(p_live_secret),'') is not null then
  if v_live_ref is null then v_live_ref:=vault.create_secret(p_live_secret,'degame-'||p_provider||'-live-secret','DeGameTV payment provider live credential',null);
  else perform vault.update_secret(v_live_ref,p_live_secret,null,'DeGameTV payment provider live credential',null); end if;
 end if;
 if nullif(trim(p_webhook_secret),'') is not null then
  if v_webhook_ref is null then v_webhook_ref:=vault.create_secret(p_webhook_secret,'degame-'||p_provider||'-webhook-secret','DeGameTV payment webhook credential',null);
  else perform vault.update_secret(v_webhook_ref,p_webhook_secret,null,'DeGameTV payment webhook credential',null); end if;
 end if;
 insert into public.payment_provider_configs(provider,is_enabled,is_live,test_public_key,live_public_key,test_secret_ref,live_secret_ref,webhook_secret_ref,updated_at,updated_by)
 values(p_provider,p_enabled,p_live,nullif(trim(p_test_public_key),''),nullif(trim(p_live_public_key),''),v_test_ref,v_live_ref,v_webhook_ref,now(),v_user)
 on conflict(provider) do update set is_enabled=excluded.is_enabled,is_live=excluded.is_live,
 test_public_key=coalesce(excluded.test_public_key,public.payment_provider_configs.test_public_key),
 live_public_key=coalesce(excluded.live_public_key,public.payment_provider_configs.live_public_key),
 test_secret_ref=coalesce(excluded.test_secret_ref,public.payment_provider_configs.test_secret_ref),
 live_secret_ref=coalesce(excluded.live_secret_ref,public.payment_provider_configs.live_secret_ref),
 webhook_secret_ref=coalesce(excluded.webhook_secret_ref,public.payment_provider_configs.webhook_secret_ref),updated_at=now(),updated_by=v_user;
 insert into public.audit_logs(user_id,action,entity_type,new_data)
 values(v_user,'payment.provider.configured','payment_provider',jsonb_build_object('provider',p_provider,'enabled',p_enabled,'live',p_live,'test_secret_rotated',nullif(trim(p_test_secret),'') is not null,'live_secret_rotated',nullif(trim(p_live_secret),'') is not null));
 return jsonb_build_object('provider',p_provider,'enabled',p_enabled,'live',p_live,'credentials_saved',true);
end; $$;


ALTER FUNCTION "public"."admin_configure_payment_provider"("p_provider" "text", "p_test_public_key" "text", "p_test_secret" "text", "p_live_public_key" "text", "p_live_secret" "text", "p_webhook_secret" "text", "p_enabled" boolean, "p_live" boolean) OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."admin_configure_service_provider"("p_capability" "text", "p_provider_key" "text", "p_enabled" boolean, "p_is_live" boolean, "p_base_url" "text" DEFAULT NULL::"text", "p_endpoints" "jsonb" DEFAULT '{}'::"jsonb", "p_settings" "jsonb" DEFAULT '{}'::"jsonb", "p_credential" "text" DEFAULT NULL::"text", "p_webhook_secret" "text" DEFAULT NULL::"text", "p_remove" boolean DEFAULT false) RETURNS "jsonb"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'public', 'vault', 'pg_temp'
    AS $_$
declare v_actor uuid:=auth.uid(); v_id uuid; v_credential_ref uuid; v_webhook_ref uuid;
begin
 if v_actor is null or not public.has_role(v_actor,'super_admin'::public.app_role) then raise exception 'forbidden' using errcode='42501'; end if;
 if p_capability not in ('payments','identity','bank_verification','video_delivery','email','live_streaming') then raise exception 'invalid_capability'; end if;
 if p_provider_key !~ '^[a-z][a-z0-9_-]{1,63}$' then raise exception 'invalid_provider_key'; end if;
 if jsonb_typeof(coalesce(p_endpoints,'{}'::jsonb))<>'object' or jsonb_typeof(coalesce(p_settings,'{}'::jsonb))<>'object' then raise exception 'invalid_provider_configuration'; end if;
 if p_base_url is not null and (p_base_url !~ '^https://' or p_base_url ~* '^https://[^/]*@') then raise exception 'provider_base_url_must_be_https'; end if;
 select id,credential_secret_ref,webhook_secret_ref into v_id,v_credential_ref,v_webhook_ref
 from public.service_provider_bindings where capability=p_capability and provider_key=p_provider_key for update;
 if p_remove then
   if v_id is null then return jsonb_build_object('removed',true,'exists',false); end if;
   update public.service_provider_bindings set enabled=false,removed_at=now(),updated_at=now(),updated_by=v_actor
   where id=v_id;
   insert into public.audit_logs(user_id,action,entity_type,entity_id,new_data)
   values(v_actor,'provider.removed','service_provider',v_id,jsonb_build_object('capability',p_capability,'provider',p_provider_key));
   return jsonb_build_object('removed',true,'capability',p_capability,'provider',p_provider_key);
 end if;
 if p_enabled and p_base_url is null then raise exception 'provider_base_url_required'; end if;
 if nullif(trim(p_credential),'') is not null then
   if v_credential_ref is null then v_credential_ref:=vault.create_secret(p_credential,'degame-'||p_capability||'-'||p_provider_key||'-credential','DeGameTV service provider credential',null);
   else perform vault.update_secret(v_credential_ref,p_credential,null,'DeGameTV service provider credential',null); end if;
 end if;
 if nullif(trim(p_webhook_secret),'') is not null then
   if v_webhook_ref is null then v_webhook_ref:=vault.create_secret(p_webhook_secret,'degame-'||p_capability||'-'||p_provider_key||'-webhook','DeGameTV service provider webhook secret',null);
   else perform vault.update_secret(v_webhook_ref,p_webhook_secret,null,'DeGameTV service provider webhook secret',null); end if;
 end if;
 if p_enabled and v_credential_ref is null then raise exception 'provider_credential_required'; end if;
 insert into public.service_provider_bindings(capability,provider_key,enabled,is_live,base_url,endpoints,settings,credential_secret_ref,webhook_secret_ref,updated_at,updated_by,removed_at)
 values(p_capability,p_provider_key,p_enabled,p_is_live,p_base_url,coalesce(p_endpoints,'{}'),coalesce(p_settings,'{}'),v_credential_ref,v_webhook_ref,now(),v_actor,null)
 on conflict(capability,provider_key) do update set enabled=excluded.enabled,is_live=excluded.is_live,
 base_url=excluded.base_url,endpoints=excluded.endpoints,settings=excluded.settings,
 credential_secret_ref=coalesce(excluded.credential_secret_ref,public.service_provider_bindings.credential_secret_ref),
 webhook_secret_ref=coalesce(excluded.webhook_secret_ref,public.service_provider_bindings.webhook_secret_ref),
 updated_at=now(),updated_by=v_actor,removed_at=null
 returning id into v_id;
 insert into public.audit_logs(user_id,action,entity_type,entity_id,new_data)
 values(v_actor,'provider.configured','service_provider',v_id,jsonb_build_object('capability',p_capability,'provider',p_provider_key,'enabled',p_enabled,'live',p_is_live,'credential_rotated',nullif(trim(p_credential),'') is not null));
 return jsonb_build_object('id',v_id,'capability',p_capability,'provider',p_provider_key,'enabled',p_enabled,'live',p_is_live);
end $_$;


ALTER FUNCTION "public"."admin_configure_service_provider"("p_capability" "text", "p_provider_key" "text", "p_enabled" boolean, "p_is_live" boolean, "p_base_url" "text", "p_endpoints" "jsonb", "p_settings" "jsonb", "p_credential" "text", "p_webhook_secret" "text", "p_remove" boolean) OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."admin_configure_service_provider_modes"("p_capability" "text", "p_provider_key" "text", "p_enabled" boolean, "p_is_live" boolean, "p_base_url" "text" DEFAULT NULL::"text", "p_endpoints" "jsonb" DEFAULT '{}'::"jsonb", "p_settings" "jsonb" DEFAULT '{}'::"jsonb", "p_test_credential" "text" DEFAULT NULL::"text", "p_live_credential" "text" DEFAULT NULL::"text", "p_test_webhook_secret" "text" DEFAULT NULL::"text", "p_live_webhook_secret" "text" DEFAULT NULL::"text", "p_remove" boolean DEFAULT false) RETURNS "jsonb"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'public', 'vault', 'pg_temp'
    AS $_$
declare v_actor uuid:=auth.uid();v_id uuid;v_test_credential uuid;v_live_credential uuid;v_test_webhook uuid;v_live_webhook uuid;v_legacy_credential uuid;v_legacy_webhook uuid;
begin
 if v_actor is null or not public.has_role(v_actor,'super_admin'::public.app_role) then raise exception 'forbidden' using errcode='42501';end if;
 if p_capability not in ('payments','identity','bank_verification','video_delivery','email','live_streaming','fx_rates','storage','cdn','drm','sms','push','geolocation','analytics','ai_text','ai_moderation','ai_embeddings') then raise exception 'invalid_capability';end if;
 if p_provider_key !~ '^[a-z][a-z0-9_-]{1,63}$' then raise exception 'invalid_provider_key';end if;
 if jsonb_typeof(coalesce(p_endpoints,'{}'::jsonb))<>'object' or jsonb_typeof(coalesce(p_settings,'{}'::jsonb))<>'object' then raise exception 'invalid_provider_configuration';end if;
 if p_base_url is not null and (p_base_url !~ '^https://' or p_base_url ~* '^https://[^/]*@') then raise exception 'provider_base_url_must_be_https';end if;
 select id,test_credential_secret_ref,live_credential_secret_ref,test_webhook_secret_ref,live_webhook_secret_ref,credential_secret_ref,webhook_secret_ref
 into v_id,v_test_credential,v_live_credential,v_test_webhook,v_live_webhook,v_legacy_credential,v_legacy_webhook
 from public.service_provider_bindings where capability=p_capability and provider_key=p_provider_key for update;
 v_test_credential:=coalesce(v_test_credential,case when not coalesce(p_is_live,false) then v_legacy_credential end);
 v_live_credential:=coalesce(v_live_credential,case when coalesce(p_is_live,false) then v_legacy_credential end);
 v_test_webhook:=coalesce(v_test_webhook,case when not coalesce(p_is_live,false) then v_legacy_webhook end);
 v_live_webhook:=coalesce(v_live_webhook,case when coalesce(p_is_live,false) then v_legacy_webhook end);
 if p_remove then
  if v_id is null then return jsonb_build_object('removed',true,'exists',false);end if;
  update public.service_provider_bindings set enabled=false,removed_at=now(),updated_at=now(),updated_by=v_actor where id=v_id;
  update public.service_provider_secret_versions set retired_at=coalesce(retired_at,now()) where capability=p_capability and provider_key=p_provider_key and retired_at is null;
  insert into public.audit_logs(user_id,action,entity_type,entity_id,new_data) values(v_actor,'provider.removed','service_provider',v_id,jsonb_build_object('capability',p_capability,'provider',p_provider_key));
  return jsonb_build_object('removed',true,'capability',p_capability,'provider',p_provider_key);
 end if;
 if p_enabled and p_base_url is null then raise exception 'provider_base_url_required';end if;
 if nullif(trim(p_test_credential),'') is not null then v_test_credential:=public.rotate_service_provider_secret(p_capability,p_provider_key,'test_credential',p_test_credential);end if;
 if nullif(trim(p_live_credential),'') is not null then v_live_credential:=public.rotate_service_provider_secret(p_capability,p_provider_key,'live_credential',p_live_credential);end if;
 if nullif(trim(p_test_webhook_secret),'') is not null then v_test_webhook:=public.rotate_service_provider_secret(p_capability,p_provider_key,'test_webhook',p_test_webhook_secret);end if;
 if nullif(trim(p_live_webhook_secret),'') is not null then v_live_webhook:=public.rotate_service_provider_secret(p_capability,p_provider_key,'live_webhook',p_live_webhook_secret);end if;
 update public.service_provider_secret_versions set retired_at=null where secret_ref in (v_test_credential,v_live_credential,v_test_webhook,v_live_webhook) and retired_at is not null;
 if p_enabled and (case when p_is_live then v_live_credential else v_test_credential end) is null then raise exception 'provider_credential_required';end if;
 if p_enabled and p_capability in ('payments','live_streaming') and (case when p_is_live then v_live_webhook else v_test_webhook end) is null then raise exception 'provider_webhook_secret_required';end if;
 insert into public.service_provider_bindings(capability,provider_key,enabled,is_live,base_url,endpoints,settings,credential_secret_ref,webhook_secret_ref,
  test_credential_secret_ref,live_credential_secret_ref,test_webhook_secret_ref,live_webhook_secret_ref,updated_at,updated_by,removed_at)
 values(p_capability,p_provider_key,p_enabled,p_is_live,p_base_url,coalesce(p_endpoints,'{}'),coalesce(p_settings,'{}'),
  case when p_is_live then v_live_credential else v_test_credential end,case when p_is_live then v_live_webhook else v_test_webhook end,
  v_test_credential,v_live_credential,v_test_webhook,v_live_webhook,now(),v_actor,null)
 on conflict(capability,provider_key) do update set enabled=excluded.enabled,is_live=excluded.is_live,base_url=excluded.base_url,endpoints=excluded.endpoints,settings=excluded.settings,
  credential_secret_ref=excluded.credential_secret_ref,webhook_secret_ref=excluded.webhook_secret_ref,test_credential_secret_ref=excluded.test_credential_secret_ref,
  live_credential_secret_ref=excluded.live_credential_secret_ref,test_webhook_secret_ref=excluded.test_webhook_secret_ref,live_webhook_secret_ref=excluded.live_webhook_secret_ref,
  updated_at=now(),updated_by=v_actor,removed_at=null returning id into v_id;
 insert into public.audit_logs(user_id,action,entity_type,entity_id,new_data) values(v_actor,'provider.configured','service_provider',v_id,
  jsonb_build_object('capability',p_capability,'provider',p_provider_key,'enabled',p_enabled,'live',p_is_live));
 return jsonb_build_object('id',v_id,'capability',p_capability,'provider',p_provider_key,'enabled',p_enabled,'live',p_is_live);
end $_$;


ALTER FUNCTION "public"."admin_configure_service_provider_modes"("p_capability" "text", "p_provider_key" "text", "p_enabled" boolean, "p_is_live" boolean, "p_base_url" "text", "p_endpoints" "jsonb", "p_settings" "jsonb", "p_test_credential" "text", "p_live_credential" "text", "p_test_webhook_secret" "text", "p_live_webhook_secret" "text", "p_remove" boolean) OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."admin_configure_service_provider_modes_with_priority"("p_capability" "text", "p_provider_key" "text", "p_enabled" boolean, "p_is_live" boolean, "p_base_url" "text", "p_endpoints" "jsonb", "p_settings" "jsonb", "p_test_credential" "text", "p_live_credential" "text", "p_test_webhook_secret" "text", "p_live_webhook_secret" "text", "p_priority" integer) RETURNS "jsonb"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'public', 'vault', 'pg_temp'
    AS $$
DECLARE v_actor uuid:=auth.uid();v_result jsonb;v_id uuid;
BEGIN
 IF v_actor IS NULL OR NOT public.has_role(v_actor,'super_admin'::public.app_role) THEN
   RAISE EXCEPTION 'forbidden' USING ERRCODE='42501';
 END IF;
 IF p_priority NOT BETWEEN 0 AND 10000 THEN
   RAISE EXCEPTION 'provider priority must be between 0 and 10000' USING ERRCODE='22023';
 END IF;
 v_result:=public.admin_configure_service_provider_modes(
   p_capability,p_provider_key,p_enabled,p_is_live,p_base_url,p_endpoints,p_settings,
   p_test_credential,p_live_credential,p_test_webhook_secret,p_live_webhook_secret,false
 );
 v_id:=(v_result->>'id')::uuid;
 UPDATE public.service_provider_bindings SET priority=p_priority,updated_at=now(),updated_by=v_actor WHERE id=v_id;
 INSERT INTO public.audit_logs(user_id,action,entity_type,entity_id,new_data)
 VALUES(v_actor,'provider.priority_updated','service_provider',v_id,
   jsonb_build_object('capability',p_capability,'provider',p_provider_key,'priority',p_priority));
 RETURN v_result||jsonb_build_object('priority',p_priority);
END;
$$;


ALTER FUNCTION "public"."admin_configure_service_provider_modes_with_priority"("p_capability" "text", "p_provider_key" "text", "p_enabled" boolean, "p_is_live" boolean, "p_base_url" "text", "p_endpoints" "jsonb", "p_settings" "jsonb", "p_test_credential" "text", "p_live_credential" "text", "p_test_webhook_secret" "text", "p_live_webhook_secret" "text", "p_priority" integer) OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."admin_list_tenants"() RETURNS TABLE("id" "uuid", "name" "text", "slug" "text", "custom_domain" "text", "tenant_type" "text", "is_active" boolean, "created_at" timestamp with time zone, "user_count" bigint, "content_count" bigint, "published_content_count" bigint)
    LANGUAGE "plpgsql" STABLE SECURITY DEFINER
    SET "search_path" TO 'public', 'auth', 'pg_temp'
    AS $$
declare v_user uuid:=auth.uid();
begin
 if v_user is null or not public.is_super_admin(v_user) then raise exception 'forbidden' using errcode='42501'; end if;
 return query
 select t.id,t.name,t.slug,t.custom_domain,t.type::text,t.is_active,t.created_at,
  (select count(distinct ur.user_id) from public.user_roles ur where ur.tenant_id=t.id),
  (select count(*) from public.content c where c.tenant_id=t.id),
  (select count(*) from public.content c where c.tenant_id=t.id and c.status='published')
 from public.tenants t order by t.created_at desc;
end;
$$;


ALTER FUNCTION "public"."admin_list_tenants"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."admin_set_tenant_status"("p_tenant_id" "uuid", "p_is_active" boolean) RETURNS boolean
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'public', 'auth', 'pg_temp'
    AS $$
declare v_user uuid:=auth.uid(); v_old boolean;
begin
 if v_user is null or not public.is_super_admin(v_user) then raise exception 'forbidden' using errcode='42501'; end if;
 if p_tenant_id is null or p_is_active is null then raise exception 'invalid_tenant_status_request' using errcode='22023'; end if;
 select is_active into v_old from public.tenants where id=p_tenant_id for update;
 if not found then raise exception 'tenant_not_found' using errcode='P0002'; end if;
 if v_old=p_is_active then return true; end if;
 update public.tenants set is_active=p_is_active,updated_at=now() where id=p_tenant_id;
 insert into public.audit_logs(tenant_id,user_id,action,entity_type,entity_id,old_data,new_data)
 values(p_tenant_id,v_user,'tenant.status_updated','tenant',p_tenant_id,
  jsonb_build_object('is_active',v_old),jsonb_build_object('is_active',p_is_active));
 return true;
end;
$$;


ALTER FUNCTION "public"."admin_set_tenant_status"("p_tenant_id" "uuid", "p_is_active" boolean) OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."admin_upsert_country_currency_rule"("p_country_code" "text", "p_currency_code" "text", "p_currency_symbol" "text", "p_locale_code" "text" DEFAULT 'en'::"text", "p_timezone_name" "text" DEFAULT NULL::"text", "p_enabled" boolean DEFAULT true, "p_reason" "text" DEFAULT 'country currency configuration'::"text") RETURNS "jsonb"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'public', 'auth', 'pg_temp'
    AS $_$
declare v_old jsonb; v_new jsonb; v_user uuid := auth.uid();
begin
  if v_user is null or not exists(select 1 from public.user_roles where user_id=v_user and role::text='super_admin') then
    raise exception 'platform super administrator required' using errcode='42501';
  end if;
  if p_country_code !~ '^[A-Z]{2}$' or p_currency_code !~ '^[A-Z]{3}$' then
    raise exception 'invalid ISO country or currency code' using errcode='22023';
  end if;
  select to_jsonb(r) into v_old from public.country_currency_rules r where country_code=p_country_code;
  insert into public.country_currency_rules(country_code,currency_code,currency_symbol,locale_code,timezone_name,enabled,source,updated_by)
  values(p_country_code,p_currency_code,p_currency_symbol,coalesce(nullif(p_locale_code,''),'en'),p_timezone_name,p_enabled,'admin',v_user)
  on conflict(country_code) do update set currency_code=excluded.currency_code,currency_symbol=excluded.currency_symbol,
    locale_code=excluded.locale_code,timezone_name=excluded.timezone_name,enabled=excluded.enabled,source='admin',updated_by=v_user,updated_at=now();
  select to_jsonb(r) into v_new from public.country_currency_rules r where country_code=p_country_code;
  insert into public.audit_logs(user_id,action,entity_type,entity_id,old_data,new_data)
  values(v_user,'country_currency_rule.upsert','country_currency_rule',null,
    coalesce(v_old,'{}'::jsonb),v_new || jsonb_build_object('reason',p_reason));
  return v_new;
end $_$;


ALTER FUNCTION "public"."admin_upsert_country_currency_rule"("p_country_code" "text", "p_currency_code" "text", "p_currency_symbol" "text", "p_locale_code" "text", "p_timezone_name" "text", "p_enabled" boolean, "p_reason" "text") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."admin_upsert_feature_control"("p_feature_key" "text", "p_enabled" boolean, "p_rollout_percentage" integer, "p_release_state" "text", "p_config" "jsonb", "p_reason" "text") RETURNS "jsonb"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'public', 'auth', 'pg_temp'
    AS $_$
DECLARE v_old jsonb;v_new jsonb;v_user uuid:=auth.uid();
BEGIN
 IF v_user IS NULL OR NOT EXISTS(SELECT 1 FROM public.user_roles WHERE user_id=v_user AND role::text='super_admin') THEN
   RAISE EXCEPTION 'platform super administrator required' USING ERRCODE='42501';
 END IF;
 IF p_feature_key !~ '^[a-z][a-z0-9_.-]{1,119}$'
    OR p_rollout_percentage NOT BETWEEN 0 AND 100
    OR p_release_state NOT IN ('draft','canary','released','paused','rolled_back')
    OR length(trim(coalesce(p_reason,'')))<3 THEN
   RAISE EXCEPTION 'invalid feature release configuration' USING ERRCODE='22023';
 END IF;
 IF p_release_state='canary' AND (p_rollout_percentage<1 OR p_rollout_percentage>99 OR NOT p_enabled) THEN
   RAISE EXCEPTION 'canary requires enabled=true and rollout between 1 and 99 percent' USING ERRCODE='22023';
 END IF;
 IF p_release_state='released' AND (p_rollout_percentage<>100 OR NOT p_enabled) THEN
   RAISE EXCEPTION 'released state requires enabled=true and 100 percent rollout' USING ERRCODE='22023';
 END IF;
 IF p_release_state IN ('draft','paused','rolled_back') AND p_enabled THEN
   RAISE EXCEPTION 'draft, paused and rolled_back states must be disabled' USING ERRCODE='22023';
 END IF;
 SELECT to_jsonb(f) INTO v_old FROM public.platform_feature_controls f WHERE feature_key=p_feature_key;
 IF p_release_state='released' AND (v_old IS NULL OR v_old->>'release_state' NOT IN ('canary','released')) THEN
   RAISE EXCEPTION 'first release must pass through canary before full release' USING ERRCODE='22023';
 END IF;
 INSERT INTO public.platform_feature_controls(feature_key,enabled,rollout_percentage,release_state,config,change_reason,updated_by)
 VALUES(p_feature_key,p_enabled,p_rollout_percentage,p_release_state,coalesce(p_config,'{}'::jsonb),p_reason,v_user)
 ON CONFLICT(feature_key) DO UPDATE SET enabled=excluded.enabled,rollout_percentage=excluded.rollout_percentage,
   release_state=excluded.release_state,config=excluded.config,change_reason=excluded.change_reason,updated_by=v_user,updated_at=now();
 SELECT to_jsonb(f) INTO v_new FROM public.platform_feature_controls f WHERE feature_key=p_feature_key;
 INSERT INTO public.audit_logs(user_id,action,entity_type,entity_id,old_data,new_data)
 VALUES(v_user,'platform_feature_control.upsert','platform_feature_control',null,coalesce(v_old,'{}'::jsonb),v_new);
 RETURN v_new;
END $_$;


ALTER FUNCTION "public"."admin_upsert_feature_control"("p_feature_key" "text", "p_enabled" boolean, "p_rollout_percentage" integer, "p_release_state" "text", "p_config" "jsonb", "p_reason" "text") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."apply_stream_provider_event"("p_provider_key" "text", "p_provider_reference" "text", "p_event_id" "text", "p_event_type" "text", "p_payload" "jsonb" DEFAULT '{}'::"jsonb") RETURNS "jsonb"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'public', 'pg_temp'
    AS $$
DECLARE
  v_stream public.live_streams%rowtype; v_log_id uuid;
  v_next public.broadcast_lifecycle_status; v_now timestamptz:=now();
  v_replay_url text; v_transitioned boolean:=false;
BEGIN
  IF coalesce(auth.role(),'') <> 'service_role' THEN RAISE EXCEPTION 'service_role_required' USING ERRCODE='42501'; END IF;
  IF nullif(trim(p_provider_key),'') IS NULL OR nullif(trim(p_provider_reference),'') IS NULL
     OR nullif(trim(p_event_id),'') IS NULL OR length(p_event_id)>255 THEN RAISE EXCEPTION 'invalid_provider_event'; END IF;
  SELECT * INTO v_stream FROM public.live_streams WHERE metadata->>'provider'=p_provider_key
    AND metadata->>'provider_reference'=p_provider_reference FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'provider_stream_not_found'; END IF;
  INSERT INTO public.stream_provider_event_logs(provider_key,provider_event_id,event_type,stream_id,payload)
  VALUES(p_provider_key,p_event_id,p_event_type,v_stream.id,coalesce(p_payload,'{}'::jsonb))
  ON CONFLICT(provider_key,provider_event_id) DO NOTHING RETURNING id INTO v_log_id;
  IF v_log_id IS NULL THEN RETURN jsonb_build_object('received',true,'duplicate',true,'lifecycle_status',v_stream.lifecycle_status); END IF;
  v_next:=v_stream.lifecycle_status;
  CASE p_event_type
    WHEN 'stream.connected' THEN IF v_next IN ('WAITING_FOR_ENCODER','ENCODER_DISCONNECTED') THEN v_next:='ENCODER_CONNECTED';v_transitioned:=true;END IF;
    WHEN 'stream.active' THEN IF v_next IN ('WAITING_FOR_ENCODER','ENCODER_CONNECTED','ENCODER_DISCONNECTED') THEN v_next:='LIVE';v_transitioned:=true;END IF;
    WHEN 'stream.disconnected' THEN IF v_next IN ('LIVE','ENCODER_CONNECTED') THEN v_next:='ENCODER_DISCONNECTED';v_transitioned:=true;END IF;
    WHEN 'stream.ended' THEN IF v_next IN ('LIVE','ENCODER_DISCONNECTED','ENCODER_CONNECTED','ENDING') THEN v_next:='PROCESSING_REPLAY';v_transitioned:=true;END IF;
    WHEN 'recording.ready' THEN IF v_next IN ('LIVE','ENCODER_DISCONNECTED','ENCODER_CONNECTED','PROCESSING_REPLAY') THEN v_next:='REPLAY_AVAILABLE';v_transitioned:=true;END IF;
    WHEN 'recording.failed' THEN IF v_next IN ('LIVE','ENCODER_DISCONNECTED','ENCODER_CONNECTED','PROCESSING_REPLAY') THEN v_next:='REPLAY_FAILED';v_transitioned:=true;END IF;
    ELSE v_transitioned:=false;
  END CASE;
  IF NOT v_transitioned THEN
    UPDATE public.stream_provider_event_logs SET processed_at=v_now WHERE id=v_log_id;
    RETURN jsonb_build_object('received',true,'ignored',true,'lifecycle_status',v_stream.lifecycle_status);
  END IF;
  v_replay_url:=CASE WHEN p_event_type='recording.ready' THEN nullif(p_payload->>'replay_url','') ELSE v_stream.vod_replay_asset_url END;
  UPDATE public.live_streams SET
    lifecycle_status=v_next,
    status=CASE WHEN v_next='LIVE' THEN 'live' WHEN v_next IN ('PROCESSING_REPLAY','REPLAY_AVAILABLE','REPLAY_FAILED') THEN 'ended' ELSE status END,
    encoder_connected_at=CASE WHEN p_event_type='stream.connected' THEN v_now ELSE encoder_connected_at END,
    actual_started_at=CASE WHEN p_event_type='stream.active' AND actual_started_at IS NULL THEN v_now ELSE actual_started_at END,
    actual_ended_at=CASE WHEN p_event_type IN ('stream.ended','recording.ready','recording.failed') THEN coalesce(actual_ended_at,v_now) ELSE actual_ended_at END,
    reconnect_grace_expires_at=CASE WHEN p_event_type='stream.disconnected' THEN v_now+interval '5 minutes'
      WHEN p_event_type IN ('stream.connected','stream.active','stream.ended','recording.ready','recording.failed') THEN NULL ELSE reconnect_grace_expires_at END,
    vod_replay_asset_url=coalesce(v_replay_url,vod_replay_asset_url),
    playback_url=CASE WHEN p_event_type='recording.ready' THEN coalesce(v_replay_url,playback_url) ELSE playback_url END,
    updated_at=v_now WHERE id=v_stream.id;
  IF p_event_type IN ('stream.active','stream.ended','recording.ready','recording.failed') THEN
    UPDATE public.screenings SET
      lifecycle=CASE WHEN p_event_type='stream.active' THEN 'live' WHEN p_event_type='stream.ended' THEN 'ended'
        WHEN p_event_type='recording.ready' THEN 'replay' WHEN p_event_type='recording.failed' THEN 'ended' ELSE lifecycle END,
      live_started_at=CASE WHEN p_event_type='stream.active' THEN coalesce(live_started_at,v_now) ELSE live_started_at END,
      live_ended_at=CASE WHEN p_event_type IN ('stream.ended','recording.ready','recording.failed') THEN coalesce(live_ended_at,v_now) ELSE live_ended_at END,
      live_recording_status=CASE WHEN p_event_type='recording.ready' THEN 'ready' WHEN p_event_type='recording.failed' THEN 'failed' ELSE live_recording_status END,
      live_replay_ready_at=CASE WHEN p_event_type='recording.ready' THEN coalesce(live_replay_ready_at,v_now) ELSE live_replay_ready_at END,
      updated_at=v_now WHERE id=(v_stream.metadata->>'screening_id')::uuid AND tenant_id=v_stream.tenant_id;
  END IF;
  IF p_event_type IN ('stream.ended','recording.ready','recording.failed') THEN
    UPDATE public.content c SET
      type='vod',status='draft',
      video_url=CASE WHEN p_event_type='recording.ready' THEN coalesce(v_replay_url,c.video_url) ELSE c.video_url END,
      metadata=coalesce(c.metadata,'{}'::jsonb) || jsonb_build_object(
        'content_context','vod','release_strategy','on_demand',
        'replay_from_live',jsonb_build_object(
          'source_screening_id',v_stream.metadata->>'screening_id',
          'source_stream_id',v_stream.id,'provider',p_provider_key,
          'provider_asset_id',p_payload->>'provider_asset_id',
          'recording_status',CASE WHEN p_event_type='recording.ready' THEN 'ready'
            WHEN p_event_type='recording.failed' THEN 'failed' ELSE 'processing' END,
          'ended_at',coalesce(v_stream.actual_ended_at,v_now)
        )
      ),updated_at=v_now
    WHERE c.id=(SELECT sc.content_id FROM public.screenings sc
      WHERE sc.id=(v_stream.metadata->>'screening_id')::uuid AND sc.tenant_id=v_stream.tenant_id)
      AND c.tenant_id=v_stream.tenant_id AND c.creator_id=v_stream.creator_id;
  END IF;
  IF p_event_type='recording.ready' THEN
    UPDATE public.tickets t SET valid_until=v_now+make_interval(hours=>coalesce((
      SELECT sc.replay_access_hours FROM public.screenings sc WHERE sc.id=(v_stream.metadata->>'screening_id')::uuid
        AND sc.replay_access_model='INCLUDED_WITH_TICKET'),87600))
    WHERE t.stream_id=v_stream.id AND t.ticket_type='live' AND t.revoked_at IS NULL
      AND EXISTS(SELECT 1 FROM public.screenings sc WHERE sc.id=(v_stream.metadata->>'screening_id')::uuid
        AND sc.replay_access_model='INCLUDED_WITH_TICKET');
  END IF;
  UPDATE public.stream_provider_event_logs SET processed_at=v_now WHERE id=v_log_id;
  RETURN jsonb_build_object('received',true,'duplicate',false,'lifecycle_status',v_next,'stream_id',v_stream.id);
END $$;


ALTER FUNCTION "public"."apply_stream_provider_event"("p_provider_key" "text", "p_provider_reference" "text", "p_event_id" "text", "p_event_type" "text", "p_payload" "jsonb") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."apply_support_ticket_sla"() RETURNS "trigger"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'public', 'pg_temp'
    AS $$
declare
  v_response integer;
  v_resolution integer;
begin
  select first_response_minutes, resolution_minutes
    into v_response, v_resolution
  from public.support_sla_policies
  where priority = new.priority and is_active;
  if v_response is null then
    v_response := case new.priority when 'urgent' then 60 when 'high' then 240 when 'low' then 2880 else 1440 end;
    v_resolution := case new.priority when 'urgent' then 240 when 'high' then 1440 when 'low' then 10080 else 4320 end;
  end if;
  new.first_response_due_at := coalesce(new.first_response_due_at, public.support_add_business_minutes(now(), v_response));
  new.resolution_due_at := coalesce(new.resolution_due_at, public.support_add_business_minutes(now(), v_resolution));
  return new;
end;
$$;


ALTER FUNCTION "public"."apply_support_ticket_sla"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."assert_personal_wallet_ticket_owner"("p_user_id" "uuid") RETURNS boolean
    LANGUAGE "sql" STABLE
    SET "search_path" TO 'public', 'pg_temp'
    AS $$
  SELECT auth.uid() IS NOT NULL AND auth.uid() = p_user_id
$$;


ALTER FUNCTION "public"."assert_personal_wallet_ticket_owner"("p_user_id" "uuid") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."audit_creator_content_insert"() RETURNS "trigger"
    LANGUAGE "plpgsql"
    SET "search_path" TO 'public', 'pg_temp'
    AS $$
begin
  insert into public.creator_content_lifecycle_audit(content_id,actor_id,from_state,to_state,reason)
  values(new.id,auth.uid(),null,new.lifecycle_state,'content_created');
  return new;
end $$;


ALTER FUNCTION "public"."audit_creator_content_insert"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."authorize_legacy_screening_ticket_playback"("p_watch_code" "text", "p_email" "text", "p_session_token_hash" "text", "p_country_code" "text", "p_provider_expires_at" timestamp with time zone) RETURNS "jsonb"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'public', 'auth', 'pg_temp'
    AS $_$
declare
 v_ticket public.screening_tickets%rowtype;
 v_screening public.screenings%rowtype;
 v_now timestamptz:=now();
 v_country text:=upper(left(coalesce(p_country_code,''),2));
 v_same_session boolean;
 v_max_streams integer;
 v_active_sessions integer:=0;
begin
 if coalesce(current_setting('request.jwt.claim.role',true),'')<>'service_role' then raise exception 'forbidden' using errcode='42501'; end if;
 if coalesce(p_watch_code,'')='' or coalesce(p_email,'')='' or p_session_token_hash !~ '^[a-f0-9]{64}$' or p_provider_expires_at is null then raise exception 'invalid_playback_request' using errcode='22023'; end if;
 select st.* into v_ticket from public.screening_tickets st where st.watch_code=p_watch_code and lower(st.email)=lower(trim(p_email)) for update;
 if not found then raise exception 'ticket_not_found' using errcode='P0002'; end if;
 if v_ticket.payment_status<>'completed' then raise exception 'payment_not_confirmed' using errcode='42501'; end if;
 if v_ticket.refunded_at is not null then raise exception 'ticket_refunded' using errcode='42501'; end if;
 if v_ticket.expires_at is null or v_ticket.expires_at<=v_now then raise exception 'ticket_expired' using errcode='42501'; end if;
 select s.* into v_screening from public.screenings s where s.id=v_ticket.screening_id for update;
 if not found or v_screening.status<>'published' or v_screening.lifecycle in ('cancelled','archived') then raise exception 'screening_unavailable' using errcode='42501'; end if;
 if coalesce(v_screening.event_visibility,'public')='private' or coalesce(v_screening.invite_only,false) then
  if not exists(
   select 1 from public.event_access_invites i
   where i.screening_id=v_ticket.screening_id
    and lower(i.invited_email)=lower(trim(v_ticket.email))
    and i.status='accepted'
    and i.accepted_at is not null
    and (i.expires_at is null or i.expires_at>v_now)
    and (i.invited_user_id is null or i.invited_user_id=v_ticket.user_id)
  ) then
   raise exception 'private_screening_invitation_required' using errcode='42501';
  end if;
 end if;
 if cardinality(coalesce(v_screening.blocked_countries,'{}'::text[]))>0 and v_country=any(v_screening.blocked_countries) then raise exception 'territory_not_permitted' using errcode='42501'; end if;
 if cardinality(coalesce(v_screening.allowed_countries,'{}'::text[]))>0 and (v_country='' or not (v_country=any(v_screening.allowed_countries))) then raise exception 'territory_not_permitted' using errcode='42501'; end if;
 if v_ticket.first_played_at is not null and v_ticket.access_hours is not null and v_now>v_ticket.first_played_at+make_interval(hours=>v_ticket.access_hours) then raise exception 'viewing_window_expired' using errcode='42501'; end if;
 if p_provider_expires_at<=v_now or p_provider_expires_at>least(v_ticket.expires_at,v_now+interval '4 hours') then raise exception 'invalid_provider_grant_expiry' using errcode='22023'; end if;
 v_same_session:=v_ticket.active_session_token=p_session_token_hash;
 if v_ticket.active_session_token is not null and v_ticket.active_session_expires_at is not null and v_ticket.active_session_expires_at>v_now and not v_same_session then raise exception 'ticket_already_streaming' using errcode='42501'; end if;
 v_max_streams:=coalesce(v_screening.max_streams_per_ticket,5);
 if not v_same_session and v_max_streams>0 and coalesce(v_ticket.stream_count,0)>=v_max_streams then raise exception 'ticket_stream_limit_reached' using errcode='42501'; end if;
 if not v_same_session then
  select
   (select count(*) from public.screening_playback_sessions ps where ps.screening_id=v_ticket.screening_id and ps.revoked_at is null and ps.expires_at>v_now)
   +
   (select count(*) from public.screening_tickets st where st.screening_id=v_ticket.screening_id and st.id<>v_ticket.id and st.active_session_token is not null and st.active_session_expires_at>v_now)
  into v_active_sessions;
  if coalesce(v_screening.max_concurrent_streams,0)>0 and v_active_sessions>=v_screening.max_concurrent_streams then raise exception 'screening_concurrency_limit_reached' using errcode='42501'; end if;
 end if;
 update public.screening_tickets set first_played_at=coalesce(first_played_at,v_now),
  stream_count=case when v_same_session then coalesce(stream_count,0) when v_max_streams>0 then coalesce(stream_count,0)+1 else coalesce(stream_count,0) end,
  active_session_token=p_session_token_hash,active_session_started_at=v_now,active_session_expires_at=p_provider_expires_at,last_country=nullif(v_country,'')
 where id=v_ticket.id;
 return jsonb_build_object('ticket_id',v_ticket.id,'screening_id',v_ticket.screening_id,'content_id',v_screening.content_id,
  'session_expires_at',p_provider_expires_at,'streams_remaining',case when v_max_streams>0 then greatest(0,v_max_streams-(case when v_same_session then coalesce(v_ticket.stream_count,0) else coalesce(v_ticket.stream_count,0)+1 end)) else null end,
  'max_streams',case when v_max_streams>0 then v_max_streams else null end,'max_concurrent',coalesce(v_screening.max_concurrent_streams,1));
end;
$_$;


ALTER FUNCTION "public"."authorize_legacy_screening_ticket_playback"("p_watch_code" "text", "p_email" "text", "p_session_token_hash" "text", "p_country_code" "text", "p_provider_expires_at" timestamp with time zone) OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."authorize_screening_ticket_playback"("p_screening_id" "uuid", "p_session_token_hash" "text", "p_country_code" "text" DEFAULT NULL::"text", "p_mode" "text" DEFAULT 'live'::"text") RETURNS TABLE("ticket_id" "uuid", "session_expires_at" timestamp with time zone, "session_id" "uuid")
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'public', 'pg_temp'
    AS $_$
declare
 v_user uuid:=auth.uid();
 v_screening public.screenings%rowtype;
 v_ticket public.tickets%rowtype;
 v_session uuid;
 v_expiry timestamptz;
 v_country text:=upper(left(coalesce(p_country_code,''),2));
 v_now timestamptz:=now();
 v_active_sessions integer:=0;
begin
 if v_user is null then raise exception 'authentication_required'; end if;
 if p_mode not in ('live','replay') or p_session_token_hash !~ '^[a-f0-9]{64}$' then raise exception 'invalid_playback_session'; end if;
 select * into v_screening from public.screenings where id=p_screening_id and status='published' for update;
 if not found or v_screening.lifecycle in ('cancelled','archived') then raise exception 'screening_unavailable'; end if;
 if cardinality(coalesce(v_screening.allowed_countries,'{}'::text[]))>0 and (v_country='' or not (v_country=any(v_screening.allowed_countries))) then raise exception 'territory_not_permitted'; end if;
 if v_country<>'' and v_country=any(coalesce(v_screening.blocked_countries,'{}'::text[])) then raise exception 'territory_not_permitted'; end if;
 select * into v_ticket from public.tickets
 where stream_id in (select id from public.live_streams where metadata->>'screening_id'=p_screening_id::text)
   and user_id=v_user and revoked_at is null and valid_from<=v_now and valid_until>v_now
   and (ticket_type='combo' or ticket_type::text=p_mode)
 order by created_at desc limit 1 for update;
 if not found then raise exception 'valid_ticket_required'; end if;
 if v_ticket.active_session_expires_at is not null and v_ticket.active_session_expires_at>v_now then raise exception 'ticket_already_streaming'; end if;
 if coalesce(v_screening.max_streams_per_ticket,0)>0 and coalesce(v_ticket.stream_count,0)>=v_screening.max_streams_per_ticket then raise exception 'ticket_stream_limit_reached'; end if;
 select
   (select count(*) from public.screening_playback_sessions ps where ps.screening_id=p_screening_id and ps.revoked_at is null and ps.expires_at>v_now)
   +
   (select count(*) from public.screening_tickets st where st.screening_id=p_screening_id and st.active_session_token is not null and st.active_session_expires_at>v_now)
 into v_active_sessions;
 if coalesce(v_screening.max_concurrent_streams,0)>0 and v_active_sessions>=v_screening.max_concurrent_streams then raise exception 'screening_concurrency_limit_reached'; end if;
 v_expiry:=least(v_ticket.valid_until,v_now+interval '60 minutes');
 insert into public.screening_playback_sessions(tenant_id,screening_id,ticket_id,user_id,session_token_hash,country_code,expires_at)
 values(v_ticket.tenant_id,p_screening_id,v_ticket.id,v_user,p_session_token_hash,nullif(v_country,''),v_expiry)
 returning id into v_session;
 update public.tickets set stream_count=coalesce(stream_count,0)+1,active_session_token=p_session_token_hash,active_session_started_at=v_now,active_session_expires_at=v_expiry where id=v_ticket.id;
 return query select v_ticket.id,v_expiry,v_session;
end;$_$;


ALTER FUNCTION "public"."authorize_screening_ticket_playback"("p_screening_id" "uuid", "p_session_token_hash" "text", "p_country_code" "text", "p_mode" "text") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."capture_canary_health_anomaly"() RETURNS "trigger"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'public', 'pg_temp'
    AS $$
declare v_rollout public.platform_release_rollouts%rowtype;v_total integer;v_failures integer;v_error_rate numeric;v_p95 numeric;v_window_start timestamptz;v_dedupe text;
begin
 select * into v_rollout from public.platform_release_rollouts where id=new.rollout_id;
 if not found or v_rollout.state not in ('canary','approved') then return new;end if;
 v_window_start:=now()-make_interval(secs=>v_rollout.health_window_seconds);
 select count(*)::integer,count(*) filter(where not success)::integer,coalesce(percentile_cont(0.95) within group(order by latency_ms),0)
 into v_total,v_failures,v_p95 from public.platform_release_observations where rollout_id=v_rollout.id and observed_at>=v_window_start;
 if v_total<v_rollout.minimum_samples then return new;end if;
 v_error_rate:=v_failures::numeric/nullif(v_total,0);
 if v_error_rate<=v_rollout.error_rate_threshold and v_p95<=v_rollout.latency_p95_threshold_ms then return new;end if;
 v_dedupe:='canary:'||v_rollout.id::text||':'||to_char(date_trunc('minute',now()),'YYYYMMDDHH24MI');
 insert into public.platform_security_alerts(dedupe_key,severity,event_key,entity_type,entity_id,summary,details)
 values(v_dedupe,case when v_error_rate>v_rollout.error_rate_threshold*2 or v_p95>v_rollout.latency_p95_threshold_ms*2 then 'critical' else 'high' end,
  'release.canary_health_anomaly','platform_release_rollout',v_rollout.id,'Canary health thresholds breached for release '||v_rollout.release_key,
  jsonb_build_object('release_key',v_rollout.release_key,'samples',v_total,'failures',v_failures,'error_rate',v_error_rate,'error_rate_threshold',v_rollout.error_rate_threshold,
   'p95_latency_ms',v_p95,'p95_latency_threshold_ms',v_rollout.latency_p95_threshold_ms,'health_window_seconds',v_rollout.health_window_seconds))
 on conflict do nothing;
 return new;
end $$;


ALTER FUNCTION "public"."capture_canary_health_anomaly"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."capture_platform_security_alert"() RETURNS "trigger"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'public', 'pg_temp'
    AS $$
declare v_action text:=lower(coalesce(new.action,''));v_severity text;
begin
 if v_action !~ '(role|impersonat|wallet|withdrawal|provider|secret|vault|release|chargeback|refund|payout|branding|feature_control|country_currency|public_site_url|setting_update|permission|moderation|fraud)' then return new;end if;
 if v_action ~ '(super_admin|chargeback|fraud|rollback|secret_rotat|provider_removed|permission_escalat)' then v_severity:='critical';else v_severity:='high';end if;
 insert into public.platform_security_alerts(source_audit_id,dedupe_key,severity,event_key,actor_id,entity_type,entity_id,summary,details)
 values(new.id,'audit:'||new.id::text,v_severity,new.action,new.user_id,new.entity_type,new.entity_id,
  left(new.action||' on '||coalesce(new.entity_type,'platform'),240),
  jsonb_build_object('action',new.action,'entity_type',new.entity_type,'entity_id',new.entity_id))
 on conflict do nothing;
 return new;
end $$;


ALTER FUNCTION "public"."capture_platform_security_alert"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."cast_screening_poll_vote"("p_poll_id" "uuid", "p_option_id" "uuid") RETURNS "jsonb"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'public'
    AS $$
DECLARE v_poll public.screening_polls%rowtype; v_user uuid := auth.uid();
BEGIN
 IF v_user IS NULL THEN RAISE EXCEPTION 'authentication_required' USING ERRCODE='42501'; END IF;
 SELECT * INTO v_poll FROM public.screening_polls WHERE id=p_poll_id FOR UPDATE;
 IF NOT FOUND OR NOT v_poll.is_active OR (v_poll.closes_at IS NOT NULL AND v_poll.closes_at<=now()) THEN
   RAISE EXCEPTION 'poll_closed_or_unavailable';
 END IF;
 IF NOT (
   EXISTS (SELECT 1 FROM public.screening_tickets st WHERE st.screening_id=v_poll.screening_id
     AND st.user_id=v_user AND st.payment_status='completed' AND st.refunded_at IS NULL AND st.expires_at>now())
   OR EXISTS (SELECT 1 FROM public.tickets t WHERE t.user_id=v_user AND t.revoked_at IS NULL
     AND t.valid_from<=now() AND t.valid_until>now() AND t.metadata->>'screening_id'=v_poll.screening_id::text)
 ) THEN RAISE EXCEPTION 'verified_ticket_required' USING ERRCODE='42501'; END IF;
 IF NOT EXISTS (SELECT 1 FROM public.screening_poll_options WHERE id=p_option_id AND poll_id=p_poll_id) THEN
   RAISE EXCEPTION 'invalid_poll_option';
 END IF;
 INSERT INTO public.screening_poll_votes(poll_id,option_id,user_id)
 VALUES(p_poll_id,p_option_id,v_user)
 ON CONFLICT(poll_id,user_id) DO UPDATE SET option_id=EXCLUDED.option_id,created_at=now();
 RETURN jsonb_build_object('success',true,'poll_id',p_poll_id,'option_id',p_option_id);
END;
$$;


ALTER FUNCTION "public"."cast_screening_poll_vote"("p_poll_id" "uuid", "p_option_id" "uuid") OWNER TO "postgres";

SET default_tablespace = '';

SET default_table_access_method = "heap";


CREATE TABLE IF NOT EXISTS "public"."event_notification_outbox" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "tenant_id" "uuid" NOT NULL,
    "screening_id" "uuid",
    "live_stream_id" "uuid",
    "recipient_email" "text" NOT NULL,
    "recipient_user_id" "uuid",
    "notification_type" "text" NOT NULL,
    "idempotency_key" "text" NOT NULL,
    "payload" "jsonb" DEFAULT '{}'::"jsonb" NOT NULL,
    "status" "text" DEFAULT 'pending'::"text" NOT NULL,
    "scheduled_for" timestamp with time zone DEFAULT "now"() NOT NULL,
    "attempts" integer DEFAULT 0 NOT NULL,
    "last_error" "text",
    "sent_at" timestamp with time zone,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "content_id" "uuid",
    CONSTRAINT "event_notification_outbox_notification_type_check" CHECK (("notification_type" = ANY (ARRAY['ticket_confirmation'::"text", 'early_bird_access'::"text", 'event_reminder'::"text", 'event_started'::"text", 'private_invitation'::"text", 'event_cancelled'::"text", 'replay_ready'::"text", 'refund_update'::"text", 'contribution_received'::"text"]))),
    CONSTRAINT "event_notification_outbox_status_check" CHECK (("status" = ANY (ARRAY['pending'::"text", 'processing'::"text", 'sent'::"text", 'failed'::"text", 'cancelled'::"text"]))),
    CONSTRAINT "event_notification_outbox_target_check" CHECK (((((("screening_id" IS NOT NULL))::integer + (("live_stream_id" IS NOT NULL))::integer) + (("content_id" IS NOT NULL))::integer) = 1))
);


ALTER TABLE "public"."event_notification_outbox" OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."claim_event_notification_outbox"("p_limit" integer DEFAULT 50) RETURNS SETOF "public"."event_notification_outbox"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'public', 'pg_temp'
    AS $$
begin
 if auth.role()<>'service_role' then raise exception 'service_role_required' using errcode='42501'; end if;
 if p_limit<1 or p_limit>200 then raise exception 'invalid_batch_limit' using errcode='22023'; end if;
 return query
 with picked as (
  select id from public.event_notification_outbox
  where (status='pending' and scheduled_for<=now())
     or (status='processing' and created_at<now()-interval '15 minutes')
  order by scheduled_for,created_at
  limit p_limit
  for update skip locked
 )
 update public.event_notification_outbox o
 set status='processing',attempts=o.attempts+1,last_error=null
 from picked
 where o.id=picked.id
 returning o.*;
end;
$$;


ALTER FUNCTION "public"."claim_event_notification_outbox"("p_limit" integer) OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."claim_free_live_ticket"("p_screening_id" "uuid") RETURNS "jsonb"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'public', 'auth', 'pg_temp'
    AS $$
declare v_user uuid:=auth.uid();v_screening public.screenings%rowtype;v_stream public.live_streams%rowtype;v_ticket public.tickets%rowtype;v_expiry timestamptz;
begin
 if v_user is null then raise exception 'authentication_required' using errcode='42501';end if;
 select * into v_screening from public.screenings where id=p_screening_id and status='published' for share;
 if not found then raise exception 'screening_unavailable';end if;
 if v_screening.lifecycle in ('cancelled','archived') then raise exception 'event_no_longer_available';end if;
 if v_screening.access_model<>'FREE' or coalesce(v_screening.live_price_ngn,0)<>0 or coalesce(v_screening.live_price_usd,0)<>0 then raise exception 'free_admission_not_enabled';end if;
 if v_screening.event_visibility='private' or v_screening.invite_only then
  if not exists(select 1 from public.event_access_invites i where i.screening_id=v_screening.id and i.invited_user_id=v_user and i.status='accepted' and (i.expires_at is null or i.expires_at>now())) then
   raise exception 'accepted_event_invitation_required' using errcode='42501';
  end if;
 end if;
 if v_screening.sales_open_at is not null and now()<v_screening.sales_open_at then raise exception 'ticket_sales_not_open';end if;
 if v_screening.sales_close_at is not null and now()>=v_screening.sales_close_at then raise exception 'ticket_sales_closed';end if;
 select * into v_stream from public.live_streams where tenant_id=v_screening.tenant_id and metadata->>'screening_id'=v_screening.id::text and status in ('scheduled','live','starting') order by created_at desc limit 1 for share;
 if not found then raise exception 'stream_not_provisioned';end if;
 if v_screening.presale_enabled=false and v_stream.status='scheduled' and (v_screening.screening_date is null or v_screening.screening_date>now()) then raise exception 'advance_ticket_sales_disabled';end if;
 perform pg_advisory_xact_lock(hashtextextended(v_user::text||':'||v_stream.id::text,0));
 select * into v_ticket from public.tickets where stream_id=v_stream.id and user_id=v_user and ticket_type in ('live','combo') and revoked_at is null and valid_until>now() order by created_at desc limit 1;
 if found then return jsonb_build_object('claimed',true,'already_claimed',true,'ticket_id',v_ticket.id,'ticket_code',v_ticket.ticket_code,'stream_id',v_stream.id);end if;
 v_expiry:=coalesce(v_screening.screening_date,now())+interval '24 hours';
 if v_expiry<=now() then raise exception 'free_live_admission_expired';end if;
 insert into public.tickets(user_id,tenant_id,content_id,stream_id,ticket_type,ticket_code,price,currency,valid_from,valid_until,metadata)
 values(v_user,v_screening.tenant_id,v_screening.content_id,v_stream.id,'live',upper(substr(encode(extensions.gen_random_bytes(12),'hex'),1,16)),0,coalesce(v_screening.base_currency,'NGN'),now(),v_expiry,jsonb_build_object('screening_id',v_screening.id,'admission_model','FREE','source','free_live_claim'))
 returning * into v_ticket;
 return jsonb_build_object('claimed',true,'already_claimed',false,'ticket_id',v_ticket.id,'ticket_code',v_ticket.ticket_code,'stream_id',v_stream.id,'valid_until',v_ticket.valid_until);
end;
$$;


ALTER FUNCTION "public"."claim_free_live_ticket"("p_screening_id" "uuid") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."claim_free_replay_ticket"("p_screening_id" "uuid") RETURNS "jsonb"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'public', 'auth', 'pg_temp'
    AS $$
DECLARE
  v_user uuid := auth.uid();
  v_screening public.screenings%rowtype;
  v_stream public.live_streams%rowtype;
  v_ticket public.tickets%rowtype;
  v_expiry timestamptz;
BEGIN
  IF v_user IS NULL THEN RAISE EXCEPTION 'authentication_required' USING ERRCODE='42501'; END IF;
  SELECT * INTO v_screening FROM public.screenings
    WHERE id=p_screening_id AND status='published' FOR SHARE;
  IF NOT FOUND THEN RAISE EXCEPTION 'screening_unavailable'; END IF;
  IF v_screening.replay_access_model<>'FREE_REPLAY'
     OR v_screening.live_recording_status<>'ready'
     OR v_screening.live_replay_ready_at IS NULL THEN
    RAISE EXCEPTION 'free_replay_not_available';
  END IF;
  SELECT * INTO v_stream FROM public.live_streams
    WHERE tenant_id=v_screening.tenant_id
      AND metadata->>'screening_id'=v_screening.id::text
    ORDER BY created_at DESC LIMIT 1 FOR SHARE;
  IF NOT FOUND THEN RAISE EXCEPTION 'stream_not_found'; END IF;
  PERFORM pg_advisory_xact_lock(hashtextextended(v_user::text||':'||v_stream.id::text,0));
  SELECT * INTO v_ticket FROM public.tickets
    WHERE stream_id=v_stream.id AND user_id=v_user AND ticket_type IN ('replay','combo')
      AND revoked_at IS NULL AND valid_until>now()
    ORDER BY created_at DESC LIMIT 1;
  IF FOUND THEN
    RETURN jsonb_build_object('claimed',true,'already_claimed',true,
      'ticket_id',v_ticket.id,'ticket_code',v_ticket.ticket_code,'stream_id',v_stream.id);
  END IF;
  v_expiry := CASE WHEN v_screening.replay_access_hours IS NULL THEN now()+interval '10 years'
    ELSE v_screening.live_replay_ready_at+make_interval(hours=>v_screening.replay_access_hours) END;
  IF v_expiry<=now() THEN RAISE EXCEPTION 'free_replay_window_expired'; END IF;
  INSERT INTO public.tickets(
    user_id,tenant_id,content_id,stream_id,ticket_type,ticket_code,price,currency,
    valid_from,valid_until,metadata
  ) VALUES (
    v_user,v_screening.tenant_id,v_screening.content_id,v_stream.id,'replay',
    upper(substr(encode(extensions.gen_random_bytes(12),'hex'),1,16)),0,'NGN',
    now(),v_expiry,
    jsonb_build_object('screening_id',v_screening.id,'admission_model','FREE_REPLAY','source','free_replay_claim')
  ) RETURNING * INTO v_ticket;
  RETURN jsonb_build_object('claimed',true,'already_claimed',false,
    'ticket_id',v_ticket.id,'ticket_code',v_ticket.ticket_code,'stream_id',v_stream.id,
    'valid_until',v_ticket.valid_until);
END $$;


ALTER FUNCTION "public"."claim_free_replay_ticket"("p_screening_id" "uuid") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."claim_guest_tickets"() RETURNS integer
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'public', 'pg_temp'
    AS $$
declare v_user uuid:=auth.uid(); v_email text:=lower(trim(coalesce(auth.jwt()->>'email',''))); v_count integer;
begin
 if v_user is null or v_email='' then raise exception 'authenticated_email_required'; end if;
 update public.screening_tickets
 set user_id=v_user
 where user_id is null and lower(trim(email))=v_email and payment_status='completed';
 get diagnostics v_count=row_count;
 if v_count>0 then
  insert into public.audit_logs(user_id,action,entity_type,new_data)
  values(v_user,'guest.tickets.claimed','screening_ticket',jsonb_build_object('claimed_count',v_count));
 end if;
 return v_count;
end; $$;


ALTER FUNCTION "public"."claim_guest_tickets"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."claim_live_guest_ticket"("p_token_hash" "text") RETURNS "jsonb"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'public', 'pg_temp'
    AS $_$
declare
 v_user uuid:=auth.uid();
 v_email text;
 v_confirmed timestamptz;
 v_count integer;
begin
 if v_user is null then raise exception 'authentication_required'; end if;
 if p_token_hash !~ '^[a-f0-9]{64}$' then raise exception 'invalid_claim_token'; end if;
 select lower(email),email_confirmed_at into v_email,v_confirmed from auth.users where id=v_user;
 if v_email is null or v_confirmed is null then raise exception 'verified_account_email_required'; end if;
 update public.tickets set user_id=v_user,claimed_at=now(),claim_token_hash=null,guest_email=null
 where claim_token_hash=p_token_hash and user_id is null and lower(guest_email)=v_email and revoked_at is null;
 get diagnostics v_count=row_count;
 if v_count<>1 then raise exception 'ticket_claim_failed'; end if;
 return jsonb_build_object('claimed',true);
end
$_$;


ALTER FUNCTION "public"."claim_live_guest_ticket"("p_token_hash" "text") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."claim_live_payment_email"("p_reference" "text") RETURNS boolean
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'public', 'pg_temp'
    AS $$
DECLARE v_id uuid;
BEGIN
 IF current_setting('request.jwt.claim.role',true)<>'service_role' THEN RAISE EXCEPTION 'forbidden' USING ERRCODE='42501'; END IF;
 UPDATE public.live_payment_orders
 SET email_delivery_claimed_at=now(),updated_at=now()
 WHERE provider_reference=p_reference AND status IN ('pending','paid') AND email_sent_at IS NULL
   AND (email_delivery_claimed_at IS NULL OR email_delivery_claimed_at < now()-interval '2 minutes')
 RETURNING id INTO v_id;
 RETURN v_id IS NOT NULL;
END;
$$;


ALTER FUNCTION "public"."claim_live_payment_email"("p_reference" "text") OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."media_processing_jobs" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "upload_session_id" "uuid" NOT NULL,
    "content_id" "uuid",
    "idempotency_key" "text" NOT NULL,
    "status" "public"."media_processing_status" DEFAULT 'QUARANTINED'::"public"."media_processing_status" NOT NULL,
    "stage" "text" DEFAULT 'inspection'::"text" NOT NULL,
    "attempts" integer DEFAULT 0 NOT NULL,
    "max_attempts" integer DEFAULT 8 NOT NULL,
    "available_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "locked_at" timestamp with time zone,
    "locked_by" "text",
    "last_error" "text",
    "dead_lettered_at" timestamp with time zone,
    "quarantine_path" "text" NOT NULL,
    "clean_master_path" "text",
    "sha256" "text",
    "provenance" "jsonb" DEFAULT '{}'::"jsonb" NOT NULL,
    "renditions" "jsonb" DEFAULT '[]'::"jsonb" NOT NULL,
    "subtitles" "jsonb" DEFAULT '[]'::"jsonb" NOT NULL,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "updated_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    CONSTRAINT "media_processing_jobs_attempts_check" CHECK (("attempts" >= 0)),
    CONSTRAINT "media_processing_jobs_max_attempts_check" CHECK ((("max_attempts" >= 1) AND ("max_attempts" <= 20))),
    CONSTRAINT "media_processing_jobs_quarantine_path_check" CHECK (("quarantine_path" ~~ 'quarantine/%'::"text")),
    CONSTRAINT "media_processing_jobs_renditions_check" CHECK (("jsonb_typeof"("renditions") = 'array'::"text")),
    CONSTRAINT "media_processing_jobs_sha256_check" CHECK ((("sha256" IS NULL) OR ("sha256" ~ '^[a-f0-9]{64}$'::"text"))),
    CONSTRAINT "media_processing_jobs_stage_check" CHECK (("stage" = ANY (ARRAY['inspection'::"text", 'malware_scan'::"text", 'promotion'::"text", 'transcode'::"text", 'package'::"text", 'complete'::"text"]))),
    CONSTRAINT "media_processing_jobs_subtitles_check" CHECK (("jsonb_typeof"("subtitles") = 'array'::"text"))
);

ALTER TABLE ONLY "public"."media_processing_jobs" FORCE ROW LEVEL SECURITY;


ALTER TABLE "public"."media_processing_jobs" OWNER TO "postgres";


COMMENT ON TABLE "public"."media_processing_jobs" IS '@graphql({"description":"Backend-only durable media processing queue. Quarantine objects are never directly readable by browser roles."})';



CREATE OR REPLACE FUNCTION "public"."claim_media_processing_jobs"("p_worker" "text", "p_limit" integer DEFAULT 5) RETURNS SETOF "public"."media_processing_jobs"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'public', 'pg_temp'
    AS $$
begin
  if auth.role() is distinct from 'service_role' then
    raise exception 'service_role_required' using errcode='42501';
  end if;
  if p_worker is null or length(btrim(p_worker))<3 or p_limit not between 1 and 20 then
    raise exception 'invalid_worker_claim' using errcode='22023';
  end if;
  return query
  with picked as (
    select id from public.media_processing_jobs
    where status in ('QUARANTINED','RETRY_WAIT') and available_at<=now()
      and (locked_at is null or locked_at<now()-interval '15 minutes')
    order by available_at,created_at
    for update skip locked limit p_limit
  )
  update public.media_processing_jobs j set status='SCANNING',locked_at=now(),locked_by=p_worker,
    attempts=j.attempts+1,updated_at=now()
  from picked where j.id=picked.id returning j.*;
end $$;


ALTER FUNCTION "public"."claim_media_processing_jobs"("p_worker" "text", "p_limit" integer) OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."complete_event_contribution"("p_reference" "text", "p_transaction_id" "text", "p_amount_minor" bigint, "p_currency" "text") RETURNS "jsonb"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'public', 'pg_temp'
    AS $$
declare c public.event_contributions%rowtype;v_fee numeric;v_scale bigint;v_release_at timestamptz;v_hold_hours integer;
begin
 if current_setting('request.jwt.claim.role',true)<>'service_role' then raise exception 'forbidden' using errcode='42501';end if;
 select * into c from public.event_contributions where provider_reference=p_reference for update;
 if not found then raise exception 'contribution_not_found';end if;
 if c.amount_minor<>p_amount_minor or c.currency<>p_currency then raise exception 'contribution_payment_mismatch';end if;
 if c.status='paid' then return jsonb_build_object('success',true,'already_paid',true,'contribution_id',c.id,'contribution_type',c.contribution_type);end if;
 if c.status<>'pending' then raise exception 'contribution_not_pending';end if;
 v_fee:=least(coalesce(c.amount_major,c.amount_minor::numeric/100),greatest(0,coalesce(c.platform_fee_major,0)));
 v_scale:=case when c.currency in ('BIF','CLP','DJF','GNF','ISK','JPY','KMF','KRW','PYG','RWF','UGX','VND','VUV','XAF','XOF','XPF') then 1 when c.currency in ('BHD','IQD','JOD','KWD','LYD','OMR','TND') then 1000 else 100 end;
 update public.event_contributions set status='paid',provider_transaction_id=p_transaction_id,paid_at=now() where id=c.id;
 if c.target_kind='content' then v_hold_hours:=48;
 else v_hold_hours:=case when c.screening_id is not null then coalesce((select settlement_hold_hours from public.screenings where id=c.screening_id),48) else coalesce((select settlement_hold_hours from public.live_streams where id=c.live_stream_id),48) end;end if;
 insert into public.event_settlement_holds(tenant_id,creator_id,screening_id,live_stream_id,content_id,source_type,source_id,currency,gross_amount_minor,net_amount_minor,hold_status,hold_hours)
 values(c.tenant_id,c.creator_id,c.screening_id,c.live_stream_id,c.content_id,c.contribution_type,c.id,c.currency,c.amount_minor,greatest(0,c.amount_minor-round(v_fee*v_scale)::bigint),'held',v_hold_hours)
 on conflict(source_type,source_id) do nothing;
 select release_at into v_release_at from public.event_settlement_holds where source_type=c.contribution_type and source_id=c.id;
 insert into public.wallet_ledger(user_id,screening_id,event_contribution_id,gross,fee,net,currency,kind,settles_at)
 values(c.creator_id,c.screening_id,c.id,coalesce(c.amount_major,c.amount_minor::numeric/100),v_fee,coalesce(c.amount_major,c.amount_minor::numeric/100)-v_fee,c.currency,c.contribution_type,coalesce(v_release_at,'infinity'::timestamptz))
 on conflict(event_contribution_id,kind) where event_contribution_id is not null do nothing;
 return jsonb_build_object('success',true,'already_paid',false,'contribution_id',c.id,'contribution_type',c.contribution_type);
end;$$;


ALTER FUNCTION "public"."complete_event_contribution"("p_reference" "text", "p_transaction_id" "text", "p_amount_minor" bigint, "p_currency" "text") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."complete_guest_payment_order"("p_reference" "text", "p_transaction_id" "text", "p_amount_minor" bigint, "p_currency" "text") RETURNS "jsonb"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'public', 'pg_temp'
    AS $$
DECLARE
  v_role text := current_setting('request.jwt.claim.role', true);
  v_order public.guest_payment_orders%rowtype;
  v_ticket public.screening_tickets%rowtype;
  v_creator uuid;
  v_fee numeric := 0;
  v_scale bigint;
  v_fee_minor bigint;
  v_hold_id uuid;
  v_release_at timestamptz;
BEGIN
  IF v_role <> 'service_role' THEN
    RAISE EXCEPTION 'forbidden' USING ERRCODE = '42501';
  END IF;

  SELECT * INTO v_order
  FROM public.guest_payment_orders
  WHERE provider_reference = p_reference
  FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'order_not_found'; END IF;
  IF v_order.amount_minor <> p_amount_minor OR v_order.currency <> p_currency THEN
    RAISE EXCEPTION 'payment_mismatch';
  END IF;
  IF v_order.status = 'paid' THEN
    RETURN jsonb_build_object('already_paid', true, 'ticket_id', v_order.ticket_id);
  END IF;
  IF v_order.status <> 'pending' THEN RAISE EXCEPTION 'order_not_pending'; END IF;

  UPDATE public.guest_payment_orders
  SET status = 'paid', provider_transaction_id = p_transaction_id,
      paid_at = now(), updated_at = now()
  WHERE id = v_order.id;

  UPDATE public.screening_tickets
  SET payment_status = 'completed', payment_reference = p_reference,
      payment_method = v_order.provider
  WHERE id = v_order.ticket_id AND payment_status = 'pending';

  SELECT * INTO v_ticket
  FROM public.screening_tickets
  WHERE id = v_order.ticket_id
  FOR UPDATE;

  IF v_ticket.id IS NULL OR v_ticket.payment_status <> 'completed' OR v_ticket.refunded_at IS NOT NULL THEN
    RAISE EXCEPTION 'ticket_fulfillment_failed';
  END IF;

  SELECT c.creator_id INTO v_creator
  FROM public.screenings s
  JOIN public.content c ON c.id = s.content_id
  WHERE s.id = v_ticket.screening_id;

  v_fee := least(v_ticket.price, greatest(0, coalesce(v_order.platform_fee_major, 0)));
  v_scale := CASE
    WHEN v_order.currency IN ('BIF','CLP','DJF','GNF','ISK','JPY','KMF','KRW','PYG','RWF','UGX','VND','VUV','XAF','XOF','XPF') THEN 1
    WHEN v_order.currency IN ('BHD','IQD','JOD','KWD','LYD','OMR','TND') THEN 1000
    ELSE 100
  END;
  v_fee_minor := round(v_fee * v_scale)::bigint;

  IF v_creator IS NOT NULL THEN
    INSERT INTO public.event_settlement_holds(
      tenant_id, creator_id, screening_id, source_type, source_id, currency,
      gross_amount_minor, net_amount_minor, hold_status, hold_hours
    )
    SELECT v_ticket.tenant_id, v_creator, v_ticket.screening_id, 'ticket',
      v_ticket.id, v_order.currency, v_order.amount_minor,
      greatest(0, v_order.amount_minor - v_fee_minor), 'held',
      coalesce(s.settlement_hold_hours, 48)
    FROM public.screenings s
    WHERE s.id = v_ticket.screening_id
    ON CONFLICT (source_type, source_id) DO NOTHING
    RETURNING id, release_at INTO v_hold_id, v_release_at;

    IF v_hold_id IS NULL THEN
      SELECT id, release_at INTO v_hold_id, v_release_at
      FROM public.event_settlement_holds
      WHERE source_type = 'ticket' AND source_id = v_ticket.id;
    END IF;

    INSERT INTO public.wallet_ledger(
      user_id, ticket_id, screening_id, gross, fee, net, currency, kind, settles_at
    )
    VALUES(
      v_creator, v_ticket.id, v_ticket.screening_id, v_ticket.price, v_fee,
      v_ticket.price - v_fee, v_order.currency, 'sale',
      coalesce(v_release_at, 'infinity'::timestamptz)
    )
    ON CONFLICT(ticket_id, kind)
      WHERE ticket_id IS NOT NULL AND kind IN ('sale', 'refund')
    DO NOTHING;
  END IF;

  RETURN jsonb_build_object('already_paid', false, 'ticket_id', v_order.ticket_id);
END;
$$;


ALTER FUNCTION "public"."complete_guest_payment_order"("p_reference" "text", "p_transaction_id" "text", "p_amount_minor" bigint, "p_currency" "text") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."complete_live_payment_order"("p_reference" "text", "p_transaction_id" "text", "p_amount_minor" bigint, "p_currency" "text") RETURNS "jsonb"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'public', 'pg_temp'
    AS $$
declare o public.live_payment_orders%rowtype; s public.screenings%rowtype; l public.live_streams%rowtype; v_ticket uuid;
begin
 if current_setting('request.jwt.claim.role',true) <> 'service_role' then raise exception 'forbidden'; end if;
 select * into o from public.live_payment_orders where provider_reference=p_reference for update;
 if not found then raise exception 'order_not_found'; end if;
 if o.amount_minor<>p_amount_minor or o.currency<>p_currency then raise exception 'payment_mismatch'; end if;
 if o.status='paid' then select id into v_ticket from public.tickets where metadata->>'payment_reference'=p_reference limit 1; return jsonb_build_object('already_paid',true,'ticket_id',v_ticket); end if;
 if o.status<>'pending' then raise exception 'order_not_pending'; end if;
 select * into s from public.screenings where id=o.screening_id and tenant_id=o.tenant_id for share;
 select * into l from public.live_streams where id=o.stream_id and tenant_id=o.tenant_id for share;
 if s.id is null or l.id is null then raise exception 'event_unavailable'; end if;
 insert into public.tickets(user_id,tenant_id,content_id,stream_id,ticket_type,ticket_code,price,currency,valid_from,valid_until,metadata)
 values(o.user_id,o.tenant_id,s.content_id,o.stream_id,o.ticket_type,upper(substr(encode(extensions.gen_random_bytes(12),'hex'),1,16)),o.amount_minor::numeric/100,o.currency,
 case when o.ticket_type='replay' then coalesce(s.live_replay_ready_at,now()) else now() end,
 case when o.ticket_type='live' then coalesce(s.live_ended_at,now()+interval '24 hours') else coalesce(s.live_replay_ready_at,now())+make_interval(hours=>s.replay_access_hours) end,
 jsonb_build_object('payment_reference',p_reference,'provider',o.provider,'transaction_id',p_transaction_id,'screening_id',s.id))
 returning id into v_ticket;
 update public.live_payment_orders set status='paid',provider_transaction_id=p_transaction_id,paid_at=now(),updated_at=now() where id=o.id;
 return jsonb_build_object('already_paid',false,'ticket_id',v_ticket);
end $$;


ALTER FUNCTION "public"."complete_live_payment_order"("p_reference" "text", "p_transaction_id" "text", "p_amount_minor" bigint, "p_currency" "text") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."complete_live_payment_order"("p_reference" "text", "p_transaction_id" "text", "p_amount_minor" bigint, "p_currency" "text", "p_claim_token_hash" "text" DEFAULT NULL::"text") RETURNS "jsonb"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'public', 'pg_temp'
    AS $$
declare
  o public.live_payment_orders%rowtype;
  s public.screenings%rowtype;
  l public.live_streams%rowtype;
  t public.tickets%rowtype;
  v_until timestamptz;
  v_from timestamptz;
  v_amount_major numeric;
  v_fee numeric;
  v_creator uuid;
  v_hold_id uuid;
  v_release_at timestamptz;
  v_scale bigint;
  v_hold_hours integer;
begin
  if current_setting('request.jwt.claim.role',true)<>'service_role' then
    raise exception 'forbidden' using errcode='42501';
  end if;
  select * into o from public.live_payment_orders where provider_reference=p_reference for update;
  if not found then raise exception 'order_not_found'; end if;
  if o.amount_minor<>p_amount_minor or o.currency<>p_currency then raise exception 'payment_mismatch'; end if;
  if o.user_id is null and (p_claim_token_hash is null or length(p_claim_token_hash)<>64) then
    raise exception 'guest_claim_token_required';
  end if;
  if o.status='paid' then
    select * into t from public.tickets where metadata->>'payment_reference'=p_reference order by created_at desc limit 1 for update;
    if t.id is null then raise exception 'paid_ticket_not_found'; end if;
    if o.user_id is null then
      update public.tickets set claim_token_hash=p_claim_token_hash where id=t.id;
      t.claim_token_hash:=p_claim_token_hash;
    end if;
    return jsonb_build_object('already_paid',true,'ticket_id',t.id,'screening_id',o.screening_id,'stream_id',o.stream_id,'ticket_type',o.ticket_type,'valid_until',t.valid_until,'email',o.email,'title',(select title from public.screenings where id=o.screening_id),'ticket_code',t.ticket_code,'price',t.price,'currency',t.currency);
  end if;
  if o.status<>'pending' then raise exception 'order_not_pending'; end if;

  select * into s from public.screenings where id=o.screening_id and tenant_id=o.tenant_id for share;
  select * into l from public.live_streams where id=o.stream_id and tenant_id=o.tenant_id for share;
  if s.id is null or l.id is null then raise exception 'event_unavailable'; end if;

  v_from:=case when o.ticket_type='replay' then coalesce(s.live_replay_ready_at,now()) else now() end;
  v_until:=case when o.ticket_type='live' then greatest(coalesce(s.screening_date,now())+interval '24 hours',now()+interval '1 hour') else coalesce(s.live_replay_ready_at,now())+make_interval(hours=>s.replay_access_hours) end;
  v_amount_major:=coalesce(o.amount_major,o.amount_minor::numeric/100);
  v_fee:=least(v_amount_major,greatest(0,coalesce(o.platform_fee_major,0)));
  v_scale:=case
    when o.currency in ('BIF','CLP','DJF','GNF','ISK','JPY','KMF','KRW','PYG','RWF','UGX','VND','VUV','XAF','XOF','XPF') then 1
    when o.currency in ('BHD','IQD','JOD','KWD','LYD','OMR','TND') then 1000
    else 100 end;

  insert into public.tickets(user_id,tenant_id,content_id,stream_id,ticket_type,ticket_code,price,currency,valid_from,valid_until,guest_email,claim_token_hash,metadata)
  values(o.user_id,o.tenant_id,s.content_id,o.stream_id,o.ticket_type,upper(substr(encode(extensions.gen_random_bytes(12),'hex'),1,16)),v_amount_major,o.currency,v_from,v_until,case when o.user_id is null then lower(o.email) else null end,p_claim_token_hash,
    jsonb_build_object('payment_reference',p_reference,'provider',o.provider,'transaction_id',p_transaction_id,'screening_id',s.id,'guest',o.user_id is null,'early_bird_reserved',coalesce((o.metadata->>'early_bird_reserved')::boolean,false)))
  returning * into t;

  select c.creator_id into v_creator from public.content c where c.id=s.content_id;
  if v_creator is not null then
    insert into public.event_settlement_holds(
      tenant_id,creator_id,screening_id,source_type,source_id,currency,
      gross_amount_minor,net_amount_minor,hold_status,hold_hours
    ) values(
      o.tenant_id,v_creator,s.id,'ticket',t.id,o.currency,o.amount_minor,
      greatest(0,o.amount_minor-round(v_fee*v_scale)::bigint),'held',
      coalesce(s.settlement_hold_hours,48)
    ) returning id,release_at into v_hold_id,v_release_at;

    insert into public.wallet_ledger(user_id,ticket_id,screening_id,gross,fee,net,currency,kind,settles_at)
    values(v_creator,t.id,s.id,v_amount_major,v_fee,v_amount_major-v_fee,o.currency,'sale',coalesce(v_release_at,'infinity'::timestamptz))
    on conflict(ticket_id,kind) where ticket_id is not null and kind in ('sale','refund') do nothing;
  end if;

  update public.live_payment_orders set status='paid',provider_transaction_id=p_transaction_id,paid_at=now(),updated_at=now() where id=o.id;
  return jsonb_build_object('already_paid',false,'ticket_id',t.id,'screening_id',s.id,'stream_id',l.id,'ticket_type',o.ticket_type,'valid_until',v_until,'email',o.email,'title',s.title,'ticket_code',t.ticket_code,'price',t.price,'currency',t.currency);
end;
$$;


ALTER FUNCTION "public"."complete_live_payment_order"("p_reference" "text", "p_transaction_id" "text", "p_amount_minor" bigint, "p_currency" "text", "p_claim_token_hash" "text") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."complete_payment_refund"("p_refund_id" "uuid", "p_provider_refund_id" "text") RETURNS "jsonb"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'public', 'pg_temp'
    AS $$
declare r public.payment_refunds%rowtype;v_order_status text;v_ticket_id uuid;
begin
 if current_setting('request.jwt.claim.role',true)<>'service_role' then raise exception 'forbidden' using errcode='42501';end if;
 select * into r from public.payment_refunds where id=p_refund_id for update;
 if not found then raise exception 'refund_not_found';end if;
 if r.status='succeeded' then return jsonb_build_object('already_refunded',true,'refund_id',r.id);end if;
 if r.status not in ('pending','provider_confirmed') then raise exception 'refund_not_pending';end if;
 if r.ticket_id is not null then
  select status into v_order_status from public.guest_payment_orders where ticket_id=r.ticket_id and provider_reference=r.payment_reference for update;
  if v_order_status is distinct from 'paid' then raise exception 'payment_not_paid';end if;
  update public.guest_payment_orders set status='refunded',updated_at=now() where provider_reference=r.payment_reference;
  update public.screening_tickets set payment_status='refunded',refunded_at=now(),refund_reason=r.reason where id=r.ticket_id;
  v_ticket_id:=r.ticket_id;
 elsif r.live_ticket_id is not null then
  select status into v_order_status from public.live_payment_orders where provider_reference=r.payment_reference for update;
  if v_order_status is distinct from 'paid' then raise exception 'payment_not_paid';end if;
  update public.live_payment_orders set status='refunded',updated_at=now() where provider_reference=r.payment_reference;
  update public.tickets set revoked_at=now(),revocation_reason=r.reason where id=r.live_ticket_id;
  v_ticket_id:=r.live_ticket_id;
 else
  select status into v_order_status from public.event_contributions where id=r.contribution_id and provider_reference=r.payment_reference for update;
  if v_order_status is distinct from 'paid' then raise exception 'contribution_not_paid';end if;
  update public.event_contributions set status='refunded' where id=r.contribution_id;
  update public.event_settlement_holds set hold_status='refunded',updated_at=now()
   where source_type in ('tip','gift') and source_id=r.contribution_id and hold_status in ('held','eligible','blocked');
  insert into public.wallet_ledger(user_id,screening_id,event_contribution_id,gross,fee,net,currency,kind,settles_at)
  select user_id,screening_id,event_contribution_id,-gross,-fee,-net,currency,'refund',now()
  from public.wallet_ledger where event_contribution_id=r.contribution_id and kind in ('tip','gift')
  on conflict(event_contribution_id,kind) where event_contribution_id is not null do nothing;
 end if;
 if v_ticket_id is not null then
  insert into public.wallet_ledger(user_id,ticket_id,screening_id,gross,fee,net,currency,kind,settles_at)
  select user_id,ticket_id,screening_id,-gross,-fee,-net,currency,'refund',now()
  from public.wallet_ledger where ticket_id=v_ticket_id and kind='sale'
  on conflict(ticket_id,kind) where ticket_id is not null and kind in ('sale','refund') do nothing;
  update public.event_settlement_holds set hold_status='refunded',updated_at=now()
   where source_type='ticket' and source_id=v_ticket_id and hold_status in ('held','eligible','blocked');
 end if;
 update public.payment_refunds set status='succeeded',provider_refund_id=coalesce(p_provider_refund_id,provider_refund_id),updated_at=now(),error_code=null where id=r.id;
 insert into public.audit_logs(user_id,action,entity_type,entity_id,new_data)
 values(r.requested_by,'payment.refund_succeeded','payment_refund',r.id,
  jsonb_build_object('payment_reference',r.payment_reference,'amount_minor',r.amount_minor,'currency',r.currency,'provider',r.provider,'provider_refund_id',coalesce(p_provider_refund_id,r.provider_refund_id),'reason',r.reason));
 return jsonb_build_object('success',true,'refund_id',r.id,'payment_reference',r.payment_reference,'amount_minor',r.amount_minor,'currency',r.currency);
end;
$$;


ALTER FUNCTION "public"."complete_payment_refund"("p_refund_id" "uuid", "p_provider_refund_id" "text") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."confirm_event_delivery"("p_screening_id" "uuid" DEFAULT NULL::"uuid", "p_live_stream_id" "uuid" DEFAULT NULL::"uuid", "p_evidence" "jsonb" DEFAULT '{}'::"jsonb") RETURNS integer
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'public', 'pg_temp'
    AS $$
DECLARE v_count integer:=0; v_ended timestamptz; v_delivered timestamptz; v_requires_delivery boolean;
BEGIN
 IF auth.role()<>'service_role' AND NOT EXISTS(SELECT 1 FROM public.user_roles WHERE user_id=auth.uid() AND role::text='super_admin') THEN
  RAISE EXCEPTION 'service_or_super_admin_required' USING ERRCODE='42501';
 END IF;
 IF (p_screening_id IS NOT NULL)::int + (p_live_stream_id IS NOT NULL)::int <> 1 THEN RAISE EXCEPTION 'exactly_one_event_required'; END IF;
 IF p_screening_id IS NOT NULL THEN
  SELECT coalesce(s.live_ended_at,s.screening_date,s.release_date),
   CASE WHEN s.event_type='live' THEN s.live_replay_ready_at WHEN c.video_url IS NOT NULL THEN now() ELSE NULL END
   INTO v_ended,v_delivered FROM public.screenings s JOIN public.content c ON c.id=s.content_id WHERE s.id=p_screening_id;
  IF v_ended IS NULL OR v_ended>now() OR v_delivered IS NULL THEN RAISE EXCEPTION 'event_end_and_content_delivery_required'; END IF;
  UPDATE public.event_settlement_holds SET event_ended_at=v_ended,delivery_confirmed_at=v_delivered,delivery_evidence=p_evidence,updated_at=now() WHERE screening_id=p_screening_id AND hold_status='held';
 ELSE
  SELECT l.actual_ended_at,
   CASE WHEN l.recording_enabled AND l.settlement_delivery_required THEN CASE WHEN l.vod_replay_asset_url IS NOT NULL THEN now() ELSE NULL END ELSE l.actual_ended_at END
   INTO v_ended,v_delivered FROM public.live_streams l WHERE l.id=p_live_stream_id;
  IF v_ended IS NULL OR v_ended>now() OR v_delivered IS NULL THEN RAISE EXCEPTION 'live_event_end_and_promised_delivery_required'; END IF;
  UPDATE public.event_settlement_holds SET event_ended_at=v_ended,delivery_confirmed_at=v_delivered,delivery_evidence=p_evidence,updated_at=now() WHERE live_stream_id=p_live_stream_id AND hold_status='held';
 END IF;
 GET DIAGNOSTICS v_count=ROW_COUNT;
 RETURN v_count;
END $$;


ALTER FUNCTION "public"."confirm_event_delivery"("p_screening_id" "uuid", "p_live_stream_id" "uuid", "p_evidence" "jsonb") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."create_creator_screening"("p_content_id" "uuid", "p_screening_date" timestamp with time zone, "p_location_pricing" "jsonb", "p_event_type" "text", "p_slug" "text") RETURNS "jsonb"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'public', 'pg_temp'
    AS $_$
DECLARE
 v_user uuid:=auth.uid();
 v_content public.content%rowtype;
 v_slug text;
 v_screening uuid;
 v_ngn numeric;
 v_usd numeric;
 v_base numeric;
 v_currency text;
 v_platform_base text;
 v_publication jsonb;
BEGIN
 IF v_user IS NULL OR NOT public.is_approved_creator(v_user) THEN RAISE EXCEPTION 'approved_creator_required' USING ERRCODE='42501'; END IF;
 SELECT * INTO v_content FROM public.content WHERE id=p_content_id AND creator_id=v_user AND status IN ('draft','published') FOR UPDATE;
 IF NOT FOUND THEN RAISE EXCEPTION 'creator_owned_content_required'; END IF;
 IF p_event_type NOT IN ('film','series','live') OR (p_event_type='film' AND v_content.type::text NOT IN ('movie','film')) OR (p_event_type='series' AND v_content.type<>'series') OR (p_event_type='live' AND v_content.type<>'live') THEN RAISE EXCEPTION 'content_event_type_mismatch'; END IF;
 IF p_screening_date IS NOT NULL AND p_screening_date<now()+interval '15 minutes' THEN RAISE EXCEPTION 'screening_date_too_soon'; END IF;
 IF jsonb_typeof(p_location_pricing)<>'object' THEN RAISE EXCEPTION 'valid_pricing_required'; END IF;
 v_base:=nullif(p_location_pricing->>'base','')::numeric;
 v_currency:=upper(coalesce(nullif(p_location_pricing->>'currency',''),''));
 IF v_base IS NOT NULL THEN
  SELECT upper(coalesce(setting_value#>>'{}','')) INTO v_platform_base FROM public.platform_settings WHERE setting_key='base_currency';
  IF v_base<0 OR v_currency !~ '^[A-Z]{3}$' OR v_currency IS DISTINCT FROM v_platform_base THEN
   RAISE EXCEPTION 'creator_price_must_use_current_platform_base_currency' USING ERRCODE='22023';
  END IF;
 ELSE
  v_ngn:=nullif(p_location_pricing->>'nigeria','')::numeric;
  v_usd:=nullif(p_location_pricing->>'international','')::numeric;
  IF v_ngn IS NULL OR v_ngn<0 OR v_usd IS NULL OR v_usd<0 THEN RAISE EXCEPTION 'valid_location_pricing_required'; END IF;
 END IF;
 v_slug:=trim(both '-' from lower(regexp_replace(trim(p_slug),'[^a-zA-Z0-9-]+','-','g')));
 IF length(v_slug)<3 OR length(v_slug)>100 THEN RAISE EXCEPTION 'invalid_slug'; END IF;
 IF EXISTS(SELECT 1 FROM public.screenings WHERE slug=v_slug) THEN v_slug:=left(v_slug,80)||'-'||substr(gen_random_uuid()::text,1,8); END IF;
 INSERT INTO public.screenings(
  tenant_id,content_id,title,description,slug,poster_url,trailer_url,release_date,screening_date,duration,
  location_pricing,status,lifecycle,event_type,live_price_ngn,live_price_usd,base_price,base_currency
 ) VALUES(
  v_content.tenant_id,v_content.id,v_content.title,v_content.description,v_slug,v_content.poster_url,v_content.trailer_url,
  p_screening_date,p_screening_date,v_content.duration,p_location_pricing,'published','upcoming',p_event_type,
  v_ngn,v_usd,v_base,v_currency
 ) RETURNING id INTO v_screening;
 IF v_content.status='draft' THEN
  v_publication:=public.publish_creator_content(v_content.id);
  IF v_publication->>'status'<>'published' THEN RAISE EXCEPTION 'live_content_publication_failed'; END IF;
 END IF;
 INSERT INTO public.audit_logs(user_id,action,entity_type,entity_id,new_data)
 VALUES(v_user,'creator.screening.created','screening',v_screening,
  jsonb_build_object('content_id',v_content.id,'event_type',p_event_type,'slug',v_slug,'base_price',v_base,'base_currency',v_currency,'legacy_live_price_ngn',v_ngn,'legacy_live_price_usd',v_usd));
 RETURN jsonb_build_object('screening_id',v_screening,'slug',v_slug,'status','published','content_status','published','base_price',v_base,'base_currency',v_currency);
END;
$_$;


ALTER FUNCTION "public"."create_creator_screening"("p_content_id" "uuid", "p_screening_date" timestamp with time zone, "p_location_pricing" "jsonb", "p_event_type" "text", "p_slug" "text") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."create_creator_submission"("_application" "jsonb") RETURNS "jsonb"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'public', 'auth', 'storage', 'pg_temp'
    AS $_$
declare
  v_user uuid := auth.uid();
  v_email text;
  v_kyc text;
  v_tenant uuid;
  v_title text;
  v_type text;
  v_slug text;
  v_content uuid;
  v_duration integer;
  v_year integer;
  v_master text;
  v_genres text[];
  v_rights text[];
  v_cast jsonb;
  v_metadata jsonb;
begin
  if v_user is null then raise exception 'authentication_required' using errcode='28000'; end if;
  if jsonb_typeof(_application) <> 'object' then raise exception 'invalid_application' using errcode='22023'; end if;
  select email into v_email from auth.users where id=v_user;
  select kyc_status into v_kyc from public.profiles where user_id=v_user;
  if v_kyc <> 'verified' then raise exception 'verified_identity_required' using errcode='42501'; end if;
  if not exists(select 1 from public.user_roles where user_id=v_user and role='creator'::public.app_role)
     or not public.is_approved_creator(v_user) then
    raise exception 'approved_creator_required' using errcode='42501';
  end if;
  v_title := trim(coalesce(_application->>'project_title',''));
  v_type := coalesce(_application->>'project_type','movie');
  if length(v_title) not between 1 and 200 then raise exception 'invalid_project_title' using errcode='22023'; end if;
  if v_type not in ('movie','series','episode','trailer','short','live','vod') then
    raise exception 'unsupported_content_type' using errcode='22023';
  end if;
  v_duration := nullif(_application->>'duration_minutes','')::integer;
  if v_duration is not null and (v_duration < 1 or v_duration > 999) then raise exception 'invalid_duration' using errcode='22023'; end if;
  v_year := nullif(_application->>'release_year','')::integer;
  if v_year is not null and (v_year < 1900 or v_year > extract(year from now())::integer + 5) then raise exception 'invalid_release_year' using errcode='22023'; end if;
  if nullif(_application->>'season_number','') is not null and (nullif(_application->>'season_number','') !~ '^[0-9]{1,3}$' or (_application->>'season_number')::integer not between 1 and 100) then raise exception 'invalid_season_number' using errcode='22023'; end if;
  if nullif(_application->>'episode_number','') is not null and (nullif(_application->>'episode_number','') !~ '^[0-9]{1,3}$' or (_application->>'episode_number')::integer not between 1 and 500) then raise exception 'invalid_episode_number' using errcode='22023'; end if;
  if v_type in ('series','episode') and nullif(_application->>'season_number','') is null then raise exception 'season_number_required' using errcode='22023'; end if;
  if v_type = 'episode' and nullif(_application->>'episode_number','') is null then raise exception 'episode_number_required' using errcode='22023'; end if;
  if jsonb_typeof(coalesce(_application->'genres','[]'::jsonb)) <> 'array'
     or jsonb_array_length(coalesce(_application->'genres','[]'::jsonb)) > 30 then raise exception 'invalid_genres' using errcode='22023'; end if;
  if jsonb_typeof(coalesce(_application->'rights_territories','[]'::jsonb)) <> 'array'
     or jsonb_array_length(coalesce(_application->'rights_territories','[]'::jsonb)) > 250 then raise exception 'invalid_rights_territories' using errcode='22023'; end if;
  if jsonb_typeof(coalesce(_application->'cast_crew','[]'::jsonb)) <> 'array'
     or jsonb_array_length(coalesce(_application->'cast_crew','[]'::jsonb)) > 500 then raise exception 'invalid_cast_crew' using errcode='22023'; end if;
  v_master := nullif(trim(_application->>'video_url'),'');
  if v_master is not null and (length(v_master)>512 or v_master not like v_user::text||'/masters/%'
    or not exists(select 1 from storage.objects o where o.bucket_id='creator-masters' and o.name=v_master
      and o.owner=v_user and o.archived_at is null and coalesce(o.is_delete_marker,false)=false)) then
    raise exception 'invalid_master_media' using errcode='22023';
  end if;
  if nullif(trim(_application->>'submitter_name'),'') is null
     or length(trim(_application->>'submitter_name')) not between 2 and 100 then raise exception 'invalid_creator_name' using errcode='22023'; end if;
  select coalesce(array_agg(value),array[]::text[]) into v_genres
    from jsonb_array_elements_text(coalesce(_application->'genres','[]'::jsonb)) g(value) where length(value)<=60;
  select coalesce(array_agg(value),array[]::text[]) into v_rights
    from jsonb_array_elements_text(coalesce(_application->'rights_territories','[]'::jsonb)) r(value) where length(value)<=80;
  v_cast := coalesce(_application->'cast_crew','[]'::jsonb);
  v_metadata := jsonb_build_object(
    'publishing_model','approved_creator_self_publish',
    'rights_declaration',nullif(_application->>'distribution_rights',''),
    'rights_territories',to_jsonb(v_rights),
    'budget_range',nullif(_application->>'budget_range',''),
    'premiere_date',nullif(_application->>'premiere_date',''),
    'prior_screenings',nullif(_application->>'prior_screenings',''),
    'release_year',v_year,
    'content_context',v_type,'live_event_format',nullif(_application->>'live_event_format',''),'release_strategy',coalesce(nullif(_application->>'release_strategy',''),'on_demand'),
    'dynamic_metadata',coalesce(_application->'dynamic_metadata','{}'::jsonb),'industry_metadata',jsonb_build_object(
      'original_language',nullif(_application->>'original_language',''),
      'production_country',nullif(_application->>'production_country',''),
      'content_rating',nullif(_application->>'content_rating',''),
      'aspect_ratio',nullif(_application->>'aspect_ratio',''),
      'season_number',nullif(_application->>'season_number','')::integer,
      'episode_number',nullif(_application->>'episode_number','')::integer
    )
  );
  perform pg_advisory_xact_lock(hashtextextended(v_user::text,0));
  select id into v_tenant from public.tenants where owner_id=v_user and type='creator'::public.tenant_type
    and coalesce(is_active,true)=true order by created_at limit 1;
  if v_tenant is null then
    insert into public.tenants(name,slug,type,owner_id,is_active)
    values(coalesce(nullif(trim(_application->>'company_name'),''),v_title||' Studio'),
      left(regexp_replace(lower(coalesce(nullif(trim(_application->>'company_name'),''),v_title)),'[^a-z0-9]+','-','g'),48)
      ||'-'||substr(replace(v_user::text,'-',''),1,8),'creator'::public.tenant_type,v_user,true)
    returning id into v_tenant;
  end if;
  v_slug := left(regexp_replace(lower(v_title),'[^a-z0-9]+','-','g'),160)||'-'||substr(replace(gen_random_uuid()::text,'-',''),1,12);
  insert into public.content(tenant_id,creator_id,title,slug,description,type,status,poster_url,trailer_url,video_url,
    duration,genres,release_date,cast_crew,metadata)
  values(v_tenant,v_user,v_title,v_slug,nullif(_application->>'description',''),v_type::public.content_type,'draft',
    nullif(_application->>'poster_url',''),nullif(_application->>'trailer_url',''),v_master,
    case when v_duration is null then null else v_duration*60 end,v_genres,
    case when v_year is null then null else make_date(v_year,1,1) end,v_cast,v_metadata)
  returning id into v_content;
  insert into public.audit_logs(user_id,action,entity_type,entity_id,new_data)
  values(v_user,'creator.content.created','content',v_content,
    jsonb_build_object('tenant_id',v_tenant,'content_type',v_type,'publishing_model','approved_creator_self_publish'));
  return jsonb_build_object('content_id',v_content,'tenant_id',v_tenant,'status','draft','submission_id',null);
end;
$_$;


ALTER FUNCTION "public"."create_creator_submission"("_application" "jsonb") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."create_guest_payment_order"("p_provider" "text", "p_reference" "text", "p_screening_id" "uuid", "p_tenant_id" "uuid", "p_email" "text", "p_amount_minor" bigint, "p_currency" "text", "p_location" "text", "p_ticket_code" "text", "p_watch_code" "text") RETURNS "uuid"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'public', 'pg_temp'
    AS $_$
declare v_ticket uuid; v_role text:=current_setting('request.jwt.claim.role',true); v_lifecycle text;
begin
 if v_role<>'service_role' then raise exception 'forbidden'; end if;
 if p_provider not in ('paystack','flutterwave','stripe') or p_amount_minor<=0 or p_currency not in ('NGN','USD') then raise exception 'invalid_order'; end if;
 if p_email !~* '^[A-Z0-9._%+-]+@[A-Z0-9.-]+[.][A-Z]{2,}$' then raise exception 'invalid_email'; end if;
 select lifecycle into v_lifecycle from public.screenings where id=p_screening_id and tenant_id=p_tenant_id and status='published';
 if not found then raise exception 'screening_unavailable'; end if;
 insert into public.screening_tickets(tenant_id,screening_id,user_id,email,ticket_code,location,price,currency,addons,payment_status,payment_method,payment_reference,watch_code,ticket_kind)
 values(p_tenant_id,p_screening_id,null,lower(trim(p_email)),p_ticket_code,p_location,p_amount_minor::numeric/100,p_currency,'[]'::jsonb,'pending',p_provider,p_reference,p_watch_code,case when v_lifecycle='replay' then 'replay' else 'live' end)
 returning id into v_ticket;
 insert into public.guest_payment_orders(ticket_id,provider,provider_reference,email,amount_minor,currency)
 values(v_ticket,p_provider,p_reference,lower(trim(p_email)),p_amount_minor,p_currency);
 return v_ticket;
end; $_$;


ALTER FUNCTION "public"."create_guest_payment_order"("p_provider" "text", "p_reference" "text", "p_screening_id" "uuid", "p_tenant_id" "uuid", "p_email" "text", "p_amount_minor" bigint, "p_currency" "text", "p_location" "text", "p_ticket_code" "text", "p_watch_code" "text") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."create_guest_payment_order_v2"("p_provider" "text", "p_reference" "text", "p_screening_id" "uuid", "p_tenant_id" "uuid", "p_email" "text", "p_amount_minor" bigint, "p_amount_major" numeric, "p_currency" "text", "p_location" "text", "p_ticket_code" "text", "p_watch_code" "text", "p_app_origin" "text") RETURNS "uuid"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'public', 'pg_temp'
    AS $_$
DECLARE
  v_ticket uuid;
  v_lifecycle text;
  v_origin text;
BEGIN
  IF current_setting('request.jwt.claim.role',true) <> 'service_role' THEN
    RAISE EXCEPTION 'forbidden' USING ERRCODE='42501';
  END IF;
  IF p_provider !~ '^[a-z][a-z0-9_-]{1,63}$'
     OR p_reference !~ '^DTV_[A-Za-z0-9]+$'
     OR p_amount_minor <= 0 OR p_amount_major <= 0
     OR p_currency !~ '^[A-Z]{3}$'
     OR p_location NOT IN ('nigeria','international')
     OR p_email !~* '^[A-Z0-9._%+-]+@[A-Z0-9.-]+[.][A-Z]{2,}$'
     OR p_ticket_code !~ '^[A-F0-9]{8,64}$'
     OR p_watch_code !~ '^[a-f0-9]{40}$' THEN
    RAISE EXCEPTION 'invalid_order' USING ERRCODE='22023';
  END IF;
  v_origin := p_app_origin;
  IF v_origin !~ '^https://[^/]+$' THEN
    RAISE EXCEPTION 'invalid_app_origin' USING ERRCODE='22023';
  END IF;
  IF NOT EXISTS (
    SELECT 1 FROM public.service_provider_bindings b
    WHERE b.capability='payments' AND b.provider_key=p_provider
      AND b.enabled=true AND b.is_live=true AND b.removed_at IS NULL
      AND coalesce(b.settings->'supported_currencies','[]'::jsonb) ? p_currency
  ) THEN
    RAISE EXCEPTION 'payment_provider_unavailable_for_currency' USING ERRCODE='22023';
  END IF;
  SELECT lifecycle INTO v_lifecycle
  FROM public.screenings
  WHERE id=p_screening_id AND tenant_id=p_tenant_id AND status='published';
  IF NOT FOUND THEN RAISE EXCEPTION 'screening_unavailable' USING ERRCODE='22023'; END IF;

  INSERT INTO public.screening_tickets(
    tenant_id,screening_id,user_id,email,ticket_code,location,price,currency,addons,
    payment_status,payment_method,payment_reference,watch_code,ticket_kind
  ) VALUES (
    p_tenant_id,p_screening_id,NULL,lower(trim(p_email)),p_ticket_code,p_location,p_amount_major,p_currency,'[]'::jsonb,
    'pending',p_provider,p_reference,p_watch_code,CASE WHEN v_lifecycle='replay' THEN 'replay' ELSE 'live' END
  ) RETURNING id INTO v_ticket;

  INSERT INTO public.guest_payment_orders(
    ticket_id,provider,provider_reference,email,amount_minor,currency,provider_mode,app_origin
  ) VALUES (
    v_ticket,p_provider,p_reference,lower(trim(p_email)),p_amount_minor,p_currency,'live',v_origin
  );
  RETURN v_ticket;
END;
$_$;


ALTER FUNCTION "public"."create_guest_payment_order_v2"("p_provider" "text", "p_reference" "text", "p_screening_id" "uuid", "p_tenant_id" "uuid", "p_email" "text", "p_amount_minor" bigint, "p_amount_major" numeric, "p_currency" "text", "p_location" "text", "p_ticket_code" "text", "p_watch_code" "text", "p_app_origin" "text") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."create_guest_payment_order_v3"("p_provider" "text", "p_reference" "text", "p_screening_id" "uuid", "p_tenant_id" "uuid", "p_email" "text", "p_amount_minor" bigint, "p_amount_major" numeric, "p_platform_fee_major" numeric, "p_currency" "text", "p_location" "text", "p_ticket_code" "text", "p_watch_code" "text", "p_app_origin" "text") RETURNS "uuid"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'public', 'pg_temp'
    AS $_$
DECLARE v_ticket uuid;v_lifecycle text;v_origin text;
BEGIN
 IF current_setting('request.jwt.claim.role',true)<>'service_role' THEN RAISE EXCEPTION 'forbidden' USING ERRCODE='42501'; END IF;
 IF p_provider !~ '^[a-z][a-z0-9_-]{1,63}$' OR p_reference !~ '^DTV_[A-Za-z0-9]+$'
   OR p_amount_minor<=0 OR p_amount_major<=0 OR p_platform_fee_major<0 OR p_platform_fee_major>p_amount_major
   OR p_currency !~ '^[A-Z]{3}$' OR p_location NOT IN ('nigeria','international')
   OR p_email !~* '^[A-Z0-9._%+-]+@[A-Z0-9.-]+[.][A-Z]{2,}$'
   OR p_ticket_code !~ '^[A-F0-9]{8,64}$' OR p_watch_code !~ '^[a-f0-9]{40}$' THEN
  RAISE EXCEPTION 'invalid_order' USING ERRCODE='22023';
 END IF;
 v_origin:=p_app_origin;
 IF v_origin !~ '^https://[^/]+$' THEN RAISE EXCEPTION 'invalid_app_origin' USING ERRCODE='22023'; END IF;
 IF NOT EXISTS(SELECT 1 FROM public.service_provider_bindings b WHERE b.capability='payments' AND b.provider_key=p_provider
  AND b.enabled=true AND b.is_live=true AND b.removed_at IS NULL AND coalesce(b.settings->'supported_currencies','[]'::jsonb)?p_currency) THEN
  RAISE EXCEPTION 'payment_provider_unavailable_for_currency' USING ERRCODE='22023';
 END IF;
 SELECT lifecycle INTO v_lifecycle FROM public.screenings WHERE id=p_screening_id AND tenant_id=p_tenant_id AND status='published';
 IF NOT FOUND THEN RAISE EXCEPTION 'screening_unavailable' USING ERRCODE='22023'; END IF;
 INSERT INTO public.screening_tickets(tenant_id,screening_id,user_id,email,ticket_code,location,price,currency,addons,payment_status,payment_method,payment_reference,watch_code,ticket_kind)
 VALUES(p_tenant_id,p_screening_id,NULL,lower(trim(p_email)),p_ticket_code,p_location,p_amount_major,p_currency,'[]'::jsonb,'pending',p_provider,p_reference,p_watch_code,CASE WHEN v_lifecycle='replay' THEN 'replay' ELSE 'live' END)
 RETURNING id INTO v_ticket;
 INSERT INTO public.guest_payment_orders(ticket_id,provider,provider_reference,email,amount_minor,currency,provider_mode,app_origin,platform_fee_major)
 VALUES(v_ticket,p_provider,p_reference,lower(trim(p_email)),p_amount_minor,p_currency,'live',v_origin,p_platform_fee_major);
 RETURN v_ticket;
END;
$_$;


ALTER FUNCTION "public"."create_guest_payment_order_v3"("p_provider" "text", "p_reference" "text", "p_screening_id" "uuid", "p_tenant_id" "uuid", "p_email" "text", "p_amount_minor" bigint, "p_amount_major" numeric, "p_platform_fee_major" numeric, "p_currency" "text", "p_location" "text", "p_ticket_code" "text", "p_watch_code" "text", "p_app_origin" "text") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."create_support_chat"() RETURNS "jsonb"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'public', 'auth', 'pg_temp'
    AS $$
declare v_user uuid:=auth.uid();v_ticket public.support_tickets%rowtype;
begin
 if v_user is null then raise exception 'authentication_required' using errcode='42501';end if;
 perform pg_advisory_xact_lock(hashtextextended(v_user::text||':support-live-chat',0));
 select * into v_ticket from public.support_tickets
 where user_id=v_user and channel='live_chat' and status not in ('resolved','closed')
 order by created_at desc limit 1 for update;
 if not found then
  insert into public.support_tickets(user_id,subject,category,priority,status,description,channel)
  values(v_user,'Live support chat','other','normal','open','Live support conversation started from the user dashboard.','live_chat')
  returning * into v_ticket;
 end if;
 return jsonb_build_object('id',v_ticket.id,'ticket_number',v_ticket.ticket_number,'user_id',v_ticket.user_id,
  'subject',v_ticket.subject,'category',v_ticket.category,'priority',v_ticket.priority,'status',v_ticket.status,
  'description',v_ticket.description,'assigned_agent_id',v_ticket.assigned_agent_id,'department',v_ticket.department,
  'channel',v_ticket.channel,'created_at',v_ticket.created_at,'last_message_at',v_ticket.last_message_at);
end;$$;


ALTER FUNCTION "public"."create_support_chat"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."credit_personal_wallet_topup"("p_reference" "text", "p_transaction_id" "text", "p_amount_minor" bigint, "p_currency" "text") RETURNS "jsonb"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'public', 'pg_temp'
    AS $_$
declare o public.wallet_topup_orders%rowtype;v_balance bigint;
begin
 if coalesce(current_setting('request.jwt.claim.role',true),'')<>'service_role' then raise exception 'service_role_required' using errcode='42501'; end if;
 if p_reference is null or p_transaction_id is null or length(trim(p_transaction_id))=0 or p_amount_minor is null or p_amount_minor<=0 or p_currency !~ '^[A-Z]{3}$' then raise exception 'invalid_verified_topup' using errcode='22023'; end if;
 select * into o from public.wallet_topup_orders where provider_reference=p_reference for update;
 if not found then raise exception 'wallet_topup_not_found' using errcode='P0002'; end if;
 if o.amount_minor<>p_amount_minor or o.currency<>p_currency then raise exception 'wallet_topup_payment_mismatch' using errcode='22023'; end if;
 if o.status='paid' then select balance_minor into v_balance from public.personal_wallet_accounts where user_id=o.user_id and currency=o.currency;return jsonb_build_object('success',true,'already_credited',true,'currency',o.currency,'balance_minor',v_balance);end if;
 if o.status<>'pending' then raise exception 'wallet_topup_not_pending' using errcode='22023';end if;
 insert into public.personal_wallet_accounts(user_id,currency,balance_minor) values(o.user_id,o.currency,0) on conflict(user_id,currency) do nothing;
 select balance_minor into v_balance from public.personal_wallet_accounts where user_id=o.user_id and currency=o.currency for update;
 update public.personal_wallet_accounts set balance_minor=balance_minor+o.amount_minor,updated_at=now() where user_id=o.user_id and currency=o.currency returning balance_minor into v_balance;
 insert into public.personal_wallet_ledger(user_id,currency,entry_type,amount_minor,balance_after_minor,idempotency_key,reference,metadata)
 values(o.user_id,o.currency,'topup_credit',o.amount_minor,v_balance,'topup:'||o.id::text,o.provider_reference,jsonb_build_object('provider',o.provider_key,'provider_transaction_id',p_transaction_id));
 update public.wallet_topup_orders set status='paid',provider_transaction_id=p_transaction_id,paid_at=now(),updated_at=now() where id=o.id;
 return jsonb_build_object('success',true,'already_credited',false,'currency',o.currency,'balance_minor',v_balance);
end;
$_$;


ALTER FUNCTION "public"."credit_personal_wallet_topup"("p_reference" "text", "p_transaction_id" "text", "p_amount_minor" bigint, "p_currency" "text") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."enforce_business_identity_name_match"() RETURNS "trigger"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'public', 'pg_temp'
    AS $$
declare v_legal_name text;
begin
 if new.identity_verification_id is not null then
  select legal_name into v_legal_name from public.identity_verifications
   where id=new.identity_verification_id and user_id=new.user_id and status='verified';
 end if;
 if v_legal_name is null then
  select kyc_full_name into v_legal_name from public.profiles
   where user_id=new.user_id and kyc_status='verified';
 end if;
 if v_legal_name is null then raise exception 'verified_identity_required' using errcode='42501'; end if;
 if lower(regexp_replace(trim(new.bank_account_name),'\s+',' ','g')) <> lower(regexp_replace(trim(v_legal_name),'\s+',' ','g')) then
  raise exception 'bank_account_name_must_match_verified_identity' using errcode='22023';
 end if;
 return new;
end $$;


ALTER FUNCTION "public"."enforce_business_identity_name_match"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."enforce_creator_content_lifecycle"() RETURNS "trigger"
    LANGUAGE "plpgsql"
    SET "search_path" TO 'public', 'pg_temp'
    AS $$
declare v_allowed boolean;
begin
  if tg_op='INSERT' then
    if new.creator_base_currency is null then
      select sa.base_currency into new.creator_base_currency
      from public.studio_accounts sa where sa.user_id=new.creator_id and sa.status='approved';
    end if;
    if new.lifecycle_state not in ('DRAFT','REVIEW') then
      raise exception 'new_content_must_start_as_draft' using errcode='23514';
    end if;
    return new;
  end if;
  if old.creator_base_currency is not null and new.creator_base_currency is distinct from old.creator_base_currency then
    raise exception 'content_creator_base_currency_is_immutable' using errcode='23514';
  end if;
  if new.lifecycle_state is distinct from old.lifecycle_state then
    v_allowed := case old.lifecycle_state
      when 'DRAFT' then new.lifecycle_state in ('REVIEW','ARCHIVED')
      when 'REVIEW' then new.lifecycle_state in ('DRAFT','APPROVED','WITHDRAWN')
      when 'APPROVED' then new.lifecycle_state in ('SCHEDULED','PUBLISHED','WITHDRAWN')
      when 'SCHEDULED' then new.lifecycle_state in ('PUBLISHED','WITHDRAWN')
      when 'PUBLISHED' then new.lifecycle_state in ('UPDATED','WITHDRAWN','ARCHIVED')
      when 'UPDATED' then new.lifecycle_state in ('PUBLISHED','WITHDRAWN','ARCHIVED')
      when 'WITHDRAWN' then new.lifecycle_state in ('REVIEW','ARCHIVED')
      when 'ARCHIVED' then false
      else false end;
    if not v_allowed then
      raise exception 'invalid_content_lifecycle_transition:%->%',old.lifecycle_state,new.lifecycle_state using errcode='23514';
    end if;
    new.lifecycle_updated_at:=now();
    insert into public.creator_content_lifecycle_audit(content_id,actor_id,from_state,to_state,reason)
    values(old.id,auth.uid(),old.lifecycle_state,new.lifecycle_state,'lifecycle_transition');
  end if;
  return new;
end $$;


ALTER FUNCTION "public"."enforce_creator_content_lifecycle"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."enqueue_creator_contribution_notification"() RETURNS "trigger"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'public', 'auth', 'pg_temp'
    AS $$
declare v_email text;v_title text;v_name text;
begin
 if new.status<>'paid' or old.status is not distinct from new.status then return new;end if;
 select email into v_email from auth.users where id=new.creator_id;
 if v_email is null then return new;end if;
 if new.screening_id is not null then
  select title into v_title from public.screenings where id=new.screening_id;
 elsif new.live_stream_id is not null then
  select title into v_title from public.live_streams where id=new.live_stream_id;
 else
  select title into v_title from public.content where id=new.content_id;
 end if;
 v_name:=case when new.is_anonymous then 'An anonymous viewer' else coalesce(nullif(new.contributor_name,''),'A viewer') end;
 insert into public.event_notification_outbox(
  tenant_id,screening_id,live_stream_id,content_id,recipient_email,notification_type,idempotency_key,payload,scheduled_for,status
 ) values(
  new.tenant_id,new.screening_id,new.live_stream_id,new.content_id,v_email,'contribution_received',
  'contribution-paid-'||new.id::text,
  jsonb_build_object('subject','You received a new creator contribution on DeGameTV',
   'text',v_name||' sent a '||new.contribution_type||' of '||coalesce(new.amount_major::text,new.amount_minor::text)||' '||new.currency||' for '||coalesce(v_title,'your content')||'.'),
  now(),'pending'
 ) on conflict(idempotency_key) do nothing;
 return new;
end;
$$;


ALTER FUNCTION "public"."enqueue_creator_contribution_notification"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."enqueue_event_cancellation_notifications"("p_screening_id" "uuid") RETURNS integer
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'public', 'auth', 'pg_temp'
    AS $$
declare v_count integer;
begin
 if current_setting('request.jwt.claim.role',true)<>'service_role' then raise exception 'service_role_required' using errcode='42501';end if;
 with event_row as (
  select id,tenant_id,title from public.screenings where id=p_screening_id and lifecycle='cancelled'
 ), recipients as (
  select coalesce(nullif(lower(st.email),''),lower(u.email)) as email
  from public.screening_tickets st left join auth.users u on u.id=st.user_id
  where st.screening_id=p_screening_id and st.payment_status in ('completed','paid')
  union
  select coalesce(nullif(lower(t.guest_email),''),lower(u.email)) as email
  from public.tickets t left join auth.users u on u.id=t.user_id
  where t.metadata->>'screening_id'=p_screening_id::text
  union
  select lower(i.invited_email) from public.event_access_invites i
  where i.screening_id=p_screening_id and i.status='accepted'
 )
 insert into public.event_notification_outbox(
  tenant_id,screening_id,recipient_email,notification_type,idempotency_key,payload,scheduled_for,status
 )
 select e.tenant_id,e.id,r.email,'event_cancelled',
  'event-cancelled-'||e.id::text||'-'||md5(r.email),
  jsonb_build_object('subject','Event cancelled: '||e.title,'text','The event "'||e.title||'" has been cancelled. Any eligible ticket refund is being processed through the original payment provider.'),
  now(),'pending'
 from event_row e cross join recipients r where r.email is not null
 on conflict(idempotency_key) do nothing;
 get diagnostics v_count=row_count;
 return v_count;
end;
$$;


ALTER FUNCTION "public"."enqueue_event_cancellation_notifications"("p_screening_id" "uuid") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."escalate_breached_support_tickets"("p_limit" integer DEFAULT 200) RETURNS integer
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'public', 'pg_temp'
    AS $$
declare
  v_count integer := 0;
  v_ticket record;
  v_breach text;
  v_due timestamptz;
begin
  if coalesce(auth.role(), '') <> 'service_role' then
    raise exception 'service_role_required' using errcode = '42501';
  end if;
  if p_limit < 1 or p_limit > 1000 then raise exception 'invalid_limit'; end if;
  for v_ticket in
    select t.id, t.status, t.first_response_due_at, t.resolution_due_at, t.first_responded_at,
           t.resolved_at, t.closed_at
    from public.support_tickets t
    where t.status not in ('resolved','closed')
      and ((t.first_responded_at is null and t.first_response_due_at <= now())
        or (t.resolution_due_at <= now()))
    order by least(coalesce(t.first_response_due_at, 'infinity'::timestamptz),
                   coalesce(t.resolution_due_at, 'infinity'::timestamptz))
    for update skip locked
    limit p_limit
  loop
    if v_ticket.first_responded_at is null and v_ticket.first_response_due_at <= now() then
      v_breach := 'first_response';
      v_due := v_ticket.first_response_due_at;
    else
      v_breach := 'resolution';
      v_due := v_ticket.resolution_due_at;
    end if;
    insert into public.support_sla_escalation_events(ticket_id, breach_type, due_at, previous_status)
    values (v_ticket.id, v_breach, v_due, v_ticket.status)
    on conflict (ticket_id, breach_type) do nothing;
    if found then
      update public.support_tickets
        set status = 'escalated', escalated_at = coalesce(escalated_at, now()), updated_at = now()
      where id = v_ticket.id;
      v_count := v_count + 1;
    end if;
  end loop;
  return v_count;
end;
$$;


ALTER FUNCTION "public"."escalate_breached_support_tickets"("p_limit" integer) OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."get_business_verification_material"("p_verification_id" "uuid") RETURNS TABLE("id" "uuid", "user_id" "uuid", "identity_verification_id" "uuid", "legal_business_name" "text", "registration_country" "text", "registration_number" "text", "registration_document_path" "text", "business_address" "text", "business_city" "text", "bank_name" "text", "bank_country" "text", "bank_account_name" "text", "bank_account_number" "text", "tax_identifier" "text", "verification_mode" "text", "identity_legal_name" "text")
    LANGUAGE "sql" SECURITY DEFINER
    SET "search_path" TO 'public', 'vault', 'pg_temp'
    AS $$
 select b.id,b.user_id,b.identity_verification_id,b.legal_business_name,b.registration_country,b.registration_number,
 b.registration_document_path,b.business_address,b.business_city,b.bank_name,b.bank_country,b.bank_account_name,
 bank.decrypted_secret,tax.decrypted_secret,b.verification_mode,
 coalesce(i.legal_name,p.kyc_full_name)
 from public.business_verifications b
 left join vault.decrypted_secrets bank on bank.id=b.bank_account_secret_ref
 left join vault.decrypted_secrets tax on tax.id=b.tax_identifier_ref
 left join public.identity_verifications i on i.id=b.identity_verification_id and i.status='verified'
 left join public.profiles p on p.user_id=b.user_id and p.kyc_status='verified'
 where b.id=p_verification_id
$$;


ALTER FUNCTION "public"."get_business_verification_material"("p_verification_id" "uuid") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."get_content_support_feed"("p_content_id" "uuid") RETURNS TABLE("id" "uuid", "contribution_type" "text", "gift_catalog_key" "text", "amount_major" numeric, "currency" "text", "contributor_name" "text", "message" "text", "created_at" timestamp with time zone, "gift_name" "text", "gift_emoji" "text", "gift_asset_url" "text", "gift_animation_url" "text", "animation_duration_ms" integer)
    LANGUAGE "plpgsql" STABLE SECURITY DEFINER
    SET "search_path" TO 'public', 'auth', 'pg_temp'
    AS $$
begin
 if not exists(select 1 from public.content c where c.id=p_content_id and c.status='published') then
  raise exception 'content_unavailable' using errcode='P0002';
 end if;
 return query
 select c.id,c.contribution_type,c.gift_catalog_key,coalesce(c.amount_major,c.amount_minor::numeric/100),c.currency,
  case when c.is_anonymous then 'Anonymous' else coalesce(nullif(c.contributor_name,''),'Viewer') end,
  c.message,c.paid_at,g.name,g.emoji,g.asset_url,g.animation_url,g.animation_duration_ms
 from public.event_contributions c
 left join public.creator_gift_catalog g on g.gift_key=c.gift_catalog_key and g.currency=c.currency
 where c.content_id=p_content_id and c.target_kind='content' and c.status='paid'
 order by c.paid_at desc nulls last limit 30;
end;
$$;


ALTER FUNCTION "public"."get_content_support_feed"("p_content_id" "uuid") OWNER TO "postgres";


COMMENT ON FUNCTION "public"."get_content_support_feed"("p_content_id" "uuid") IS 'Public read RPC. Returns only published, publicly visible content contributions; private event and identity fields are excluded.';



CREATE OR REPLACE FUNCTION "public"."get_email_provider_runtime_config"() RETURNS TABLE("is_enabled" boolean, "is_live" boolean, "api_key" "text", "from_name" "text", "from_email" "text", "reply_to" "text")
    LANGUAGE "sql" SECURITY DEFINER
    SET "search_path" TO 'public', 'vault', 'pg_temp'
    AS $$
 select c.is_enabled,c.is_live,s.decrypted_secret,c.from_name,c.from_email,c.reply_to
 from public.email_provider_configs c
 left join vault.decrypted_secrets s on s.id=case when c.is_live then c.live_secret_ref else c.test_secret_ref end
 where c.provider='resend' and c.is_enabled=true;
$$;


ALTER FUNCTION "public"."get_email_provider_runtime_config"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."get_event_contribution_feed"("p_screening_id" "uuid" DEFAULT NULL::"uuid", "p_live_stream_id" "uuid" DEFAULT NULL::"uuid") RETURNS TABLE("id" "uuid", "contribution_type" "text", "amount_major" numeric, "currency" "text", "contributor_name" "text", "message" "text", "created_at" timestamp with time zone, "gift_catalog_key" "text", "gift_name" "text", "gift_emoji" "text", "gift_asset_url" "text", "gift_animation_url" "text", "animation_duration_ms" integer)
    LANGUAGE "plpgsql" STABLE SECURITY DEFINER
    SET "search_path" TO 'public', 'auth', 'pg_temp'
    AS $$
declare v_screening_id uuid;v_visibility text;v_invite_only boolean;v_status text;
begin
 if (p_screening_id is not null)::int+(p_live_stream_id is not null)::int<>1 then
  raise exception 'exactly_one_event_required' using errcode='22023';
 end if;
 if p_screening_id is not null then
  select id,event_visibility,invite_only,status into v_screening_id,v_visibility,v_invite_only,v_status
  from public.screenings where id=p_screening_id;
 else
  select (l.metadata->>'screening_id')::uuid into v_screening_id from public.live_streams l where l.id=p_live_stream_id;
  if v_screening_id is not null then
   select id,event_visibility,invite_only,status into v_screening_id,v_visibility,v_invite_only,v_status
   from public.screenings where id=v_screening_id;
  else
   select l.id,'private'::text,true,l.status into v_screening_id,v_visibility,v_invite_only,v_status
   from public.live_streams l where l.id=p_live_stream_id;
  end if;
 end if;
 if v_screening_id is null or v_status not in ('published','scheduled','live','starting') then
  raise exception 'event_unavailable' using errcode='P0002';
 end if;
 if coalesce(v_visibility,'public') not in ('public','unlisted') or coalesce(v_invite_only,false) then
  if auth.uid() is null or not exists(
   select 1 from public.event_access_invites i
   where i.status='accepted' and (i.expires_at is null or i.expires_at>now())
    and ((p_screening_id is not null and i.screening_id=p_screening_id)
      or (p_live_stream_id is not null and (i.live_stream_id=p_live_stream_id or i.screening_id=v_screening_id)))
    and i.invited_user_id=auth.uid()
  ) then raise exception 'event_invitation_required' using errcode='42501';end if;
 end if;
 return query
 select c.id,c.contribution_type,coalesce(c.amount_major,c.amount_minor::numeric/100),c.currency,
  case when c.is_anonymous then 'Anonymous' else coalesce(nullif(c.contributor_name,''),'Viewer') end,
  c.message,c.paid_at,c.gift_catalog_key,g.name,g.emoji,g.asset_url,g.animation_url,g.animation_duration_ms
 from public.event_contributions c
 left join public.creator_gift_catalog g on g.gift_key=c.gift_catalog_key and g.currency=c.currency
 where c.status='paid' and ((p_screening_id is not null and c.screening_id=p_screening_id) or (p_live_stream_id is not null and c.live_stream_id=p_live_stream_id))
 order by c.paid_at desc nulls last limit 30;
end;
$$;


ALTER FUNCTION "public"."get_event_contribution_feed"("p_screening_id" "uuid", "p_live_stream_id" "uuid") OWNER TO "postgres";


COMMENT ON FUNCTION "public"."get_event_contribution_feed"("p_screening_id" "uuid", "p_live_stream_id" "uuid") IS 'Public read RPC. Returns only contributions for published public events; invite-only/private event access is not exposed.';



CREATE OR REPLACE FUNCTION "public"."get_event_contribution_leaderboard"("p_target_kind" "text", "p_target_id" "uuid", "p_currency" "text" DEFAULT NULL::"text") RETURNS TABLE("rank_position" bigint, "contributor_name" "text", "total_amount_major" numeric, "currency" "text", "contribution_count" bigint)
    LANGUAGE "plpgsql" STABLE SECURITY DEFINER
    SET "search_path" TO 'public', 'pg_temp'
    AS $$
begin
 if p_target_id is null or p_target_kind not in ('content','screening','live_stream') then raise exception 'invalid_contribution_target' using errcode='22023';end if;
 if p_target_kind='content' and not exists(select 1 from public.content where id=p_target_id and status='published') then return;end if;
 if p_target_kind='screening' and not exists(select 1 from public.screenings where id=p_target_id and status='published' and coalesce(event_visibility,'public')='public' and not coalesce(invite_only,false)) then return;end if;
 if p_target_kind='live_stream' and not exists(select 1 from public.live_streams where id=p_target_id and status in ('live','ended') and coalesce(metadata->>'event_visibility','public')='public' and coalesce(metadata->>'invite_only','false')<>'true') then return;end if;
 return query select row_number() over(partition by ec.currency order by sum(ec.amount_minor) desc),
  case when bool_or(ec.is_anonymous) then 'Anonymous' else coalesce(max(nullif(ec.contributor_name,'')),'Viewer') end,
  sum(coalesce(ec.amount_major,ec.amount_minor::numeric/100)),ec.currency,count(*)::bigint
 from public.event_contributions ec where ec.status='paid' and (p_currency is null or ec.currency=upper(p_currency))
 and case p_target_kind when 'content' then ec.content_id=p_target_id when 'screening' then ec.screening_id=p_target_id else ec.live_stream_id=p_target_id end
 group by ec.currency,coalesce(ec.contributor_user_id::text,ec.contributor_name,ec.id::text)
 order by ec.currency,sum(ec.amount_minor) desc limit 100;
end;
$$;


ALTER FUNCTION "public"."get_event_contribution_leaderboard"("p_target_kind" "text", "p_target_id" "uuid", "p_currency" "text") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."get_event_contribution_totals"("p_target_kind" "text", "p_target_id" "uuid") RETURNS TABLE("currency" "text", "total_amount_major" numeric, "supporter_count" bigint, "contribution_count" bigint, "gift_count" bigint)
    LANGUAGE "plpgsql" STABLE SECURITY DEFINER
    SET "search_path" TO 'public', 'pg_temp'
    AS $$
begin
 if p_target_id is null or p_target_kind not in ('content','screening','live_stream') then raise exception 'invalid_contribution_target' using errcode='22023';end if;
 if p_target_kind='content' and not exists(select 1 from public.content where id=p_target_id and status='published') then return;end if;
 if p_target_kind='screening' and not exists(select 1 from public.screenings where id=p_target_id and status='published' and coalesce(event_visibility,'public')='public' and not coalesce(invite_only,false)) then return;end if;
 if p_target_kind='live_stream' and not exists(select 1 from public.live_streams where id=p_target_id and status in ('live','ended') and coalesce(metadata->>'event_visibility','public')='public' and coalesce(metadata->>'invite_only','false')<>'true') then return;end if;
 return query select ec.currency,sum(coalesce(ec.amount_major,ec.amount_minor::numeric/100)),count(distinct ec.contributor_user_id),count(*)::bigint,count(*) filter(where ec.contribution_type='gift')::bigint
 from public.event_contributions ec where ec.status='paid'
 and case p_target_kind when 'content' then ec.content_id=p_target_id when 'screening' then ec.screening_id=p_target_id else ec.live_stream_id=p_target_id end
 group by ec.currency order by ec.currency;
end;
$$;


ALTER FUNCTION "public"."get_event_contribution_totals"("p_target_kind" "text", "p_target_id" "uuid") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."get_event_notification_worker_secret"() RETURNS "text"
    LANGUAGE "sql" STABLE SECURITY DEFINER
    SET "search_path" TO 'public', 'vault', 'pg_temp'
    AS $$
 select decrypted_secret from vault.decrypted_secrets where name='degame-event-notification-worker-token' limit 1;
$$;


ALTER FUNCTION "public"."get_event_notification_worker_secret"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."get_media_transcoder_callback_secret"() RETURNS "text"
    LANGUAGE "sql" SECURITY DEFINER
    SET "search_path" TO 'public', 'vault', 'pg_temp'
    AS $$
  select decrypted_secret from vault.decrypted_secrets where name='degame-media-transcoder-callback-token' limit 1
$$;


ALTER FUNCTION "public"."get_media_transcoder_callback_secret"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."get_media_worker_secret"() RETURNS "text"
    LANGUAGE "sql" SECURITY DEFINER
    SET "search_path" TO 'public', 'vault', 'pg_temp'
    AS $$
  select decrypted_secret from vault.decrypted_secrets where name='degame-media-worker-token' limit 1
$$;


ALTER FUNCTION "public"."get_media_worker_secret"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."get_my_event_contributions"() RETURNS TABLE("id" "uuid", "contribution_type" "text", "amount_minor" bigint, "amount_major" numeric, "currency" "text", "contributor_name" "text", "message" "text", "is_anonymous" boolean, "status" "text", "paid_at" timestamp with time zone, "event_title" "text")
    LANGUAGE "sql" STABLE SECURITY DEFINER
    SET "search_path" TO 'public', 'auth', 'pg_temp'
    AS $$
 select c.id,c.contribution_type,c.amount_minor,c.amount_major,c.currency,
  case when c.is_anonymous then 'Anonymous' else coalesce(nullif(c.contributor_name,''),'Viewer') end,
  c.message,c.is_anonymous,c.status,c.paid_at,
  coalesce(s.title,l.title,ct.title,'Content support')
 from public.event_contributions c
 left join public.screenings s on s.id=c.screening_id
 left join public.live_streams l on l.id=c.live_stream_id
 left join public.content ct on ct.id=c.content_id
 where auth.uid() is not null and c.creator_id=auth.uid()
 order by c.created_at desc limit 100;
$$;


ALTER FUNCTION "public"."get_my_event_contributions"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."get_my_live_stream_lifecycle"("p_screening_id" "uuid") RETURNS TABLE("lifecycle_status" "text", "reconnect_grace_expires_at" timestamp with time zone, "actual_started_at" timestamp with time zone, "actual_ended_at" timestamp with time zone)
    LANGUAGE "plpgsql" STABLE SECURITY DEFINER
    SET "search_path" TO 'public', 'auth', 'pg_temp'
    AS $$
declare v_user uuid := auth.uid();
begin
  if v_user is null then
    raise exception 'authentication required' using errcode='42501';
  end if;
  return query
    select ls.lifecycle_status::text, ls.reconnect_grace_expires_at,
           ls.actual_started_at, ls.actual_ended_at
    from public.live_streams ls
    where ls.creator_id = v_user
      and ls.metadata->>'screening_id' = p_screening_id::text
    order by ls.created_at desc
    limit 1;
end;
$$;


ALTER FUNCTION "public"."get_my_live_stream_lifecycle"("p_screening_id" "uuid") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."get_my_personal_wallet_balances"() RETURNS TABLE("currency" "text", "balance_minor" bigint, "balance_major" numeric)
    LANGUAGE "plpgsql" STABLE SECURITY DEFINER
    SET "search_path" TO 'public', 'pg_temp'
    AS $$
declare v_user uuid:=auth.uid();
begin
 if v_user is null then raise exception 'authentication_required' using errcode='42501'; end if;
 return query select a.currency,a.balance_minor,a.balance_minor::numeric/
  case when a.currency in ('BIF','CLP','DJF','GNF','ISK','JPY','KMF','KRW','PYG','RWF','UGX','VND','VUV','XAF','XOF','XPF') then 1
       when a.currency in ('BHD','IQD','JOD','KWD','LYD','OMR','TND') then 1000 else 100 end
 from public.personal_wallet_accounts a where a.user_id=v_user order by a.currency;
end;
$$;


ALTER FUNCTION "public"."get_my_personal_wallet_balances"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."get_my_studio_account"() RETURNS TABLE("tier" "text", "status" "text")
    LANGUAGE "sql" STABLE SECURITY DEFINER
    SET "search_path" TO 'public', 'pg_temp'
    AS $$
  select sa.tier, sa.status
  from public.studio_accounts sa
  where sa.user_id = auth.uid()
  limit 1;
$$;


ALTER FUNCTION "public"."get_my_studio_account"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."get_my_support_transactions"() RETURNS TABLE("id" "uuid", "direction" "text", "contribution_type" "text", "amount_major" numeric, "currency" "text", "status" "text", "target_title" "text", "display_name" "text", "message" "text", "created_at" timestamp with time zone)
    LANGUAGE "sql" STABLE SECURITY DEFINER
    SET "search_path" TO 'public', 'auth', 'pg_temp'
    AS $$
 select c.id,case when c.creator_id=(select auth.uid()) then 'received' else 'sent' end,
 c.contribution_type,coalesce(c.amount_major,c.amount_minor::numeric/100),c.currency,c.status,
 coalesce(s.title,l.title,ct.title,'Creator support'),
 case when c.creator_id=(select auth.uid()) then case when c.is_anonymous then 'Anonymous' else coalesce(nullif(c.contributor_name,''),'Viewer') end
 else coalesce(nullif(p.display_name,''),nullif(p.full_name,''),'Creator') end,
 c.message,c.created_at
 from public.event_contributions c
 left join public.screenings s on s.id=c.screening_id
 left join public.live_streams l on l.id=c.live_stream_id
 left join public.content ct on ct.id=c.content_id
 left join public.profiles p on p.user_id=c.creator_id
 where c.creator_id=(select auth.uid()) or c.contributor_user_id=(select auth.uid())
 order by c.created_at desc limit 100;
$$;


ALTER FUNCTION "public"."get_my_support_transactions"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."get_my_tenant_config"() RETURNS TABLE("id" "uuid", "name" "text", "slug" "text", "custom_domain" "text", "logo_url" "text", "favicon_url" "text", "primary_color" "text", "secondary_color" "text", "is_active" boolean, "created_at" timestamp with time zone, "updated_at" timestamp with time zone)
    LANGUAGE "plpgsql" STABLE SECURITY DEFINER
    SET "search_path" TO 'public', 'auth', 'pg_temp'
    AS $$
declare v_user uuid:=auth.uid();
begin
 if v_user is null then raise exception 'authentication required' using errcode='42501'; end if;
 return query
 select t.id,t.name,t.slug,t.custom_domain,t.logo_url,t.favicon_url,t.primary_color,t.secondary_color,t.is_active,t.created_at,t.updated_at
 from public.tenants t join public.user_roles r on r.tenant_id=t.id
 where r.user_id=v_user and r.tenant_id is not null
 order by t.created_at desc limit 1;
end;
$$;


ALTER FUNCTION "public"."get_my_tenant_config"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."get_my_wallet_activity"("p_limit" integer DEFAULT 100, "p_before" timestamp with time zone DEFAULT NULL::timestamp with time zone) RETURNS TABLE("id" "uuid", "activity_type" "text", "direction" "text", "amount_major" numeric, "currency" "text", "status" "text", "description" "text", "counterparty" "text", "reference" "text", "created_at" timestamp with time zone)
    LANGUAGE "plpgsql" STABLE SECURITY DEFINER
    SET "search_path" TO 'public', 'pg_temp'
    AS $$
declare v_user uuid:=auth.uid();v_limit integer:=greatest(1,least(coalesce(p_limit,100),100));
begin
 if v_user is null then raise exception 'authentication_required' using errcode='42501';end if;
 return query with activity as (
  select st.id,'ticket_purchase'::text,'outgoing'::text,st.price,coalesce(st.currency,'NGN')::text,coalesce(st.payment_status,'unknown')::text,coalesce(s.title,'Screening ticket')::text,coalesce(nullif(p.display_name,''),nullif(p.full_name,''),'Creator')::text,st.payment_reference::text,st.created_at
  from public.screening_tickets st left join public.screenings s on s.id=st.screening_id left join public.content c on c.id=s.content_id left join public.profiles p on p.user_id=c.creator_id
  where st.user_id=v_user and not (st.payment_reference is not null and exists(select 1 from public.tickets t where t.metadata->>'payment_reference'=st.payment_reference))
  union all
  select t.id,'ticket_purchase'::text,'outgoing'::text,t.price,coalesce(t.currency,'NGN')::text,case when t.revoked_at is not null and lower(coalesce(t.revocation_reason,'')) like '%refund%' then 'refunded' when t.revoked_at is not null then 'revoked' else 'paid' end::text,coalesce(s.title,c.title,'Event ticket')::text,coalesce(nullif(p.display_name,''),nullif(p.full_name,''),'Creator')::text,t.metadata->>'payment_reference',t.created_at
  from public.tickets t left join public.screenings s on s.id::text=t.metadata->>'screening_id' left join public.content c on c.id=t.content_id left join public.profiles p on p.user_id=c.creator_id where t.user_id=v_user
  union all
  select ec.id,ec.contribution_type::text,case when ec.creator_id=v_user then 'incoming' else 'outgoing' end::text,coalesce(ec.amount_major,ec.amount_minor::numeric/100),ec.currency::text,ec.status::text,coalesce(sc.title,ls.title,ct.title,'Creator support')::text,case when ec.creator_id=v_user then case when ec.is_anonymous then 'Anonymous' else coalesce(nullif(ec.contributor_name,''),'Viewer') end else coalesce(nullif(cp.display_name,''),nullif(cp.full_name,''),'Creator') end::text,ec.provider_reference::text,ec.created_at
  from public.event_contributions ec left join public.screenings sc on sc.id=ec.screening_id left join public.live_streams ls on ls.id=ec.live_stream_id left join public.content ct on ct.id=ec.content_id left join public.profiles cp on cp.user_id=ec.creator_id where (ec.creator_id=v_user or ec.contributor_user_id=v_user)
    and not (ec.provider_mode='wallet' and ec.contributor_user_id=v_user)
    and not (ec.creator_id=v_user and ec.status='refunded')
  union all
  select wr.id,'withdrawal'::text,'outgoing'::text,wr.amount,wr.currency::text,wr.status::text,('Withdrawal to '||coalesce(wr.bank_name,'bank account'))::text,'DeGameTV payouts'::text,null::text,wr.created_at from public.withdrawal_requests wr where wr.user_id=v_user
  union all
  select wl.id,'creator_earning_refund'::text,'outgoing'::text,abs(wl.net),wl.currency,'posted'::text,
   'Creator contribution refund reversal'::text,'DeGameTV settlements'::text,wl.event_contribution_id::text,wl.created_at
  from public.wallet_ledger wl where wl.user_id=v_user and wl.kind='refund' and wl.event_contribution_id is not null
  union all
  select pwl.id,pwl.entry_type::text,case when pwl.entry_type in ('contribution_debit','ticket_debit') then 'outgoing' else 'incoming' end::text,
   pwl.amount_minor::numeric/case when pwl.currency in ('BIF','CLP','DJF','GNF','ISK','JPY','KMF','KRW','PYG','RWF','UGX','VND','VUV','XAF','XOF','XPF') then 1 when pwl.currency in ('BHD','IQD','JOD','KWD','LYD','OMR','TND') then 1000 else 100 end,
   pwl.currency,'posted'::text,case pwl.entry_type when 'topup_credit' then 'Personal wallet top-up' when 'contribution_debit' then 'Personal wallet contribution' when 'ticket_debit' then 'Personal wallet ticket purchase' when 'refund_credit' then 'Personal wallet refund' else 'Personal wallet adjustment' end,
   'Personal stored-value wallet'::text,pwl.reference,pwl.created_at from public.personal_wallet_ledger pwl where pwl.user_id=v_user
 )
 select a.id,a.activity_type,a.direction,a.amount_major,a.currency,a.status,a.description,a.counterparty,a.reference,a.created_at
 from activity a where p_before is null or a.created_at<p_before order by a.created_at desc limit v_limit;
end;
$$;


ALTER FUNCTION "public"."get_my_wallet_activity"("p_limit" integer, "p_before" timestamp with time zone) OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."get_payment_provider_runtime_config"("p_provider" "text") RETURNS TABLE("provider" "text", "is_enabled" boolean, "is_live" boolean, "public_key" "text", "secret_key" "text", "webhook_secret" "text")
    LANGUAGE "sql" SECURITY DEFINER
    SET "search_path" TO 'public', 'vault', 'pg_temp'
    AS $$
  select c.provider,c.is_enabled,c.is_live,
    case when c.is_live then c.live_public_key else c.test_public_key end,
    s.decrypted_secret,
    w.decrypted_secret
  from public.payment_provider_configs c
  left join vault.decrypted_secrets s on s.id = case when c.is_live then c.live_secret_ref else c.test_secret_ref end
  left join vault.decrypted_secrets w on w.id = c.webhook_secret_ref
  where c.provider = p_provider and c.is_enabled = true;
$$;


ALTER FUNCTION "public"."get_payment_provider_runtime_config"("p_provider" "text") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."get_platform_release_assignment"("p_release_key" "text", "p_subject_id" "uuid") RETURNS TABLE("rollout_id" "uuid", "release_version" "text", "assigned" boolean, "cohort_basis" "text")
    LANGUAGE "plpgsql" STABLE SECURITY DEFINER
    SET "search_path" TO 'public', 'auth', 'pg_temp'
    AS $$
declare v_rollout public.platform_release_rollouts%rowtype; v_bucket integer;
begin
  if p_subject_id is null or p_release_key is null then raise exception 'release_key_and_subject_required' using errcode='22023'; end if;
  if auth.uid() is not null and auth.uid() <> p_subject_id and not public.is_super_admin(auth.uid()) then raise exception 'subject_mismatch' using errcode='42501'; end if;
  if auth.uid() is null and current_user not in ('service_role','postgres','supabase_admin') then raise exception 'authentication_required' using errcode='42501'; end if;
  select * into v_rollout from public.platform_release_rollouts where release_key = p_release_key and state in ('canary','approved');
  if not found then return query select null::uuid,null::text,false,'not_released'::text; return; end if;
  v_bucket := mod(hashtextextended(p_release_key || ':' || p_subject_id::text, 0) & 9223372036854775807, 10000)::integer;
  return query select v_rollout.id,v_rollout.release_version,(v_rollout.state='approved' or v_bucket < v_rollout.traffic_percentage * 100),'sha256_stable_subject_assignment'::text;
end;
$$;


ALTER FUNCTION "public"."get_platform_release_assignment"("p_release_key" "text", "p_subject_id" "uuid") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."get_service_provider_admin_secret"("p_capability" "text", "p_provider_key" "text") RETURNS TABLE("test_credential" "text", "live_credential" "text", "test_webhook_secret" "text", "live_webhook_secret" "text")
    LANGUAGE "sql" SECURITY DEFINER
    SET "search_path" TO 'public', 'vault', 'pg_temp'
    AS $$
 select coalesce(tc.decrypted_secret,case when not b.is_live then legacy_c.decrypted_secret end),
        coalesce(lc.decrypted_secret,case when b.is_live then legacy_c.decrypted_secret end),
        coalesce(tw.decrypted_secret,case when not b.is_live then legacy_w.decrypted_secret end),
        coalesce(lw.decrypted_secret,case when b.is_live then legacy_w.decrypted_secret end)
 from public.service_provider_bindings b
 left join vault.decrypted_secrets tc on tc.id=b.test_credential_secret_ref
 left join vault.decrypted_secrets lc on lc.id=b.live_credential_secret_ref
 left join vault.decrypted_secrets tw on tw.id=b.test_webhook_secret_ref
 left join vault.decrypted_secrets lw on lw.id=b.live_webhook_secret_ref
 left join vault.decrypted_secrets legacy_c on legacy_c.id=b.credential_secret_ref
 left join vault.decrypted_secrets legacy_w on legacy_w.id=b.webhook_secret_ref
 where b.capability=p_capability and b.provider_key=p_provider_key and b.removed_at is null limit 1;
$$;


ALTER FUNCTION "public"."get_service_provider_admin_secret"("p_capability" "text", "p_provider_key" "text") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."get_service_provider_runtime_config"("p_capability" "text") RETURNS TABLE("id" "uuid", "capability" "text", "provider_key" "text", "is_live" boolean, "base_url" "text", "endpoints" "jsonb", "settings" "jsonb", "credential" "text", "webhook_secret" "text")
    LANGUAGE "sql" SECURITY DEFINER
    SET "search_path" TO 'public', 'vault', 'pg_temp'
    AS $$
 select b.id,b.capability,b.provider_key,b.is_live,b.base_url,b.endpoints,b.settings,
  coalesce(mc.decrypted_secret,lc.decrypted_secret),coalesce(mw.decrypted_secret,lw.decrypted_secret)
 from public.service_provider_bindings b
 left join vault.decrypted_secrets mc on mc.id=case when b.is_live then b.live_credential_secret_ref else b.test_credential_secret_ref end
 left join vault.decrypted_secrets lc on lc.id=b.credential_secret_ref
 left join vault.decrypted_secrets mw on mw.id=case when b.is_live then b.live_webhook_secret_ref else b.test_webhook_secret_ref end
 left join vault.decrypted_secrets lw on lw.id=b.webhook_secret_ref
 where b.capability=p_capability and b.enabled=true and b.removed_at is null and b.health_status='healthy'
 order by b.priority asc,b.provider_key asc;
$$;


ALTER FUNCTION "public"."get_service_provider_runtime_config"("p_capability" "text") OWNER TO "postgres";


COMMENT ON FUNCTION "public"."get_service_provider_runtime_config"("p_capability" "text") IS 'Service-role-only provider router. Returns enabled healthy provider credentials from Vault in deterministic priority-column/provider-key order for backend adapters and automatic failover.';



CREATE OR REPLACE FUNCTION "public"."get_user_tenant_id"("_user_id" "uuid") RETURNS "uuid"
    LANGUAGE "sql" STABLE SECURITY DEFINER
    SET "search_path" TO 'public', 'pg_temp'
    AS $$
  SELECT tenant_id FROM public.user_roles
  WHERE user_id = auth.uid() AND _user_id = auth.uid() LIMIT 1
$$;


ALTER FUNCTION "public"."get_user_tenant_id"("_user_id" "uuid") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."get_withdrawal_bank_details"("p_request_id" "uuid") RETURNS TABLE("request_id" "uuid", "user_id" "uuid", "bank_country" "text", "bank_name" "text", "account_name" "text", "account_number" "text")
    LANGUAGE "sql" STABLE SECURITY DEFINER
    SET "search_path" TO 'public', 'vault', 'pg_temp'
    AS $$
 select w.id,w.user_id,w.bank_country,w.bank_name,w.account_name,s.decrypted_secret
 from public.withdrawal_requests w join vault.decrypted_secrets s on s.id=w.account_secret_ref
 where w.id=p_request_id and w.status in ('approved','processing') and w.account_secret_ref is not null;
$$;


ALTER FUNCTION "public"."get_withdrawal_bank_details"("p_request_id" "uuid") OWNER TO "postgres";


COMMENT ON FUNCTION "public"."get_withdrawal_bank_details"("p_request_id" "uuid") IS 'Service-role-only payout adapter lookup. Decrypts bank details from Vault only for approved or processing withdrawals; never exposed to browser roles.';



CREATE OR REPLACE FUNCTION "public"."grant_creator_on_tier_approval"() RETURNS "trigger"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'public', 'pg_temp'
    AS $$
BEGIN
  IF NEW.status = 'approved' AND (TG_OP = 'INSERT' OR OLD.status IS DISTINCT FROM 'approved') THEN
    IF NOT EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = NEW.user_id AND role = 'creator') THEN
      INSERT INTO public.user_roles(user_id, role) VALUES (NEW.user_id, 'creator');
    END IF;
  END IF;
  RETURN NEW;
END $$;


ALTER FUNCTION "public"."grant_creator_on_tier_approval"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."guard_event_settlement_hold"() RETURNS "trigger"
    LANGUAGE "plpgsql"
    SET "search_path" TO 'public', 'pg_temp'
    AS $$
declare
 v_creator uuid; v_tenant uuid; v_event_end timestamptz; v_delivered timestamptz; v_hours integer;
begin
 if ((new.screening_id is not null)::int + (new.live_stream_id is not null)::int + (new.content_id is not null)::int) <> 1 then
  raise exception 'exactly_one_settlement_target_required';
 end if;
 if new.screening_id is not null then
  select c.creator_id,s.tenant_id,coalesce(s.live_ended_at,s.screening_date,s.release_date),
   case when s.event_type='live' then s.live_replay_ready_at when c.video_url is not null then now() else null end,
   s.settlement_hold_hours
  into v_creator,v_tenant,v_event_end,v_delivered,v_hours
  from public.screenings s join public.content c on c.id=s.content_id where s.id=new.screening_id;
 elsif new.live_stream_id is not null then
  select l.creator_id,l.tenant_id,l.actual_ended_at,
   case when l.recording_enabled and l.settlement_delivery_required then case when l.vod_replay_asset_url is not null then l.actual_ended_at else null end else l.actual_ended_at end,
   l.settlement_hold_hours
  into v_creator,v_tenant,v_event_end,v_delivered,v_hours
  from public.live_streams l where l.id=new.live_stream_id;
 else
  select c.creator_id,c.tenant_id,now(),
   case when c.status='published' and c.video_url is not null then now() else null end,
   new.hold_hours
  into v_creator,v_tenant,v_event_end,v_delivered,v_hours
  from public.content c where c.id=new.content_id;
 end if;
 if v_creator is null or v_creator<>new.creator_id or v_tenant<>new.tenant_id then
  raise exception 'settlement_target_owner_mismatch' using errcode='42501';
 end if;
 new.hold_hours:=coalesce(v_hours,new.hold_hours,48);
 if new.hold_hours not between 24 and 72 then raise exception 'settlement_hold_hours_out_of_range' using errcode='23514'; end if;
 new.event_ended_at:=v_event_end;
 new.delivery_confirmed_at:=v_delivered;
 new.release_at:=case when v_event_end is not null and v_event_end<=now() and v_delivered is not null
  then greatest(v_event_end,v_delivered)+make_interval(hours=>new.hold_hours) else null end;
 if new.hold_status not in ('paid','refunded','disputed','blocked') then
  new.hold_status:=case when new.release_at is not null and new.release_at<=now() then 'eligible' else 'held' end;
 end if;
 return new;
end $$;


ALTER FUNCTION "public"."guard_event_settlement_hold"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."guard_promo_banner"() RETURNS "trigger"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'public', 'pg_temp'
    AS $$
BEGIN
  IF auth.uid() IS NOT NULL AND public.is_super_admin(auth.uid()) THEN
    RETURN NEW;
  END IF;
  IF auth.uid() IS NULL OR NEW.owner_id IS DISTINCT FROM auth.uid() THEN
    RAISE EXCEPTION 'Only the event organizer or a super admin can manage this banner';
  END IF;
  IF TG_OP = 'INSERT' THEN
    NEW.status := 'requested';
    NEW.is_active := false;
  ELSE
    IF NEW.status IS DISTINCT FROM OLD.status OR NEW.is_active IS DISTINCT FROM OLD.is_active THEN
      RAISE EXCEPTION 'Only a super admin can approve, publish, or hide a banner';
    END IF;
    NEW.status := OLD.status;
    NEW.is_active := OLD.is_active;
  END IF;
  RETURN NEW;
END
$$;


ALTER FUNCTION "public"."guard_promo_banner"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."guard_studio_account_owner_update"() RETURNS "trigger"
    LANGUAGE "plpgsql"
    SET "search_path" TO 'public', 'pg_temp'
    AS $$
begin
 if auth.uid()=old.user_id then
  if new.status<>'pending' then raise exception 'studio_status_admin_only'; end if;
  if new.review_notes is distinct from old.review_notes
   or new.reviewed_by is distinct from old.reviewed_by
   or new.reviewed_at is distinct from old.reviewed_at then
   raise exception 'studio_review_metadata_admin_only';
  end if;
 end if;
 return new;
end; $$;


ALTER FUNCTION "public"."guard_studio_account_owner_update"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."handle_new_user"() RETURNS "trigger"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'public', 'pg_temp'
    AS $$
BEGIN
  INSERT INTO public.profiles (user_id, email, full_name)
  VALUES (
    NEW.id,
    NEW.email,
    COALESCE(NEW.raw_user_meta_data ->> 'full_name', NEW.raw_user_meta_data ->> 'name', '')
  );

  INSERT INTO public.user_roles (user_id, role)
  VALUES (NEW.id, 'viewer');

  RETURN NEW;
END;
$$;


ALTER FUNCTION "public"."handle_new_user"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."has_role"("_user_id" "uuid", "_role" "public"."app_role") RETURNS boolean
    LANGUAGE "sql" STABLE SECURITY DEFINER
    SET "search_path" TO 'public', 'pg_temp'
    AS $$
  SELECT auth.uid() IS NOT NULL AND _user_id = auth.uid() AND EXISTS (
    SELECT 1 FROM public.user_roles WHERE user_id = auth.uid() AND role = _role
  )
$$;


ALTER FUNCTION "public"."has_role"("_user_id" "uuid", "_role" "public"."app_role") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."is_active_studio_member"("p_studio_account_id" "uuid", "p_roles" "text"[] DEFAULT NULL::"text"[]) RETURNS boolean
    LANGUAGE "sql" STABLE SECURITY DEFINER
    SET "search_path" TO 'public', 'auth', 'pg_temp'
    AS $$
  select auth.uid() is not null and exists(
    select 1 from public.studio_memberships m
    where m.studio_account_id=p_studio_account_id and m.user_id=auth.uid()
      and m.accepted_at is not null and m.revoked_at is null
      and (p_roles is null or m.role=any(p_roles))
  );
$$;


ALTER FUNCTION "public"."is_active_studio_member"("p_studio_account_id" "uuid", "p_roles" "text"[]) OWNER TO "postgres";


COMMENT ON FUNCTION "public"."is_active_studio_member"("p_studio_account_id" "uuid", "p_roles" "text"[]) IS 'Studio RBAC predicate; binds the subject to auth.uid() and active accepted membership.';



CREATE OR REPLACE FUNCTION "public"."is_active_support_agent"("p_user_id" "uuid") RETURNS boolean
    LANGUAGE "sql" STABLE SECURITY DEFINER
    SET "search_path" TO 'public', 'pg_temp'
    AS $$
 select auth.uid() is not null and auth.uid()=p_user_id
   and exists(select 1 from public.support_agents a where a.user_id=p_user_id and a.is_active=true);
$$;


ALTER FUNCTION "public"."is_active_support_agent"("p_user_id" "uuid") OWNER TO "postgres";


COMMENT ON FUNCTION "public"."is_active_support_agent"("p_user_id" "uuid") IS 'RLS helper: confirms that the caller is the requested active support agent; never accepts an arbitrary user id.';



CREATE OR REPLACE FUNCTION "public"."is_approved_creator"("p_user_id" "uuid") RETURNS boolean
    LANGUAGE "sql" STABLE SECURITY DEFINER
    SET "search_path" TO 'public', 'pg_temp'
    AS $$
  select auth.uid() is not null
    and p_user_id = auth.uid()
    and exists (
      select 1 from public.user_roles r
      where r.user_id = auth.uid() and r.role = 'creator'::public.app_role
    )
    and exists (
      select 1 from public.studio_accounts s
      where s.user_id = auth.uid() and s.status = 'approved'
    );
$$;


ALTER FUNCTION "public"."is_approved_creator"("p_user_id" "uuid") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."is_filmmaker"("_user_id" "uuid") RETURNS boolean
    LANGUAGE "sql" STABLE SECURITY DEFINER
    SET "search_path" TO 'public', 'pg_temp'
    AS $$
  SELECT auth.uid() IS NOT NULL AND _user_id = auth.uid() AND EXISTS (
    SELECT 1 FROM public.user_roles WHERE user_id = auth.uid() AND role = 'creator'
  )
$$;


ALTER FUNCTION "public"."is_filmmaker"("_user_id" "uuid") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."is_kyc_verified"("_user_id" "uuid") RETURNS boolean
    LANGUAGE "sql" STABLE SECURITY DEFINER
    SET "search_path" TO 'public', 'pg_temp'
    AS $$
  SELECT auth.uid() IS NOT NULL AND _user_id = auth.uid() AND EXISTS (
    SELECT 1 FROM public.profiles WHERE user_id = auth.uid() AND kyc_status = 'verified'
  )
$$;


ALTER FUNCTION "public"."is_kyc_verified"("_user_id" "uuid") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."is_studio_member"("_user_id" "uuid") RETURNS boolean
    LANGUAGE "sql" STABLE SECURITY DEFINER
    SET "search_path" TO 'public', 'pg_temp'
    AS $$
  SELECT _user_id = auth.uid() AND EXISTS (
    SELECT 1
    FROM public.studio_members m
    JOIN public.studio_accounts a ON a.user_id = m.owner_id
    WHERE m.member_user_id = _user_id
      AND m.status = 'active'
      AND a.tier = 'business'
      AND a.status = 'approved'
  )
$$;


ALTER FUNCTION "public"."is_studio_member"("_user_id" "uuid") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."is_super_admin"("_user_id" "uuid") RETURNS boolean
    LANGUAGE "sql" STABLE SECURITY DEFINER
    SET "search_path" TO 'public', 'pg_temp'
    AS $$
  SELECT auth.uid() IS NOT NULL AND _user_id = auth.uid() AND EXISTS (
    SELECT 1 FROM public.user_roles WHERE user_id = auth.uid() AND role = 'super_admin'
  )
$$;


ALTER FUNCTION "public"."is_super_admin"("_user_id" "uuid") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."prevent_creator_base_currency_change"() RETURNS "trigger"
    LANGUAGE "plpgsql"
    SET "search_path" TO 'public', 'pg_temp'
    AS $$
begin
  if old.base_currency is not null and new.base_currency is distinct from old.base_currency then
    raise exception 'creator_base_currency_is_immutable' using errcode='23514';
  end if;
  if new.base_currency is not null and not exists (
    select 1 from public.country_currency_rules r
    where r.currency_code=new.base_currency and r.enabled
  ) then
    raise exception 'unsupported_creator_base_currency' using errcode='22023';
  end if;
  return new;
end $$;


ALTER FUNCTION "public"."prevent_creator_base_currency_change"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."prevent_screening_creator_currency_change"() RETURNS "trigger"
    LANGUAGE "plpgsql"
    SET "search_path" TO 'public', 'pg_temp'
    AS $$
begin
  if old.base_currency is not null and new.base_currency is distinct from old.base_currency then
    raise exception 'screening_creator_base_currency_is_immutable' using errcode='23514';
  end if;
  if old.price_currency is not null and new.price_currency is distinct from old.price_currency then
    raise exception 'screening_creator_price_currency_is_immutable' using errcode='23514';
  end if;
  return new;
end
$$;


ALTER FUNCTION "public"."prevent_screening_creator_currency_change"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."publish_creator_content"("p_content_id" "uuid") RETURNS "jsonb"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'public', 'storage', 'pg_temp'
    AS $$
declare v_user uuid:=auth.uid(); v_content public.content%rowtype; v_has_master boolean:=false; v_has_screening boolean:=false;
begin
 if v_user is null or not public.is_approved_creator(v_user) or not exists(select 1 from public.user_roles where user_id=v_user and role='creator'::public.app_role) then raise exception 'approved_creator_required' using errcode='42501'; end if;
 select * into v_content from public.content where id=p_content_id and creator_id=v_user for update;
 if not found then raise exception 'content_not_found'; end if;
 if v_content.status not in ('draft','processing','scheduled') then raise exception 'content_not_publishable'; end if;
 if nullif(trim(v_content.title),'') is null then raise exception 'content_title_required'; end if;
 if v_content.poster_url is null and v_content.type<>'live' then raise exception 'content_poster_required'; end if;
 if v_content.type in ('movie','episode','short','vod') then
  if v_content.video_url is null then raise exception 'content_master_required'; end if;
  select exists(select 1 from storage.objects o where o.bucket_id='creator-masters' and o.name=v_content.video_url and o.owner=v_user and o.archived_at is null and coalesce(o.is_delete_marker,false)=false) into v_has_master;
  if not v_has_master then raise exception 'master_media_missing'; end if;
 elsif v_content.type='trailer' then
  if v_content.video_url is null and v_content.trailer_url is null then raise exception 'trailer_asset_required'; end if;
  if v_content.video_url is not null then
   select exists(select 1 from storage.objects o where o.bucket_id='creator-masters' and o.name=v_content.video_url and o.owner=v_user and o.archived_at is null and coalesce(o.is_delete_marker,false)=false) into v_has_master;
   if not v_has_master then raise exception 'master_media_missing'; end if;
  end if;
 elsif v_content.type='live' then
  null;
 elsif v_content.type='series' then
  if jsonb_typeof(coalesce(v_content.metadata,'{}'::jsonb))<>'object' then raise exception 'invalid_series_metadata'; end if;
 else raise exception 'unsupported_content_type';
 end if;
 if coalesce(v_content.metadata->>'rights_declaration','')='' then raise exception 'rights_declaration_required'; end if;
 update public.content set status='published',updated_at=now() where id=p_content_id;
 update public.filmmaker_submissions set status='approved' where content_id=p_content_id and status in ('pending','approved');
 insert into public.audit_logs(user_id,action,entity_type,entity_id,new_data) values(v_user,'creator.content.published','content',p_content_id,jsonb_build_object('tenant_id',v_content.tenant_id,'content_type',v_content.type,'publication_policy','verified_creator_self_publish','automated_validation',true));
 return jsonb_build_object('content_id',p_content_id,'status','published','share_path','/content/'||p_content_id::text);
end; $$;


ALTER FUNCTION "public"."publish_creator_content"("p_content_id" "uuid") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."purchase_personal_wallet_live_ticket"("p_user_id" "uuid", "p_screening_id" "uuid", "p_stream_id" "uuid", "p_ticket_type" "text", "p_email" "text", "p_amount_minor" bigint, "p_amount_major" numeric, "p_platform_fee_major" numeric, "p_currency" "text", "p_reference" "text", "p_early_bird_reserved" boolean DEFAULT false) RETURNS "jsonb"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'public', 'pg_temp'
    AS $_$
DECLARE
  v_screening public.screenings%rowtype; v_stream public.live_streams%rowtype;
  v_order public.live_payment_orders%rowtype; v_ticket public.tickets%rowtype;
  v_creator uuid; v_balance bigint; v_fee_minor bigint; v_scale bigint; v_release_at timestamptz;
  v_from timestamptz; v_until timestamptz;
BEGIN
  IF coalesce(current_setting('request.jwt.claim.role',true),'') <> 'service_role' THEN
    RAISE EXCEPTION 'service_role_required' USING ERRCODE='42501';
  END IF;
  IF p_user_id IS NULL OR p_ticket_type NOT IN ('live','replay','combo') OR p_amount_minor<=0
     OR p_amount_major<=0 OR p_platform_fee_major<0 OR p_platform_fee_major>p_amount_major
     OR p_currency !~ '^[A-Z]{3}$' OR p_email !~* '^[A-Z0-9._%+-]+@[A-Z0-9.-]+[.][A-Z]{2,}$'
     OR p_reference !~ '^DTVLW_[A-Za-z0-9]+$' THEN
    RAISE EXCEPTION 'invalid_wallet_live_ticket_order' USING ERRCODE='22023';
  END IF;
  SELECT * INTO v_order FROM public.live_payment_orders WHERE provider_reference=p_reference FOR UPDATE;
  IF FOUND THEN
    IF v_order.provider_mode<>'wallet' OR v_order.status<>'paid' THEN RAISE EXCEPTION 'wallet_order_reference_conflict'; END IF;
    SELECT * INTO v_ticket FROM public.tickets WHERE metadata->>'payment_reference'=p_reference ORDER BY created_at DESC LIMIT 1;
    RETURN jsonb_build_object('success',true,'already_paid',true,'ticket_id',v_ticket.id,'ticket_code',v_ticket.ticket_code,
      'balance_minor',(SELECT balance_minor FROM public.personal_wallet_accounts WHERE user_id=p_user_id AND currency=p_currency));
  END IF;
  SELECT * INTO v_screening FROM public.screenings WHERE id=p_screening_id AND status='published' FOR SHARE;
  SELECT * INTO v_stream FROM public.live_streams WHERE id=p_stream_id AND tenant_id=v_screening.tenant_id
    AND metadata @> jsonb_build_object('screening_id',p_screening_id::text) FOR SHARE;
  IF v_screening.id IS NULL OR v_stream.id IS NULL THEN RAISE EXCEPTION 'event_unavailable'; END IF;

  INSERT INTO public.personal_wallet_accounts(user_id,currency,balance_minor) VALUES(p_user_id,p_currency,0)
    ON CONFLICT(user_id,currency) DO NOTHING;
  SELECT balance_minor INTO v_balance FROM public.personal_wallet_accounts WHERE user_id=p_user_id AND currency=p_currency FOR UPDATE;
  IF v_balance<p_amount_minor THEN RAISE EXCEPTION 'insufficient_personal_wallet_funds' USING ERRCODE='22023'; END IF;
  UPDATE public.personal_wallet_accounts SET balance_minor=balance_minor-p_amount_minor,updated_at=now()
    WHERE user_id=p_user_id AND currency=p_currency RETURNING balance_minor INTO v_balance;

  v_from:=CASE WHEN p_ticket_type='replay' THEN coalesce(v_screening.live_replay_ready_at,now()) ELSE now() END;
  v_until:=CASE WHEN p_ticket_type='live' THEN greatest(coalesce(v_screening.screening_date,now())+interval '24 hours',now()+interval '1 hour')
    ELSE coalesce(v_screening.live_replay_ready_at,now())+make_interval(hours=>v_screening.replay_access_hours) END;

  INSERT INTO public.live_payment_orders(
    tenant_id,user_id,guest_checkout,screening_id,stream_id,ticket_type,provider,provider_reference,email,
    amount_minor,amount_major,platform_fee_major,currency,status,provider_mode,provider_transaction_id,paid_at,metadata
  ) VALUES (
    v_screening.tenant_id,p_user_id,false,v_screening.id,v_stream.id,p_ticket_type::public.ticket_type,
    'personal_wallet',p_reference,lower(trim(p_email)),p_amount_minor,p_amount_major,p_platform_fee_major,p_currency,
    'paid','wallet','personal-wallet:'||p_reference,now(),
    jsonb_build_object('created_from','viewer_checkout','guest_checkout',false,'provider_mode','wallet','early_bird_reserved',p_early_bird_reserved)
  );
  INSERT INTO public.tickets(user_id,tenant_id,content_id,stream_id,ticket_type,ticket_code,price,currency,valid_from,valid_until,guest_email,metadata)
  VALUES(p_user_id,v_screening.tenant_id,v_screening.content_id,v_stream.id,p_ticket_type::public.ticket_type,
    upper(substr(encode(extensions.gen_random_bytes(12),'hex'),1,16)),p_amount_major,p_currency,v_from,v_until,NULL,
    jsonb_build_object('payment_reference',p_reference,'provider','personal_wallet','transaction_id','personal-wallet:'||p_reference,
      'screening_id',v_screening.id,'guest',false,'early_bird_reserved',p_early_bird_reserved))
  RETURNING * INTO v_ticket;
  INSERT INTO public.personal_wallet_ledger(user_id,currency,entry_type,amount_minor,balance_after_minor,idempotency_key,reference,metadata)
  VALUES(p_user_id,p_currency,'ticket_debit',p_amount_minor,v_balance,'ticket:'||p_reference,p_reference,
    jsonb_build_object('ticket_source','live','ticket_id',v_ticket.id));

  SELECT c.creator_id INTO v_creator FROM public.content c WHERE c.id=v_screening.content_id;
  IF v_creator IS NOT NULL THEN
    v_scale:=CASE WHEN p_currency IN ('BIF','CLP','DJF','GNF','ISK','JPY','KMF','KRW','PYG','RWF','UGX','VND','VUV','XAF','XOF','XPF') THEN 1
      WHEN p_currency IN ('BHD','IQD','JOD','KWD','LYD','OMR','TND') THEN 1000 ELSE 100 END;
    v_fee_minor:=round(least(p_amount_major,p_platform_fee_major)*v_scale)::bigint;
    INSERT INTO public.event_settlement_holds(tenant_id,creator_id,screening_id,live_stream_id,source_type,source_id,currency,
      gross_amount_minor,net_amount_minor,hold_status,hold_hours,content_id)
    VALUES(v_screening.tenant_id,v_creator,v_screening.id,v_stream.id,'ticket',v_ticket.id,p_currency,p_amount_minor,
      greatest(0,p_amount_minor-v_fee_minor),'held',coalesce(v_screening.settlement_hold_hours,48),v_screening.content_id)
    ON CONFLICT(source_type,source_id) DO NOTHING;
    SELECT release_at INTO v_release_at FROM public.event_settlement_holds WHERE source_type='ticket' AND source_id=v_ticket.id;
    INSERT INTO public.wallet_ledger(user_id,ticket_id,screening_id,gross,fee,net,currency,kind,settles_at)
    VALUES(v_creator,v_ticket.id,v_screening.id,p_amount_major,least(p_amount_major,p_platform_fee_major),
      p_amount_major-least(p_amount_major,p_platform_fee_major),p_currency,'sale',coalesce(v_release_at,'infinity'::timestamptz))
    ON CONFLICT(ticket_id,kind) WHERE ticket_id IS NOT NULL AND kind IN ('sale','refund') DO NOTHING;
  END IF;
  RETURN jsonb_build_object('success',true,'already_paid',false,'ticket_id',v_ticket.id,'ticket_code',v_ticket.ticket_code,'balance_minor',v_balance);
END;
$_$;


ALTER FUNCTION "public"."purchase_personal_wallet_live_ticket"("p_user_id" "uuid", "p_screening_id" "uuid", "p_stream_id" "uuid", "p_ticket_type" "text", "p_email" "text", "p_amount_minor" bigint, "p_amount_major" numeric, "p_platform_fee_major" numeric, "p_currency" "text", "p_reference" "text", "p_early_bird_reserved" boolean) OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."purchase_personal_wallet_screening_ticket"("p_user_id" "uuid", "p_screening_id" "uuid", "p_email" "text", "p_amount_minor" bigint, "p_amount_major" numeric, "p_platform_fee_major" numeric, "p_currency" "text", "p_location" "text", "p_ticket_code" "text", "p_watch_code" "text", "p_reference" "text") RETURNS "jsonb"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'public', 'pg_temp'
    AS $_$
DECLARE
  v_screening public.screenings%rowtype;
  v_ticket public.screening_tickets%rowtype;
  v_order public.guest_payment_orders%rowtype;
  v_creator uuid;
  v_balance bigint;
  v_fee_minor bigint;
  v_scale bigint;
  v_release_at timestamptz;
BEGIN
  IF coalesce(current_setting('request.jwt.claim.role',true),'') <> 'service_role' THEN
    RAISE EXCEPTION 'service_role_required' USING ERRCODE='42501';
  END IF;
  IF p_user_id IS NULL OR p_screening_id IS NULL OR p_amount_minor <= 0 OR p_amount_major <= 0
     OR p_platform_fee_major < 0 OR p_platform_fee_major > p_amount_major
     OR p_currency !~ '^[A-Z]{3}$' OR p_location NOT IN ('nigeria','international')
     OR p_email !~* '^[A-Z0-9._%+-]+@[A-Z0-9.-]+[.][A-Z]{2,}$'
     OR p_ticket_code !~ '^[A-F0-9]{8,64}$' OR p_watch_code !~ '^[a-f0-9]{40}$'
     OR p_reference !~ '^DTVW_[A-Za-z0-9]+$' THEN
    RAISE EXCEPTION 'invalid_wallet_ticket_order' USING ERRCODE='22023';
  END IF;

  SELECT * INTO v_order FROM public.guest_payment_orders
  WHERE provider_reference=p_reference FOR UPDATE;
  IF FOUND THEN
    IF v_order.provider_mode <> 'wallet' OR v_order.status <> 'paid' THEN
      RAISE EXCEPTION 'wallet_order_reference_conflict';
    END IF;
    SELECT * INTO v_ticket FROM public.screening_tickets WHERE id=v_order.ticket_id;
    RETURN jsonb_build_object('success',true,'already_paid',true,'ticket_id',v_ticket.id,
      'ticket_code',v_ticket.ticket_code,'watch_code',v_ticket.watch_code,
      'balance_minor',(SELECT balance_minor FROM public.personal_wallet_accounts WHERE user_id=p_user_id AND currency=p_currency));
  END IF;

  SELECT * INTO v_screening FROM public.screenings
  WHERE id=p_screening_id AND status='published' FOR SHARE;
  IF NOT FOUND THEN RAISE EXCEPTION 'screening_unavailable'; END IF;

  INSERT INTO public.personal_wallet_accounts(user_id,currency,balance_minor)
  VALUES(p_user_id,p_currency,0) ON CONFLICT(user_id,currency) DO NOTHING;
  SELECT balance_minor INTO v_balance FROM public.personal_wallet_accounts
  WHERE user_id=p_user_id AND currency=p_currency FOR UPDATE;
  IF v_balance < p_amount_minor THEN
    RAISE EXCEPTION 'insufficient_personal_wallet_funds' USING ERRCODE='22023';
  END IF;
  UPDATE public.personal_wallet_accounts SET balance_minor=balance_minor-p_amount_minor,updated_at=now()
  WHERE user_id=p_user_id AND currency=p_currency RETURNING balance_minor INTO v_balance;

  INSERT INTO public.screening_tickets(
    tenant_id,screening_id,user_id,email,ticket_code,location,price,currency,addons,
    payment_status,payment_method,payment_reference,watch_code,ticket_kind
  ) VALUES (
    v_screening.tenant_id,v_screening.id,p_user_id,lower(trim(p_email)),p_ticket_code,p_location,
    p_amount_major,p_currency,'[]'::jsonb,'completed','personal_wallet',p_reference,p_watch_code,
    CASE WHEN v_screening.lifecycle='replay' THEN 'replay' ELSE 'live' END
  ) RETURNING * INTO v_ticket;

  INSERT INTO public.guest_payment_orders(
    ticket_id,provider,provider_reference,email,amount_minor,currency,status,provider_mode,
    platform_fee_major,provider_transaction_id,paid_at
  ) VALUES (
    v_ticket.id,'personal_wallet',p_reference,lower(trim(p_email)),p_amount_minor,p_currency,
    'paid','wallet',p_platform_fee_major,'personal-wallet:'||p_reference,now()
  );

  INSERT INTO public.personal_wallet_ledger(
    user_id,currency,entry_type,amount_minor,balance_after_minor,idempotency_key,reference,metadata
  ) VALUES (
    p_user_id,p_currency,'ticket_debit',p_amount_minor,v_balance,'ticket:'||p_reference,
    p_reference,jsonb_build_object('ticket_source','screening','ticket_id',v_ticket.id)
  );

  SELECT c.creator_id INTO v_creator FROM public.content c WHERE c.id=v_screening.content_id;
  IF v_creator IS NOT NULL THEN
    v_scale:=CASE
      WHEN p_currency IN ('BIF','CLP','DJF','GNF','ISK','JPY','KMF','KRW','PYG','RWF','UGX','VND','VUV','XAF','XOF','XPF') THEN 1
      WHEN p_currency IN ('BHD','IQD','JOD','KWD','LYD','OMR','TND') THEN 1000 ELSE 100 END;
    v_fee_minor:=round(least(p_amount_major,p_platform_fee_major)*v_scale)::bigint;
    INSERT INTO public.event_settlement_holds(
      tenant_id,creator_id,screening_id,source_type,source_id,currency,
      gross_amount_minor,net_amount_minor,hold_status,hold_hours
    ) VALUES (
      v_screening.tenant_id,v_creator,v_screening.id,'ticket',v_ticket.id,p_currency,
      p_amount_minor,greatest(0,p_amount_minor-v_fee_minor),'held',
      coalesce(v_screening.settlement_hold_hours,48)
    ) ON CONFLICT(source_type,source_id) DO NOTHING;
    SELECT release_at INTO v_release_at FROM public.event_settlement_holds
    WHERE source_type='ticket' AND source_id=v_ticket.id;
    INSERT INTO public.wallet_ledger(
      user_id,ticket_id,screening_id,gross,fee,net,currency,kind,settles_at
    ) VALUES (
      v_creator,v_ticket.id,v_screening.id,p_amount_major,
      least(p_amount_major,p_platform_fee_major),p_amount_major-least(p_amount_major,p_platform_fee_major),
      p_currency,'sale',coalesce(v_release_at,'infinity'::timestamptz)
    ) ON CONFLICT(ticket_id,kind)
      WHERE ticket_id IS NOT NULL AND kind IN ('sale','refund') DO NOTHING;
  END IF;
  RETURN jsonb_build_object('success',true,'already_paid',false,'ticket_id',v_ticket.id,
    'ticket_code',v_ticket.ticket_code,'watch_code',v_ticket.watch_code,'balance_minor',v_balance);
END;
$_$;


ALTER FUNCTION "public"."purchase_personal_wallet_screening_ticket"("p_user_id" "uuid", "p_screening_id" "uuid", "p_email" "text", "p_amount_minor" bigint, "p_amount_major" numeric, "p_platform_fee_major" numeric, "p_currency" "text", "p_location" "text", "p_ticket_code" "text", "p_watch_code" "text", "p_reference" "text") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."rate_support_ticket"("p_ticket_id" "uuid", "p_rating" smallint) RETURNS "jsonb"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'public', 'auth', 'pg_temp'
    AS $$
declare v_ticket public.support_tickets%rowtype;
begin
 if auth.uid() is null then raise exception 'authentication_required' using errcode='42501'; end if;
 if p_ticket_id is null or p_rating is null or p_rating<1 or p_rating>5 then raise exception 'invalid_rating' using errcode='22023'; end if;
 select * into v_ticket from public.support_tickets where id=p_ticket_id and user_id=auth.uid() for update;
 if not found or v_ticket.status not in ('resolved','closed') then raise exception 'ticket_not_rateable' using errcode='42501'; end if;
 if v_ticket.satisfaction_rating is not null then raise exception 'ticket_already_rated' using errcode='22023'; end if;
 update public.support_tickets set satisfaction_rating=p_rating,updated_at=now() where id=p_ticket_id;
 return jsonb_build_object('ticket_id',p_ticket_id,'rating',p_rating);
end;
$$;


ALTER FUNCTION "public"."rate_support_ticket"("p_ticket_id" "uuid", "p_rating" smallint) OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."refresh_event_settlement_holds"("p_limit" integer DEFAULT 500) RETURNS integer
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'public', 'pg_temp'
    AS $$
declare v_count integer:=0; r record;
begin
 if auth.role()<>'service_role' then raise exception 'service_role_required' using errcode='42501'; end if;
 if p_limit<1 or p_limit>5000 then raise exception 'invalid_batch_limit' using errcode='22023'; end if;
 for r in
  select id,source_type,source_id,release_at
  from public.event_settlement_holds
  where hold_status='held'
  order by created_at
  limit p_limit
  for update skip locked
 loop
  update public.event_settlement_holds
   set event_ended_at=event_ended_at,delivery_confirmed_at=delivery_confirmed_at,updated_at=now()
   where id=r.id;
  update public.event_settlement_holds
   set hold_status='eligible',updated_at=now()
   where id=r.id and hold_status='held' and release_at is not null and release_at<=now();
  if found then
   v_count:=v_count+1;
   if r.source_type='ticket' then
    update public.wallet_ledger set settles_at=r.release_at where ticket_id=r.source_id and kind='sale';
   elsif r.source_type in ('tip','gift') then
    update public.wallet_ledger set settles_at=r.release_at where event_contribution_id=r.source_id;
   end if;
  end if;
 end loop;
 return v_count;
end;
$$;


ALTER FUNCTION "public"."refresh_event_settlement_holds"("p_limit" integer) OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."refund_personal_wallet_contribution"("p_contribution_id" "uuid") RETURNS "jsonb"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'public', 'pg_temp'
    AS $$
declare c public.event_contributions%rowtype;v_balance bigint;v_scale bigint;v_amount_major numeric;
begin
 if coalesce(current_setting('request.jwt.claim.role',true),'')<>'service_role' then raise exception 'service_role_required' using errcode='42501';end if;
 select * into c from public.event_contributions where id=p_contribution_id for update;
 if not found then raise exception 'contribution_not_found' using errcode='P0002';end if;
 if c.provider_mode<>'wallet' then raise exception 'not_a_wallet_contribution' using errcode='22023';end if;
 if c.status='refunded' then select balance_minor into v_balance from public.personal_wallet_accounts where user_id=c.contributor_user_id and currency=c.currency;return jsonb_build_object('success',true,'already_refunded',true,'balance_minor',v_balance);end if;
 if c.status<>'paid' then raise exception 'wallet_contribution_not_paid' using errcode='22023';end if;
 insert into public.personal_wallet_accounts(user_id,currency,balance_minor) values(c.contributor_user_id,c.currency,0) on conflict(user_id,currency) do nothing;
 select balance_minor into v_balance from public.personal_wallet_accounts where user_id=c.contributor_user_id and currency=c.currency for update;
 update public.personal_wallet_accounts set balance_minor=balance_minor+c.amount_minor,updated_at=now() where user_id=c.contributor_user_id and currency=c.currency returning balance_minor into v_balance;
 insert into public.personal_wallet_ledger(user_id,currency,entry_type,amount_minor,balance_after_minor,idempotency_key,reference,related_contribution_id)
 values(c.contributor_user_id,c.currency,'refund_credit',c.amount_minor,v_balance,'refund:'||c.id::text,c.provider_reference,c.id);
 update public.event_contributions set status='refunded' where id=c.id;
 update public.event_settlement_holds set hold_status='refunded',released_at=now(),updated_at=now() where source_type=c.contribution_type and source_id=c.id and hold_status='held';
 v_scale:=case when c.currency in ('BIF','CLP','DJF','GNF','ISK','JPY','KMF','KRW','PYG','RWF','UGX','VND','VUV','XAF','XOF','XPF') then 1 when c.currency in ('BHD','IQD','JOD','KWD','LYD','OMR','TND') then 1000 else 100 end;
 v_amount_major:=coalesce(c.amount_major,c.amount_minor::numeric/v_scale);
 insert into public.wallet_ledger(user_id,screening_id,event_contribution_id,gross,fee,net,currency,kind,settles_at)
 values(c.creator_id,c.screening_id,c.id,-v_amount_major,0,-v_amount_major,c.currency,'refund',now())
 on conflict(event_contribution_id,kind) where event_contribution_id is not null do nothing;
 return jsonb_build_object('success',true,'already_refunded',false,'balance_minor',v_balance);
end;
$$;


ALTER FUNCTION "public"."refund_personal_wallet_contribution"("p_contribution_id" "uuid") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."refund_personal_wallet_ticket"("p_ticket_id" "uuid", "p_reason" "text") RETURNS "jsonb"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'public', 'pg_temp'
    AS $$
DECLARE
  v_screening public.screening_tickets%rowtype;
  v_live public.tickets%rowtype;
  v_order public.guest_payment_orders%rowtype;
  v_live_order public.live_payment_orders%rowtype;
  v_user uuid;
  v_currency text;
  v_amount bigint;
  v_balance bigint;
  v_reference text;
  v_is_live boolean := false;
BEGIN
  IF coalesce(current_setting('request.jwt.claim.role',true),'') <> 'service_role' THEN
    RAISE EXCEPTION 'service_role_required' USING ERRCODE='42501';
  END IF;
  IF p_ticket_id IS NULL OR length(trim(coalesce(p_reason,'')))<3 THEN
    RAISE EXCEPTION 'invalid_refund_request' USING ERRCODE='22023';
  END IF;

  SELECT * INTO v_screening FROM public.screening_tickets WHERE id=p_ticket_id FOR UPDATE;
  IF FOUND THEN
    SELECT * INTO v_order FROM public.guest_payment_orders WHERE ticket_id=p_ticket_id FOR UPDATE;
    IF NOT FOUND OR v_order.provider_mode<>'wallet' THEN RAISE EXCEPTION 'not_a_wallet_ticket'; END IF;
    v_user:=v_screening.user_id; v_currency:=v_order.currency; v_amount:=v_order.amount_minor; v_reference:=v_order.provider_reference;
    IF v_screening.refunded_at IS NOT NULL OR v_order.status='refunded' THEN
      SELECT balance_minor INTO v_balance FROM public.personal_wallet_accounts WHERE user_id=v_user AND currency=v_currency;
      RETURN jsonb_build_object('success',true,'already_refunded',true,'balance_minor',v_balance);
    END IF;
    IF v_order.status<>'paid' OR v_screening.payment_status<>'completed' OR v_user IS NULL THEN
      RAISE EXCEPTION 'wallet_ticket_not_paid';
    END IF;
    UPDATE public.screening_tickets SET payment_status='refunded',refunded_at=now(),refund_reason=p_reason WHERE id=p_ticket_id;
    UPDATE public.guest_payment_orders SET status='refunded',updated_at=now() WHERE id=v_order.id;
  ELSE
    SELECT * INTO v_live FROM public.tickets WHERE id=p_ticket_id FOR UPDATE;
    IF NOT FOUND THEN RAISE EXCEPTION 'ticket_not_found'; END IF;
    v_reference:=v_live.metadata->>'payment_reference';
    SELECT * INTO v_live_order FROM public.live_payment_orders WHERE provider_reference=v_reference FOR UPDATE;
    IF NOT FOUND OR v_live_order.provider_mode<>'wallet' THEN RAISE EXCEPTION 'not_a_wallet_ticket'; END IF;
    v_is_live:=true; v_user:=v_live.user_id; v_currency:=v_live_order.currency; v_amount:=v_live_order.amount_minor;
    IF v_live.revoked_at IS NOT NULL OR v_live_order.status='refunded' THEN
      SELECT balance_minor INTO v_balance FROM public.personal_wallet_accounts WHERE user_id=v_user AND currency=v_currency;
      RETURN jsonb_build_object('success',true,'already_refunded',true,'balance_minor',v_balance);
    END IF;
    IF v_live_order.status<>'paid' OR v_user IS NULL THEN RAISE EXCEPTION 'wallet_ticket_not_paid'; END IF;
    UPDATE public.tickets SET revoked_at=now(),revocation_reason=p_reason WHERE id=p_ticket_id;
    UPDATE public.live_payment_orders SET status='refunded',updated_at=now() WHERE id=v_live_order.id;
  END IF;

  INSERT INTO public.personal_wallet_accounts(user_id,currency,balance_minor)
  VALUES(v_user,v_currency,0) ON CONFLICT(user_id,currency) DO NOTHING;
  UPDATE public.personal_wallet_accounts SET balance_minor=balance_minor+v_amount,updated_at=now()
  WHERE user_id=v_user AND currency=v_currency RETURNING balance_minor INTO v_balance;
  INSERT INTO public.personal_wallet_ledger(
    user_id,currency,entry_type,amount_minor,balance_after_minor,idempotency_key,reference,metadata
  ) VALUES (
    v_user,v_currency,'refund_credit',v_amount,v_balance,'ticket-refund:'||p_ticket_id::text,
    v_reference,jsonb_build_object('ticket_id',p_ticket_id,'reason',p_reason)
  ) ON CONFLICT(idempotency_key) DO NOTHING;

  INSERT INTO public.wallet_ledger(user_id,ticket_id,screening_id,gross,fee,net,currency,kind,settles_at)
  SELECT user_id,ticket_id,screening_id,-gross,-fee,-net,currency,'refund',now()
  FROM public.wallet_ledger WHERE ticket_id=p_ticket_id AND kind='sale'
  ON CONFLICT(ticket_id,kind) WHERE ticket_id IS NOT NULL AND kind IN ('sale','refund') DO NOTHING;
  UPDATE public.event_settlement_holds SET hold_status='refunded',updated_at=now()
  WHERE source_type='ticket' AND source_id=p_ticket_id AND hold_status IN ('held','eligible','blocked');

  RETURN jsonb_build_object('success',true,'already_refunded',false,'balance_minor',v_balance,'live_ticket',v_is_live);
END;
$$;


ALTER FUNCTION "public"."refund_personal_wallet_ticket"("p_ticket_id" "uuid", "p_reason" "text") OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."release_domains" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "tenant_id" "uuid",
    "content_id" "uuid" NOT NULL,
    "subdomain" "text" NOT NULL,
    "hostname" "text" NOT NULL,
    "domain_kind" "text" DEFAULT 'platform_subdomain'::"text" NOT NULL,
    "status" "text" DEFAULT 'pending_dns'::"text" NOT NULL,
    "branding" "jsonb" DEFAULT '{}'::"jsonb" NOT NULL,
    "dns_verified_at" timestamp with time zone,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "updated_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "verification_token_hash" "text",
    "dns_target" "text",
    "ssl_status" "text" DEFAULT 'not_requested'::"text" NOT NULL,
    "ssl_certificate_expires_at" timestamp with time zone,
    "verification_status" "public"."production_domain_status",
    "seo_metadata" "jsonb" DEFAULT '{}'::"jsonb" NOT NULL,
    "branding_version" bigint,
    "verified_at" timestamp with time zone,
    "last_verification_at" timestamp with time zone,
    "verification_error" "text",
    "ssl_provider_key" "text",
    CONSTRAINT "release_domains_domain_kind_check" CHECK (("domain_kind" = ANY (ARRAY['platform_subdomain'::"text", 'custom_domain'::"text"]))),
    CONSTRAINT "release_domains_hostname_check" CHECK ((("hostname" = "lower"("hostname")) AND (POSITION(('://'::"text") IN ("hostname")) = 0))),
    CONSTRAINT "release_domains_status_check" CHECK (("status" = ANY (ARRAY['pending_dns'::"text", 'active'::"text", 'suspended'::"text"]))),
    CONSTRAINT "release_domains_subdomain_check" CHECK (("subdomain" ~ '^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$'::"text"))
);


ALTER TABLE "public"."release_domains" OWNER TO "postgres";


COMMENT ON TABLE "public"."release_domains" IS '@graphql({"description":"Canonical per-production storefront hostname registry. Includes DNS ownership and SSL lifecycle; no duplicate production domain table.","max_rows":50})';



COMMENT ON COLUMN "public"."release_domains"."ssl_provider_key" IS 'Provider binding responsible for this domain certificate lifecycle; callback identity must match before state transitions.';



CREATE OR REPLACE FUNCTION "public"."register_release_domain"("p_content_id" "uuid", "p_subdomain" "text", "p_custom_hostname" "text" DEFAULT NULL::"text", "p_branding" "jsonb" DEFAULT '{}'::"jsonb") RETURNS "public"."release_domains"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'public', 'pg_temp'
    AS $_$
declare v_content public.content%rowtype; v_slug text; v_root text; v_host text; v_row public.release_domains%rowtype;
begin
 if auth.uid() is null then raise exception 'Authentication required'; end if;
 select * into v_content from public.content where id=p_content_id and creator_id=auth.uid();
 if not found then raise exception 'Content not found or not owned by this creator'; end if;
 if v_content.status not in ('draft','published') then raise exception 'Only draft or published titles can have a release domain'; end if;
 v_slug:=trim(both '-' from lower(regexp_replace(coalesce(nullif(p_subdomain,''),v_content.slug,v_content.title),'[^a-z0-9]+','-','g')));
 if length(v_slug)<2 or length(v_slug)>63 then raise exception 'Release subdomain must be 2-63 characters'; end if;
 if v_slug in ('www','api','admin','app','auth','mail','ftp','cdn','assets','support','help','status','checkout','billing','studio','cinema') then raise exception 'This subdomain is reserved'; end if;
 select setting_value->>'releaseDomain' into v_root from public.platform_settings where setting_key='domain_settings';
 v_root:=lower(nullif(btrim(v_root),''));
 if v_root is null or v_root !~ '^[a-z0-9.-]+$' or position('..' in v_root)>0 then raise exception 'A valid release domain must be configured by an administrator'; end if;
 v_host:=case when p_custom_hostname is null or btrim(p_custom_hostname)='' then v_slug||'.'||v_root else lower(btrim(p_custom_hostname)) end;
 if v_host !~ '^[a-z0-9.-]+$' or position('..' in v_host)>0 then raise exception 'Invalid hostname'; end if;
 insert into public.release_domains(tenant_id,content_id,subdomain,hostname,domain_kind,status,branding)
 values(v_content.tenant_id,v_content.id,v_slug,v_host,case when p_custom_hostname is null or btrim(p_custom_hostname)='' then 'platform_subdomain' else 'custom_domain' end,case when p_custom_hostname is null or btrim(p_custom_hostname)='' then 'active' else 'pending_dns' end,coalesce(p_branding,'{}'::jsonb))
 on conflict(content_id) do update set subdomain=excluded.subdomain,hostname=excluded.hostname,domain_kind=excluded.domain_kind,status=case when excluded.domain_kind='platform_subdomain' then 'active' else public.release_domains.status end,branding=excluded.branding,updated_at=now()
 returning * into v_row;
 return v_row;
end $_$;


ALTER FUNCTION "public"."register_release_domain"("p_content_id" "uuid", "p_subdomain" "text", "p_custom_hostname" "text", "p_branding" "jsonb") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."reject_personal_wallet_ledger_mutation"() RETURNS "trigger"
    LANGUAGE "plpgsql"
    SET "search_path" TO 'public', 'pg_temp'
    AS $$
begin raise exception 'personal_wallet_ledger_is_immutable' using errcode='42501'; end;
$$;


ALTER FUNCTION "public"."reject_personal_wallet_ledger_mutation"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."release_event_early_bird_slot"("p_provider_reference" "text") RETURNS "void"
    LANGUAGE "sql" SECURITY DEFINER
    SET "search_path" TO 'public', 'pg_temp'
    AS $$
  update public.event_early_bird_reservations
     set reservation_status='released', released_at=now()
   where provider_reference=p_provider_reference
     and reservation_status='reserved';
$$;


ALTER FUNCTION "public"."release_event_early_bird_slot"("p_provider_reference" "text") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."release_expired_seat_holds"() RETURNS integer
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'public'
    AS $$
DECLARE v_count integer;
BEGIN
 UPDATE public.screening_seat_reservations SET status='expired',updated_at=now()
 WHERE status='held' AND hold_expires_at<=now();
 GET DIAGNOSTICS v_count=ROW_COUNT;
 RETURN v_count;
END;
$$;


ALTER FUNCTION "public"."release_expired_seat_holds"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."reopen_support_ticket"("p_ticket_id" "uuid") RETURNS "jsonb"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'public', 'auth', 'pg_temp'
    AS $$
declare v_ticket public.support_tickets%rowtype;
begin
 if auth.uid() is null then raise exception 'authentication_required' using errcode='42501';end if;
 update public.support_tickets set status='open',resolved_at=null,closed_at=null,updated_at=now(),last_message_at=now()
 where id=p_ticket_id and user_id=auth.uid() and status in ('resolved','closed')
 returning * into v_ticket;
 if not found then raise exception 'ticket_not_reopenable' using errcode='22023';end if;
 return jsonb_build_object('id',v_ticket.id,'ticket_number',v_ticket.ticket_number,'status',v_ticket.status);
end;$$;


ALTER FUNCTION "public"."reopen_support_ticket"("p_ticket_id" "uuid") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."request_wallet_withdrawal"("p_amount" numeric, "p_currency" "text", "p_bank_country" "text", "p_bank_name" "text", "p_account_number" "text", "p_account_name" "text") RETURNS "jsonb"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'public', 'vault', 'auth', 'pg_temp'
    AS $_$
declare v_user uuid:=auth.uid();v_settled numeric:=0;v_reserved numeric:=0;v_available numeric:=0;v_request public.withdrawal_requests%rowtype;v_secret_ref uuid;v_last4 text;
begin
 if v_user is null then raise exception 'Authentication required.' using errcode='42501';end if;
 if p_amount is null or p_amount<=0 or p_currency !~ '^[A-Z]{3}$' or p_bank_country !~ '^[A-Z]{2}$'
  or length(trim(coalesce(p_bank_name,'')))<2 or length(trim(coalesce(p_account_name,'')))<2
  or trim(coalesce(p_account_number,'')) !~ '^[A-Za-z0-9 -]{4,34}$'
  or length(regexp_replace(trim(coalesce(p_account_number,'')),'[^A-Za-z0-9]','','g'))<4 then
  raise exception 'Invalid payout request details.' using errcode='22023';
 end if;
 if not exists(select 1 from public.country_currency_rules where country_code=p_bank_country and enabled)
  or not exists(select 1 from public.country_currency_rules where currency_code=p_currency and enabled) then
  raise exception 'Unsupported payout country or currency.' using errcode='22023';
 end if;
 perform pg_advisory_xact_lock(hashtextextended(v_user::text||':'||p_currency,0));
 select coalesce(sum(l.net),0) into v_settled from public.wallet_ledger l where l.user_id=v_user and l.currency=p_currency and l.settles_at<=now();
 select coalesce(sum(w.amount),0) into v_reserved from public.withdrawal_requests w where w.user_id=v_user and w.currency=p_currency and w.status not in ('rejected','failed');
 v_available:=v_settled-v_reserved;
 if p_amount>v_available then raise exception 'Insufficient settled funds for % withdrawal. Available: %.',p_currency,greatest(v_available,0) using errcode='22023';end if;
 v_secret_ref:=vault.create_secret(trim(p_account_number),'degame-withdrawal-'||gen_random_uuid()::text||'-v1','Encrypted withdrawal bank account details',null);
 v_last4:=right(regexp_replace(trim(p_account_number),'[^A-Za-z0-9]','','g'),4);
 insert into public.withdrawal_requests(user_id,amount,currency,bank_country,bank_name,account_number,account_secret_ref,account_name,status)
 values(v_user,p_amount,p_currency,p_bank_country,trim(p_bank_name),'****'||v_last4,v_secret_ref,trim(p_account_name),'pending') returning * into v_request;
 insert into public.audit_logs(user_id,action,entity_type,entity_id,new_data) values(v_user,'wallet.withdrawal_requested','withdrawal_request',v_request.id,
  jsonb_build_object('amount',p_amount,'currency',p_currency,'bank_country',p_bank_country,'status','pending'));
 return jsonb_build_object('id',v_request.id,'amount',v_request.amount,'currency',v_request.currency,'bank_country',v_request.bank_country,'status',v_request.status,'created_at',v_request.created_at,'available_after_request',v_available-p_amount);
end $_$;


ALTER FUNCTION "public"."request_wallet_withdrawal"("p_amount" numeric, "p_currency" "text", "p_bank_country" "text", "p_bank_name" "text", "p_account_number" "text", "p_account_name" "text") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."reserve_event_early_bird_slot"("p_screening_id" "uuid", "p_provider_reference" "text", "p_expires_at" timestamp with time zone DEFAULT ("now"() + '00:20:00'::interval)) RETURNS boolean
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'public', 'pg_temp'
    AS $$
declare v_event public.screenings%rowtype; v_used bigint;
begin
  if p_provider_reference is null or length(p_provider_reference)<8 then
    raise exception 'invalid_provider_reference' using errcode='22023';
  end if;
  select * into v_event from public.screenings where id=p_screening_id for update;
  if not found or v_event.status<>'published' then raise exception 'event_not_available' using errcode='P0002'; end if;
  if v_event.sales_open_at is not null and now()<v_event.sales_open_at then raise exception 'ticket_sales_not_open' using errcode='P0001'; end if;
  if v_event.sales_close_at is not null and now()>=v_event.sales_close_at then raise exception 'ticket_sales_closed' using errcode='P0001'; end if;
  if v_event.early_bird_price is null or v_event.early_bird_ends_at is null
     or now()>=v_event.early_bird_ends_at or coalesce(v_event.early_bird_capacity,0)<=0 then return false; end if;
  if p_expires_at<=now() or p_expires_at>now()+interval '30 minutes' then
    raise exception 'invalid_reservation_expiry' using errcode='22023';
  end if;
  delete from public.event_early_bird_reservations
   where screening_id=p_screening_id and reservation_status='reserved' and expires_at<=now();

  select
    (select count(*) from public.tickets t
      where t.content_id=v_event.content_id
        and t.stream_id is not null
        and t.revoked_at is null
        and t.created_at<=v_event.early_bird_ends_at)
    +
    (select count(*) from public.event_early_bird_reservations r
      where r.screening_id=p_screening_id
        and r.reservation_status='reserved'
        and r.expires_at>now())
  into v_used;
  if v_used>=v_event.early_bird_capacity then return false; end if;
  insert into public.event_early_bird_reservations(screening_id,provider_reference,reservation_status,expires_at)
  values(p_screening_id,p_provider_reference,'reserved',p_expires_at)
  on conflict(provider_reference) do nothing;
  return found;
end;
$$;


ALTER FUNCTION "public"."reserve_event_early_bird_slot"("p_screening_id" "uuid", "p_provider_reference" "text", "p_expires_at" timestamp with time zone) OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."reserve_screening_seat"("p_screening_id" "uuid", "p_seat_id" "uuid", "p_screening_ticket_id" "uuid" DEFAULT NULL::"uuid", "p_ticket_id" "uuid" DEFAULT NULL::"uuid", "p_guest_payment_order_id" "uuid" DEFAULT NULL::"uuid", "p_live_payment_order_id" "uuid" DEFAULT NULL::"uuid", "p_hold_minutes" integer DEFAULT 10) RETURNS "jsonb"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'public'
    AS $$
DECLARE v_user uuid:=auth.uid(); v_res public.screening_seat_reservations%rowtype;
BEGIN
 IF v_user IS NULL THEN RAISE EXCEPTION 'authentication_required' USING ERRCODE='42501'; END IF;
 IF num_nonnulls(p_screening_ticket_id,p_ticket_id,p_guest_payment_order_id,p_live_payment_order_id)<>1
   OR p_hold_minutes NOT BETWEEN 1 AND 20 THEN RAISE EXCEPTION 'invalid_reservation_request'; END IF;
 IF NOT EXISTS(SELECT 1 FROM public.screening_seats WHERE id=p_seat_id AND screening_id=p_screening_id AND is_enabled) THEN
   RAISE EXCEPTION 'seat_unavailable';
 END IF;
 IF p_screening_ticket_id IS NOT NULL AND NOT EXISTS(SELECT 1 FROM public.screening_tickets
   WHERE id=p_screening_ticket_id AND screening_id=p_screening_id AND user_id=v_user
   AND payment_status='completed' AND refunded_at IS NULL AND expires_at>now()) THEN RAISE EXCEPTION 'verified_ticket_required'; END IF;
 IF p_ticket_id IS NOT NULL AND NOT EXISTS(SELECT 1 FROM public.tickets
   WHERE id=p_ticket_id AND user_id=v_user AND revoked_at IS NULL AND valid_from<=now() AND valid_until>now()
   AND metadata->>'screening_id'=p_screening_id::text) THEN RAISE EXCEPTION 'verified_ticket_required'; END IF;
 IF p_guest_payment_order_id IS NOT NULL AND NOT EXISTS(SELECT 1 FROM public.guest_payment_orders o
   JOIN public.screening_tickets st ON st.id=o.ticket_id WHERE o.id=p_guest_payment_order_id
   AND st.screening_id=p_screening_id AND st.user_id=v_user AND o.status='pending') THEN RAISE EXCEPTION 'valid_pending_order_required'; END IF;
 IF p_live_payment_order_id IS NOT NULL AND NOT EXISTS(SELECT 1 FROM public.live_payment_orders o
   WHERE o.id=p_live_payment_order_id AND o.screening_id=p_screening_id AND o.user_id=v_user AND o.status='pending') THEN RAISE EXCEPTION 'valid_pending_order_required'; END IF;
 INSERT INTO public.screening_seat_reservations(screening_id,seat_id,screening_ticket_id,ticket_id,
   guest_payment_order_id,live_payment_order_id,user_id,status,hold_expires_at)
 VALUES(p_screening_id,p_seat_id,p_screening_ticket_id,p_ticket_id,p_guest_payment_order_id,p_live_payment_order_id,
   v_user,CASE WHEN p_screening_ticket_id IS NOT NULL OR p_ticket_id IS NOT NULL THEN 'confirmed' ELSE 'held' END,
   CASE WHEN p_screening_ticket_id IS NOT NULL OR p_ticket_id IS NOT NULL THEN NULL ELSE now()+make_interval(mins=>p_hold_minutes) END)
 RETURNING * INTO v_res;
 RETURN jsonb_build_object('success',true,'reservation_id',v_res.id,'status',v_res.status,'hold_expires_at',v_res.hold_expires_at);
EXCEPTION WHEN unique_violation THEN RAISE EXCEPTION 'seat_already_reserved' USING ERRCODE='23505';
END;
$$;


ALTER FUNCTION "public"."reserve_screening_seat"("p_screening_id" "uuid", "p_seat_id" "uuid", "p_screening_ticket_id" "uuid", "p_ticket_id" "uuid", "p_guest_payment_order_id" "uuid", "p_live_payment_order_id" "uuid", "p_hold_minutes" integer) OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."resolve_platform_security_alert"("p_alert_id" "uuid", "p_actor_id" "uuid", "p_resolution_note" "text") RETURNS "jsonb"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'public', 'pg_temp'
    AS $$
declare v_alert public.platform_security_alerts%rowtype;
begin
 if p_actor_id is null or not exists(select 1 from public.user_roles where user_id=p_actor_id and role='super_admin') then raise exception 'super_admin_required' using errcode='42501';end if;
 if p_resolution_note is null or length(btrim(p_resolution_note))<5 then raise exception 'security_alert_resolution_note_required' using errcode='22023';end if;
 select * into v_alert from public.platform_security_alerts where id=p_alert_id for update;
 if not found then raise exception 'security_alert_not_found' using errcode='P0002';end if;
 if v_alert.resolved_at is not null then raise exception 'security_alert_already_resolved' using errcode='40001';end if;
 update public.platform_security_alerts set resolved_at=now(),resolved_by=p_actor_id,resolution_note=btrim(p_resolution_note)
  where id=p_alert_id returning * into v_alert;
 insert into public.audit_logs(user_id,action,entity_type,entity_id,new_data)
 values(p_actor_id,'security_alert.resolved','platform_security_alert',p_alert_id,
  jsonb_build_object('severity',v_alert.severity,'event_key',v_alert.event_key,'resolution_note',v_alert.resolution_note));
 return to_jsonb(v_alert);
end;
$$;


ALTER FUNCTION "public"."resolve_platform_security_alert"("p_alert_id" "uuid", "p_actor_id" "uuid", "p_resolution_note" "text") OWNER TO "postgres";


COMMENT ON FUNCTION "public"."resolve_platform_security_alert"("p_alert_id" "uuid", "p_actor_id" "uuid", "p_resolution_note" "text") IS 'Atomic audited super-admin resolution of high-risk platform security alerts.';



CREATE OR REPLACE FUNCTION "public"."resolve_release_domain"("p_hostname" "text") RETURNS TABLE("content_id" "uuid", "content_slug" "text", "content_title" "text", "content_type" "text", "screening_id" "uuid", "domain_branding" "jsonb")
    LANGUAGE "sql" STABLE SECURITY DEFINER
    SET "search_path" TO 'public', 'pg_temp'
    AS $$
  select
    c.id,
    c.slug,
    c.title,
    c.type::text,
    s.id,
    coalesce(rd.branding,'{}'::jsonb) ||
      jsonb_build_object(
        'seo',coalesce(rd.seo_metadata,'{}'::jsonb),
        'domainKind',rd.domain_kind,
        'hostname',rd.hostname
      )
  from public.release_domains rd
  join public.content c on c.id=rd.content_id and c.status='published'
  left join lateral (
    select sc.id
    from public.screenings sc
    where sc.content_id=c.id and sc.status='published'
    order by sc.screening_date asc nulls last
    limit 1
  ) s on true
  where rd.hostname=lower(split_part(coalesce(p_hostname,''),':',1))
    and rd.status='active'
    and coalesce(rd.verification_status,'ACTIVE'::public.production_domain_status)='ACTIVE'
  limit 1
$$;


ALTER FUNCTION "public"."resolve_release_domain"("p_hostname" "text") OWNER TO "postgres";


COMMENT ON FUNCTION "public"."resolve_release_domain"("p_hostname" "text") IS 'Public read RPC. Resolves an active verified hostname to its public storefront configuration; no credentials or private owner fields are returned.';



CREATE OR REPLACE FUNCTION "public"."review_creator_submission"("p_submission_id" "uuid", "p_status" "text", "p_admin_note" "text") RETURNS "jsonb"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'public', 'pg_temp'
    AS $$
declare v_user uuid:=auth.uid(); v_submission public.filmmaker_submissions%rowtype;
begin
 if v_user is null or not (public.has_role(v_user,'super_admin'::public.app_role) or public.has_role(v_user,'platform_admin'::public.app_role)) then raise exception 'forbidden'; end if;
 if p_status not in ('approved','rejected','in_review') then raise exception 'invalid_status'; end if;
 if p_status='rejected' and length(trim(coalesce(p_admin_note,'')))<10 then raise exception 'rejection_reason_required'; end if;
 select * into v_submission from public.filmmaker_submissions where id=p_submission_id for update;
 if not found then raise exception 'submission_not_found'; end if;
 if lower(v_submission.submitter_email)=lower(coalesce(auth.jwt()->>'email','')) then raise exception 'self_review_forbidden'; end if;
 if v_submission.status in ('approved','rejected') then raise exception 'submission_already_reviewed'; end if;
 if p_status='approved' and v_submission.content_id is null then raise exception 'submission_content_missing'; end if;
 update public.filmmaker_submissions set status=p_status,admin_notes=nullif(trim(p_admin_note),''),updated_at=now() where id=p_submission_id;
 return jsonb_build_object('submission_id',p_submission_id,'status',p_status,'content_id',v_submission.content_id);
end; $$;


ALTER FUNCTION "public"."review_creator_submission"("p_submission_id" "uuid", "p_status" "text", "p_admin_note" "text") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."review_kyc_application"("p_user_id" "uuid", "p_decision" "text", "p_reason" "text", "p_ip_address" "text" DEFAULT NULL::"text", "p_user_agent" "text" DEFAULT NULL::"text") RETURNS "jsonb"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'public', 'pg_temp'
    AS $$
DECLARE
  v_actor uuid := auth.uid();
  v_status text;
  v_id_path text;
  v_selfie_path text;
  v_now timestamptz := now();
  v_role_granted boolean := false;
  v_identity_id uuid;
BEGIN
  IF v_actor IS NULL THEN RAISE EXCEPTION 'authentication_required' USING errcode = '28000'; END IF;
  IF v_actor = p_user_id THEN RAISE EXCEPTION 'identity_self_review_forbidden' USING errcode = '42501'; END IF;
  IF NOT EXISTS (SELECT 1 FROM public.user_roles WHERE user_id=v_actor AND role::text IN ('super_admin','platform_admin')) THEN
    RAISE EXCEPTION 'identity_review_forbidden' USING errcode = '42501';
  END IF;
  IF p_decision NOT IN ('verified','rejected') THEN RAISE EXCEPTION 'invalid_identity_decision' USING errcode = '22023'; END IF;
  IF p_reason IS NULL OR length(trim(p_reason))<10 OR length(trim(p_reason))>1000 THEN
    RAISE EXCEPTION 'identity_review_reason_required' USING errcode = '22023';
  END IF;

  SELECT kyc_status,kyc_id_url,kyc_selfie_url INTO v_status,v_id_path,v_selfie_path
  FROM public.profiles WHERE user_id=p_user_id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'identity_applicant_not_found' USING errcode = 'P0002'; END IF;
  IF v_status<>'pending' THEN RAISE EXCEPTION 'identity_application_not_pending' USING errcode = '55000'; END IF;
  IF v_id_path IS NULL OR v_selfie_path IS NULL THEN RAISE EXCEPTION 'identity_evidence_missing' USING errcode = '23514'; END IF;

  UPDATE public.profiles SET kyc_status=p_decision,
    kyc_verified_at=CASE WHEN p_decision='verified' THEN v_now ELSE NULL END, updated_at=v_now
  WHERE user_id=p_user_id AND kyc_status='pending';

  UPDATE public.identity_verifications
  SET status=p_decision,
      rejection_reason=CASE WHEN p_decision='rejected' THEN trim(p_reason) ELSE NULL END,
      reviewed_by=v_actor,
      reviewed_at=v_now,
      provider_result=coalesce(provider_result,'{}'::jsonb) || jsonb_build_object(
        'review_source','admin_manual_review','review_reason',trim(p_reason),
        'reviewed_by',v_actor,'reviewed_at',v_now
      ),
      updated_at=v_now
  WHERE id=(
    SELECT id FROM public.identity_verifications
    WHERE user_id=p_user_id AND status IN ('pending','processing')
    ORDER BY submitted_at DESC LIMIT 1
    FOR UPDATE
  )
  RETURNING id INTO v_identity_id;

  IF p_decision='verified' AND NOT EXISTS (
    SELECT 1 FROM public.user_roles WHERE user_id=p_user_id AND role='creator'::public.app_role AND tenant_id IS NULL
  ) THEN
    INSERT INTO public.user_roles(user_id,role,tenant_id) VALUES(p_user_id,'creator'::public.app_role,NULL);
    v_role_granted:=true;
  END IF;

  INSERT INTO public.audit_logs(user_id,action,entity_type,entity_id,old_data,new_data,ip_address,user_agent)
  VALUES(v_actor,CASE WHEN p_decision='verified' THEN 'identity.application.approved' ELSE 'identity.application.rejected' END,
    'profile',p_user_id,jsonb_build_object('kyc_status',v_status),
    jsonb_build_object('kyc_status',p_decision,'identity_verification_id',v_identity_id,
      'reason',trim(p_reason),'reviewed_by',v_actor,'reviewed_at',v_now,'creator_role_granted',v_role_granted),
    p_ip_address,p_user_agent);
  RETURN jsonb_build_object('success',true,'status',p_decision,'creator_role_granted',v_role_granted,
    'identity_verification_id',v_identity_id,'reviewed_at',v_now);
END
$$;


ALTER FUNCTION "public"."review_kyc_application"("p_user_id" "uuid", "p_decision" "text", "p_reason" "text", "p_ip_address" "text", "p_user_agent" "text") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."review_studio_account"("p_account_id" "uuid", "p_decision" "text", "p_reason" "text") RETURNS "jsonb"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'public', 'storage', 'pg_temp'
    AS $$
declare v_user uuid:=auth.uid(); v_account public.studio_accounts%rowtype;
begin
 if v_user is null or not (public.has_role(v_user,'super_admin'::public.app_role) or public.has_role(v_user,'platform_admin'::public.app_role)) then raise exception 'forbidden'; end if;
 if p_decision not in ('approved','rejected') then raise exception 'invalid_decision'; end if;
 if length(trim(coalesce(p_reason,'')))<10 or length(trim(p_reason))>1000 then raise exception 'review_reason_required'; end if;
 select * into v_account from public.studio_accounts where id=p_account_id for update;
 if not found then raise exception 'studio_application_not_found'; end if;
 if v_account.user_id=v_user then raise exception 'self_review_forbidden'; end if;
 if v_account.status not in ('pending','rejected') then raise exception 'studio_application_not_pending'; end if;
 if not exists(select 1 from public.user_roles where user_id=v_account.user_id and role='creator'::public.app_role) then raise exception 'creator_identity_role_required'; end if;
 if p_decision='approved' and v_account.tier='business' then
  if not v_account.rights_declared or v_account.cac_doc_path is null then raise exception 'business_evidence_required'; end if;
  if not exists(select 1 from storage.objects o where o.bucket_id='kyb-docs' and o.name=v_account.cac_doc_path and o.owner=v_account.user_id and o.archived_at is null and coalesce(o.is_delete_marker,false)=false) then raise exception 'business_document_missing'; end if;
 end if;
 update public.studio_accounts set status=p_decision,review_notes=trim(p_reason),reviewed_by=v_user,reviewed_at=now(),updated_at=now() where id=p_account_id;
 insert into public.audit_logs(user_id,action,entity_type,entity_id,new_data)
 values(v_user,'studio.application.'||p_decision,'studio_account',p_account_id,jsonb_build_object('applicant_id',v_account.user_id,'tier',v_account.tier,'reason',trim(p_reason)));
 return jsonb_build_object('account_id',p_account_id,'user_id',v_account.user_id,'status',p_decision);
end; $$;


ALTER FUNCTION "public"."review_studio_account"("p_account_id" "uuid", "p_decision" "text", "p_reason" "text") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."rotate_service_provider_secret"("p_capability" "text", "p_provider_key" "text", "p_secret_kind" "text", "p_secret" "text") RETURNS "uuid"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'public', 'vault', 'pg_temp'
    AS $_$
declare v_actor uuid:=auth.uid();v_version integer;v_ref uuid;
begin
 if v_actor is null or not public.has_role(v_actor,'super_admin'::public.app_role) then raise exception 'forbidden' using errcode='42501';end if;
 if p_capability not in ('payments','identity','bank_verification','video_delivery','email','live_streaming','fx_rates','storage','cdn','drm','sms','push','geolocation','analytics','ai_text','ai_moderation','ai_embeddings')
   or p_provider_key !~ '^[a-z][a-z0-9_-]{1,63}$'
   or p_secret_kind not in ('test_credential','live_credential','test_webhook','live_webhook')
   or p_secret is null or length(p_secret)<8 then raise exception 'invalid_provider_secret_rotation' using errcode='22023';end if;
 perform pg_advisory_xact_lock(hashtextextended(p_capability||':'||p_provider_key||':'||p_secret_kind,0));
 select coalesce(max(version),0)+1 into v_version from public.service_provider_secret_versions
  where capability=p_capability and provider_key=p_provider_key and secret_kind=p_secret_kind;
 v_ref:=vault.create_secret(p_secret,
  'degame-'||p_capability||'-'||p_provider_key||'-'||p_secret_kind||'-v'||v_version,
  'DeGameTV provider secret version '||v_version,null);
 update public.service_provider_secret_versions set retired_at=now()
  where capability=p_capability and provider_key=p_provider_key and secret_kind=p_secret_kind and retired_at is null;
 insert into public.service_provider_secret_versions(capability,provider_key,secret_kind,version,secret_ref,created_by)
 values(p_capability,p_provider_key,p_secret_kind,v_version,v_ref,v_actor);
 insert into public.audit_logs(user_id,action,entity_type,new_data)
 values(v_actor,'provider.secret.rotated','service_provider_secret',
  jsonb_build_object('capability',p_capability,'provider',p_provider_key,'secret_kind',p_secret_kind,'version',v_version));
 return v_ref;
end;
$_$;


ALTER FUNCTION "public"."rotate_service_provider_secret"("p_capability" "text", "p_provider_key" "text", "p_secret_kind" "text", "p_secret" "text") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."run_event_settlement_maintenance"() RETURNS integer
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'public', 'pg_temp'
    AS $$
declare v_count integer;
begin
  perform set_config('request.jwt.claim.role','service_role',true);
  v_count:=public.refresh_event_settlement_holds(500);
  delete from public.event_early_bird_reservations
   where reservation_status='reserved' and expires_at<=now();
  update public.event_access_invites
     set status='expired'
   where status in ('pending','sent') and expires_at is not null and expires_at<=now();
  return v_count;
end;
$$;


ALTER FUNCTION "public"."run_event_settlement_maintenance"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."set_screening_access_model"() RETURNS "trigger"
    LANGUAGE "plpgsql"
    SET "search_path" TO 'public', 'pg_temp'
    AS $$
BEGIN
 NEW.access_model := CASE
  WHEN NEW.base_price IS NOT NULL THEN CASE WHEN NEW.base_price=0 THEN 'FREE' ELSE 'TICKETED' END
  WHEN coalesce(NEW.live_price_ngn,0)=0 AND coalesce(NEW.live_price_usd,0)=0 THEN 'FREE'
  ELSE 'TICKETED' END;
 RETURN NEW;
END;
$$;


ALTER FUNCTION "public"."set_screening_access_model"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."spend_personal_wallet_for_contribution"("p_contribution_id" "uuid") RETURNS "jsonb"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'public', 'pg_temp'
    AS $_$
declare c public.event_contributions%rowtype;v_balance bigint;v_release_at timestamptz;v_hold_hours integer;v_fee_minor bigint;v_scale bigint;
begin
 if coalesce(current_setting('request.jwt.claim.role',true),'')<>'service_role' then raise exception 'service_role_required' using errcode='42501';end if;
 if p_contribution_id is null then raise exception 'contribution_required' using errcode='22023';end if;
 select * into c from public.event_contributions where id=p_contribution_id for update;
 if not found then raise exception 'contribution_not_found' using errcode='P0002';end if;
 if c.provider_mode='wallet' and c.status='paid' then select balance_minor into v_balance from public.personal_wallet_accounts where user_id=c.contributor_user_id and currency=c.currency;return jsonb_build_object('success',true,'already_paid',true,'contribution_id',c.id,'balance_minor',v_balance);end if;
 if c.status<>'pending' or c.contributor_user_id is null or c.provider_mode<>'wallet' then raise exception 'wallet_contribution_not_pending' using errcode='22023';end if;
 if c.amount_minor<=0 or c.currency !~ '^[A-Z]{3}$' then raise exception 'invalid_contribution_amount' using errcode='22023';end if;
 insert into public.personal_wallet_accounts(user_id,currency,balance_minor) values(c.contributor_user_id,c.currency,0) on conflict(user_id,currency) do nothing;
 select balance_minor into v_balance from public.personal_wallet_accounts where user_id=c.contributor_user_id and currency=c.currency for update;
 if v_balance<c.amount_minor then raise exception 'insufficient_personal_wallet_funds' using errcode='22023';end if;
 update public.personal_wallet_accounts set balance_minor=balance_minor-c.amount_minor,updated_at=now() where user_id=c.contributor_user_id and currency=c.currency returning balance_minor into v_balance;
 insert into public.personal_wallet_ledger(user_id,currency,entry_type,amount_minor,balance_after_minor,idempotency_key,reference,related_contribution_id)
 values(c.contributor_user_id,c.currency,'contribution_debit',c.amount_minor,v_balance,'contribution:'||c.id::text,c.provider_reference,c.id);
 v_scale:=case when c.currency in ('BIF','CLP','DJF','GNF','ISK','JPY','KMF','KRW','PYG','RWF','UGX','VND','VUV','XAF','XOF','XPF') then 1 when c.currency in ('BHD','IQD','JOD','KWD','LYD','OMR','TND') then 1000 else 100 end;
 v_fee_minor:=round(least(coalesce(c.amount_major,c.amount_minor::numeric/v_scale),greatest(0,coalesce(c.platform_fee_major,0)))*v_scale)::bigint;
 if c.content_id is not null then v_hold_hours:=48;
 elsif c.screening_id is not null then select coalesce(settlement_hold_hours,48) into v_hold_hours from public.screenings where id=c.screening_id;
 else select coalesce(settlement_hold_hours,48) into v_hold_hours from public.live_streams where id=c.live_stream_id;end if;
 insert into public.event_settlement_holds(tenant_id,creator_id,screening_id,live_stream_id,content_id,source_type,source_id,currency,gross_amount_minor,net_amount_minor,hold_status,hold_hours)
 values(c.tenant_id,c.creator_id,c.screening_id,c.live_stream_id,c.content_id,c.contribution_type,c.id,c.currency,c.amount_minor,greatest(0,c.amount_minor-v_fee_minor),'held',coalesce(v_hold_hours,48))
 on conflict(source_type,source_id) do nothing;
 select release_at into v_release_at from public.event_settlement_holds where source_type=c.contribution_type and source_id=c.id;
 update public.event_contributions set status='paid',provider_transaction_id='personal-wallet:'||c.id::text,paid_at=now() where id=c.id;
 insert into public.wallet_ledger(user_id,screening_id,event_contribution_id,gross,fee,net,currency,kind,settles_at)
 values(c.creator_id,c.screening_id,c.id,coalesce(c.amount_major,c.amount_minor::numeric/v_scale),coalesce(c.platform_fee_major,0),
 coalesce(c.amount_major,c.amount_minor::numeric/v_scale)-coalesce(c.platform_fee_major,0),c.currency,c.contribution_type,coalesce(v_release_at,'infinity'::timestamptz))
 on conflict(event_contribution_id,kind) where event_contribution_id is not null do nothing;
 return jsonb_build_object('success',true,'already_paid',false,'contribution_id',c.id,'balance_minor',v_balance);
end;
$_$;


ALTER FUNCTION "public"."spend_personal_wallet_for_contribution"("p_contribution_id" "uuid") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."stamp_financial_currency_snapshot"() RETURNS "trigger"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'public', 'pg_temp'
    AS $_$
declare
 v_row jsonb:=to_jsonb(new);v_old jsonb;v_patch jsonb:='{}'::jsonb;
 v_currency text;v_platform_base text;v_creator_currency text;v_settlement_currency text;v_provider_key text;
 v_rate public.platform_fx_rate_cache%rowtype;v_now timestamptz:=now();
begin
 if tg_op='UPDATE' then
  v_old:=to_jsonb(old);
  v_patch:=jsonb_build_object('original_currency',v_old->'original_currency','creator_base_currency',v_old->'creator_base_currency',
   'platform_base_currency',v_old->'platform_base_currency','settlement_currency',v_old->'settlement_currency',
   'payout_currency',v_old->'payout_currency','fx_rate',v_old->'fx_rate','fx_provider',v_old->'fx_provider','fx_timestamp',v_old->'fx_timestamp');
  new:=jsonb_populate_record(new,v_patch);return new;
 end if;
 v_currency:=upper(coalesce(nullif(v_row->>'currency',''),nullif(v_row->>'display_currency','')));
 if v_currency !~ '^[A-Z]{3}$' then v_currency:=null;end if;
 select upper(setting_value #>> '{}') into v_platform_base from public.platform_settings where setting_key='base_currency' limit 1;
 if v_platform_base !~ '^[A-Z]{3}$' then v_platform_base:=null;end if;
 if nullif(v_row->>'content_id','') is not null then
  select upper(nullif(currency,'')) into v_creator_currency from public.content where id=(v_row->>'content_id')::uuid;
 elsif nullif(v_row->>'screening_id','') is not null then
  select upper(nullif(base_currency,'')) into v_creator_currency from public.screenings where id=(v_row->>'screening_id')::uuid;
 elsif nullif(v_row->>'stream_id','') is not null then
  select upper(nullif(currency,'')) into v_creator_currency from public.live_streams where id=(v_row->>'stream_id')::uuid;
 elsif nullif(v_row->>'ticket_id','') is not null then
  select coalesce(upper(nullif(c.currency,'')),upper(nullif(ls.currency,''))) into v_creator_currency from public.tickets t
   left join public.content c on c.id=t.content_id left join public.live_streams ls on ls.id=t.stream_id where t.id=(v_row->>'ticket_id')::uuid;
 elsif nullif(v_row->>'live_ticket_id','') is not null then
  select upper(nullif(s.base_currency,'')) into v_creator_currency from public.screening_tickets st
   join public.screenings s on s.id=st.screening_id where st.id=(v_row->>'live_ticket_id')::uuid;
 elsif nullif(v_row->>'event_contribution_id','') is not null then
  select coalesce(upper(nullif(c.currency,'')),upper(nullif(s.base_currency,'')),upper(nullif(ls.currency,''))) into v_creator_currency
   from public.event_contributions ec left join public.content c on c.id=ec.content_id left join public.screenings s on s.id=ec.screening_id
   left join public.live_streams ls on ls.id=ec.live_stream_id where ec.id=(v_row->>'event_contribution_id')::uuid;
 elsif nullif(v_row->>'contribution_id','') is not null then
  select coalesce(upper(nullif(c.currency,'')),upper(nullif(s.base_currency,'')),upper(nullif(ls.currency,''))) into v_creator_currency
   from public.event_contributions ec left join public.content c on c.id=ec.content_id left join public.screenings s on s.id=ec.screening_id
   left join public.live_streams ls on ls.id=ec.live_stream_id where ec.id=(v_row->>'contribution_id')::uuid;
 end if;
 if v_creator_currency !~ '^[A-Z]{3}$' then v_creator_currency:=null;end if;

 v_provider_key:=coalesce(nullif(v_row->>'provider',''),nullif(v_row->>'provider_key',''));
 if v_provider_key is not null then
  select upper(nullif(settings->>'settlement_currency','')) into v_settlement_currency
   from public.service_provider_bindings where capability='payments' and provider_key=v_provider_key and removed_at is null;
 end if;
 if tg_table_name in ('wallet_ledger','withdrawal_requests') then v_settlement_currency:=v_currency;end if;
 if v_settlement_currency !~ '^[A-Z]{3}$' then v_settlement_currency:=null;end if;

 v_patch:=jsonb_build_object('original_currency',v_currency,'creator_base_currency',v_creator_currency,
  'platform_base_currency',v_platform_base,'settlement_currency',v_settlement_currency,
  'payout_currency',case when tg_table_name='withdrawal_requests' then v_currency else null end,
  'fx_rate',null,'fx_provider',null,'fx_timestamp',null);
 if v_currency is not null and v_platform_base is not null then
  if v_currency=v_platform_base then v_patch:=v_patch||jsonb_build_object('fx_rate',1,'fx_provider','identity','fx_timestamp',v_now);
  else
   select * into v_rate from public.platform_fx_rate_cache where base_currency=v_currency and quote_currency=v_platform_base and expires_at>v_now order by retrieved_at desc limit 1;
   if found then v_patch:=v_patch||jsonb_build_object('fx_rate',v_rate.rate,'fx_provider',v_rate.provider_key,'fx_timestamp',v_rate.retrieved_at);end if;
  end if;
 end if;
 new:=jsonb_populate_record(new,v_patch);return new;
end;
$_$;


ALTER FUNCTION "public"."stamp_financial_currency_snapshot"() OWNER TO "postgres";


COMMENT ON FUNCTION "public"."stamp_financial_currency_snapshot"() IS 'Database-authored immutable currency snapshot. Settlement currency is recorded only when confirmed by the configured payment provider or the authoritative wallet ledger; payout currency is recorded from withdrawal currency. No caller-supplied snapshot or estimated FX is accepted.';



CREATE OR REPLACE FUNCTION "public"."store_creator_vault_material"("p_user_id" "uuid", "p_bank_account_number" "text" DEFAULT NULL::"text", "p_tax_identifier" "text" DEFAULT NULL::"text") RETURNS "jsonb"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'public', 'vault', 'auth', 'pg_temp'
    AS $_$
declare v_bank_ref uuid; v_tax_ref uuid; v_bank_suffix text; v_tax_suffix text;
begin
  if auth.role() is distinct from 'service_role' then
    raise exception 'service_role_required' using errcode='42501';
  end if;
  if p_user_id is null then raise exception 'creator_user_required' using errcode='22023'; end if;
  if nullif(btrim(coalesce(p_bank_account_number,'')),'') is not null then
    if btrim(p_bank_account_number) !~ '^[A-Za-z0-9 -]{4,34}$' then
      raise exception 'invalid_bank_account_number' using errcode='22023';
    end if;
    v_bank_suffix:=right(regexp_replace(btrim(p_bank_account_number),'[^A-Za-z0-9]','','g'),4);
    v_bank_ref:=vault.create_secret(btrim(p_bank_account_number),'creator-payout-'||p_user_id::text||'-'||gen_random_uuid()::text,'Creator payout account',null);
  end if;
  if nullif(btrim(coalesce(p_tax_identifier,'')),'') is not null then
    if length(btrim(p_tax_identifier)) not between 4 and 64 then
      raise exception 'invalid_tax_identifier' using errcode='22023';
    end if;
    v_tax_suffix:=right(regexp_replace(btrim(p_tax_identifier),'[^A-Za-z0-9]','','g'),4);
    v_tax_ref:=vault.create_secret(btrim(p_tax_identifier),'creator-tax-'||p_user_id::text||'-'||gen_random_uuid()::text,'Creator tax identifier',null);
  end if;
  update public.studio_accounts set
    payout_bank_secret_ref=coalesce(v_bank_ref,payout_bank_secret_ref),
    payout_bank_suffix=coalesce(v_bank_suffix,payout_bank_suffix),
    tax_secret_ref=coalesce(v_tax_ref,tax_secret_ref),
    tax_identifier_suffix=coalesce(v_tax_suffix,tax_identifier_suffix),
    updated_at=now()
  where user_id=p_user_id;
  if not found then raise exception 'studio_account_not_found' using errcode='P0002'; end if;
  return jsonb_build_object('bank_masked_suffix',case when v_bank_suffix is null then null else '****'||v_bank_suffix end,
    'tax_masked_suffix',case when v_tax_suffix is null then null else '****'||v_tax_suffix end,
    'bank_stored',v_bank_ref is not null,'tax_stored',v_tax_ref is not null);
end $_$;


ALTER FUNCTION "public"."store_creator_vault_material"("p_user_id" "uuid", "p_bank_account_number" "text", "p_tax_identifier" "text") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."submit_business_verification"("p_legal_business_name" "text", "p_registration_country" "text", "p_registration_number" "text", "p_registration_document_path" "text", "p_business_address" "text", "p_business_city" "text", "p_business_region" "text", "p_business_postal_code" "text", "p_bank_name" "text", "p_bank_account_number" "text", "p_bank_account_name" "text", "p_bank_country" "text", "p_tax_identifier" "text") RETURNS "jsonb"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'public', 'auth', 'storage', 'vault', 'pg_temp'
    AS $_$
declare v_user uuid:=auth.uid(); v_identity uuid; v_legal_name text; v_mode text:='manual'; v_secret uuid; v_tax uuid; v_id uuid;
begin
 if v_user is null then raise exception 'authentication_required' using errcode='28000'; end if;
 if length(trim(p_legal_business_name)) not between 2 and 180 or p_registration_country !~ '^[A-Z]{2}$'
 or length(trim(p_registration_number)) not between 3 and 80 or length(trim(p_business_address)) not between 5 and 240
 or length(trim(p_business_city)) not between 2 and 120 or length(trim(p_bank_name)) not between 2 and 100
 or length(trim(p_bank_account_name)) not between 2 and 150 or p_bank_country !~ '^[A-Z]{2}$'
 or p_bank_account_number !~ '^[0-9]{6,34}$' or length(trim(p_tax_identifier)) not between 4 and 40 then
 raise exception 'invalid_business_details' using errcode='22023'; end if;
 select id,legal_name into v_identity,v_legal_name from public.identity_verifications
  where user_id=v_user and status='verified' order by submitted_at desc limit 1;
 if v_legal_name is null then
  select kyc_full_name into v_legal_name from public.profiles where user_id=v_user and kyc_status='verified';
 end if;
 if v_legal_name is null then raise exception 'verified_identity_required' using errcode='42501'; end if;
 if lower(regexp_replace(trim(p_bank_account_name),'\s+',' ','g')) <> lower(regexp_replace(trim(v_legal_name),'\s+',' ','g')) then
  raise exception 'bank_account_name_must_match_verified_identity' using errcode='22023'; end if;
 if p_registration_document_path not like v_user::text||'/%' or position('..' in p_registration_document_path)>0 then raise exception 'invalid_registration_document'; end if;
 if not exists(select 1 from storage.objects where bucket_id='kyb-docs' and name=p_registration_document_path and owner=v_user and archived_at is null and coalesce(is_delete_marker,false)=false) then raise exception 'registration_document_missing'; end if;
 select coalesce(setting_value #>> '{}','manual') into v_mode from public.platform_settings where setting_key='kyb_verification_mode';
 v_mode:=coalesce(v_mode,'manual'); if v_mode not in ('manual','automatic','hybrid') then v_mode:='manual'; end if;
 if exists(select 1 from public.business_verifications where user_id=v_user and status in ('pending','processing','verified')) then raise exception 'business_verification_already_active'; end if;
 v_secret:=vault.create_secret(p_bank_account_number,'degame-business-bank-'||v_user::text,'Business payout account number; owner='||v_user::text);
 v_tax:=vault.create_secret(p_tax_identifier,'degame-business-tax-'||v_user::text,'Business tax identifier; owner='||v_user::text);
 insert into public.business_verifications(user_id,identity_verification_id,legal_business_name,registration_country,registration_number,registration_document_path,business_address,business_city,business_region,business_postal_code,tax_identifier_ref,bank_account_secret_ref,bank_account_name,bank_name,bank_country,status,verification_mode,provider_result)
 values(v_user,v_identity,trim(p_legal_business_name),p_registration_country,trim(p_registration_number),p_registration_document_path,trim(p_business_address),trim(p_business_city),nullif(trim(p_business_region),''),nullif(trim(p_business_postal_code),''),v_tax,v_secret,trim(p_bank_account_name),trim(p_bank_name),p_bank_country,'pending',v_mode,jsonb_build_object('provider_state','not_configured','bank_name_match','unverified','requires_review',true)) returning id into v_id;
 insert into public.audit_logs(user_id,action,entity_type,entity_id,new_data) values(v_user,'business.verification.submitted','business_verification',v_id,jsonb_build_object('country',p_registration_country,'mode',v_mode));
 return jsonb_build_object('success',true,'verification_id',v_id,'status','pending','mode',v_mode);
end $_$;


ALTER FUNCTION "public"."submit_business_verification"("p_legal_business_name" "text", "p_registration_country" "text", "p_registration_number" "text", "p_registration_document_path" "text", "p_business_address" "text", "p_business_city" "text", "p_business_region" "text", "p_business_postal_code" "text", "p_bank_name" "text", "p_bank_account_number" "text", "p_bank_account_name" "text", "p_bank_country" "text", "p_tax_identifier" "text") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."submit_identity_verification"("p_country_code" "text", "p_document_type" "text", "p_full_name" "text", "p_document_path" "text", "p_selfie_video_path" "text", "p_date_of_birth" "date" DEFAULT NULL::"date", "p_address_line" "text" DEFAULT NULL::"text", "p_address_city" "text" DEFAULT NULL::"text", "p_address_region" "text" DEFAULT NULL::"text", "p_address_postal_code" "text" DEFAULT NULL::"text") RETURNS "jsonb"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'public', 'storage', 'pg_temp'
    AS $_$
declare
  v_user uuid := auth.uid();
  v_mode text := 'manual';
  v_doc_mime text;
  v_doc_size bigint;
  v_video_mime text;
  v_video_size bigint;
  v_id uuid;
begin
  if v_user is null then raise exception 'authentication_required' using errcode='28000'; end if;
  if p_country_code !~ '^[A-Z]{2}$' or length(trim(p_full_name)) not between 3 and 120 then
    raise exception 'invalid_identity_details' using errcode='22023';
  end if;
  if p_document_type not in ('national_id','nin','passport','drivers_license','voters_card','residence_permit') then
    raise exception 'unsupported_document_type' using errcode='22023';
  end if;
  if p_document_path not like v_user::text||'/kyc/%'
     or p_selfie_video_path not like v_user::text||'/kyc/%'
     or p_document_path=p_selfie_video_path
     or position('..' in p_document_path)>0 or position('..' in p_selfie_video_path)>0 then
    raise exception 'invalid_evidence_path' using errcode='22023';
  end if;
  select metadata->>'mimetype',
    case when metadata->>'size' ~ '^[0-9]+$' then (metadata->>'size')::bigint else 0 end
    into v_doc_mime,v_doc_size
    from storage.objects where bucket_id='identity-documents' and name=p_document_path
      and owner=v_user and archived_at is null and coalesce(is_delete_marker,false)=false;
  if not found or v_doc_mime not in ('image/jpeg','image/png','image/webp','application/pdf')
     or v_doc_size<1 or v_doc_size>10485760 then raise exception 'invalid_identity_document'; end if;
  select metadata->>'mimetype',
    case when metadata->>'size' ~ '^[0-9]+$' then (metadata->>'size')::bigint else 0 end
    into v_video_mime,v_video_size
    from storage.objects where bucket_id='identity-documents' and name=p_selfie_video_path
      and owner=v_user and archived_at is null and coalesce(is_delete_marker,false)=false;
  if not found or v_video_mime not in ('video/mp4','video/webm','video/quicktime')
     or v_video_size<1 or v_video_size>104857600 then raise exception 'invalid_liveness_video'; end if;

  select coalesce((setting_value #>> '{}'),'manual') into v_mode
    from public.platform_settings where setting_key='kyc_verification_mode';
  v_mode:=coalesce(v_mode,'manual');
  if v_mode not in ('manual','automatic','hybrid') then v_mode:='manual'; end if;

  if exists(select 1 from public.identity_verifications
    where user_id=v_user and status in ('pending','processing','verified')) then
    raise exception 'verification_already_active' using errcode='23505';
  end if;

  insert into public.identity_verifications(
    user_id,country_code,document_type,document_object_path,selfie_video_object_path,
    legal_name,date_of_birth,address_line,address_city,address_region,address_postal_code,
    status,verification_mode,provider_result
  ) values (
    v_user,p_country_code,p_document_type,p_document_path,p_selfie_video_path,
    trim(p_full_name),p_date_of_birth,nullif(trim(p_address_line),''),nullif(trim(p_address_city),''),
    nullif(trim(p_address_region),''),nullif(trim(p_address_postal_code),''),
    'pending',v_mode,jsonb_build_object('provider_state','not_configured','requires_review',true)
  ) returning id into v_id;

  update public.profiles set kyc_full_name=trim(p_full_name),kyc_id_type=p_document_type,
    kyc_id_url=p_document_path,kyc_selfie_url=p_selfie_video_path,
    kyc_status='pending',kyc_submitted_at=now(),updated_at=now()
    where user_id=v_user;

  insert into public.audit_logs(user_id,action,entity_type,entity_id,new_data)
  values(v_user,'identity.verification.submitted','identity_verification',v_id,
    jsonb_build_object('country_code',p_country_code,'document_type',p_document_type,'mode',v_mode));
  return jsonb_build_object('success',true,'verification_id',v_id,'status','pending','mode',v_mode);
end $_$;


ALTER FUNCTION "public"."submit_identity_verification"("p_country_code" "text", "p_document_type" "text", "p_full_name" "text", "p_document_path" "text", "p_selfie_video_path" "text", "p_date_of_birth" "date", "p_address_line" "text", "p_address_city" "text", "p_address_region" "text", "p_address_postal_code" "text") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."submit_kyc_application"("p_full_name" "text", "p_id_type" "text", "p_id_path" "text", "p_selfie_path" "text") RETURNS "jsonb"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'public', 'storage', 'pg_temp'
    AS $_$
DECLARE
  v_user_id uuid := auth.uid();
  v_profile_id uuid;
  v_status text;
  v_id_mime text;
  v_selfie_mime text;
  v_id_size bigint;
  v_selfie_size bigint;
BEGIN
  IF v_user_id IS NULL THEN RAISE EXCEPTION 'unauthorized'; END IF;
  IF p_full_name IS NULL OR length(btrim(p_full_name)) < 3 OR length(btrim(p_full_name)) > 120
     OR p_id_type IS NULL OR p_id_type NOT IN ('nin', 'passport', 'drivers_license', 'voters_card') THEN
    RAISE EXCEPTION 'invalid_application';
  END IF;
  IF p_id_path IS NULL OR p_selfie_path IS NULL
     OR length(p_id_path) > 512 OR length(p_selfie_path) > 512
     OR p_id_path = p_selfie_path
     OR p_id_path NOT LIKE v_user_id::text || '/kyc/%'
     OR p_selfie_path NOT LIKE v_user_id::text || '/kyc/%'
     OR position('..' in p_id_path) > 0 OR position('..' in p_selfie_path) > 0
     OR position(chr(92) in p_id_path) > 0 OR position(chr(92) in p_selfie_path) > 0 THEN
    RAISE EXCEPTION 'invalid_evidence_path';
  END IF;

  SELECT metadata->>'mimetype',
         CASE WHEN metadata->>'size' ~ '^[0-9]+$' THEN (metadata->>'size')::bigint ELSE 0 END
    INTO v_id_mime, v_id_size
    FROM storage.objects
   WHERE bucket_id = 'identity-documents' AND name = p_id_path AND owner = v_user_id
     AND archived_at IS NULL AND coalesce(is_delete_marker, false) = false;
  IF NOT FOUND OR v_id_mime IS NULL OR v_id_mime NOT IN ('image/jpeg', 'image/png', 'image/webp', 'application/pdf')
     OR v_id_size <= 0 OR v_id_size > 10485760 THEN RAISE EXCEPTION 'invalid_identity_document'; END IF;

  SELECT metadata->>'mimetype',
         CASE WHEN metadata->>'size' ~ '^[0-9]+$' THEN (metadata->>'size')::bigint ELSE 0 END
    INTO v_selfie_mime, v_selfie_size
    FROM storage.objects
   WHERE bucket_id = 'identity-documents' AND name = p_selfie_path AND owner = v_user_id
     AND archived_at IS NULL AND coalesce(is_delete_marker, false) = false;
  IF NOT FOUND OR v_selfie_mime IS NULL OR v_selfie_mime NOT IN ('image/jpeg', 'image/png', 'image/webp')
     OR v_selfie_size <= 0 OR v_selfie_size > 10485760 THEN RAISE EXCEPTION 'invalid_selfie'; END IF;

  SELECT id, kyc_status INTO v_profile_id, v_status
    FROM public.profiles WHERE user_id = v_user_id FOR UPDATE;
  IF v_profile_id IS NULL THEN RAISE EXCEPTION 'profile_not_found'; END IF;
  IF v_status = 'verified' THEN RAISE EXCEPTION 'already_verified'; END IF;
  IF v_status = 'pending' THEN RAISE EXCEPTION 'already_pending'; END IF;

  UPDATE public.profiles SET kyc_full_name = btrim(p_full_name), kyc_id_type = p_id_type,
    kyc_id_url = p_id_path, kyc_selfie_url = p_selfie_path, kyc_status = 'pending',
    kyc_submitted_at = now(), updated_at = now() WHERE id = v_profile_id;
  INSERT INTO public.audit_logs(user_id, action, entity_type, entity_id, new_data)
  VALUES (v_user_id, 'kyc_submitted', 'profile', v_profile_id,
          jsonb_build_object('status', 'pending', 'id_type', p_id_type));
  RETURN jsonb_build_object('success', true, 'status', 'pending');
END;
$_$;


ALTER FUNCTION "public"."submit_kyc_application"("p_full_name" "text", "p_id_type" "text", "p_id_path" "text", "p_selfie_path" "text") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."submit_my_studio_account"("p_tier" "text") RETURNS TABLE("tier" "text", "status" "text")
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'public', 'pg_temp'
    AS $$
declare
  v_user uuid := auth.uid();
  v_current_status text;
begin
  if v_user is null then
    raise exception 'authentication_required' using errcode = '28000';
  end if;
  if p_tier not in ('creator', 'business') then
    raise exception 'invalid_studio_tier' using errcode = '22023';
  end if;
  select sa.status into v_current_status from public.studio_accounts sa where sa.user_id = v_user for update;
  if v_current_status = 'approved' then
    raise exception 'studio_account_already_approved' using errcode = '42501';
  end if;
  if p_tier = 'business' and not exists (
    select 1 from public.business_verifications bv
    where bv.user_id = v_user and bv.status in ('pending', 'processing', 'verified')
  ) then
    raise exception 'business_verification_required' using errcode = '42501';
  end if;
  insert into public.studio_accounts(user_id, tier, status, updated_at)
  values (v_user, p_tier, 'pending', now())
  on conflict (user_id) do update
    set tier = excluded.tier, status = 'pending', updated_at = now()
    where public.studio_accounts.user_id = v_user
      and public.studio_accounts.status <> 'approved';
  return query select sa.tier, sa.status from public.studio_accounts sa where sa.user_id = v_user;
end;
$$;


ALTER FUNCTION "public"."submit_my_studio_account"("p_tier" "text") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."support_add_business_minutes"("p_start" timestamp with time zone, "p_minutes" integer) RETURNS timestamp with time zone
    LANGUAGE "plpgsql" STABLE
    SET "search_path" TO 'public', 'pg_temp'
    AS $$
declare
  v_cursor timestamptz := p_start;
  v_remaining integer := p_minutes;
  v_hours public.support_operating_hours%rowtype;
  v_local timestamp;
  v_day integer;
  v_slot jsonb;
  v_open time;
  v_close time;
begin
  if p_start is null or p_minutes < 0 or p_minutes > 43200 then
    raise exception 'invalid_business_minutes';
  end if;
  select * into v_hours from public.support_operating_hours where id = 1;
  if not found then
    return p_start + make_interval(mins => p_minutes);
  end if;
  perform 1 from pg_timezone_names where name = v_hours.timezone;
  if not found then raise exception 'invalid_support_timezone'; end if;
  while v_remaining > 0 loop
    v_local := v_cursor at time zone v_hours.timezone;
    v_day := extract(dow from v_local)::integer;
    v_slot := v_hours.weekly_schedule -> v_day::text;
    if v_slot is null or v_slot = 'null'::jsonb
       or (v_local::date = any(v_hours.holidays)) then
      v_cursor := (date_trunc('day', v_local) + interval '1 day') at time zone v_hours.timezone;
    else
      v_open := (v_slot->>'open')::time;
      v_close := (v_slot->>'close')::time;
      if v_close <= v_open then raise exception 'invalid_support_operating_hours'; end if;
      if v_local::time < v_open then
        v_cursor := (v_local::date + v_open) at time zone v_hours.timezone;
      elsif v_local::time >= v_close then
        v_cursor := (v_local::date + interval '1 day') at time zone v_hours.timezone;
      else
        v_cursor := v_cursor + interval '1 minute';
        v_remaining := v_remaining - 1;
      end if;
    end if;
  end loop;
  return v_cursor;
end;
$$;


ALTER FUNCTION "public"."support_add_business_minutes"("p_start" timestamp with time zone, "p_minutes" integer) OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."support_touch_ticket_from_message"() RETURNS "trigger"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'public', 'auth', 'pg_temp'
    AS $$
declare v_is_agent boolean;
begin
 select exists(select 1 from public.support_agents a where a.user_id=new.sender_id and a.is_active) into v_is_agent;
 update public.support_tickets
 set last_message_at=now(),updated_at=now(),
     first_responded_at=case when v_is_agent and first_responded_at is null and not new.is_internal then now() else first_responded_at end,
     status=case when new.is_internal then status when v_is_agent and status<>'closed' then 'awaiting_user' when not v_is_agent and status<>'closed' then 'awaiting_support' else status end
 where id=new.ticket_id;
 return new;
end;$$;


ALTER FUNCTION "public"."support_touch_ticket_from_message"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."sync_business_verification_from_studio_review"() RETURNS "trigger"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'public', 'pg_temp'
    AS $$
begin
 if new.status is distinct from old.status and new.status in ('approved','rejected') then
   update public.business_verifications
      set status=case when new.status='approved' then 'verified' else 'rejected' end,
          rejection_reason=case when new.status='rejected' then coalesce(nullif(trim(new.review_notes),''),'Rejected during Studio review') else null end,
          reviewed_by=new.reviewed_by,reviewed_at=coalesce(new.reviewed_at,now()),updated_at=now()
    where user_id=new.user_id and status in ('pending','processing')
      and id=(select id from public.business_verifications where user_id=new.user_id and status in ('pending','processing') order by submitted_at desc limit 1);
 end if;
 return new;
end $$;


ALTER FUNCTION "public"."sync_business_verification_from_studio_review"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."sync_content_preset_contract"() RETURNS "trigger"
    LANGUAGE "plpgsql"
    SET "search_path" TO 'public', 'pg_temp'
    AS $$
DECLARE v_preset text;
BEGIN
  NEW.dynamic_metadata := CASE
    WHEN jsonb_typeof(NEW.metadata->'dynamic_metadata')='object' THEN NEW.metadata->'dynamic_metadata'
    WHEN jsonb_typeof(NEW.dynamic_metadata)='object' THEN NEW.dynamic_metadata
    ELSE '{}'::jsonb END;
  v_preset := coalesce(nullif(NEW.dynamic_metadata->>'contentType',''), '');
  IF v_preset = '' THEN
    v_preset := CASE NEW.type::text
      WHEN 'movie' THEN 'FILM' WHEN 'film' THEN 'FILM'
      WHEN 'series' THEN 'SERIES' WHEN 'episode' THEN 'EPISODE'
      WHEN 'short' THEN 'SHORT' WHEN 'trailer' THEN 'TRAILER'
      WHEN 'live' THEN 'RECORDED_EVENT' ELSE 'FILM' END;
  END IF;
  IF v_preset IN ('FILM','SERIES','EPISODE','SHORT','TRAILER','MUSIC_VIDEO','PODCAST',
      'DOCUMENTARY','EDUCATIONAL','GAMING','SPORTS','RECORDED_EVENT') THEN
    NEW.preset_type := v_preset::public.content_preset_type;
  ELSE
    RAISE EXCEPTION 'unsupported_content_preset';
  END IF;
  RETURN NEW;
END $$;


ALTER FUNCTION "public"."sync_content_preset_contract"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."sync_event_early_bird_reservation_payment"() RETURNS "trigger"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'public', 'pg_temp'
    AS $$
begin
  if new.status = 'paid' and old.status is distinct from new.status then
    update public.event_early_bird_reservations
       set reservation_status='paid', paid_at=coalesce(new.paid_at,now())
     where provider_reference=new.provider_reference
       and reservation_status='reserved';
  elsif new.status in ('failed','cancelled','expired','refunded')
        and old.status is distinct from new.status then
    update public.event_early_bird_reservations
       set reservation_status='released', released_at=now()
     where provider_reference=new.provider_reference
       and reservation_status='reserved';
  end if;
  return new;
end;
$$;


ALTER FUNCTION "public"."sync_event_early_bird_reservation_payment"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."sync_platform_branding_registry"() RETURNS "trigger"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'public', 'pg_temp'
    AS $$
begin
  if new.setting_key = 'branding' and jsonb_typeof(new.setting_value) = 'object' then
    insert into public.platform_branding_registry(brand_key,brand_config,is_public,version,updated_at)
    values ('platform.default',new.setting_value,coalesce(new.is_public,false),1,now())
    on conflict(brand_key) do update set
      brand_config=excluded.brand_config,
      is_public=excluded.is_public,
      version=public.platform_branding_registry.version+1,
      updated_at=now();
  end if;
  return new;
end;
$$;


ALTER FUNCTION "public"."sync_platform_branding_registry"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."sync_release_domain_root"() RETURNS "trigger"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'public', 'pg_temp'
    AS $_$
declare v_root text;
begin
 if new.setting_key='domain_settings' and (tg_op='INSERT' or old.setting_value is distinct from new.setting_value) then
  v_root:=lower(nullif(btrim(new.setting_value->>'releaseDomain'),''));
  if v_root is not null and v_root ~ '^[a-z0-9.-]+$' and position('..' in v_root)=0 then
   update public.release_domains set hostname=subdomain||'.'||v_root,status='active',updated_at=now()
   where domain_kind='platform_subdomain' and hostname is distinct from subdomain||'.'||v_root;
  end if;
 end if;
 return new;
end $_$;


ALTER FUNCTION "public"."sync_release_domain_root"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."touch_support_ticket_on_message"() RETURNS "trigger"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'public', 'pg_temp'
    AS $$
declare v_agent boolean;
begin
 select exists(select 1 from public.support_agents a where a.user_id=new.sender_id and a.is_active) into v_agent;
 update public.support_tickets
 set last_message_at=now(),updated_at=now(),
     first_responded_at=case when v_agent and first_responded_at is null and not new.is_internal then now() else first_responded_at end,
     status=case when new.is_internal then status when v_agent then 'awaiting_user' else 'awaiting_support' end
 where id=new.ticket_id;
 return new;
end;
$$;


ALTER FUNCTION "public"."touch_support_ticket_on_message"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."transition_platform_release"("p_release_key" "text", "p_expected_state" "text", "p_transition" "text", "p_actor_id" "uuid", "p_reason" "text", "p_traffic_percentage" integer DEFAULT NULL::integer) RETURNS "jsonb"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'public', 'pg_temp'
    AS $_$
declare
  v_rollout public.platform_release_rollouts%rowtype;
  v_samples integer;
  v_latency_samples integer;
  v_error_rate numeric;
  v_p95 numeric;
  v_action text;
begin
  if p_actor_id is null or not exists(
    select 1 from public.user_roles where user_id=p_actor_id and role='super_admin'
  ) then raise exception 'super_admin_required' using errcode='42501'; end if;
  if p_release_key is null or p_release_key !~ '^[a-z][a-z0-9_.-]{1,100}$'
     or p_reason is null or length(btrim(p_reason))<3 then
    raise exception 'invalid_release_transition_request' using errcode='22023';
  end if;
  select * into v_rollout from public.platform_release_rollouts where release_key=p_release_key for update;
  if not found then raise exception 'release_not_found' using errcode='P0002'; end if;
  if v_rollout.state is distinct from p_expected_state then raise exception 'release_state_conflict' using errcode='40001'; end if;
  if p_transition='validate' then
    if v_rollout.state<>'draft'
       or coalesce(v_rollout.config->>'artifact_digest','') !~ '^sha256:[a-f0-9]{64}$'
       or coalesce(v_rollout.config->>'health_check_url','') !~ '^https://[^/@[:space:]]+([/:?#]|$)' then
      raise exception 'release_artifact_or_health_endpoint_invalid' using errcode='22023';
    end if;
    update public.platform_release_rollouts set state='validated',traffic_percentage=0,updated_at=now() where id=v_rollout.id returning * into v_rollout;
    v_action:='validated';
  elsif p_transition='start_canary' then
    if v_rollout.state<>'validated' or p_traffic_percentage is null or p_traffic_percentage not between 1 and 99 then raise exception 'invalid_canary_start' using errcode='22023'; end if;
    update public.platform_release_rollouts set state='canary',traffic_percentage=p_traffic_percentage,updated_at=now() where id=v_rollout.id returning * into v_rollout;
    v_action:='canary_started';
  elsif p_transition='set_traffic' then
    if v_rollout.state<>'canary' or p_traffic_percentage is null or p_traffic_percentage not between 1 and 99 then raise exception 'invalid_canary_traffic' using errcode='22023'; end if;
    update public.platform_release_rollouts set traffic_percentage=p_traffic_percentage,updated_at=now() where id=v_rollout.id returning * into v_rollout;
    v_action:='traffic_changed';
  elsif p_transition='approve' then
    if v_rollout.state<>'canary' then raise exception 'release_not_in_canary' using errcode='55000'; end if;
    select count(*),count(latency_ms),
      coalesce(count(*) filter(where not success)::numeric/nullif(count(*),0),1),
      percentile_cont(0.95) within group(order by latency_ms)
    into v_samples,v_latency_samples,v_error_rate,v_p95
    from public.platform_release_observations
    where release_key=p_release_key and observed_at>=now()-make_interval(secs=>v_rollout.health_window_seconds);
    if v_samples<v_rollout.minimum_samples or v_latency_samples<v_rollout.minimum_samples then
      raise exception 'canary_insufficient_verified_samples' using errcode='55000',
        detail=format('required=%s observed=%s latency_samples=%s',v_rollout.minimum_samples,v_samples,v_latency_samples);
    end if;
    if v_error_rate>v_rollout.error_rate_threshold or v_p95>v_rollout.latency_p95_threshold_ms then
      raise exception 'canary_health_thresholds_failed' using errcode='55000',
        detail=format('samples=%s error_rate=%s p95_ms=%s',v_samples,v_error_rate,v_p95);
    end if;
    update public.platform_release_rollouts set state='approved',traffic_percentage=100,approved_by=p_actor_id,approved_at=now(),updated_at=now()
      where id=v_rollout.id returning * into v_rollout;
    v_action:='approved';
  elsif p_transition='pause' then
    if v_rollout.state not in ('validated','canary') then raise exception 'release_cannot_be_paused' using errcode='55000'; end if;
    update public.platform_release_rollouts set state='paused',traffic_percentage=0,updated_at=now() where id=v_rollout.id returning * into v_rollout;
    v_action:='paused';
  elsif p_transition='rollback' then
    if v_rollout.state not in ('validated','canary','paused') then raise exception 'release_cannot_be_rolled_back' using errcode='55000'; end if;
    update public.platform_release_rollouts set state='rolled_back',traffic_percentage=0,rolled_back_by=p_actor_id,rolled_back_at=now(),updated_at=now()
      where id=v_rollout.id returning * into v_rollout;
    v_action:='rolled_back';
  else
    raise exception 'unsupported_release_transition' using errcode='22023';
  end if;
  insert into public.platform_release_audit(rollout_id,actor_id,action,details)
  values(v_rollout.id,p_actor_id,v_action,jsonb_build_object('reason',btrim(p_reason),'previous_state',p_expected_state,
    'new_state',v_rollout.state,'traffic_percentage',v_rollout.traffic_percentage,'health_samples',case when p_transition='approve' then v_samples else null end,
    'error_rate',case when p_transition='approve' then v_error_rate else null end,'p95_latency_ms',case when p_transition='approve' then v_p95 else null end));
  insert into public.audit_logs(user_id,action,entity_type,entity_id,old_data,new_data)
  values(p_actor_id,'release.'||v_action,'platform_release',v_rollout.id,jsonb_build_object('state',p_expected_state),
    jsonb_build_object('state',v_rollout.state,'traffic_percentage',v_rollout.traffic_percentage,'reason',btrim(p_reason)));
  return to_jsonb(v_rollout);
end;
$_$;


ALTER FUNCTION "public"."transition_platform_release"("p_release_key" "text", "p_expected_state" "text", "p_transition" "text", "p_actor_id" "uuid", "p_reason" "text", "p_traffic_percentage" integer) OWNER TO "postgres";


COMMENT ON FUNCTION "public"."transition_platform_release"("p_release_key" "text", "p_expected_state" "text", "p_transition" "text", "p_actor_id" "uuid", "p_reason" "text", "p_traffic_percentage" integer) IS 'Atomic God Mode release lifecycle transition. Locks the rollout row, verifies super-admin actor and expected state, and enforces server-measured canary sample/error/p95 thresholds before approval.';



CREATE OR REPLACE FUNCTION "public"."transition_withdrawal_request"("p_request_id" "uuid", "p_transition" "text", "p_actor_id" "uuid", "p_admin_note" "text" DEFAULT NULL::"text") RETURNS "jsonb"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'public', 'pg_temp'
    AS $$
declare v_row public.withdrawal_requests%rowtype;v_status text;
begin
 if p_actor_id is null or not exists(select 1 from public.user_roles where user_id=p_actor_id and role='super_admin') then raise exception 'super_admin_required' using errcode='42501';end if;
 if p_transition not in ('approve','reject') then raise exception 'unsupported_withdrawal_transition' using errcode='22023';end if;
 if p_transition='reject' and (p_admin_note is null or length(btrim(p_admin_note))<5) then raise exception 'withdrawal_rejection_reason_required' using errcode='22023';end if;
 select * into v_row from public.withdrawal_requests where id=p_request_id for update;
 if not found then raise exception 'withdrawal_request_not_found' using errcode='P0002';end if;
 if v_row.status<>'pending' then raise exception 'withdrawal_request_state_conflict' using errcode='40001';end if;
 if p_transition='approve' then
  update public.withdrawal_requests set status='approved',approved_by=p_actor_id,approved_at=now(),admin_note=nullif(btrim(coalesce(p_admin_note,'')),''),updated_at=now()
   where id=p_request_id returning * into v_row;
  v_status:='approved';
 else
  update public.withdrawal_requests set status='rejected',rejected_by=p_actor_id,rejected_at=now(),admin_note=btrim(p_admin_note),updated_at=now()
   where id=p_request_id returning * into v_row;
  v_status:='rejected';
 end if;
 insert into public.audit_logs(user_id,action,entity_type,entity_id,old_data,new_data)
 values(p_actor_id,'withdrawal.'||v_status,'withdrawal_request',v_row.id,jsonb_build_object('status','pending'),
  jsonb_build_object('status',v_status,'admin_note',v_row.admin_note,'amount',v_row.amount,'currency',v_row.currency));
 return to_jsonb(v_row)-'account_number'-'account_secret_ref';
end;
$$;


ALTER FUNCTION "public"."transition_withdrawal_request"("p_request_id" "uuid", "p_transition" "text", "p_actor_id" "uuid", "p_admin_note" "text") OWNER TO "postgres";


COMMENT ON FUNCTION "public"."transition_withdrawal_request"("p_request_id" "uuid", "p_transition" "text", "p_actor_id" "uuid", "p_admin_note" "text") IS 'Atomic audited super-admin withdrawal approval/rejection. Locks the request, rejects stale transitions, and never returns bank account data.';



CREATE OR REPLACE FUNCTION "public"."update_platform_branding"("p_brand_key" "text", "p_brand_config" "jsonb", "p_is_public" boolean, "p_expected_version" integer, "p_actor_id" "uuid", "p_reason" "text") RETURNS "jsonb"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'public', 'pg_temp'
    AS $$
declare v_row public.platform_branding_registry%rowtype;v_previous jsonb;
begin
 if p_actor_id is null or not exists(select 1 from public.user_roles where user_id=p_actor_id and role='super_admin') then raise exception 'super_admin_required' using errcode='42501';end if;
 if p_reason is null or length(btrim(p_reason))<3 then raise exception 'branding_change_reason_required' using errcode='22023';end if;
 if p_brand_key<>'platform.default' or p_brand_config is null or jsonb_typeof(p_brand_config)<>'object' then raise exception 'invalid_branding_payload' using errcode='22023';end if;
 select * into v_row from public.platform_branding_registry where brand_key=p_brand_key for update;
 if not found then raise exception 'branding_record_not_found' using errcode='P0002';end if;
 if v_row.version<>p_expected_version then raise exception 'branding_version_conflict' using errcode='40001';end if;
 v_previous:=jsonb_build_object('brand_config',v_row.brand_config,'is_public',v_row.is_public,'version',v_row.version);
 update public.platform_branding_registry set brand_config=p_brand_config,is_public=p_is_public,version=v_row.version+1,
  updated_by=p_actor_id,updated_at=now() where brand_key=p_brand_key returning * into v_row;
 insert into public.audit_logs(user_id,action,entity_type,entity_id,old_data,new_data)
 values(p_actor_id,'platform_branding.updated','platform_branding',null,v_previous,
  jsonb_build_object('brand_key',p_brand_key,'brand_config',p_brand_config,'is_public',p_is_public,'version',v_row.version,'reason',p_reason));
 return to_jsonb(v_row);
end;
$$;


ALTER FUNCTION "public"."update_platform_branding"("p_brand_key" "text", "p_brand_config" "jsonb", "p_is_public" boolean, "p_expected_version" integer, "p_actor_id" "uuid", "p_reason" "text") OWNER TO "postgres";


COMMENT ON FUNCTION "public"."update_platform_branding"("p_brand_key" "text", "p_brand_config" "jsonb", "p_is_public" boolean, "p_expected_version" integer, "p_actor_id" "uuid", "p_reason" "text") IS 'Atomic optimistic-concurrency update of the canonical branding registry with immutable audit trail; service-role only.';



CREATE OR REPLACE FUNCTION "public"."update_updated_at_column"() RETURNS "trigger"
    LANGUAGE "plpgsql"
    SET "search_path" TO 'public'
    AS $$
BEGIN
    NEW.updated_at = now();
    RETURN NEW;
END;
$$;


ALTER FUNCTION "public"."update_updated_at_column"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."validate_studio_member"() RETURNS "trigger"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'public', 'pg_temp'
    AS $$
DECLARE
  tier_name text;
  tier_status text;
  seat_limit integer;
  seats_used integer;
BEGIN
  IF NEW.member_email IS NULL OR length(trim(NEW.member_email)) = 0 THEN
    RAISE EXCEPTION 'A team member email is required';
  END IF;
  NEW.member_email := lower(trim(NEW.member_email));
  IF NEW.role NOT IN ('producer', 'live_operator', 'accountant', 'viewer') THEN
    RAISE EXCEPTION 'Unsupported Studio team role';
  END IF;
  IF NEW.status NOT IN ('invited', 'active', 'removed') THEN
    RAISE EXCEPTION 'Unsupported Studio team status';
  END IF;
  IF auth.uid() IS NOT NULL AND NOT public.is_super_admin(auth.uid()) AND NEW.owner_id <> auth.uid() THEN
    RAISE EXCEPTION 'You can only manage your own Studio team';
  END IF;
  SELECT tier, status, seats INTO tier_name, tier_status, seat_limit
  FROM public.studio_accounts WHERE user_id = NEW.owner_id;
  IF NOT public.is_super_admin(auth.uid()) AND (tier_name IS DISTINCT FROM 'business' OR tier_status IS DISTINCT FROM 'approved') THEN
    RAISE EXCEPTION 'An approved Business tier is required to manage team seats';
  END IF;
  IF NEW.status <> 'removed' THEN
    SELECT count(*) INTO seats_used FROM public.studio_members m
    WHERE m.owner_id = NEW.owner_id AND m.status <> 'removed'
      AND (TG_OP = 'INSERT' OR m.id <> NEW.id);
    IF seats_used >= coalesce(seat_limit, 0) THEN
      RAISE EXCEPTION 'Business team seat limit reached';
    END IF;
  END IF;
  RETURN NEW;
END
$$;


ALTER FUNCTION "public"."validate_studio_member"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."wallet_balance"("_user_id" "uuid") RETURNS TABLE("gross" numeric, "fees" numeric, "escrow" numeric, "withdrawable" numeric)
    LANGUAGE "sql" STABLE
    SET "search_path" TO 'public'
    AS $$
  SELECT
    coalesce(sum(l.gross), 0),
    coalesce(sum(l.fee), 0),
    coalesce(sum(l.net) FILTER (WHERE l.settles_at > now()), 0),
    coalesce(sum(l.net) FILTER (WHERE l.settles_at <= now()), 0)
      - coalesce((
        SELECT sum(w.amount)
        FROM public.withdrawal_requests w
        WHERE w.user_id = _user_id
          AND w.status NOT IN ('rejected', 'failed')
      ), 0)
  FROM public.wallet_ledger l
  WHERE l.user_id = _user_id
    AND (_user_id = (select auth.uid()) OR public.is_super_admin((select auth.uid())));
$$;


ALTER FUNCTION "public"."wallet_balance"("_user_id" "uuid") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."wallet_balance_by_currency"("_user_id" "uuid") RETURNS TABLE("currency" "text", "gross" numeric, "fees" numeric, "escrow" numeric, "withdrawable" numeric)
    LANGUAGE "sql" STABLE
    SET "search_path" TO 'public'
    AS $$
  SELECT
    l.currency,
    coalesce(sum(l.gross), 0) AS gross,
    coalesce(sum(l.fee), 0) AS fees,
    coalesce(sum(l.net) FILTER (WHERE l.settles_at > now()), 0) AS escrow,
    coalesce(sum(l.net) FILTER (WHERE l.settles_at <= now()), 0)
      - coalesce((
        SELECT sum(w.amount)
        FROM public.withdrawal_requests w
        WHERE w.user_id = _user_id
          AND w.currency = l.currency
          AND w.status NOT IN ('rejected', 'failed')
      ), 0) AS withdrawable
  FROM public.wallet_ledger l
  WHERE l.user_id = _user_id
    AND (_user_id = (select auth.uid()) OR public.is_super_admin((select auth.uid())))
  GROUP BY l.currency
  ORDER BY l.currency;
$$;


ALTER FUNCTION "public"."wallet_balance_by_currency"("_user_id" "uuid") OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."analytics_events" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "tenant_id" "uuid",
    "user_id" "uuid",
    "event_type" "text" NOT NULL,
    "event_data" "jsonb" DEFAULT '{}'::"jsonb" NOT NULL,
    "content_id" "uuid",
    "stream_id" "uuid",
    "device_type" "text",
    "country" "text",
    "ip_address" "text",
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL
);


ALTER TABLE "public"."analytics_events" OWNER TO "postgres";


COMMENT ON TABLE "public"."analytics_events" IS 'pg_graphql classification: AUTHENTICATED_OWNER_OR_ADMIN_RLS_ONLY. Preserve row-level and column-level policies; do not grant broader access. ';



CREATE TABLE IF NOT EXISTS "public"."audit_logs" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "tenant_id" "uuid",
    "user_id" "uuid",
    "action" "text" NOT NULL,
    "entity_type" "text" NOT NULL,
    "entity_id" "uuid",
    "old_data" "jsonb",
    "new_data" "jsonb",
    "ip_address" "text",
    "user_agent" "text",
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL
);


ALTER TABLE "public"."audit_logs" OWNER TO "postgres";


COMMENT ON TABLE "public"."audit_logs" IS 'pg_graphql classification: AUTHENTICATED_OWNER_OR_ADMIN_RLS_ONLY. Preserve row-level and column-level policies; do not grant broader access. ';



CREATE TABLE IF NOT EXISTS "public"."business_verifications" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "user_id" "uuid" NOT NULL,
    "identity_verification_id" "uuid",
    "legal_business_name" "text" NOT NULL,
    "registration_country" character(2) NOT NULL,
    "registration_number" "text" NOT NULL,
    "registration_document_path" "text" NOT NULL,
    "business_address" "text" NOT NULL,
    "business_city" "text" NOT NULL,
    "business_region" "text",
    "business_postal_code" "text",
    "tax_identifier_ref" "uuid",
    "bank_account_secret_ref" "uuid",
    "bank_account_name" "text",
    "bank_name" "text",
    "bank_country" character(2),
    "verification_provider" "text",
    "verification_reference" "text",
    "status" "text" DEFAULT 'pending'::"text" NOT NULL,
    "verification_mode" "text" DEFAULT 'manual'::"text" NOT NULL,
    "provider_result" "jsonb" DEFAULT '{}'::"jsonb" NOT NULL,
    "rejection_reason" "text",
    "reviewed_by" "uuid",
    "reviewed_at" timestamp with time zone,
    "submitted_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "updated_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    CONSTRAINT "business_document_path_owner" CHECK (("registration_document_path" ~~ (("user_id")::"text" || '/%'::"text"))),
    CONSTRAINT "business_verifications_status_check" CHECK (("status" = ANY (ARRAY['pending'::"text", 'processing'::"text", 'verified'::"text", 'rejected'::"text", 'needs_review'::"text"]))),
    CONSTRAINT "business_verifications_verification_mode_check" CHECK (("verification_mode" = ANY (ARRAY['manual'::"text", 'automatic'::"text", 'hybrid'::"text"])))
);


ALTER TABLE "public"."business_verifications" OWNER TO "postgres";


COMMENT ON TABLE "public"."business_verifications" IS 'pg_graphql classification: AUTHENTICATED_OWNER_OR_ADMIN_RLS_ONLY. Preserve row-level and column-level policies; do not grant broader access. ';



CREATE TABLE IF NOT EXISTS "public"."channels" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "tenant_id" "uuid" NOT NULL,
    "name" "text" NOT NULL,
    "slug" "text" NOT NULL,
    "description" "text",
    "logo_url" "text",
    "banner_url" "text",
    "stream_url" "text",
    "epg_url" "text",
    "is_live" boolean DEFAULT false,
    "category" "text",
    "monetization" "public"."monetization_type" DEFAULT 'avod'::"public"."monetization_type" NOT NULL,
    "is_active" boolean DEFAULT true,
    "sort_order" integer DEFAULT 0,
    "metadata" "jsonb" DEFAULT '{}'::"jsonb",
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "updated_at" timestamp with time zone DEFAULT "now"() NOT NULL
);


ALTER TABLE "public"."channels" OWNER TO "postgres";


COMMENT ON TABLE "public"."channels" IS '@graphql({"description":"Public catalogue of active free channels. Public channel stream endpoints are intentionally readable; paid and private media delivery is handled by signed playback sessions.","max_rows":100})';



CREATE TABLE IF NOT EXISTS "public"."content" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "tenant_id" "uuid" NOT NULL,
    "creator_id" "uuid",
    "title" "text" NOT NULL,
    "slug" "text" NOT NULL,
    "description" "text",
    "type" "public"."content_type" DEFAULT 'movie'::"public"."content_type" NOT NULL,
    "status" "public"."content_status" DEFAULT 'draft'::"public"."content_status" NOT NULL,
    "thumbnail_url" "text",
    "poster_url" "text",
    "banner_url" "text",
    "video_url" "text",
    "trailer_url" "text",
    "duration" integer,
    "release_date" "date",
    "genres" "text"[],
    "tags" "text"[],
    "cast_crew" "jsonb" DEFAULT '[]'::"jsonb",
    "metadata" "jsonb" DEFAULT '{}'::"jsonb",
    "monetization" "public"."monetization_type" DEFAULT 'free'::"public"."monetization_type" NOT NULL,
    "price" numeric(10,2) DEFAULT 0,
    "currency" "text" DEFAULT 'USD'::"text",
    "availability_start" timestamp with time zone,
    "availability_end" timestamp with time zone,
    "view_count" integer DEFAULT 0,
    "like_count" integer DEFAULT 0,
    "rating" numeric(3,2) DEFAULT 0,
    "is_featured" boolean DEFAULT false,
    "is_drm_protected" boolean DEFAULT false,
    "parent_id" "uuid",
    "season_number" integer,
    "episode_number" integer,
    "sort_order" integer DEFAULT 0,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "updated_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "preset_type" "public"."content_preset_type",
    "dynamic_metadata" "jsonb" DEFAULT '{}'::"jsonb" NOT NULL,
    "lifecycle_state" "public"."creator_content_lifecycle" DEFAULT 'DRAFT'::"public"."creator_content_lifecycle" NOT NULL,
    "creator_base_currency" "text",
    "territory_rights" "jsonb" DEFAULT '{}'::"jsonb" NOT NULL,
    "rights_status" "text" DEFAULT 'DECLARED'::"text" NOT NULL,
    "rights_reviewed_at" timestamp with time zone,
    "lifecycle_updated_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "hls_manifest_url" "text",
    "dash_manifest_url" "text",
    "preview_url" "text",
    "captions" "jsonb" DEFAULT '[]'::"jsonb" NOT NULL,
    "content_format" "text",
    CONSTRAINT "content_creator_base_currency_check" CHECK ((("creator_base_currency" IS NULL) OR ("creator_base_currency" ~ '^[A-Z]{3}$'::"text"))),
    CONSTRAINT "content_format_allowed_check" CHECK (("content_format" = ANY (ARRAY['FILM'::"text", 'SERIES'::"text", 'SEASON'::"text", 'EPISODE'::"text", 'SHORT'::"text", 'TRAILER'::"text", 'MUSIC_VIDEO'::"text", 'PODCAST'::"text", 'GAMING'::"text", 'SPORTS'::"text", 'EDUCATIONAL'::"text", 'VOD'::"text", 'LIVE_PRODUCTION'::"text", 'RECORDED_EVENT'::"text", 'REPLAY'::"text"]))),
    CONSTRAINT "content_territory_rights_object_check" CHECK (("jsonb_typeof"("territory_rights") = 'object'::"text"))
);


ALTER TABLE "public"."content" OWNER TO "postgres";


COMMENT ON TABLE "public"."content" IS '@graphql({"description":"Canonical content catalogue with creator publishing lifecycle and territory rights. Existing content identity is preserved.","max_rows":50})';



COMMENT ON COLUMN "public"."content"."lifecycle_state" IS 'Authoritative creator publishing lifecycle; status remains the legacy catalogue projection.';



CREATE TABLE IF NOT EXISTS "public"."content_rights_declarations" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "content_id" "uuid" NOT NULL,
    "creator_id" "uuid" NOT NULL,
    "declaration" "jsonb" NOT NULL,
    "declaration_hash" "text" NOT NULL,
    "declared_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "supersedes_id" "uuid",
    CONSTRAINT "content_rights_declarations_declaration_check" CHECK (("jsonb_typeof"("declaration") = 'object'::"text")),
    CONSTRAINT "content_rights_declarations_declaration_hash_check" CHECK (("declaration_hash" ~ '^[a-f0-9]{64}$'::"text"))
);

ALTER TABLE ONLY "public"."content_rights_declarations" FORCE ROW LEVEL SECURITY;


ALTER TABLE "public"."content_rights_declarations" OWNER TO "postgres";


COMMENT ON TABLE "public"."content_rights_declarations" IS '@graphql({"description":"Immutable versioned creator rights declarations. Creator can read own declarations; writes are server-validated."})';



CREATE TABLE IF NOT EXISTS "public"."country_currency_rules" (
    "country_code" "text" NOT NULL,
    "currency_code" "text" NOT NULL,
    "currency_symbol" "text",
    "locale_code" "text" DEFAULT 'en'::"text" NOT NULL,
    "timezone_name" "text",
    "enabled" boolean DEFAULT true NOT NULL,
    "source" "text" DEFAULT 'admin'::"text" NOT NULL,
    "metadata" "jsonb" DEFAULT '{}'::"jsonb" NOT NULL,
    "updated_by" "uuid",
    "updated_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    CONSTRAINT "country_currency_rules_country_code_check" CHECK (("country_code" ~ '^[A-Z]{2}$'::"text")),
    CONSTRAINT "country_currency_rules_currency_code_check" CHECK (("currency_code" ~ '^[A-Z]{3}$'::"text"))
);


ALTER TABLE "public"."country_currency_rules" OWNER TO "postgres";


COMMENT ON TABLE "public"."country_currency_rules" IS 'pg_graphql classification: PUBLIC_READ_REQUIRES_RLS. Preserve row-level and column-level policies; do not grant broader access. ';



CREATE TABLE IF NOT EXISTS "public"."creator_content_lifecycle_audit" (
    "id" bigint NOT NULL,
    "content_id" "uuid" NOT NULL,
    "actor_id" "uuid",
    "from_state" "public"."creator_content_lifecycle",
    "to_state" "public"."creator_content_lifecycle" NOT NULL,
    "reason" "text",
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL
);

ALTER TABLE ONLY "public"."creator_content_lifecycle_audit" FORCE ROW LEVEL SECURITY;


ALTER TABLE "public"."creator_content_lifecycle_audit" OWNER TO "postgres";


COMMENT ON TABLE "public"."creator_content_lifecycle_audit" IS '@graphql({"description":"Append-only publishing lifecycle history. Visible only to the owning creator; state changes are server-validated."})';



ALTER TABLE "public"."creator_content_lifecycle_audit" ALTER COLUMN "id" ADD GENERATED ALWAYS AS IDENTITY (
    SEQUENCE NAME "public"."creator_content_lifecycle_audit_id_seq"
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);



CREATE TABLE IF NOT EXISTS "public"."creator_gift_catalog" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "gift_key" "text" NOT NULL,
    "name" "text" NOT NULL,
    "description" "text",
    "category" "text" DEFAULT 'general'::"text" NOT NULL,
    "asset_url" "text",
    "animation_url" "text",
    "emoji" "text",
    "currency" "text" NOT NULL,
    "amount_minor" bigint NOT NULL,
    "animation_duration_ms" integer DEFAULT 1800 NOT NULL,
    "sort_order" integer DEFAULT 0 NOT NULL,
    "is_enabled" boolean DEFAULT false NOT NULL,
    "created_by" "uuid",
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "updated_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    CONSTRAINT "creator_gift_catalog_amount_minor_check" CHECK (("amount_minor" > 0)),
    CONSTRAINT "creator_gift_catalog_animation_duration_ms_check" CHECK ((("animation_duration_ms" >= 300) AND ("animation_duration_ms" <= 10000))),
    CONSTRAINT "creator_gift_catalog_currency_check" CHECK (("currency" ~ '^[A-Z]{3}$'::"text")),
    CONSTRAINT "creator_gift_catalog_gift_key_check" CHECK (("gift_key" ~ '^[a-z0-9][a-z0-9_-]{1,79}$'::"text")),
    CONSTRAINT "creator_gift_catalog_name_check" CHECK ((("char_length"("btrim"("name")) >= 2) AND ("char_length"("btrim"("name")) <= 80)))
);


ALTER TABLE "public"."creator_gift_catalog" OWNER TO "postgres";


COMMENT ON TABLE "public"."creator_gift_catalog" IS 'pg_graphql classification: PUBLIC_READ_REQUIRES_RLS. Preserve row-level and column-level policies; do not grant broader access. ';



CREATE TABLE IF NOT EXISTS "public"."creator_verification_audit" (
    "id" bigint NOT NULL,
    "case_id" "uuid" NOT NULL,
    "actor_id" "uuid",
    "action" "text" NOT NULL,
    "from_status" "public"."creator_verification_status",
    "to_status" "public"."creator_verification_status",
    "details" "jsonb" DEFAULT '{}'::"jsonb" NOT NULL,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    CONSTRAINT "creator_verification_audit_action_check" CHECK (("action" = ANY (ARRAY['created'::"text", 'submitted'::"text", 'provider_dispatched'::"text", 'review_started'::"text", 'additional_info_requested'::"text", 'approved'::"text", 'rejected'::"text", 'suspended'::"text", 'appeal_submitted'::"text", 'appeal_resolved'::"text", 'role_provisioned'::"text"]))),
    CONSTRAINT "creator_verification_audit_details_check" CHECK (("jsonb_typeof"("details") = 'object'::"text"))
);

ALTER TABLE ONLY "public"."creator_verification_audit" FORCE ROW LEVEL SECURITY;


ALTER TABLE "public"."creator_verification_audit" OWNER TO "postgres";


COMMENT ON TABLE "public"."creator_verification_audit" IS '@graphql({"description":"Append-only creator verification audit history; visible only to the applicant and privileged backend reviewers."})';



ALTER TABLE "public"."creator_verification_audit" ALTER COLUMN "id" ADD GENERATED ALWAYS AS IDENTITY (
    SEQUENCE NAME "public"."creator_verification_audit_id_seq"
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);



CREATE TABLE IF NOT EXISTS "public"."creator_verification_cases" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "user_id" "uuid" NOT NULL,
    "studio_account_id" "uuid",
    "entity_type" "public"."creator_entity_type" NOT NULL,
    "status" "public"."creator_verification_status" DEFAULT 'DRAFT'::"public"."creator_verification_status" NOT NULL,
    "country_code" "text" NOT NULL,
    "requirements_snapshot" "jsonb" DEFAULT '{}'::"jsonb" NOT NULL,
    "rights_declaration" "jsonb" DEFAULT '{}'::"jsonb" NOT NULL,
    "identity_verification_id" "uuid",
    "business_verification_id" "uuid",
    "provider_key" "text",
    "provider_reference" "text",
    "provider_status" "text",
    "additional_information" "jsonb" DEFAULT '{}'::"jsonb" NOT NULL,
    "appeal_reason" "text",
    "submitted_at" timestamp with time zone,
    "reviewed_at" timestamp with time zone,
    "reviewed_by" "uuid",
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "updated_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    CONSTRAINT "creator_verification_cases_country_code_check" CHECK (("country_code" ~ '^[A-Z]{2}$'::"text")),
    CONSTRAINT "creator_verification_cases_requirements_snapshot_check" CHECK (("jsonb_typeof"("requirements_snapshot") = 'object'::"text")),
    CONSTRAINT "creator_verification_cases_rights_declaration_check" CHECK (("jsonb_typeof"("rights_declaration") = 'object'::"text"))
);

ALTER TABLE ONLY "public"."creator_verification_cases" FORCE ROW LEVEL SECURITY;


ALTER TABLE "public"."creator_verification_cases" OWNER TO "postgres";


COMMENT ON TABLE "public"."creator_verification_cases" IS '@graphql({"description":"Private creator verification workflow envelope. Owner read-only; review mutations are backend-only."})';



CREATE TABLE IF NOT EXISTS "public"."email_provider_configs" (
    "provider" "text" NOT NULL,
    "is_enabled" boolean DEFAULT false NOT NULL,
    "is_live" boolean DEFAULT false NOT NULL,
    "test_secret_ref" "uuid",
    "live_secret_ref" "uuid",
    "from_name" "text" NOT NULL,
    "from_email" "text" NOT NULL,
    "reply_to" "text",
    "updated_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "updated_by" "uuid",
    CONSTRAINT "email_provider_configs_provider_check" CHECK (("provider" = 'resend'::"text"))
);


ALTER TABLE "public"."email_provider_configs" OWNER TO "postgres";


COMMENT ON TABLE "public"."email_provider_configs" IS 'Data API classification: INTERNAL_SERVICE_ROLE_ONLY. RLS is enabled; no end-user policies or grants. Internal operational data. No anon/authenticated Data API access; service_role only. RLS enabled with deny-by-default policies.';



CREATE TABLE IF NOT EXISTS "public"."event_access_invites" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "tenant_id" "uuid" NOT NULL,
    "screening_id" "uuid",
    "live_stream_id" "uuid",
    "invited_email" "text" NOT NULL,
    "invited_user_id" "uuid",
    "invite_role" "text" DEFAULT 'guest'::"text" NOT NULL,
    "token_hash" "text" NOT NULL,
    "status" "text" DEFAULT 'pending'::"text" NOT NULL,
    "invited_by" "uuid" NOT NULL,
    "expires_at" timestamp with time zone,
    "accepted_at" timestamp with time zone,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    CONSTRAINT "event_access_invites_check" CHECK ((((("screening_id" IS NOT NULL))::integer + (("live_stream_id" IS NOT NULL))::integer) = 1)),
    CONSTRAINT "event_access_invites_invite_role_check" CHECK (("invite_role" = ANY (ARRAY['guest'::"text", 'press'::"text", 'reviewer'::"text", 'vip'::"text", 'crew'::"text"]))),
    CONSTRAINT "event_access_invites_status_check" CHECK (("status" = ANY (ARRAY['pending'::"text", 'sent'::"text", 'accepted'::"text", 'revoked'::"text", 'expired'::"text"])))
);


ALTER TABLE "public"."event_access_invites" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."event_contributions" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "tenant_id" "uuid" NOT NULL,
    "creator_id" "uuid" NOT NULL,
    "screening_id" "uuid",
    "live_stream_id" "uuid",
    "contributor_user_id" "uuid",
    "contributor_name" "text",
    "contributor_email" "text",
    "contribution_type" "text" NOT NULL,
    "gift_catalog_key" "text",
    "message" "text",
    "amount_minor" bigint NOT NULL,
    "currency" "text" NOT NULL,
    "provider_key" "text",
    "provider_reference" "text",
    "provider_transaction_id" "text",
    "status" "text" DEFAULT 'pending'::"text" NOT NULL,
    "is_anonymous" boolean DEFAULT false NOT NULL,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "paid_at" timestamp with time zone,
    "amount_major" numeric,
    "platform_fee_major" numeric DEFAULT 0 NOT NULL,
    "provider_mode" "text" DEFAULT 'live'::"text" NOT NULL,
    "provider_checkout_id" "text",
    "content_id" "uuid",
    "target_kind" "text" DEFAULT 'event'::"text" NOT NULL,
    "idempotency_key" "uuid",
    "checkout_url" "text",
    "original_currency" "text",
    "creator_base_currency" "text",
    "platform_base_currency" "text",
    "settlement_currency" "text",
    "payout_currency" "text",
    "fx_rate" numeric(30,14),
    "fx_provider" "text",
    "fx_timestamp" timestamp with time zone,
    CONSTRAINT "event_contributions_amount_minor_check" CHECK (("amount_minor" > 0)),
    CONSTRAINT "event_contributions_contribution_type_check" CHECK (("contribution_type" = ANY (ARRAY['tip'::"text", 'gift'::"text"]))),
    CONSTRAINT "event_contributions_currency_check" CHECK (("currency" ~ '^[A-Z]{3}$'::"text")),
    CONSTRAINT "event_contributions_status_check" CHECK (("status" = ANY (ARRAY['pending'::"text", 'paid'::"text", 'failed'::"text", 'refunded'::"text", 'disputed'::"text"]))),
    CONSTRAINT "event_contributions_target_kind_check" CHECK (((("target_kind" = 'event'::"text") AND ("content_id" IS NULL) AND (((("screening_id" IS NOT NULL))::integer + (("live_stream_id" IS NOT NULL))::integer) = 1)) OR (("target_kind" = 'content'::"text") AND ("content_id" IS NOT NULL) AND ("screening_id" IS NULL) AND ("live_stream_id" IS NULL))))
);


ALTER TABLE "public"."event_contributions" OWNER TO "postgres";


COMMENT ON COLUMN "public"."event_contributions"."idempotency_key" IS 'Client-generated request identity used to prevent duplicate contribution orders and charges.';



COMMENT ON COLUMN "public"."event_contributions"."checkout_url" IS 'Provider checkout URL retained privately to resume an idempotent pending contribution request.';



CREATE TABLE IF NOT EXISTS "public"."event_early_bird_reservations" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "screening_id" "uuid" NOT NULL,
    "provider_reference" "text" NOT NULL,
    "reservation_status" "text" DEFAULT 'reserved'::"text" NOT NULL,
    "expires_at" timestamp with time zone NOT NULL,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "paid_at" timestamp with time zone,
    "released_at" timestamp with time zone,
    CONSTRAINT "event_early_bird_reservations_reservation_status_check" CHECK (("reservation_status" = ANY (ARRAY['reserved'::"text", 'paid'::"text", 'released'::"text"])))
);


ALTER TABLE "public"."event_early_bird_reservations" OWNER TO "postgres";


COMMENT ON TABLE "public"."event_early_bird_reservations" IS 'Data API classification: INTERNAL_SERVICE_ROLE_ONLY. RLS is enabled; no end-user policies or grants. Internal operational data. No anon/authenticated Data API access; service_role only. RLS enabled with deny-by-default policies.';



CREATE TABLE IF NOT EXISTS "public"."event_settlement_holds" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "tenant_id" "uuid" NOT NULL,
    "creator_id" "uuid" NOT NULL,
    "screening_id" "uuid",
    "live_stream_id" "uuid",
    "source_type" "text" NOT NULL,
    "source_id" "uuid" NOT NULL,
    "currency" "text" NOT NULL,
    "gross_amount_minor" bigint NOT NULL,
    "net_amount_minor" bigint NOT NULL,
    "hold_status" "text" DEFAULT 'held'::"text" NOT NULL,
    "event_ended_at" timestamp with time zone,
    "delivery_confirmed_at" timestamp with time zone,
    "release_at" timestamp with time zone,
    "hold_hours" integer DEFAULT 48 NOT NULL,
    "delivery_evidence" "jsonb" DEFAULT '{}'::"jsonb" NOT NULL,
    "released_at" timestamp with time zone,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "updated_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "content_id" "uuid",
    CONSTRAINT "event_settlement_holds_currency_check" CHECK (("currency" ~ '^[A-Z]{3}$'::"text")),
    CONSTRAINT "event_settlement_holds_gross_amount_minor_check" CHECK (("gross_amount_minor" >= 0)),
    CONSTRAINT "event_settlement_holds_hold_hours_check" CHECK ((("hold_hours" >= 24) AND ("hold_hours" <= 72))),
    CONSTRAINT "event_settlement_holds_hold_status_check" CHECK (("hold_status" = ANY (ARRAY['held'::"text", 'eligible'::"text", 'paid'::"text", 'refunded'::"text", 'disputed'::"text", 'blocked'::"text"]))),
    CONSTRAINT "event_settlement_holds_net_amount_minor_check" CHECK (("net_amount_minor" >= 0)),
    CONSTRAINT "event_settlement_holds_source_type_check" CHECK (("source_type" = ANY (ARRAY['ticket'::"text", 'tip'::"text", 'gift'::"text", 'sponsorship'::"text", 'vod'::"text"]))),
    CONSTRAINT "event_settlement_holds_target_check" CHECK (((((("screening_id" IS NOT NULL))::integer + (("live_stream_id" IS NOT NULL))::integer) + (("content_id" IS NOT NULL))::integer) = 1))
);


ALTER TABLE "public"."event_settlement_holds" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."event_waitlist" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "screening_id" "uuid" NOT NULL,
    "email" "text" NOT NULL,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL
);


ALTER TABLE "public"."event_waitlist" OWNER TO "postgres";


COMMENT ON TABLE "public"."event_waitlist" IS 'pg_graphql classification: AUTHENTICATED_OWNER_OR_ADMIN_RLS_ONLY. Preserve row-level and column-level policies; do not grant broader access. ';



CREATE TABLE IF NOT EXISTS "public"."fan_blasts" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "user_id" "uuid" NOT NULL,
    "screening_id" "uuid" NOT NULL,
    "template" "text" NOT NULL,
    "subject" "text" NOT NULL,
    "body" "text",
    "audience" "text" DEFAULT 'all'::"text" NOT NULL,
    "recipients_count" integer DEFAULT 0 NOT NULL,
    "status" "text" DEFAULT 'queued'::"text" NOT NULL,
    "error" "text",
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL
);


ALTER TABLE "public"."fan_blasts" OWNER TO "postgres";


COMMENT ON TABLE "public"."fan_blasts" IS 'pg_graphql classification: AUTHENTICATED_OWNER_OR_ADMIN_RLS_ONLY. Preserve row-level and column-level policies; do not grant broader access. ';



CREATE TABLE IF NOT EXISTS "public"."feature_flags" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "tenant_id" "uuid",
    "feature_key" "text" NOT NULL,
    "is_enabled" boolean DEFAULT true,
    "rollout_percentage" integer DEFAULT 100,
    "conditions" "jsonb" DEFAULT '{}'::"jsonb",
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "updated_at" timestamp with time zone DEFAULT "now"() NOT NULL
);


ALTER TABLE "public"."feature_flags" OWNER TO "postgres";


COMMENT ON TABLE "public"."feature_flags" IS '@graphql({"description":"Public client feature flag surface. Row-level security scopes tenant and rollout visibility; privileged release controls are stored separately.","max_rows":100})';



CREATE TABLE IF NOT EXISTS "public"."filmmaker_submissions" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "tenant_id" "uuid",
    "submitter_name" "text" NOT NULL,
    "submitter_email" "text" NOT NULL,
    "company_name" "text",
    "project_title" "text" NOT NULL,
    "project_type" "text" DEFAULT 'movie'::"text" NOT NULL,
    "description" "text",
    "genres" "text"[],
    "duration_minutes" integer,
    "release_year" integer,
    "poster_url" "text",
    "trailer_url" "text",
    "screener_url" "text",
    "video_url" "text",
    "budget_range" "text",
    "distribution_rights" "text",
    "status" "text" DEFAULT 'pending'::"text" NOT NULL,
    "admin_notes" "text",
    "content_id" "uuid",
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "updated_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "premiere_date" "date",
    "cast_crew" "jsonb" DEFAULT '[]'::"jsonb" NOT NULL,
    "rights_territories" "text"[] DEFAULT '{}'::"text"[] NOT NULL,
    "prior_screenings" "text"
);


ALTER TABLE "public"."filmmaker_submissions" OWNER TO "postgres";


COMMENT ON TABLE "public"."filmmaker_submissions" IS 'pg_graphql classification: AUTHENTICATED_OWNER_OR_ADMIN_RLS_ONLY. Preserve row-level and column-level policies; do not grant broader access. ';



CREATE TABLE IF NOT EXISTS "public"."guest_payment_orders" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "ticket_id" "uuid" NOT NULL,
    "provider" "text" NOT NULL,
    "provider_reference" "text" NOT NULL,
    "email" "text" NOT NULL,
    "amount_minor" bigint NOT NULL,
    "currency" "text" NOT NULL,
    "status" "text" DEFAULT 'pending'::"text" NOT NULL,
    "checkout_url" "text",
    "provider_transaction_id" "text",
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "updated_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "paid_at" timestamp with time zone,
    "email_sent_at" timestamp with time zone,
    "app_origin" "text",
    "provider_mode" "text" DEFAULT 'live'::"text" NOT NULL,
    "platform_fee_major" numeric DEFAULT 0 NOT NULL,
    "provider_checkout_id" "text",
    "original_currency" "text",
    "creator_base_currency" "text",
    "platform_base_currency" "text",
    "settlement_currency" "text",
    "payout_currency" "text",
    "fx_rate" numeric(30,14),
    "fx_provider" "text",
    "fx_timestamp" timestamp with time zone,
    CONSTRAINT "guest_payment_orders_amount_minor_check" CHECK (("amount_minor" > 0)),
    CONSTRAINT "guest_payment_orders_currency_check" CHECK (("currency" = ANY (ARRAY['NGN'::"text", 'USD'::"text"]))),
    CONSTRAINT "guest_payment_orders_provider_check" CHECK (("provider" ~ '^[a-z][a-z0-9_-]{1,63}$'::"text")),
    CONSTRAINT "guest_payment_orders_provider_mode_check" CHECK (("provider_mode" = ANY (ARRAY['test'::"text", 'live'::"text"]))),
    CONSTRAINT "guest_payment_orders_status_check" CHECK (("status" = ANY (ARRAY['pending'::"text", 'paid'::"text", 'failed'::"text", 'expired'::"text", 'refunded'::"text"])))
);


ALTER TABLE "public"."guest_payment_orders" OWNER TO "postgres";


COMMENT ON TABLE "public"."guest_payment_orders" IS 'Data API classification: INTERNAL_SERVICE_ROLE_ONLY. RLS is enabled; no end-user policies or grants. Internal operational data. No anon/authenticated Data API access; service_role only. RLS enabled with deny-by-default policies.';



CREATE TABLE IF NOT EXISTS "public"."identity_verifications" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "user_id" "uuid" NOT NULL,
    "country_code" character(2) NOT NULL,
    "document_type" "text" NOT NULL,
    "document_object_path" "text" NOT NULL,
    "selfie_video_object_path" "text" NOT NULL,
    "liveness_provider" "text",
    "liveness_reference" "text",
    "identity_provider" "text",
    "identity_reference" "text",
    "legal_name" "text" NOT NULL,
    "date_of_birth" "date",
    "address_line" "text",
    "address_city" "text",
    "address_region" "text",
    "address_postal_code" "text",
    "status" "text" DEFAULT 'pending'::"text" NOT NULL,
    "verification_mode" "text" DEFAULT 'manual'::"text" NOT NULL,
    "provider_result" "jsonb" DEFAULT '{}'::"jsonb" NOT NULL,
    "rejection_reason" "text",
    "reviewed_by" "uuid",
    "reviewed_at" timestamp with time zone,
    "submitted_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "updated_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    CONSTRAINT "identity_document_path_owner" CHECK (("document_object_path" ~~ (("user_id")::"text" || '/%'::"text"))),
    CONSTRAINT "identity_selfie_path_owner" CHECK (("selfie_video_object_path" ~~ (("user_id")::"text" || '/%'::"text"))),
    CONSTRAINT "identity_verifications_status_check" CHECK (("status" = ANY (ARRAY['pending'::"text", 'processing'::"text", 'verified'::"text", 'rejected'::"text", 'needs_review'::"text"]))),
    CONSTRAINT "identity_verifications_verification_mode_check" CHECK (("verification_mode" = ANY (ARRAY['manual'::"text", 'automatic'::"text", 'hybrid'::"text"])))
);


ALTER TABLE "public"."identity_verifications" OWNER TO "postgres";


COMMENT ON TABLE "public"."identity_verifications" IS 'pg_graphql classification: AUTHENTICATED_OWNER_OR_ADMIN_RLS_ONLY. Preserve row-level and column-level policies; do not grant broader access. ';



CREATE TABLE IF NOT EXISTS "public"."knowledgebase_articles" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "category_id" "uuid",
    "slug" "text" NOT NULL,
    "title" "text" NOT NULL,
    "summary" "text",
    "body_markdown" "text" NOT NULL,
    "audience" "text" DEFAULT 'all'::"text" NOT NULL,
    "search_vector" "tsvector" GENERATED ALWAYS AS ("to_tsvector"('"english"'::"regconfig", ((((COALESCE("title", ''::"text") || ' '::"text") || COALESCE("summary", ''::"text")) || ' '::"text") || COALESCE("body_markdown", ''::"text")))) STORED,
    "is_published" boolean DEFAULT false NOT NULL,
    "published_at" timestamp with time zone,
    "created_by" "uuid",
    "updated_by" "uuid",
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "updated_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    CONSTRAINT "knowledgebase_articles_audience_check" CHECK (("audience" = ANY (ARRAY['all'::"text", 'viewer'::"text", 'creator'::"text", 'studio'::"text", 'technical'::"text"])))
);


ALTER TABLE "public"."knowledgebase_articles" OWNER TO "postgres";


COMMENT ON TABLE "public"."knowledgebase_articles" IS 'pg_graphql classification: PUBLIC_READ_REQUIRES_RLS. Preserve row-level and column-level policies; do not grant broader access. ';



CREATE TABLE IF NOT EXISTS "public"."knowledgebase_categories" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "slug" "text" NOT NULL,
    "title" "text" NOT NULL,
    "description" "text",
    "sort_order" integer DEFAULT 0 NOT NULL,
    "is_published" boolean DEFAULT true NOT NULL,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "updated_at" timestamp with time zone DEFAULT "now"() NOT NULL
);


ALTER TABLE "public"."knowledgebase_categories" OWNER TO "postgres";


COMMENT ON TABLE "public"."knowledgebase_categories" IS '@graphql({"description":"Public knowledgebase category labels only. Article content uses separate audience-aware row-level security.","max_rows":100})';



CREATE TABLE IF NOT EXISTS "public"."live_payment_orders" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "tenant_id" "uuid" NOT NULL,
    "user_id" "uuid",
    "screening_id" "uuid" NOT NULL,
    "stream_id" "uuid" NOT NULL,
    "ticket_type" "public"."ticket_type" NOT NULL,
    "provider" "text" NOT NULL,
    "provider_reference" "text" NOT NULL,
    "email" "text" NOT NULL,
    "amount_minor" bigint NOT NULL,
    "currency" "text" NOT NULL,
    "status" "text" DEFAULT 'pending'::"text" NOT NULL,
    "checkout_url" "text",
    "provider_transaction_id" "text",
    "paid_at" timestamp with time zone,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "updated_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "metadata" "jsonb" DEFAULT '{}'::"jsonb" NOT NULL,
    "guest_checkout" boolean DEFAULT false NOT NULL,
    "provider_mode" "text" DEFAULT 'live'::"text" NOT NULL,
    "amount_major" numeric,
    "email_sent_at" timestamp with time zone,
    "email_delivery_claimed_at" timestamp with time zone,
    "platform_fee_major" numeric DEFAULT 0 NOT NULL,
    "provider_checkout_id" "text",
    "original_currency" "text",
    "creator_base_currency" "text",
    "platform_base_currency" "text",
    "settlement_currency" "text",
    "payout_currency" "text",
    "fx_rate" numeric(30,14),
    "fx_provider" "text",
    "fx_timestamp" timestamp with time zone,
    CONSTRAINT "live_payment_orders_amount_minor_check" CHECK (("amount_minor" > 0)),
    CONSTRAINT "live_payment_orders_currency_check" CHECK (("currency" = ANY (ARRAY['NGN'::"text", 'USD'::"text"]))),
    CONSTRAINT "live_payment_orders_provider_mode_check" CHECK (("provider_mode" = ANY (ARRAY['test'::"text", 'live'::"text"]))),
    CONSTRAINT "live_payment_orders_status_check" CHECK (("status" = ANY (ARRAY['pending'::"text", 'paid'::"text", 'failed'::"text", 'cancelled'::"text", 'refunded'::"text"]))),
    CONSTRAINT "live_payment_orders_ticket_type_check" CHECK (("ticket_type" = ANY (ARRAY['live'::"public"."ticket_type", 'replay'::"public"."ticket_type", 'combo'::"public"."ticket_type"])))
);


ALTER TABLE "public"."live_payment_orders" OWNER TO "postgres";


COMMENT ON TABLE "public"."live_payment_orders" IS 'Data API classification: INTERNAL_SERVICE_ROLE_ONLY. RLS is enabled; no end-user policies or grants. Internal operational data. No anon/authenticated Data API access; service_role only. RLS enabled with deny-by-default policies.';



CREATE TABLE IF NOT EXISTS "public"."live_reactions" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "screening_id" "uuid" NOT NULL,
    "user_id" "uuid",
    "emoji" "text" NOT NULL,
    "position_seconds" numeric,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL
);


ALTER TABLE "public"."live_reactions" OWNER TO "postgres";


COMMENT ON TABLE "public"."live_reactions" IS 'pg_graphql classification: AUTHENTICATED_OWNER_OR_ADMIN_RLS_ONLY. Preserve row-level and column-level policies; do not grant broader access. ';



CREATE TABLE IF NOT EXISTS "public"."live_streams" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "tenant_id" "uuid" NOT NULL,
    "creator_id" "uuid" NOT NULL,
    "title" "text" NOT NULL,
    "description" "text",
    "thumbnail_url" "text",
    "banner_url" "text",
    "stream_key" "text",
    "rtmp_url" "text",
    "playback_url" "text",
    "status" "public"."stream_status" DEFAULT 'scheduled'::"public"."stream_status" NOT NULL,
    "scheduled_start" timestamp with time zone,
    "scheduled_end" timestamp with time zone,
    "actual_start" timestamp with time zone,
    "actual_end" timestamp with time zone,
    "viewer_count" integer DEFAULT 0,
    "peak_viewers" integer DEFAULT 0,
    "monetization" "public"."monetization_type" DEFAULT 'free'::"public"."monetization_type" NOT NULL,
    "ticket_price" numeric(10,2) DEFAULT 0,
    "currency" "text" DEFAULT 'USD'::"text",
    "is_ticketed" boolean DEFAULT false,
    "recording_enabled" boolean DEFAULT true,
    "recording_url" "text",
    "chat_enabled" boolean DEFAULT true,
    "metadata" "jsonb" DEFAULT '{}'::"jsonb",
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "updated_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "lifecycle_status" "public"."broadcast_lifecycle_status" DEFAULT 'SCHEDULED'::"public"."broadcast_lifecycle_status" NOT NULL,
    "provider_stream_id" "text",
    "encoder_connected_at" timestamp with time zone,
    "actual_started_at" timestamp with time zone,
    "actual_ended_at" timestamp with time zone,
    "reconnect_grace_expires_at" timestamp with time zone,
    "vod_replay_asset_url" "text",
    "sales_open_at" timestamp with time zone,
    "sales_close_at" timestamp with time zone,
    "early_bird_price" numeric,
    "early_bird_currency" "text",
    "early_bird_ends_at" timestamp with time zone,
    "early_bird_capacity" integer,
    "event_visibility" "text" DEFAULT 'public'::"text" NOT NULL,
    "invite_only" boolean DEFAULT false NOT NULL,
    "settlement_hold_hours" integer DEFAULT 48 NOT NULL,
    "settlement_delivery_required" boolean DEFAULT true NOT NULL,
    "event_timezone" "text" DEFAULT 'UTC'::"text" NOT NULL,
    "presale_enabled" boolean DEFAULT true NOT NULL,
    "provisioning_idempotency_key" "text",
    "screening_id" "uuid",
    CONSTRAINT "live_streams_early_bird_valid" CHECK (((("early_bird_price" IS NULL) OR ("early_bird_price" >= (0)::numeric)) AND (("early_bird_capacity" IS NULL) OR ("early_bird_capacity" > 0)) AND (("early_bird_currency" IS NULL) OR ("early_bird_currency" ~ '^[A-Z]{3}$'::"text")) AND (("settlement_hold_hours" >= 24) AND ("settlement_hold_hours" <= 72)))),
    CONSTRAINT "live_streams_event_visibility_valid" CHECK (("event_visibility" = ANY (ARRAY['public'::"text", 'unlisted'::"text", 'private'::"text", 'invite_only'::"text"])))
);


ALTER TABLE "public"."live_streams" OWNER TO "postgres";


COMMENT ON COLUMN "public"."live_streams"."screening_id" IS 'Canonical screening room associated with this broadcast; null means no screening room is linked.';



CREATE TABLE IF NOT EXISTS "public"."loyalty_points" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "user_id" "uuid" NOT NULL,
    "points" integer NOT NULL,
    "reason" "text" NOT NULL,
    "ticket_id" "uuid",
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL
);


ALTER TABLE "public"."loyalty_points" OWNER TO "postgres";


COMMENT ON TABLE "public"."loyalty_points" IS 'pg_graphql classification: AUTHENTICATED_OWNER_OR_ADMIN_RLS_ONLY. Preserve row-level and column-level policies; do not grant broader access. ';



CREATE TABLE IF NOT EXISTS "public"."media_upload_sessions" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "owner_id" "uuid" NOT NULL,
    "content_id" "uuid",
    "studio_account_id" "uuid",
    "object_path" "text" NOT NULL,
    "original_filename" "text" NOT NULL,
    "mime_type" "text" NOT NULL,
    "expected_size_bytes" bigint NOT NULL,
    "chunk_size_bytes" bigint DEFAULT 16777216 NOT NULL,
    "expected_sha256" "text",
    "received_size_bytes" bigint DEFAULT 0 NOT NULL,
    "storage_upload_id" "text",
    "chunk_manifest" "jsonb" DEFAULT '[]'::"jsonb" NOT NULL,
    "status" "public"."media_processing_status" DEFAULT 'INITIALIZED'::"public"."media_processing_status" NOT NULL,
    "expires_at" timestamp with time zone NOT NULL,
    "completed_at" timestamp with time zone,
    "cancelled_at" timestamp with time zone,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "updated_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    CONSTRAINT "media_upload_sessions_check" CHECK (("received_size_bytes" <= "expected_size_bytes")),
    CONSTRAINT "media_upload_sessions_chunk_manifest_check" CHECK (("jsonb_typeof"("chunk_manifest") = 'array'::"text")),
    CONSTRAINT "media_upload_sessions_chunk_size_bytes_check" CHECK ((("chunk_size_bytes" >= 5242880) AND ("chunk_size_bytes" <= 536870912))),
    CONSTRAINT "media_upload_sessions_expected_sha256_check" CHECK ((("expected_sha256" IS NULL) OR ("expected_sha256" ~ '^[a-f0-9]{64}$'::"text"))),
    CONSTRAINT "media_upload_sessions_expected_size_bytes_check" CHECK (("expected_size_bytes" > 0)),
    CONSTRAINT "media_upload_sessions_object_path_check" CHECK (("object_path" ~~ 'quarantine/%'::"text")),
    CONSTRAINT "media_upload_sessions_received_size_bytes_check" CHECK (("received_size_bytes" >= 0))
);

ALTER TABLE ONLY "public"."media_upload_sessions" FORCE ROW LEVEL SECURITY;


ALTER TABLE "public"."media_upload_sessions" OWNER TO "postgres";


COMMENT ON TABLE "public"."media_upload_sessions" IS '@graphql({"description":"Private resumable upload session metadata. Objects are confined to quarantine; only owner can read session status."})';



CREATE TABLE IF NOT EXISTS "public"."payment_gateways" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "tenant_id" "uuid" NOT NULL,
    "gateway_name" "text" NOT NULL,
    "is_enabled" boolean DEFAULT true,
    "is_live" boolean DEFAULT false,
    "test_secret_key" "text",
    "test_public_key" "text",
    "live_secret_key" "text",
    "live_public_key" "text",
    "webhook_secret" "text",
    "settings" "jsonb" DEFAULT '{}'::"jsonb",
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "updated_at" timestamp with time zone DEFAULT "now"() NOT NULL
);


ALTER TABLE "public"."payment_gateways" OWNER TO "postgres";


COMMENT ON TABLE "public"."payment_gateways" IS 'pg_graphql classification: AUTHENTICATED_OWNER_OR_ADMIN_RLS_ONLY. Preserve row-level and column-level policies; do not grant broader access. ';



CREATE TABLE IF NOT EXISTS "public"."payment_provider_configs" (
    "provider" "text" NOT NULL,
    "is_enabled" boolean DEFAULT false NOT NULL,
    "is_live" boolean DEFAULT false NOT NULL,
    "test_public_key" "text",
    "live_public_key" "text",
    "test_secret_ref" "uuid",
    "live_secret_ref" "uuid",
    "webhook_secret_ref" "uuid",
    "updated_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "updated_by" "uuid",
    CONSTRAINT "payment_provider_configs_provider_check" CHECK (("provider" = ANY (ARRAY['paystack'::"text", 'flutterwave'::"text", 'stripe'::"text"])))
);


ALTER TABLE "public"."payment_provider_configs" OWNER TO "postgres";


COMMENT ON TABLE "public"."payment_provider_configs" IS 'Data API classification: INTERNAL_SERVICE_ROLE_ONLY. RLS is enabled; no end-user policies or grants. Internal operational data. No anon/authenticated Data API access; service_role only. RLS enabled with deny-by-default policies.';



CREATE TABLE IF NOT EXISTS "public"."payment_refunds" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "ticket_id" "uuid",
    "live_ticket_id" "uuid",
    "payment_reference" "text" NOT NULL,
    "provider" "text" NOT NULL,
    "provider_mode" "text" NOT NULL,
    "provider_refund_id" "text",
    "amount_minor" bigint NOT NULL,
    "currency" "text" NOT NULL,
    "reason" "text" NOT NULL,
    "status" "text" DEFAULT 'pending'::"text" NOT NULL,
    "error_code" "text",
    "requested_by" "uuid" NOT NULL,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "updated_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "contribution_id" "uuid",
    "original_currency" "text",
    "creator_base_currency" "text",
    "platform_base_currency" "text",
    "settlement_currency" "text",
    "payout_currency" "text",
    "fx_rate" numeric(30,14),
    "fx_provider" "text",
    "fx_timestamp" timestamp with time zone,
    CONSTRAINT "payment_refunds_amount_minor_check" CHECK (("amount_minor" > 0)),
    CONSTRAINT "payment_refunds_currency_check" CHECK (("currency" ~ '^[A-Z]{3}$'::"text")),
    CONSTRAINT "payment_refunds_provider_mode_check" CHECK (("provider_mode" = ANY (ARRAY['test'::"text", 'live'::"text"]))),
    CONSTRAINT "payment_refunds_status_check" CHECK (("status" = ANY (ARRAY['pending'::"text", 'provider_confirmed'::"text", 'succeeded'::"text", 'failed'::"text"]))),
    CONSTRAINT "payment_refunds_target_check" CHECK (((((("ticket_id" IS NOT NULL))::integer + (("live_ticket_id" IS NOT NULL))::integer) + (("contribution_id" IS NOT NULL))::integer) = 1))
);


ALTER TABLE "public"."payment_refunds" OWNER TO "postgres";


COMMENT ON TABLE "public"."payment_refunds" IS 'Data API classification: INTERNAL_SERVICE_ROLE_ONLY. RLS is enabled; no end-user policies or grants. Internal operational data. No anon/authenticated Data API access; service_role only. RLS enabled with deny-by-default policies.';



CREATE TABLE IF NOT EXISTS "public"."payments" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "user_id" "uuid" NOT NULL,
    "tenant_id" "uuid",
    "amount" numeric(10,2) NOT NULL,
    "currency" "text" DEFAULT 'USD'::"text",
    "status" "public"."payment_status" DEFAULT 'pending'::"public"."payment_status" NOT NULL,
    "payment_type" "text" NOT NULL,
    "reference_id" "uuid",
    "stripe_payment_id" "text",
    "provider" "text" DEFAULT 'stripe'::"text",
    "metadata" "jsonb" DEFAULT '{}'::"jsonb",
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "updated_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "original_currency" "text",
    "creator_base_currency" "text",
    "platform_base_currency" "text",
    "settlement_currency" "text",
    "payout_currency" "text",
    "fx_rate" numeric(30,14),
    "fx_provider" "text",
    "fx_timestamp" timestamp with time zone
);


ALTER TABLE "public"."payments" OWNER TO "postgres";


COMMENT ON TABLE "public"."payments" IS 'pg_graphql classification: AUTHENTICATED_OWNER_OR_ADMIN_RLS_ONLY. Preserve row-level and column-level policies; do not grant broader access. ';



CREATE TABLE IF NOT EXISTS "public"."personal_wallet_accounts" (
    "user_id" "uuid" NOT NULL,
    "currency" "text" NOT NULL,
    "balance_minor" bigint DEFAULT 0 NOT NULL,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "updated_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    CONSTRAINT "personal_wallet_accounts_balance_minor_check" CHECK (("balance_minor" >= 0)),
    CONSTRAINT "personal_wallet_accounts_currency_check" CHECK (("currency" ~ '^[A-Z]{3}$'::"text"))
);


ALTER TABLE "public"."personal_wallet_accounts" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."personal_wallet_ledger" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "user_id" "uuid" NOT NULL,
    "currency" "text" NOT NULL,
    "entry_type" "text" NOT NULL,
    "amount_minor" bigint NOT NULL,
    "balance_after_minor" bigint NOT NULL,
    "idempotency_key" "text" NOT NULL,
    "reference" "text",
    "related_contribution_id" "uuid",
    "metadata" "jsonb" DEFAULT '{}'::"jsonb" NOT NULL,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    CONSTRAINT "personal_wallet_ledger_amount_minor_check" CHECK (("amount_minor" > 0)),
    CONSTRAINT "personal_wallet_ledger_balance_after_minor_check" CHECK (("balance_after_minor" >= 0)),
    CONSTRAINT "personal_wallet_ledger_currency_check" CHECK (("currency" ~ '^[A-Z]{3}$'::"text")),
    CONSTRAINT "personal_wallet_ledger_entry_type_check" CHECK (("entry_type" = ANY (ARRAY['topup_credit'::"text", 'contribution_debit'::"text", 'ticket_debit'::"text", 'refund_credit'::"text", 'adjustment'::"text"])))
);


ALTER TABLE "public"."personal_wallet_ledger" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."platform_ai_policies" (
    "workflow_key" "text" NOT NULL,
    "enabled" boolean DEFAULT false NOT NULL,
    "capability" "text" DEFAULT 'ai_text'::"text" NOT NULL,
    "provider_allowlist" "text"[] DEFAULT '{}'::"text"[] NOT NULL,
    "model_key" "text",
    "max_input_chars" integer DEFAULT 24000 NOT NULL,
    "max_output_tokens" integer DEFAULT 1200 NOT NULL,
    "allowed_data_classes" "text"[] DEFAULT ARRAY['public'::"text", 'user_content'::"text"] NOT NULL,
    "requires_human_review" boolean DEFAULT true NOT NULL,
    "allow_financial_decisions" boolean DEFAULT false NOT NULL,
    "allow_identity_decisions" boolean DEFAULT false NOT NULL,
    "system_policy" "text" NOT NULL,
    "updated_by" "uuid",
    "updated_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    CONSTRAINT "platform_ai_policies_allow_financial_decisions_check" CHECK (("allow_financial_decisions" = false)),
    CONSTRAINT "platform_ai_policies_allow_identity_decisions_check" CHECK (("allow_identity_decisions" = false)),
    CONSTRAINT "platform_ai_policies_max_input_chars_check" CHECK ((("max_input_chars" >= 1) AND ("max_input_chars" <= 200000))),
    CONSTRAINT "platform_ai_policies_max_output_tokens_check" CHECK ((("max_output_tokens" >= 1) AND ("max_output_tokens" <= 16000))),
    CONSTRAINT "platform_ai_policy_workflow_key_check" CHECK (("workflow_key" ~ '^[a-z][a-z0-9_.-]{1,100}$'::"text"))
);


ALTER TABLE "public"."platform_ai_policies" OWNER TO "postgres";


COMMENT ON TABLE "public"."platform_ai_policies" IS '@graphql({"description":"Internal AI workflow policy controls. Backend-only; managed through privileged control plane."})';



CREATE TABLE IF NOT EXISTS "public"."platform_branding_registry" (
    "brand_key" "text" NOT NULL,
    "brand_config" "jsonb" NOT NULL,
    "is_public" boolean DEFAULT false NOT NULL,
    "version" bigint DEFAULT 1 NOT NULL,
    "updated_by" "uuid",
    "updated_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    CONSTRAINT "platform_branding_registry_config_check" CHECK (("jsonb_typeof"("brand_config") = 'object'::"text")),
    CONSTRAINT "platform_branding_registry_key_check" CHECK (("brand_key" ~ '^[a-z][a-z0-9_.-]{1,80}$'::"text")),
    CONSTRAINT "platform_branding_registry_version_check" CHECK (("version" > 0))
);


ALTER TABLE "public"."platform_branding_registry" OWNER TO "postgres";


COMMENT ON TABLE "public"."platform_branding_registry" IS 'pg_graphql classification: PUBLIC_READ_REQUIRES_RLS. Preserve row-level and column-level policies; do not grant broader access. Centralized versioned brand tokens consumed by web, PWA, native and dynamic storefront clients.';



CREATE TABLE IF NOT EXISTS "public"."platform_feature_controls" (
    "feature_key" "text" NOT NULL,
    "enabled" boolean DEFAULT false NOT NULL,
    "rollout_percentage" integer DEFAULT 0 NOT NULL,
    "release_state" "text" DEFAULT 'draft'::"text" NOT NULL,
    "config" "jsonb" DEFAULT '{}'::"jsonb" NOT NULL,
    "change_reason" "text" NOT NULL,
    "updated_by" "uuid" NOT NULL,
    "updated_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    CONSTRAINT "platform_feature_controls_feature_key_check" CHECK (("feature_key" ~ '^[a-z][a-z0-9_.-]{1,119}$'::"text")),
    CONSTRAINT "platform_feature_controls_release_state_check" CHECK (("release_state" = ANY (ARRAY['draft'::"text", 'canary'::"text", 'released'::"text", 'paused'::"text", 'rolled_back'::"text"]))),
    CONSTRAINT "platform_feature_controls_rollout_percentage_check" CHECK ((("rollout_percentage" >= 0) AND ("rollout_percentage" <= 100)))
);


ALTER TABLE "public"."platform_feature_controls" OWNER TO "postgres";


COMMENT ON TABLE "public"."platform_feature_controls" IS 'Data API classification: INTERNAL_SERVICE_ROLE_ONLY. RLS is enabled; no end-user policies or grants. Internal operational data. No anon/authenticated Data API access; service_role only. RLS enabled with deny-by-default policies.';



CREATE TABLE IF NOT EXISTS "public"."platform_fx_rate_cache" (
    "base_currency" "text" NOT NULL,
    "quote_currency" "text" NOT NULL,
    "rate" numeric(30,14) NOT NULL,
    "provider_key" "text" NOT NULL,
    "retrieved_at" timestamp with time zone NOT NULL,
    "expires_at" timestamp with time zone NOT NULL,
    "provider_payload_hash" "text",
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    CONSTRAINT "platform_fx_rate_cache_base_currency_check" CHECK (("base_currency" ~ '^[A-Z]{3}$'::"text")),
    CONSTRAINT "platform_fx_rate_cache_check" CHECK (("base_currency" <> "quote_currency")),
    CONSTRAINT "platform_fx_rate_cache_check1" CHECK (("expires_at" > "retrieved_at")),
    CONSTRAINT "platform_fx_rate_cache_quote_currency_check" CHECK (("quote_currency" ~ '^[A-Z]{3}$'::"text")),
    CONSTRAINT "platform_fx_rate_cache_rate_check" CHECK (("rate" > (0)::numeric))
);

ALTER TABLE ONLY "public"."platform_fx_rate_cache" FORCE ROW LEVEL SECURITY;


ALTER TABLE "public"."platform_fx_rate_cache" OWNER TO "postgres";


COMMENT ON TABLE "public"."platform_fx_rate_cache" IS 'Data API classification: INTERNAL_SERVICE_ROLE_ONLY. RLS is enabled; no end-user policies or grants. Provider-sourced FX cache. Never insert estimated rates; entries are time-bounded and provider-attributed.';



CREATE TABLE IF NOT EXISTS "public"."platform_release_audit" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "rollout_id" "uuid" NOT NULL,
    "actor_id" "uuid",
    "action" "text" NOT NULL,
    "details" "jsonb" DEFAULT '{}'::"jsonb" NOT NULL,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    CONSTRAINT "platform_release_audit_action_check" CHECK (("action" = ANY (ARRAY['created'::"text", 'validated'::"text", 'canary_started'::"text", 'traffic_changed'::"text", 'approved'::"text", 'paused'::"text", 'rolled_back'::"text"])))
);


ALTER TABLE "public"."platform_release_audit" OWNER TO "postgres";


COMMENT ON TABLE "public"."platform_release_audit" IS '@graphql({"description":"Internal immutable release audit events. Backend-only."})';



CREATE TABLE IF NOT EXISTS "public"."platform_release_observations" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "rollout_id" "uuid",
    "release_key" "text" NOT NULL,
    "subject_bucket" integer,
    "success" boolean NOT NULL,
    "latency_ms" integer,
    "error_code" "text",
    "observed_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    CONSTRAINT "platform_release_observations_latency_ms_check" CHECK ((("latency_ms" IS NULL) OR ("latency_ms" >= 0))),
    CONSTRAINT "platform_release_observations_subject_bucket_check" CHECK ((("subject_bucket" >= 0) AND ("subject_bucket" <= 9999)))
);

ALTER TABLE ONLY "public"."platform_release_observations" FORCE ROW LEVEL SECURITY;


ALTER TABLE "public"."platform_release_observations" OWNER TO "postgres";


COMMENT ON TABLE "public"."platform_release_observations" IS '@graphql({"description":"Internal canary health observations. Backend-only."})';



CREATE TABLE IF NOT EXISTS "public"."platform_release_rollouts" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "release_key" "text" NOT NULL,
    "release_version" "text" NOT NULL,
    "state" "text" DEFAULT 'draft'::"text" NOT NULL,
    "traffic_percentage" integer DEFAULT 0 NOT NULL,
    "config" "jsonb" DEFAULT '{}'::"jsonb" NOT NULL,
    "health_window_seconds" integer DEFAULT 300 NOT NULL,
    "minimum_samples" integer DEFAULT 20 NOT NULL,
    "error_rate_threshold" numeric(8,6) DEFAULT 0.020000 NOT NULL,
    "latency_p95_threshold_ms" integer DEFAULT 3000 NOT NULL,
    "created_by" "uuid",
    "approved_by" "uuid",
    "approved_at" timestamp with time zone,
    "rolled_back_by" "uuid",
    "rolled_back_at" timestamp with time zone,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "updated_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    CONSTRAINT "platform_release_rollouts_config_check" CHECK (("jsonb_typeof"("config") = 'object'::"text")),
    CONSTRAINT "platform_release_rollouts_error_rate_threshold_check" CHECK ((("error_rate_threshold" >= (0)::numeric) AND ("error_rate_threshold" <= (1)::numeric))),
    CONSTRAINT "platform_release_rollouts_health_window_seconds_check" CHECK ((("health_window_seconds" >= 30) AND ("health_window_seconds" <= 86400))),
    CONSTRAINT "platform_release_rollouts_key_check" CHECK (("release_key" ~ '^[a-z][a-z0-9_.-]{1,100}$'::"text")),
    CONSTRAINT "platform_release_rollouts_latency_p95_threshold_ms_check" CHECK ((("latency_p95_threshold_ms" >= 1) AND ("latency_p95_threshold_ms" <= 120000))),
    CONSTRAINT "platform_release_rollouts_minimum_samples_check" CHECK ((("minimum_samples" >= 1) AND ("minimum_samples" <= 1000000))),
    CONSTRAINT "platform_release_rollouts_state_check" CHECK (("state" = ANY (ARRAY['draft'::"text", 'validated'::"text", 'canary'::"text", 'approved'::"text", 'paused'::"text", 'rolled_back'::"text"]))),
    CONSTRAINT "platform_release_rollouts_state_traffic_check" CHECK (((("state" = 'canary'::"text") AND (("traffic_percentage" >= 1) AND ("traffic_percentage" <= 99))) OR (("state" = 'approved'::"text") AND ("traffic_percentage" = 100)) OR (("state" = ANY (ARRAY['draft'::"text", 'validated'::"text", 'paused'::"text", 'rolled_back'::"text"])) AND ("traffic_percentage" = 0)))),
    CONSTRAINT "platform_release_rollouts_traffic_percentage_check" CHECK ((("traffic_percentage" >= 0) AND ("traffic_percentage" <= 100)))
);


ALTER TABLE "public"."platform_release_rollouts" OWNER TO "postgres";


COMMENT ON TABLE "public"."platform_release_rollouts" IS '@graphql({"description":"Internal release rollout state. Backend-only; managed through privileged control plane."})';



CREATE TABLE IF NOT EXISTS "public"."platform_security_alerts" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "source_audit_id" "uuid",
    "severity" "text" NOT NULL,
    "event_key" "text" NOT NULL,
    "actor_id" "uuid",
    "entity_type" "text",
    "entity_id" "uuid",
    "summary" "text" NOT NULL,
    "details" "jsonb" DEFAULT '{}'::"jsonb" NOT NULL,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "resolved_at" timestamp with time zone,
    "resolved_by" "uuid",
    "resolution_note" "text",
    "dedupe_key" "text",
    CONSTRAINT "platform_security_alerts_severity_check" CHECK (("severity" = ANY (ARRAY['high'::"text", 'critical'::"text"])))
);


ALTER TABLE "public"."platform_security_alerts" OWNER TO "postgres";


COMMENT ON TABLE "public"."platform_security_alerts" IS '@graphql({"description":"Internal high-risk administrator and platform security alerts. Service-role only; reviewed through God Mode control plane."})';



CREATE TABLE IF NOT EXISTS "public"."platform_settings" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "setting_key" "text" NOT NULL,
    "setting_value" "jsonb" NOT NULL,
    "description" "text",
    "is_public" boolean DEFAULT false,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "updated_at" timestamp with time zone DEFAULT "now"() NOT NULL
);


ALTER TABLE "public"."platform_settings" OWNER TO "postgres";


COMMENT ON TABLE "public"."platform_settings" IS '@graphql({"description":"Public settings surface. Only rows marked is_public are visible; provider credentials and worker secrets are not stored here.","max_rows":100})';



CREATE TABLE IF NOT EXISTS "public"."profiles" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "user_id" "uuid" NOT NULL,
    "email" "text",
    "full_name" "text",
    "display_name" "text",
    "avatar_url" "text",
    "bio" "text",
    "country" "text",
    "timezone" "text" DEFAULT 'UTC'::"text",
    "language" "text" DEFAULT 'en'::"text",
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "updated_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "kyc_status" "text" DEFAULT 'unverified'::"text" NOT NULL,
    "kyc_id_type" "text",
    "kyc_id_url" "text",
    "kyc_selfie_url" "text",
    "kyc_full_name" "text",
    "kyc_submitted_at" timestamp with time zone,
    "kyc_verified_at" timestamp with time zone,
    "company_name" "text",
    "preferred_currency" "text",
    "preferred_country" "text",
    "locale_code" "text",
    "preferred_locale" "text" DEFAULT 'en'::"text"
);


ALTER TABLE "public"."profiles" OWNER TO "postgres";


COMMENT ON TABLE "public"."profiles" IS 'pg_graphql classification: PUBLIC_OR_OWNER_DATA_REQUIRES_RLS_AND_COLUMN_GRANTS. Preserve row-level and column-level policies; do not grant broader access. ';



CREATE TABLE IF NOT EXISTS "public"."promo_banners" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "owner_id" "uuid",
    "placement" "text" DEFAULT 'home'::"text" NOT NULL,
    "title" "text" NOT NULL,
    "subtitle" "text",
    "image_url" "text" NOT NULL,
    "link_url" "text",
    "starts_at" timestamp with time zone,
    "ends_at" timestamp with time zone,
    "is_active" boolean DEFAULT true NOT NULL,
    "sort_order" integer DEFAULT 0 NOT NULL,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "status" "text" DEFAULT 'approved'::"text" NOT NULL,
    "screening_id" "uuid"
);


ALTER TABLE "public"."promo_banners" OWNER TO "postgres";


COMMENT ON TABLE "public"."promo_banners" IS '@graphql({"description":"Public active promotional banners. Ownership and scheduling visibility are enforced by row-level security.","max_rows":100})';



CREATE TABLE IF NOT EXISTS "public"."promo_codes" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "tenant_id" "uuid",
    "code" "text" NOT NULL,
    "discount_type" "text" DEFAULT 'percentage'::"text" NOT NULL,
    "discount_value" numeric DEFAULT 0 NOT NULL,
    "max_uses" integer,
    "current_uses" integer DEFAULT 0 NOT NULL,
    "valid_from" timestamp with time zone DEFAULT "now"(),
    "valid_until" timestamp with time zone,
    "screening_id" "uuid",
    "is_active" boolean DEFAULT true NOT NULL,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    CONSTRAINT "promo_codes_discount_type_check" CHECK (("discount_type" = ANY (ARRAY['percentage'::"text", 'fixed'::"text"])))
);


ALTER TABLE "public"."promo_codes" OWNER TO "postgres";


COMMENT ON TABLE "public"."promo_codes" IS 'pg_graphql classification: AUTHENTICATED_OWNER_OR_ADMIN_RLS_ONLY. Preserve row-level and column-level policies; do not grant broader access. ';



CREATE OR REPLACE VIEW "public"."public_content_catalog" WITH ("security_invoker"='true', "security_barrier"='true') AS
 SELECT "id",
    "title",
    "description",
    "type",
    "poster_url",
    "trailer_url",
    "duration",
    "release_date",
    "genres",
    "created_at"
   FROM "public"."content"
  WHERE ("status" = 'published'::"public"."content_status");


ALTER VIEW "public"."public_content_catalog" OWNER TO "postgres";


COMMENT ON VIEW "public"."public_content_catalog" IS '@graphql({"description":"Read-only published content catalogue; security-invoker semantics preserve underlying content RLS.","max_rows":50})';



CREATE TABLE IF NOT EXISTS "public"."screenings" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "tenant_id" "uuid" NOT NULL,
    "content_id" "uuid" NOT NULL,
    "title" "text" NOT NULL,
    "description" "text",
    "slug" "text" NOT NULL,
    "poster_url" "text",
    "banner_url" "text",
    "trailer_url" "text",
    "release_date" timestamp with time zone,
    "screening_date" timestamp with time zone,
    "duration" integer,
    "location_pricing" "jsonb" DEFAULT '{"nigeria": 5000, "international": 15}'::"jsonb" NOT NULL,
    "status" "text" DEFAULT 'draft'::"text" NOT NULL,
    "metadata" "jsonb" DEFAULT '{}'::"jsonb",
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "updated_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "cast_crew" "jsonb" DEFAULT '[]'::"jsonb",
    "gallery_images" "text"[] DEFAULT '{}'::"text"[],
    "age_rating" "text",
    "star_rating" numeric DEFAULT 0,
    "review_count" integer DEFAULT 0,
    "allowed_countries" "text"[],
    "blocked_countries" "text"[],
    "refund_policy" "text",
    "max_streams_per_ticket" integer DEFAULT 5 NOT NULL,
    "max_concurrent_streams" integer DEFAULT 1 NOT NULL,
    "event_type" "text" DEFAULT 'film'::"text" NOT NULL,
    "lifecycle" "text" DEFAULT 'upcoming'::"text" NOT NULL,
    "replay_price_ngn" numeric,
    "replay_price_usd" numeric,
    "replay_access_hours" integer DEFAULT 48 NOT NULL,
    "cancelled_at" timestamp with time zone,
    "live_price_ngn" numeric(12,2),
    "live_price_usd" numeric(12,2),
    "live_recording_status" "text" DEFAULT 'not_started'::"text" NOT NULL,
    "live_provider_asset_id" "text",
    "live_started_at" timestamp with time zone,
    "live_ended_at" timestamp with time zone,
    "live_replay_ready_at" timestamp with time zone,
    "access_model" "text" DEFAULT 'TICKETED'::"text" NOT NULL,
    "auto_convert_to_vod" boolean DEFAULT true NOT NULL,
    "replay_access_model" "text" DEFAULT 'INCLUDED_WITH_TICKET'::"text" NOT NULL,
    "base_price" numeric,
    "base_currency" "text",
    "replay_base_price" numeric,
    "sales_open_at" timestamp with time zone,
    "sales_close_at" timestamp with time zone,
    "early_bird_price" numeric,
    "early_bird_currency" "text",
    "early_bird_ends_at" timestamp with time zone,
    "early_bird_capacity" integer,
    "event_visibility" "text" DEFAULT 'public'::"text" NOT NULL,
    "invite_only" boolean DEFAULT false NOT NULL,
    "release_access_at" timestamp with time zone,
    "settlement_hold_hours" integer DEFAULT 48 NOT NULL,
    "settlement_delivery_required" boolean DEFAULT true NOT NULL,
    "event_timezone" "text" DEFAULT 'UTC'::"text" NOT NULL,
    "presale_enabled" boolean DEFAULT true NOT NULL,
    "price_amount" numeric(20,6),
    "price_currency" "text",
    "replay_price_amount" numeric(20,6),
    "replay_price_currency" "text",
    "territory_allowlist" "text"[] DEFAULT '{}'::"text"[] NOT NULL,
    "territory_blocklist" "text"[] DEFAULT '{}'::"text"[] NOT NULL,
    CONSTRAINT "screenings_access_model_check" CHECK (("access_model" = ANY (ARRAY['FREE'::"text", 'TICKETED'::"text"]))),
    CONSTRAINT "screenings_base_currency_iso" CHECK ((("base_currency" IS NULL) OR ("base_currency" ~ '^[A-Z]{3}$'::"text"))),
    CONSTRAINT "screenings_base_price_nonnegative" CHECK ((("base_price" IS NULL) OR ("base_price" >= (0)::numeric))),
    CONSTRAINT "screenings_creator_price_currency_check" CHECK (((("price_amount" IS NULL) AND ("price_currency" IS NULL)) OR (("price_amount" >= (0)::numeric) AND ("price_currency" ~ '^[A-Z]{3}$'::"text")))),
    CONSTRAINT "screenings_creator_prices_nonnegative" CHECK (((COALESCE("live_price_ngn", (0)::numeric) >= (0)::numeric) AND (COALESCE("live_price_usd", (0)::numeric) >= (0)::numeric) AND (COALESCE("replay_price_ngn", (0)::numeric) >= (0)::numeric) AND (COALESCE("replay_price_usd", (0)::numeric) >= (0)::numeric))),
    CONSTRAINT "screenings_early_bird_valid" CHECK (((("early_bird_price" IS NULL) OR ("early_bird_price" >= (0)::numeric)) AND (("early_bird_capacity" IS NULL) OR ("early_bird_capacity" > 0)) AND (("early_bird_currency" IS NULL) OR ("early_bird_currency" ~ '^[A-Z]{3}$'::"text")) AND (("settlement_hold_hours" >= 24) AND ("settlement_hold_hours" <= 72)))),
    CONSTRAINT "screenings_event_visibility_valid" CHECK (("event_visibility" = ANY (ARRAY['public'::"text", 'unlisted'::"text", 'private'::"text", 'invite_only'::"text"]))),
    CONSTRAINT "screenings_live_price_ngn_nonnegative" CHECK ((("live_price_ngn" IS NULL) OR ("live_price_ngn" >= (0)::numeric))),
    CONSTRAINT "screenings_live_price_usd_nonnegative" CHECK ((("live_price_usd" IS NULL) OR ("live_price_usd" >= (0)::numeric))),
    CONSTRAINT "screenings_live_recording_status_check" CHECK (("live_recording_status" = ANY (ARRAY['not_started'::"text", 'recording'::"text", 'processing'::"text", 'ready'::"text", 'failed'::"text"]))),
    CONSTRAINT "screenings_replay_access_model_check" CHECK (("replay_access_model" = ANY (ARRAY['INCLUDED_WITH_TICKET'::"text", 'SEPARATE_PRICE'::"text", 'FREE_REPLAY'::"text"]))),
    CONSTRAINT "screenings_replay_base_price_nonnegative" CHECK ((("replay_base_price" IS NULL) OR ("replay_base_price" >= (0)::numeric))),
    CONSTRAINT "screenings_replay_price_currency_check" CHECK (((("replay_price_amount" IS NULL) AND ("replay_price_currency" IS NULL)) OR (("replay_price_amount" >= (0)::numeric) AND ("replay_price_currency" ~ '^[A-Z]{3}$'::"text")))),
    CONSTRAINT "screenings_replay_price_ngn_nonnegative" CHECK ((("replay_price_ngn" IS NULL) OR ("replay_price_ngn" >= (0)::numeric))),
    CONSTRAINT "screenings_replay_price_usd_nonnegative" CHECK ((("replay_price_usd" IS NULL) OR ("replay_price_usd" >= (0)::numeric)))
);


ALTER TABLE "public"."screenings" OWNER TO "postgres";


COMMENT ON TABLE "public"."screenings" IS 'pg_graphql classification: PUBLIC_OR_OWNER_DATA_REQUIRES_RLS_AND_COLUMN_GRANTS. Preserve row-level and column-level policies; do not grant broader access. ';



COMMENT ON COLUMN "public"."screenings"."price_currency" IS 'Immutable creator base currency snapshot for this screening price; regional legacy columns remain compatibility projections.';



CREATE OR REPLACE VIEW "public"."public_screenings_catalog" WITH ("security_invoker"='true', "security_barrier"='true') AS
 SELECT "id",
    "content_id",
    "title",
    "slug",
    "description",
    "poster_url",
    "banner_url",
    "trailer_url",
    "release_date",
    "screening_date",
    "duration",
    "location_pricing",
    "status",
    "event_type",
    "lifecycle",
    "live_price_ngn",
    "live_price_usd",
    "live_recording_status",
    "live_started_at",
    "live_ended_at",
    "live_replay_ready_at",
    "replay_price_ngn",
    "replay_price_usd",
    "replay_access_hours",
    "refund_policy",
    "cast_crew",
    "gallery_images",
    "age_rating",
    "star_rating",
    "review_count",
    "allowed_countries",
    "blocked_countries",
    "cancelled_at",
    "created_at",
    "updated_at",
    "base_price",
    "base_currency",
    "early_bird_price",
    "early_bird_currency",
    "early_bird_ends_at",
    "early_bird_capacity",
    "release_access_at",
    "event_timezone",
    "presale_enabled",
    "sales_open_at",
    "sales_close_at",
    "replay_base_price",
    "access_model",
    "replay_access_model",
    "event_visibility",
    "invite_only"
   FROM "public"."screenings"
  WHERE (("status" = 'published'::"text") AND (COALESCE("event_visibility", 'public'::"text") = ANY (ARRAY['public'::"text", 'unlisted'::"text"])) AND (COALESCE("invite_only", false) = false));


ALTER VIEW "public"."public_screenings_catalog" OWNER TO "postgres";


COMMENT ON VIEW "public"."public_screenings_catalog" IS '@graphql({"description":"Read-only public and unlisted screening catalogue; security-invoker semantics preserve underlying screening RLS.","max_rows":50})';



CREATE TABLE IF NOT EXISTS "public"."revenue_splits" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "tenant_id" "uuid",
    "content_id" "uuid",
    "platform_share" numeric(5,2) DEFAULT 20.00 NOT NULL,
    "licensee_share" numeric(5,2) DEFAULT 30.00 NOT NULL,
    "creator_share" numeric(5,2) DEFAULT 50.00 NOT NULL,
    "is_default" boolean DEFAULT false,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "updated_at" timestamp with time zone DEFAULT "now"() NOT NULL
);


ALTER TABLE "public"."revenue_splits" OWNER TO "postgres";


COMMENT ON TABLE "public"."revenue_splits" IS 'pg_graphql classification: AUTHENTICATED_OWNER_OR_ADMIN_RLS_ONLY. Preserve row-level and column-level policies; do not grant broader access. ';



CREATE TABLE IF NOT EXISTS "public"."screening_chat_messages" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "screening_id" "uuid" NOT NULL,
    "user_id" "uuid" NOT NULL,
    "body" "text" NOT NULL,
    "is_pinned" boolean DEFAULT false NOT NULL,
    "is_hidden" boolean DEFAULT false NOT NULL,
    "moderated_by" "uuid",
    "moderated_at" timestamp with time zone,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "updated_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    CONSTRAINT "screening_chat_messages_body_check" CHECK ((("char_length"("btrim"("body")) >= 1) AND ("char_length"("btrim"("body")) <= 2000)))
);


ALTER TABLE "public"."screening_chat_messages" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."screening_comments" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "screening_id" "uuid" NOT NULL,
    "nickname" "text" NOT NULL,
    "email" "text",
    "comment" "text" NOT NULL,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL
);


ALTER TABLE "public"."screening_comments" OWNER TO "postgres";


COMMENT ON TABLE "public"."screening_comments" IS 'Public discussion surface. Email is intentionally not selectable; row visibility and inserts are restricted to published public screenings or verified creator/invite/ticket access.';



CREATE TABLE IF NOT EXISTS "public"."screening_notifications" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "screening_id" "uuid" NOT NULL,
    "email" "text" NOT NULL,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL
);


ALTER TABLE "public"."screening_notifications" OWNER TO "postgres";


COMMENT ON TABLE "public"."screening_notifications" IS 'pg_graphql classification: AUTHENTICATED_OWNER_OR_ADMIN_RLS_ONLY. Preserve row-level and column-level policies; do not grant broader access. ';



CREATE TABLE IF NOT EXISTS "public"."screening_playback_sessions" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "tenant_id" "uuid" NOT NULL,
    "screening_id" "uuid" NOT NULL,
    "ticket_id" "uuid" NOT NULL,
    "user_id" "uuid" NOT NULL,
    "session_token_hash" "text" NOT NULL,
    "country_code" "text",
    "started_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "last_seen_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "expires_at" timestamp with time zone NOT NULL,
    "revoked_at" timestamp with time zone
);


ALTER TABLE "public"."screening_playback_sessions" OWNER TO "postgres";


COMMENT ON TABLE "public"."screening_playback_sessions" IS 'Data API classification: INTERNAL_SERVICE_ROLE_ONLY. RLS is enabled; no end-user policies or grants. Internal operational data. No anon/authenticated Data API access; service_role only. RLS enabled with deny-by-default policies.';



CREATE TABLE IF NOT EXISTS "public"."screening_poll_options" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "poll_id" "uuid" NOT NULL,
    "label" "text" NOT NULL,
    "position" integer NOT NULL,
    CONSTRAINT "screening_poll_options_label_check" CHECK ((("char_length"("btrim"("label")) >= 1) AND ("char_length"("btrim"("label")) <= 200))),
    CONSTRAINT "screening_poll_options_position_check" CHECK (("position" >= 0))
);


ALTER TABLE "public"."screening_poll_options" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."screening_poll_votes" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "poll_id" "uuid" NOT NULL,
    "option_id" "uuid" NOT NULL,
    "user_id" "uuid" NOT NULL,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL
);


ALTER TABLE "public"."screening_poll_votes" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."screening_polls" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "screening_id" "uuid" NOT NULL,
    "created_by" "uuid" NOT NULL,
    "question" "text" NOT NULL,
    "is_active" boolean DEFAULT true NOT NULL,
    "closes_at" timestamp with time zone,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    CONSTRAINT "screening_polls_question_check" CHECK ((("char_length"("btrim"("question")) >= 1) AND ("char_length"("btrim"("question")) <= 500)))
);


ALTER TABLE "public"."screening_polls" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."screening_seat_reservations" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "screening_id" "uuid" NOT NULL,
    "seat_id" "uuid" NOT NULL,
    "screening_ticket_id" "uuid",
    "ticket_id" "uuid",
    "guest_payment_order_id" "uuid",
    "live_payment_order_id" "uuid",
    "user_id" "uuid",
    "status" "text" DEFAULT 'held'::"text" NOT NULL,
    "hold_expires_at" timestamp with time zone,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "updated_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    CONSTRAINT "screening_seat_reservations_check" CHECK (("num_nonnulls"("screening_ticket_id", "ticket_id", "guest_payment_order_id", "live_payment_order_id") = 1)),
    CONSTRAINT "screening_seat_reservations_status_check" CHECK (("status" = ANY (ARRAY['held'::"text", 'confirmed'::"text", 'released'::"text", 'expired'::"text", 'cancelled'::"text"])))
);


ALTER TABLE "public"."screening_seat_reservations" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."screening_seats" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "screening_id" "uuid" NOT NULL,
    "section" "text" DEFAULT 'General'::"text" NOT NULL,
    "row_label" "text",
    "seat_label" "text" NOT NULL,
    "position_x" numeric,
    "position_y" numeric,
    "price_tier" "text",
    "is_enabled" boolean DEFAULT true NOT NULL,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL
);


ALTER TABLE "public"."screening_seats" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."screening_tickets" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "tenant_id" "uuid" NOT NULL,
    "screening_id" "uuid" NOT NULL,
    "user_id" "uuid",
    "email" "text" NOT NULL,
    "ticket_code" "text" NOT NULL,
    "location" "text" NOT NULL,
    "price" numeric NOT NULL,
    "currency" "text" DEFAULT 'NGN'::"text",
    "addons" "jsonb" DEFAULT '{}'::"jsonb",
    "payment_status" "text" DEFAULT 'pending'::"text" NOT NULL,
    "payment_method" "text",
    "payment_reference" "text",
    "watch_url" "text",
    "watch_code" "text" NOT NULL,
    "is_used" boolean DEFAULT false,
    "used_at" timestamp with time zone,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "expires_at" timestamp with time zone DEFAULT ("now"() + '90 days'::interval) NOT NULL,
    "stream_count" integer DEFAULT 0 NOT NULL,
    "active_session_token" "text",
    "active_session_started_at" timestamp with time zone,
    "last_ip" "text",
    "last_country" "text",
    "refunded_at" timestamp with time zone,
    "refund_reason" "text",
    "reminder_24h_sent_at" timestamp with time zone,
    "reminder_1h_sent_at" timestamp with time zone,
    "gift_from" "text",
    "gift_message" "text",
    "display_currency" "text",
    "display_amount" numeric,
    "ticket_kind" "text" DEFAULT 'live'::"text" NOT NULL,
    "access_hours" integer,
    "first_played_at" timestamp with time zone,
    "active_session_expires_at" timestamp with time zone,
    "original_currency" "text",
    "creator_base_currency" "text",
    "platform_base_currency" "text",
    "settlement_currency" "text",
    "payout_currency" "text",
    "fx_rate" numeric(30,14),
    "fx_provider" "text",
    "fx_timestamp" timestamp with time zone
);


ALTER TABLE "public"."screening_tickets" OWNER TO "postgres";


COMMENT ON TABLE "public"."screening_tickets" IS 'pg_graphql classification: AUTHENTICATED_OWNER_OR_ADMIN_RLS_ONLY. Preserve row-level and column-level policies; do not grant broader access. ';



CREATE TABLE IF NOT EXISTS "public"."service_provider_bindings" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "capability" "text" NOT NULL,
    "provider_key" "text" NOT NULL,
    "enabled" boolean DEFAULT false NOT NULL,
    "is_live" boolean DEFAULT false NOT NULL,
    "base_url" "text",
    "endpoints" "jsonb" DEFAULT '{}'::"jsonb" NOT NULL,
    "settings" "jsonb" DEFAULT '{}'::"jsonb" NOT NULL,
    "credential_secret_ref" "uuid",
    "webhook_secret_ref" "uuid",
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "updated_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "updated_by" "uuid",
    "removed_at" timestamp with time zone,
    "priority" integer DEFAULT 100 NOT NULL,
    "test_credential_secret_ref" "uuid",
    "live_credential_secret_ref" "uuid",
    "test_webhook_secret_ref" "uuid",
    "live_webhook_secret_ref" "uuid",
    "health_status" "text" DEFAULT 'unknown'::"text" NOT NULL,
    "health_checked_at" timestamp with time zone,
    "health_error" "text",
    CONSTRAINT "service_provider_bindings_base_url_check" CHECK ((("base_url" IS NULL) OR (("base_url" ~ '^https://'::"text") AND ("base_url" !~* '^https://[^/]*@'::"text")))),
    CONSTRAINT "service_provider_bindings_capability_check" CHECK (("capability" = ANY (ARRAY['payments'::"text", 'identity'::"text", 'bank_verification'::"text", 'video_delivery'::"text", 'email'::"text", 'live_streaming'::"text", 'fx_rates'::"text", 'storage'::"text", 'cdn'::"text", 'drm'::"text", 'sms'::"text", 'push'::"text", 'geolocation'::"text", 'analytics'::"text", 'ai_text'::"text", 'ai_moderation'::"text", 'ai_embeddings'::"text"]))),
    CONSTRAINT "service_provider_bindings_endpoints_check" CHECK (("jsonb_typeof"("endpoints") = 'object'::"text")),
    CONSTRAINT "service_provider_bindings_health_status_check" CHECK (("health_status" = ANY (ARRAY['unknown'::"text", 'healthy'::"text", 'unhealthy'::"text"]))),
    CONSTRAINT "service_provider_bindings_provider_key_check" CHECK (("provider_key" ~ '^[a-z][a-z0-9_-]{1,63}$'::"text")),
    CONSTRAINT "service_provider_bindings_settings_check" CHECK (("jsonb_typeof"("settings") = 'object'::"text"))
);


ALTER TABLE "public"."service_provider_bindings" OWNER TO "postgres";


COMMENT ON TABLE "public"."service_provider_bindings" IS '@graphql({"description":"Internal Vault-backed provider registry. Backend-only; never grant Data API or GraphQL access."})';



CREATE TABLE IF NOT EXISTS "public"."service_provider_secret_versions" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "capability" "text" NOT NULL,
    "provider_key" "text" NOT NULL,
    "secret_kind" "text" NOT NULL,
    "version" integer NOT NULL,
    "secret_ref" "uuid" NOT NULL,
    "created_by" "uuid",
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "retired_at" timestamp with time zone,
    CONSTRAINT "service_provider_secret_versions_secret_kind_check" CHECK (("secret_kind" = ANY (ARRAY['test_credential'::"text", 'live_credential'::"text", 'test_webhook'::"text", 'live_webhook'::"text"]))),
    CONSTRAINT "service_provider_secret_versions_version_check" CHECK (("version" > 0))
);


ALTER TABLE "public"."service_provider_secret_versions" OWNER TO "postgres";


COMMENT ON TABLE "public"."service_provider_secret_versions" IS '@graphql({"description":"Internal Vault secret version metadata. Backend-only; contains no plaintext secrets."})';



CREATE TABLE IF NOT EXISTS "public"."stream_configs" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "user_id" "uuid" NOT NULL,
    "screening_id" "uuid",
    "provider" "text" DEFAULT 'rtmp'::"text" NOT NULL,
    "ingest_url" "text",
    "stream_key" "text",
    "playback_url" "text",
    "simulcast_targets" "jsonb" DEFAULT '[]'::"jsonb" NOT NULL,
    "is_live" boolean DEFAULT false NOT NULL,
    "updated_at" timestamp with time zone DEFAULT "now"() NOT NULL
);


ALTER TABLE "public"."stream_configs" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."stream_provider_event_logs" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "provider_key" "text" NOT NULL,
    "provider_event_id" "text" NOT NULL,
    "event_type" "text" NOT NULL,
    "stream_id" "uuid",
    "received_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "processed_at" timestamp with time zone,
    "processing_error" "text",
    "payload" "jsonb" DEFAULT '{}'::"jsonb" NOT NULL
);


ALTER TABLE "public"."stream_provider_event_logs" OWNER TO "postgres";


COMMENT ON TABLE "public"."stream_provider_event_logs" IS 'Data API classification: INTERNAL_SERVICE_ROLE_ONLY. RLS is enabled; no end-user policies or grants. Internal operational data. No anon/authenticated Data API access; service_role only. RLS enabled with deny-by-default policies.';



CREATE TABLE IF NOT EXISTS "public"."studio_accounts" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "user_id" "uuid" NOT NULL,
    "tier" "text" DEFAULT 'creator'::"text" NOT NULL,
    "company_name" "text",
    "cac_number" "text",
    "tax_id" "text",
    "cac_doc_path" "text",
    "bank_name" "text",
    "bank_account_number" "text",
    "bank_account_name" "text",
    "rights_declared" boolean DEFAULT false NOT NULL,
    "seats" integer DEFAULT 1 NOT NULL,
    "status" "text" DEFAULT 'pending'::"text" NOT NULL,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "updated_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "review_notes" "text",
    "reviewed_by" "uuid",
    "reviewed_at" timestamp with time zone,
    "entity_type" "public"."creator_entity_type" DEFAULT 'INDIVIDUAL_CREATOR'::"public"."creator_entity_type" NOT NULL,
    "country_code" "text",
    "base_currency" "text",
    "verification_status" "public"."creator_verification_status" DEFAULT 'DRAFT'::"public"."creator_verification_status" NOT NULL,
    "rights_declaration" "jsonb" DEFAULT '{}'::"jsonb" NOT NULL,
    "tax_country" "text",
    "tax_secret_ref" "uuid",
    "tax_identifier_suffix" "text",
    "payout_bank_secret_ref" "uuid",
    "payout_bank_suffix" "text",
    "payout_bank_country" "text",
    "payout_bank_name" "text",
    "payout_account_name" "text",
    "verification_submitted_at" timestamp with time zone,
    "verification_reviewed_at" timestamp with time zone,
    "verification_reviewed_by" "uuid",
    "verification_reason" "text",
    CONSTRAINT "studio_accounts_base_currency_iso_check" CHECK ((("base_currency" IS NULL) OR ("base_currency" ~ '^[A-Z]{3}$'::"text"))),
    CONSTRAINT "studio_accounts_country_iso_check" CHECK ((("country_code" IS NULL) OR ("country_code" ~ '^[A-Z]{2}$'::"text"))),
    CONSTRAINT "studio_accounts_secret_suffix_check" CHECK (((("payout_bank_secret_ref" IS NULL) AND ("payout_bank_suffix" IS NULL)) OR (("payout_bank_secret_ref" IS NOT NULL) AND ("payout_bank_suffix" ~ '^[A-Za-z0-9]{4}$'::"text"))))
);


ALTER TABLE "public"."studio_accounts" OWNER TO "postgres";


COMMENT ON TABLE "public"."studio_accounts" IS '@graphql({"description":"Canonical creator/studio identity and verification state. Sensitive tax and payout values are Vault references only; private fields are not exposed to browser roles."})';



COMMENT ON COLUMN "public"."studio_accounts"."tax_secret_ref" IS 'Vault secret reference only. Raw tax identifiers are never stored in public columns.';



COMMENT ON COLUMN "public"."studio_accounts"."payout_bank_secret_ref" IS 'Vault secret reference only. Browser roles cannot decrypt or retrieve payout account numbers.';



CREATE TABLE IF NOT EXISTS "public"."studio_invitations" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "studio_account_id" "uuid" NOT NULL,
    "email" "text" NOT NULL,
    "invited_user_id" "uuid",
    "role" "text" NOT NULL,
    "token_hash" "text" NOT NULL,
    "invited_by" "uuid" NOT NULL,
    "expires_at" timestamp with time zone NOT NULL,
    "accepted_at" timestamp with time zone,
    "revoked_at" timestamp with time zone,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    CONSTRAINT "studio_invitations_email_check" CHECK ((("email" = "lower"("btrim"("email"))) AND ("email" ~ '^[^@[:space:]]+@[^@[:space:]]+\.[^@[:space:]]+$'::"text"))),
    CONSTRAINT "studio_invitations_role_check" CHECK (("role" = ANY (ARRAY['ADMIN'::"text", 'PRODUCER'::"text", 'BROADCASTER'::"text", 'FINANCE_VIEWER'::"text", 'MODERATOR'::"text"])))
);

ALTER TABLE ONLY "public"."studio_invitations" FORCE ROW LEVEL SECURITY;


ALTER TABLE "public"."studio_invitations" OWNER TO "postgres";


COMMENT ON TABLE "public"."studio_invitations" IS '@graphql({"description":"Private invitation tokens and email addresses. Backend-only; never exposed through GraphQL or the Data API."})';



CREATE TABLE IF NOT EXISTS "public"."studio_members" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "owner_id" "uuid" NOT NULL,
    "member_email" "text" NOT NULL,
    "member_user_id" "uuid",
    "role" "text" DEFAULT 'producer'::"text" NOT NULL,
    "status" "text" DEFAULT 'invited'::"text" NOT NULL,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    CONSTRAINT "studio_members_role_allowed" CHECK (("role" = ANY (ARRAY['producer'::"text", 'live_operator'::"text", 'accountant'::"text", 'viewer'::"text"]))),
    CONSTRAINT "studio_members_status_allowed" CHECK (("status" = ANY (ARRAY['invited'::"text", 'active'::"text", 'removed'::"text"])))
);


ALTER TABLE "public"."studio_members" OWNER TO "postgres";


COMMENT ON TABLE "public"."studio_members" IS 'pg_graphql classification: AUTHENTICATED_OWNER_OR_ADMIN_RLS_ONLY. Preserve row-level and column-level policies; do not grant broader access. ';



CREATE TABLE IF NOT EXISTS "public"."studio_memberships" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "studio_account_id" "uuid" NOT NULL,
    "user_id" "uuid" NOT NULL,
    "role" "text" NOT NULL,
    "invited_by" "uuid",
    "accepted_at" timestamp with time zone,
    "revoked_at" timestamp with time zone,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    CONSTRAINT "studio_memberships_role_check" CHECK (("role" = ANY (ARRAY['OWNER'::"text", 'ADMIN'::"text", 'PRODUCER'::"text", 'BROADCASTER'::"text", 'FINANCE_VIEWER'::"text", 'MODERATOR'::"text"])))
);

ALTER TABLE ONLY "public"."studio_memberships" FORCE ROW LEVEL SECURITY;


ALTER TABLE "public"."studio_memberships" OWNER TO "postgres";


COMMENT ON TABLE "public"."studio_memberships" IS '@graphql({"description":"Studio-scoped role membership. Self/admin membership read only; all writes use authenticated server workflows."})';



CREATE TABLE IF NOT EXISTS "public"."subscription_plans" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "tenant_id" "uuid",
    "name" "text" NOT NULL,
    "description" "text",
    "price" numeric(10,2) NOT NULL,
    "currency" "text" DEFAULT 'USD'::"text",
    "interval" "text" DEFAULT 'month'::"text",
    "features" "jsonb" DEFAULT '[]'::"jsonb",
    "is_active" boolean DEFAULT true,
    "sort_order" integer DEFAULT 0,
    "stripe_price_id" "text",
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "updated_at" timestamp with time zone DEFAULT "now"() NOT NULL
);


ALTER TABLE "public"."subscription_plans" OWNER TO "postgres";


COMMENT ON TABLE "public"."subscription_plans" IS '@graphql({"description":"Active public subscription plan catalogue. Purchase authorization and payment-provider selection are server-side.","max_rows":100})';



CREATE TABLE IF NOT EXISTS "public"."subscriptions" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "user_id" "uuid" NOT NULL,
    "plan_id" "uuid" NOT NULL,
    "tenant_id" "uuid",
    "status" "public"."subscription_status" DEFAULT 'active'::"public"."subscription_status" NOT NULL,
    "current_period_start" timestamp with time zone DEFAULT "now"() NOT NULL,
    "current_period_end" timestamp with time zone NOT NULL,
    "cancel_at" timestamp with time zone,
    "cancelled_at" timestamp with time zone,
    "stripe_subscription_id" "text",
    "metadata" "jsonb" DEFAULT '{}'::"jsonb",
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "updated_at" timestamp with time zone DEFAULT "now"() NOT NULL
);


ALTER TABLE "public"."subscriptions" OWNER TO "postgres";


COMMENT ON TABLE "public"."subscriptions" IS 'pg_graphql classification: AUTHENTICATED_OWNER_OR_ADMIN_RLS_ONLY. Preserve row-level and column-level policies; do not grant broader access. ';



CREATE TABLE IF NOT EXISTS "public"."support_agents" (
    "user_id" "uuid" NOT NULL,
    "display_name" "text",
    "department" "text" DEFAULT 'general'::"text" NOT NULL,
    "is_active" boolean DEFAULT true NOT NULL,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "updated_at" timestamp with time zone DEFAULT "now"() NOT NULL
);


ALTER TABLE "public"."support_agents" OWNER TO "postgres";


COMMENT ON TABLE "public"."support_agents" IS 'pg_graphql classification: AUTHENTICATED_OWNER_OR_ADMIN_RLS_ONLY. Preserve row-level and column-level policies; do not grant broader access. ';



CREATE TABLE IF NOT EXISTS "public"."support_messages" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "ticket_id" "uuid" NOT NULL,
    "sender_id" "uuid" NOT NULL,
    "body" "text" NOT NULL,
    "is_internal" boolean DEFAULT false NOT NULL,
    "attachment_paths" "text"[] DEFAULT '{}'::"text"[] NOT NULL,
    "read_at" timestamp with time zone,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    CONSTRAINT "support_messages_attachment_limit" CHECK (("cardinality"("attachment_paths") <= 5)),
    CONSTRAINT "support_messages_body_check" CHECK ((("char_length"("btrim"("body")) >= 1) AND ("char_length"("btrim"("body")) <= 12000)))
);

ALTER TABLE ONLY "public"."support_messages" REPLICA IDENTITY FULL;


ALTER TABLE "public"."support_messages" OWNER TO "postgres";


COMMENT ON TABLE "public"."support_messages" IS 'pg_graphql classification: AUTHENTICATED_OWNER_OR_ADMIN_RLS_ONLY. Preserve row-level and column-level policies; do not grant broader access. ';



CREATE TABLE IF NOT EXISTS "public"."support_operating_hours" (
    "id" smallint DEFAULT 1 NOT NULL,
    "timezone" "text" DEFAULT 'Africa/Lagos'::"text" NOT NULL,
    "weekly_schedule" "jsonb" DEFAULT '{"0": null, "1": {"open": "09:00", "close": "17:00"}, "2": {"open": "09:00", "close": "17:00"}, "3": {"open": "09:00", "close": "17:00"}, "4": {"open": "09:00", "close": "17:00"}, "5": {"open": "09:00", "close": "17:00"}, "6": null}'::"jsonb" NOT NULL,
    "holidays" "date"[] DEFAULT '{}'::"date"[] NOT NULL,
    "updated_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "updated_by" "uuid",
    CONSTRAINT "support_operating_hours_id_check" CHECK (("id" = 1))
);


ALTER TABLE "public"."support_operating_hours" OWNER TO "postgres";


COMMENT ON TABLE "public"."support_operating_hours" IS 'Single-row support operating-hours configuration. weekly_schedule keys use PostgreSQL DOW 0-6 and local HH:MM open/close values.';



CREATE TABLE IF NOT EXISTS "public"."support_sla_escalation_events" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "ticket_id" "uuid" NOT NULL,
    "breach_type" "text" NOT NULL,
    "due_at" timestamp with time zone NOT NULL,
    "escalated_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "previous_status" "text" NOT NULL,
    CONSTRAINT "support_sla_escalation_events_breach_type_check" CHECK (("breach_type" = ANY (ARRAY['first_response'::"text", 'resolution'::"text"])))
);


ALTER TABLE "public"."support_sla_escalation_events" OWNER TO "postgres";


COMMENT ON TABLE "public"."support_sla_escalation_events" IS 'Immutable-once-per-breach audit of automated support SLA escalations.';



CREATE TABLE IF NOT EXISTS "public"."support_sla_policies" (
    "priority" "text" NOT NULL,
    "first_response_minutes" integer NOT NULL,
    "resolution_minutes" integer NOT NULL,
    "is_active" boolean DEFAULT true NOT NULL,
    "updated_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    CONSTRAINT "support_sla_policies_first_response_minutes_check" CHECK ((("first_response_minutes" >= 5) AND ("first_response_minutes" <= 10080))),
    CONSTRAINT "support_sla_policies_priority_check" CHECK (("priority" = ANY (ARRAY['low'::"text", 'normal'::"text", 'high'::"text", 'urgent'::"text"]))),
    CONSTRAINT "support_sla_policies_resolution_minutes_check" CHECK ((("resolution_minutes" >= 15) AND ("resolution_minutes" <= 43200)))
);


ALTER TABLE "public"."support_sla_policies" OWNER TO "postgres";


COMMENT ON TABLE "public"."support_sla_policies" IS 'pg_graphql classification: AUTHENTICATED_OWNER_OR_ADMIN_RLS_ONLY. Preserve row-level and column-level policies; do not grant broader access. ';



CREATE TABLE IF NOT EXISTS "public"."support_tickets" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "ticket_number" bigint NOT NULL,
    "user_id" "uuid" NOT NULL,
    "subject" "text" NOT NULL,
    "category" "text" NOT NULL,
    "priority" "text" DEFAULT 'normal'::"text" NOT NULL,
    "status" "text" DEFAULT 'open'::"text" NOT NULL,
    "description" "text" NOT NULL,
    "related_content_id" "uuid",
    "related_event_id" "uuid",
    "related_transaction_reference" "text",
    "assigned_agent_id" "uuid",
    "resolution" "text",
    "satisfaction_rating" smallint,
    "last_message_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "resolved_at" timestamp with time zone,
    "closed_at" timestamp with time zone,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "updated_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "department" "text" DEFAULT 'general'::"text" NOT NULL,
    "first_response_due_at" timestamp with time zone,
    "resolution_due_at" timestamp with time zone,
    "first_responded_at" timestamp with time zone,
    "escalated_at" timestamp with time zone,
    "channel" "text" DEFAULT 'ticket'::"text" NOT NULL,
    CONSTRAINT "support_tickets_category_check" CHECK (("category" = ANY (ARRAY['account'::"text", 'payments'::"text", 'wallet'::"text", 'tickets'::"text", 'playback'::"text", 'live_streaming'::"text", 'creator_studio'::"text", 'verification'::"text", 'copyright'::"text", 'technical'::"text", 'other'::"text"]))),
    CONSTRAINT "support_tickets_channel_check" CHECK (("channel" = ANY (ARRAY['ticket'::"text", 'live_chat'::"text"]))),
    CONSTRAINT "support_tickets_description_check" CHECK ((("char_length"("btrim"("description")) >= 10) AND ("char_length"("btrim"("description")) <= 10000))),
    CONSTRAINT "support_tickets_priority_check" CHECK (("priority" = ANY (ARRAY['low'::"text", 'normal'::"text", 'high'::"text", 'urgent'::"text"]))),
    CONSTRAINT "support_tickets_satisfaction_rating_check" CHECK ((("satisfaction_rating" >= 1) AND ("satisfaction_rating" <= 5))),
    CONSTRAINT "support_tickets_status_check" CHECK (("status" = ANY (ARRAY['open'::"text", 'awaiting_support'::"text", 'awaiting_user'::"text", 'in_progress'::"text", 'escalated'::"text", 'resolved'::"text", 'closed'::"text"]))),
    CONSTRAINT "support_tickets_subject_check" CHECK ((("char_length"("btrim"("subject")) >= 5) AND ("char_length"("btrim"("subject")) <= 180)))
);

ALTER TABLE ONLY "public"."support_tickets" REPLICA IDENTITY FULL;


ALTER TABLE "public"."support_tickets" OWNER TO "postgres";


COMMENT ON TABLE "public"."support_tickets" IS 'pg_graphql classification: AUTHENTICATED_OWNER_OR_ADMIN_RLS_ONLY. Preserve row-level and column-level policies; do not grant broader access. ';



ALTER TABLE "public"."support_tickets" ALTER COLUMN "ticket_number" ADD GENERATED ALWAYS AS IDENTITY (
    SEQUENCE NAME "public"."support_tickets_ticket_number_seq"
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);



CREATE TABLE IF NOT EXISTS "public"."tenants" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "name" "text" NOT NULL,
    "slug" "text" NOT NULL,
    "type" "public"."tenant_type" DEFAULT 'licensee'::"public"."tenant_type" NOT NULL,
    "owner_id" "uuid",
    "logo_url" "text",
    "favicon_url" "text",
    "primary_color" "text" DEFAULT '#6366f1'::"text",
    "secondary_color" "text" DEFAULT '#8b5cf6'::"text",
    "custom_domain" "text",
    "settings" "jsonb" DEFAULT '{}'::"jsonb",
    "features" "jsonb" DEFAULT '{"ott": true, "live": true, "cinema": false, "shorts": false}'::"jsonb",
    "cdn_config" "jsonb" DEFAULT '{}'::"jsonb",
    "payment_config" "jsonb" DEFAULT '{}'::"jsonb",
    "is_active" boolean DEFAULT true,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "updated_at" timestamp with time zone DEFAULT "now"() NOT NULL
);


ALTER TABLE "public"."tenants" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."tickets" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "user_id" "uuid",
    "tenant_id" "uuid" NOT NULL,
    "content_id" "uuid",
    "stream_id" "uuid",
    "ticket_type" "public"."ticket_type" DEFAULT 'live'::"public"."ticket_type" NOT NULL,
    "ticket_code" "text" NOT NULL,
    "price" numeric(10,2) NOT NULL,
    "currency" "text" DEFAULT 'USD'::"text",
    "valid_from" timestamp with time zone NOT NULL,
    "valid_until" timestamp with time zone NOT NULL,
    "is_used" boolean DEFAULT false,
    "used_at" timestamp with time zone,
    "metadata" "jsonb" DEFAULT '{}'::"jsonb",
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "revoked_at" timestamp with time zone,
    "revocation_reason" "text",
    "guest_email" "text",
    "claim_token_hash" "text",
    "claimed_at" timestamp with time zone,
    "stream_count" integer DEFAULT 0 NOT NULL,
    "active_session_token" "text",
    "active_session_started_at" timestamp with time zone,
    "active_session_expires_at" timestamp with time zone,
    "original_currency" "text",
    "creator_base_currency" "text",
    "platform_base_currency" "text",
    "settlement_currency" "text",
    "payout_currency" "text",
    "fx_rate" numeric(30,14),
    "fx_provider" "text",
    "fx_timestamp" timestamp with time zone
);


ALTER TABLE "public"."tickets" OWNER TO "postgres";


COMMENT ON TABLE "public"."tickets" IS 'pg_graphql classification: AUTHENTICATED_OWNER_OR_ADMIN_RLS_ONLY. Preserve row-level and column-level policies; do not grant broader access. ';



CREATE TABLE IF NOT EXISTS "public"."user_roles" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "user_id" "uuid" NOT NULL,
    "role" "public"."app_role" DEFAULT 'viewer'::"public"."app_role" NOT NULL,
    "tenant_id" "uuid",
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "updated_at" timestamp with time zone DEFAULT "now"() NOT NULL
);


ALTER TABLE "public"."user_roles" OWNER TO "postgres";


COMMENT ON TABLE "public"."user_roles" IS 'pg_graphql classification: AUTHENTICATED_OWNER_OR_ADMIN_RLS_ONLY. Preserve row-level and column-level policies; do not grant broader access. ';



CREATE OR REPLACE VIEW "public"."user_ticket_entitlements" WITH ("security_invoker"='true') AS
 SELECT "st"."id" AS "entitlement_id",
    'screening'::"text" AS "source_type",
    COALESCE("st"."user_id",
        CASE
            WHEN ("lower"("st"."email") = "lower"(COALESCE(("auth"."jwt"() ->> 'email'::"text"), ''::"text"))) THEN "auth"."uid"()
            ELSE NULL::"uuid"
        END) AS "user_id",
    "st"."screening_id",
    NULL::"uuid" AS "stream_id",
    "st"."ticket_kind" AS "ticket_type",
    "st"."ticket_code",
    "st"."email",
    "st"."currency",
    "st"."price",
    "st"."payment_status",
    "st"."payment_reference",
    "st"."created_at" AS "purchased_at",
    "st"."expires_at" AS "valid_until",
    "st"."refunded_at" AS "revoked_at",
        CASE
            WHEN (("st"."refunded_at" IS NOT NULL) OR ("st"."payment_status" = 'refunded'::"text")) THEN 'refunded'::"text"
            WHEN ("st"."payment_status" <> 'completed'::"text") THEN 'pending'::"text"
            WHEN ("st"."expires_at" <= "now"()) THEN 'expired'::"text"
            ELSE 'active'::"text"
        END AS "entitlement_status",
    (("st"."payment_status" = 'completed'::"text") AND ("st"."refunded_at" IS NULL) AND ("st"."expires_at" > "now"())) AS "is_active"
   FROM "public"."screening_tickets" "st"
  WHERE (("st"."user_id" = "auth"."uid"()) OR ("lower"("st"."email") = "lower"(COALESCE(("auth"."jwt"() ->> 'email'::"text"), ''::"text"))))
UNION ALL
 SELECT "t"."id" AS "entitlement_id",
    'live'::"text" AS "source_type",
    "t"."user_id",
    (("t"."metadata" ->> 'screening_id'::"text"))::"uuid" AS "screening_id",
    "t"."stream_id",
    ("t"."ticket_type")::"text" AS "ticket_type",
    "t"."ticket_code",
    "t"."guest_email" AS "email",
    "t"."currency",
    "t"."price",
        CASE
            WHEN ("lpo"."status" = 'refunded'::"text") THEN 'refunded'::"text"
            WHEN ("t"."revoked_at" IS NOT NULL) THEN 'revoked'::"text"
            ELSE 'paid'::"text"
        END AS "payment_status",
    ("t"."metadata" ->> 'payment_reference'::"text") AS "payment_reference",
    "t"."created_at" AS "purchased_at",
    "t"."valid_until",
    "t"."revoked_at",
        CASE
            WHEN ("lpo"."status" = 'refunded'::"text") THEN 'refunded'::"text"
            WHEN ("t"."revoked_at" IS NOT NULL) THEN 'revoked'::"text"
            WHEN ("t"."valid_from" > "now"()) THEN 'pending'::"text"
            WHEN ("t"."valid_until" <= "now"()) THEN 'expired'::"text"
            ELSE 'active'::"text"
        END AS "entitlement_status",
    (("t"."revoked_at" IS NULL) AND (COALESCE("lpo"."status", 'paid'::"text") <> 'refunded'::"text") AND ("t"."valid_from" <= "now"()) AND ("t"."valid_until" > "now"())) AS "is_active"
   FROM ("public"."tickets" "t"
     LEFT JOIN "public"."live_payment_orders" "lpo" ON (("lpo"."provider_reference" = ("t"."metadata" ->> 'payment_reference'::"text"))))
  WHERE ("t"."user_id" = "auth"."uid"());


ALTER VIEW "public"."user_ticket_entitlements" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."wallet_ledger" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "user_id" "uuid" NOT NULL,
    "ticket_id" "uuid",
    "screening_id" "uuid",
    "gross" numeric DEFAULT 0 NOT NULL,
    "fee" numeric DEFAULT 0 NOT NULL,
    "net" numeric DEFAULT 0 NOT NULL,
    "currency" "text" DEFAULT 'NGN'::"text" NOT NULL,
    "kind" "text" DEFAULT 'sale'::"text" NOT NULL,
    "settles_at" timestamp with time zone DEFAULT ("now"() + '7 days'::interval) NOT NULL,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "event_contribution_id" "uuid",
    "original_currency" "text",
    "creator_base_currency" "text",
    "platform_base_currency" "text",
    "settlement_currency" "text",
    "payout_currency" "text",
    "fx_rate" numeric(30,14),
    "fx_provider" "text",
    "fx_timestamp" timestamp with time zone
);


ALTER TABLE "public"."wallet_ledger" OWNER TO "postgres";


COMMENT ON TABLE "public"."wallet_ledger" IS 'pg_graphql classification: AUTHENTICATED_OWNER_OR_ADMIN_RLS_ONLY. Preserve row-level and column-level policies; do not grant broader access. ';



CREATE TABLE IF NOT EXISTS "public"."wallet_topup_orders" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "user_id" "uuid" NOT NULL,
    "provider_key" "text" NOT NULL,
    "provider_reference" "text" NOT NULL,
    "provider_checkout_id" "text",
    "amount_minor" bigint NOT NULL,
    "amount_major" numeric NOT NULL,
    "currency" "text" NOT NULL,
    "provider_mode" "text" NOT NULL,
    "status" "text" DEFAULT 'pending'::"text" NOT NULL,
    "checkout_url" "text",
    "idempotency_key" "uuid" NOT NULL,
    "provider_transaction_id" "text",
    "paid_at" timestamp with time zone,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "updated_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    CONSTRAINT "wallet_topup_orders_amount_major_check" CHECK (("amount_major" > (0)::numeric)),
    CONSTRAINT "wallet_topup_orders_amount_minor_check" CHECK (("amount_minor" > 0)),
    CONSTRAINT "wallet_topup_orders_currency_check" CHECK (("currency" ~ '^[A-Z]{3}$'::"text")),
    CONSTRAINT "wallet_topup_orders_provider_mode_check" CHECK (("provider_mode" = ANY (ARRAY['live'::"text", 'test'::"text"]))),
    CONSTRAINT "wallet_topup_orders_status_check" CHECK (("status" = ANY (ARRAY['pending'::"text", 'paid'::"text", 'failed'::"text", 'refunded'::"text"])))
);


ALTER TABLE "public"."wallet_topup_orders" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."watch_history" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "user_id" "uuid",
    "content_id" "uuid",
    "tenant_id" "uuid",
    "watch_position" integer DEFAULT 0,
    "watch_duration" integer DEFAULT 0,
    "completed" boolean DEFAULT false,
    "last_watched_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "country" "text",
    "city" "text",
    "watch_duration_seconds" integer DEFAULT 0 NOT NULL,
    "session_id" "text",
    "screening_id" "uuid"
);


ALTER TABLE "public"."watch_history" OWNER TO "postgres";


COMMENT ON TABLE "public"."watch_history" IS 'pg_graphql classification: AUTHENTICATED_OWNER_OR_ADMIN_RLS_ONLY. Preserve row-level and column-level policies; do not grant broader access. ';



CREATE TABLE IF NOT EXISTS "public"."watch_party_participants" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "room_id" "uuid" NOT NULL,
    "user_id" "uuid" NOT NULL,
    "display_name" "text",
    "joined_at" timestamp with time zone DEFAULT "now"() NOT NULL
);


ALTER TABLE "public"."watch_party_participants" OWNER TO "postgres";


COMMENT ON TABLE "public"."watch_party_participants" IS 'pg_graphql classification: AUTHENTICATED_OWNER_OR_ADMIN_RLS_ONLY. Preserve row-level and column-level policies; do not grant broader access. ';



CREATE TABLE IF NOT EXISTS "public"."watch_party_rooms" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "screening_id" "uuid" NOT NULL,
    "host_user_id" "uuid" NOT NULL,
    "room_code" "text" NOT NULL,
    "name" "text",
    "current_position" numeric DEFAULT 0 NOT NULL,
    "is_playing" boolean DEFAULT false NOT NULL,
    "last_event_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "updated_at" timestamp with time zone DEFAULT "now"() NOT NULL
);


ALTER TABLE "public"."watch_party_rooms" OWNER TO "postgres";


COMMENT ON TABLE "public"."watch_party_rooms" IS 'pg_graphql classification: AUTHENTICATED_OWNER_OR_ADMIN_RLS_ONLY. Preserve row-level and column-level policies; do not grant broader access. ';



CREATE TABLE IF NOT EXISTS "public"."watchlists" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "user_id" "uuid" NOT NULL,
    "content_id" "uuid" NOT NULL,
    "tenant_id" "uuid",
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL
);


ALTER TABLE "public"."watchlists" OWNER TO "postgres";


COMMENT ON TABLE "public"."watchlists" IS 'pg_graphql classification: AUTHENTICATED_OWNER_OR_ADMIN_RLS_ONLY. Preserve row-level and column-level policies; do not grant broader access. ';



CREATE TABLE IF NOT EXISTS "public"."withdrawal_requests" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "user_id" "uuid" NOT NULL,
    "amount" numeric NOT NULL,
    "currency" "text" DEFAULT 'NGN'::"text" NOT NULL,
    "bank_name" "text" NOT NULL,
    "account_number" "text" NOT NULL,
    "account_name" "text" NOT NULL,
    "status" "text" DEFAULT 'pending'::"text" NOT NULL,
    "admin_note" "text",
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "updated_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "bank_country" "text",
    "original_currency" "text",
    "creator_base_currency" "text",
    "platform_base_currency" "text",
    "settlement_currency" "text",
    "payout_currency" "text",
    "fx_rate" numeric(30,14),
    "fx_provider" "text",
    "fx_timestamp" timestamp with time zone,
    "approved_at" timestamp with time zone,
    "approved_by" "uuid",
    "rejected_at" timestamp with time zone,
    "rejected_by" "uuid",
    "processing_at" timestamp with time zone,
    "processing_by" "uuid",
    "payout_reference" "text",
    "payout_provider_key" "text",
    "paid_at" timestamp with time zone,
    "failure_reason" "text",
    "account_secret_ref" "uuid" NOT NULL,
    CONSTRAINT "withdrawal_account_number_masked_check" CHECK (("account_number" ~ '^\\*{4}[A-Za-z0-9]{4}$'::"text"))
);


ALTER TABLE "public"."withdrawal_requests" OWNER TO "postgres";


COMMENT ON TABLE "public"."withdrawal_requests" IS 'Financial OS withdrawal request records. Bank account numbers are server-only and are never exposed through PostgREST/GraphQL; all admin transitions are performed through privileged audited Edge Functions.';



COMMENT ON COLUMN "public"."withdrawal_requests"."account_number" IS 'Masked suffix only; full bank details are mandatory Vault secrets referenced by account_secret_ref.';



ALTER TABLE ONLY "public"."analytics_events"
    ADD CONSTRAINT "analytics_events_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."audit_logs"
    ADD CONSTRAINT "audit_logs_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."business_verifications"
    ADD CONSTRAINT "business_verifications_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."channels"
    ADD CONSTRAINT "channels_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."channels"
    ADD CONSTRAINT "channels_tenant_id_slug_key" UNIQUE ("tenant_id", "slug");



ALTER TABLE ONLY "public"."content"
    ADD CONSTRAINT "content_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."content_rights_declarations"
    ADD CONSTRAINT "content_rights_declarations_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."content"
    ADD CONSTRAINT "content_tenant_id_slug_key" UNIQUE ("tenant_id", "slug");



ALTER TABLE ONLY "public"."country_currency_rules"
    ADD CONSTRAINT "country_currency_rules_pkey" PRIMARY KEY ("country_code");



ALTER TABLE ONLY "public"."creator_content_lifecycle_audit"
    ADD CONSTRAINT "creator_content_lifecycle_audit_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."creator_gift_catalog"
    ADD CONSTRAINT "creator_gift_catalog_key_currency_unique" UNIQUE ("gift_key", "currency");



ALTER TABLE ONLY "public"."creator_gift_catalog"
    ADD CONSTRAINT "creator_gift_catalog_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."creator_verification_audit"
    ADD CONSTRAINT "creator_verification_audit_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."creator_verification_cases"
    ADD CONSTRAINT "creator_verification_cases_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."email_provider_configs"
    ADD CONSTRAINT "email_provider_configs_pkey" PRIMARY KEY ("provider");



ALTER TABLE ONLY "public"."event_access_invites"
    ADD CONSTRAINT "event_access_invites_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."event_access_invites"
    ADD CONSTRAINT "event_access_invites_token_hash_key" UNIQUE ("token_hash");



ALTER TABLE ONLY "public"."event_contributions"
    ADD CONSTRAINT "event_contributions_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."event_contributions"
    ADD CONSTRAINT "event_contributions_provider_reference_key" UNIQUE ("provider_reference");



ALTER TABLE ONLY "public"."event_early_bird_reservations"
    ADD CONSTRAINT "event_early_bird_reservations_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."event_early_bird_reservations"
    ADD CONSTRAINT "event_early_bird_reservations_provider_reference_key" UNIQUE ("provider_reference");



ALTER TABLE ONLY "public"."event_notification_outbox"
    ADD CONSTRAINT "event_notification_outbox_idempotency_key_key" UNIQUE ("idempotency_key");



ALTER TABLE ONLY "public"."event_notification_outbox"
    ADD CONSTRAINT "event_notification_outbox_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."event_settlement_holds"
    ADD CONSTRAINT "event_settlement_holds_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."event_settlement_holds"
    ADD CONSTRAINT "event_settlement_holds_source_type_source_id_key" UNIQUE ("source_type", "source_id");



ALTER TABLE ONLY "public"."event_waitlist"
    ADD CONSTRAINT "event_waitlist_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."event_waitlist"
    ADD CONSTRAINT "event_waitlist_screening_id_email_key" UNIQUE ("screening_id", "email");



ALTER TABLE ONLY "public"."fan_blasts"
    ADD CONSTRAINT "fan_blasts_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."feature_flags"
    ADD CONSTRAINT "feature_flags_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."feature_flags"
    ADD CONSTRAINT "feature_flags_tenant_id_feature_key_key" UNIQUE ("tenant_id", "feature_key");



ALTER TABLE ONLY "public"."filmmaker_submissions"
    ADD CONSTRAINT "filmmaker_submissions_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."guest_payment_orders"
    ADD CONSTRAINT "guest_payment_orders_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."guest_payment_orders"
    ADD CONSTRAINT "guest_payment_orders_provider_reference_key" UNIQUE ("provider_reference");



ALTER TABLE ONLY "public"."guest_payment_orders"
    ADD CONSTRAINT "guest_payment_orders_ticket_id_key" UNIQUE ("ticket_id");



ALTER TABLE ONLY "public"."identity_verifications"
    ADD CONSTRAINT "identity_verifications_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."knowledgebase_articles"
    ADD CONSTRAINT "knowledgebase_articles_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."knowledgebase_articles"
    ADD CONSTRAINT "knowledgebase_articles_slug_key" UNIQUE ("slug");



ALTER TABLE ONLY "public"."knowledgebase_categories"
    ADD CONSTRAINT "knowledgebase_categories_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."knowledgebase_categories"
    ADD CONSTRAINT "knowledgebase_categories_slug_key" UNIQUE ("slug");



ALTER TABLE ONLY "public"."live_payment_orders"
    ADD CONSTRAINT "live_payment_orders_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."live_payment_orders"
    ADD CONSTRAINT "live_payment_orders_provider_reference_key" UNIQUE ("provider_reference");



ALTER TABLE ONLY "public"."live_reactions"
    ADD CONSTRAINT "live_reactions_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."live_streams"
    ADD CONSTRAINT "live_streams_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."live_streams"
    ADD CONSTRAINT "live_streams_stream_key_key" UNIQUE ("stream_key");



ALTER TABLE ONLY "public"."loyalty_points"
    ADD CONSTRAINT "loyalty_points_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."media_processing_jobs"
    ADD CONSTRAINT "media_processing_jobs_idempotency_key_key" UNIQUE ("idempotency_key");



ALTER TABLE ONLY "public"."media_processing_jobs"
    ADD CONSTRAINT "media_processing_jobs_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."media_upload_sessions"
    ADD CONSTRAINT "media_upload_sessions_object_path_key" UNIQUE ("object_path");



ALTER TABLE ONLY "public"."media_upload_sessions"
    ADD CONSTRAINT "media_upload_sessions_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."payment_gateways"
    ADD CONSTRAINT "payment_gateways_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."payment_gateways"
    ADD CONSTRAINT "payment_gateways_tenant_id_gateway_name_key" UNIQUE ("tenant_id", "gateway_name");



ALTER TABLE ONLY "public"."payment_provider_configs"
    ADD CONSTRAINT "payment_provider_configs_pkey" PRIMARY KEY ("provider");



ALTER TABLE ONLY "public"."payment_refunds"
    ADD CONSTRAINT "payment_refunds_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."payments"
    ADD CONSTRAINT "payments_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."personal_wallet_accounts"
    ADD CONSTRAINT "personal_wallet_accounts_pkey" PRIMARY KEY ("user_id", "currency");



ALTER TABLE ONLY "public"."personal_wallet_ledger"
    ADD CONSTRAINT "personal_wallet_ledger_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."personal_wallet_ledger"
    ADD CONSTRAINT "personal_wallet_ledger_user_idempotency_unique" UNIQUE ("user_id", "idempotency_key");



ALTER TABLE ONLY "public"."platform_ai_policies"
    ADD CONSTRAINT "platform_ai_policies_pkey" PRIMARY KEY ("workflow_key");



ALTER TABLE ONLY "public"."platform_branding_registry"
    ADD CONSTRAINT "platform_branding_registry_pkey" PRIMARY KEY ("brand_key");



ALTER TABLE ONLY "public"."platform_feature_controls"
    ADD CONSTRAINT "platform_feature_controls_pkey" PRIMARY KEY ("feature_key");



ALTER TABLE ONLY "public"."platform_fx_rate_cache"
    ADD CONSTRAINT "platform_fx_rate_cache_pkey" PRIMARY KEY ("base_currency", "quote_currency", "provider_key");



ALTER TABLE ONLY "public"."platform_release_audit"
    ADD CONSTRAINT "platform_release_audit_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."platform_release_observations"
    ADD CONSTRAINT "platform_release_observations_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."platform_release_rollouts"
    ADD CONSTRAINT "platform_release_rollouts_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."platform_release_rollouts"
    ADD CONSTRAINT "platform_release_rollouts_release_key_key" UNIQUE ("release_key");



ALTER TABLE ONLY "public"."platform_security_alerts"
    ADD CONSTRAINT "platform_security_alerts_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."platform_security_alerts"
    ADD CONSTRAINT "platform_security_alerts_source_audit_id_key" UNIQUE ("source_audit_id");



ALTER TABLE ONLY "public"."platform_settings"
    ADD CONSTRAINT "platform_settings_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."platform_settings"
    ADD CONSTRAINT "platform_settings_setting_key_key" UNIQUE ("setting_key");



ALTER TABLE ONLY "public"."profiles"
    ADD CONSTRAINT "profiles_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."profiles"
    ADD CONSTRAINT "profiles_user_id_key" UNIQUE ("user_id");



ALTER TABLE ONLY "public"."promo_banners"
    ADD CONSTRAINT "promo_banners_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."promo_codes"
    ADD CONSTRAINT "promo_codes_code_tenant_id_key" UNIQUE ("code", "tenant_id");



ALTER TABLE ONLY "public"."promo_codes"
    ADD CONSTRAINT "promo_codes_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."release_domains"
    ADD CONSTRAINT "release_domains_hostname_key" UNIQUE ("hostname");



ALTER TABLE ONLY "public"."release_domains"
    ADD CONSTRAINT "release_domains_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."revenue_splits"
    ADD CONSTRAINT "revenue_splits_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."screening_chat_messages"
    ADD CONSTRAINT "screening_chat_messages_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."screening_comments"
    ADD CONSTRAINT "screening_comments_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."screening_notifications"
    ADD CONSTRAINT "screening_notifications_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."screening_notifications"
    ADD CONSTRAINT "screening_notifications_screening_id_email_key" UNIQUE ("screening_id", "email");



ALTER TABLE ONLY "public"."screening_playback_sessions"
    ADD CONSTRAINT "screening_playback_sessions_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."screening_playback_sessions"
    ADD CONSTRAINT "screening_playback_sessions_session_token_hash_key" UNIQUE ("session_token_hash");



ALTER TABLE ONLY "public"."screening_poll_options"
    ADD CONSTRAINT "screening_poll_options_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."screening_poll_options"
    ADD CONSTRAINT "screening_poll_options_poll_id_id_key" UNIQUE ("poll_id", "id");



ALTER TABLE ONLY "public"."screening_poll_options"
    ADD CONSTRAINT "screening_poll_options_poll_id_position_key" UNIQUE ("poll_id", "position");



ALTER TABLE ONLY "public"."screening_poll_votes"
    ADD CONSTRAINT "screening_poll_votes_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."screening_poll_votes"
    ADD CONSTRAINT "screening_poll_votes_poll_id_user_id_key" UNIQUE ("poll_id", "user_id");



ALTER TABLE ONLY "public"."screening_polls"
    ADD CONSTRAINT "screening_polls_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."screening_seat_reservations"
    ADD CONSTRAINT "screening_seat_reservations_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."screening_seats"
    ADD CONSTRAINT "screening_seats_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."screening_seats"
    ADD CONSTRAINT "screening_seats_screening_id_seat_label_key" UNIQUE ("screening_id", "seat_label");



ALTER TABLE ONLY "public"."screening_tickets"
    ADD CONSTRAINT "screening_tickets_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."screening_tickets"
    ADD CONSTRAINT "screening_tickets_ticket_code_key" UNIQUE ("ticket_code");



ALTER TABLE ONLY "public"."screening_tickets"
    ADD CONSTRAINT "screening_tickets_watch_code_key" UNIQUE ("watch_code");



ALTER TABLE ONLY "public"."screenings"
    ADD CONSTRAINT "screenings_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."screenings"
    ADD CONSTRAINT "screenings_slug_key" UNIQUE ("slug");



ALTER TABLE ONLY "public"."service_provider_bindings"
    ADD CONSTRAINT "service_provider_bindings_capability_provider_key_key" UNIQUE ("capability", "provider_key");



ALTER TABLE ONLY "public"."service_provider_bindings"
    ADD CONSTRAINT "service_provider_bindings_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."service_provider_secret_versions"
    ADD CONSTRAINT "service_provider_secret_versi_capability_provider_key_secre_key" UNIQUE ("capability", "provider_key", "secret_kind", "version");



ALTER TABLE ONLY "public"."service_provider_secret_versions"
    ADD CONSTRAINT "service_provider_secret_versions_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."service_provider_secret_versions"
    ADD CONSTRAINT "service_provider_secret_versions_secret_ref_key" UNIQUE ("secret_ref");



ALTER TABLE ONLY "public"."stream_configs"
    ADD CONSTRAINT "stream_configs_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."stream_configs"
    ADD CONSTRAINT "stream_configs_user_id_screening_id_key" UNIQUE ("user_id", "screening_id");



ALTER TABLE ONLY "public"."stream_provider_event_logs"
    ADD CONSTRAINT "stream_provider_event_logs_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."stream_provider_event_logs"
    ADD CONSTRAINT "stream_provider_event_logs_provider_key_provider_event_id_key" UNIQUE ("provider_key", "provider_event_id");



ALTER TABLE ONLY "public"."studio_accounts"
    ADD CONSTRAINT "studio_accounts_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."studio_accounts"
    ADD CONSTRAINT "studio_accounts_user_id_key" UNIQUE ("user_id");



ALTER TABLE ONLY "public"."studio_invitations"
    ADD CONSTRAINT "studio_invitations_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."studio_invitations"
    ADD CONSTRAINT "studio_invitations_token_hash_key" UNIQUE ("token_hash");



ALTER TABLE ONLY "public"."studio_members"
    ADD CONSTRAINT "studio_members_owner_id_member_email_key" UNIQUE ("owner_id", "member_email");



ALTER TABLE ONLY "public"."studio_members"
    ADD CONSTRAINT "studio_members_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."studio_memberships"
    ADD CONSTRAINT "studio_memberships_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."studio_memberships"
    ADD CONSTRAINT "studio_memberships_studio_account_id_user_id_key" UNIQUE ("studio_account_id", "user_id");



ALTER TABLE ONLY "public"."subscription_plans"
    ADD CONSTRAINT "subscription_plans_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."subscriptions"
    ADD CONSTRAINT "subscriptions_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."support_agents"
    ADD CONSTRAINT "support_agents_pkey" PRIMARY KEY ("user_id");



ALTER TABLE ONLY "public"."support_messages"
    ADD CONSTRAINT "support_messages_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."support_operating_hours"
    ADD CONSTRAINT "support_operating_hours_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."support_sla_escalation_events"
    ADD CONSTRAINT "support_sla_escalation_events_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."support_sla_escalation_events"
    ADD CONSTRAINT "support_sla_escalation_events_ticket_id_breach_type_key" UNIQUE ("ticket_id", "breach_type");



ALTER TABLE ONLY "public"."support_sla_policies"
    ADD CONSTRAINT "support_sla_policies_pkey" PRIMARY KEY ("priority");



ALTER TABLE ONLY "public"."support_tickets"
    ADD CONSTRAINT "support_tickets_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."support_tickets"
    ADD CONSTRAINT "support_tickets_ticket_number_key" UNIQUE ("ticket_number");



ALTER TABLE ONLY "public"."tenants"
    ADD CONSTRAINT "tenants_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."tenants"
    ADD CONSTRAINT "tenants_slug_key" UNIQUE ("slug");



ALTER TABLE ONLY "public"."tickets"
    ADD CONSTRAINT "tickets_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."tickets"
    ADD CONSTRAINT "tickets_ticket_code_key" UNIQUE ("ticket_code");



ALTER TABLE ONLY "public"."user_roles"
    ADD CONSTRAINT "user_roles_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."user_roles"
    ADD CONSTRAINT "user_roles_user_id_role_tenant_id_key" UNIQUE ("user_id", "role", "tenant_id");



ALTER TABLE ONLY "public"."wallet_ledger"
    ADD CONSTRAINT "wallet_ledger_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."wallet_topup_orders"
    ADD CONSTRAINT "wallet_topup_orders_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."wallet_topup_orders"
    ADD CONSTRAINT "wallet_topup_orders_provider_reference_key" UNIQUE ("provider_reference");



ALTER TABLE ONLY "public"."wallet_topup_orders"
    ADD CONSTRAINT "wallet_topup_orders_user_idempotency_unique" UNIQUE ("user_id", "idempotency_key");



ALTER TABLE ONLY "public"."watch_history"
    ADD CONSTRAINT "watch_history_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."watch_history"
    ADD CONSTRAINT "watch_history_user_id_content_id_key" UNIQUE ("user_id", "content_id");



ALTER TABLE ONLY "public"."watch_party_participants"
    ADD CONSTRAINT "watch_party_participants_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."watch_party_participants"
    ADD CONSTRAINT "watch_party_participants_room_id_user_id_key" UNIQUE ("room_id", "user_id");



ALTER TABLE ONLY "public"."watch_party_rooms"
    ADD CONSTRAINT "watch_party_rooms_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."watch_party_rooms"
    ADD CONSTRAINT "watch_party_rooms_room_code_key" UNIQUE ("room_code");



ALTER TABLE ONLY "public"."watchlists"
    ADD CONSTRAINT "watchlists_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."watchlists"
    ADD CONSTRAINT "watchlists_user_id_content_id_key" UNIQUE ("user_id", "content_id");



ALTER TABLE ONLY "public"."withdrawal_requests"
    ADD CONSTRAINT "withdrawal_requests_pkey" PRIMARY KEY ("id");



CREATE INDEX "business_verifications_user_status_idx" ON "public"."business_verifications" USING "btree" ("user_id", "status", "submitted_at" DESC);



CREATE INDEX "content_rights_declarations_content_idx" ON "public"."content_rights_declarations" USING "btree" ("content_id", "declared_at" DESC);



CREATE INDEX "country_currency_rules_enabled_idx" ON "public"."country_currency_rules" USING "btree" ("country_code") WHERE "enabled";



CREATE INDEX "creator_content_lifecycle_audit_content_idx" ON "public"."creator_content_lifecycle_audit" USING "btree" ("content_id", "created_at" DESC);



CREATE INDEX "creator_verification_audit_case_idx" ON "public"."creator_verification_audit" USING "btree" ("case_id", "created_at" DESC);



CREATE UNIQUE INDEX "creator_verification_one_open_case_per_user" ON "public"."creator_verification_cases" USING "btree" ("user_id") WHERE ("status" = ANY (ARRAY['DRAFT'::"public"."creator_verification_status", 'SUBMITTED'::"public"."creator_verification_status", 'UNDER_REVIEW'::"public"."creator_verification_status", 'ADDITIONAL_INFO_REQUIRED'::"public"."creator_verification_status", 'APPEAL_PENDING'::"public"."creator_verification_status"]));



CREATE INDEX "creator_verification_review_queue_idx" ON "public"."creator_verification_cases" USING "btree" ("status", "submitted_at") WHERE ("status" = ANY (ARRAY['SUBMITTED'::"public"."creator_verification_status", 'UNDER_REVIEW'::"public"."creator_verification_status", 'APPEAL_PENDING'::"public"."creator_verification_status"]));



CREATE INDEX "event_access_invites_email_idx" ON "public"."event_access_invites" USING "btree" ("lower"("invited_email"));



CREATE INDEX "event_access_invites_live_idx" ON "public"."event_access_invites" USING "btree" ("live_stream_id", "status");



CREATE INDEX "event_access_invites_screening_idx" ON "public"."event_access_invites" USING "btree" ("screening_id", "status");



CREATE INDEX "event_contributions_content_recent_idx" ON "public"."event_contributions" USING "btree" ("content_id", "created_at" DESC) WHERE ("status" = 'paid'::"text");



CREATE INDEX "event_contributions_creator_date_idx" ON "public"."event_contributions" USING "btree" ("creator_id", "created_at" DESC);



CREATE INDEX "event_contributions_creator_recent_idx" ON "public"."event_contributions" USING "btree" ("creator_id", "created_at" DESC) WHERE ("status" = 'paid'::"text");



CREATE INDEX "event_contributions_live_idx" ON "public"."event_contributions" USING "btree" ("live_stream_id", "status");



CREATE INDEX "event_contributions_screening_idx" ON "public"."event_contributions" USING "btree" ("screening_id", "status");



CREATE UNIQUE INDEX "event_contributions_user_idempotency_uidx" ON "public"."event_contributions" USING "btree" ("contributor_user_id", "idempotency_key") WHERE (("contributor_user_id" IS NOT NULL) AND ("idempotency_key" IS NOT NULL));



CREATE INDEX "event_early_bird_reservations_capacity_idx" ON "public"."event_early_bird_reservations" USING "btree" ("screening_id", "reservation_status", "expires_at");



CREATE INDEX "event_notification_outbox_due_idx" ON "public"."event_notification_outbox" USING "btree" ("status", "scheduled_for") WHERE ("status" = ANY (ARRAY['pending'::"text", 'failed'::"text"]));



CREATE INDEX "event_settlement_holds_creator_idx" ON "public"."event_settlement_holds" USING "btree" ("creator_id", "hold_status", "release_at");



CREATE INDEX "event_settlement_holds_release_idx" ON "public"."event_settlement_holds" USING "btree" ("hold_status", "release_at");



CREATE INDEX "guest_payment_orders_checkout_id_idx" ON "public"."guest_payment_orders" USING "btree" ("provider", "provider_checkout_id") WHERE ("provider_checkout_id" IS NOT NULL);



CREATE UNIQUE INDEX "guest_payment_orders_provider_transaction_id_key" ON "public"."guest_payment_orders" USING "btree" ("provider_transaction_id") WHERE ("provider_transaction_id" IS NOT NULL);



CREATE INDEX "identity_verifications_status_idx" ON "public"."identity_verifications" USING "btree" ("status", "submitted_at");



CREATE INDEX "identity_verifications_user_status_idx" ON "public"."identity_verifications" USING "btree" ("user_id", "status", "submitted_at" DESC);



CREATE INDEX "idx_analytics_events_tenant_id_fk" ON "public"."analytics_events" USING "btree" ("tenant_id");



CREATE INDEX "idx_audit_logs_tenant_id_fk" ON "public"."audit_logs" USING "btree" ("tenant_id");



CREATE INDEX "idx_business_verifications_identity_verification_id_fk" ON "public"."business_verifications" USING "btree" ("identity_verification_id");



CREATE INDEX "idx_business_verifications_reviewed_by_fk" ON "public"."business_verifications" USING "btree" ("reviewed_by");



CREATE INDEX "idx_content_creator_created" ON "public"."content" USING "btree" ("creator_id", "created_at" DESC);



CREATE INDEX "idx_content_parent_id_fk" ON "public"."content" USING "btree" ("parent_id");



CREATE INDEX "idx_country_currency_rules_updated_by_fk" ON "public"."country_currency_rules" USING "btree" ("updated_by");



CREATE INDEX "idx_email_provider_configs_updated_by_fk" ON "public"."email_provider_configs" USING "btree" ("updated_by");



CREATE INDEX "idx_filmmaker_submissions_content_id_fk" ON "public"."filmmaker_submissions" USING "btree" ("content_id");



CREATE INDEX "idx_filmmaker_submissions_tenant_id_fk" ON "public"."filmmaker_submissions" USING "btree" ("tenant_id");



CREATE INDEX "idx_identity_verifications_reviewed_by_fk" ON "public"."identity_verifications" USING "btree" ("reviewed_by");



CREATE INDEX "idx_live_payment_orders_screening_created" ON "public"."live_payment_orders" USING "btree" ("screening_id", "created_at" DESC);



CREATE INDEX "idx_live_reactions_screening" ON "public"."live_reactions" USING "btree" ("screening_id", "created_at" DESC);



CREATE INDEX "idx_live_streams_creator_created" ON "public"."live_streams" USING "btree" ("creator_id", "created_at" DESC);



CREATE INDEX "idx_live_streams_tenant_created" ON "public"."live_streams" USING "btree" ("tenant_id", "created_at" DESC);



CREATE INDEX "idx_loyalty_points_ticket_id_fk" ON "public"."loyalty_points" USING "btree" ("ticket_id");



CREATE INDEX "idx_loyalty_points_user" ON "public"."loyalty_points" USING "btree" ("user_id");



CREATE INDEX "idx_payment_gateways_tenant" ON "public"."payment_gateways" USING "btree" ("tenant_id");



CREATE INDEX "idx_payment_provider_configs_updated_by_fk" ON "public"."payment_provider_configs" USING "btree" ("updated_by");



CREATE INDEX "idx_payments_tenant_id_fk" ON "public"."payments" USING "btree" ("tenant_id");



CREATE INDEX "idx_payments_user_id_fk" ON "public"."payments" USING "btree" ("user_id");



CREATE INDEX "idx_platform_feature_controls_updated_by_fk" ON "public"."platform_feature_controls" USING "btree" ("updated_by");



CREATE INDEX "idx_promo_codes_screening_id_fk" ON "public"."promo_codes" USING "btree" ("screening_id");



CREATE INDEX "idx_promo_codes_tenant_id_fk" ON "public"."promo_codes" USING "btree" ("tenant_id");



CREATE INDEX "idx_revenue_splits_content_id_fk" ON "public"."revenue_splits" USING "btree" ("content_id");



CREATE INDEX "idx_revenue_splits_tenant_id_fk" ON "public"."revenue_splits" USING "btree" ("tenant_id");



CREATE INDEX "idx_screening_comments_screening_id_fk" ON "public"."screening_comments" USING "btree" ("screening_id");



CREATE INDEX "idx_screening_playback_sessions_ticket_id_fk" ON "public"."screening_playback_sessions" USING "btree" ("ticket_id");



CREATE INDEX "idx_screening_tickets_screening" ON "public"."screening_tickets" USING "btree" ("screening_id");



CREATE INDEX "idx_screenings_slug" ON "public"."screenings" USING "btree" ("slug");



CREATE INDEX "idx_screenings_status" ON "public"."screenings" USING "btree" ("status");



CREATE INDEX "idx_service_provider_bindings_updated_by_fk" ON "public"."service_provider_bindings" USING "btree" ("updated_by");



CREATE INDEX "idx_stream_provider_event_logs_stream" ON "public"."stream_provider_event_logs" USING "btree" ("stream_id");



CREATE INDEX "idx_studio_accounts_reviewed_by_fk" ON "public"."studio_accounts" USING "btree" ("reviewed_by");



CREATE INDEX "idx_subscription_plans_tenant_id_fk" ON "public"."subscription_plans" USING "btree" ("tenant_id");



CREATE INDEX "idx_subscriptions_plan_id_fk" ON "public"."subscriptions" USING "btree" ("plan_id");



CREATE INDEX "idx_subscriptions_tenant_id_fk" ON "public"."subscriptions" USING "btree" ("tenant_id");



CREATE INDEX "idx_subscriptions_user_id_fk" ON "public"."subscriptions" USING "btree" ("user_id");



CREATE INDEX "idx_tenants_owner_id_fk" ON "public"."tenants" USING "btree" ("owner_id");



CREATE INDEX "idx_tickets_content" ON "public"."tickets" USING "btree" ("content_id");



CREATE INDEX "idx_tickets_email" ON "public"."screening_tickets" USING "btree" ("email");



CREATE INDEX "idx_tickets_stream_user_type_active" ON "public"."tickets" USING "btree" ("stream_id", "user_id", "ticket_type") WHERE ("revoked_at" IS NULL);



CREATE INDEX "idx_tickets_tenant" ON "public"."tickets" USING "btree" ("tenant_id");



CREATE INDEX "idx_tickets_user_created" ON "public"."tickets" USING "btree" ("user_id", "created_at" DESC);



CREATE INDEX "idx_tickets_watch_code" ON "public"."screening_tickets" USING "btree" ("watch_code");



CREATE INDEX "idx_watch_history_content_id_fk" ON "public"."watch_history" USING "btree" ("content_id");



CREATE INDEX "idx_watch_history_screening" ON "public"."watch_history" USING "btree" ("screening_id");



CREATE INDEX "idx_watch_history_tenant_id_fk" ON "public"."watch_history" USING "btree" ("tenant_id");



CREATE INDEX "idx_watch_party_rooms_screening_id_fk" ON "public"."watch_party_rooms" USING "btree" ("screening_id");



CREATE INDEX "idx_watchlists_content_id_fk" ON "public"."watchlists" USING "btree" ("content_id");



CREATE INDEX "idx_watchlists_tenant_id_fk" ON "public"."watchlists" USING "btree" ("tenant_id");



CREATE INDEX "knowledgebase_articles_published_idx" ON "public"."knowledgebase_articles" USING "btree" ("is_published", "audience", "published_at" DESC);



CREATE INDEX "knowledgebase_articles_search_idx" ON "public"."knowledgebase_articles" USING "gin" ("search_vector");



CREATE INDEX "live_payment_orders_checkout_id_idx" ON "public"."live_payment_orders" USING "btree" ("provider", "provider_checkout_id") WHERE ("provider_checkout_id" IS NOT NULL);



CREATE INDEX "live_payment_orders_stream_idx" ON "public"."live_payment_orders" USING "btree" ("stream_id", "status");



CREATE INDEX "live_payment_orders_user_status_idx" ON "public"."live_payment_orders" USING "btree" ("user_id", "status", "created_at" DESC);



CREATE UNIQUE INDEX "live_streams_creator_provisioning_idempotency_uidx" ON "public"."live_streams" USING "btree" ("tenant_id", "creator_id", "provisioning_idempotency_key") WHERE ("provisioning_idempotency_key" IS NOT NULL);



CREATE INDEX "live_streams_provider_reference_idx" ON "public"."live_streams" USING "btree" ((("metadata" ->> 'provider'::"text")), (("metadata" ->> 'provider_reference'::"text")));



CREATE INDEX "live_streams_screening_id_idx" ON "public"."live_streams" USING "btree" ("screening_id") WHERE ("screening_id" IS NOT NULL);



CREATE INDEX "live_streams_screening_idx" ON "public"."live_streams" USING "btree" ((("metadata" ->> 'screening_id'::"text")));



CREATE INDEX "media_processing_claim_idx" ON "public"."media_processing_jobs" USING "btree" ("available_at", "created_at") WHERE ("status" = ANY (ARRAY['QUARANTINED'::"public"."media_processing_status", 'RETRY_WAIT'::"public"."media_processing_status"]));



CREATE INDEX "media_processing_owner_content_idx" ON "public"."media_processing_jobs" USING "btree" ("content_id", "created_at" DESC);



CREATE INDEX "media_upload_sessions_expiry_idx" ON "public"."media_upload_sessions" USING "btree" ("expires_at") WHERE ("status" = ANY (ARRAY['INITIALIZED'::"public"."media_processing_status", 'UPLOADING'::"public"."media_processing_status"]));



CREATE INDEX "media_upload_sessions_owner_idx" ON "public"."media_upload_sessions" USING "btree" ("owner_id", "created_at" DESC);



CREATE INDEX "payment_refunds_created_idx" ON "public"."payment_refunds" USING "btree" ("created_at" DESC);



CREATE INDEX "payment_refunds_live_ticket_id_idx" ON "public"."payment_refunds" USING "btree" ("live_ticket_id");



CREATE UNIQUE INDEX "payment_refunds_one_open_or_success_per_reference" ON "public"."payment_refunds" USING "btree" ("payment_reference") WHERE ("status" = ANY (ARRAY['pending'::"text", 'provider_confirmed'::"text", 'succeeded'::"text"]));



CREATE INDEX "payment_refunds_requested_by_idx" ON "public"."payment_refunds" USING "btree" ("requested_by");



CREATE INDEX "payment_refunds_ticket_id_idx" ON "public"."payment_refunds" USING "btree" ("ticket_id");



CREATE INDEX "personal_wallet_ledger_user_currency_created_idx" ON "public"."personal_wallet_ledger" USING "btree" ("user_id", "currency", "created_at" DESC);



CREATE INDEX "platform_feature_controls_release_idx" ON "public"."platform_feature_controls" USING "btree" ("release_state", "enabled");



CREATE INDEX "platform_fx_rate_cache_expiry_idx" ON "public"."platform_fx_rate_cache" USING "btree" ("expires_at");



CREATE INDEX "platform_release_audit_rollout_idx" ON "public"."platform_release_audit" USING "btree" ("rollout_id", "created_at" DESC);



CREATE INDEX "platform_release_observations_window_idx" ON "public"."platform_release_observations" USING "btree" ("release_key", "observed_at" DESC);



CREATE UNIQUE INDEX "platform_security_alerts_dedupe_idx" ON "public"."platform_security_alerts" USING "btree" ("dedupe_key") WHERE ("dedupe_key" IS NOT NULL);



CREATE INDEX "platform_security_alerts_unresolved_idx" ON "public"."platform_security_alerts" USING "btree" ("created_at" DESC) WHERE ("resolved_at" IS NULL);



CREATE INDEX "promo_banners_screening_id_idx" ON "public"."promo_banners" USING "btree" ("screening_id");



CREATE UNIQUE INDEX "release_domains_content_kind_unique" ON "public"."release_domains" USING "btree" ("content_id", "domain_kind");



COMMENT ON INDEX "public"."release_domains_content_kind_unique" IS 'One canonical platform subdomain and one custom hostname per production; each hostname is globally unique.';



CREATE INDEX "release_domains_hostname_active_idx" ON "public"."release_domains" USING "btree" ("hostname") WHERE ("status" = 'active'::"text");



CREATE UNIQUE INDEX "release_domains_hostname_unique" ON "public"."release_domains" USING "btree" ("lower"("hostname"));



CREATE UNIQUE INDEX "release_domains_subdomain_unique" ON "public"."release_domains" USING "btree" ("subdomain");



CREATE INDEX "release_domains_verification_queue_idx" ON "public"."release_domains" USING "btree" ("verification_status", "updated_at");



CREATE INDEX "screening_chat_messages_timeline_idx" ON "public"."screening_chat_messages" USING "btree" ("screening_id", "created_at" DESC);



CREATE INDEX "screening_playback_sessions_active_idx" ON "public"."screening_playback_sessions" USING "btree" ("screening_id", "expires_at") WHERE ("revoked_at" IS NULL);



CREATE INDEX "screening_polls_screening_idx" ON "public"."screening_polls" USING "btree" ("screening_id", "created_at" DESC);



CREATE UNIQUE INDEX "screening_seat_reservations_active_unique" ON "public"."screening_seat_reservations" USING "btree" ("screening_id", "seat_id") WHERE ("status" = ANY (ARRAY['held'::"text", 'confirmed'::"text"]));



CREATE INDEX "screening_seat_reservations_expiry_idx" ON "public"."screening_seat_reservations" USING "btree" ("hold_expires_at") WHERE ("status" = 'held'::"text");



CREATE INDEX "service_provider_active_route_idx" ON "public"."service_provider_bindings" USING "btree" ("capability", "priority", "provider_key") WHERE (("enabled" = true) AND ("removed_at" IS NULL) AND ("health_status" = 'healthy'::"text"));



CREATE INDEX "service_provider_bindings_runtime_priority_idx" ON "public"."service_provider_bindings" USING "btree" ("capability", "enabled", "priority", "updated_at" DESC) WHERE ("removed_at" IS NULL);



CREATE INDEX "service_provider_secret_versions_lookup_idx" ON "public"."service_provider_secret_versions" USING "btree" ("capability", "provider_key", "secret_kind", "version" DESC);



CREATE INDEX "studio_invitations_pending_idx" ON "public"."studio_invitations" USING "btree" ("studio_account_id", "expires_at") WHERE (("accepted_at" IS NULL) AND ("revoked_at" IS NULL));



CREATE UNIQUE INDEX "studio_members_owner_email_lower_uidx" ON "public"."studio_members" USING "btree" ("owner_id", "lower"("member_email"));



CREATE INDEX "studio_memberships_user_active_idx" ON "public"."studio_memberships" USING "btree" ("user_id", "studio_account_id") WHERE ("revoked_at" IS NULL);



CREATE INDEX "support_messages_ticket_recent_idx" ON "public"."support_messages" USING "btree" ("ticket_id", "created_at");



CREATE INDEX "support_sla_escalation_events_escalated_at_idx" ON "public"."support_sla_escalation_events" USING "btree" ("escalated_at" DESC);



CREATE INDEX "support_tickets_agent_queue_idx" ON "public"."support_tickets" USING "btree" ("department", "status", "priority", "last_message_at" DESC);



CREATE INDEX "support_tickets_live_chat_queue_idx" ON "public"."support_tickets" USING "btree" ("channel", "status", "last_message_at" DESC) WHERE ("channel" = 'live_chat'::"text");



CREATE INDEX "support_tickets_queue_idx" ON "public"."support_tickets" USING "btree" ("status", "priority", "last_message_at" DESC);



CREATE INDEX "support_tickets_user_recent_idx" ON "public"."support_tickets" USING "btree" ("user_id", "created_at" DESC);



CREATE UNIQUE INDEX "tickets_claim_token_hash_uidx" ON "public"."tickets" USING "btree" ("claim_token_hash") WHERE ("claim_token_hash" IS NOT NULL);



CREATE INDEX "tickets_guest_email_idx" ON "public"."tickets" USING "btree" ("lower"("guest_email")) WHERE ("user_id" IS NULL);



CREATE UNIQUE INDEX "uq_live_streams_provider_reference" ON "public"."live_streams" USING "btree" ((("metadata" ->> 'provider'::"text")), (("metadata" ->> 'provider_reference'::"text"))) WHERE ((NULLIF(("metadata" ->> 'provider'::"text"), ''::"text") IS NOT NULL) AND (NULLIF(("metadata" ->> 'provider_reference'::"text"), ''::"text") IS NOT NULL));



CREATE UNIQUE INDEX "wallet_ledger_event_contribution_unique" ON "public"."wallet_ledger" USING "btree" ("event_contribution_id", "kind") WHERE ("event_contribution_id" IS NOT NULL);



CREATE UNIQUE INDEX "wallet_ledger_ticket_kind_unique" ON "public"."wallet_ledger" USING "btree" ("ticket_id", "kind") WHERE (("ticket_id" IS NOT NULL) AND ("kind" = ANY (ARRAY['sale'::"text", 'refund'::"text"])));



CREATE UNIQUE INDEX "wallet_topup_orders_provider_transaction_unique" ON "public"."wallet_topup_orders" USING "btree" ("provider_key", "provider_transaction_id") WHERE ("provider_transaction_id" IS NOT NULL);



CREATE INDEX "withdrawal_requests_status_created_idx" ON "public"."withdrawal_requests" USING "btree" ("status", "created_at" DESC);



CREATE INDEX "withdrawal_requests_user_currency_status_idx" ON "public"."withdrawal_requests" USING "btree" ("user_id", "currency", "status");



CREATE OR REPLACE TRIGGER "audit_logs_capture_platform_security_alert" AFTER INSERT ON "public"."audit_logs" FOR EACH ROW EXECUTE FUNCTION "public"."capture_platform_security_alert"();



CREATE OR REPLACE TRIGGER "business_identity_name_match" BEFORE INSERT OR UPDATE OF "identity_verification_id", "bank_account_name" ON "public"."business_verifications" FOR EACH ROW EXECUTE FUNCTION "public"."enforce_business_identity_name_match"();



CREATE OR REPLACE TRIGGER "content_creator_lifecycle_audit_insert" AFTER INSERT ON "public"."content" FOR EACH ROW EXECUTE FUNCTION "public"."audit_creator_content_insert"();



CREATE OR REPLACE TRIGGER "content_creator_lifecycle_guard" BEFORE INSERT OR UPDATE OF "lifecycle_state", "creator_base_currency" ON "public"."content" FOR EACH ROW EXECUTE FUNCTION "public"."enforce_creator_content_lifecycle"();



CREATE OR REPLACE TRIGGER "content_preset_contract_sync" BEFORE INSERT OR UPDATE OF "type", "metadata", "dynamic_metadata", "preset_type" ON "public"."content" FOR EACH ROW EXECUTE FUNCTION "public"."sync_content_preset_contract"();



CREATE OR REPLACE TRIGGER "event_contribution_notify_creator" AFTER UPDATE OF "status" ON "public"."event_contributions" FOR EACH ROW EXECUTE FUNCTION "public"."enqueue_creator_contribution_notification"();



CREATE OR REPLACE TRIGGER "event_contributions_currency_snapshot" BEFORE INSERT OR UPDATE ON "public"."event_contributions" FOR EACH ROW EXECUTE FUNCTION "public"."stamp_financial_currency_snapshot"();



CREATE OR REPLACE TRIGGER "event_settlement_hold_guard" BEFORE INSERT OR UPDATE OF "event_ended_at", "delivery_confirmed_at", "hold_hours", "screening_id", "live_stream_id", "content_id", "creator_id", "tenant_id" ON "public"."event_settlement_holds" FOR EACH ROW EXECUTE FUNCTION "public"."guard_event_settlement_hold"();



CREATE OR REPLACE TRIGGER "guard_promo_banner_before_write" BEFORE INSERT OR UPDATE ON "public"."promo_banners" FOR EACH ROW EXECUTE FUNCTION "public"."guard_promo_banner"();



CREATE OR REPLACE TRIGGER "guard_studio_account_owner_update" BEFORE UPDATE ON "public"."studio_accounts" FOR EACH ROW EXECUTE FUNCTION "public"."guard_studio_account_owner_update"();



CREATE OR REPLACE TRIGGER "guest_payment_orders_currency_snapshot" BEFORE INSERT OR UPDATE ON "public"."guest_payment_orders" FOR EACH ROW EXECUTE FUNCTION "public"."stamp_financial_currency_snapshot"();



CREATE OR REPLACE TRIGGER "live_payment_order_early_bird_reservation_sync" AFTER UPDATE OF "status" ON "public"."live_payment_orders" FOR EACH ROW EXECUTE FUNCTION "public"."sync_event_early_bird_reservation_payment"();



CREATE OR REPLACE TRIGGER "live_payment_orders_currency_snapshot" BEFORE INSERT OR UPDATE ON "public"."live_payment_orders" FOR EACH ROW EXECUTE FUNCTION "public"."stamp_financial_currency_snapshot"();



CREATE OR REPLACE TRIGGER "payment_refunds_currency_snapshot" BEFORE INSERT OR UPDATE ON "public"."payment_refunds" FOR EACH ROW EXECUTE FUNCTION "public"."stamp_financial_currency_snapshot"();



CREATE OR REPLACE TRIGGER "payments_currency_snapshot" BEFORE INSERT OR UPDATE ON "public"."payments" FOR EACH ROW EXECUTE FUNCTION "public"."stamp_financial_currency_snapshot"();



CREATE OR REPLACE TRIGGER "personal_wallet_ledger_immutable" BEFORE DELETE OR UPDATE ON "public"."personal_wallet_ledger" FOR EACH ROW EXECUTE FUNCTION "public"."reject_personal_wallet_ledger_mutation"();



CREATE OR REPLACE TRIGGER "platform_release_observations_security_alert" AFTER INSERT ON "public"."platform_release_observations" FOR EACH ROW EXECUTE FUNCTION "public"."capture_canary_health_anomaly"();



CREATE OR REPLACE TRIGGER "platform_settings_sync_branding_registry" AFTER INSERT OR UPDATE OF "setting_value", "is_public" ON "public"."platform_settings" FOR EACH ROW WHEN (("new"."setting_key" = 'branding'::"text")) EXECUTE FUNCTION "public"."sync_platform_branding_registry"();



CREATE OR REPLACE TRIGGER "screening_tickets_currency_snapshot" BEFORE INSERT OR UPDATE ON "public"."screening_tickets" FOR EACH ROW EXECUTE FUNCTION "public"."stamp_financial_currency_snapshot"();



CREATE OR REPLACE TRIGGER "screenings_access_model_from_price" BEFORE INSERT OR UPDATE OF "live_price_ngn", "live_price_usd", "base_price" ON "public"."screenings" FOR EACH ROW EXECUTE FUNCTION "public"."set_screening_access_model"();



CREATE OR REPLACE TRIGGER "screenings_immutable_creator_price_currency" BEFORE UPDATE OF "base_currency", "price_currency" ON "public"."screenings" FOR EACH ROW EXECUTE FUNCTION "public"."prevent_screening_creator_currency_change"();



CREATE OR REPLACE TRIGGER "studio_accounts_immutable_base_currency" BEFORE UPDATE OF "base_currency" ON "public"."studio_accounts" FOR EACH ROW EXECUTE FUNCTION "public"."prevent_creator_base_currency_change"();



CREATE OR REPLACE TRIGGER "studio_review_sync_business_verification" AFTER UPDATE OF "status" ON "public"."studio_accounts" FOR EACH ROW EXECUTE FUNCTION "public"."sync_business_verification_from_studio_review"();



CREATE OR REPLACE TRIGGER "support_message_touch_ticket" AFTER INSERT ON "public"."support_messages" FOR EACH ROW EXECUTE FUNCTION "public"."support_touch_ticket_from_message"();



CREATE OR REPLACE TRIGGER "support_ticket_apply_sla" BEFORE INSERT ON "public"."support_tickets" FOR EACH ROW EXECUTE FUNCTION "public"."apply_support_ticket_sla"();



CREATE OR REPLACE TRIGGER "sync_release_domain_root" AFTER INSERT OR UPDATE OF "setting_value" ON "public"."platform_settings" FOR EACH ROW WHEN (("new"."setting_key" = 'domain_settings'::"text")) EXECUTE FUNCTION "public"."sync_release_domain_root"();



CREATE OR REPLACE TRIGGER "tickets_currency_snapshot" BEFORE INSERT OR UPDATE ON "public"."tickets" FOR EACH ROW EXECUTE FUNCTION "public"."stamp_financial_currency_snapshot"();



CREATE OR REPLACE TRIGGER "trg_grant_creator_on_tier" AFTER INSERT OR UPDATE OF "status" ON "public"."studio_accounts" FOR EACH ROW EXECUTE FUNCTION "public"."grant_creator_on_tier_approval"();



CREATE OR REPLACE TRIGGER "trg_wpr_updated" BEFORE UPDATE ON "public"."watch_party_rooms" FOR EACH ROW EXECUTE FUNCTION "public"."update_updated_at_column"();



CREATE OR REPLACE TRIGGER "update_channels_updated_at" BEFORE UPDATE ON "public"."channels" FOR EACH ROW EXECUTE FUNCTION "public"."update_updated_at_column"();



CREATE OR REPLACE TRIGGER "update_content_updated_at" BEFORE UPDATE ON "public"."content" FOR EACH ROW EXECUTE FUNCTION "public"."update_updated_at_column"();



CREATE OR REPLACE TRIGGER "update_filmmaker_submissions_updated_at" BEFORE UPDATE ON "public"."filmmaker_submissions" FOR EACH ROW EXECUTE FUNCTION "public"."update_updated_at_column"();



CREATE OR REPLACE TRIGGER "update_live_streams_updated_at" BEFORE UPDATE ON "public"."live_streams" FOR EACH ROW EXECUTE FUNCTION "public"."update_updated_at_column"();



CREATE OR REPLACE TRIGGER "update_profiles_updated_at" BEFORE UPDATE ON "public"."profiles" FOR EACH ROW EXECUTE FUNCTION "public"."update_updated_at_column"();



CREATE OR REPLACE TRIGGER "update_subscriptions_updated_at" BEFORE UPDATE ON "public"."subscriptions" FOR EACH ROW EXECUTE FUNCTION "public"."update_updated_at_column"();



CREATE OR REPLACE TRIGGER "update_tenants_updated_at" BEFORE UPDATE ON "public"."tenants" FOR EACH ROW EXECUTE FUNCTION "public"."update_updated_at_column"();



CREATE OR REPLACE TRIGGER "update_user_roles_updated_at" BEFORE UPDATE ON "public"."user_roles" FOR EACH ROW EXECUTE FUNCTION "public"."update_updated_at_column"();



CREATE OR REPLACE TRIGGER "validate_studio_member_before_write" BEFORE INSERT OR UPDATE ON "public"."studio_members" FOR EACH ROW EXECUTE FUNCTION "public"."validate_studio_member"();



CREATE OR REPLACE TRIGGER "wallet_ledger_currency_snapshot" BEFORE INSERT OR UPDATE ON "public"."wallet_ledger" FOR EACH ROW EXECUTE FUNCTION "public"."stamp_financial_currency_snapshot"();



CREATE OR REPLACE TRIGGER "withdrawal_requests_currency_snapshot" BEFORE INSERT OR UPDATE ON "public"."withdrawal_requests" FOR EACH ROW EXECUTE FUNCTION "public"."stamp_financial_currency_snapshot"();



ALTER TABLE ONLY "public"."analytics_events"
    ADD CONSTRAINT "analytics_events_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "public"."tenants"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."audit_logs"
    ADD CONSTRAINT "audit_logs_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "public"."tenants"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."business_verifications"
    ADD CONSTRAINT "business_verifications_identity_verification_id_fkey" FOREIGN KEY ("identity_verification_id") REFERENCES "public"."identity_verifications"("id");



ALTER TABLE ONLY "public"."business_verifications"
    ADD CONSTRAINT "business_verifications_reviewed_by_fkey" FOREIGN KEY ("reviewed_by") REFERENCES "auth"."users"("id");



ALTER TABLE ONLY "public"."business_verifications"
    ADD CONSTRAINT "business_verifications_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "auth"."users"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."channels"
    ADD CONSTRAINT "channels_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "public"."tenants"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."content"
    ADD CONSTRAINT "content_creator_id_fkey" FOREIGN KEY ("creator_id") REFERENCES "auth"."users"("id");



ALTER TABLE ONLY "public"."content"
    ADD CONSTRAINT "content_parent_id_fkey" FOREIGN KEY ("parent_id") REFERENCES "public"."content"("id");



ALTER TABLE ONLY "public"."content_rights_declarations"
    ADD CONSTRAINT "content_rights_declarations_content_id_fkey" FOREIGN KEY ("content_id") REFERENCES "public"."content"("id") ON DELETE RESTRICT;



ALTER TABLE ONLY "public"."content_rights_declarations"
    ADD CONSTRAINT "content_rights_declarations_creator_id_fkey" FOREIGN KEY ("creator_id") REFERENCES "auth"."users"("id") ON DELETE RESTRICT;



ALTER TABLE ONLY "public"."content_rights_declarations"
    ADD CONSTRAINT "content_rights_declarations_supersedes_id_fkey" FOREIGN KEY ("supersedes_id") REFERENCES "public"."content_rights_declarations"("id") ON DELETE RESTRICT;



ALTER TABLE ONLY "public"."content"
    ADD CONSTRAINT "content_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "public"."tenants"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."country_currency_rules"
    ADD CONSTRAINT "country_currency_rules_updated_by_fkey" FOREIGN KEY ("updated_by") REFERENCES "auth"."users"("id");



ALTER TABLE ONLY "public"."creator_content_lifecycle_audit"
    ADD CONSTRAINT "creator_content_lifecycle_audit_actor_id_fkey" FOREIGN KEY ("actor_id") REFERENCES "auth"."users"("id");



ALTER TABLE ONLY "public"."creator_content_lifecycle_audit"
    ADD CONSTRAINT "creator_content_lifecycle_audit_content_id_fkey" FOREIGN KEY ("content_id") REFERENCES "public"."content"("id") ON DELETE RESTRICT;



ALTER TABLE ONLY "public"."creator_gift_catalog"
    ADD CONSTRAINT "creator_gift_catalog_created_by_fkey" FOREIGN KEY ("created_by") REFERENCES "auth"."users"("id") ON DELETE SET NULL;



ALTER TABLE ONLY "public"."creator_verification_audit"
    ADD CONSTRAINT "creator_verification_audit_actor_id_fkey" FOREIGN KEY ("actor_id") REFERENCES "auth"."users"("id");



ALTER TABLE ONLY "public"."creator_verification_audit"
    ADD CONSTRAINT "creator_verification_audit_case_id_fkey" FOREIGN KEY ("case_id") REFERENCES "public"."creator_verification_cases"("id") ON DELETE RESTRICT;



ALTER TABLE ONLY "public"."creator_verification_cases"
    ADD CONSTRAINT "creator_verification_cases_business_verification_id_fkey" FOREIGN KEY ("business_verification_id") REFERENCES "public"."business_verifications"("id") ON DELETE SET NULL;



ALTER TABLE ONLY "public"."creator_verification_cases"
    ADD CONSTRAINT "creator_verification_cases_identity_verification_id_fkey" FOREIGN KEY ("identity_verification_id") REFERENCES "public"."identity_verifications"("id") ON DELETE SET NULL;



ALTER TABLE ONLY "public"."creator_verification_cases"
    ADD CONSTRAINT "creator_verification_cases_reviewed_by_fkey" FOREIGN KEY ("reviewed_by") REFERENCES "auth"."users"("id");



ALTER TABLE ONLY "public"."creator_verification_cases"
    ADD CONSTRAINT "creator_verification_cases_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "auth"."users"("id") ON DELETE RESTRICT;



ALTER TABLE ONLY "public"."email_provider_configs"
    ADD CONSTRAINT "email_provider_configs_updated_by_fkey" FOREIGN KEY ("updated_by") REFERENCES "auth"."users"("id");



ALTER TABLE ONLY "public"."event_access_invites"
    ADD CONSTRAINT "event_access_invites_live_stream_id_fkey" FOREIGN KEY ("live_stream_id") REFERENCES "public"."live_streams"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."event_access_invites"
    ADD CONSTRAINT "event_access_invites_screening_id_fkey" FOREIGN KEY ("screening_id") REFERENCES "public"."screenings"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."event_contributions"
    ADD CONSTRAINT "event_contributions_content_id_fkey" FOREIGN KEY ("content_id") REFERENCES "public"."content"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."event_contributions"
    ADD CONSTRAINT "event_contributions_live_stream_id_fkey" FOREIGN KEY ("live_stream_id") REFERENCES "public"."live_streams"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."event_contributions"
    ADD CONSTRAINT "event_contributions_screening_id_fkey" FOREIGN KEY ("screening_id") REFERENCES "public"."screenings"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."event_early_bird_reservations"
    ADD CONSTRAINT "event_early_bird_reservations_screening_id_fkey" FOREIGN KEY ("screening_id") REFERENCES "public"."screenings"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."event_notification_outbox"
    ADD CONSTRAINT "event_notification_outbox_content_id_fkey" FOREIGN KEY ("content_id") REFERENCES "public"."content"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."event_notification_outbox"
    ADD CONSTRAINT "event_notification_outbox_live_stream_id_fkey" FOREIGN KEY ("live_stream_id") REFERENCES "public"."live_streams"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."event_notification_outbox"
    ADD CONSTRAINT "event_notification_outbox_screening_id_fkey" FOREIGN KEY ("screening_id") REFERENCES "public"."screenings"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."event_settlement_holds"
    ADD CONSTRAINT "event_settlement_holds_content_id_fkey" FOREIGN KEY ("content_id") REFERENCES "public"."content"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."event_settlement_holds"
    ADD CONSTRAINT "event_settlement_holds_live_stream_id_fkey" FOREIGN KEY ("live_stream_id") REFERENCES "public"."live_streams"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."event_settlement_holds"
    ADD CONSTRAINT "event_settlement_holds_screening_id_fkey" FOREIGN KEY ("screening_id") REFERENCES "public"."screenings"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."event_waitlist"
    ADD CONSTRAINT "event_waitlist_screening_id_fkey" FOREIGN KEY ("screening_id") REFERENCES "public"."screenings"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."feature_flags"
    ADD CONSTRAINT "feature_flags_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "public"."tenants"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."filmmaker_submissions"
    ADD CONSTRAINT "filmmaker_submissions_content_id_fkey" FOREIGN KEY ("content_id") REFERENCES "public"."content"("id");



ALTER TABLE ONLY "public"."filmmaker_submissions"
    ADD CONSTRAINT "filmmaker_submissions_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "public"."tenants"("id");



ALTER TABLE ONLY "public"."guest_payment_orders"
    ADD CONSTRAINT "guest_payment_orders_ticket_id_fkey" FOREIGN KEY ("ticket_id") REFERENCES "public"."screening_tickets"("id");



ALTER TABLE ONLY "public"."identity_verifications"
    ADD CONSTRAINT "identity_verifications_reviewed_by_fkey" FOREIGN KEY ("reviewed_by") REFERENCES "auth"."users"("id");



ALTER TABLE ONLY "public"."identity_verifications"
    ADD CONSTRAINT "identity_verifications_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "auth"."users"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."knowledgebase_articles"
    ADD CONSTRAINT "knowledgebase_articles_category_id_fkey" FOREIGN KEY ("category_id") REFERENCES "public"."knowledgebase_categories"("id") ON DELETE SET NULL;



ALTER TABLE ONLY "public"."knowledgebase_articles"
    ADD CONSTRAINT "knowledgebase_articles_created_by_fkey" FOREIGN KEY ("created_by") REFERENCES "auth"."users"("id") ON DELETE SET NULL;



ALTER TABLE ONLY "public"."knowledgebase_articles"
    ADD CONSTRAINT "knowledgebase_articles_updated_by_fkey" FOREIGN KEY ("updated_by") REFERENCES "auth"."users"("id") ON DELETE SET NULL;



ALTER TABLE ONLY "public"."live_payment_orders"
    ADD CONSTRAINT "live_payment_orders_screening_id_fkey" FOREIGN KEY ("screening_id") REFERENCES "public"."screenings"("id") ON DELETE RESTRICT;



ALTER TABLE ONLY "public"."live_payment_orders"
    ADD CONSTRAINT "live_payment_orders_stream_id_fkey" FOREIGN KEY ("stream_id") REFERENCES "public"."live_streams"("id") ON DELETE RESTRICT;



ALTER TABLE ONLY "public"."live_payment_orders"
    ADD CONSTRAINT "live_payment_orders_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "auth"."users"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."live_reactions"
    ADD CONSTRAINT "live_reactions_screening_id_fkey" FOREIGN KEY ("screening_id") REFERENCES "public"."screenings"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."live_streams"
    ADD CONSTRAINT "live_streams_creator_id_fkey" FOREIGN KEY ("creator_id") REFERENCES "auth"."users"("id");



ALTER TABLE ONLY "public"."live_streams"
    ADD CONSTRAINT "live_streams_screening_id_fkey" FOREIGN KEY ("screening_id") REFERENCES "public"."screenings"("id") ON DELETE SET NULL;



ALTER TABLE ONLY "public"."live_streams"
    ADD CONSTRAINT "live_streams_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "public"."tenants"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."loyalty_points"
    ADD CONSTRAINT "loyalty_points_ticket_id_fkey" FOREIGN KEY ("ticket_id") REFERENCES "public"."screening_tickets"("id") ON DELETE SET NULL;



ALTER TABLE ONLY "public"."media_processing_jobs"
    ADD CONSTRAINT "media_processing_jobs_content_id_fkey" FOREIGN KEY ("content_id") REFERENCES "public"."content"("id") ON DELETE RESTRICT;



ALTER TABLE ONLY "public"."media_processing_jobs"
    ADD CONSTRAINT "media_processing_jobs_upload_session_id_fkey" FOREIGN KEY ("upload_session_id") REFERENCES "public"."media_upload_sessions"("id") ON DELETE RESTRICT;



ALTER TABLE ONLY "public"."media_upload_sessions"
    ADD CONSTRAINT "media_upload_sessions_content_id_fkey" FOREIGN KEY ("content_id") REFERENCES "public"."content"("id") ON DELETE RESTRICT;



ALTER TABLE ONLY "public"."media_upload_sessions"
    ADD CONSTRAINT "media_upload_sessions_owner_id_fkey" FOREIGN KEY ("owner_id") REFERENCES "auth"."users"("id") ON DELETE RESTRICT;



ALTER TABLE ONLY "public"."media_upload_sessions"
    ADD CONSTRAINT "media_upload_sessions_studio_account_id_fkey" FOREIGN KEY ("studio_account_id") REFERENCES "public"."studio_accounts"("id") ON DELETE RESTRICT;



ALTER TABLE ONLY "public"."payment_provider_configs"
    ADD CONSTRAINT "payment_provider_configs_updated_by_fkey" FOREIGN KEY ("updated_by") REFERENCES "auth"."users"("id");



ALTER TABLE ONLY "public"."payment_refunds"
    ADD CONSTRAINT "payment_refunds_contribution_id_fkey" FOREIGN KEY ("contribution_id") REFERENCES "public"."event_contributions"("id") ON DELETE RESTRICT;



ALTER TABLE ONLY "public"."payment_refunds"
    ADD CONSTRAINT "payment_refunds_live_ticket_id_fkey" FOREIGN KEY ("live_ticket_id") REFERENCES "public"."tickets"("id");



ALTER TABLE ONLY "public"."payment_refunds"
    ADD CONSTRAINT "payment_refunds_requested_by_fkey" FOREIGN KEY ("requested_by") REFERENCES "auth"."users"("id");



ALTER TABLE ONLY "public"."payment_refunds"
    ADD CONSTRAINT "payment_refunds_ticket_id_fkey" FOREIGN KEY ("ticket_id") REFERENCES "public"."screening_tickets"("id");



ALTER TABLE ONLY "public"."payments"
    ADD CONSTRAINT "payments_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "public"."tenants"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."payments"
    ADD CONSTRAINT "payments_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "auth"."users"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."personal_wallet_accounts"
    ADD CONSTRAINT "personal_wallet_accounts_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "auth"."users"("id") ON DELETE RESTRICT;



ALTER TABLE ONLY "public"."personal_wallet_ledger"
    ADD CONSTRAINT "personal_wallet_ledger_related_contribution_id_fkey" FOREIGN KEY ("related_contribution_id") REFERENCES "public"."event_contributions"("id") ON DELETE RESTRICT;



ALTER TABLE ONLY "public"."personal_wallet_ledger"
    ADD CONSTRAINT "personal_wallet_ledger_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "auth"."users"("id") ON DELETE RESTRICT;



ALTER TABLE ONLY "public"."platform_feature_controls"
    ADD CONSTRAINT "platform_feature_controls_updated_by_fkey" FOREIGN KEY ("updated_by") REFERENCES "auth"."users"("id");



ALTER TABLE ONLY "public"."platform_release_audit"
    ADD CONSTRAINT "platform_release_audit_rollout_id_fkey" FOREIGN KEY ("rollout_id") REFERENCES "public"."platform_release_rollouts"("id") ON DELETE RESTRICT;



ALTER TABLE ONLY "public"."platform_release_observations"
    ADD CONSTRAINT "platform_release_observations_rollout_id_fkey" FOREIGN KEY ("rollout_id") REFERENCES "public"."platform_release_rollouts"("id") ON DELETE SET NULL;



ALTER TABLE ONLY "public"."platform_security_alerts"
    ADD CONSTRAINT "platform_security_alerts_actor_id_fkey" FOREIGN KEY ("actor_id") REFERENCES "auth"."users"("id") ON DELETE SET NULL;



ALTER TABLE ONLY "public"."platform_security_alerts"
    ADD CONSTRAINT "platform_security_alerts_resolved_by_fkey" FOREIGN KEY ("resolved_by") REFERENCES "auth"."users"("id") ON DELETE SET NULL;



ALTER TABLE ONLY "public"."platform_security_alerts"
    ADD CONSTRAINT "platform_security_alerts_source_audit_id_fkey" FOREIGN KEY ("source_audit_id") REFERENCES "public"."audit_logs"("id") ON DELETE SET NULL;



ALTER TABLE ONLY "public"."profiles"
    ADD CONSTRAINT "profiles_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "auth"."users"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."promo_codes"
    ADD CONSTRAINT "promo_codes_screening_id_fkey" FOREIGN KEY ("screening_id") REFERENCES "public"."screenings"("id") ON DELETE SET NULL;



ALTER TABLE ONLY "public"."promo_codes"
    ADD CONSTRAINT "promo_codes_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "public"."tenants"("id");



ALTER TABLE ONLY "public"."release_domains"
    ADD CONSTRAINT "release_domains_content_id_fkey" FOREIGN KEY ("content_id") REFERENCES "public"."content"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."revenue_splits"
    ADD CONSTRAINT "revenue_splits_content_id_fkey" FOREIGN KEY ("content_id") REFERENCES "public"."content"("id");



ALTER TABLE ONLY "public"."revenue_splits"
    ADD CONSTRAINT "revenue_splits_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "public"."tenants"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."screening_chat_messages"
    ADD CONSTRAINT "screening_chat_messages_moderated_by_fkey" FOREIGN KEY ("moderated_by") REFERENCES "auth"."users"("id") ON DELETE SET NULL;



ALTER TABLE ONLY "public"."screening_chat_messages"
    ADD CONSTRAINT "screening_chat_messages_screening_id_fkey" FOREIGN KEY ("screening_id") REFERENCES "public"."screenings"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."screening_chat_messages"
    ADD CONSTRAINT "screening_chat_messages_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "auth"."users"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."screening_comments"
    ADD CONSTRAINT "screening_comments_screening_id_fkey" FOREIGN KEY ("screening_id") REFERENCES "public"."screenings"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."screening_notifications"
    ADD CONSTRAINT "screening_notifications_screening_id_fkey" FOREIGN KEY ("screening_id") REFERENCES "public"."screenings"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."screening_playback_sessions"
    ADD CONSTRAINT "screening_playback_sessions_screening_id_fkey" FOREIGN KEY ("screening_id") REFERENCES "public"."screenings"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."screening_playback_sessions"
    ADD CONSTRAINT "screening_playback_sessions_ticket_id_fkey" FOREIGN KEY ("ticket_id") REFERENCES "public"."tickets"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."screening_poll_options"
    ADD CONSTRAINT "screening_poll_options_poll_id_fkey" FOREIGN KEY ("poll_id") REFERENCES "public"."screening_polls"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."screening_poll_votes"
    ADD CONSTRAINT "screening_poll_votes_option_fk" FOREIGN KEY ("poll_id", "option_id") REFERENCES "public"."screening_poll_options"("poll_id", "id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."screening_poll_votes"
    ADD CONSTRAINT "screening_poll_votes_poll_id_fkey" FOREIGN KEY ("poll_id") REFERENCES "public"."screening_polls"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."screening_poll_votes"
    ADD CONSTRAINT "screening_poll_votes_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "auth"."users"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."screening_polls"
    ADD CONSTRAINT "screening_polls_created_by_fkey" FOREIGN KEY ("created_by") REFERENCES "auth"."users"("id") ON DELETE RESTRICT;



ALTER TABLE ONLY "public"."screening_polls"
    ADD CONSTRAINT "screening_polls_screening_id_fkey" FOREIGN KEY ("screening_id") REFERENCES "public"."screenings"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."screening_seat_reservations"
    ADD CONSTRAINT "screening_seat_reservations_guest_payment_order_id_fkey" FOREIGN KEY ("guest_payment_order_id") REFERENCES "public"."guest_payment_orders"("id") ON DELETE SET NULL;



ALTER TABLE ONLY "public"."screening_seat_reservations"
    ADD CONSTRAINT "screening_seat_reservations_live_payment_order_id_fkey" FOREIGN KEY ("live_payment_order_id") REFERENCES "public"."live_payment_orders"("id") ON DELETE SET NULL;



ALTER TABLE ONLY "public"."screening_seat_reservations"
    ADD CONSTRAINT "screening_seat_reservations_screening_id_fkey" FOREIGN KEY ("screening_id") REFERENCES "public"."screenings"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."screening_seat_reservations"
    ADD CONSTRAINT "screening_seat_reservations_screening_ticket_id_fkey" FOREIGN KEY ("screening_ticket_id") REFERENCES "public"."screening_tickets"("id") ON DELETE SET NULL;



ALTER TABLE ONLY "public"."screening_seat_reservations"
    ADD CONSTRAINT "screening_seat_reservations_seat_id_fkey" FOREIGN KEY ("seat_id") REFERENCES "public"."screening_seats"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."screening_seat_reservations"
    ADD CONSTRAINT "screening_seat_reservations_ticket_id_fkey" FOREIGN KEY ("ticket_id") REFERENCES "public"."tickets"("id") ON DELETE SET NULL;



ALTER TABLE ONLY "public"."screening_seat_reservations"
    ADD CONSTRAINT "screening_seat_reservations_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "auth"."users"("id") ON DELETE SET NULL;



ALTER TABLE ONLY "public"."screening_seats"
    ADD CONSTRAINT "screening_seats_screening_id_fkey" FOREIGN KEY ("screening_id") REFERENCES "public"."screenings"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."screening_tickets"
    ADD CONSTRAINT "screening_tickets_screening_id_fkey" FOREIGN KEY ("screening_id") REFERENCES "public"."screenings"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."service_provider_bindings"
    ADD CONSTRAINT "service_provider_bindings_updated_by_fkey" FOREIGN KEY ("updated_by") REFERENCES "auth"."users"("id");



ALTER TABLE ONLY "public"."service_provider_secret_versions"
    ADD CONSTRAINT "service_provider_secret_versions_created_by_fkey" FOREIGN KEY ("created_by") REFERENCES "auth"."users"("id");



ALTER TABLE ONLY "public"."service_provider_secret_versions"
    ADD CONSTRAINT "service_provider_secret_versions_secret_ref_fkey" FOREIGN KEY ("secret_ref") REFERENCES "vault"."secrets"("id") ON DELETE RESTRICT;



ALTER TABLE ONLY "public"."stream_provider_event_logs"
    ADD CONSTRAINT "stream_provider_event_logs_stream_id_fkey" FOREIGN KEY ("stream_id") REFERENCES "public"."live_streams"("id") ON DELETE SET NULL;



ALTER TABLE ONLY "public"."studio_accounts"
    ADD CONSTRAINT "studio_accounts_payout_bank_secret_ref_fkey" FOREIGN KEY ("payout_bank_secret_ref") REFERENCES "vault"."secrets"("id") ON DELETE RESTRICT;



ALTER TABLE ONLY "public"."studio_accounts"
    ADD CONSTRAINT "studio_accounts_reviewed_by_fkey" FOREIGN KEY ("reviewed_by") REFERENCES "auth"."users"("id");



ALTER TABLE ONLY "public"."studio_accounts"
    ADD CONSTRAINT "studio_accounts_tax_secret_ref_fkey" FOREIGN KEY ("tax_secret_ref") REFERENCES "vault"."secrets"("id") ON DELETE RESTRICT;



ALTER TABLE ONLY "public"."studio_accounts"
    ADD CONSTRAINT "studio_accounts_verification_reviewed_by_fkey" FOREIGN KEY ("verification_reviewed_by") REFERENCES "auth"."users"("id");



ALTER TABLE ONLY "public"."studio_invitations"
    ADD CONSTRAINT "studio_invitations_invited_by_fkey" FOREIGN KEY ("invited_by") REFERENCES "auth"."users"("id");



ALTER TABLE ONLY "public"."studio_invitations"
    ADD CONSTRAINT "studio_invitations_invited_user_id_fkey" FOREIGN KEY ("invited_user_id") REFERENCES "auth"."users"("id") ON DELETE RESTRICT;



ALTER TABLE ONLY "public"."studio_invitations"
    ADD CONSTRAINT "studio_invitations_studio_account_id_fkey" FOREIGN KEY ("studio_account_id") REFERENCES "public"."studio_accounts"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."studio_memberships"
    ADD CONSTRAINT "studio_memberships_invited_by_fkey" FOREIGN KEY ("invited_by") REFERENCES "auth"."users"("id");



ALTER TABLE ONLY "public"."studio_memberships"
    ADD CONSTRAINT "studio_memberships_studio_account_id_fkey" FOREIGN KEY ("studio_account_id") REFERENCES "public"."studio_accounts"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."studio_memberships"
    ADD CONSTRAINT "studio_memberships_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "auth"."users"("id") ON DELETE RESTRICT;



ALTER TABLE ONLY "public"."subscription_plans"
    ADD CONSTRAINT "subscription_plans_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "public"."tenants"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."subscriptions"
    ADD CONSTRAINT "subscriptions_plan_id_fkey" FOREIGN KEY ("plan_id") REFERENCES "public"."subscription_plans"("id");



ALTER TABLE ONLY "public"."subscriptions"
    ADD CONSTRAINT "subscriptions_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "public"."tenants"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."subscriptions"
    ADD CONSTRAINT "subscriptions_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "auth"."users"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."support_agents"
    ADD CONSTRAINT "support_agents_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "auth"."users"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."support_messages"
    ADD CONSTRAINT "support_messages_sender_id_fkey" FOREIGN KEY ("sender_id") REFERENCES "auth"."users"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."support_messages"
    ADD CONSTRAINT "support_messages_ticket_id_fkey" FOREIGN KEY ("ticket_id") REFERENCES "public"."support_tickets"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."support_operating_hours"
    ADD CONSTRAINT "support_operating_hours_updated_by_fkey" FOREIGN KEY ("updated_by") REFERENCES "auth"."users"("id");



ALTER TABLE ONLY "public"."support_sla_escalation_events"
    ADD CONSTRAINT "support_sla_escalation_events_ticket_id_fkey" FOREIGN KEY ("ticket_id") REFERENCES "public"."support_tickets"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."support_tickets"
    ADD CONSTRAINT "support_tickets_assigned_agent_id_fkey" FOREIGN KEY ("assigned_agent_id") REFERENCES "public"."support_agents"("user_id") ON DELETE SET NULL;



ALTER TABLE ONLY "public"."support_tickets"
    ADD CONSTRAINT "support_tickets_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "auth"."users"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."tenants"
    ADD CONSTRAINT "tenants_owner_id_fkey" FOREIGN KEY ("owner_id") REFERENCES "auth"."users"("id");



ALTER TABLE ONLY "public"."tickets"
    ADD CONSTRAINT "tickets_content_id_fkey" FOREIGN KEY ("content_id") REFERENCES "public"."content"("id");



ALTER TABLE ONLY "public"."tickets"
    ADD CONSTRAINT "tickets_stream_id_fkey" FOREIGN KEY ("stream_id") REFERENCES "public"."live_streams"("id");



ALTER TABLE ONLY "public"."tickets"
    ADD CONSTRAINT "tickets_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "public"."tenants"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."tickets"
    ADD CONSTRAINT "tickets_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "auth"."users"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."user_roles"
    ADD CONSTRAINT "user_roles_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "auth"."users"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."wallet_ledger"
    ADD CONSTRAINT "wallet_ledger_event_contribution_id_fkey" FOREIGN KEY ("event_contribution_id") REFERENCES "public"."event_contributions"("id") ON DELETE RESTRICT;



ALTER TABLE ONLY "public"."wallet_topup_orders"
    ADD CONSTRAINT "wallet_topup_orders_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "auth"."users"("id") ON DELETE RESTRICT;



ALTER TABLE ONLY "public"."watch_history"
    ADD CONSTRAINT "watch_history_content_id_fkey" FOREIGN KEY ("content_id") REFERENCES "public"."content"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."watch_history"
    ADD CONSTRAINT "watch_history_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "public"."tenants"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."watch_history"
    ADD CONSTRAINT "watch_history_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "auth"."users"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."watch_party_participants"
    ADD CONSTRAINT "watch_party_participants_room_id_fkey" FOREIGN KEY ("room_id") REFERENCES "public"."watch_party_rooms"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."watch_party_rooms"
    ADD CONSTRAINT "watch_party_rooms_screening_id_fkey" FOREIGN KEY ("screening_id") REFERENCES "public"."screenings"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."watchlists"
    ADD CONSTRAINT "watchlists_content_id_fkey" FOREIGN KEY ("content_id") REFERENCES "public"."content"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."watchlists"
    ADD CONSTRAINT "watchlists_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "public"."tenants"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."watchlists"
    ADD CONSTRAINT "watchlists_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "auth"."users"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."withdrawal_requests"
    ADD CONSTRAINT "withdrawal_requests_account_secret_ref_fkey" FOREIGN KEY ("account_secret_ref") REFERENCES "vault"."secrets"("id") ON DELETE RESTRICT;



ALTER TABLE ONLY "public"."withdrawal_requests"
    ADD CONSTRAINT "withdrawal_requests_approved_by_fkey" FOREIGN KEY ("approved_by") REFERENCES "auth"."users"("id");



ALTER TABLE ONLY "public"."withdrawal_requests"
    ADD CONSTRAINT "withdrawal_requests_processing_by_fkey" FOREIGN KEY ("processing_by") REFERENCES "auth"."users"("id");



ALTER TABLE ONLY "public"."withdrawal_requests"
    ADD CONSTRAINT "withdrawal_requests_rejected_by_fkey" FOREIGN KEY ("rejected_by") REFERENCES "auth"."users"("id");



CREATE POLICY "Active release domains are publicly readable" ON "public"."release_domains" FOR SELECT USING (("status" = 'active'::"text"));



CREATE POLICY "Admins and owners delete banners" ON "public"."promo_banners" FOR DELETE TO "authenticated" USING ((("owner_id" = ( SELECT "auth"."uid"() AS "uid")) OR "public"."is_super_admin"(( SELECT "auth"."uid"() AS "uid"))));



CREATE POLICY "Admins and owners insert banners" ON "public"."promo_banners" FOR INSERT TO "authenticated" WITH CHECK ((("owner_id" = ( SELECT "auth"."uid"() AS "uid")) OR "public"."is_super_admin"(( SELECT "auth"."uid"() AS "uid"))));



CREATE POLICY "Admins and owners update banners" ON "public"."promo_banners" FOR UPDATE TO "authenticated" USING ((("owner_id" = ( SELECT "auth"."uid"() AS "uid")) OR "public"."is_super_admin"(( SELECT "auth"."uid"() AS "uid"))));



CREATE POLICY "Admins can grant creator role" ON "public"."user_roles" FOR INSERT TO "authenticated" WITH CHECK ((("role" = 'creator'::"public"."app_role") AND ("public"."has_role"(( SELECT "auth"."uid"() AS "uid"), 'super_admin'::"public"."app_role") OR "public"."has_role"(( SELECT "auth"."uid"() AS "uid"), 'platform_admin'::"public"."app_role"))));



CREATE POLICY "Admins can manage promo codes" ON "public"."promo_codes" USING ("public"."is_super_admin"(( SELECT "auth"."uid"() AS "uid")));



CREATE POLICY "Admins can review filmmaker applications" ON "public"."profiles" FOR UPDATE TO "authenticated" USING (("public"."has_role"(( SELECT "auth"."uid"() AS "uid"), 'super_admin'::"public"."app_role") OR "public"."has_role"(( SELECT "auth"."uid"() AS "uid"), 'platform_admin'::"public"."app_role"))) WITH CHECK (("public"."has_role"(( SELECT "auth"."uid"() AS "uid"), 'super_admin'::"public"."app_role") OR "public"."has_role"(( SELECT "auth"."uid"() AS "uid"), 'platform_admin'::"public"."app_role")));



CREATE POLICY "Admins can view all profiles" ON "public"."profiles" FOR SELECT TO "authenticated" USING (("public"."has_role"(( SELECT "auth"."uid"() AS "uid"), 'super_admin'::"public"."app_role") OR "public"."has_role"(( SELECT "auth"."uid"() AS "uid"), 'platform_admin'::"public"."app_role")));



CREATE POLICY "Admins can view all roles" ON "public"."user_roles" FOR SELECT TO "authenticated" USING ((("user_id" = ( SELECT "auth"."uid"() AS "uid")) OR "public"."has_role"(( SELECT "auth"."uid"() AS "uid"), 'super_admin'::"public"."app_role") OR "public"."has_role"(( SELECT "auth"."uid"() AS "uid"), 'platform_admin'::"public"."app_role")));



CREATE POLICY "Admins can view notifications" ON "public"."screening_notifications" FOR SELECT USING ("public"."is_super_admin"(( SELECT "auth"."uid"() AS "uid")));



CREATE POLICY "Anyone authed can view rooms" ON "public"."watch_party_rooms" FOR SELECT TO "authenticated" USING (true);



CREATE POLICY "Anyone can insert analytics" ON "public"."analytics_events" FOR INSERT WITH CHECK (true);



CREATE POLICY "Anyone can submit filmmaker applications" ON "public"."filmmaker_submissions" FOR INSERT WITH CHECK ((("submitter_email" IS NOT NULL) AND ("project_title" IS NOT NULL)));



CREATE POLICY "Anyone can subscribe to notifications" ON "public"."screening_notifications" FOR INSERT WITH CHECK (("email" IS NOT NULL));



CREATE POLICY "Anyone can view active free channels" ON "public"."channels" FOR SELECT TO "authenticated", "anon" USING ((("is_active" = true) AND ("monetization" = 'free'::"public"."monetization_type")));



CREATE POLICY "Anyone can view active plans" ON "public"."subscription_plans" FOR SELECT USING (("is_active" = true));



CREATE POLICY "Anyone can view feature flags" ON "public"."feature_flags" FOR SELECT USING (true);



CREATE POLICY "Anyone can view public settings" ON "public"."platform_settings" FOR SELECT USING (("is_public" = true));



CREATE POLICY "Anyone can view published content" ON "public"."content" FOR SELECT TO "authenticated", "anon" USING (("status" = 'published'::"public"."content_status"));



CREATE POLICY "Approved creators can delete their content" ON "public"."content" FOR DELETE TO "authenticated" USING ((("creator_id" = ( SELECT "auth"."uid"() AS "uid")) AND "public"."is_approved_creator"(( SELECT "auth"."uid"() AS "uid"))));



CREATE POLICY "Approved creators can insert their content" ON "public"."content" FOR INSERT TO "authenticated" WITH CHECK ((("creator_id" = ( SELECT "auth"."uid"() AS "uid")) AND "public"."is_approved_creator"(( SELECT "auth"."uid"() AS "uid"))));



CREATE POLICY "Approved creators can update their content" ON "public"."content" FOR UPDATE TO "authenticated" USING ((("creator_id" = ( SELECT "auth"."uid"() AS "uid")) AND "public"."is_approved_creator"(( SELECT "auth"."uid"() AS "uid")))) WITH CHECK ((("creator_id" = ( SELECT "auth"."uid"() AS "uid")) AND "public"."is_approved_creator"(( SELECT "auth"."uid"() AS "uid"))));



CREATE POLICY "Approved creators can view their own content lifecycle" ON "public"."content" FOR SELECT TO "authenticated" USING ((("creator_id" = ( SELECT "auth"."uid"() AS "uid")) AND "public"."is_approved_creator"(( SELECT "auth"."uid"() AS "uid"))));



CREATE POLICY "Authed post own reactions" ON "public"."live_reactions" FOR INSERT TO "authenticated" WITH CHECK ((( SELECT "auth"."uid"() AS "uid") = "user_id"));



CREATE POLICY "Authed users view participants" ON "public"."watch_party_participants" FOR SELECT TO "authenticated" USING (true);



CREATE POLICY "Authed view reactions" ON "public"."live_reactions" FOR SELECT TO "authenticated" USING (true);



CREATE POLICY "Creators can view own release domains" ON "public"."release_domains" FOR SELECT TO "authenticated" USING ((EXISTS ( SELECT 1
   FROM "public"."content" "c"
  WHERE (("c"."id" = "release_domains"."content_id") AND ("c"."creator_id" = ( SELECT "auth"."uid"() AS "uid"))))));



CREATE POLICY "Creators can view their own screenings" ON "public"."screenings" FOR SELECT TO "authenticated" USING ((EXISTS ( SELECT 1
   FROM "public"."content" "c"
  WHERE (("c"."id" = "screenings"."content_id") AND ("c"."creator_id" = ( SELECT "auth"."uid"() AS "uid"))))));



CREATE POLICY "Creators manage own release domains" ON "public"."release_domains" TO "authenticated" USING ((EXISTS ( SELECT 1
   FROM "public"."content" "c"
  WHERE (("c"."id" = "release_domains"."content_id") AND ("c"."creator_id" = ( SELECT "auth"."uid"() AS "uid")))))) WITH CHECK ((EXISTS ( SELECT 1
   FROM "public"."content" "c"
  WHERE (("c"."id" = "release_domains"."content_id") AND ("c"."creator_id" = ( SELECT "auth"."uid"() AS "uid"))))));



CREATE POLICY "Creators manage own streams" ON "public"."live_streams" TO "authenticated" USING (("creator_id" = ( SELECT "auth"."uid"() AS "uid"))) WITH CHECK (("creator_id" = ( SELECT "auth"."uid"() AS "uid")));



CREATE POLICY "Hosts update their rooms" ON "public"."watch_party_rooms" FOR UPDATE TO "authenticated" USING ((( SELECT "auth"."uid"() AS "uid") = "host_user_id"));



CREATE POLICY "Owners manage team" ON "public"."studio_members" TO "authenticated" USING ((("owner_id" = ( SELECT "auth"."uid"() AS "uid")) OR ("member_user_id" = ( SELECT "auth"."uid"() AS "uid")) OR "public"."is_super_admin"(( SELECT "auth"."uid"() AS "uid")))) WITH CHECK ((("owner_id" = ( SELECT "auth"."uid"() AS "uid")) OR "public"."is_super_admin"(( SELECT "auth"."uid"() AS "uid"))));



CREATE POLICY "Owners see blasts" ON "public"."fan_blasts" FOR SELECT TO "authenticated" USING ((("user_id" = ( SELECT "auth"."uid"() AS "uid")) OR "public"."is_super_admin"(( SELECT "auth"."uid"() AS "uid"))));



CREATE POLICY "Public can read enabled country currency rules" ON "public"."country_currency_rules" FOR SELECT TO "authenticated", "anon" USING (("enabled" = true));



CREATE POLICY "Public can view published non-private screenings" ON "public"."screenings" FOR SELECT TO "authenticated", "anon" USING ((("status" = 'published'::"text") AND (COALESCE("event_visibility", 'public'::"text") = ANY (ARRAY['public'::"text", 'unlisted'::"text"])) AND (COALESCE("invite_only", false) = false)));



CREATE POLICY "Public reads active banners" ON "public"."promo_banners" FOR SELECT USING (("is_active" OR ("owner_id" = ( SELECT "auth"."uid"() AS "uid")) OR "public"."is_super_admin"(( SELECT "auth"."uid"() AS "uid"))));



CREATE POLICY "Service role manages stream configs" ON "public"."stream_configs" TO "service_role" USING (true) WITH CHECK (true);



CREATE POLICY "Super admins can manage all content" ON "public"."content" TO "authenticated" USING ("public"."is_super_admin"(( SELECT "auth"."uid"() AS "uid"))) WITH CHECK ("public"."is_super_admin"(( SELECT "auth"."uid"() AS "uid")));



CREATE POLICY "Super admins can manage all roles" ON "public"."user_roles" USING ("public"."is_super_admin"(( SELECT "auth"."uid"() AS "uid")));



CREATE POLICY "Super admins can manage all screenings" ON "public"."screenings" TO "authenticated" USING ("public"."is_super_admin"(( SELECT "auth"."uid"() AS "uid"))) WITH CHECK ("public"."is_super_admin"(( SELECT "auth"."uid"() AS "uid")));



CREATE POLICY "Super admins can manage all tenants" ON "public"."tenants" USING ("public"."is_super_admin"(( SELECT "auth"."uid"() AS "uid")));



CREATE POLICY "Super admins can manage channels" ON "public"."channels" USING ("public"."is_super_admin"(( SELECT "auth"."uid"() AS "uid")));



CREATE POLICY "Super admins can manage feature flags" ON "public"."feature_flags" USING ("public"."is_super_admin"(( SELECT "auth"."uid"() AS "uid")));



CREATE POLICY "Super admins can manage filmmaker submissions" ON "public"."filmmaker_submissions" USING ("public"."is_super_admin"(( SELECT "auth"."uid"() AS "uid")));



CREATE POLICY "Super admins can manage payment gateways" ON "public"."payment_gateways" TO "authenticated" USING ("public"."is_super_admin"(( SELECT "auth"."uid"() AS "uid")));



CREATE POLICY "Super admins can manage plans" ON "public"."subscription_plans" USING ("public"."is_super_admin"(( SELECT "auth"."uid"() AS "uid")));



CREATE POLICY "Super admins can manage revenue splits" ON "public"."revenue_splits" USING ("public"."is_super_admin"(( SELECT "auth"."uid"() AS "uid")));



CREATE POLICY "Super admins can manage settings" ON "public"."platform_settings" USING ("public"."is_super_admin"(( SELECT "auth"."uid"() AS "uid")));



CREATE POLICY "Super admins can manage subscriptions" ON "public"."subscriptions" USING ("public"."is_super_admin"(( SELECT "auth"."uid"() AS "uid")));



CREATE POLICY "Super admins can manage tickets" ON "public"."tickets" TO "authenticated" USING ("public"."is_super_admin"(( SELECT "auth"."uid"() AS "uid")));



CREATE POLICY "Super admins can view all payments" ON "public"."payments" FOR SELECT TO "authenticated" USING ("public"."is_super_admin"(( SELECT "auth"."uid"() AS "uid")));



CREATE POLICY "Super admins can view all profiles" ON "public"."profiles" FOR SELECT USING ("public"."is_super_admin"(( SELECT "auth"."uid"() AS "uid")));



CREATE POLICY "Super admins can view all tickets" ON "public"."screening_tickets" FOR SELECT TO "authenticated" USING ("public"."is_super_admin"(( SELECT "auth"."uid"() AS "uid")));



CREATE POLICY "Super admins can view analytics" ON "public"."analytics_events" FOR SELECT USING ("public"."is_super_admin"(( SELECT "auth"."uid"() AS "uid")));



CREATE POLICY "Super admins can view audit logs" ON "public"."audit_logs" FOR SELECT USING ("public"."is_super_admin"(( SELECT "auth"."uid"() AS "uid")));



CREATE POLICY "Super admins manage all streams" ON "public"."live_streams" TO "authenticated" USING ("public"."is_super_admin"(( SELECT "auth"."uid"() AS "uid"))) WITH CHECK ("public"."is_super_admin"(( SELECT "auth"."uid"() AS "uid")));



CREATE POLICY "System can insert audit logs" ON "public"."audit_logs" FOR INSERT WITH CHECK (true);



CREATE POLICY "Tenant owners can update their tenant" ON "public"."tenants" FOR UPDATE USING ((( SELECT "auth"."uid"() AS "uid") = "owner_id"));



CREATE POLICY "Users can manage their watch history" ON "public"."watch_history" USING ((( SELECT "auth"."uid"() AS "uid") = "user_id"));



CREATE POLICY "Users can manage their watchlist" ON "public"."watchlists" USING ((( SELECT "auth"."uid"() AS "uid") = "user_id"));



CREATE POLICY "Users can update their own profile" ON "public"."profiles" FOR UPDATE TO "authenticated" USING ((( SELECT "auth"."uid"() AS "uid") = "user_id")) WITH CHECK ((( SELECT "auth"."uid"() AS "uid") = "user_id"));



CREATE POLICY "Users can view their own profile" ON "public"."profiles" FOR SELECT USING ((( SELECT "auth"."uid"() AS "uid") = "user_id"));



CREATE POLICY "Users can view their own roles" ON "public"."user_roles" FOR SELECT USING ((( SELECT "auth"."uid"() AS "uid") = "user_id"));



CREATE POLICY "Users can view their own submissions" ON "public"."filmmaker_submissions" FOR SELECT TO "authenticated" USING (("submitter_email" = (( SELECT "auth"."jwt"() AS "jwt") ->> 'email'::"text")));



CREATE POLICY "Users can view their own tickets" ON "public"."screening_tickets" FOR SELECT TO "authenticated" USING (((( SELECT "auth"."uid"() AS "uid") = "user_id") OR ("email" = (( SELECT "auth"."jwt"() AS "jwt") ->> 'email'::"text"))));



CREATE POLICY "Users can view their payments" ON "public"."payments" FOR SELECT TO "authenticated" USING ((( SELECT "auth"."uid"() AS "uid") = "user_id"));



CREATE POLICY "Users can view their subscriptions" ON "public"."subscriptions" FOR SELECT USING ((( SELECT "auth"."uid"() AS "uid") = "user_id"));



CREATE POLICY "Users can view their tickets" ON "public"."tickets" FOR SELECT TO "authenticated" USING ((( SELECT "auth"."uid"() AS "uid") = "user_id"));



CREATE POLICY "Users create their own rooms" ON "public"."watch_party_rooms" FOR INSERT TO "authenticated" WITH CHECK ((( SELECT "auth"."uid"() AS "uid") = "host_user_id"));



CREATE POLICY "Users join as themselves" ON "public"."watch_party_participants" FOR INSERT TO "authenticated" WITH CHECK ((( SELECT "auth"."uid"() AS "uid") = "user_id"));



CREATE POLICY "Users leave themselves" ON "public"."watch_party_participants" FOR DELETE TO "authenticated" USING ((( SELECT "auth"."uid"() AS "uid") = "user_id"));



CREATE POLICY "Users view own loyalty points" ON "public"."loyalty_points" FOR SELECT TO "authenticated" USING ((( SELECT "auth"."uid"() AS "uid") = "user_id"));



CREATE POLICY "admin withdrawals update" ON "public"."withdrawal_requests" FOR UPDATE TO "authenticated" USING ("public"."is_super_admin"(( SELECT "auth"."uid"() AS "uid")));



CREATE POLICY "admins manage studio accounts" ON "public"."studio_accounts" TO "authenticated" USING ("public"."is_super_admin"(( SELECT "auth"."uid"() AS "uid"))) WITH CHECK ("public"."is_super_admin"(( SELECT "auth"."uid"() AS "uid")));



CREATE POLICY "admins read waitlist" ON "public"."event_waitlist" FOR SELECT TO "authenticated" USING ("public"."is_super_admin"(( SELECT "auth"."uid"() AS "uid")));



ALTER TABLE "public"."analytics_events" ENABLE ROW LEVEL SECURITY;


CREATE POLICY "anyone joins waitlist" ON "public"."event_waitlist" FOR INSERT TO "authenticated", "anon" WITH CHECK ((("length"("email") >= 5) AND ("length"("email") <= 255)));



ALTER TABLE "public"."audit_logs" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."business_verifications" ENABLE ROW LEVEL SECURITY;


CREATE POLICY "business_verifications_owner_insert" ON "public"."business_verifications" FOR INSERT TO "authenticated" WITH CHECK ((("user_id" = ( SELECT ( SELECT "auth"."uid"() AS "uid") AS "uid")) AND ("status" = 'pending'::"text") AND ("reviewed_by" IS NULL) AND ("reviewed_at" IS NULL)));



CREATE POLICY "business_verifications_owner_select" ON "public"."business_verifications" FOR SELECT TO "authenticated" USING (("user_id" = ( SELECT ( SELECT "auth"."uid"() AS "uid") AS "uid")));



ALTER TABLE "public"."channels" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."content" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."content_rights_declarations" ENABLE ROW LEVEL SECURITY;


CREATE POLICY "content_rights_owner_read" ON "public"."content_rights_declarations" FOR SELECT TO "authenticated" USING (("creator_id" = ( SELECT "auth"."uid"() AS "uid")));



ALTER TABLE "public"."country_currency_rules" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."creator_content_lifecycle_audit" ENABLE ROW LEVEL SECURITY;


CREATE POLICY "creator_content_lifecycle_audit_owner_read" ON "public"."creator_content_lifecycle_audit" FOR SELECT TO "authenticated" USING ((EXISTS ( SELECT 1
   FROM "public"."content" "c"
  WHERE (("c"."id" = "creator_content_lifecycle_audit"."content_id") AND ("c"."creator_id" = ( SELECT "auth"."uid"() AS "uid"))))));



ALTER TABLE "public"."creator_gift_catalog" ENABLE ROW LEVEL SECURITY;


CREATE POLICY "creator_gift_catalog_admin_manage" ON "public"."creator_gift_catalog" TO "authenticated" USING ("public"."is_super_admin"(( SELECT "auth"."uid"() AS "uid"))) WITH CHECK ("public"."is_super_admin"(( SELECT "auth"."uid"() AS "uid")));



CREATE POLICY "creator_gift_catalog_public_read" ON "public"."creator_gift_catalog" FOR SELECT TO "authenticated", "anon" USING ("is_enabled");



ALTER TABLE "public"."creator_verification_audit" ENABLE ROW LEVEL SECURITY;


CREATE POLICY "creator_verification_audit_owner_read" ON "public"."creator_verification_audit" FOR SELECT TO "authenticated" USING ((EXISTS ( SELECT 1
   FROM "public"."creator_verification_cases" "c"
  WHERE (("c"."id" = "creator_verification_audit"."case_id") AND ("c"."user_id" = ( SELECT "auth"."uid"() AS "uid"))))));



CREATE POLICY "creator_verification_case_owner_read" ON "public"."creator_verification_cases" FOR SELECT TO "authenticated" USING (("user_id" = ( SELECT "auth"."uid"() AS "uid")));



ALTER TABLE "public"."creator_verification_cases" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."email_provider_configs" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."event_access_invites" ENABLE ROW LEVEL SECURITY;


CREATE POLICY "event_access_invites_creator_read" ON "public"."event_access_invites" FOR SELECT TO "authenticated" USING ((("invited_by" = ( SELECT "auth"."uid"() AS "uid")) OR (EXISTS ( SELECT 1
   FROM ("public"."screenings" "s"
     JOIN "public"."content" "c" ON (("c"."id" = "s"."content_id")))
  WHERE (("s"."id" = "event_access_invites"."screening_id") AND ("c"."creator_id" = ( SELECT "auth"."uid"() AS "uid"))))) OR (EXISTS ( SELECT 1
   FROM "public"."live_streams" "l"
  WHERE (("l"."id" = "event_access_invites"."live_stream_id") AND ("l"."creator_id" = ( SELECT "auth"."uid"() AS "uid")))))));



ALTER TABLE "public"."event_contributions" ENABLE ROW LEVEL SECURITY;


CREATE POLICY "event_contributions_creator_read" ON "public"."event_contributions" FOR SELECT TO "authenticated" USING (("creator_id" = ( SELECT "auth"."uid"() AS "uid")));



ALTER TABLE "public"."event_early_bird_reservations" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."event_notification_outbox" ENABLE ROW LEVEL SECURITY;


CREATE POLICY "event_notification_outbox_creator_read" ON "public"."event_notification_outbox" FOR SELECT TO "authenticated" USING (((EXISTS ( SELECT 1
   FROM ("public"."screenings" "s"
     JOIN "public"."content" "c" ON (("c"."id" = "s"."content_id")))
  WHERE (("s"."id" = "event_notification_outbox"."screening_id") AND ("c"."creator_id" = ( SELECT "auth"."uid"() AS "uid"))))) OR (EXISTS ( SELECT 1
   FROM "public"."live_streams" "l"
  WHERE (("l"."id" = "event_notification_outbox"."live_stream_id") AND ("l"."creator_id" = ( SELECT "auth"."uid"() AS "uid")))))));



ALTER TABLE "public"."event_settlement_holds" ENABLE ROW LEVEL SECURITY;


CREATE POLICY "event_settlement_holds_creator_read" ON "public"."event_settlement_holds" FOR SELECT TO "authenticated" USING (("creator_id" = ( SELECT "auth"."uid"() AS "uid")));



ALTER TABLE "public"."event_waitlist" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."fan_blasts" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."feature_flags" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."filmmaker_submissions" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."guest_payment_orders" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."identity_verifications" ENABLE ROW LEVEL SECURITY;


CREATE POLICY "identity_verifications_owner_insert" ON "public"."identity_verifications" FOR INSERT TO "authenticated" WITH CHECK ((("user_id" = ( SELECT ( SELECT "auth"."uid"() AS "uid") AS "uid")) AND ("status" = 'pending'::"text") AND ("reviewed_by" IS NULL) AND ("reviewed_at" IS NULL)));



CREATE POLICY "identity_verifications_owner_select" ON "public"."identity_verifications" FOR SELECT TO "authenticated" USING (("user_id" = ( SELECT ( SELECT "auth"."uid"() AS "uid") AS "uid")));



ALTER TABLE "public"."knowledgebase_articles" ENABLE ROW LEVEL SECURITY;


CREATE POLICY "knowledgebase_articles_admin_manage" ON "public"."knowledgebase_articles" TO "authenticated" USING ("public"."is_super_admin"(( SELECT "auth"."uid"() AS "uid"))) WITH CHECK ("public"."is_super_admin"(( SELECT "auth"."uid"() AS "uid")));



CREATE POLICY "knowledgebase_articles_audience_read_authenticated" ON "public"."knowledgebase_articles" FOR SELECT TO "authenticated" USING (("is_published" AND ("published_at" IS NOT NULL) AND ("published_at" <= "now"()) AND (("audience" = ANY (ARRAY['all'::"text", 'public'::"text", 'viewer'::"text"])) OR (("audience" = ANY (ARRAY['creator'::"text", 'studio'::"text"])) AND "public"."is_approved_creator"("auth"."uid"())) OR (("audience" = ANY (ARRAY['business'::"text", 'licensee_admin'::"text"])) AND "public"."has_role"("auth"."uid"(), 'licensee_admin'::"public"."app_role")) OR (("audience" = ANY (ARRAY['support'::"text", 'technical'::"text"])) AND "public"."is_active_support_agent"("auth"."uid"())) OR (("audience" = 'admin'::"text") AND ("public"."has_role"("auth"."uid"(), 'platform_admin'::"public"."app_role") OR "public"."has_role"("auth"."uid"(), 'super_admin'::"public"."app_role"))))));



CREATE POLICY "knowledgebase_articles_public_read_anon" ON "public"."knowledgebase_articles" FOR SELECT TO "anon" USING (("is_published" AND ("published_at" IS NOT NULL) AND ("published_at" <= "now"()) AND ("audience" = ANY (ARRAY['all'::"text", 'public'::"text", 'viewer'::"text"]))));



ALTER TABLE "public"."knowledgebase_categories" ENABLE ROW LEVEL SECURITY;


CREATE POLICY "knowledgebase_categories_admin_manage" ON "public"."knowledgebase_categories" TO "authenticated" USING ("public"."is_super_admin"(( SELECT "auth"."uid"() AS "uid"))) WITH CHECK ("public"."is_super_admin"(( SELECT "auth"."uid"() AS "uid")));



CREATE POLICY "knowledgebase_categories_public_read" ON "public"."knowledgebase_categories" FOR SELECT TO "authenticated", "anon" USING ("is_published");



ALTER TABLE "public"."live_payment_orders" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."live_reactions" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."live_streams" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."loyalty_points" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."media_processing_jobs" ENABLE ROW LEVEL SECURITY;


CREATE POLICY "media_processing_jobs_backend_only" ON "public"."media_processing_jobs" TO "authenticated", "anon" USING (false) WITH CHECK (false);



CREATE POLICY "media_upload_owner_read" ON "public"."media_upload_sessions" FOR SELECT TO "authenticated" USING (("owner_id" = ( SELECT "auth"."uid"() AS "uid")));



ALTER TABLE "public"."media_upload_sessions" ENABLE ROW LEVEL SECURITY;


CREATE POLICY "own ledger" ON "public"."wallet_ledger" FOR SELECT TO "authenticated" USING (((( SELECT "auth"."uid"() AS "uid") = "user_id") OR "public"."is_super_admin"(( SELECT "auth"."uid"() AS "uid"))));



CREATE POLICY "own studio account insert" ON "public"."studio_accounts" FOR INSERT TO "authenticated" WITH CHECK (((( SELECT "auth"."uid"() AS "uid") = "user_id") AND ("status" = 'pending'::"text")));



CREATE POLICY "own studio account read" ON "public"."studio_accounts" FOR SELECT TO "authenticated" USING ((( SELECT "auth"."uid"() AS "uid") = "user_id"));



CREATE POLICY "own studio account resubmit" ON "public"."studio_accounts" FOR UPDATE TO "authenticated" USING ((( SELECT "auth"."uid"() AS "uid") = "user_id")) WITH CHECK (((( SELECT "auth"."uid"() AS "uid") = "user_id") AND ("status" = 'pending'::"text")));



CREATE POLICY "own withdrawals read" ON "public"."withdrawal_requests" FOR SELECT TO "authenticated" USING (((( SELECT "auth"."uid"() AS "uid") = "user_id") OR "public"."is_super_admin"(( SELECT "auth"."uid"() AS "uid"))));



ALTER TABLE "public"."payment_gateways" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."payment_provider_configs" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."payment_refunds" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."payments" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."personal_wallet_accounts" ENABLE ROW LEVEL SECURITY;


CREATE POLICY "personal_wallet_accounts_owner_read" ON "public"."personal_wallet_accounts" FOR SELECT TO "authenticated" USING ((( SELECT "auth"."uid"() AS "uid") = "user_id"));



ALTER TABLE "public"."personal_wallet_ledger" ENABLE ROW LEVEL SECURITY;


CREATE POLICY "personal_wallet_ledger_owner_read" ON "public"."personal_wallet_ledger" FOR SELECT TO "authenticated" USING ((( SELECT "auth"."uid"() AS "uid") = "user_id"));



CREATE POLICY "platform admins can review studio accounts" ON "public"."studio_accounts" FOR SELECT TO "authenticated" USING (("public"."has_role"(( SELECT "auth"."uid"() AS "uid"), 'super_admin'::"public"."app_role") OR "public"."has_role"(( SELECT "auth"."uid"() AS "uid"), 'platform_admin'::"public"."app_role")));



ALTER TABLE "public"."platform_ai_policies" ENABLE ROW LEVEL SECURITY;


CREATE POLICY "platform_branding_public_read" ON "public"."platform_branding_registry" FOR SELECT TO "authenticated", "anon" USING (("is_public" = true));



ALTER TABLE "public"."platform_branding_registry" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."platform_feature_controls" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."platform_fx_rate_cache" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."platform_release_audit" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."platform_release_observations" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."platform_release_rollouts" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."platform_security_alerts" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."platform_settings" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."profiles" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."promo_banners" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."promo_codes" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."release_domains" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."revenue_splits" ENABLE ROW LEVEL SECURITY;


CREATE POLICY "screening_chat_host_update" ON "public"."screening_chat_messages" FOR UPDATE TO "authenticated" USING ((EXISTS ( SELECT 1
   FROM ("public"."screenings" "s"
     JOIN "public"."content" "c" ON (("c"."id" = "s"."content_id")))
  WHERE (("s"."id" = "screening_chat_messages"."screening_id") AND ("c"."creator_id" = "auth"."uid"()))))) WITH CHECK ((EXISTS ( SELECT 1
   FROM ("public"."screenings" "s"
     JOIN "public"."content" "c" ON (("c"."id" = "s"."content_id")))
  WHERE (("s"."id" = "screening_chat_messages"."screening_id") AND ("c"."creator_id" = "auth"."uid"())))));



CREATE POLICY "screening_chat_insert_verified_holder" ON "public"."screening_chat_messages" FOR INSERT TO "authenticated" WITH CHECK ((("user_id" = "auth"."uid"()) AND ((EXISTS ( SELECT 1
   FROM "public"."screening_tickets" "st"
  WHERE (("st"."screening_id" = "screening_chat_messages"."screening_id") AND ("st"."user_id" = "auth"."uid"()) AND ("st"."payment_status" = 'completed'::"text") AND ("st"."refunded_at" IS NULL) AND ("st"."expires_at" > "now"())))) OR (EXISTS ( SELECT 1
   FROM "public"."tickets" "t"
  WHERE (("t"."user_id" = "auth"."uid"()) AND ("t"."revoked_at" IS NULL) AND ("t"."valid_from" <= "now"()) AND ("t"."valid_until" > "now"()) AND (("t"."metadata" ->> 'screening_id'::"text") = ("screening_chat_messages"."screening_id")::"text")))))));



ALTER TABLE "public"."screening_chat_messages" ENABLE ROW LEVEL SECURITY;


CREATE POLICY "screening_chat_read_ticketed" ON "public"."screening_chat_messages" FOR SELECT TO "authenticated" USING ((("is_hidden" = false) OR (EXISTS ( SELECT 1
   FROM ("public"."screenings" "s"
     JOIN "public"."content" "c" ON (("c"."id" = "s"."content_id")))
  WHERE (("s"."id" = "screening_chat_messages"."screening_id") AND ("c"."creator_id" = "auth"."uid"()))))));



ALTER TABLE "public"."screening_comments" ENABLE ROW LEVEL SECURITY;


CREATE POLICY "screening_comments_visible_event_insert" ON "public"."screening_comments" FOR INSERT TO "authenticated", "anon" WITH CHECK ((("nickname" IS NOT NULL) AND (("length"("btrim"("nickname")) >= 1) AND ("length"("btrim"("nickname")) <= 80)) AND ("comment" IS NOT NULL) AND (("length"("btrim"("comment")) >= 1) AND ("length"("btrim"("comment")) <= 2000)) AND ((EXISTS ( SELECT 1
   FROM "public"."screenings" "s"
  WHERE (("s"."id" = "screening_comments"."screening_id") AND ("s"."status" = 'published'::"text") AND (COALESCE("s"."event_visibility", 'public'::"text") = ANY (ARRAY['public'::"text", 'unlisted'::"text"])) AND (COALESCE("s"."invite_only", false) = false)))) OR (("auth"."uid"() IS NOT NULL) AND (EXISTS ( SELECT 1
   FROM ("public"."screenings" "s"
     JOIN "public"."content" "c" ON (("c"."id" = "s"."content_id")))
  WHERE (("s"."id" = "screening_comments"."screening_id") AND ("c"."creator_id" = "auth"."uid"()))))) OR (("auth"."uid"() IS NOT NULL) AND (EXISTS ( SELECT 1
   FROM "public"."event_access_invites" "i"
  WHERE (("i"."screening_id" = "screening_comments"."screening_id") AND ("i"."invited_user_id" = "auth"."uid"()) AND ("i"."status" = 'accepted'::"text") AND (("i"."expires_at" IS NULL) OR ("i"."expires_at" > "now"())))))) OR (("auth"."uid"() IS NOT NULL) AND (EXISTS ( SELECT 1
   FROM "public"."screening_tickets" "t"
  WHERE (("t"."screening_id" = "screening_comments"."screening_id") AND ("t"."user_id" = "auth"."uid"()) AND ("t"."payment_status" = ANY (ARRAY['paid'::"text", 'completed'::"text", 'succeeded'::"text"])) AND ("t"."refunded_at" IS NULL))))))));



CREATE POLICY "screening_comments_visible_event_read" ON "public"."screening_comments" FOR SELECT TO "authenticated", "anon" USING (((EXISTS ( SELECT 1
   FROM "public"."screenings" "s"
  WHERE (("s"."id" = "screening_comments"."screening_id") AND ("s"."status" = 'published'::"text") AND (COALESCE("s"."event_visibility", 'public'::"text") = ANY (ARRAY['public'::"text", 'unlisted'::"text"])) AND (COALESCE("s"."invite_only", false) = false)))) OR (("auth"."uid"() IS NOT NULL) AND (EXISTS ( SELECT 1
   FROM ("public"."screenings" "s"
     JOIN "public"."content" "c" ON (("c"."id" = "s"."content_id")))
  WHERE (("s"."id" = "screening_comments"."screening_id") AND ("c"."creator_id" = "auth"."uid"()))))) OR (("auth"."uid"() IS NOT NULL) AND (EXISTS ( SELECT 1
   FROM "public"."event_access_invites" "i"
  WHERE (("i"."screening_id" = "screening_comments"."screening_id") AND ("i"."invited_user_id" = "auth"."uid"()) AND ("i"."status" = 'accepted'::"text") AND (("i"."expires_at" IS NULL) OR ("i"."expires_at" > "now"())))))) OR (("auth"."uid"() IS NOT NULL) AND (EXISTS ( SELECT 1
   FROM "public"."screening_tickets" "t"
  WHERE (("t"."screening_id" = "screening_comments"."screening_id") AND ("t"."user_id" = "auth"."uid"()) AND ("t"."payment_status" = ANY (ARRAY['paid'::"text", 'completed'::"text", 'succeeded'::"text"])) AND ("t"."refunded_at" IS NULL))))) OR "public"."is_super_admin"("auth"."uid"())));



ALTER TABLE "public"."screening_notifications" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."screening_playback_sessions" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."screening_poll_options" ENABLE ROW LEVEL SECURITY;


CREATE POLICY "screening_poll_options_host_manage" ON "public"."screening_poll_options" TO "authenticated" USING ((EXISTS ( SELECT 1
   FROM (("public"."screening_polls" "p"
     JOIN "public"."screenings" "s" ON (("s"."id" = "p"."screening_id")))
     JOIN "public"."content" "c" ON (("c"."id" = "s"."content_id")))
  WHERE (("p"."id" = "screening_poll_options"."poll_id") AND ("c"."creator_id" = "auth"."uid"()))))) WITH CHECK ((EXISTS ( SELECT 1
   FROM (("public"."screening_polls" "p"
     JOIN "public"."screenings" "s" ON (("s"."id" = "p"."screening_id")))
     JOIN "public"."content" "c" ON (("c"."id" = "s"."content_id")))
  WHERE (("p"."id" = "screening_poll_options"."poll_id") AND ("c"."creator_id" = "auth"."uid"())))));



CREATE POLICY "screening_poll_options_read" ON "public"."screening_poll_options" FOR SELECT TO "authenticated" USING ((EXISTS ( SELECT 1
   FROM "public"."screening_polls" "p"
  WHERE ("p"."id" = "screening_poll_options"."poll_id"))));



ALTER TABLE "public"."screening_poll_votes" ENABLE ROW LEVEL SECURITY;


CREATE POLICY "screening_poll_votes_read_self_or_host" ON "public"."screening_poll_votes" FOR SELECT TO "authenticated" USING ((("user_id" = "auth"."uid"()) OR (EXISTS ( SELECT 1
   FROM (("public"."screening_polls" "p"
     JOIN "public"."screenings" "s" ON (("s"."id" = "p"."screening_id")))
     JOIN "public"."content" "c" ON (("c"."id" = "s"."content_id")))
  WHERE (("p"."id" = "screening_poll_votes"."poll_id") AND ("c"."creator_id" = "auth"."uid"()))))));



ALTER TABLE "public"."screening_polls" ENABLE ROW LEVEL SECURITY;


CREATE POLICY "screening_polls_host_insert" ON "public"."screening_polls" FOR INSERT TO "authenticated" WITH CHECK ((("created_by" = "auth"."uid"()) AND (EXISTS ( SELECT 1
   FROM ("public"."screenings" "s"
     JOIN "public"."content" "c" ON (("c"."id" = "s"."content_id")))
  WHERE (("s"."id" = "screening_polls"."screening_id") AND ("c"."creator_id" = "auth"."uid"()))))));



CREATE POLICY "screening_polls_host_update" ON "public"."screening_polls" FOR UPDATE TO "authenticated" USING ((EXISTS ( SELECT 1
   FROM ("public"."screenings" "s"
     JOIN "public"."content" "c" ON (("c"."id" = "s"."content_id")))
  WHERE (("s"."id" = "screening_polls"."screening_id") AND ("c"."creator_id" = "auth"."uid"()))))) WITH CHECK ((EXISTS ( SELECT 1
   FROM ("public"."screenings" "s"
     JOIN "public"."content" "c" ON (("c"."id" = "s"."content_id")))
  WHERE (("s"."id" = "screening_polls"."screening_id") AND ("c"."creator_id" = "auth"."uid"())))));



CREATE POLICY "screening_polls_read_ticketed" ON "public"."screening_polls" FOR SELECT TO "authenticated" USING (((EXISTS ( SELECT 1
   FROM ("public"."screenings" "s"
     JOIN "public"."content" "c" ON (("c"."id" = "s"."content_id")))
  WHERE (("s"."id" = "screening_polls"."screening_id") AND ("c"."creator_id" = "auth"."uid"())))) OR (EXISTS ( SELECT 1
   FROM "public"."screening_tickets" "st"
  WHERE (("st"."screening_id" = "screening_polls"."screening_id") AND ("st"."user_id" = "auth"."uid"()) AND ("st"."payment_status" = 'completed'::"text") AND ("st"."refunded_at" IS NULL) AND ("st"."expires_at" > "now"())))) OR (EXISTS ( SELECT 1
   FROM "public"."tickets" "t"
  WHERE (("t"."user_id" = "auth"."uid"()) AND ("t"."revoked_at" IS NULL) AND ("t"."valid_from" <= "now"()) AND ("t"."valid_until" > "now"()) AND (("t"."metadata" ->> 'screening_id'::"text") = ("screening_polls"."screening_id")::"text"))))));



ALTER TABLE "public"."screening_seat_reservations" ENABLE ROW LEVEL SECURITY;


CREATE POLICY "screening_seat_reservations_read_owner_or_host" ON "public"."screening_seat_reservations" FOR SELECT TO "authenticated" USING ((("user_id" = "auth"."uid"()) OR (EXISTS ( SELECT 1
   FROM ("public"."screenings" "s"
     JOIN "public"."content" "c" ON (("c"."id" = "s"."content_id")))
  WHERE (("s"."id" = "screening_seat_reservations"."screening_id") AND ("c"."creator_id" = "auth"."uid"()))))));



ALTER TABLE "public"."screening_seats" ENABLE ROW LEVEL SECURITY;


CREATE POLICY "screening_seats_host_manage" ON "public"."screening_seats" TO "authenticated" USING ((EXISTS ( SELECT 1
   FROM ("public"."screenings" "s"
     JOIN "public"."content" "c" ON (("c"."id" = "s"."content_id")))
  WHERE (("s"."id" = "screening_seats"."screening_id") AND ("c"."creator_id" = "auth"."uid"()))))) WITH CHECK ((EXISTS ( SELECT 1
   FROM ("public"."screenings" "s"
     JOIN "public"."content" "c" ON (("c"."id" = "s"."content_id")))
  WHERE (("s"."id" = "screening_seats"."screening_id") AND ("c"."creator_id" = "auth"."uid"())))));



CREATE POLICY "screening_seats_read_authenticated" ON "public"."screening_seats" FOR SELECT TO "authenticated" USING (true);



ALTER TABLE "public"."screening_tickets" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."screenings" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."service_provider_bindings" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."service_provider_secret_versions" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."stream_configs" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."stream_provider_event_logs" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."studio_accounts" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."studio_invitations" ENABLE ROW LEVEL SECURITY;


CREATE POLICY "studio_invitations_backend_only" ON "public"."studio_invitations" TO "authenticated", "anon" USING (false) WITH CHECK (false);



ALTER TABLE "public"."studio_members" ENABLE ROW LEVEL SECURITY;


CREATE POLICY "studio_membership_self_read" ON "public"."studio_memberships" FOR SELECT TO "authenticated" USING ((("user_id" = ( SELECT "auth"."uid"() AS "uid")) OR (EXISTS ( SELECT 1
   FROM "public"."studio_memberships" "own"
  WHERE (("own"."studio_account_id" = "studio_memberships"."studio_account_id") AND ("own"."user_id" = ( SELECT "auth"."uid"() AS "uid")) AND ("own"."role" = ANY (ARRAY['OWNER'::"text", 'ADMIN'::"text"])) AND ("own"."revoked_at" IS NULL) AND ("own"."accepted_at" IS NOT NULL))))));



ALTER TABLE "public"."studio_memberships" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."subscription_plans" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."subscriptions" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."support_agents" ENABLE ROW LEVEL SECURITY;


CREATE POLICY "support_agents_admin_manage" ON "public"."support_agents" TO "authenticated" USING ("public"."is_super_admin"(( SELECT "auth"."uid"() AS "uid"))) WITH CHECK ("public"."is_super_admin"(( SELECT "auth"."uid"() AS "uid")));



CREATE POLICY "support_agents_read_self" ON "public"."support_agents" FOR SELECT TO "authenticated" USING (("user_id" = ( SELECT "auth"."uid"() AS "uid")));



ALTER TABLE "public"."support_messages" ENABLE ROW LEVEL SECURITY;


CREATE POLICY "support_messages_create_agent" ON "public"."support_messages" FOR INSERT TO "authenticated" WITH CHECK ((("sender_id" = ( SELECT "auth"."uid"() AS "uid")) AND (EXISTS ( SELECT 1
   FROM "public"."support_agents" "a"
  WHERE (("a"."user_id" = ( SELECT "auth"."uid"() AS "uid")) AND "a"."is_active"))) AND (EXISTS ( SELECT 1
   FROM "public"."support_tickets" "t"
  WHERE (("t"."id" = "support_messages"."ticket_id") AND ("t"."assigned_agent_id" = ( SELECT "auth"."uid"() AS "uid"))))) AND ("cardinality"("attachment_paths") <= 5) AND (NOT (EXISTS ( SELECT 1
   FROM "unnest"("support_messages"."attachment_paths") "p"("p")
  WHERE (("split_part"("p"."p", '/'::"text", 1) <> ("support_messages"."ticket_id")::"text") OR ("split_part"("p"."p", '/'::"text", 2) <> ("support_messages"."sender_id")::"text") OR ("p"."p" !~ '^[0-9a-f-]{36}/[0-9a-f-]{36}/[A-Za-z0-9._-]{1,180}$'::"text")))))));



CREATE POLICY "support_messages_create_owner_or_agent" ON "public"."support_messages" FOR INSERT TO "authenticated" WITH CHECK ((("sender_id" = ( SELECT "auth"."uid"() AS "uid")) AND ("is_internal" = false) AND ("cardinality"("attachment_paths") <= 5) AND (NOT (EXISTS ( SELECT 1
   FROM "unnest"("support_messages"."attachment_paths") "p"("p")
  WHERE (("split_part"("p"."p", '/'::"text", 1) <> ("support_messages"."ticket_id")::"text") OR ("split_part"("p"."p", '/'::"text", 2) <> ("support_messages"."sender_id")::"text") OR ("p"."p" !~ '^[0-9a-f-]{36}/[0-9a-f-]{36}/[A-Za-z0-9._-]{1,180}$'::"text"))))) AND (EXISTS ( SELECT 1
   FROM "public"."support_tickets" "t"
  WHERE (("t"."id" = "support_messages"."ticket_id") AND ("t"."user_id" = ( SELECT "auth"."uid"() AS "uid")) AND ("t"."status" <> 'closed'::"text"))))));



CREATE POLICY "support_messages_read_owner_or_agent" ON "public"."support_messages" FOR SELECT TO "authenticated" USING (((EXISTS ( SELECT 1
   FROM "public"."support_tickets" "t"
  WHERE (("t"."id" = "support_messages"."ticket_id") AND (("t"."user_id" = ( SELECT "auth"."uid"() AS "uid")) OR (EXISTS ( SELECT 1
           FROM "public"."support_agents" "a"
          WHERE (("a"."user_id" = ( SELECT "auth"."uid"() AS "uid")) AND "a"."is_active"))))))) AND ((NOT "is_internal") OR (EXISTS ( SELECT 1
   FROM "public"."support_agents" "a"
  WHERE (("a"."user_id" = ( SELECT "auth"."uid"() AS "uid")) AND "a"."is_active"))))));



ALTER TABLE "public"."support_operating_hours" ENABLE ROW LEVEL SECURITY;


CREATE POLICY "support_operating_hours_admin_manage" ON "public"."support_operating_hours" TO "authenticated" USING ("public"."is_super_admin"(( SELECT "auth"."uid"() AS "uid"))) WITH CHECK ("public"."is_super_admin"(( SELECT "auth"."uid"() AS "uid")));



CREATE POLICY "support_operating_hours_public_read" ON "public"."support_operating_hours" FOR SELECT TO "authenticated", "anon" USING (true);



CREATE POLICY "support_sla_escalation_admin_read" ON "public"."support_sla_escalation_events" FOR SELECT TO "authenticated" USING (("public"."is_super_admin"(( SELECT "auth"."uid"() AS "uid")) OR (EXISTS ( SELECT 1
   FROM ("public"."support_tickets" "t"
     JOIN "public"."support_agents" "a" ON ((("a"."user_id" = ( SELECT "auth"."uid"() AS "uid")) AND ("a"."is_active" = true))))
  WHERE (("t"."id" = "support_sla_escalation_events"."ticket_id") AND ("t"."assigned_agent_id" = ( SELECT "auth"."uid"() AS "uid")))))));



ALTER TABLE "public"."support_sla_escalation_events" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."support_sla_policies" ENABLE ROW LEVEL SECURITY;


CREATE POLICY "support_sla_policies_admin_manage" ON "public"."support_sla_policies" TO "authenticated" USING ("public"."is_super_admin"(( SELECT "auth"."uid"() AS "uid"))) WITH CHECK ("public"."is_super_admin"(( SELECT "auth"."uid"() AS "uid")));



ALTER TABLE "public"."support_tickets" ENABLE ROW LEVEL SECURITY;


CREATE POLICY "support_tickets_create_owner" ON "public"."support_tickets" FOR INSERT TO "authenticated" WITH CHECK ((("user_id" = ( SELECT "auth"."uid"() AS "uid")) AND ("assigned_agent_id" IS NULL) AND ("status" = 'open'::"text") AND ("priority" = 'normal'::"text") AND ("department" = 'general'::"text") AND ("resolved_at" IS NULL) AND ("closed_at" IS NULL) AND ("escalated_at" IS NULL) AND ("first_responded_at" IS NULL)));



CREATE POLICY "support_tickets_read_owner_or_agent" ON "public"."support_tickets" FOR SELECT TO "authenticated" USING ((("user_id" = ( SELECT "auth"."uid"() AS "uid")) OR (EXISTS ( SELECT 1
   FROM "public"."support_agents" "a"
  WHERE (("a"."user_id" = ( SELECT "auth"."uid"() AS "uid")) AND "a"."is_active")))));



CREATE POLICY "support_tickets_update_agent" ON "public"."support_tickets" FOR UPDATE TO "authenticated" USING (((EXISTS ( SELECT 1
   FROM "public"."support_agents" "a"
  WHERE (("a"."user_id" = ( SELECT "auth"."uid"() AS "uid")) AND "a"."is_active"))) AND (("assigned_agent_id" IS NULL) OR ("assigned_agent_id" = ( SELECT "auth"."uid"() AS "uid"))))) WITH CHECK (((EXISTS ( SELECT 1
   FROM "public"."support_agents" "a"
  WHERE (("a"."user_id" = ( SELECT "auth"."uid"() AS "uid")) AND "a"."is_active"))) AND ("assigned_agent_id" = ( SELECT "auth"."uid"() AS "uid"))));



ALTER TABLE "public"."tenants" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."tickets" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."user_roles" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."wallet_ledger" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."wallet_topup_orders" ENABLE ROW LEVEL SECURITY;


CREATE POLICY "wallet_topup_orders_owner_read" ON "public"."wallet_topup_orders" FOR SELECT TO "authenticated" USING ((( SELECT "auth"."uid"() AS "uid") = "user_id"));



ALTER TABLE "public"."watch_history" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."watch_party_participants" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."watch_party_rooms" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."watchlists" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."withdrawal_requests" ENABLE ROW LEVEL SECURITY;


GRANT USAGE ON SCHEMA "public" TO "postgres";
GRANT USAGE ON SCHEMA "public" TO "anon";
GRANT USAGE ON SCHEMA "public" TO "authenticated";
GRANT USAGE ON SCHEMA "public" TO "service_role";



REVOKE ALL ON FUNCTION "public"."accept_studio_invitation"("p_invitation_id" "uuid", "p_user_id" "uuid", "p_email" "text") FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."accept_studio_invitation"("p_invitation_id" "uuid", "p_user_id" "uuid", "p_email" "text") TO "service_role";



REVOKE ALL ON FUNCTION "public"."accept_studio_invites"() FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."accept_studio_invites"() TO "authenticated";
GRANT ALL ON FUNCTION "public"."accept_studio_invites"() TO "service_role";



REVOKE ALL ON FUNCTION "public"."admin_configure_email_provider"("p_test_secret" "text", "p_live_secret" "text", "p_from_name" "text", "p_from_email" "text", "p_reply_to" "text", "p_enabled" boolean, "p_live" boolean) FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."admin_configure_email_provider"("p_test_secret" "text", "p_live_secret" "text", "p_from_name" "text", "p_from_email" "text", "p_reply_to" "text", "p_enabled" boolean, "p_live" boolean) TO "service_role";



REVOKE ALL ON FUNCTION "public"."admin_configure_payment_provider"("p_provider" "text", "p_test_public_key" "text", "p_test_secret" "text", "p_live_public_key" "text", "p_live_secret" "text", "p_webhook_secret" "text", "p_enabled" boolean, "p_live" boolean) FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."admin_configure_payment_provider"("p_provider" "text", "p_test_public_key" "text", "p_test_secret" "text", "p_live_public_key" "text", "p_live_secret" "text", "p_webhook_secret" "text", "p_enabled" boolean, "p_live" boolean) TO "service_role";



REVOKE ALL ON FUNCTION "public"."admin_configure_service_provider"("p_capability" "text", "p_provider_key" "text", "p_enabled" boolean, "p_is_live" boolean, "p_base_url" "text", "p_endpoints" "jsonb", "p_settings" "jsonb", "p_credential" "text", "p_webhook_secret" "text", "p_remove" boolean) FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."admin_configure_service_provider"("p_capability" "text", "p_provider_key" "text", "p_enabled" boolean, "p_is_live" boolean, "p_base_url" "text", "p_endpoints" "jsonb", "p_settings" "jsonb", "p_credential" "text", "p_webhook_secret" "text", "p_remove" boolean) TO "service_role";



REVOKE ALL ON FUNCTION "public"."admin_configure_service_provider_modes"("p_capability" "text", "p_provider_key" "text", "p_enabled" boolean, "p_is_live" boolean, "p_base_url" "text", "p_endpoints" "jsonb", "p_settings" "jsonb", "p_test_credential" "text", "p_live_credential" "text", "p_test_webhook_secret" "text", "p_live_webhook_secret" "text", "p_remove" boolean) FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."admin_configure_service_provider_modes"("p_capability" "text", "p_provider_key" "text", "p_enabled" boolean, "p_is_live" boolean, "p_base_url" "text", "p_endpoints" "jsonb", "p_settings" "jsonb", "p_test_credential" "text", "p_live_credential" "text", "p_test_webhook_secret" "text", "p_live_webhook_secret" "text", "p_remove" boolean) TO "service_role";



REVOKE ALL ON FUNCTION "public"."admin_configure_service_provider_modes_with_priority"("p_capability" "text", "p_provider_key" "text", "p_enabled" boolean, "p_is_live" boolean, "p_base_url" "text", "p_endpoints" "jsonb", "p_settings" "jsonb", "p_test_credential" "text", "p_live_credential" "text", "p_test_webhook_secret" "text", "p_live_webhook_secret" "text", "p_priority" integer) FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."admin_configure_service_provider_modes_with_priority"("p_capability" "text", "p_provider_key" "text", "p_enabled" boolean, "p_is_live" boolean, "p_base_url" "text", "p_endpoints" "jsonb", "p_settings" "jsonb", "p_test_credential" "text", "p_live_credential" "text", "p_test_webhook_secret" "text", "p_live_webhook_secret" "text", "p_priority" integer) TO "authenticated";
GRANT ALL ON FUNCTION "public"."admin_configure_service_provider_modes_with_priority"("p_capability" "text", "p_provider_key" "text", "p_enabled" boolean, "p_is_live" boolean, "p_base_url" "text", "p_endpoints" "jsonb", "p_settings" "jsonb", "p_test_credential" "text", "p_live_credential" "text", "p_test_webhook_secret" "text", "p_live_webhook_secret" "text", "p_priority" integer) TO "service_role";



REVOKE ALL ON FUNCTION "public"."admin_list_tenants"() FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."admin_list_tenants"() TO "authenticated";
GRANT ALL ON FUNCTION "public"."admin_list_tenants"() TO "service_role";



REVOKE ALL ON FUNCTION "public"."admin_set_tenant_status"("p_tenant_id" "uuid", "p_is_active" boolean) FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."admin_set_tenant_status"("p_tenant_id" "uuid", "p_is_active" boolean) TO "authenticated";
GRANT ALL ON FUNCTION "public"."admin_set_tenant_status"("p_tenant_id" "uuid", "p_is_active" boolean) TO "service_role";



REVOKE ALL ON FUNCTION "public"."admin_upsert_country_currency_rule"("p_country_code" "text", "p_currency_code" "text", "p_currency_symbol" "text", "p_locale_code" "text", "p_timezone_name" "text", "p_enabled" boolean, "p_reason" "text") FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."admin_upsert_country_currency_rule"("p_country_code" "text", "p_currency_code" "text", "p_currency_symbol" "text", "p_locale_code" "text", "p_timezone_name" "text", "p_enabled" boolean, "p_reason" "text") TO "service_role";



REVOKE ALL ON FUNCTION "public"."admin_upsert_feature_control"("p_feature_key" "text", "p_enabled" boolean, "p_rollout_percentage" integer, "p_release_state" "text", "p_config" "jsonb", "p_reason" "text") FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."admin_upsert_feature_control"("p_feature_key" "text", "p_enabled" boolean, "p_rollout_percentage" integer, "p_release_state" "text", "p_config" "jsonb", "p_reason" "text") TO "service_role";



REVOKE ALL ON FUNCTION "public"."apply_stream_provider_event"("p_provider_key" "text", "p_provider_reference" "text", "p_event_id" "text", "p_event_type" "text", "p_payload" "jsonb") FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."apply_stream_provider_event"("p_provider_key" "text", "p_provider_reference" "text", "p_event_id" "text", "p_event_type" "text", "p_payload" "jsonb") TO "service_role";



REVOKE ALL ON FUNCTION "public"."apply_support_ticket_sla"() FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."apply_support_ticket_sla"() TO "service_role";



REVOKE ALL ON FUNCTION "public"."assert_personal_wallet_ticket_owner"("p_user_id" "uuid") FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."assert_personal_wallet_ticket_owner"("p_user_id" "uuid") TO "authenticated";
GRANT ALL ON FUNCTION "public"."assert_personal_wallet_ticket_owner"("p_user_id" "uuid") TO "service_role";



GRANT ALL ON FUNCTION "public"."audit_creator_content_insert"() TO "anon";
GRANT ALL ON FUNCTION "public"."audit_creator_content_insert"() TO "authenticated";
GRANT ALL ON FUNCTION "public"."audit_creator_content_insert"() TO "service_role";



REVOKE ALL ON FUNCTION "public"."authorize_legacy_screening_ticket_playback"("p_watch_code" "text", "p_email" "text", "p_session_token_hash" "text", "p_country_code" "text", "p_provider_expires_at" timestamp with time zone) FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."authorize_legacy_screening_ticket_playback"("p_watch_code" "text", "p_email" "text", "p_session_token_hash" "text", "p_country_code" "text", "p_provider_expires_at" timestamp with time zone) TO "service_role";



REVOKE ALL ON FUNCTION "public"."authorize_screening_ticket_playback"("p_screening_id" "uuid", "p_session_token_hash" "text", "p_country_code" "text", "p_mode" "text") FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."authorize_screening_ticket_playback"("p_screening_id" "uuid", "p_session_token_hash" "text", "p_country_code" "text", "p_mode" "text") TO "authenticated";
GRANT ALL ON FUNCTION "public"."authorize_screening_ticket_playback"("p_screening_id" "uuid", "p_session_token_hash" "text", "p_country_code" "text", "p_mode" "text") TO "service_role";



REVOKE ALL ON FUNCTION "public"."capture_canary_health_anomaly"() FROM PUBLIC;



REVOKE ALL ON FUNCTION "public"."capture_platform_security_alert"() FROM PUBLIC;



REVOKE ALL ON FUNCTION "public"."cast_screening_poll_vote"("p_poll_id" "uuid", "p_option_id" "uuid") FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."cast_screening_poll_vote"("p_poll_id" "uuid", "p_option_id" "uuid") TO "service_role";
GRANT ALL ON FUNCTION "public"."cast_screening_poll_vote"("p_poll_id" "uuid", "p_option_id" "uuid") TO "authenticated";



GRANT ALL ON TABLE "public"."event_notification_outbox" TO "service_role";



REVOKE ALL ON FUNCTION "public"."claim_event_notification_outbox"("p_limit" integer) FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."claim_event_notification_outbox"("p_limit" integer) TO "service_role";



REVOKE ALL ON FUNCTION "public"."claim_free_live_ticket"("p_screening_id" "uuid") FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."claim_free_live_ticket"("p_screening_id" "uuid") TO "authenticated";
GRANT ALL ON FUNCTION "public"."claim_free_live_ticket"("p_screening_id" "uuid") TO "service_role";



REVOKE ALL ON FUNCTION "public"."claim_free_replay_ticket"("p_screening_id" "uuid") FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."claim_free_replay_ticket"("p_screening_id" "uuid") TO "authenticated";
GRANT ALL ON FUNCTION "public"."claim_free_replay_ticket"("p_screening_id" "uuid") TO "service_role";



REVOKE ALL ON FUNCTION "public"."claim_guest_tickets"() FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."claim_guest_tickets"() TO "authenticated";
GRANT ALL ON FUNCTION "public"."claim_guest_tickets"() TO "service_role";



REVOKE ALL ON FUNCTION "public"."claim_live_guest_ticket"("p_token_hash" "text") FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."claim_live_guest_ticket"("p_token_hash" "text") TO "authenticated";
GRANT ALL ON FUNCTION "public"."claim_live_guest_ticket"("p_token_hash" "text") TO "service_role";



REVOKE ALL ON FUNCTION "public"."claim_live_payment_email"("p_reference" "text") FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."claim_live_payment_email"("p_reference" "text") TO "service_role";



GRANT ALL ON TABLE "public"."media_processing_jobs" TO "service_role";



REVOKE ALL ON FUNCTION "public"."claim_media_processing_jobs"("p_worker" "text", "p_limit" integer) FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."claim_media_processing_jobs"("p_worker" "text", "p_limit" integer) TO "service_role";



REVOKE ALL ON FUNCTION "public"."complete_event_contribution"("p_reference" "text", "p_transaction_id" "text", "p_amount_minor" bigint, "p_currency" "text") FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."complete_event_contribution"("p_reference" "text", "p_transaction_id" "text", "p_amount_minor" bigint, "p_currency" "text") TO "service_role";



REVOKE ALL ON FUNCTION "public"."complete_guest_payment_order"("p_reference" "text", "p_transaction_id" "text", "p_amount_minor" bigint, "p_currency" "text") FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."complete_guest_payment_order"("p_reference" "text", "p_transaction_id" "text", "p_amount_minor" bigint, "p_currency" "text") TO "service_role";



REVOKE ALL ON FUNCTION "public"."complete_live_payment_order"("p_reference" "text", "p_transaction_id" "text", "p_amount_minor" bigint, "p_currency" "text") FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."complete_live_payment_order"("p_reference" "text", "p_transaction_id" "text", "p_amount_minor" bigint, "p_currency" "text") TO "service_role";



REVOKE ALL ON FUNCTION "public"."complete_live_payment_order"("p_reference" "text", "p_transaction_id" "text", "p_amount_minor" bigint, "p_currency" "text", "p_claim_token_hash" "text") FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."complete_live_payment_order"("p_reference" "text", "p_transaction_id" "text", "p_amount_minor" bigint, "p_currency" "text", "p_claim_token_hash" "text") TO "service_role";



REVOKE ALL ON FUNCTION "public"."complete_payment_refund"("p_refund_id" "uuid", "p_provider_refund_id" "text") FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."complete_payment_refund"("p_refund_id" "uuid", "p_provider_refund_id" "text") TO "service_role";



REVOKE ALL ON FUNCTION "public"."confirm_event_delivery"("p_screening_id" "uuid", "p_live_stream_id" "uuid", "p_evidence" "jsonb") FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."confirm_event_delivery"("p_screening_id" "uuid", "p_live_stream_id" "uuid", "p_evidence" "jsonb") TO "service_role";



REVOKE ALL ON FUNCTION "public"."create_creator_screening"("p_content_id" "uuid", "p_screening_date" timestamp with time zone, "p_location_pricing" "jsonb", "p_event_type" "text", "p_slug" "text") FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."create_creator_screening"("p_content_id" "uuid", "p_screening_date" timestamp with time zone, "p_location_pricing" "jsonb", "p_event_type" "text", "p_slug" "text") TO "authenticated";
GRANT ALL ON FUNCTION "public"."create_creator_screening"("p_content_id" "uuid", "p_screening_date" timestamp with time zone, "p_location_pricing" "jsonb", "p_event_type" "text", "p_slug" "text") TO "service_role";



REVOKE ALL ON FUNCTION "public"."create_creator_submission"("_application" "jsonb") FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."create_creator_submission"("_application" "jsonb") TO "authenticated";
GRANT ALL ON FUNCTION "public"."create_creator_submission"("_application" "jsonb") TO "service_role";



REVOKE ALL ON FUNCTION "public"."create_guest_payment_order"("p_provider" "text", "p_reference" "text", "p_screening_id" "uuid", "p_tenant_id" "uuid", "p_email" "text", "p_amount_minor" bigint, "p_currency" "text", "p_location" "text", "p_ticket_code" "text", "p_watch_code" "text") FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."create_guest_payment_order"("p_provider" "text", "p_reference" "text", "p_screening_id" "uuid", "p_tenant_id" "uuid", "p_email" "text", "p_amount_minor" bigint, "p_currency" "text", "p_location" "text", "p_ticket_code" "text", "p_watch_code" "text") TO "service_role";



REVOKE ALL ON FUNCTION "public"."create_guest_payment_order_v2"("p_provider" "text", "p_reference" "text", "p_screening_id" "uuid", "p_tenant_id" "uuid", "p_email" "text", "p_amount_minor" bigint, "p_amount_major" numeric, "p_currency" "text", "p_location" "text", "p_ticket_code" "text", "p_watch_code" "text", "p_app_origin" "text") FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."create_guest_payment_order_v2"("p_provider" "text", "p_reference" "text", "p_screening_id" "uuid", "p_tenant_id" "uuid", "p_email" "text", "p_amount_minor" bigint, "p_amount_major" numeric, "p_currency" "text", "p_location" "text", "p_ticket_code" "text", "p_watch_code" "text", "p_app_origin" "text") TO "service_role";



REVOKE ALL ON FUNCTION "public"."create_guest_payment_order_v3"("p_provider" "text", "p_reference" "text", "p_screening_id" "uuid", "p_tenant_id" "uuid", "p_email" "text", "p_amount_minor" bigint, "p_amount_major" numeric, "p_platform_fee_major" numeric, "p_currency" "text", "p_location" "text", "p_ticket_code" "text", "p_watch_code" "text", "p_app_origin" "text") FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."create_guest_payment_order_v3"("p_provider" "text", "p_reference" "text", "p_screening_id" "uuid", "p_tenant_id" "uuid", "p_email" "text", "p_amount_minor" bigint, "p_amount_major" numeric, "p_platform_fee_major" numeric, "p_currency" "text", "p_location" "text", "p_ticket_code" "text", "p_watch_code" "text", "p_app_origin" "text") TO "service_role";



REVOKE ALL ON FUNCTION "public"."create_support_chat"() FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."create_support_chat"() TO "authenticated";
GRANT ALL ON FUNCTION "public"."create_support_chat"() TO "service_role";



REVOKE ALL ON FUNCTION "public"."credit_personal_wallet_topup"("p_reference" "text", "p_transaction_id" "text", "p_amount_minor" bigint, "p_currency" "text") FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."credit_personal_wallet_topup"("p_reference" "text", "p_transaction_id" "text", "p_amount_minor" bigint, "p_currency" "text") TO "service_role";



REVOKE ALL ON FUNCTION "public"."enforce_business_identity_name_match"() FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."enforce_business_identity_name_match"() TO "service_role";



GRANT ALL ON FUNCTION "public"."enforce_creator_content_lifecycle"() TO "anon";
GRANT ALL ON FUNCTION "public"."enforce_creator_content_lifecycle"() TO "authenticated";
GRANT ALL ON FUNCTION "public"."enforce_creator_content_lifecycle"() TO "service_role";



REVOKE ALL ON FUNCTION "public"."enqueue_creator_contribution_notification"() FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."enqueue_creator_contribution_notification"() TO "service_role";



REVOKE ALL ON FUNCTION "public"."enqueue_event_cancellation_notifications"("p_screening_id" "uuid") FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."enqueue_event_cancellation_notifications"("p_screening_id" "uuid") TO "service_role";



REVOKE ALL ON FUNCTION "public"."escalate_breached_support_tickets"("p_limit" integer) FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."escalate_breached_support_tickets"("p_limit" integer) TO "service_role";



REVOKE ALL ON FUNCTION "public"."get_business_verification_material"("p_verification_id" "uuid") FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."get_business_verification_material"("p_verification_id" "uuid") TO "service_role";



REVOKE ALL ON FUNCTION "public"."get_content_support_feed"("p_content_id" "uuid") FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."get_content_support_feed"("p_content_id" "uuid") TO "anon";
GRANT ALL ON FUNCTION "public"."get_content_support_feed"("p_content_id" "uuid") TO "authenticated";
GRANT ALL ON FUNCTION "public"."get_content_support_feed"("p_content_id" "uuid") TO "service_role";



REVOKE ALL ON FUNCTION "public"."get_email_provider_runtime_config"() FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."get_email_provider_runtime_config"() TO "service_role";



REVOKE ALL ON FUNCTION "public"."get_event_contribution_feed"("p_screening_id" "uuid", "p_live_stream_id" "uuid") FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."get_event_contribution_feed"("p_screening_id" "uuid", "p_live_stream_id" "uuid") TO "anon";
GRANT ALL ON FUNCTION "public"."get_event_contribution_feed"("p_screening_id" "uuid", "p_live_stream_id" "uuid") TO "authenticated";
GRANT ALL ON FUNCTION "public"."get_event_contribution_feed"("p_screening_id" "uuid", "p_live_stream_id" "uuid") TO "service_role";



REVOKE ALL ON FUNCTION "public"."get_event_contribution_leaderboard"("p_target_kind" "text", "p_target_id" "uuid", "p_currency" "text") FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."get_event_contribution_leaderboard"("p_target_kind" "text", "p_target_id" "uuid", "p_currency" "text") TO "anon";
GRANT ALL ON FUNCTION "public"."get_event_contribution_leaderboard"("p_target_kind" "text", "p_target_id" "uuid", "p_currency" "text") TO "authenticated";
GRANT ALL ON FUNCTION "public"."get_event_contribution_leaderboard"("p_target_kind" "text", "p_target_id" "uuid", "p_currency" "text") TO "service_role";



REVOKE ALL ON FUNCTION "public"."get_event_contribution_totals"("p_target_kind" "text", "p_target_id" "uuid") FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."get_event_contribution_totals"("p_target_kind" "text", "p_target_id" "uuid") TO "anon";
GRANT ALL ON FUNCTION "public"."get_event_contribution_totals"("p_target_kind" "text", "p_target_id" "uuid") TO "authenticated";
GRANT ALL ON FUNCTION "public"."get_event_contribution_totals"("p_target_kind" "text", "p_target_id" "uuid") TO "service_role";



REVOKE ALL ON FUNCTION "public"."get_event_notification_worker_secret"() FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."get_event_notification_worker_secret"() TO "service_role";



REVOKE ALL ON FUNCTION "public"."get_media_transcoder_callback_secret"() FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."get_media_transcoder_callback_secret"() TO "service_role";



REVOKE ALL ON FUNCTION "public"."get_media_worker_secret"() FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."get_media_worker_secret"() TO "service_role";



REVOKE ALL ON FUNCTION "public"."get_my_event_contributions"() FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."get_my_event_contributions"() TO "authenticated";
GRANT ALL ON FUNCTION "public"."get_my_event_contributions"() TO "service_role";



REVOKE ALL ON FUNCTION "public"."get_my_live_stream_lifecycle"("p_screening_id" "uuid") FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."get_my_live_stream_lifecycle"("p_screening_id" "uuid") TO "authenticated";
GRANT ALL ON FUNCTION "public"."get_my_live_stream_lifecycle"("p_screening_id" "uuid") TO "service_role";



REVOKE ALL ON FUNCTION "public"."get_my_personal_wallet_balances"() FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."get_my_personal_wallet_balances"() TO "authenticated";
GRANT ALL ON FUNCTION "public"."get_my_personal_wallet_balances"() TO "service_role";



REVOKE ALL ON FUNCTION "public"."get_my_studio_account"() FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."get_my_studio_account"() TO "authenticated";
GRANT ALL ON FUNCTION "public"."get_my_studio_account"() TO "service_role";



REVOKE ALL ON FUNCTION "public"."get_my_support_transactions"() FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."get_my_support_transactions"() TO "authenticated";
GRANT ALL ON FUNCTION "public"."get_my_support_transactions"() TO "service_role";



REVOKE ALL ON FUNCTION "public"."get_my_tenant_config"() FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."get_my_tenant_config"() TO "authenticated";
GRANT ALL ON FUNCTION "public"."get_my_tenant_config"() TO "service_role";



REVOKE ALL ON FUNCTION "public"."get_my_wallet_activity"("p_limit" integer, "p_before" timestamp with time zone) FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."get_my_wallet_activity"("p_limit" integer, "p_before" timestamp with time zone) TO "authenticated";
GRANT ALL ON FUNCTION "public"."get_my_wallet_activity"("p_limit" integer, "p_before" timestamp with time zone) TO "service_role";



REVOKE ALL ON FUNCTION "public"."get_payment_provider_runtime_config"("p_provider" "text") FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."get_payment_provider_runtime_config"("p_provider" "text") TO "service_role";



REVOKE ALL ON FUNCTION "public"."get_platform_release_assignment"("p_release_key" "text", "p_subject_id" "uuid") FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."get_platform_release_assignment"("p_release_key" "text", "p_subject_id" "uuid") TO "authenticated";
GRANT ALL ON FUNCTION "public"."get_platform_release_assignment"("p_release_key" "text", "p_subject_id" "uuid") TO "service_role";



REVOKE ALL ON FUNCTION "public"."get_service_provider_admin_secret"("p_capability" "text", "p_provider_key" "text") FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."get_service_provider_admin_secret"("p_capability" "text", "p_provider_key" "text") TO "service_role";



REVOKE ALL ON FUNCTION "public"."get_service_provider_runtime_config"("p_capability" "text") FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."get_service_provider_runtime_config"("p_capability" "text") TO "service_role";



REVOKE ALL ON FUNCTION "public"."get_user_tenant_id"("_user_id" "uuid") FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."get_user_tenant_id"("_user_id" "uuid") TO "authenticated";
GRANT ALL ON FUNCTION "public"."get_user_tenant_id"("_user_id" "uuid") TO "service_role";



REVOKE ALL ON FUNCTION "public"."get_withdrawal_bank_details"("p_request_id" "uuid") FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."get_withdrawal_bank_details"("p_request_id" "uuid") TO "service_role";



REVOKE ALL ON FUNCTION "public"."grant_creator_on_tier_approval"() FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."grant_creator_on_tier_approval"() TO "service_role";



REVOKE ALL ON FUNCTION "public"."guard_event_settlement_hold"() FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."guard_event_settlement_hold"() TO "service_role";



REVOKE ALL ON FUNCTION "public"."guard_promo_banner"() FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."guard_promo_banner"() TO "service_role";



REVOKE ALL ON FUNCTION "public"."guard_studio_account_owner_update"() FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."guard_studio_account_owner_update"() TO "anon";
GRANT ALL ON FUNCTION "public"."guard_studio_account_owner_update"() TO "authenticated";
GRANT ALL ON FUNCTION "public"."guard_studio_account_owner_update"() TO "service_role";



REVOKE ALL ON FUNCTION "public"."handle_new_user"() FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."handle_new_user"() TO "service_role";



REVOKE ALL ON FUNCTION "public"."has_role"("_user_id" "uuid", "_role" "public"."app_role") FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."has_role"("_user_id" "uuid", "_role" "public"."app_role") TO "authenticated";
GRANT ALL ON FUNCTION "public"."has_role"("_user_id" "uuid", "_role" "public"."app_role") TO "service_role";



REVOKE ALL ON FUNCTION "public"."is_active_studio_member"("p_studio_account_id" "uuid", "p_roles" "text"[]) FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."is_active_studio_member"("p_studio_account_id" "uuid", "p_roles" "text"[]) TO "authenticated";
GRANT ALL ON FUNCTION "public"."is_active_studio_member"("p_studio_account_id" "uuid", "p_roles" "text"[]) TO "service_role";



REVOKE ALL ON FUNCTION "public"."is_active_support_agent"("p_user_id" "uuid") FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."is_active_support_agent"("p_user_id" "uuid") TO "authenticated";
GRANT ALL ON FUNCTION "public"."is_active_support_agent"("p_user_id" "uuid") TO "service_role";



REVOKE ALL ON FUNCTION "public"."is_approved_creator"("p_user_id" "uuid") FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."is_approved_creator"("p_user_id" "uuid") TO "authenticated";
GRANT ALL ON FUNCTION "public"."is_approved_creator"("p_user_id" "uuid") TO "service_role";



REVOKE ALL ON FUNCTION "public"."is_filmmaker"("_user_id" "uuid") FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."is_filmmaker"("_user_id" "uuid") TO "authenticated";
GRANT ALL ON FUNCTION "public"."is_filmmaker"("_user_id" "uuid") TO "service_role";



REVOKE ALL ON FUNCTION "public"."is_kyc_verified"("_user_id" "uuid") FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."is_kyc_verified"("_user_id" "uuid") TO "authenticated";
GRANT ALL ON FUNCTION "public"."is_kyc_verified"("_user_id" "uuid") TO "service_role";



REVOKE ALL ON FUNCTION "public"."is_studio_member"("_user_id" "uuid") FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."is_studio_member"("_user_id" "uuid") TO "authenticated";
GRANT ALL ON FUNCTION "public"."is_studio_member"("_user_id" "uuid") TO "service_role";



REVOKE ALL ON FUNCTION "public"."is_super_admin"("_user_id" "uuid") FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."is_super_admin"("_user_id" "uuid") TO "authenticated";
GRANT ALL ON FUNCTION "public"."is_super_admin"("_user_id" "uuid") TO "service_role";



GRANT ALL ON FUNCTION "public"."prevent_creator_base_currency_change"() TO "anon";
GRANT ALL ON FUNCTION "public"."prevent_creator_base_currency_change"() TO "authenticated";
GRANT ALL ON FUNCTION "public"."prevent_creator_base_currency_change"() TO "service_role";



REVOKE ALL ON FUNCTION "public"."prevent_screening_creator_currency_change"() FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."prevent_screening_creator_currency_change"() TO "service_role";



REVOKE ALL ON FUNCTION "public"."publish_creator_content"("p_content_id" "uuid") FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."publish_creator_content"("p_content_id" "uuid") TO "authenticated";
GRANT ALL ON FUNCTION "public"."publish_creator_content"("p_content_id" "uuid") TO "service_role";



REVOKE ALL ON FUNCTION "public"."purchase_personal_wallet_live_ticket"("p_user_id" "uuid", "p_screening_id" "uuid", "p_stream_id" "uuid", "p_ticket_type" "text", "p_email" "text", "p_amount_minor" bigint, "p_amount_major" numeric, "p_platform_fee_major" numeric, "p_currency" "text", "p_reference" "text", "p_early_bird_reserved" boolean) FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."purchase_personal_wallet_live_ticket"("p_user_id" "uuid", "p_screening_id" "uuid", "p_stream_id" "uuid", "p_ticket_type" "text", "p_email" "text", "p_amount_minor" bigint, "p_amount_major" numeric, "p_platform_fee_major" numeric, "p_currency" "text", "p_reference" "text", "p_early_bird_reserved" boolean) TO "service_role";



REVOKE ALL ON FUNCTION "public"."purchase_personal_wallet_screening_ticket"("p_user_id" "uuid", "p_screening_id" "uuid", "p_email" "text", "p_amount_minor" bigint, "p_amount_major" numeric, "p_platform_fee_major" numeric, "p_currency" "text", "p_location" "text", "p_ticket_code" "text", "p_watch_code" "text", "p_reference" "text") FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."purchase_personal_wallet_screening_ticket"("p_user_id" "uuid", "p_screening_id" "uuid", "p_email" "text", "p_amount_minor" bigint, "p_amount_major" numeric, "p_platform_fee_major" numeric, "p_currency" "text", "p_location" "text", "p_ticket_code" "text", "p_watch_code" "text", "p_reference" "text") TO "service_role";



REVOKE ALL ON FUNCTION "public"."rate_support_ticket"("p_ticket_id" "uuid", "p_rating" smallint) FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."rate_support_ticket"("p_ticket_id" "uuid", "p_rating" smallint) TO "authenticated";
GRANT ALL ON FUNCTION "public"."rate_support_ticket"("p_ticket_id" "uuid", "p_rating" smallint) TO "service_role";



REVOKE ALL ON FUNCTION "public"."refresh_event_settlement_holds"("p_limit" integer) FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."refresh_event_settlement_holds"("p_limit" integer) TO "service_role";



REVOKE ALL ON FUNCTION "public"."refund_personal_wallet_contribution"("p_contribution_id" "uuid") FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."refund_personal_wallet_contribution"("p_contribution_id" "uuid") TO "service_role";



REVOKE ALL ON FUNCTION "public"."refund_personal_wallet_ticket"("p_ticket_id" "uuid", "p_reason" "text") FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."refund_personal_wallet_ticket"("p_ticket_id" "uuid", "p_reason" "text") TO "service_role";



GRANT SELECT,INSERT,DELETE,MAINTAIN,UPDATE ON TABLE "public"."release_domains" TO "anon";
GRANT SELECT,INSERT,DELETE,MAINTAIN,UPDATE ON TABLE "public"."release_domains" TO "authenticated";
GRANT ALL ON TABLE "public"."release_domains" TO "service_role";



REVOKE ALL ON FUNCTION "public"."register_release_domain"("p_content_id" "uuid", "p_subdomain" "text", "p_custom_hostname" "text", "p_branding" "jsonb") FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."register_release_domain"("p_content_id" "uuid", "p_subdomain" "text", "p_custom_hostname" "text", "p_branding" "jsonb") TO "authenticated";
GRANT ALL ON FUNCTION "public"."register_release_domain"("p_content_id" "uuid", "p_subdomain" "text", "p_custom_hostname" "text", "p_branding" "jsonb") TO "service_role";



REVOKE ALL ON FUNCTION "public"."reject_personal_wallet_ledger_mutation"() FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."reject_personal_wallet_ledger_mutation"() TO "service_role";



REVOKE ALL ON FUNCTION "public"."release_event_early_bird_slot"("p_provider_reference" "text") FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."release_event_early_bird_slot"("p_provider_reference" "text") TO "service_role";



REVOKE ALL ON FUNCTION "public"."release_expired_seat_holds"() FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."release_expired_seat_holds"() TO "service_role";



REVOKE ALL ON FUNCTION "public"."reopen_support_ticket"("p_ticket_id" "uuid") FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."reopen_support_ticket"("p_ticket_id" "uuid") TO "authenticated";
GRANT ALL ON FUNCTION "public"."reopen_support_ticket"("p_ticket_id" "uuid") TO "service_role";



REVOKE ALL ON FUNCTION "public"."request_wallet_withdrawal"("p_amount" numeric, "p_currency" "text", "p_bank_country" "text", "p_bank_name" "text", "p_account_number" "text", "p_account_name" "text") FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."request_wallet_withdrawal"("p_amount" numeric, "p_currency" "text", "p_bank_country" "text", "p_bank_name" "text", "p_account_number" "text", "p_account_name" "text") TO "authenticated";
GRANT ALL ON FUNCTION "public"."request_wallet_withdrawal"("p_amount" numeric, "p_currency" "text", "p_bank_country" "text", "p_bank_name" "text", "p_account_number" "text", "p_account_name" "text") TO "service_role";



REVOKE ALL ON FUNCTION "public"."reserve_event_early_bird_slot"("p_screening_id" "uuid", "p_provider_reference" "text", "p_expires_at" timestamp with time zone) FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."reserve_event_early_bird_slot"("p_screening_id" "uuid", "p_provider_reference" "text", "p_expires_at" timestamp with time zone) TO "service_role";



REVOKE ALL ON FUNCTION "public"."reserve_screening_seat"("p_screening_id" "uuid", "p_seat_id" "uuid", "p_screening_ticket_id" "uuid", "p_ticket_id" "uuid", "p_guest_payment_order_id" "uuid", "p_live_payment_order_id" "uuid", "p_hold_minutes" integer) FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."reserve_screening_seat"("p_screening_id" "uuid", "p_seat_id" "uuid", "p_screening_ticket_id" "uuid", "p_ticket_id" "uuid", "p_guest_payment_order_id" "uuid", "p_live_payment_order_id" "uuid", "p_hold_minutes" integer) TO "service_role";
GRANT ALL ON FUNCTION "public"."reserve_screening_seat"("p_screening_id" "uuid", "p_seat_id" "uuid", "p_screening_ticket_id" "uuid", "p_ticket_id" "uuid", "p_guest_payment_order_id" "uuid", "p_live_payment_order_id" "uuid", "p_hold_minutes" integer) TO "authenticated";



REVOKE ALL ON FUNCTION "public"."resolve_platform_security_alert"("p_alert_id" "uuid", "p_actor_id" "uuid", "p_resolution_note" "text") FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."resolve_platform_security_alert"("p_alert_id" "uuid", "p_actor_id" "uuid", "p_resolution_note" "text") TO "service_role";



REVOKE ALL ON FUNCTION "public"."resolve_release_domain"("p_hostname" "text") FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."resolve_release_domain"("p_hostname" "text") TO "anon";
GRANT ALL ON FUNCTION "public"."resolve_release_domain"("p_hostname" "text") TO "authenticated";
GRANT ALL ON FUNCTION "public"."resolve_release_domain"("p_hostname" "text") TO "service_role";



REVOKE ALL ON FUNCTION "public"."review_creator_submission"("p_submission_id" "uuid", "p_status" "text", "p_admin_note" "text") FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."review_creator_submission"("p_submission_id" "uuid", "p_status" "text", "p_admin_note" "text") TO "authenticated";
GRANT ALL ON FUNCTION "public"."review_creator_submission"("p_submission_id" "uuid", "p_status" "text", "p_admin_note" "text") TO "service_role";



REVOKE ALL ON FUNCTION "public"."review_kyc_application"("p_user_id" "uuid", "p_decision" "text", "p_reason" "text", "p_ip_address" "text", "p_user_agent" "text") FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."review_kyc_application"("p_user_id" "uuid", "p_decision" "text", "p_reason" "text", "p_ip_address" "text", "p_user_agent" "text") TO "authenticated";
GRANT ALL ON FUNCTION "public"."review_kyc_application"("p_user_id" "uuid", "p_decision" "text", "p_reason" "text", "p_ip_address" "text", "p_user_agent" "text") TO "service_role";



REVOKE ALL ON FUNCTION "public"."review_studio_account"("p_account_id" "uuid", "p_decision" "text", "p_reason" "text") FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."review_studio_account"("p_account_id" "uuid", "p_decision" "text", "p_reason" "text") TO "authenticated";
GRANT ALL ON FUNCTION "public"."review_studio_account"("p_account_id" "uuid", "p_decision" "text", "p_reason" "text") TO "service_role";



REVOKE ALL ON FUNCTION "public"."rotate_service_provider_secret"("p_capability" "text", "p_provider_key" "text", "p_secret_kind" "text", "p_secret" "text") FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."rotate_service_provider_secret"("p_capability" "text", "p_provider_key" "text", "p_secret_kind" "text", "p_secret" "text") TO "service_role";



REVOKE ALL ON FUNCTION "public"."run_event_settlement_maintenance"() FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."run_event_settlement_maintenance"() TO "service_role";



REVOKE ALL ON FUNCTION "public"."set_screening_access_model"() FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."set_screening_access_model"() TO "anon";
GRANT ALL ON FUNCTION "public"."set_screening_access_model"() TO "authenticated";
GRANT ALL ON FUNCTION "public"."set_screening_access_model"() TO "service_role";



REVOKE ALL ON FUNCTION "public"."spend_personal_wallet_for_contribution"("p_contribution_id" "uuid") FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."spend_personal_wallet_for_contribution"("p_contribution_id" "uuid") TO "service_role";



REVOKE ALL ON FUNCTION "public"."stamp_financial_currency_snapshot"() FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."stamp_financial_currency_snapshot"() TO "service_role";



REVOKE ALL ON FUNCTION "public"."store_creator_vault_material"("p_user_id" "uuid", "p_bank_account_number" "text", "p_tax_identifier" "text") FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."store_creator_vault_material"("p_user_id" "uuid", "p_bank_account_number" "text", "p_tax_identifier" "text") TO "service_role";



REVOKE ALL ON FUNCTION "public"."submit_business_verification"("p_legal_business_name" "text", "p_registration_country" "text", "p_registration_number" "text", "p_registration_document_path" "text", "p_business_address" "text", "p_business_city" "text", "p_business_region" "text", "p_business_postal_code" "text", "p_bank_name" "text", "p_bank_account_number" "text", "p_bank_account_name" "text", "p_bank_country" "text", "p_tax_identifier" "text") FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."submit_business_verification"("p_legal_business_name" "text", "p_registration_country" "text", "p_registration_number" "text", "p_registration_document_path" "text", "p_business_address" "text", "p_business_city" "text", "p_business_region" "text", "p_business_postal_code" "text", "p_bank_name" "text", "p_bank_account_number" "text", "p_bank_account_name" "text", "p_bank_country" "text", "p_tax_identifier" "text") TO "authenticated";
GRANT ALL ON FUNCTION "public"."submit_business_verification"("p_legal_business_name" "text", "p_registration_country" "text", "p_registration_number" "text", "p_registration_document_path" "text", "p_business_address" "text", "p_business_city" "text", "p_business_region" "text", "p_business_postal_code" "text", "p_bank_name" "text", "p_bank_account_number" "text", "p_bank_account_name" "text", "p_bank_country" "text", "p_tax_identifier" "text") TO "service_role";



REVOKE ALL ON FUNCTION "public"."submit_identity_verification"("p_country_code" "text", "p_document_type" "text", "p_full_name" "text", "p_document_path" "text", "p_selfie_video_path" "text", "p_date_of_birth" "date", "p_address_line" "text", "p_address_city" "text", "p_address_region" "text", "p_address_postal_code" "text") FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."submit_identity_verification"("p_country_code" "text", "p_document_type" "text", "p_full_name" "text", "p_document_path" "text", "p_selfie_video_path" "text", "p_date_of_birth" "date", "p_address_line" "text", "p_address_city" "text", "p_address_region" "text", "p_address_postal_code" "text") TO "authenticated";
GRANT ALL ON FUNCTION "public"."submit_identity_verification"("p_country_code" "text", "p_document_type" "text", "p_full_name" "text", "p_document_path" "text", "p_selfie_video_path" "text", "p_date_of_birth" "date", "p_address_line" "text", "p_address_city" "text", "p_address_region" "text", "p_address_postal_code" "text") TO "service_role";



REVOKE ALL ON FUNCTION "public"."submit_kyc_application"("p_full_name" "text", "p_id_type" "text", "p_id_path" "text", "p_selfie_path" "text") FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."submit_kyc_application"("p_full_name" "text", "p_id_type" "text", "p_id_path" "text", "p_selfie_path" "text") TO "authenticated";
GRANT ALL ON FUNCTION "public"."submit_kyc_application"("p_full_name" "text", "p_id_type" "text", "p_id_path" "text", "p_selfie_path" "text") TO "service_role";



REVOKE ALL ON FUNCTION "public"."submit_my_studio_account"("p_tier" "text") FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."submit_my_studio_account"("p_tier" "text") TO "authenticated";
GRANT ALL ON FUNCTION "public"."submit_my_studio_account"("p_tier" "text") TO "service_role";



REVOKE ALL ON FUNCTION "public"."support_add_business_minutes"("p_start" timestamp with time zone, "p_minutes" integer) FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."support_add_business_minutes"("p_start" timestamp with time zone, "p_minutes" integer) TO "authenticated";
GRANT ALL ON FUNCTION "public"."support_add_business_minutes"("p_start" timestamp with time zone, "p_minutes" integer) TO "service_role";



REVOKE ALL ON FUNCTION "public"."support_touch_ticket_from_message"() FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."support_touch_ticket_from_message"() TO "service_role";



REVOKE ALL ON FUNCTION "public"."sync_business_verification_from_studio_review"() FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."sync_business_verification_from_studio_review"() TO "service_role";



REVOKE ALL ON FUNCTION "public"."sync_content_preset_contract"() FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."sync_content_preset_contract"() TO "anon";
GRANT ALL ON FUNCTION "public"."sync_content_preset_contract"() TO "authenticated";
GRANT ALL ON FUNCTION "public"."sync_content_preset_contract"() TO "service_role";



REVOKE ALL ON FUNCTION "public"."sync_event_early_bird_reservation_payment"() FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."sync_event_early_bird_reservation_payment"() TO "service_role";



REVOKE ALL ON FUNCTION "public"."sync_platform_branding_registry"() FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."sync_platform_branding_registry"() TO "service_role";



REVOKE ALL ON FUNCTION "public"."sync_release_domain_root"() FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."sync_release_domain_root"() TO "service_role";



REVOKE ALL ON FUNCTION "public"."touch_support_ticket_on_message"() FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."touch_support_ticket_on_message"() TO "service_role";



REVOKE ALL ON FUNCTION "public"."transition_platform_release"("p_release_key" "text", "p_expected_state" "text", "p_transition" "text", "p_actor_id" "uuid", "p_reason" "text", "p_traffic_percentage" integer) FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."transition_platform_release"("p_release_key" "text", "p_expected_state" "text", "p_transition" "text", "p_actor_id" "uuid", "p_reason" "text", "p_traffic_percentage" integer) TO "service_role";



REVOKE ALL ON FUNCTION "public"."transition_withdrawal_request"("p_request_id" "uuid", "p_transition" "text", "p_actor_id" "uuid", "p_admin_note" "text") FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."transition_withdrawal_request"("p_request_id" "uuid", "p_transition" "text", "p_actor_id" "uuid", "p_admin_note" "text") TO "service_role";



REVOKE ALL ON FUNCTION "public"."update_platform_branding"("p_brand_key" "text", "p_brand_config" "jsonb", "p_is_public" boolean, "p_expected_version" integer, "p_actor_id" "uuid", "p_reason" "text") FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."update_platform_branding"("p_brand_key" "text", "p_brand_config" "jsonb", "p_is_public" boolean, "p_expected_version" integer, "p_actor_id" "uuid", "p_reason" "text") TO "service_role";



REVOKE ALL ON FUNCTION "public"."update_updated_at_column"() FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."update_updated_at_column"() TO "anon";
GRANT ALL ON FUNCTION "public"."update_updated_at_column"() TO "authenticated";
GRANT ALL ON FUNCTION "public"."update_updated_at_column"() TO "service_role";



REVOKE ALL ON FUNCTION "public"."validate_studio_member"() FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."validate_studio_member"() TO "service_role";



REVOKE ALL ON FUNCTION "public"."wallet_balance"("_user_id" "uuid") FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."wallet_balance"("_user_id" "uuid") TO "authenticated";
GRANT ALL ON FUNCTION "public"."wallet_balance"("_user_id" "uuid") TO "service_role";



REVOKE ALL ON FUNCTION "public"."wallet_balance_by_currency"("_user_id" "uuid") FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."wallet_balance_by_currency"("_user_id" "uuid") TO "authenticated";
GRANT ALL ON FUNCTION "public"."wallet_balance_by_currency"("_user_id" "uuid") TO "service_role";



GRANT INSERT,DELETE,MAINTAIN,UPDATE ON TABLE "public"."analytics_events" TO "anon";
GRANT SELECT,INSERT,DELETE,MAINTAIN,UPDATE ON TABLE "public"."analytics_events" TO "authenticated";
GRANT ALL ON TABLE "public"."analytics_events" TO "service_role";



GRANT SELECT,MAINTAIN ON TABLE "public"."audit_logs" TO "authenticated";
GRANT ALL ON TABLE "public"."audit_logs" TO "service_role";



GRANT ALL ON TABLE "public"."business_verifications" TO "service_role";
GRANT SELECT,INSERT ON TABLE "public"."business_verifications" TO "authenticated";



GRANT INSERT,DELETE,MAINTAIN,UPDATE ON TABLE "public"."channels" TO "anon";
GRANT INSERT,DELETE,MAINTAIN,UPDATE ON TABLE "public"."channels" TO "authenticated";
GRANT ALL ON TABLE "public"."channels" TO "service_role";



GRANT SELECT("id") ON TABLE "public"."channels" TO "anon";
GRANT SELECT("id") ON TABLE "public"."channels" TO "authenticated";



GRANT SELECT("name") ON TABLE "public"."channels" TO "anon";
GRANT SELECT("name") ON TABLE "public"."channels" TO "authenticated";



GRANT SELECT("slug") ON TABLE "public"."channels" TO "anon";
GRANT SELECT("slug") ON TABLE "public"."channels" TO "authenticated";



GRANT SELECT("description") ON TABLE "public"."channels" TO "anon";
GRANT SELECT("description") ON TABLE "public"."channels" TO "authenticated";



GRANT SELECT("logo_url") ON TABLE "public"."channels" TO "anon";
GRANT SELECT("logo_url") ON TABLE "public"."channels" TO "authenticated";



GRANT SELECT("banner_url") ON TABLE "public"."channels" TO "anon";
GRANT SELECT("banner_url") ON TABLE "public"."channels" TO "authenticated";



GRANT SELECT("stream_url") ON TABLE "public"."channels" TO "anon";
GRANT SELECT("stream_url") ON TABLE "public"."channels" TO "authenticated";



GRANT SELECT("epg_url") ON TABLE "public"."channels" TO "anon";
GRANT SELECT("epg_url") ON TABLE "public"."channels" TO "authenticated";



GRANT SELECT("is_live") ON TABLE "public"."channels" TO "anon";
GRANT SELECT("is_live") ON TABLE "public"."channels" TO "authenticated";



GRANT SELECT("category") ON TABLE "public"."channels" TO "anon";
GRANT SELECT("category") ON TABLE "public"."channels" TO "authenticated";



GRANT SELECT("monetization") ON TABLE "public"."channels" TO "anon";
GRANT SELECT("monetization") ON TABLE "public"."channels" TO "authenticated";



GRANT SELECT("is_active") ON TABLE "public"."channels" TO "anon";
GRANT SELECT("is_active") ON TABLE "public"."channels" TO "authenticated";



GRANT SELECT("sort_order") ON TABLE "public"."channels" TO "anon";
GRANT SELECT("sort_order") ON TABLE "public"."channels" TO "authenticated";



GRANT SELECT("created_at") ON TABLE "public"."channels" TO "anon";
GRANT SELECT("created_at") ON TABLE "public"."channels" TO "authenticated";



GRANT SELECT("updated_at") ON TABLE "public"."channels" TO "anon";
GRANT SELECT("updated_at") ON TABLE "public"."channels" TO "authenticated";



GRANT INSERT,DELETE,MAINTAIN,UPDATE ON TABLE "public"."content" TO "authenticated";
GRANT ALL ON TABLE "public"."content" TO "service_role";



GRANT SELECT("id") ON TABLE "public"."content" TO "anon";
GRANT SELECT("id") ON TABLE "public"."content" TO "authenticated";



GRANT SELECT("tenant_id") ON TABLE "public"."content" TO "anon";
GRANT SELECT("tenant_id") ON TABLE "public"."content" TO "authenticated";



GRANT SELECT("creator_id") ON TABLE "public"."content" TO "anon";
GRANT SELECT("creator_id") ON TABLE "public"."content" TO "authenticated";



GRANT SELECT("title") ON TABLE "public"."content" TO "anon";
GRANT SELECT("title") ON TABLE "public"."content" TO "authenticated";



GRANT SELECT("slug") ON TABLE "public"."content" TO "anon";
GRANT SELECT("slug") ON TABLE "public"."content" TO "authenticated";



GRANT SELECT("description") ON TABLE "public"."content" TO "anon";
GRANT SELECT("description") ON TABLE "public"."content" TO "authenticated";



GRANT SELECT("type") ON TABLE "public"."content" TO "anon";
GRANT SELECT("type") ON TABLE "public"."content" TO "authenticated";



GRANT SELECT("status") ON TABLE "public"."content" TO "anon";
GRANT SELECT("status") ON TABLE "public"."content" TO "authenticated";



GRANT SELECT("thumbnail_url") ON TABLE "public"."content" TO "anon";
GRANT SELECT("thumbnail_url") ON TABLE "public"."content" TO "authenticated";



GRANT SELECT("poster_url") ON TABLE "public"."content" TO "anon";
GRANT SELECT("poster_url") ON TABLE "public"."content" TO "authenticated";



GRANT SELECT("banner_url") ON TABLE "public"."content" TO "anon";
GRANT SELECT("banner_url") ON TABLE "public"."content" TO "authenticated";



GRANT SELECT("trailer_url") ON TABLE "public"."content" TO "anon";
GRANT SELECT("trailer_url") ON TABLE "public"."content" TO "authenticated";



GRANT SELECT("duration") ON TABLE "public"."content" TO "anon";
GRANT SELECT("duration") ON TABLE "public"."content" TO "authenticated";



GRANT SELECT("release_date") ON TABLE "public"."content" TO "anon";
GRANT SELECT("release_date") ON TABLE "public"."content" TO "authenticated";



GRANT SELECT("genres") ON TABLE "public"."content" TO "anon";
GRANT SELECT("genres") ON TABLE "public"."content" TO "authenticated";



GRANT SELECT("tags") ON TABLE "public"."content" TO "anon";
GRANT SELECT("tags") ON TABLE "public"."content" TO "authenticated";



GRANT SELECT("cast_crew") ON TABLE "public"."content" TO "anon";
GRANT SELECT("cast_crew") ON TABLE "public"."content" TO "authenticated";



GRANT SELECT("monetization") ON TABLE "public"."content" TO "anon";
GRANT SELECT("monetization") ON TABLE "public"."content" TO "authenticated";



GRANT SELECT("price") ON TABLE "public"."content" TO "anon";
GRANT SELECT("price") ON TABLE "public"."content" TO "authenticated";



GRANT SELECT("currency") ON TABLE "public"."content" TO "anon";
GRANT SELECT("currency") ON TABLE "public"."content" TO "authenticated";



GRANT SELECT("availability_start") ON TABLE "public"."content" TO "anon";
GRANT SELECT("availability_start") ON TABLE "public"."content" TO "authenticated";



GRANT SELECT("availability_end") ON TABLE "public"."content" TO "anon";
GRANT SELECT("availability_end") ON TABLE "public"."content" TO "authenticated";



GRANT SELECT("view_count") ON TABLE "public"."content" TO "anon";
GRANT SELECT("view_count") ON TABLE "public"."content" TO "authenticated";



GRANT SELECT("like_count") ON TABLE "public"."content" TO "anon";
GRANT SELECT("like_count") ON TABLE "public"."content" TO "authenticated";



GRANT SELECT("rating") ON TABLE "public"."content" TO "anon";
GRANT SELECT("rating") ON TABLE "public"."content" TO "authenticated";



GRANT SELECT("is_featured") ON TABLE "public"."content" TO "anon";
GRANT SELECT("is_featured") ON TABLE "public"."content" TO "authenticated";



GRANT SELECT("is_drm_protected") ON TABLE "public"."content" TO "anon";
GRANT SELECT("is_drm_protected") ON TABLE "public"."content" TO "authenticated";



GRANT SELECT("parent_id") ON TABLE "public"."content" TO "anon";
GRANT SELECT("parent_id") ON TABLE "public"."content" TO "authenticated";



GRANT SELECT("season_number") ON TABLE "public"."content" TO "anon";
GRANT SELECT("season_number") ON TABLE "public"."content" TO "authenticated";



GRANT SELECT("episode_number") ON TABLE "public"."content" TO "anon";
GRANT SELECT("episode_number") ON TABLE "public"."content" TO "authenticated";



GRANT SELECT("sort_order") ON TABLE "public"."content" TO "anon";
GRANT SELECT("sort_order") ON TABLE "public"."content" TO "authenticated";



GRANT SELECT("created_at") ON TABLE "public"."content" TO "anon";
GRANT SELECT("created_at") ON TABLE "public"."content" TO "authenticated";



GRANT SELECT("updated_at") ON TABLE "public"."content" TO "anon";
GRANT SELECT("updated_at") ON TABLE "public"."content" TO "authenticated";



GRANT SELECT("preset_type") ON TABLE "public"."content" TO "anon";
GRANT SELECT("preset_type") ON TABLE "public"."content" TO "authenticated";



GRANT ALL ON TABLE "public"."content_rights_declarations" TO "service_role";
GRANT SELECT ON TABLE "public"."content_rights_declarations" TO "authenticated";



GRANT ALL ON TABLE "public"."country_currency_rules" TO "service_role";
GRANT SELECT ON TABLE "public"."country_currency_rules" TO "anon";
GRANT SELECT ON TABLE "public"."country_currency_rules" TO "authenticated";



GRANT ALL ON TABLE "public"."creator_content_lifecycle_audit" TO "service_role";
GRANT SELECT ON TABLE "public"."creator_content_lifecycle_audit" TO "authenticated";



GRANT ALL ON SEQUENCE "public"."creator_content_lifecycle_audit_id_seq" TO "anon";
GRANT ALL ON SEQUENCE "public"."creator_content_lifecycle_audit_id_seq" TO "authenticated";
GRANT ALL ON SEQUENCE "public"."creator_content_lifecycle_audit_id_seq" TO "service_role";



GRANT ALL ON TABLE "public"."creator_gift_catalog" TO "service_role";
GRANT SELECT ON TABLE "public"."creator_gift_catalog" TO "anon";
GRANT SELECT,INSERT,DELETE,UPDATE ON TABLE "public"."creator_gift_catalog" TO "authenticated";



GRANT ALL ON TABLE "public"."creator_verification_audit" TO "service_role";
GRANT SELECT ON TABLE "public"."creator_verification_audit" TO "authenticated";



GRANT ALL ON SEQUENCE "public"."creator_verification_audit_id_seq" TO "anon";
GRANT ALL ON SEQUENCE "public"."creator_verification_audit_id_seq" TO "authenticated";
GRANT ALL ON SEQUENCE "public"."creator_verification_audit_id_seq" TO "service_role";



GRANT ALL ON TABLE "public"."creator_verification_cases" TO "service_role";
GRANT SELECT ON TABLE "public"."creator_verification_cases" TO "authenticated";



GRANT ALL ON TABLE "public"."email_provider_configs" TO "service_role";



GRANT ALL ON TABLE "public"."event_access_invites" TO "service_role";



GRANT ALL ON TABLE "public"."event_contributions" TO "service_role";



GRANT ALL ON TABLE "public"."event_early_bird_reservations" TO "service_role";



GRANT ALL ON TABLE "public"."event_settlement_holds" TO "service_role";



GRANT INSERT,DELETE,MAINTAIN,UPDATE ON TABLE "public"."event_waitlist" TO "anon";
GRANT SELECT,INSERT,DELETE,MAINTAIN,UPDATE ON TABLE "public"."event_waitlist" TO "authenticated";
GRANT ALL ON TABLE "public"."event_waitlist" TO "service_role";



GRANT INSERT,DELETE,MAINTAIN,UPDATE ON TABLE "public"."fan_blasts" TO "anon";
GRANT SELECT,INSERT,DELETE,MAINTAIN,UPDATE ON TABLE "public"."fan_blasts" TO "authenticated";
GRANT ALL ON TABLE "public"."fan_blasts" TO "service_role";



GRANT SELECT,INSERT,DELETE,MAINTAIN,UPDATE ON TABLE "public"."feature_flags" TO "anon";
GRANT SELECT,INSERT,DELETE,MAINTAIN,UPDATE ON TABLE "public"."feature_flags" TO "authenticated";
GRANT ALL ON TABLE "public"."feature_flags" TO "service_role";



GRANT INSERT,DELETE,MAINTAIN,UPDATE ON TABLE "public"."filmmaker_submissions" TO "anon";
GRANT SELECT,INSERT,DELETE,MAINTAIN,UPDATE ON TABLE "public"."filmmaker_submissions" TO "authenticated";
GRANT ALL ON TABLE "public"."filmmaker_submissions" TO "service_role";



GRANT ALL ON TABLE "public"."guest_payment_orders" TO "service_role";



GRANT ALL ON TABLE "public"."identity_verifications" TO "service_role";
GRANT SELECT,INSERT ON TABLE "public"."identity_verifications" TO "authenticated";



GRANT ALL ON TABLE "public"."knowledgebase_articles" TO "service_role";
GRANT SELECT ON TABLE "public"."knowledgebase_articles" TO "anon";
GRANT SELECT,INSERT,DELETE,UPDATE ON TABLE "public"."knowledgebase_articles" TO "authenticated";



GRANT ALL ON TABLE "public"."knowledgebase_categories" TO "service_role";
GRANT SELECT ON TABLE "public"."knowledgebase_categories" TO "anon";
GRANT SELECT,INSERT,DELETE,UPDATE ON TABLE "public"."knowledgebase_categories" TO "authenticated";



GRANT ALL ON TABLE "public"."live_payment_orders" TO "service_role";



GRANT SELECT,INSERT,DELETE,MAINTAIN,UPDATE ON TABLE "public"."live_reactions" TO "authenticated";
GRANT ALL ON TABLE "public"."live_reactions" TO "service_role";



GRANT ALL ON TABLE "public"."live_streams" TO "service_role";



GRANT INSERT,DELETE,MAINTAIN,UPDATE ON TABLE "public"."loyalty_points" TO "anon";
GRANT SELECT,INSERT,DELETE,MAINTAIN,UPDATE ON TABLE "public"."loyalty_points" TO "authenticated";
GRANT ALL ON TABLE "public"."loyalty_points" TO "service_role";



GRANT ALL ON TABLE "public"."media_upload_sessions" TO "service_role";
GRANT SELECT ON TABLE "public"."media_upload_sessions" TO "authenticated";



GRANT INSERT,DELETE,MAINTAIN,UPDATE ON TABLE "public"."payment_gateways" TO "anon";
GRANT SELECT,INSERT,DELETE,MAINTAIN,UPDATE ON TABLE "public"."payment_gateways" TO "authenticated";
GRANT ALL ON TABLE "public"."payment_gateways" TO "service_role";



GRANT ALL ON TABLE "public"."payment_provider_configs" TO "service_role";



GRANT ALL ON TABLE "public"."payment_refunds" TO "service_role";



GRANT SELECT,MAINTAIN ON TABLE "public"."payments" TO "authenticated";
GRANT ALL ON TABLE "public"."payments" TO "service_role";



GRANT ALL ON TABLE "public"."personal_wallet_accounts" TO "service_role";
GRANT SELECT ON TABLE "public"."personal_wallet_accounts" TO "authenticated";



GRANT ALL ON TABLE "public"."personal_wallet_ledger" TO "service_role";
GRANT SELECT ON TABLE "public"."personal_wallet_ledger" TO "authenticated";



GRANT ALL ON TABLE "public"."platform_ai_policies" TO "service_role";



GRANT ALL ON TABLE "public"."platform_branding_registry" TO "service_role";
GRANT SELECT ON TABLE "public"."platform_branding_registry" TO "anon";
GRANT SELECT ON TABLE "public"."platform_branding_registry" TO "authenticated";



GRANT ALL ON TABLE "public"."platform_feature_controls" TO "service_role";



GRANT ALL ON TABLE "public"."platform_fx_rate_cache" TO "service_role";



GRANT ALL ON TABLE "public"."platform_release_audit" TO "service_role";



GRANT ALL ON TABLE "public"."platform_release_observations" TO "service_role";



GRANT ALL ON TABLE "public"."platform_release_rollouts" TO "service_role";



GRANT ALL ON TABLE "public"."platform_security_alerts" TO "service_role";



GRANT SELECT,INSERT,DELETE,MAINTAIN,UPDATE ON TABLE "public"."platform_settings" TO "anon";
GRANT SELECT,INSERT,DELETE,MAINTAIN,UPDATE ON TABLE "public"."platform_settings" TO "authenticated";
GRANT ALL ON TABLE "public"."platform_settings" TO "service_role";



GRANT SELECT,MAINTAIN ON TABLE "public"."profiles" TO "authenticated";
GRANT ALL ON TABLE "public"."profiles" TO "service_role";



GRANT UPDATE("full_name") ON TABLE "public"."profiles" TO "authenticated";



GRANT UPDATE("display_name") ON TABLE "public"."profiles" TO "authenticated";



GRANT UPDATE("avatar_url") ON TABLE "public"."profiles" TO "authenticated";



GRANT UPDATE("bio") ON TABLE "public"."profiles" TO "authenticated";



GRANT UPDATE("country") ON TABLE "public"."profiles" TO "authenticated";



GRANT UPDATE("timezone") ON TABLE "public"."profiles" TO "authenticated";



GRANT UPDATE("language") ON TABLE "public"."profiles" TO "authenticated";



GRANT SELECT,INSERT,DELETE,MAINTAIN,UPDATE ON TABLE "public"."promo_banners" TO "anon";
GRANT SELECT,INSERT,DELETE,MAINTAIN,UPDATE ON TABLE "public"."promo_banners" TO "authenticated";
GRANT ALL ON TABLE "public"."promo_banners" TO "service_role";



GRANT SELECT,INSERT,DELETE,MAINTAIN,UPDATE ON TABLE "public"."promo_codes" TO "authenticated";
GRANT ALL ON TABLE "public"."promo_codes" TO "service_role";



GRANT ALL ON TABLE "public"."public_content_catalog" TO "service_role";
GRANT SELECT ON TABLE "public"."public_content_catalog" TO "anon";
GRANT SELECT ON TABLE "public"."public_content_catalog" TO "authenticated";



GRANT INSERT,DELETE,MAINTAIN,UPDATE ON TABLE "public"."screenings" TO "authenticated";
GRANT ALL ON TABLE "public"."screenings" TO "service_role";



GRANT SELECT("id") ON TABLE "public"."screenings" TO "anon";
GRANT SELECT("id") ON TABLE "public"."screenings" TO "authenticated";



GRANT SELECT("content_id") ON TABLE "public"."screenings" TO "anon";
GRANT SELECT("content_id") ON TABLE "public"."screenings" TO "authenticated";



GRANT SELECT("title") ON TABLE "public"."screenings" TO "anon";
GRANT SELECT("title") ON TABLE "public"."screenings" TO "authenticated";



GRANT SELECT("description") ON TABLE "public"."screenings" TO "anon";
GRANT SELECT("description") ON TABLE "public"."screenings" TO "authenticated";



GRANT SELECT("slug") ON TABLE "public"."screenings" TO "anon";
GRANT SELECT("slug") ON TABLE "public"."screenings" TO "authenticated";



GRANT SELECT("poster_url") ON TABLE "public"."screenings" TO "anon";
GRANT SELECT("poster_url") ON TABLE "public"."screenings" TO "authenticated";



GRANT SELECT("banner_url") ON TABLE "public"."screenings" TO "anon";
GRANT SELECT("banner_url") ON TABLE "public"."screenings" TO "authenticated";



GRANT SELECT("trailer_url") ON TABLE "public"."screenings" TO "anon";
GRANT SELECT("trailer_url") ON TABLE "public"."screenings" TO "authenticated";



GRANT SELECT("release_date") ON TABLE "public"."screenings" TO "anon";
GRANT SELECT("release_date") ON TABLE "public"."screenings" TO "authenticated";



GRANT SELECT("screening_date") ON TABLE "public"."screenings" TO "anon";
GRANT SELECT("screening_date") ON TABLE "public"."screenings" TO "authenticated";



GRANT SELECT("duration") ON TABLE "public"."screenings" TO "anon";
GRANT SELECT("duration") ON TABLE "public"."screenings" TO "authenticated";



GRANT SELECT("location_pricing") ON TABLE "public"."screenings" TO "anon";
GRANT SELECT("location_pricing") ON TABLE "public"."screenings" TO "authenticated";



GRANT SELECT("status") ON TABLE "public"."screenings" TO "anon";
GRANT SELECT("status") ON TABLE "public"."screenings" TO "authenticated";



GRANT SELECT("created_at") ON TABLE "public"."screenings" TO "anon";
GRANT SELECT("created_at") ON TABLE "public"."screenings" TO "authenticated";



GRANT SELECT("updated_at") ON TABLE "public"."screenings" TO "anon";
GRANT SELECT("updated_at") ON TABLE "public"."screenings" TO "authenticated";



GRANT SELECT("cast_crew") ON TABLE "public"."screenings" TO "anon";
GRANT SELECT("cast_crew") ON TABLE "public"."screenings" TO "authenticated";



GRANT SELECT("gallery_images") ON TABLE "public"."screenings" TO "anon";
GRANT SELECT("gallery_images") ON TABLE "public"."screenings" TO "authenticated";



GRANT SELECT("age_rating") ON TABLE "public"."screenings" TO "anon";
GRANT SELECT("age_rating") ON TABLE "public"."screenings" TO "authenticated";



GRANT SELECT("star_rating") ON TABLE "public"."screenings" TO "anon";
GRANT SELECT("star_rating") ON TABLE "public"."screenings" TO "authenticated";



GRANT SELECT("review_count") ON TABLE "public"."screenings" TO "anon";
GRANT SELECT("review_count") ON TABLE "public"."screenings" TO "authenticated";



GRANT SELECT("allowed_countries") ON TABLE "public"."screenings" TO "anon";
GRANT SELECT("allowed_countries") ON TABLE "public"."screenings" TO "authenticated";



GRANT SELECT("blocked_countries") ON TABLE "public"."screenings" TO "anon";
GRANT SELECT("blocked_countries") ON TABLE "public"."screenings" TO "authenticated";



GRANT SELECT("refund_policy") ON TABLE "public"."screenings" TO "anon";
GRANT SELECT("refund_policy") ON TABLE "public"."screenings" TO "authenticated";



GRANT SELECT("max_streams_per_ticket") ON TABLE "public"."screenings" TO "anon";
GRANT SELECT("max_streams_per_ticket") ON TABLE "public"."screenings" TO "authenticated";



GRANT SELECT("max_concurrent_streams") ON TABLE "public"."screenings" TO "anon";
GRANT SELECT("max_concurrent_streams") ON TABLE "public"."screenings" TO "authenticated";



GRANT SELECT("event_type") ON TABLE "public"."screenings" TO "anon";
GRANT SELECT("event_type") ON TABLE "public"."screenings" TO "authenticated";



GRANT SELECT("lifecycle") ON TABLE "public"."screenings" TO "anon";
GRANT SELECT("lifecycle") ON TABLE "public"."screenings" TO "authenticated";



GRANT SELECT("replay_price_ngn") ON TABLE "public"."screenings" TO "anon";
GRANT SELECT("replay_price_ngn") ON TABLE "public"."screenings" TO "authenticated";



GRANT SELECT("replay_price_usd") ON TABLE "public"."screenings" TO "anon";
GRANT SELECT("replay_price_usd") ON TABLE "public"."screenings" TO "authenticated";



GRANT SELECT("replay_access_hours") ON TABLE "public"."screenings" TO "anon";
GRANT SELECT("replay_access_hours") ON TABLE "public"."screenings" TO "authenticated";



GRANT SELECT("cancelled_at") ON TABLE "public"."screenings" TO "anon";
GRANT SELECT("cancelled_at") ON TABLE "public"."screenings" TO "authenticated";



GRANT SELECT("live_price_ngn") ON TABLE "public"."screenings" TO "anon";
GRANT SELECT("live_price_ngn") ON TABLE "public"."screenings" TO "authenticated";



GRANT SELECT("live_price_usd") ON TABLE "public"."screenings" TO "anon";
GRANT SELECT("live_price_usd") ON TABLE "public"."screenings" TO "authenticated";



GRANT SELECT("live_recording_status") ON TABLE "public"."screenings" TO "anon";
GRANT SELECT("live_recording_status") ON TABLE "public"."screenings" TO "authenticated";



GRANT SELECT("live_started_at") ON TABLE "public"."screenings" TO "anon";
GRANT SELECT("live_started_at") ON TABLE "public"."screenings" TO "authenticated";



GRANT SELECT("live_ended_at") ON TABLE "public"."screenings" TO "anon";
GRANT SELECT("live_ended_at") ON TABLE "public"."screenings" TO "authenticated";



GRANT SELECT("live_replay_ready_at") ON TABLE "public"."screenings" TO "anon";
GRANT SELECT("live_replay_ready_at") ON TABLE "public"."screenings" TO "authenticated";



GRANT SELECT("access_model") ON TABLE "public"."screenings" TO "anon";
GRANT SELECT("access_model") ON TABLE "public"."screenings" TO "authenticated";



GRANT SELECT("replay_access_model") ON TABLE "public"."screenings" TO "anon";
GRANT SELECT("replay_access_model") ON TABLE "public"."screenings" TO "authenticated";



GRANT SELECT("base_price") ON TABLE "public"."screenings" TO "anon";
GRANT SELECT("base_price") ON TABLE "public"."screenings" TO "authenticated";



GRANT SELECT("base_currency") ON TABLE "public"."screenings" TO "anon";
GRANT SELECT("base_currency") ON TABLE "public"."screenings" TO "authenticated";



GRANT SELECT("replay_base_price") ON TABLE "public"."screenings" TO "anon";
GRANT SELECT("replay_base_price") ON TABLE "public"."screenings" TO "authenticated";



GRANT SELECT("sales_open_at") ON TABLE "public"."screenings" TO "anon";
GRANT SELECT("sales_open_at") ON TABLE "public"."screenings" TO "authenticated";



GRANT SELECT("sales_close_at") ON TABLE "public"."screenings" TO "anon";
GRANT SELECT("sales_close_at") ON TABLE "public"."screenings" TO "authenticated";



GRANT SELECT("early_bird_price") ON TABLE "public"."screenings" TO "anon";
GRANT SELECT("early_bird_price") ON TABLE "public"."screenings" TO "authenticated";



GRANT SELECT("early_bird_currency") ON TABLE "public"."screenings" TO "anon";
GRANT SELECT("early_bird_currency") ON TABLE "public"."screenings" TO "authenticated";



GRANT SELECT("early_bird_ends_at") ON TABLE "public"."screenings" TO "anon";
GRANT SELECT("early_bird_ends_at") ON TABLE "public"."screenings" TO "authenticated";



GRANT SELECT("early_bird_capacity") ON TABLE "public"."screenings" TO "anon";
GRANT SELECT("early_bird_capacity") ON TABLE "public"."screenings" TO "authenticated";



GRANT SELECT("event_visibility") ON TABLE "public"."screenings" TO "anon";
GRANT SELECT("event_visibility") ON TABLE "public"."screenings" TO "authenticated";



GRANT SELECT("invite_only") ON TABLE "public"."screenings" TO "anon";
GRANT SELECT("invite_only") ON TABLE "public"."screenings" TO "authenticated";



GRANT SELECT("release_access_at") ON TABLE "public"."screenings" TO "anon";
GRANT SELECT("release_access_at") ON TABLE "public"."screenings" TO "authenticated";



GRANT SELECT("event_timezone") ON TABLE "public"."screenings" TO "anon";
GRANT SELECT("event_timezone") ON TABLE "public"."screenings" TO "authenticated";



GRANT SELECT("presale_enabled") ON TABLE "public"."screenings" TO "anon";
GRANT SELECT("presale_enabled") ON TABLE "public"."screenings" TO "authenticated";



GRANT ALL ON TABLE "public"."public_screenings_catalog" TO "service_role";
GRANT SELECT ON TABLE "public"."public_screenings_catalog" TO "anon";
GRANT SELECT ON TABLE "public"."public_screenings_catalog" TO "authenticated";



GRANT INSERT,DELETE,MAINTAIN,UPDATE ON TABLE "public"."revenue_splits" TO "anon";
GRANT SELECT,INSERT,DELETE,MAINTAIN,UPDATE ON TABLE "public"."revenue_splits" TO "authenticated";
GRANT ALL ON TABLE "public"."revenue_splits" TO "service_role";



GRANT ALL ON TABLE "public"."screening_chat_messages" TO "service_role";
GRANT SELECT,INSERT,UPDATE ON TABLE "public"."screening_chat_messages" TO "authenticated";



GRANT INSERT,DELETE,MAINTAIN,UPDATE ON TABLE "public"."screening_comments" TO "anon";
GRANT INSERT,DELETE,MAINTAIN,UPDATE ON TABLE "public"."screening_comments" TO "authenticated";
GRANT ALL ON TABLE "public"."screening_comments" TO "service_role";



GRANT SELECT("id") ON TABLE "public"."screening_comments" TO "anon";
GRANT SELECT("id") ON TABLE "public"."screening_comments" TO "authenticated";



GRANT SELECT("screening_id") ON TABLE "public"."screening_comments" TO "anon";
GRANT SELECT("screening_id") ON TABLE "public"."screening_comments" TO "authenticated";



GRANT SELECT("nickname") ON TABLE "public"."screening_comments" TO "anon";
GRANT SELECT("nickname") ON TABLE "public"."screening_comments" TO "authenticated";



GRANT SELECT("comment") ON TABLE "public"."screening_comments" TO "anon";
GRANT SELECT("comment") ON TABLE "public"."screening_comments" TO "authenticated";



GRANT SELECT("created_at") ON TABLE "public"."screening_comments" TO "anon";
GRANT SELECT("created_at") ON TABLE "public"."screening_comments" TO "authenticated";



GRANT INSERT,DELETE,MAINTAIN,UPDATE ON TABLE "public"."screening_notifications" TO "anon";
GRANT SELECT,INSERT,DELETE,MAINTAIN,UPDATE ON TABLE "public"."screening_notifications" TO "authenticated";
GRANT ALL ON TABLE "public"."screening_notifications" TO "service_role";



GRANT ALL ON TABLE "public"."screening_playback_sessions" TO "service_role";



GRANT ALL ON TABLE "public"."screening_poll_options" TO "service_role";
GRANT SELECT,INSERT,DELETE,UPDATE ON TABLE "public"."screening_poll_options" TO "authenticated";



GRANT ALL ON TABLE "public"."screening_poll_votes" TO "service_role";
GRANT SELECT ON TABLE "public"."screening_poll_votes" TO "authenticated";



GRANT ALL ON TABLE "public"."screening_polls" TO "service_role";
GRANT SELECT,INSERT,UPDATE ON TABLE "public"."screening_polls" TO "authenticated";



GRANT ALL ON TABLE "public"."screening_seat_reservations" TO "service_role";
GRANT SELECT ON TABLE "public"."screening_seat_reservations" TO "authenticated";



GRANT ALL ON TABLE "public"."screening_seats" TO "service_role";
GRANT SELECT,INSERT,UPDATE ON TABLE "public"."screening_seats" TO "authenticated";



GRANT SELECT,MAINTAIN ON TABLE "public"."screening_tickets" TO "authenticated";
GRANT ALL ON TABLE "public"."screening_tickets" TO "service_role";



GRANT ALL ON TABLE "public"."service_provider_bindings" TO "service_role";



GRANT ALL ON TABLE "public"."service_provider_secret_versions" TO "service_role";



GRANT ALL ON TABLE "public"."stream_configs" TO "service_role";



GRANT ALL ON TABLE "public"."stream_provider_event_logs" TO "service_role";



GRANT ALL ON TABLE "public"."studio_accounts" TO "service_role";



GRANT SELECT("id") ON TABLE "public"."studio_accounts" TO "authenticated";



GRANT SELECT("user_id") ON TABLE "public"."studio_accounts" TO "authenticated";



GRANT SELECT("tier") ON TABLE "public"."studio_accounts" TO "authenticated";



GRANT SELECT("company_name") ON TABLE "public"."studio_accounts" TO "authenticated";



GRANT SELECT("cac_number") ON TABLE "public"."studio_accounts" TO "authenticated";



GRANT SELECT("cac_doc_path") ON TABLE "public"."studio_accounts" TO "authenticated";



GRANT SELECT("bank_name") ON TABLE "public"."studio_accounts" TO "authenticated";



GRANT SELECT("bank_account_name") ON TABLE "public"."studio_accounts" TO "authenticated";



GRANT SELECT("rights_declared") ON TABLE "public"."studio_accounts" TO "authenticated";



GRANT SELECT("seats") ON TABLE "public"."studio_accounts" TO "authenticated";



GRANT SELECT("status") ON TABLE "public"."studio_accounts" TO "authenticated";



GRANT SELECT("created_at") ON TABLE "public"."studio_accounts" TO "authenticated";



GRANT SELECT("updated_at") ON TABLE "public"."studio_accounts" TO "authenticated";



GRANT SELECT("review_notes") ON TABLE "public"."studio_accounts" TO "authenticated";



GRANT SELECT("reviewed_by") ON TABLE "public"."studio_accounts" TO "authenticated";



GRANT SELECT("reviewed_at") ON TABLE "public"."studio_accounts" TO "authenticated";



GRANT SELECT("entity_type") ON TABLE "public"."studio_accounts" TO "authenticated";



GRANT SELECT("country_code") ON TABLE "public"."studio_accounts" TO "authenticated";



GRANT SELECT("base_currency") ON TABLE "public"."studio_accounts" TO "authenticated";



GRANT SELECT("verification_status") ON TABLE "public"."studio_accounts" TO "authenticated";



GRANT SELECT("rights_declaration") ON TABLE "public"."studio_accounts" TO "authenticated";



GRANT SELECT("tax_country") ON TABLE "public"."studio_accounts" TO "authenticated";



GRANT SELECT("tax_identifier_suffix") ON TABLE "public"."studio_accounts" TO "authenticated";



GRANT SELECT("payout_bank_suffix") ON TABLE "public"."studio_accounts" TO "authenticated";



GRANT SELECT("payout_bank_country") ON TABLE "public"."studio_accounts" TO "authenticated";



GRANT SELECT("payout_bank_name") ON TABLE "public"."studio_accounts" TO "authenticated";



GRANT SELECT("payout_account_name") ON TABLE "public"."studio_accounts" TO "authenticated";



GRANT SELECT("verification_submitted_at") ON TABLE "public"."studio_accounts" TO "authenticated";



GRANT SELECT("verification_reviewed_at") ON TABLE "public"."studio_accounts" TO "authenticated";



GRANT SELECT("verification_reviewed_by") ON TABLE "public"."studio_accounts" TO "authenticated";



GRANT SELECT("verification_reason") ON TABLE "public"."studio_accounts" TO "authenticated";



GRANT ALL ON TABLE "public"."studio_invitations" TO "service_role";



GRANT INSERT,DELETE,MAINTAIN,UPDATE ON TABLE "public"."studio_members" TO "anon";
GRANT SELECT,INSERT,DELETE,MAINTAIN,UPDATE ON TABLE "public"."studio_members" TO "authenticated";
GRANT ALL ON TABLE "public"."studio_members" TO "service_role";



GRANT ALL ON TABLE "public"."studio_memberships" TO "service_role";
GRANT SELECT ON TABLE "public"."studio_memberships" TO "authenticated";



GRANT SELECT,INSERT,DELETE,MAINTAIN,UPDATE ON TABLE "public"."subscription_plans" TO "anon";
GRANT SELECT,INSERT,DELETE,MAINTAIN,UPDATE ON TABLE "public"."subscription_plans" TO "authenticated";
GRANT ALL ON TABLE "public"."subscription_plans" TO "service_role";



GRANT INSERT,DELETE,MAINTAIN,UPDATE ON TABLE "public"."subscriptions" TO "anon";
GRANT SELECT,INSERT,DELETE,MAINTAIN,UPDATE ON TABLE "public"."subscriptions" TO "authenticated";
GRANT ALL ON TABLE "public"."subscriptions" TO "service_role";



GRANT ALL ON TABLE "public"."support_agents" TO "service_role";
GRANT SELECT ON TABLE "public"."support_agents" TO "authenticated";



GRANT INSERT("user_id"),UPDATE("user_id") ON TABLE "public"."support_agents" TO "authenticated";



GRANT INSERT("display_name"),UPDATE("display_name") ON TABLE "public"."support_agents" TO "authenticated";



GRANT INSERT("department"),UPDATE("department") ON TABLE "public"."support_agents" TO "authenticated";



GRANT INSERT("is_active"),UPDATE("is_active") ON TABLE "public"."support_agents" TO "authenticated";



GRANT UPDATE("updated_at") ON TABLE "public"."support_agents" TO "authenticated";



GRANT ALL ON TABLE "public"."support_messages" TO "service_role";
GRANT SELECT ON TABLE "public"."support_messages" TO "authenticated";



GRANT INSERT("ticket_id") ON TABLE "public"."support_messages" TO "authenticated";



GRANT INSERT("sender_id") ON TABLE "public"."support_messages" TO "authenticated";



GRANT INSERT("body") ON TABLE "public"."support_messages" TO "authenticated";



GRANT INSERT("is_internal") ON TABLE "public"."support_messages" TO "authenticated";



GRANT INSERT("attachment_paths") ON TABLE "public"."support_messages" TO "authenticated";



GRANT ALL ON TABLE "public"."support_operating_hours" TO "service_role";
GRANT SELECT,INSERT,UPDATE ON TABLE "public"."support_operating_hours" TO "authenticated";
GRANT SELECT ON TABLE "public"."support_operating_hours" TO "anon";



GRANT ALL ON TABLE "public"."support_sla_escalation_events" TO "service_role";
GRANT SELECT ON TABLE "public"."support_sla_escalation_events" TO "authenticated";



GRANT ALL ON TABLE "public"."support_sla_policies" TO "service_role";
GRANT SELECT,INSERT,DELETE,UPDATE ON TABLE "public"."support_sla_policies" TO "authenticated";



GRANT ALL ON TABLE "public"."support_tickets" TO "service_role";
GRANT SELECT ON TABLE "public"."support_tickets" TO "authenticated";



GRANT INSERT("user_id") ON TABLE "public"."support_tickets" TO "authenticated";



GRANT INSERT("subject") ON TABLE "public"."support_tickets" TO "authenticated";



GRANT INSERT("category") ON TABLE "public"."support_tickets" TO "authenticated";



GRANT UPDATE("status") ON TABLE "public"."support_tickets" TO "authenticated";



GRANT INSERT("description") ON TABLE "public"."support_tickets" TO "authenticated";



GRANT INSERT("related_content_id") ON TABLE "public"."support_tickets" TO "authenticated";



GRANT INSERT("related_event_id") ON TABLE "public"."support_tickets" TO "authenticated";



GRANT INSERT("related_transaction_reference") ON TABLE "public"."support_tickets" TO "authenticated";



GRANT UPDATE("assigned_agent_id") ON TABLE "public"."support_tickets" TO "authenticated";



GRANT UPDATE("resolution") ON TABLE "public"."support_tickets" TO "authenticated";



GRANT UPDATE("satisfaction_rating") ON TABLE "public"."support_tickets" TO "authenticated";



GRANT UPDATE("resolved_at") ON TABLE "public"."support_tickets" TO "authenticated";



GRANT UPDATE("closed_at") ON TABLE "public"."support_tickets" TO "authenticated";



GRANT UPDATE("updated_at") ON TABLE "public"."support_tickets" TO "authenticated";



GRANT UPDATE("department") ON TABLE "public"."support_tickets" TO "authenticated";



GRANT UPDATE("escalated_at") ON TABLE "public"."support_tickets" TO "authenticated";



GRANT INSERT("channel") ON TABLE "public"."support_tickets" TO "authenticated";



GRANT ALL ON SEQUENCE "public"."support_tickets_ticket_number_seq" TO "anon";
GRANT ALL ON SEQUENCE "public"."support_tickets_ticket_number_seq" TO "authenticated";
GRANT ALL ON SEQUENCE "public"."support_tickets_ticket_number_seq" TO "service_role";



GRANT INSERT,DELETE,MAINTAIN,UPDATE ON TABLE "public"."tenants" TO "anon";
GRANT INSERT,DELETE,MAINTAIN,UPDATE ON TABLE "public"."tenants" TO "authenticated";
GRANT ALL ON TABLE "public"."tenants" TO "service_role";



GRANT SELECT,MAINTAIN ON TABLE "public"."tickets" TO "authenticated";
GRANT ALL ON TABLE "public"."tickets" TO "service_role";



GRANT SELECT,INSERT,DELETE,MAINTAIN,UPDATE ON TABLE "public"."user_roles" TO "authenticated";
GRANT ALL ON TABLE "public"."user_roles" TO "service_role";



GRANT SELECT,INSERT,DELETE,MAINTAIN,UPDATE ON TABLE "public"."user_ticket_entitlements" TO "authenticated";
GRANT ALL ON TABLE "public"."user_ticket_entitlements" TO "service_role";



GRANT ALL ON TABLE "public"."wallet_ledger" TO "service_role";
GRANT SELECT ON TABLE "public"."wallet_ledger" TO "authenticated";



GRANT ALL ON TABLE "public"."wallet_topup_orders" TO "service_role";
GRANT SELECT ON TABLE "public"."wallet_topup_orders" TO "authenticated";



GRANT INSERT,DELETE,MAINTAIN,UPDATE ON TABLE "public"."watch_history" TO "anon";
GRANT SELECT,INSERT,DELETE,MAINTAIN,UPDATE ON TABLE "public"."watch_history" TO "authenticated";
GRANT ALL ON TABLE "public"."watch_history" TO "service_role";



GRANT INSERT,DELETE,MAINTAIN,UPDATE ON TABLE "public"."watch_party_participants" TO "anon";
GRANT SELECT,INSERT,DELETE,MAINTAIN,UPDATE ON TABLE "public"."watch_party_participants" TO "authenticated";
GRANT ALL ON TABLE "public"."watch_party_participants" TO "service_role";



GRANT INSERT,DELETE,MAINTAIN,UPDATE ON TABLE "public"."watch_party_rooms" TO "anon";
GRANT SELECT,INSERT,DELETE,MAINTAIN,UPDATE ON TABLE "public"."watch_party_rooms" TO "authenticated";
GRANT ALL ON TABLE "public"."watch_party_rooms" TO "service_role";



GRANT INSERT,DELETE,MAINTAIN,UPDATE ON TABLE "public"."watchlists" TO "anon";
GRANT SELECT,INSERT,DELETE,MAINTAIN,UPDATE ON TABLE "public"."watchlists" TO "authenticated";
GRANT ALL ON TABLE "public"."watchlists" TO "service_role";



GRANT ALL ON TABLE "public"."withdrawal_requests" TO "service_role";



GRANT SELECT("id") ON TABLE "public"."withdrawal_requests" TO "authenticated";



GRANT SELECT("user_id") ON TABLE "public"."withdrawal_requests" TO "authenticated";



GRANT SELECT("amount") ON TABLE "public"."withdrawal_requests" TO "authenticated";



GRANT SELECT("currency") ON TABLE "public"."withdrawal_requests" TO "authenticated";



GRANT SELECT("bank_name") ON TABLE "public"."withdrawal_requests" TO "authenticated";



GRANT SELECT("account_name") ON TABLE "public"."withdrawal_requests" TO "authenticated";



GRANT SELECT("status") ON TABLE "public"."withdrawal_requests" TO "authenticated";



GRANT SELECT("admin_note") ON TABLE "public"."withdrawal_requests" TO "authenticated";



GRANT SELECT("created_at") ON TABLE "public"."withdrawal_requests" TO "authenticated";



GRANT SELECT("updated_at") ON TABLE "public"."withdrawal_requests" TO "authenticated";



GRANT SELECT("bank_country") ON TABLE "public"."withdrawal_requests" TO "authenticated";



GRANT SELECT("approved_at") ON TABLE "public"."withdrawal_requests" TO "authenticated";



GRANT SELECT("rejected_at") ON TABLE "public"."withdrawal_requests" TO "authenticated";



GRANT SELECT("processing_at") ON TABLE "public"."withdrawal_requests" TO "authenticated";



GRANT SELECT("payout_reference") ON TABLE "public"."withdrawal_requests" TO "authenticated";



GRANT SELECT("payout_provider_key") ON TABLE "public"."withdrawal_requests" TO "authenticated";



GRANT SELECT("paid_at") ON TABLE "public"."withdrawal_requests" TO "authenticated";



GRANT SELECT("failure_reason") ON TABLE "public"."withdrawal_requests" TO "authenticated";



ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON SEQUENCES TO "postgres";
ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON SEQUENCES TO "anon";
ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON SEQUENCES TO "authenticated";
ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON SEQUENCES TO "service_role";






ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON FUNCTIONS TO "postgres";
ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON FUNCTIONS TO "anon";
ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON FUNCTIONS TO "authenticated";
ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON FUNCTIONS TO "service_role";






ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON TABLES TO "postgres";
ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON TABLES TO "anon";
ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON TABLES TO "authenticated";
ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON TABLES TO "service_role";
