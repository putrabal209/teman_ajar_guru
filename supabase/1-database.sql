-- Teman Ajar-Ku: katalog online di Supabase (tabel, keamanan RLS, penyimpanan berkas, realtime).
-- Cara pakai: Supabase > SQL Editor > New query > tempel seluruh isi berkas ini > Run.
-- Aman dijalankan ulang: tidak menghapus tabel maupun data yang sudah ada.
begin;

-- ---------- 1. Tabel ----------
-- Daftar administrator. Tidak ada izin apa pun bagi pengguna browser untuk membaca atau mengubahnya;
-- hanya dapat diisi lewat SQL Editor (berkas 2-admin-pertama.sql).
create table if not exists public.admins (
  user_id uuid primary key references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);

create table if not exists public.categories (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(btrim(name)) between 1 and 40),
  description text not null default '' check (char_length(description) <= 200),
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);
create unique index if not exists categories_nama_unik on public.categories (lower(name));

create table if not exists public.applications (
  id text primary key check (id ~ '^[A-Za-z0-9_-]{1,60}$'),
  name text not null check (char_length(btrim(name)) between 1 and 60),
  description text not null default '' check (char_length(description) <= 200),
  category_id uuid not null references public.categories(id) on delete restrict,
  source_type text not null check (source_type in ('url','html','zip')),
  app_url text check (app_url is null or (app_url ~* '^https?://[^[:space:]]+$' and char_length(app_url) <= 1000)),
  storage_path text unique check (storage_path is null or storage_path ~ '^[A-Za-z0-9_-]{1,60}/[0-9a-f]{64}\.zip$'),
  entry_file text check (entry_file is null or (char_length(entry_file) <= 300 and entry_file !~ '(^|/)\.\.(/|$)' and entry_file !~ '^/')),
  sha256 text check (sha256 is null or sha256 ~ '^[0-9a-f]{64}$'),
  size_bytes bigint not null default 0 check (size_bytes >= 0),
  icon text not null default '{}' check (char_length(icon) <= 200000),
  status text not null default 'aktif' check (status in ('aktif','pemeliharaan','segera','nonaktif')),
  open_mode text not null default 'dalam' check (open_mode in ('dalam','tab')),
  keep_data boolean not null default true,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  created_by uuid references auth.users(id) on delete set null,
  constraint applications_sumber_lengkap check (
    (source_type = 'url' and app_url is not null and storage_path is null)
    or (source_type <> 'url' and app_url is null and storage_path is not null and entry_file is not null and sha256 is not null))
);
create unique index if not exists applications_nama_unik on public.applications (lower(name));
create unique index if not exists applications_url_unik on public.applications (app_url) where app_url is not null;
create index if not exists applications_kategori on public.applications (category_id);

-- Satu baris penanda versi katalog. Perangkat guru memantau baris ini agar tahu kapan harus mengambil ulang.
create table if not exists public.catalog_state (
  id smallint primary key default 1 check (id = 1),
  version bigint not null default 1,
  updated_at timestamptz not null default now()
);
insert into public.catalog_state (id) values (1) on conflict do nothing;

-- Riwayat perubahan, diisi otomatis oleh pemicu; tidak dapat ditulis dari browser.
create table if not exists public.catalog_log (
  id bigint generated always as identity primary key,
  at timestamptz not null default now(),
  user_id uuid,
  entity text not null,
  entity_id text not null,
  name text not null,
  action text not null,
  detail text not null default ''
);
create index if not exists catalog_log_waktu on public.catalog_log (at desc);

-- ---------- 2. Fungsi dan pemicu ----------
create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = '' as
$$ select exists (select 1 from public.admins a where a.user_id = (select auth.uid())) $$;

create or replace function public.ta_stempel() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if tg_op = 'INSERT' then
    new.created_by := auth.uid(); new.created_at := now();
  else
    new.id := old.id; new.created_at := old.created_at;
    -- boleh menjadi kosong bila akun pembuatnya dihapus, tetapi tidak dapat diganti ke orang lain
    if new.created_by is not null then new.created_by := old.created_by; end if;
  end if;
  new.updated_at := clock_timestamp();
  return new;
end $$;

create or replace function public.ta_catat() returns trigger
language plpgsql security definer set search_path = '' as $$
declare b jsonb; l jsonb; aksi text; ket text := ''; jenis text;
begin
  jenis := case tg_table_name when 'applications' then 'aplikasi' else 'kategori' end;
  if tg_op = 'DELETE' then b := to_jsonb(old); aksi := 'hapus';
  elsif tg_op = 'INSERT' then b := to_jsonb(new); aksi := 'tambah';
  else
    b := to_jsonb(new); l := to_jsonb(old); aksi := 'ubah';
    if b - 'updated_at' = l - 'updated_at' then return null; end if;
    if b - 'updated_at' - 'sort_order' = l - 'updated_at' - 'sort_order' then aksi := '';
    elsif b->>'status' is distinct from l->>'status' then
      aksi := case when b->>'status' = 'nonaktif' then 'nonaktifkan' when l->>'status' = 'nonaktif' then 'aktifkan' else 'ubah' end;
    end if;
    select coalesce(string_agg(k, ', ' order by k), '') into ket from jsonb_object_keys(b) k
      where b->k is distinct from l->k and k not in ('updated_at','sort_order');
  end if;
  if aksi <> '' then
    insert into public.catalog_log (user_id, entity, entity_id, name, action, detail)
    values (auth.uid(), jenis, b->>'id', b->>'name', aksi, ket);
  end if;
  update public.catalog_state set version = version + 1, updated_at = clock_timestamp() where id = 1;
  return null;
end $$;

drop trigger if exists ta_stempel on public.applications;
create trigger ta_stempel before insert or update on public.applications for each row execute function public.ta_stempel();
drop trigger if exists ta_catat on public.applications;
create trigger ta_catat after insert or update or delete on public.applications for each row execute function public.ta_catat();
drop trigger if exists ta_catat on public.categories;
create trigger ta_catat after insert or update or delete on public.categories for each row execute function public.ta_catat();

revoke all on function public.ta_stempel(), public.ta_catat() from public, anon, authenticated;
revoke all on function public.is_admin() from public, anon;
grant execute on function public.is_admin() to authenticated;

-- ---------- 3. Izin dan Row Level Security ----------
alter table public.admins        enable row level security;
alter table public.categories    enable row level security;
alter table public.applications  enable row level security;
alter table public.catalog_state enable row level security;
alter table public.catalog_log   enable row level security;

revoke all on public.admins, public.categories, public.applications, public.catalog_state, public.catalog_log from anon, authenticated;
grant usage on schema public to anon, authenticated;
grant select on public.categories, public.catalog_state to anon, authenticated;
-- created_by sengaja tidak dapat dibaca pengunjung
grant select (id,name,description,category_id,source_type,app_url,storage_path,entry_file,sha256,size_bytes,icon,status,open_mode,keep_data,sort_order,created_at,updated_at) on public.applications to anon, authenticated;
grant insert, update, delete on public.applications, public.categories to authenticated;
grant select on public.catalog_log to authenticated;

drop policy if exists "guru membaca aplikasi aktif" on public.applications;
create policy "guru membaca aplikasi aktif" on public.applications for select to anon, authenticated using (status <> 'nonaktif');
drop policy if exists "admin membaca semua aplikasi" on public.applications;
create policy "admin membaca semua aplikasi" on public.applications for select to authenticated using ((select public.is_admin()));
drop policy if exists "admin menambah aplikasi" on public.applications;
create policy "admin menambah aplikasi" on public.applications for insert to authenticated with check ((select public.is_admin()));
drop policy if exists "admin mengubah aplikasi" on public.applications;
create policy "admin mengubah aplikasi" on public.applications for update to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
drop policy if exists "admin menghapus aplikasi" on public.applications;
create policy "admin menghapus aplikasi" on public.applications for delete to authenticated using ((select public.is_admin()));

drop policy if exists "semua membaca kategori" on public.categories;
create policy "semua membaca kategori" on public.categories for select to anon, authenticated using (true);
drop policy if exists "admin menambah kategori" on public.categories;
create policy "admin menambah kategori" on public.categories for insert to authenticated with check ((select public.is_admin()));
drop policy if exists "admin mengubah kategori" on public.categories;
create policy "admin mengubah kategori" on public.categories for update to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
drop policy if exists "admin menghapus kategori" on public.categories;
create policy "admin menghapus kategori" on public.categories for delete to authenticated using ((select public.is_admin()));

drop policy if exists "semua membaca penanda" on public.catalog_state;
create policy "semua membaca penanda" on public.catalog_state for select to anon, authenticated using (true);
drop policy if exists "admin membaca riwayat" on public.catalog_log;
create policy "admin membaca riwayat" on public.catalog_log for select to authenticated using ((select public.is_admin()));

-- ---------- 4. Penyimpanan berkas aplikasi (wadah tertutup, hanya ZIP, paling besar 50 MB) ----------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('aplikasi', 'aplikasi', false, 52428800, array['application/zip'])
on conflict (id) do update set public = false, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "ta guru mengunduh aplikasi aktif" on storage.objects;
create policy "ta guru mengunduh aplikasi aktif" on storage.objects for select to anon, authenticated
  using (bucket_id = 'aplikasi' and exists (select 1 from public.applications a where a.storage_path = storage.objects.name and a.status in ('aktif','pemeliharaan')));
drop policy if exists "ta admin membaca berkas" on storage.objects;
create policy "ta admin membaca berkas" on storage.objects for select to authenticated using (bucket_id = 'aplikasi' and (select public.is_admin()));
drop policy if exists "ta admin mengunggah berkas" on storage.objects;
create policy "ta admin mengunggah berkas" on storage.objects for insert to authenticated with check (bucket_id = 'aplikasi' and (select public.is_admin()));
drop policy if exists "ta admin mengganti berkas" on storage.objects;
create policy "ta admin mengganti berkas" on storage.objects for update to authenticated using (bucket_id = 'aplikasi' and (select public.is_admin())) with check (bucket_id = 'aplikasi' and (select public.is_admin()));
drop policy if exists "ta admin menghapus berkas" on storage.objects;
create policy "ta admin menghapus berkas" on storage.objects for delete to authenticated using (bucket_id = 'aplikasi' and (select public.is_admin()));

-- ---------- 5. Realtime: hanya penanda versi yang disiarkan ----------
do $$ begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime')
     and not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'catalog_state') then
    alter publication supabase_realtime add table public.catalog_state;
  end if;
end $$;
commit;
select 'Database Teman Ajar-Ku siap. Lanjutkan dengan 2-admin-pertama.sql' as hasil;
