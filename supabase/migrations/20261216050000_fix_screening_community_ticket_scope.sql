-- Fix cross-screening ticket scope in community RLS policies.
-- The previous predicates compared st.screening_id to itself, allowing any
-- active ticket holder to satisfy the ticket check for another screening.
drop policy if exists screening_chat_insert_verified_holder on public.screening_chat_messages;
create policy screening_chat_insert_verified_holder
on public.screening_chat_messages
for insert to authenticated
with check (
  user_id = auth.uid()
  and (
    exists (
      select 1
      from public.screening_tickets st
      where st.screening_id = screening_chat_messages.screening_id
        and st.user_id = auth.uid()
        and st.payment_status = 'completed'
        and st.refunded_at is null
        and st.expires_at > now()
    )
    or exists (
      select 1
      from public.tickets t
      where t.user_id = auth.uid()
        and t.revoked_at is null
        and t.valid_from <= now()
        and t.valid_until > now()
        and t.metadata ->> 'screening_id' = screening_chat_messages.screening_id::text
    )
  )
);

drop policy if exists screening_polls_read_ticketed on public.screening_polls;
create policy screening_polls_read_ticketed
on public.screening_polls
for select to authenticated
using (
  exists (
    select 1
    from public.screenings s
    join public.content c on c.id = s.content_id
    where s.id = screening_polls.screening_id
      and c.creator_id = auth.uid()
  )
  or exists (
    select 1
    from public.screening_tickets st
    where st.screening_id = screening_polls.screening_id
      and st.user_id = auth.uid()
      and st.payment_status = 'completed'
      and st.refunded_at is null
      and st.expires_at > now()
  )
  or exists (
    select 1
    from public.tickets t
    where t.user_id = auth.uid()
      and t.revoked_at is null
      and t.valid_from <= now()
      and t.valid_until > now()
      and t.metadata ->> 'screening_id' = screening_polls.screening_id::text
  )
);
