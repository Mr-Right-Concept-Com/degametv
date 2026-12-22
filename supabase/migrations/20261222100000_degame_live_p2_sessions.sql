-- Additive DeGame Live P2 orchestration. Existing live_streams enums and provider records are untouched.
create table if not exists public.live_broadcast_sessions(
 id uuid primary key default gen_random_uuid(),
 live_stream_id uuid references public.live_streams(id) on delete set null,
 screening_id uuid references public.screenings(id) on delete set null,
 studio_account_id uuid not null references public.studio_accounts(id),
 creator_id uuid not null references auth.users(id),
 created_by uuid not null references auth.users(id),
 title text not null check(length(btrim(title)) between 2 and 180),
 description text,
 session_mode text not null check(session_mode in ('PRIVATE_TEST','FREE_LIVE','TICKETED_PPV','HYBRID_GATED')),
 lifecycle_state text not null default 'DRAFT' check(lifecycle_state in ('DRAFT','SCHEDULED','TESTING','WAITING_FOR_SFU','LIVE_OPEN','LIVE_GATED','ENDING','PROCESSING_REPLAY','REPLAY_AVAILABLE','FAILED','CANCELLED')),
 room_id uuid not null default gen_random_uuid() unique,
 sfu_node_id text,
 sfu_ready_at timestamptz,
 gate_switched_at timestamptz,
 started_at timestamptz,
 ended_at timestamptz,
 health_snapshot jsonb not null default '{}'::jsonb check(jsonb_typeof(health_snapshot)='object'),
 created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create index if not exists live_broadcast_sessions_creator_idx on public.live_broadcast_sessions(creator_id,created_at desc);
create index if not exists live_broadcast_sessions_screening_idx on public.live_broadcast_sessions(screening_id) where screening_id is not null;
create table if not exists public.live_signaling_tokens(
 id uuid primary key default gen_random_uuid(),
 session_id uuid not null references public.live_broadcast_sessions(id) on delete cascade,
 subject_id uuid not null references auth.users(id) on delete cascade,
 participant_role text not null check(participant_role in ('publisher','subscriber','guest')),
 room_id uuid not null, token_jti uuid not null unique, expires_at timestamptz not null,
 created_by uuid not null references auth.users(id), created_at timestamptz not null default now(), revoked_at timestamptz
);
create index if not exists live_signaling_tokens_expiry_idx on public.live_signaling_tokens(session_id,expires_at);
alter table public.live_broadcast_sessions enable row level security;
alter table public.live_signaling_tokens enable row level security;
drop policy if exists live_broadcast_sessions_member_read on public.live_broadcast_sessions;
create policy live_broadcast_sessions_member_read on public.live_broadcast_sessions for select to authenticated using(
 created_by=(select auth.uid()) or exists(select 1 from public.studio_accounts a where a.id=studio_account_id and a.user_id=(select auth.uid()))
 or exists(select 1 from public.studio_memberships m where m.studio_account_id=live_broadcast_sessions.studio_account_id and m.user_id=(select auth.uid()) and m.accepted_at is not null and m.revoked_at is null)
);
drop policy if exists live_signaling_tokens_no_client_read on public.live_signaling_tokens;
create policy live_signaling_tokens_no_client_read on public.live_signaling_tokens for select to authenticated using(false);
revoke all on public.live_signaling_tokens from anon,authenticated;
revoke all on public.live_broadcast_sessions from anon,authenticated;
grant select on public.live_broadcast_sessions to authenticated;

create or replace function public.live_studio_role(p_studio uuid,p_actor uuid) returns text
language sql stable security definer set search_path=public,pg_temp as $$
 select case when a.user_id=p_actor then 'owner' else lower(m.role) end
 from public.studio_accounts a left join public.studio_memberships m
 on m.studio_account_id=a.id and m.user_id=p_actor and m.accepted_at is not null and m.revoked_at is null
 where a.id=p_studio and (a.user_id=p_actor or m.user_id=p_actor)
 and coalesce(a.verification_status::text,'')<>'SUSPENDED' limit 1
$$;
create or replace function public.live_creator_approved(p_studio uuid) returns boolean
language sql stable security definer set search_path=public,pg_temp as $$
 select exists(select 1 from public.studio_accounts a where a.id=p_studio and a.verification_status::text='APPROVED')
$$;
create or replace function public.live_operator(p_session uuid,p_actor uuid) returns boolean
language sql stable security definer set search_path=public,pg_temp as $$
 select exists(select 1 from public.live_broadcast_sessions s where s.id=p_session and
 public.live_studio_role(s.studio_account_id,p_actor) in ('owner','admin','producer','director','host','lead_operator','sound_engineer','stage_director','co_host'))
$$;

create or replace function public.live_create_broadcast_session(p_title text,p_description text,p_session_mode text,p_screening_id uuid default null)
returns jsonb language plpgsql security definer set search_path=public,pg_temp as $$
declare v_actor uuid:=auth.uid(); v_studio public.studio_accounts%rowtype; v_role text; v_row public.live_broadcast_sessions%rowtype; v_stream uuid;
begin
 if v_actor is null then raise exception 'Authentication required' using errcode='42501'; end if;
 if p_session_mode not in ('PRIVATE_TEST','FREE_LIVE','TICKETED_PPV','HYBRID_GATED') then raise exception 'Invalid session mode' using errcode='22023'; end if;
 select a.* into v_studio from public.studio_accounts a where a.user_id=v_actor or exists(
  select 1 from public.studio_memberships m where m.studio_account_id=a.id and m.user_id=v_actor and m.accepted_at is not null and m.revoked_at is null
 ) order by (a.user_id=v_actor) desc limit 1;
 if not found then raise exception 'Accepted Studio membership required' using errcode='42501'; end if;
 v_role:=public.live_studio_role(v_studio.id,v_actor);
 if v_role is null or v_role not in ('owner','admin','producer','director','host','lead_operator','sound_engineer','stage_director','co_host') then
  raise exception 'Studio role cannot create draft sessions' using errcode='42501'; end if;
 if p_screening_id is not null and not exists(select 1 from public.screenings sc join public.content c on c.id=sc.content_id where sc.id=p_screening_id and c.creator_id=v_studio.user_id) then
  raise exception 'Screening is not owned by Studio creator' using errcode='42501'; end if;
 select id into v_stream from public.live_streams where p_screening_id is not null and screening_id=p_screening_id order by created_at desc limit 1;
 insert into public.live_broadcast_sessions(live_stream_id,screening_id,studio_account_id,creator_id,created_by,title,description,session_mode)
 values(v_stream,p_screening_id,v_studio.id,v_studio.user_id,v_actor,btrim(p_title),nullif(btrim(p_description),''),p_session_mode)
 returning * into v_row;
 return to_jsonb(v_row)||jsonb_build_object('actor_role',v_role);
end $$;

create or replace function public.live_get_broadcast_session(p_session_id uuid) returns jsonb
language plpgsql stable security definer set search_path=public,pg_temp as $$
declare v public.live_broadcast_sessions%rowtype; v_role text;
begin
 if auth.uid() is null then raise exception 'Authentication required' using errcode='42501'; end if;
 select * into v from public.live_broadcast_sessions where id=p_session_id;
 if not found then raise exception 'Session not found' using errcode='P0002'; end if;
 v_role:=public.live_studio_role(v.studio_account_id,auth.uid());
 if v_role is null and v.created_by<>auth.uid() then raise exception 'Not allowed' using errcode='42501'; end if;
 return to_jsonb(v)||jsonb_build_object(
  'actor_role',v_role,'creator_approved',public.live_creator_approved(v.studio_account_id),
  'allowed_next_transitions',case
   when v_role is null or v_role not in ('owner','admin','producer','director','host','lead_operator','sound_engineer','stage_director','co_host') then '[]'::jsonb
   when v.lifecycle_state='DRAFT' then jsonb_build_array('SCHEDULED','TESTING','CANCELLED')
   when v.lifecycle_state='SCHEDULED' then jsonb_build_array('TESTING','CANCELLED')
   when v.lifecycle_state='TESTING' then jsonb_build_array('WAITING_FOR_SFU','ENDING','FAILED','CANCELLED')
   when v.lifecycle_state='WAITING_FOR_SFU' and v.sfu_node_id is not null and v.sfu_ready_at is not null and public.live_creator_approved(v.studio_account_id) and v_role in ('owner','lead_operator') then jsonb_build_array('LIVE_OPEN','LIVE_GATED','ENDING','FAILED','CANCELLED')
   when v.lifecycle_state='WAITING_FOR_SFU' then jsonb_build_array('ENDING','FAILED','CANCELLED')
   when v.lifecycle_state='LIVE_OPEN' and public.live_creator_approved(v.studio_account_id) and v_role in ('owner','lead_operator') then jsonb_build_array('LIVE_GATED','ENDING')
   when v.lifecycle_state in ('LIVE_OPEN','LIVE_GATED') then jsonb_build_array('ENDING')
   when v.lifecycle_state='ENDING' then jsonb_build_array('PROCESSING_REPLAY','FAILED')
   when v.lifecycle_state='PROCESSING_REPLAY' then jsonb_build_array('REPLAY_AVAILABLE','FAILED')
   else '[]'::jsonb end
 );
end $$;

create or replace function public.live_transition_broadcast_session(p_session_id uuid,p_next_state text) returns jsonb
language plpgsql security definer set search_path=public,pg_temp as $$
declare v public.live_broadcast_sessions%rowtype; r text;
begin
 if auth.uid() is null then raise exception 'Authentication required' using errcode='42501'; end if;
 select * into v from public.live_broadcast_sessions where id=p_session_id for update;
 if not found then raise exception 'Session not found' using errcode='P0002'; end if;
 r:=public.live_studio_role(v.studio_account_id,auth.uid());
 if r is null or r not in ('owner','admin','producer','director','host','lead_operator','sound_engineer','stage_director','co_host') then raise exception 'Active Studio operator required' using errcode='42501'; end if;
 if p_next_state in ('LIVE_OPEN','LIVE_GATED') then
  if v.session_mode='PRIVATE_TEST' then raise exception 'Private test sessions cannot be published' using errcode='42501'; end if;
  if p_next_state='LIVE_OPEN' and v.session_mode='TICKETED_PPV' then raise exception 'Ticketed PPV sessions must start gated' using errcode='22023'; end if;
  if p_next_state='LIVE_GATED' and v.session_mode not in ('TICKETED_PPV','HYBRID_GATED') then raise exception 'Only ticketed or hybrid sessions can be gated' using errcode='22023'; end if;
  if not public.live_creator_approved(v.studio_account_id) or r is null or r not in ('owner','lead_operator') then raise exception 'APPROVED verification and owner/lead-operator authority required' using errcode='42501'; end if;
  if p_next_state='LIVE_OPEN' and (v.lifecycle_state<>'WAITING_FOR_SFU' or v.sfu_node_id is null or v.sfu_ready_at is null) then
   raise exception 'DeGame SFU is offline or has not attested readiness; public LIVE remains blocked until P3' using errcode='55000';
  end if;
  if p_next_state='LIVE_GATED' and v.lifecycle_state='WAITING_FOR_SFU' and (v.sfu_node_id is null or v.sfu_ready_at is null) then
   raise exception 'DeGame SFU is offline or has not attested readiness; paid LIVE remains blocked until P3' using errcode='55000';
  end if;
 end if;
 if not ((v.lifecycle_state='DRAFT' and p_next_state in ('SCHEDULED','TESTING','CANCELLED')) or
 (v.lifecycle_state='SCHEDULED' and p_next_state in ('TESTING','CANCELLED')) or
 (v.lifecycle_state='TESTING' and p_next_state in ('WAITING_FOR_SFU','ENDING','FAILED','CANCELLED')) or
 (v.lifecycle_state='WAITING_FOR_SFU' and p_next_state in ('ENDING','FAILED','CANCELLED')) or
 (v.lifecycle_state in ('LIVE_OPEN','LIVE_GATED') and p_next_state in ('LIVE_GATED','ENDING')) or
 (v.lifecycle_state='ENDING' and p_next_state in ('PROCESSING_REPLAY','FAILED')) or
 (v.lifecycle_state='PROCESSING_REPLAY' and p_next_state in ('REPLAY_AVAILABLE','FAILED'))) then
  raise exception 'Illegal lifecycle transition % -> %',v.lifecycle_state,p_next_state using errcode='22023';
 end if;
 update public.live_broadcast_sessions set lifecycle_state=p_next_state,
 gate_switched_at=case when v.lifecycle_state='LIVE_OPEN' and p_next_state='LIVE_GATED' then now() else gate_switched_at end,
 started_at=case when p_next_state in ('LIVE_OPEN','LIVE_GATED') then coalesce(started_at,now()) else started_at end,
 ended_at=case when p_next_state='ENDING' then coalesce(ended_at,now()) else ended_at end,updated_at=now()
 where id=p_session_id returning * into v;
 return to_jsonb(v);
end $$;

create or replace function public.live_authorize_signaling(p_session_id uuid,p_participant_role text) returns jsonb
language plpgsql stable security definer set search_path=public,pg_temp as $$
declare v public.live_broadcast_sessions%rowtype; r text; ok boolean:=false;
begin
 if auth.uid() is null then raise exception 'Authentication required' using errcode='42501'; end if;
 if p_participant_role not in ('publisher','subscriber','guest') then raise exception 'Invalid role' using errcode='22023'; end if;
 select * into v from public.live_broadcast_sessions where id=p_session_id;
 if not found then raise exception 'Session not found' using errcode='P0002'; end if;
 r:=public.live_studio_role(v.studio_account_id,auth.uid());
 if p_participant_role='publisher' then
  if r is null or r not in ('owner','admin','producer','director','host','lead_operator','sound_engineer','stage_director','co_host') then raise exception 'Publisher Studio role required' using errcode='42501'; end if;
  if v.session_mode<>'PRIVATE_TEST' and (not public.live_creator_approved(v.studio_account_id) or r not in ('owner','lead_operator')) then raise exception 'Approved owner/lead-operator required' using errcode='42501'; end if;
  if v.lifecycle_state not in ('DRAFT','TESTING','WAITING_FOR_SFU','LIVE_OPEN','LIVE_GATED') then raise exception 'Session not accepting publisher' using errcode='55000'; end if;
 else
  if v.session_mode='PRIVATE_TEST' then raise exception 'Private test room has no subscribers' using errcode='42501'; end if;
  if v.lifecycle_state not in ('LIVE_OPEN','LIVE_GATED') then raise exception 'Session is not publicly playable' using errcode='55000'; end if;
  if v.lifecycle_state='LIVE_GATED' or v.session_mode='TICKETED_PPV' then
   select exists(select 1 from public.user_ticket_entitlements e where e.user_id=auth.uid() and e.screening_id=v.screening_id and e.is_active=true and lower(e.entitlement_status)='active' and e.revoked_at is null and (e.valid_until is null or e.valid_until>now()) and lower(e.payment_status) in ('paid','completed','succeeded')) into ok;
   if not ok then raise exception 'Active paid entitlement required' using errcode='42501'; end if;
  end if;
 end if;
 return jsonb_build_object('session_id',v.id,'room_id',v.room_id,'creator_id',v.creator_id,'lifecycle_state',v.lifecycle_state,'session_mode',v.session_mode,'entitled',ok);
end $$;

create or replace function public.live_audit_signaling_token(p_session_id uuid,p_subject_id uuid,p_role text,p_room_id uuid,p_jti uuid,p_expires timestamptz) returns void
language plpgsql security definer set search_path=public,pg_temp as $$
begin
 if auth.uid() is null or auth.uid()<>p_subject_id then raise exception 'Token subject mismatch' using errcode='42501'; end if;
 if p_expires<=now() or p_expires>now()+interval '2 minutes' then raise exception 'Signaling token TTL must be 60–120 seconds' using errcode='22023'; end if;
 if not exists(select 1 from public.live_broadcast_sessions s where s.id=p_session_id and s.room_id=p_room_id) then raise exception 'Room/session binding mismatch' using errcode='42501'; end if;
 perform public.live_authorize_signaling(p_session_id,p_role);
 insert into public.live_signaling_tokens(session_id,subject_id,participant_role,room_id,token_jti,expires_at,created_by)
 values(p_session_id,p_subject_id,p_role,p_room_id,p_jti,p_expires,auth.uid());
end $$;

create or replace function public.live_record_broadcast_health(p_session_id uuid,p_snapshot jsonb) returns jsonb
language plpgsql security definer set search_path=public,pg_temp as $$
declare v public.live_broadcast_sessions%rowtype;
begin
 if auth.uid() is null or not public.live_operator(p_session_id,auth.uid()) then raise exception 'Active Studio operator required' using errcode='42501'; end if;
 if jsonb_typeof(p_snapshot)<>'object' or octet_length(p_snapshot::text)>8192 then raise exception 'Invalid health snapshot' using errcode='22023'; end if;
 update public.live_broadcast_sessions set health_snapshot=p_snapshot,updated_at=now() where id=p_session_id returning * into v;
 if not found then raise exception 'Session not found' using errcode='P0002'; end if;
 return to_jsonb(v);
end $$;

 
-- DB-level transition guard: applies even to privileged writers; public state requires an SFU-side readiness attestation.
create or replace function public.guard_live_broadcast_session_transition()
returns trigger language plpgsql security definer set search_path=public,pg_temp as $$
declare v_role text;
begin
 if tg_op='INSERT' then
  if new.lifecycle_state<>'DRAFT' or new.sfu_node_id is not null or new.sfu_ready_at is not null then
   raise exception 'Broadcast sessions must be created as unattested DRAFT records' using errcode='22023';
  end if;
  new.updated_at:=now();
  return new;
 end if;
 if new.lifecycle_state is distinct from old.lifecycle_state then
  if not (
   (old.lifecycle_state='DRAFT' and new.lifecycle_state in ('SCHEDULED','TESTING','CANCELLED')) or
   (old.lifecycle_state='SCHEDULED' and new.lifecycle_state in ('TESTING','CANCELLED')) or
   (old.lifecycle_state='TESTING' and new.lifecycle_state in ('WAITING_FOR_SFU','ENDING','FAILED','CANCELLED')) or
   (old.lifecycle_state='WAITING_FOR_SFU' and new.lifecycle_state in ('LIVE_OPEN','LIVE_GATED','ENDING','FAILED','CANCELLED')) or
   (old.lifecycle_state='LIVE_OPEN' and new.lifecycle_state in ('LIVE_GATED','ENDING')) or
   (old.lifecycle_state='LIVE_GATED' and new.lifecycle_state='ENDING') or
   (old.lifecycle_state='ENDING' and new.lifecycle_state in ('PROCESSING_REPLAY','FAILED')) or
   (old.lifecycle_state='PROCESSING_REPLAY' and new.lifecycle_state in ('REPLAY_AVAILABLE','FAILED'))
  ) then raise exception 'Illegal DeGame Live transition % -> %',old.lifecycle_state,new.lifecycle_state using errcode='22023'; end if;
  if new.lifecycle_state in ('LIVE_OPEN','LIVE_GATED') then
   if new.session_mode='PRIVATE_TEST' then raise exception 'Private test sessions cannot be published' using errcode='42501'; end if;
   if new.lifecycle_state='LIVE_OPEN' and new.session_mode='TICKETED_PPV' then raise exception 'Ticketed PPV sessions must start gated' using errcode='22023'; end if;
   if new.lifecycle_state='LIVE_GATED' and new.session_mode not in ('TICKETED_PPV','HYBRID_GATED') then raise exception 'Only ticketed or hybrid sessions can be gated' using errcode='22023'; end if;
   if new.sfu_node_id is null or new.sfu_ready_at is null then raise exception 'SFU readiness attestation required before LIVE' using errcode='55000'; end if;
   if not public.live_creator_approved(new.studio_account_id) then raise exception 'APPROVED creator verification required' using errcode='42501'; end if;
   if auth.uid() is null then raise exception 'Authenticated owner/lead operator required for LIVE transition' using errcode='42501'; end if;
   v_role:=public.live_studio_role(new.studio_account_id,auth.uid());
   if v_role is null or v_role not in ('owner','lead_operator') then raise exception 'Owner/lead-operator authority required' using errcode='42501'; end if;
  end if;
  if old.lifecycle_state='LIVE_OPEN' and new.lifecycle_state='LIVE_GATED' then new.gate_switched_at:=coalesce(new.gate_switched_at,now()); end if;
  if new.lifecycle_state in ('LIVE_OPEN','LIVE_GATED') then new.started_at:=coalesce(new.started_at,now()); end if;
  if new.lifecycle_state='ENDING' then new.ended_at:=coalesce(new.ended_at,now()); end if;
 end if;
 new.updated_at:=now();
 return new;
end $$;
drop trigger if exists live_broadcast_session_transition_guard on public.live_broadcast_sessions;
create trigger live_broadcast_session_transition_guard before insert or update on public.live_broadcast_sessions
for each row execute function public.guard_live_broadcast_session_transition();
revoke all on function public.guard_live_broadcast_session_transition() from public,anon,authenticated;

revoke all on function public.live_studio_role(uuid,uuid),public.live_creator_approved(uuid),public.live_operator(uuid,uuid) from public,anon;
revoke all on function public.live_create_broadcast_session(text,text,text,uuid),public.live_get_broadcast_session(uuid),public.live_transition_broadcast_session(uuid,text),public.live_authorize_signaling(uuid,text),public.live_audit_signaling_token(uuid,uuid,text,uuid,uuid,timestamptz),public.live_record_broadcast_health(uuid,jsonb) from public,anon;
grant execute on function public.live_create_broadcast_session(text,text,text,uuid),public.live_get_broadcast_session(uuid),public.live_transition_broadcast_session(uuid,text),public.live_authorize_signaling(uuid,text),public.live_audit_signaling_token(uuid,uuid,text,uuid,uuid,timestamptz),public.live_record_broadcast_health(uuid,jsonb) to authenticated;

-- Server-only SFU attestation replay guard. No browser role has table or function access.
create table if not exists public.live_sfu_attestation_nonces(
 nonce uuid primary key,
 node_id text not null check(length(btrim(node_id)) between 1 and 128),
 session_id uuid not null references public.live_broadcast_sessions(id) on delete cascade,
 created_at timestamptz not null default now(),
 expires_at timestamptz not null
);
create index if not exists live_sfu_attestation_nonces_expiry_idx on public.live_sfu_attestation_nonces(expires_at);
alter table public.live_sfu_attestation_nonces enable row level security;
revoke all on public.live_sfu_attestation_nonces from public,anon,authenticated;
revoke all on public.live_sfu_attestation_nonces from service_role;
grant select,insert,delete on public.live_sfu_attestation_nonces to service_role;

-- SFU control plane verifies DEGAME_SFU_ATTESTATION_SECRET HMAC before this
-- service-role-only RPC; nonce uniqueness prevents replay.
create or replace function public.live_attest_sfu_ready(
 p_session_id uuid,p_room_id uuid,p_node_id text,p_nonce uuid,p_expires timestamptz
) returns jsonb
language plpgsql security definer set search_path=public,pg_temp as $$
declare v public.live_broadcast_sessions%rowtype; v_claim_role text;
begin
 v_claim_role:=coalesce(auth.jwt()->>'role',current_setting('request.jwt.claim.role',true),'');
 if v_claim_role<>'service_role' then
  raise exception 'Service role required for SFU attestation' using errcode='42501';
 end if;
 if p_session_id is null or p_room_id is null or p_nonce is null
   or p_node_id is null or length(btrim(p_node_id)) not between 1 and 128 then
  raise exception 'Invalid SFU attestation claims' using errcode='22023';
 end if;
 if p_expires<=now() or p_expires>now()+interval '60 seconds' then
  raise exception 'SFU attestation must expire within 60 seconds' using errcode='22023';
 end if;
 insert into public.live_sfu_attestation_nonces(nonce,node_id,session_id,expires_at)
 values(p_nonce,p_node_id,p_session_id,p_expires);
 select * into v from public.live_broadcast_sessions
 where id=p_session_id and room_id=p_room_id for update;
 if not found then raise exception 'SFU room/session binding mismatch' using errcode='42501'; end if;
 if v.lifecycle_state<>'WAITING_FOR_SFU' then
  raise exception 'Session must be WAITING_FOR_SFU before attestation' using errcode='55000';
 end if;
 update public.live_broadcast_sessions set sfu_node_id=p_node_id,sfu_ready_at=now(),updated_at=now()
 where id=p_session_id returning * into v;
 return jsonb_build_object('session_id',v.id,'room_id',v.room_id,'sfu_node_id',v.sfu_node_id,'sfu_ready_at',v.sfu_ready_at);
end $$;
revoke all on function public.live_attest_sfu_ready(uuid,uuid,text,uuid,timestamptz) from public,anon,authenticated;
grant execute on function public.live_attest_sfu_ready(uuid,uuid,text,uuid,timestamptz) to service_role;
