-- Pemeriksaan setelah pemasangan. Semua baris harus berstatus OK. Tidak mengubah data.
select 'RLS aktif: ' || c.relname as pemeriksaan, case when c.relrowsecurity then 'OK' else 'BAHAYA' end as hasil
from pg_class c where c.oid in ('public.admins'::regclass,'public.categories'::regclass,'public.applications'::regclass,'public.catalog_state'::regclass,'public.catalog_log'::regclass)
union all select 'Pengunjung tidak dapat mengubah: ' || t, case when has_table_privilege('anon', t, 'insert') or has_table_privilege('anon', t, 'update') or has_table_privilege('anon', t, 'delete') then 'BAHAYA' else 'OK' end
from unnest(array['public.admins','public.categories','public.applications','public.catalog_state','public.catalog_log']) t
union all select 'Daftar admin tertutup dari browser', case when has_table_privilege('anon','public.admins','select') or has_table_privilege('authenticated','public.admins','select,insert,update,delete') then 'BAHAYA' else 'OK' end
union all select 'Wadah berkas tertutup', case when (select not public from storage.buckets where id = 'aplikasi') then 'OK' else 'BAHAYA' end
union all select 'Administrator sudah ada', case when exists (select 1 from public.admins) then 'OK' else 'BELUM: jalankan 2-admin-pertama.sql' end
union all select 'Realtime aktif', case when exists (select 1 from pg_publication_tables where pubname='supabase_realtime' and tablename='catalog_state') then 'OK' else 'BELUM: portal tetap memeriksa tiap 2 menit' end;
