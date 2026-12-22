-- P4 private invitation authorization contract checks.
-- Run after migrations in an isolated Supabase/Postgres test database.
begin;

do $$
declare
  v_def text;
  v_cols text[];
begin
  select pg_get_functiondef('public.live_authorize_signaling(uuid,text)'::regprocedure)
    into v_def;
  if v_def not like '%PRIVATE_TEST%' or v_def not like '%live_session_invitations%' then
    raise exception 'Private invitation authorization branch is missing';
  end if;
  if v_def not like '%status=''ACCEPTED''%' or v_def not like '%expires_at>now()%' then
    raise exception 'Invitation must be accepted and unexpired';
  end if;
  if v_def not like '%errcode=''42501''%' then
    raise exception 'Unauthorized access must fail closed with 42501';
  end if;
  if v_def not like '%user_ticket_entitlements%' then
    raise exception 'Public ticket entitlement authorization was removed';
  end if;

  select array_agg(column_name order by ordinal_position)
    into v_cols
  from information_schema.columns
  where table_schema='public' and table_name='live_session_invitations';
  if not (v_cols @> array['id','session_id','invitee_user_id','invitee_email','invited_by','status','expires_at','created_at','updated_at']) then
    raise exception 'Invitation table contract is incomplete: %',v_cols;
  end if;
  if not (select relrowsecurity from pg_class where oid='public.live_session_invitations'::regclass) then
    raise exception 'RLS must be enabled on live_session_invitations';
  end if;
  if has_table_privilege('authenticated','public.live_session_invitations','select') then
    raise exception 'Authenticated users must not directly read invitation rows';
  end if;
end $$;

rollback;
