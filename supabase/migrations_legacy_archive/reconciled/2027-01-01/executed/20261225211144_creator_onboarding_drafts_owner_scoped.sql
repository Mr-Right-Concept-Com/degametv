create table if not exists public.creator_onboarding_drafts (
  user_id uuid primary key references auth.users(id) on delete cascade,
  current_step integer not null default 1 check (current_step between 1 and 9),
  creator_type text check (creator_type in ('individual', 'organization', 'partner')),
  display_name text,
  handle text,
  bio text,
  category text,
  content_formats text[] not null default '{}',
  distribution_intent text,
  verification_skipped boolean not null default false,
  updated_at timestamptz not null default now()
);
alter table public.creator_onboarding_drafts enable row level security;
drop policy if exists creator_onboarding_drafts_select_own on public.creator_onboarding_drafts;
create policy creator_onboarding_drafts_select_own on public.creator_onboarding_drafts for select to authenticated using (auth.uid() = user_id);
drop policy if exists creator_onboarding_drafts_insert_own on public.creator_onboarding_drafts;
create policy creator_onboarding_drafts_insert_own on public.creator_onboarding_drafts for insert to authenticated with check (auth.uid() = user_id);
drop policy if exists creator_onboarding_drafts_update_own on public.creator_onboarding_drafts;
create policy creator_onboarding_drafts_update_own on public.creator_onboarding_drafts for update to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);
drop policy if exists creator_onboarding_drafts_delete_own on public.creator_onboarding_drafts;
create policy creator_onboarding_drafts_delete_own on public.creator_onboarding_drafts for delete to authenticated using (auth.uid() = user_id);
grant select, insert, update, delete on public.creator_onboarding_drafts to authenticated;
revoke all on public.creator_onboarding_drafts from anon;