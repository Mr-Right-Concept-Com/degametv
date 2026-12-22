-- P4: private-room subscriber invitations. Additive and forward-only.
create table if not exists public.live_session_invitations (
  id uuid primary key default gen_random_uuid(),
  session_id uuid not null references public.live_broadcast_sessions(id) on delete cascade,
  invitee_user_id uuid references auth.users(id) on delete cascade,
  invitee_email text,
  invited_by uuid not null references auth.users(id),
  status text not null default 'PENDING'
    check (status in ('PENDING','ACCEPTED','REVOKED','EXPIRED')),
  expires_at timestamptz not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint live_session_invitation_identity_check
    check (invitee_user_id is not null or invitee_email is not null),
  constraint live_session_invitation_email_normalized_check
    check (invitee_email is null or (invitee_email = lower(btrim(invitee_email)) and length(invitee_email) > 3))
);

create index if not exists live_session_invitations_session_status_idx
  on public.live_session_invitations(session_id, status, expires_at);
create index if not exists live_session_invitations_user_idx
  on public.live_session_invitations(session_id, invitee_user_id)
  where invitee_user_id is not null;
create index if not exists live_session_invitations_email_idx
  on public.live_session_invitations(session_id, invitee_email)
  where invitee_email is not null;

alter table public.live_session_invitations enable row level security;
revoke all on public.live_session_invitations from public, anon, authenticated;
grant select, insert, update, delete on public.live_session_invitations to service_role;

create or replace function public.live_authorize_signaling(
  p_session_id uuid,
  p_participant_role text
) returns jsonb
language plpgsql stable security definer set search_path=public,pg_temp as $$
declare
  v public.live_broadcast_sessions%rowtype;
  r text;
  ok boolean := false;
  v_actor uuid := auth.uid();
  v_email text := lower(btrim(coalesce(auth.jwt()->>'email','')));
begin
  if v_actor is null then
    raise exception 'Authentication required' using errcode='42501';
  end if;
  if p_participant_role not in ('publisher','subscriber','guest') then
    raise exception 'Invalid role' using errcode='22023';
  end if;

  select * into v from public.live_broadcast_sessions where id=p_session_id;
  if not found then
    raise exception 'Session not found' using errcode='P0002';
  end if;
  r := public.live_studio_role(v.studio_account_id,v_actor);

  if p_participant_role='publisher' then
    if r is null or r not in ('owner','admin','producer','director','host','lead_operator','sound_engineer','stage_director','co_host') then
      raise exception 'Publisher Studio role required' using errcode='42501';
    end if;
    if v.session_mode<>'PRIVATE_TEST' and (not public.live_creator_approved(v.studio_account_id) or r not in ('owner','lead_operator')) then
      raise exception 'Approved owner/lead-operator required' using errcode='42501';
    end if;
    if v.lifecycle_state not in ('DRAFT','TESTING','WAITING_FOR_SFU','LIVE_OPEN','LIVE_GATED') then
      raise exception 'Session not accepting publisher' using errcode='55000';
    end if;
  elsif v.session_mode='PRIVATE_TEST' then
    if p_participant_role<>'subscriber' then
      raise exception 'Private test sessions allow subscribers only' using errcode='42501';
    end if;
    if r in ('owner','admin','producer','director','host','lead_operator','sound_engineer','stage_director','co_host') then
      ok := true;
    else
      select exists (
        select 1
        from public.live_session_invitations i
        where i.session_id=v.id
          and i.status='ACCEPTED'
          and i.expires_at>now()
          and (i.invitee_user_id=v_actor or
               (i.invitee_user_id is null and v_email<>'' and i.invitee_email=v_email))
      ) into ok;
    end if;
    if not ok then
      raise exception 'Private room invitation or permitted Studio membership required' using errcode='42501';
    end if;
  else
    -- Preserve the existing public lifecycle and ticket-entitlement gate.
    if v.lifecycle_state not in ('LIVE_OPEN','LIVE_GATED') then
      raise exception 'Session is not publicly playable' using errcode='55000';
    end if;
    if v.lifecycle_state='LIVE_GATED' or v.session_mode='TICKETED_PPV' then
      select exists(
        select 1 from public.user_ticket_entitlements e
        where e.user_id=v_actor and e.screening_id=v.screening_id
          and e.is_active=true and lower(e.entitlement_status)='active'
          and e.revoked_at is null
          and (e.valid_until is null or e.valid_until>now())
          and lower(e.payment_status) in ('paid','completed','succeeded')
      ) into ok;
      if not ok then
        raise exception 'Active paid entitlement required' using errcode='42501';
      end if;
    end if;
  end if;

  return jsonb_build_object(
    'session_id',v.id,'room_id',v.room_id,'creator_id',v.creator_id,
    'lifecycle_state',v.lifecycle_state,'session_mode',v.session_mode,'entitled',ok
  );
end $$;

revoke all on function public.live_authorize_signaling(uuid,text) from public,anon;
grant execute on function public.live_authorize_signaling(uuid,text) to authenticated;
