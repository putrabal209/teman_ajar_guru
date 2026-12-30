#!/bin/bash
# Menyiapkan PostgreSQL sementara dengan kerangka mirip Supabase, lalu menjalankan SQL proyek (dua kali, untuk menguji aman diulang)
set -e; B=$(ls -d /usr/lib/postgresql/*/bin | tail -1); D=/tmp/pgta; S=$(cd "$(dirname "$0")/../supabase" && pwd)
[ -d $D/data ] && su postgres -c "$B/pg_ctl -D $D/data stop -m immediate" >/dev/null 2>&1 || true
rm -rf $D; mkdir -p $D; cp $S/*.sql $D/; chown -R postgres $D; su postgres -c "$B/initdb -D $D/data -A trust -U postgres >/dev/null; $B/pg_ctl -w -D $D/data -o '-p 5499 -k $D -c listen_addresses= ' -l $D/log start >/dev/null; createdb -h $D -p 5499 ta"
P="psql -h $D -p 5499 -U postgres -d ta -v ON_ERROR_STOP=1 -q"
$P <<'Q'
create role anon nologin; create role authenticated nologin; create role service_role nologin bypassrls;
create schema auth; create table auth.users(id uuid primary key default gen_random_uuid(), email text unique, sandi text);
create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claims',true)::jsonb->>'sub','')::uuid $$;
create schema storage; create table storage.buckets(id text primary key,name text,public boolean default false,file_size_limit bigint,allowed_mime_types text[]);
create table storage.objects(id uuid primary key default gen_random_uuid(),bucket_id text references storage.buckets(id),name text,updated_at timestamptz default now(),unique(bucket_id,name)); alter table storage.objects enable row level security;
grant usage on schema auth,storage,public to anon,authenticated; grant execute on function auth.uid() to anon,authenticated; grant all on storage.objects to anon,authenticated;
alter default privileges in schema public grant all on tables to anon,authenticated; alter default privileges in schema public grant all on functions to anon,authenticated;
create publication supabase_realtime;
insert into auth.users(email,sandi) values('admin@uji.id','SandiKuat123'),('guru@uji.id','SandiGuru123');
Q
$P -f $D/1-database.sql >/dev/null; $P -f $D/1-database.sql >/dev/null
$P -f $D/2-admin-pertama.sql 2>&1 | grep -c "belum ada" >/dev/null || true
sed 's/GANTI-DENGAN-SUREL-ANDA@contoh.id/admin@uji.id/' $D/2-admin-pertama.sql | $P >/dev/null
$P -c "create function tes_kabar() returns trigger language plpgsql as \$\$ begin perform pg_notify('katalog',new.version::text); return null; end \$\$; create trigger z after update on catalog_state for each row execute function tes_kabar();"
$P -A -t -f $D/3-periksa-keamanan.sql
