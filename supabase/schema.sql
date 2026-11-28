-- KeepNote database schema. Run this once in Supabase > SQL Editor.

create table if not exists public.notes (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references auth.users(id) on delete cascade,
  title       text not null default '',
  content     text not null default '',
  type        text not null default 'text' check (type in ('text', 'checklist')),
  items       jsonb not null default '[]'::jsonb,   -- [{ "text": "Milk", "done": false }]
  color       text not null default 'default',
  pinned      boolean not null default false,
  archived    boolean not null default false,
  trashed     boolean not null default false,
  labels      text[] not null default '{}',
  reminder_at timestamptz,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

create index if not exists notes_user_idx on public.notes (user_id, trashed, archived, pinned);

-- keep updated_at fresh
create or replace function public.set_updated_at() returns trigger as $$
begin new.updated_at = now(); return new; end;
$$ language plpgsql;

drop trigger if exists notes_updated_at on public.notes;
create trigger notes_updated_at before update on public.notes
for each row execute function public.set_updated_at();

-- Row Level Security: every user can only see and change their own notes
alter table public.notes enable row level security;

drop policy if exists "own notes" on public.notes;
create policy "own notes" on public.notes
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
