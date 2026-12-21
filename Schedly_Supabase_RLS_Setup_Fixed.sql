-- Schedly Supabase schema + Row Level Security
-- Fresh production database. Does NOT import browser sessionStorage/demo records.
-- Run in Supabase Dashboard -> SQL Editor as the project owner.
begin;

create extension if not exists pgcrypto;

create schema if not exists private;
revoke all on schema private from public, anon, authenticated;

do $$ begin
  create type public.schedly_role as enum ('user', 'manager', 'admin');
exception when duplicate_object then null; end $$;

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null default '',
  role public.schedly_role not null default 'user',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create or replace function private.current_schedly_role()
returns public.schedly_role
language sql
stable
security definer
set search_path = ''
as $$
  select p.role
  from public.profiles p
  where p.id = (select auth.uid())
  limit 1
$$;

create or replace function private.is_schedly_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(private.current_schedly_role() = 'admin'::public.schedly_role, false)
$$;

revoke all on function private.current_schedly_role() from public;
revoke all on function private.is_schedly_admin() from public;
grant usage on schema private to authenticated;
grant execute on function private.current_schedly_role() to authenticated;
grant execute on function private.is_schedly_admin() to authenticated;

create table if not exists public.contacts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null check (length(trim(name)) between 1 and 200),
  email text,
  phone text,
  designation text,
  company text,
  style text,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (id, user_id)
);

create table if not exists public.meetings (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  contact_id uuid not null,
  title text not null default '',
  agenda text not null default '',
  starts_at timestamptz,
  status text not null default 'upcoming'
    check (status in ('upcoming', 'completed', 'cancelled', 'missed')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (id, user_id),
  foreign key (contact_id, user_id)
    references public.contacts(id, user_id) on delete cascade
);

create table if not exists public.meeting_notes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  meeting_id uuid not null,
  contact_id uuid not null,
  source text not null default 'manual'
    check (source in ('manual', 'transcript', 'pdf', 'docx', 'video', 'live')),
  transcript text not null default '',
  summary text not null default '',
  discussion_points jsonb not null default '[]'::jsonb
    check (jsonb_typeof(discussion_points) = 'array'),
  decisions jsonb not null default '[]'::jsonb
    check (jsonb_typeof(decisions) = 'array'),
  open_questions jsonb not null default '[]'::jsonb
    check (jsonb_typeof(open_questions) = 'array'),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  foreign key (meeting_id, user_id)
    references public.meetings(id, user_id) on delete cascade,
  foreign key (contact_id, user_id)
    references public.contacts(id, user_id) on delete cascade
);

create table if not exists public.tasks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  contact_id uuid,
  meeting_id uuid,
  commitment text not null check (length(trim(commitment)) between 1 and 2000),
  responsible text not null default 'You',
  priority text not null default 'medium'
    check (priority in ('low', 'medium', 'high')),
  due_date date,
  status text not null default 'pending'
    check (status in ('pending', 'completed', 'archived')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  foreign key (contact_id, user_id)
    references public.contacts(id, user_id) on delete cascade,
  foreign key (meeting_id, user_id)
    references public.meetings(id, user_id) on delete cascade
);

create table if not exists public.contact_interactions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  contact_id uuid not null,
  meeting_id uuid,
  interaction_type text not null default 'meeting'
    check (interaction_type in ('meeting', 'call', 'email', 'note', 'other')),
  title text not null default '',
  body text not null default '',
  occurred_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  foreign key (contact_id, user_id)
    references public.contacts(id, user_id) on delete cascade,
  foreign key (meeting_id, user_id)
    references public.meetings(id, user_id) on delete cascade
);

create index if not exists contacts_user_id_idx on public.contacts(user_id);
create index if not exists meetings_user_contact_idx on public.meetings(user_id, contact_id);
create index if not exists meetings_user_starts_idx on public.meetings(user_id, starts_at);
create index if not exists meeting_notes_user_meeting_idx on public.meeting_notes(user_id, meeting_id);
create index if not exists tasks_user_due_idx on public.tasks(user_id, due_date);
create index if not exists tasks_user_contact_idx on public.tasks(user_id, contact_id);
create index if not exists interactions_user_contact_time_idx on public.contact_interactions(user_id, contact_id, occurred_at desc);

create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end
$$;

drop trigger if exists profiles_set_updated_at on public.profiles;
create trigger profiles_set_updated_at before update on public.profiles
for each row execute function public.set_updated_at();
drop trigger if exists contacts_set_updated_at on public.contacts;
create trigger contacts_set_updated_at before update on public.contacts
for each row execute function public.set_updated_at();
drop trigger if exists meetings_set_updated_at on public.meetings;
create trigger meetings_set_updated_at before update on public.meetings
for each row execute function public.set_updated_at();
drop trigger if exists meeting_notes_set_updated_at on public.meeting_notes;
create trigger meeting_notes_set_updated_at before update on public.meeting_notes
for each row execute function public.set_updated_at();
drop trigger if exists tasks_set_updated_at on public.tasks;
create trigger tasks_set_updated_at before update on public.tasks
for each row execute function public.set_updated_at();

create or replace function public.handle_new_schedly_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, full_name)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'full_name', new.raw_user_meta_data ->> 'name', '')
  )
  on conflict (id) do nothing;
  return new;
end
$$;

drop trigger if exists on_auth_user_created_schedly on auth.users;
create trigger on_auth_user_created_schedly
after insert on auth.users
for each row execute function public.handle_new_schedly_user();

alter table public.profiles enable row level security;
alter table public.contacts enable row level security;
alter table public.meetings enable row level security;
alter table public.meeting_notes enable row level security;
alter table public.tasks enable row level security;
alter table public.contact_interactions enable row level security;

-- Remove/recreate policies so this migration can be safely re-run.
drop policy if exists profiles_select_own_or_admin on public.profiles;
create policy profiles_select_own_or_admin on public.profiles
for select to authenticated
using (id = (select auth.uid()) or (select private.is_schedly_admin()));

drop policy if exists profiles_update_own on public.profiles;
create policy profiles_update_own on public.profiles
for update to authenticated
using (id = (select auth.uid()) or (select private.is_schedly_admin()))
with check (id = (select auth.uid()) or (select private.is_schedly_admin()));

drop policy if exists contacts_select_owner_or_admin on public.contacts;
create policy contacts_select_owner_or_admin on public.contacts
for select to authenticated using (user_id = (select auth.uid()) or (select private.is_schedly_admin()));
drop policy if exists contacts_insert_owner on public.contacts;
create policy contacts_insert_owner on public.contacts
for insert to authenticated with check (user_id = (select auth.uid()));
drop policy if exists contacts_update_owner_or_admin on public.contacts;
create policy contacts_update_owner_or_admin on public.contacts
for update to authenticated
using (user_id = (select auth.uid()) or (select private.is_schedly_admin()))
with check (user_id = (select auth.uid()) or (select private.is_schedly_admin()));
drop policy if exists contacts_delete_owner_or_admin on public.contacts;
create policy contacts_delete_owner_or_admin on public.contacts
for delete to authenticated using (user_id = (select auth.uid()) or (select private.is_schedly_admin()));

drop policy if exists meetings_select_owner_or_admin on public.meetings;
create policy meetings_select_owner_or_admin on public.meetings
for select to authenticated using (user_id = (select auth.uid()) or (select private.is_schedly_admin()));
drop policy if exists meetings_insert_owner on public.meetings;
create policy meetings_insert_owner on public.meetings
for insert to authenticated with check (user_id = (select auth.uid()));
drop policy if exists meetings_update_owner_or_admin on public.meetings;
create policy meetings_update_owner_or_admin on public.meetings
for update to authenticated
using (user_id = (select auth.uid()) or (select private.is_schedly_admin()))
with check (user_id = (select auth.uid()) or (select private.is_schedly_admin()));
drop policy if exists meetings_delete_owner_or_admin on public.meetings;
create policy meetings_delete_owner_or_admin on public.meetings
for delete to authenticated using (user_id = (select auth.uid()) or (select private.is_schedly_admin()));

drop policy if exists notes_select_owner_or_admin on public.meeting_notes;
create policy notes_select_owner_or_admin on public.meeting_notes
for select to authenticated using (user_id = (select auth.uid()) or (select private.is_schedly_admin()));
drop policy if exists notes_insert_owner on public.meeting_notes;
create policy notes_insert_owner on public.meeting_notes
for insert to authenticated with check (user_id = (select auth.uid()));
drop policy if exists notes_update_owner_or_admin on public.meeting_notes;
create policy notes_update_owner_or_admin on public.meeting_notes
for update to authenticated
using (user_id = (select auth.uid()) or (select private.is_schedly_admin()))
with check (user_id = (select auth.uid()) or (select private.is_schedly_admin()));
drop policy if exists notes_delete_owner_or_admin on public.meeting_notes;
create policy notes_delete_owner_or_admin on public.meeting_notes
for delete to authenticated using (user_id = (select auth.uid()) or (select private.is_schedly_admin()));

drop policy if exists tasks_select_owner_or_admin on public.tasks;
create policy tasks_select_owner_or_admin on public.tasks
for select to authenticated using (user_id = (select auth.uid()) or (select private.is_schedly_admin()));
drop policy if exists tasks_insert_owner on public.tasks;
create policy tasks_insert_owner on public.tasks
for insert to authenticated with check (user_id = (select auth.uid()));
drop policy if exists tasks_update_owner_or_admin on public.tasks;
create policy tasks_update_owner_or_admin on public.tasks
for update to authenticated
using (user_id = (select auth.uid()) or (select private.is_schedly_admin()))
with check (user_id = (select auth.uid()) or (select private.is_schedly_admin()));
drop policy if exists tasks_delete_owner_or_admin on public.tasks;
create policy tasks_delete_owner_or_admin on public.tasks
for delete to authenticated using (user_id = (select auth.uid()) or (select private.is_schedly_admin()));

drop policy if exists interactions_select_owner_or_admin on public.contact_interactions;
create policy interactions_select_owner_or_admin on public.contact_interactions
for select to authenticated using (user_id = (select auth.uid()) or (select private.is_schedly_admin()));
drop policy if exists interactions_insert_owner on public.contact_interactions;
create policy interactions_insert_owner on public.contact_interactions
for insert to authenticated with check (user_id = (select auth.uid()));
drop policy if exists interactions_update_owner_or_admin on public.contact_interactions;
create policy interactions_update_owner_or_admin on public.contact_interactions
for update to authenticated
using (user_id = (select auth.uid()) or (select private.is_schedly_admin()))
with check (user_id = (select auth.uid()) or (select private.is_schedly_admin()));
drop policy if exists interactions_delete_owner_or_admin on public.contact_interactions;
create policy interactions_delete_owner_or_admin on public.contact_interactions
for delete to authenticated using (user_id = (select auth.uid()) or (select private.is_schedly_admin()));

-- Table grants: RLS remains the row-level gate.
grant select on public.profiles to authenticated;
grant update (full_name) on public.profiles to authenticated;
grant select, insert, update, delete on public.contacts to authenticated;
grant select, insert, update, delete on public.meetings to authenticated;
grant select, insert, update, delete on public.meeting_notes to authenticated;
grant select, insert, update, delete on public.tasks to authenticated;
grant select, insert, update, delete on public.contact_interactions to authenticated;

commit;

-- Promote a trusted account to admin manually, only after it has registered:
-- update public.profiles set role = 'admin' where id = '<AUTH_USER_UUID>';
-- Do not expose role updates to normal users. Managers currently retain owner-only
-- data scope until a team/workspace membership model is deliberately added.
