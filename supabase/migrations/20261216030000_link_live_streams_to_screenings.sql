-- Canonical, explicit broadcast-to-screening relationship.
-- Existing live_payment_orders already links both IDs, but it is an order record,
-- not a reliable relationship for broadcasts before a purchase exists.
alter table public.live_streams
  add column if not exists screening_id uuid
  references public.screenings(id) on delete set null;

create index if not exists live_streams_screening_id_idx
  on public.live_streams(screening_id)
  where screening_id is not null;

comment on column public.live_streams.screening_id is
  'Canonical screening room associated with this broadcast; null means no screening room is linked.';
