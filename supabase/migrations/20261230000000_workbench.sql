-- Remotion Workbench: project, karakter, template, riwayat render, file audio.
-- Setiap baris dimiliki satu pengguna dan hanya bisa dibaca/diubah pemiliknya (RLS).

create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create table public.projects (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 120),
  code text not null check (octet_length(code) <= 1000000),
  naskah jsonb,
  settings jsonb not null default '{}'::jsonb,
  audio jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index projects_user_updated_idx on public.projects (user_id, updated_at desc);
create trigger projects_set_updated_at before update on public.projects
  for each row execute function public.set_updated_at();

create table public.characters (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 60),
  data jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, name)
);
create trigger characters_set_updated_at before update on public.characters
  for each row execute function public.set_updated_at();

create table public.templates (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 120),
  code text not null check (octet_length(code) <= 1000000),
  naskah jsonb,
  settings jsonb not null default '{}'::jsonb,
  audio jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);
create index templates_user_idx on public.templates (user_id, created_at desc);

create table public.render_history (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  project_id uuid references public.projects (id) on delete set null,
  file_name text not null,
  status text not null check (status in ('done', 'error')),
  error text,
  width integer not null check (width > 0),
  height integer not null check (height > 0),
  fps integer not null check (fps > 0),
  duration_in_frames integer not null check (duration_in_frames > 0),
  size_bytes bigint,
  elapsed_ms integer,
  created_at timestamptz not null default now()
);
create index render_history_user_idx on public.render_history (user_id, created_at desc);
create index render_history_project_idx on public.render_history (project_id);

create table public.audio_assets (
  id uuid primary key,
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name text not null,
  mime text not null,
  duration_sec double precision not null check (duration_sec > 0),
  size_bytes bigint not null check (size_bytes > 0),
  storage_path text not null unique,
  created_at timestamptz not null default now()
);
create index audio_assets_user_idx on public.audio_assets (user_id);

alter table public.projects enable row level security;
alter table public.characters enable row level security;
alter table public.templates enable row level security;
alter table public.render_history enable row level security;
alter table public.audio_assets enable row level security;

create policy "projects: milik sendiri" on public.projects for all to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "characters: milik sendiri" on public.characters for all to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "templates: milik sendiri" on public.templates for all to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "audio_assets: milik sendiri" on public.audio_assets for all to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

-- Riwayat render hanya boleh menunjuk project milik sendiri.
create policy "render_history: milik sendiri" on public.render_history for all to authenticated
  using ((select auth.uid()) = user_id)
  with check (
    (select auth.uid()) = user_id
    and (
      project_id is null
      or exists (
        select 1 from public.projects p
        where p.id = project_id and p.user_id = (select auth.uid())
      )
    )
  );

revoke all on public.projects, public.characters, public.templates,
  public.render_history, public.audio_assets from anon;
grant select, insert, update, delete on public.projects, public.characters, public.templates,
  public.render_history, public.audio_assets to authenticated;

-- Bucket privat untuk file suara. Path: <user_id>/<asset_id>
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('audio', 'audio', false, 26214400, array['audio/*'])
on conflict (id) do update
  set public = excluded.public,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

create policy "audio: baca milik sendiri" on storage.objects for select to authenticated
  using (bucket_id = 'audio' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "audio: upload milik sendiri" on storage.objects for insert to authenticated
  with check (bucket_id = 'audio' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "audio: ubah milik sendiri" on storage.objects for update to authenticated
  using (bucket_id = 'audio' and (storage.foldername(name))[1] = (select auth.uid())::text)
  with check (bucket_id = 'audio' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "audio: hapus milik sendiri" on storage.objects for delete to authenticated
  using (bucket_id = 'audio' and (storage.foldername(name))[1] = (select auth.uid())::text);
