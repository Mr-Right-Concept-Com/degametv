create table if not exists public.live_media_engine_config (
  engine_key text primary key check (engine_key = 'degame_native'),
  display_name text not null check (display_name = 'DeGame Native'),
  is_primary boolean not null default true check (is_primary),
  enabled boolean not null default false,
  readiness_state text not null default 'not_ready' check (readiness_state in ('not_ready','ready','degraded','disabled')),
  runtime_config jsonb not null default '{}'::jsonb check (jsonb_typeof(runtime_config) = 'object'),
  optional_adapters jsonb not null default '[]'::jsonb check (jsonb_typeof(optional_adapters) = 'array'),
  config_version bigint not null default 1 check (config_version > 0),
  updated_at timestamptz not null default now(),
  updated_by uuid references auth.users(id)
);
insert into public.live_media_engine_config (engine_key, display_name, is_primary, enabled, readiness_state, optional_adapters)
values ('degame_native','DeGame Native',true,false,'not_ready',
  '[{"key":"livekit","enabled":false},{"key":"mediasoup","enabled":false},{"key":"cloudflare_stream","enabled":false},{"key":"mux","enabled":false}]'::jsonb)
on conflict (engine_key) do nothing;
alter table public.live_media_engine_config enable row level security;
revoke all on public.live_media_engine_config from anon, authenticated;
grant select on public.live_media_engine_config to service_role;

create table if not exists public.live_emergency_takedowns (
  id uuid primary key default gen_random_uuid(),
  idempotency_key text not null unique,
  session_id uuid,
  creator_id uuid references auth.users(id),
  trigger_source text not null check (trigger_source in ('creator_disabled','session_takedown','moderation','system')),
  reason text not null,
  state text not null default 'pending' check (state in ('pending','running','completed','failed','partial')),
  step_results jsonb not null default jsonb_build_object(
    'closeRoom', jsonb_build_object('status','pending'),
    'revokeIngest', jsonb_build_object('status','pending'),
    'stopRelays', jsonb_build_object('status','pending'),
    'revokePlayback', jsonb_build_object('status','pending'),
    'realtimeBroadcast', jsonb_build_object('status','pending'),
    'auditLog', jsonb_build_object('status','pending')
  ) check (jsonb_typeof(step_results) = 'object'),
  attempts integer not null default 0 check (attempts >= 0),
  last_error text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  completed_at timestamptz
);
create index if not exists live_emergency_takedowns_pending_idx
  on public.live_emergency_takedowns (state, updated_at)
  where state in ('pending','running','partial','failed');
create index if not exists live_emergency_takedowns_session_idx
  on public.live_emergency_takedowns (session_id, created_at desc);
alter table public.live_emergency_takedowns enable row level security;
revoke all on public.live_emergency_takedowns from anon, authenticated;
grant select, insert, update on public.live_emergency_takedowns to service_role;
