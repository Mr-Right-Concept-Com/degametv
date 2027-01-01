-- Stage 3C: persist only one-way hashes of rotatable live ingest credentials.
-- Raw stream keys are returned once to the creator and are never stored in Postgres.

create table public.live_ingest_stream_keys (
  id uuid primary key default gen_random_uuid(),
  session_id uuid not null
    references public.live_broadcast_sessions(id) on delete cascade,
  key_hash text not null
    constraint live_ingest_stream_keys_key_hash_format
    check (key_hash ~ '^[0-9a-f]{64}$'),
  revoked_at timestamptz,
  created_at timestamptz not null default now(),
  constraint live_ingest_stream_keys_key_hash_unique unique (key_hash)
);

create index live_ingest_stream_keys_session_created_idx
  on public.live_ingest_stream_keys (session_id, created_at desc);

create index live_ingest_stream_keys_active_session_idx
  on public.live_ingest_stream_keys (session_id)
  where revoked_at is null;

alter table public.live_ingest_stream_keys enable row level security;

-- Stream-key hashes are server-only. Do not expose this table to client roles.
revoke all on table public.live_ingest_stream_keys from public, anon, authenticated, service_role;
grant select, insert, update on table public.live_ingest_stream_keys to service_role;

comment on table public.live_ingest_stream_keys is
  'Server-only SHA-256 hashes for rotatable live ingest stream keys; raw credentials are never persisted.';
comment on column public.live_ingest_stream_keys.key_hash is
  'Lowercase hexadecimal SHA-256 digest of the one-time raw stream key.';
comment on column public.live_ingest_stream_keys.revoked_at is
  'NULL while the key is active; set once to revoke the credential.';
