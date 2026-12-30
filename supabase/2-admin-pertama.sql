-- Menjadikan sebuah akun sebagai administrator katalog.
-- 1) Buat dulu akunnya: Supabase > Authentication > Users > Add user > Create new user
--    (isi surel dan kata sandi kuat, centang Auto Confirm User).
-- 2) Ganti surel di bawah dengan surel akun itu, lalu Run. JANGAN menulis kata sandi di sini.
do $$
declare surel text := 'GANTI-DENGAN-SUREL-ANDA@contoh.id'; k uuid;
begin
  select id into k from auth.users where lower(email) = lower(btrim(surel));
  if k is null then raise exception 'Akun % belum ada. Buat dulu di menu Authentication > Users.', surel; end if;
  insert into public.admins (user_id) values (k) on conflict do nothing;
end $$;
select u.email as administrator, a.created_at as sejak from public.admins a join auth.users u on u.id = a.user_id;

-- Mencabut hak administrator (hapus tanda -- di awal baris, ganti surelnya, lalu jalankan baris itu saja):
-- delete from public.admins where user_id = (select id from auth.users where email = 'surel@contoh.id');
