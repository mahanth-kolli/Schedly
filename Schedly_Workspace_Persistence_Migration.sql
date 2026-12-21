-- Schedly workspace snapshot persistence (additive migration)
-- Existing demo/sessionStorage data is NOT imported.
begin;
create table if not exists public.workspace_snapshots (
  user_id uuid primary key references auth.users(id) on delete cascade,
  data jsonb not null default '{"contacts":[],"meetings":[],"tasks":[]}'::jsonb
    check (
      jsonb_typeof(data) = 'object'
      and jsonb_typeof(data->'contacts') = 'array'
      and jsonb_typeof(data->'meetings') = 'array'
      and jsonb_typeof(data->'tasks') = 'array'
    ),
  updated_at timestamptz not null default now()
);
alter table public.workspace_snapshots enable row level security;
drop policy if exists workspace_snapshot_select_own on public.workspace_snapshots;
create policy workspace_snapshot_select_own on public.workspace_snapshots
for select to authenticated using (user_id = (select auth.uid()));
drop policy if exists workspace_snapshot_insert_own on public.workspace_snapshots;
create policy workspace_snapshot_insert_own on public.workspace_snapshots
for insert to authenticated with check (user_id = (select auth.uid()));
drop policy if exists workspace_snapshot_update_own on public.workspace_snapshots;
create policy workspace_snapshot_update_own on public.workspace_snapshots
for update to authenticated using (user_id = (select auth.uid()))
with check (user_id = (select auth.uid()));
grant select, insert, update on public.workspace_snapshots to authenticated;
commit;
