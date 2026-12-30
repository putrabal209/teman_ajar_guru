# Panduan menghubungkan Teman Ajar-Ku ke Supabase dan Vercel

Kerjakan berurutan. Sebelum langkah 5, situs yang sekarang tetap berjalan seperti biasa. Nama menu Supabase dan Vercel dapat sedikit berubah.

## Sebelum mulai
Di perangkat yang berisi aplikasi lama, buka **Pengaturan > Cadangan Data > Unduh cadangan** dan simpan berkasnya.

## 1. Membuat proyek Supabase
1. Buka https://supabase.com, masuk, lalu pilih **New project**.
2. Isi nama (misalnya `teman-ajar`), kata sandi database yang kuat, dan wilayah **Southeast Asia (Singapore)**. Simpan kata sandi database itu; portal tidak memerlukannya.
3. Tunggu sampai proyek siap.

## 2. Membuat database
1. Buka **SQL Editor > New query**.
2. Buka `supabase/1-database.sql` dengan Notepad, salin seluruh isinya, tempel, lalu **Run**.
3. Supabase mungkin memperingatkan adanya perintah "destructive". Perintah itu hanya mengganti aturan keamanan buatan berkas ini, tidak menghapus tabel atau data.
4. Hasil yang benar: `Database Teman Ajar-Ku siap`.

## 3. Membuat administrator pertama
1. Buka **Authentication > Users > Add user > Create new user**. Isi surel dan kata sandi kuat, lalu centang **Auto Confirm User**.
2. Di **SQL Editor**, tempel isi `supabase/2-admin-pertama.sql`. Ganti `GANTI-DENGAN-SUREL-ANDA@contoh.id` dengan surel tadi, lalu **Run**. Jangan menulis kata sandi di sini.
3. Buka pengaturan **Authentication** (Sign In / Providers) dan matikan **Allow new users to sign up**. Guru tidak memerlukan akun.
4. Jalankan `supabase/3-periksa-keamanan.sql`. Semua baris harus **OK**.

Hanya orang yang bisa masuk ke dasbor Supabase Bapak yang dapat mengangkat administrator. Admin kedua ditambahkan dengan cara yang sama.

## 4. Mengambil alamat dan kunci publik
Di **Settings > API Keys** (dan **Data API** untuk alamatnya), salin:
- **Project URL**, seperti `https://xxxx.supabase.co`
- **Publishable key**, diawali `sb_publishable_`

Jangan pernah memakai atau membagikan **Secret key** (`sb_secret_`) maupun `service_role`. Skrip penerbitan menolak kedua kunci itu.

## 5. Mengisi Environment Variables di Vercel
Di proyek Vercel, buka **Settings > Environment Variables**, lalu tambahkan untuk **Production** dan **Preview**:

| Name | Value |
|---|---|
| `SUPABASE_URL` | Project URL |
| `SUPABASE_PUBLISHABLE_KEY` | Publishable key |

## 6. Mengunggah versi baru ke GitHub
1. Ekstrak `Teman-Ajar-Ku-DEPLOY.zip`.
2. Buka repositori `teman_ajar_guru`, pilih **Add file > Upload files**.
3. Seret **semua isi** folder `Teman-Ajar-Ku-DEPLOY` (bukan foldernya), lalu **Commit changes**. Berkas lama tertimpa. Tidak perlu menghapus repositori.
4. Vercel menerbitkan ulang otomatis. Bila environment variables baru diisi setelah itu, buka **Deployments > Redeploy**.
5. Periksa **Build Logs**: harus ada `Katalog online terhubung ke https://…`.

## 7. Memindahkan aplikasi lama
Lakukan di perangkat dan alamat tempat aplikasi lama dimasukkan.
1. Buka portal, terima pembaruan lewat ikon lonceng.
2. Tekan ikon profil > **Masuk administrator katalog**.
3. Di **Kelola Katalog**, tekan **Pindahkan ke katalog online**, pilih aplikasinya, lalu **Kirim**. Cadangan diunduh lebih dulu.
4. Baca laporannya. Yang sudah ada dilewati, dan yang gagal dapat dikirim ulang. Data lama di perangkat tidak dihapus.

Bila aplikasi lama ada di alamat GitHub Pages, bukan Vercel: di alamat lama unduh cadangan, di alamat Vercel pilih **Pulihkan dari berkas** dengan cara **Gabungkan**, lalu lakukan langkah di atas.

**Penting:** isi katalog dapat dibuka dan diunduh siapa pun yang tahu alamat portal. Jangan memindahkan aplikasi yang berkasnya memuat nama murid, NIP, atau data pribadi.

## 8. Satu alamat untuk semua guru
Bagikan https://temanajarguru.vercel.app/. Alamat GitHub Pages tidak membaca Environment Variables Vercel, jadi di sana portal tetap berjalan tanpa katalog online. Bila alamat itu juga ingin terhubung, isi `konfig.json` di GitHub dengan Project URL dan Publishable key yang sama (keduanya memang boleh publik).

## Hal yang perlu diketahui
- **Paket gratis Supabase** menjeda proyek setelah 1 minggu tanpa aktivitas, misalnya saat libur panjang. Aktifkan lagi dari dasbor. Selama dijeda, guru tetap melihat katalog terakhir di perangkatnya.
- Paket gratis: paling besar 50 MB per berkas, penyimpanan 1 GB, tanpa cadangan otomatis. Unduh **Cadangan lengkap (ZIP)** dari Kelola Katalog secara berkala.
- Aplikasi HTML/ZIP yang diberi izin menyimpan data berjalan di alamat yang sama dengan portal. Unggah hanya aplikasi yang Bapak percaya, dan keluar dari akun administrator setelah selesai mengelola.
- Yang tersinkron hanya katalog aplikasi. Catatan, favorit, dan isian aplikasi tetap di perangkat masing-masing.

## Bila ada masalah
| Pesan | Tindakan |
|---|---|
| Katalog online belum dihubungkan | Langkah 5 belum diisi, atau belum Redeploy |
| Tabel belum ada di Supabase | Jalankan `1-database.sql` |
| Akun ini bukan administrator katalog | Jalankan `2-admin-pertama.sql` dengan surel yang benar |
| Server katalog tidak dapat dihubungi | Periksa internet dan apakah proyek Supabase sedang dijeda |
| Build Vercel gagal | Baca baris `GAGAL:` di Build Logs |
