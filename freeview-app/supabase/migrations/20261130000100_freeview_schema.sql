-- Dedicated FreeView schema. Apply only to the FreeView Supabase project.
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  created_at timestamptz not null default now()
);

create table if not exists public.admin_roles (
  user_id uuid primary key references auth.users (id) on delete cascade,
  role text not null default 'admin' check (role = 'admin'),
  created_at timestamptz not null default now()
);

create table if not exists public.station_reports (
  id uuid primary key default gen_random_uuid(),
  station_uuid text not null check (length(station_uuid) between 1 and 100),
  station_name text not null check (length(station_name) between 1 and 200),
  station_homepage text check (station_homepage is null or length(station_homepage) <= 2048),
  category text not null check (category in ('broken_stream', 'wrong_metadata', 'rights_or_safety', 'other')),
  details text check (details is null or length(details) <= 2000),
  status text not null default 'open' check (status in ('open', 'reviewing', 'reviewed', 'dismissed')),
  submitted_by uuid not null references auth.users (id) on delete cascade,
  created_at timestamptz not null default now(),
  reviewed_at timestamptz
);

create table if not exists public.station_submissions (
  id uuid primary key default gen_random_uuid(),
  station_name text not null check (length(station_name) between 1 and 200),
  stream_url text not null check (length(stream_url) <= 2048 and stream_url ~* '^https?://'),
  station_homepage text check (station_homepage is null or (length(station_homepage) <= 2048 and station_homepage ~* '^https?://')),
  country_code text check (country_code is null or country_code ~ '^[A-Z]{2}$'),
  state_or_region text check (state_or_region is null or length(state_or_region) <= 120),
  language text check (language is null or length(language) <= 120),
  tags text check (tags is null or length(tags) <= 300),
  attribution text check (attribution is null or length(attribution) <= 1000),
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected', 'needs_review')),
  submitted_by uuid not null references auth.users (id) on delete cascade,
  created_at timestamptz not null default now(),
  reviewed_at timestamptz
);

create index if not exists station_reports_status_created_at_idx on public.station_reports (status, created_at desc);
create index if not exists station_submissions_status_created_at_idx on public.station_submissions (status, created_at desc);

create or replace function public.is_freeview_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.admin_roles
    where user_id = (select auth.uid()) and role = 'admin'
  );
$$;

revoke all on function public.is_freeview_admin() from public, anon;
grant execute on function public.is_freeview_admin() to authenticated;

create or replace function public.create_freeview_profile()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id) values (new.id) on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_freeview_auth_user_created on auth.users;
create trigger on_freeview_auth_user_created
  after insert on auth.users
  for each row execute function public.create_freeview_profile();

alter table public.profiles enable row level security;
alter table public.admin_roles enable row level security;
alter table public.station_reports enable row level security;
alter table public.station_submissions enable row level security;

drop policy if exists "Users and admins can read profiles" on public.profiles;
create policy "Users and admins can read profiles" on public.profiles
  for select to authenticated using (id = (select auth.uid()) or (select public.is_freeview_admin()));

drop policy if exists "Users can read their admin role" on public.admin_roles;
create policy "Users can read their admin role" on public.admin_roles
  for select to authenticated using (user_id = (select auth.uid()) or (select public.is_freeview_admin()));

drop policy if exists "Signed-in users can submit station reports" on public.station_reports;
create policy "Signed-in users can submit station reports" on public.station_reports
  for insert to authenticated with check (submitted_by = (select auth.uid()) and status = 'open');
drop policy if exists "Users can read own reports and admins can read all" on public.station_reports;
create policy "Users can read own reports and admins can read all" on public.station_reports
  for select to authenticated using (submitted_by = (select auth.uid()) or (select public.is_freeview_admin()));
drop policy if exists "Admins can update station reports" on public.station_reports;
create policy "Admins can update station reports" on public.station_reports
  for update to authenticated using ((select public.is_freeview_admin())) with check ((select public.is_freeview_admin()));

drop policy if exists "Signed-in users can submit stations" on public.station_submissions;
create policy "Signed-in users can submit stations" on public.station_submissions
  for insert to authenticated with check (submitted_by = (select auth.uid()) and status = 'pending');
drop policy if exists "Users can read own submissions and admins can read all" on public.station_submissions;
create policy "Users can read own submissions and admins can read all" on public.station_submissions
  for select to authenticated using (submitted_by = (select auth.uid()) or (select public.is_freeview_admin()));
drop policy if exists "Admins can update station submissions" on public.station_submissions;
create policy "Admins can update station submissions" on public.station_submissions
  for update to authenticated using ((select public.is_freeview_admin())) with check ((select public.is_freeview_admin()));

grant select on public.profiles, public.admin_roles to authenticated;
grant select, insert on public.station_reports, public.station_submissions to authenticated;
grant update on public.station_reports, public.station_submissions to authenticated;
