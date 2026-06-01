create table if not exists public.support_threads (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  status text not null default 'open',
  created_at timestamptz not null default now()
);

create index if not exists support_threads_user_id_idx on public.support_threads(user_id);

create table if not exists public.support_messages (
  id uuid primary key default gen_random_uuid(),
  thread_id uuid not null references public.support_threads(id) on delete cascade,
  sender_role text not null check (sender_role in ('user', 'admin')),
  sender_id uuid null,
  body text not null,
  created_at timestamptz not null default now()
);

create index if not exists support_messages_thread_id_created_at_idx on public.support_messages(thread_id, created_at);

alter table public.support_threads enable row level security;
alter table public.support_messages enable row level security;

drop policy if exists "support_threads_select_own_or_admin" on public.support_threads;
create policy "support_threads_select_own_or_admin"
on public.support_threads
for select
to authenticated
using (user_id = auth.uid() or public.is_admin());

drop policy if exists "support_threads_insert_own" on public.support_threads;
create policy "support_threads_insert_own"
on public.support_threads
for insert
to authenticated
with check (user_id = auth.uid());

drop policy if exists "support_threads_update_admin" on public.support_threads;
create policy "support_threads_update_admin"
on public.support_threads
for update
to authenticated
using (public.is_admin())
with check (public.is_admin());

drop policy if exists "support_messages_select_own_or_admin" on public.support_messages;
create policy "support_messages_select_own_or_admin"
on public.support_messages
for select
to authenticated
using (
  public.is_admin()
  or exists (
    select 1
    from public.support_threads t
    where t.id = support_messages.thread_id
      and t.user_id = auth.uid()
  )
);

drop policy if exists "support_messages_insert_user" on public.support_messages;
create policy "support_messages_insert_user"
on public.support_messages
for insert
to authenticated
with check (
  sender_role = 'user'
  and sender_id = auth.uid()
  and exists (
    select 1
    from public.support_threads t
    where t.id = support_messages.thread_id
      and t.user_id = auth.uid()
  )
);

drop policy if exists "support_messages_insert_admin" on public.support_messages;
create policy "support_messages_insert_admin"
on public.support_messages
for insert
to authenticated
with check (
  sender_role = 'admin'
  and public.is_admin()
);
