# Panduan Deployment Teman Ajar-Ku

Ekstrak ZIP dulu. Yang diunggah adalah **isi** folder `Teman-Ajar-Ku-DEPLOY`, sehingga `index.html` berada di paling atas.

## Unggah ke GitHub
1. Masuk ke github.com, pilih **New repository**, misalnya `teman-ajar-ku`, **Public**, lalu **Create**.
2. Pilih **uploading an existing file**.
3. Di laptop, buka folder hasil ekstrak, pilih semua isinya, lalu seret ke halaman GitHub. Folder ikut terunggah bila diseret.
4. Tekan **Commit changes**.

Berkas `.nojekyll` kadang tersembunyi di laptop. Bila tidak ikut, buat lewat **Add file > Create new file**, beri nama `.nojekyll`, lalu simpan.

## Mengaktifkan GitHub Pages
1. Di repositori buka **Settings > Pages**.
2. **Source**: Deploy from a branch. **Branch**: `main`, folder `/ (root)`. **Save**.
3. Tunggu beberapa menit. Alamatnya `https://NAMAAKUN.github.io/teman-ajar-ku/`.

## Deployment Netlify
- **Seret berkas:** buka app.netlify.com/drop, lalu seret folder hasil ekstrak.
- **Dari GitHub:** Add new site > Import an existing project > pilih repositori. Build command dikosongkan, publish directory `.`.

Untuk memperbarui situs seret berkas, buka situs yang sama lalu menu **Deploys**. Jangan membuat situs baru.

## Deployment Vercel
1. Di vercel.com pilih **Add New > Project**, lalu impor repositori `teman-ajar-ku`.
2. Framework Preset **Other**. Build Command dan Output Directory dikosongkan. **Deploy**.
3. Setiap perubahan di GitHub diterbitkan otomatis ke alamat yang sama, sehingga data pengguna tetap ada.

## Pusat Aplikasi dan katalog bersama
**Bila memakai Supabase, lewati bagian ini** dan ikuti `PANDUAN-SUPABASE.md`. Cara `pusat.json` di bawah hanya untuk portal tanpa Supabase.

Aplikasi yang ditambahkan di menu **Pusat Aplikasi** awalnya hanya ada di perangkat itu. Agar muncul di semua perangkat:
1. Di **Pusat Aplikasi**, tekan **Terbitkan katalog**, pilih aplikasinya, lalu **Unduh pusat.json**.
2. Di GitHub, buka repositori, **Add file > Upload files**, unggah `pusat.json` di sebelah `index.html`, lalu **Commit changes**.
3. Perangkat lain menerima daftar baru saat halaman dibuka dengan internet.

- Hanya orang yang punya akses tulis ke repositori yang bisa mengubah katalog bersama. Perlindungan ini ada di sisi GitHub.
- Isi `pusat.json` dapat dibaca siapa pun yang tahu alamat situs. Jangan masukkan tautan rahasia.
- Saat mengunggah versi baru ke GitHub, `pusat.json` lama tidak tertimpa karena tidak ada di dalam ZIP. Bila situs diperbarui dengan menyeret folder ke Netlify, salin dulu `pusat.json` ke folder itu. Bila terlewat, aplikasi di perangkat lama tetap ada, tetapi perangkat baru tidak menerima katalog.

## Setelah situs terbit
1. Buka alamatnya saat online, tunggu sebentar, lalu muat ulang sekali.
2. Pasang ke layar utama (Chrome/Edge: Instal aplikasi; iPhone: Bagikan > Tambah ke Layar Utama).
3. Buka menu **Aplikasi**, lalu **Pasang paket** atau **Tambah aplikasi**.

Aplikasi yang Bapak/Ibu tambahkan **tidak ikut terunggah** ke GitHub atau Netlify. Ia tersimpan di peramban, per alamat situs dan per perangkat. Alamat Netlify dan GitHub Pages dianggap dua tempat berbeda. Pilih satu sebagai alamat utama.

Jangan mengunggah `Paket-Aplikasi-Guru.zip` ke repositori publik karena memuat nama dan NIP guru.

## Menambah aplikasi agar jalan offline
- HTML satu berkas harus lengkap. Bila ada CSS, JS, atau gambar terpisah, satukan menjadi ZIP.
- Aplikasi yang memakai pustaka dari internet perlu dibuka sekali saat online.
- Aplikasi berupa alamat situs selalu perlu internet. Buka lewat **Tab baru** bila situsnya menolak ditampilkan di dalam portal.

## Memperbarui aplikasi
1. Unggah berkas versi baru ke repositori atau situs yang sama.
2. Di aplikasi, buka lonceng pengingat, lalu **Perbarui sekarang**. Pembaruan tidak terpasang sebelum disetujui. Pemeriksaan manual ada di Pengaturan, bagian versi.
3. Cadangkan data sebelum memperbarui.

## Backup dan pemulihan
1. **Pengaturan > Cadangan Data > Unduh cadangan.** Simpan di flashdisk atau Drive.
2. Di perangkat atau alamat baru: **Cadangan Data > Pulihkan**, pilih **Gabungkan** atau **Ganti seluruhnya**.

## Catatan GitHub Pages
Semua situs di satu akun `NAMAAKUN.github.io` berbagi penyimpanan peramban. Aplikasi lain di akun itu yang memakai nama kunci sama bisa saling menimpa, dan bisa membaca data satu sama lain.

## Dipasang di portal lain
Portal lain dapat menautkan alamat Teman Ajar-Ku dan membukanya di tab baru. Di Netlify, `_headers` melarang halaman ini dibingkai (iframe) oleh situs lain sebagai pengaman.
