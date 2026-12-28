-- Optional explicit, per-account favorites backup. No listening history is uploaded.
create table if not exists public.user_libraries (
  user_id uuid primary key references auth.users(id) on delete cascade,
  library jsonb not null check (jsonb_typeof(library) = 'object' and octet_length(library::text) <= 2000000),
  updated_at timestamptz not null default now()
);
alter table public.user_libraries enable row level security;
revoke all on public.user_libraries from anon, authenticated;
grant select, insert, update on public.user_libraries to authenticated;
create policy "read own library" on public.user_libraries for select to authenticated using ((select auth.uid()) = user_id);
create policy "insert own library" on public.user_libraries for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "update own library" on public.user_libraries for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
