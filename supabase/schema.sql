-- Im Supabase Dashboard unter "SQL Editor" einmal ausführen.

create table public.todos (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null default auth.uid() references auth.users (id) on delete cascade,
  title       text not null check (char_length(trim(title)) between 1 and 200),
  done        boolean not null default false,
  priority    smallint not null default 2 check (priority between 1 and 3), -- 1 hoch, 2 mittel, 3 niedrig
  due_date    date,
  created_at  timestamptz not null default now()
);

create index todos_user_id_idx on public.todos (user_id, created_at desc);

-- Row Level Security: jeder Benutzer sieht und ändert nur seine eigenen Todos.
alter table public.todos enable row level security;

revoke all on public.todos from anon;
grant select, insert, update, delete on public.todos to authenticated;

create policy "Eigene Todos lesen" on public.todos
  for select to authenticated using ((select auth.uid()) = user_id);

create policy "Eigene Todos anlegen" on public.todos
  for insert to authenticated with check ((select auth.uid()) = user_id);

create policy "Eigene Todos ändern" on public.todos
  for update to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

create policy "Eigene Todos löschen" on public.todos
  for delete to authenticated using ((select auth.uid()) = user_id);
