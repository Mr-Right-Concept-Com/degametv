-- Deterministic authorization behavior test. Run only against an isolated migrated Supabase/Postgres test DB.
-- It creates disposable auth identities and control-plane fixtures inside a transaction, then rolls everything back.
begin;
do $$
declare
  v_owner uuid := '00000000-0000-4000-8000-000000000101';
  v_member uuid := '00000000-0000-4000-8000-000000000102';
  v_invited uuid := '00000000-0000-4000-8000-000000000103';
  v_revoked uuid := '00000000-0000-4000-8000-000000000104';
  v_expired uuid := '00000000-0000-4000-8000-000000000105';
  v_random uuid := '00000000-0000-4000-8000-000000000106';
  v_ticket uuid := '00000000-0000-4000-8000-000000000107';
  v_studio uuid := '00000000-0000-4000-8000-000000000201';
  v_private_session uuid := '00000000-0000-4000-8000-000000000301';
  v_public_session uuid := '00000000-0000-4000-8000-000000000302';
  v_result jsonb;
  v_state text;
begin
  insert into auth.users(id,aud,role,email,created_at,updated_at) values
    (v_owner,'authenticated','authenticated','p4-owner@example.invalid',now(),now()),
    (v_member,'authenticated','authenticated','p4-member@example.invalid',now(),now()),
    (v_invited,'authenticated','authenticated','p4-invited@example.invalid',now(),now()),
    (v_revoked,'authenticated','authenticated','p4-revoked@example.invalid',now(),now()),
    (v_expired,'authenticated','authenticated','p4-expired@example.invalid',now(),now()),
    (v_random,'authenticated','authenticated','p4-random@example.invalid',now(),now()),
    (v_ticket,'authenticated','authenticated','p4-ticket@example.invalid',now(),now());

  insert into public.studio_accounts(id,user_id) values(v_studio,v_owner);
  insert into public.studio_memberships(studio_account_id,user_id,role,accepted_at)
    values(v_studio,v_member,'PRODUCER',now());

  -- Bypass only the lifecycle transition trigger for the fixture row; it is re-enabled before any authorization call.
  -- This isolates the ticket-entitlement check from the separate LIVE lifecycle gate.
  execute 'alter table public.live_broadcast_sessions disable trigger live_broadcast_session_transition_guard';
  insert into public.live_broadcast_sessions(id,studio_account_id,creator_id,created_by,title,session_mode,lifecycle_state)
    values(v_private_session,v_studio,v_owner,v_owner,'P4 private authorization','PRIVATE_TEST','DRAFT'),
          (v_public_session,v_studio,v_owner,v_owner,'P4 public ticket authorization','TICKETED_PPV','LIVE_OPEN');
  execute 'alter table public.live_broadcast_sessions enable trigger live_broadcast_session_transition_guard';

  insert into public.live_session_invitations(session_id,invitee_user_id,invited_by,status,expires_at)
    values(v_private_session,v_invited,v_owner,'ACCEPTED',now()+interval '1 hour'),
          (v_private_session,v_revoked,v_owner,'REVOKED',now()+interval '1 hour'),
          (v_private_session,v_expired,v_owner,'ACCEPTED',now()-interval '1 hour');

  -- Session owner is authorized as a private subscriber.
  perform set_config('request.jwt.claim.sub',v_owner::text,true);
  perform set_config('request.jwt.claims',jsonb_build_object('sub',v_owner,'email','p4-owner@example.invalid')::text,true);
  v_result := public.live_authorize_signaling(v_private_session,'subscriber');
  if v_result->>'session_mode'<>'PRIVATE_TEST' then raise exception 'owner_private_subscriber_contract_failed'; end if;

  -- An accepted, permitted Studio member is authorized.
  perform set_config('request.jwt.claim.sub',v_member::text,true);
  perform set_config('request.jwt.claims',jsonb_build_object('sub',v_member,'email','p4-member@example.invalid')::text,true);
  perform public.live_authorize_signaling(v_private_session,'subscriber');

  -- An accepted, unexpired user invitation is authorized.
  perform set_config('request.jwt.claim.sub',v_invited::text,true);
  perform set_config('request.jwt.claims',jsonb_build_object('sub',v_invited,'email','p4-invited@example.invalid')::text,true);
  perform public.live_authorize_signaling(v_private_session,'subscriber');

  -- Revoked and expired invitations are denied with SQLSTATE 42501 (HTTP 403 mapping).
  perform set_config('request.jwt.claim.sub',v_revoked::text,true);
  perform set_config('request.jwt.claims',jsonb_build_object('sub',v_revoked,'email','p4-revoked@example.invalid')::text,true);
  begin
    perform public.live_authorize_signaling(v_private_session,'subscriber');
    raise exception 'revoked_invitation_was_accepted';
  exception when others then
    get stacked diagnostics v_state = returned_sqlstate;
    if v_state<>'42501' then raise; end if;
  end;

  perform set_config('request.jwt.claim.sub',v_expired::text,true);
  perform set_config('request.jwt.claims',jsonb_build_object('sub',v_expired,'email','p4-expired@example.invalid')::text,true);
  begin
    perform public.live_authorize_signaling(v_private_session,'subscriber');
    raise exception 'expired_invitation_was_accepted';
  exception when others then
    get stacked diagnostics v_state = returned_sqlstate;
    if v_state<>'42501' then raise; end if;
  end;

  -- An unrelated identity has no access.
  perform set_config('request.jwt.claim.sub',v_random::text,true);
  perform set_config('request.jwt.claims',jsonb_build_object('sub',v_random,'email','p4-random@example.invalid')::text,true);
  begin
    perform public.live_authorize_signaling(v_private_session,'subscriber');
    raise exception 'unauthorized_subscriber_was_accepted';
  exception when others then
    get stacked diagnostics v_state = returned_sqlstate;
    if v_state<>'42501' then raise; end if;
  end;

  -- A LIVE ticketed session without a paid entitlement must still be denied.
  perform set_config('request.jwt.claim.sub',v_ticket::text,true);
  perform set_config('request.jwt.claims',jsonb_build_object('sub',v_ticket,'email','p4-ticket@example.invalid')::text,true);
  begin
    perform public.live_authorize_signaling(v_public_session,'subscriber');
    raise exception 'ticketed_subscriber_without_entitlement_was_accepted';
  exception when others then
    get stacked diagnostics v_state = returned_sqlstate;
    if v_state<>'42501' then raise; end if;
  end;
end $$;
rollback;
