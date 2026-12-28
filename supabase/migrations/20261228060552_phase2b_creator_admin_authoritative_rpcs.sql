
-- Phase 2B-2: audited creator administration RPCs.
-- Additive only: no RLS policies or table grants are changed.
alter table public.studio_accounts
  add column if not exists instant_live_enabled boolean not null default false;

comment on column public.studio_accounts.instant_live_enabled is
  'Platform-admin controlled permission for approved creator instant-live access. Live creation paths must enforce this flag.';

create or replace function public.admin_manage_creator(
  p_user_id uuid,
  p_action text,
  p_tier text default null,
  p_reason text default null
) returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $function$
declare
  v_actor uuid := auth.uid();
  v_account public.studio_accounts%rowtype;
  v_old jsonb;
  v_new jsonb;
  v_tier text;
begin
  if v_actor is null or not exists (
    select 1 from public.user_roles
    where user_id = v_actor and role in ('super_admin'::public.app_role, 'platform_admin'::public.app_role)
  ) then
    raise exception 'platform_admin_required' using errcode = '42501';
  end if;

  if p_user_id is null or p_user_id = v_actor then
    raise exception 'self_management_forbidden' using errcode = '42501';
  end if;

  if p_action not in ('approve', 'reject', 'suspend', 'update_tier') then
    raise exception 'invalid_creator_action' using errcode = '22023';
  end if;

  if p_action in ('reject', 'suspend') and length(trim(coalesce(p_reason, ''))) < 10 then
    raise exception 'admin_reason_required' using errcode = '22023';
  end if;

  select * into v_account
  from public.studio_accounts
  where user_id = p_user_id
  for update;

  if not found then
    raise exception 'creator_account_not_found' using errcode = 'P0002';
  end if;

  v_old := jsonb_build_object(
    'tier', v_account.tier,
    'status', v_account.status,
    'verification_status', v_account.verification_status,
    'instant_live_enabled', v_account.instant_live_enabled
  );

  if p_action = 'approve' then
    if v_account.status not in ('pending', 'rejected') then
      raise exception 'creator_not_approvable_from_current_state' using errcode = '23514';
    end if;
    v_tier := coalesce(nullif(trim(p_tier), ''),
      case v_account.tier
        when 'creator' then 'Emerging Creator'
        when 'business' then 'Entertainment Organisation'
        else v_account.tier
      end
    );
    if v_tier not in ('Viewer', 'Emerging Creator', 'Professional Creator', 'Entertainment Organisation') then
      raise exception 'invalid_creator_tier' using errcode = '22023';
    end if;
    update public.studio_accounts
    set status = 'approved',
        tier = v_tier,
        verification_status = 'APPROVED'::public.creator_verification_status,
        reviewed_by = v_actor,
        reviewed_at = now(),
        review_notes = nullif(trim(p_reason), ''),
        verification_reviewed_by = v_actor,
        verification_reviewed_at = now(),
        verification_reason = nullif(trim(p_reason), ''),
        updated_at = now()
    where id = v_account.id;

    if v_tier = 'Viewer' then
      delete from public.user_roles where user_id = p_user_id and role = 'creator'::public.app_role;
    elsif not exists (
      select 1 from public.user_roles where user_id = p_user_id and role = 'creator'::public.app_role
    ) then
      insert into public.user_roles(user_id, role) values (p_user_id, 'creator'::public.app_role);
    end if;

  elsif p_action = 'reject' then
    if v_account.status not in ('pending', 'rejected') then
      raise exception 'creator_not_rejectable_from_current_state' using errcode = '23514';
    end if;
    update public.studio_accounts
    set status = 'rejected',
        verification_status = 'REJECTED'::public.creator_verification_status,
        reviewed_by = v_actor,
        reviewed_at = now(),
        review_notes = trim(p_reason),
        verification_reviewed_by = v_actor,
        verification_reviewed_at = now(),
        verification_reason = trim(p_reason),
        updated_at = now()
    where id = v_account.id;
    update public.studio_accounts set instant_live_enabled = false where id = v_account.id;

  elsif p_action = 'suspend' then
    if v_account.status <> 'approved' then
      raise exception 'only_approved_creators_can_be_suspended' using errcode = '23514';
    end if;
    update public.studio_accounts
    set status = 'suspended',
        verification_status = 'SUSPENDED'::public.creator_verification_status,
        reviewed_by = v_actor,
        reviewed_at = now(),
        review_notes = trim(p_reason),
        verification_reviewed_by = v_actor,
        verification_reviewed_at = now(),
        verification_reason = trim(p_reason),
        instant_live_enabled = false,
        updated_at = now()
    where id = v_account.id;

  else
    if p_tier not in ('Viewer', 'Emerging Creator', 'Professional Creator', 'Entertainment Organisation') then
      raise exception 'invalid_creator_tier' using errcode = '22023';
    end if;
    if v_account.status <> 'approved' or v_account.verification_status <> 'APPROVED' then
      raise exception 'only_approved_creators_can_change_tier' using errcode = '23514';
    end if;
    update public.studio_accounts
    set tier = p_tier,
        instant_live_enabled = case when p_tier = 'Viewer' then false else instant_live_enabled end,
        updated_at = now()
    where id = v_account.id;

    if p_tier = 'Viewer' then
      delete from public.user_roles where user_id = p_user_id and role = 'creator'::public.app_role;
    elsif not exists (
      select 1 from public.user_roles where user_id = p_user_id and role = 'creator'::public.app_role
    ) then
      insert into public.user_roles(user_id, role) values (p_user_id, 'creator'::public.app_role);
    end if;
  end if;

  select jsonb_build_object(
    'tier', tier,
    'status', status,
    'verification_status', verification_status,
    'instant_live_enabled', instant_live_enabled
  ) into v_new
  from public.studio_accounts where id = v_account.id;

  insert into public.audit_logs(user_id, tenant_id, action, entity_type, entity_id, old_data, new_data)
  values (
    v_actor, v_account.id, 'admin.creator.' || p_action, 'studio_account', v_account.id,
    v_old, v_new || jsonb_build_object('target_user_id', p_user_id, 'reason', nullif(trim(p_reason), ''))
  );

  return jsonb_build_object('user_id', p_user_id, 'account_id', v_account.id, 'action', p_action, 'state', v_new);
end;
$function$;

create or replace function public.admin_moderate_creator_content(
  p_content_id uuid,
  p_action text,
  p_reason text default null
) returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $function$
declare
  v_actor uuid := auth.uid();
  v_content public.content%rowtype;
  v_old jsonb;
  v_new jsonb;
begin
  if v_actor is null or not exists (
    select 1 from public.user_roles
    where user_id = v_actor and role in ('super_admin'::public.app_role, 'platform_admin'::public.app_role)
  ) then
    raise exception 'platform_admin_required' using errcode = '42501';
  end if;

  if p_action not in ('feature', 'unfeature', 'takedown', 'restore') then
    raise exception 'invalid_content_moderation_action' using errcode = '22023';
  end if;

  if p_action in ('takedown', 'restore') and length(trim(coalesce(p_reason, ''))) < 10 then
    raise exception 'moderation_reason_required' using errcode = '22023';
  end if;

  select * into v_content from public.content where id = p_content_id for update;
  if not found then
    raise exception 'content_not_found' using errcode = 'P0002';
  end if;

  v_old := jsonb_build_object(
    'status', v_content.status,
    'lifecycle_state', v_content.lifecycle_state,
    'is_featured', v_content.is_featured
  );

  if p_action in ('feature', 'unfeature') then
    if v_content.status <> 'published' or v_content.lifecycle_state not in ('PUBLISHED', 'UPDATED') then
      raise exception 'only_published_content_can_be_featured' using errcode = '23514';
    end if;
    update public.content
    set is_featured = (p_action = 'feature'), updated_at = now()
    where id = p_content_id;

  elsif p_action = 'takedown' then
    if v_content.status not in ('published', 'scheduled')
       or v_content.lifecycle_state not in ('APPROVED', 'SCHEDULED', 'PUBLISHED', 'UPDATED') then
      raise exception 'content_not_takedown_eligible' using errcode = '23514';
    end if;
    update public.content
    set lifecycle_state = 'WITHDRAWN'::public.creator_content_lifecycle,
        status = 'archived'::public.content_status,
        is_featured = false,
        updated_at = now()
    where id = p_content_id;

  else
    if v_content.lifecycle_state <> 'WITHDRAWN' or v_content.status not in ('archived', 'deleted') then
      raise exception 'content_not_restorable' using errcode = '23514';
    end if;
    -- Restore into the review queue, not directly to public distribution.
    update public.content
    set lifecycle_state = 'REVIEW'::public.creator_content_lifecycle,
        status = 'draft'::public.content_status,
        is_featured = false,
        updated_at = now()
    where id = p_content_id;
  end if;

  select jsonb_build_object(
    'status', status,
    'lifecycle_state', lifecycle_state,
    'is_featured', is_featured
  ) into v_new from public.content where id = p_content_id;

  insert into public.audit_logs(user_id, tenant_id, action, entity_type, entity_id, old_data, new_data)
  values (
    v_actor, v_content.tenant_id, 'admin.content.' || p_action, 'content', p_content_id,
    v_old, v_new || jsonb_build_object('creator_id', v_content.creator_id, 'reason', nullif(trim(p_reason), ''))
  );

  return jsonb_build_object('content_id', p_content_id, 'action', p_action, 'state', v_new);
end;
$function$;

create or replace function public.admin_set_creator_live_permission(
  p_user_id uuid,
  p_action text,
  p_reason text default null
) returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $function$
declare
  v_actor uuid := auth.uid();
  v_account public.studio_accounts%rowtype;
  v_enabled boolean;
begin
  if v_actor is null or not exists (
    select 1 from public.user_roles
    where user_id = v_actor and role in ('super_admin'::public.app_role, 'platform_admin'::public.app_role)
  ) then
    raise exception 'platform_admin_required' using errcode = '42501';
  end if;

  if p_action not in ('enable', 'disable') then
    raise exception 'invalid_live_permission_action' using errcode = '22023';
  end if;

  select * into v_account from public.studio_accounts where user_id = p_user_id for update;
  if not found then
    raise exception 'creator_account_not_found' using errcode = 'P0002';
  end if;

  if p_action = 'enable' and (
    v_account.status <> 'approved'
    or v_account.verification_status <> 'APPROVED'
    or v_account.tier = 'Viewer'
  ) then
    raise exception 'approved_non_viewer_creator_required' using errcode = '23514';
  end if;

  v_enabled := (p_action = 'enable');

  update public.studio_accounts
  set instant_live_enabled = v_enabled, updated_at = now()
  where id = v_account.id;

  insert into public.audit_logs(user_id, tenant_id, action, entity_type, entity_id, old_data, new_data)
  values (
    v_actor, v_account.id, 'admin.creator.instant_live.' || p_action, 'studio_account', v_account.id,
    jsonb_build_object('instant_live_enabled', v_account.instant_live_enabled, 'target_user_id', p_user_id),
    jsonb_build_object('instant_live_enabled', v_enabled, 'target_user_id', p_user_id, 'reason', nullif(trim(p_reason), ''))
  );

  return jsonb_build_object('user_id', p_user_id, 'account_id', v_account.id, 'instant_live_enabled', v_enabled);
end;
$function$;

revoke all on function public.admin_manage_creator(uuid, text, text, text) from public, anon, authenticated, service_role;
revoke all on function public.admin_moderate_creator_content(uuid, text, text) from public, anon, authenticated, service_role;
revoke all on function public.admin_set_creator_live_permission(uuid, text, text) from public, anon, authenticated, service_role;

grant execute on function public.admin_manage_creator(uuid, text, text, text) to authenticated;
grant execute on function public.admin_moderate_creator_content(uuid, text, text) to authenticated;
grant execute on function public.admin_set_creator_live_permission(uuid, text, text) to authenticated;
