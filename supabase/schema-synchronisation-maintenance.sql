-- À exécuter une seule fois dans Supabase > SQL Editor.
create table if not exists public.chat_discussions (
  user_id uuid not null references auth.users(id) on delete cascade,
  id bigint not null,
  titre text not null default 'Nouvelle discussion',
  msgs jsonb not null default '[]'::jsonb,
  deleted boolean not null default false,
  updated_at timestamptz not null default now(),
  primary key (user_id, id)
);
alter table public.chat_discussions enable row level security;
drop policy if exists "Users read own discussions" on public.chat_discussions;
create policy "Users read own discussions" on public.chat_discussions for select to authenticated using (auth.uid() = user_id);
drop policy if exists "Users insert own discussions" on public.chat_discussions;
create policy "Users insert own discussions" on public.chat_discussions for insert to authenticated with check (auth.uid() = user_id);
drop policy if exists "Users update own discussions" on public.chat_discussions;
create policy "Users update own discussions" on public.chat_discussions for update to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);
drop policy if exists "Users delete own discussions" on public.chat_discussions;
create policy "Users delete own discussions" on public.chat_discussions for delete to authenticated using (auth.uid() = user_id);

create table if not exists public.app_maintenance (
  id integer primary key check (id = 1),
  enabled boolean not null default false,
  password_salt text,
  password_hash text,
  setup_complete boolean not null default false,
  updated_at timestamptz not null default now()
);
alter table public.app_maintenance enable row level security;
revoke all on public.app_maintenance from anon, authenticated;
insert into public.app_maintenance (id) values (1) on conflict (id) do nothing;
