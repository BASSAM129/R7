create table if not exists public.content_pages (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  slug text not null,
  description text not null default '',
  nav_label text,
  nav_order integer not null default 100,
  show_in_nav boolean not null default false,
  is_published boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create unique index if not exists content_pages_slug_unique
on public.content_pages (lower(slug));

drop trigger if exists content_pages_set_updated_at on public.content_pages;
create trigger content_pages_set_updated_at
before update on public.content_pages
for each row execute procedure public.set_updated_at();

alter table public.content_pages enable row level security;

drop policy if exists content_pages_select_published on public.content_pages;
create policy content_pages_select_published on public.content_pages
for select to anon, authenticated
using (is_published = true);

drop policy if exists content_pages_select_admin on public.content_pages;
create policy content_pages_select_admin on public.content_pages
for select to authenticated
using (public.is_admin());

drop policy if exists content_pages_write_admin on public.content_pages;
create policy content_pages_write_admin on public.content_pages
for all to authenticated
using (public.is_admin())
with check (public.is_admin());

create table if not exists public.content_sections (
  id uuid primary key default gen_random_uuid(),
  page_id uuid not null references public.content_pages(id) on delete cascade,
  type text not null check (type in ('hero', 'rich_text', 'cards')),
  title text not null default '',
  order_index integer not null default 0,
  is_enabled boolean not null default true,
  content_json jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists content_sections_page_id_order_idx
on public.content_sections (page_id, order_index asc, created_at asc);

drop trigger if exists content_sections_set_updated_at on public.content_sections;
create trigger content_sections_set_updated_at
before update on public.content_sections
for each row execute procedure public.set_updated_at();

alter table public.content_sections enable row level security;

drop policy if exists content_sections_select_published on public.content_sections;
create policy content_sections_select_published on public.content_sections
for select to anon, authenticated
using (
  is_enabled = true
  and exists (
    select 1
    from public.content_pages p
    where p.id = page_id and p.is_published = true
  )
);

drop policy if exists content_sections_select_admin on public.content_sections;
create policy content_sections_select_admin on public.content_sections
for select to authenticated
using (public.is_admin());

drop policy if exists content_sections_write_admin on public.content_sections;
create policy content_sections_write_admin on public.content_sections
for all to authenticated
using (public.is_admin())
with check (public.is_admin());

