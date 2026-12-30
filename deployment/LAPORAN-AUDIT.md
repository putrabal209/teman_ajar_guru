# Laporan audit dan perubahan 1.5.0 (30 Desember 2026)

## Hasil audit
- Repositori `putrabal209/teman_ajar_guru` sama persis dengan sumber versi 1.4.0. Pengembangan dilanjutkan dari sumber itu, tidak dibuat ulang.
- Aplikasi: HTML, CSS, dan JavaScript tanpa kerangka kerja; 15 modul di `js/`; navigasi lewat alamat `#/`.
- Penyimpanan utama adalah **IndexedDB** `teman-ajarku` (11 tabel), bukan localStorage. localStorage hanya memuat tema, sesi, dan isian aplikasi tersemat.
- Penyebab aplikasi tidak muncul di perangkat lain: daftar aplikasi hanya ada di IndexedDB tiap peramban.

## Fitur lama yang dilindungi
Beranda, statistik dan grafik, katalog aplikasi, unggah HTML/ZIP, paket aplikasi, Pusat Aplikasi, `pusat.json`, favorit, riwayat, catatan dan agenda, kontak dan tautan, menu dan ikon, 6 tema, identitas, foto beranda, login lokal dan peran, ekspor PDF/DOCX/XLSX/CSV/JSON, cadangan dan pemulihan, PWA offline, pembaruan dengan persetujuan.

## Rancangan
- Supabase menjadi sumber utama katalog. Tabel lokal `aplikasi` dan `berkas` menjadi salinan offline. Versi database lokal tidak berubah.
- Tabel: `applications`, `categories`, `admins`, `catalog_state` (penanda versi), `catalog_log` (riwayat). Kolom di luar permintaan: `entry_file`, `sha256`, `size_bytes`, `keep_data`.
- Berkas HTML/ZIP disimpan sebagai ZIP di wadah tertutup, diperiksa sidiknya (SHA-256), lalu dijalankan dari perangkat. Supabase tidak menyajikan HTML sebagai halaman, jadi cara ini diperlukan sekaligus membuatnya bisa offline.
- Perubahan dianggap tersimpan hanya setelah server menjawab. Dua admin yang mengubah aplikasi sama tidak saling menimpa.

## Keputusan yang perlu diketahui
- Aplikasi berstatus **Pemeliharaan** dan **Segera hadir** tetap terlihat guru dengan label, seperti sebelumnya. Hanya **Nonaktif** yang disembunyikan server.
- Bila katalog online aktif, tombol tambah aplikasi hanya muncul bagi administrator katalog. Aplikasi yang sudah ada di perangkat guru tetap ada dan bisa ia kelola sendiri.
- `pusat.json` tidak dipakai lagi bila Supabase aktif, tetapi dapat diimpor.

## Berkas yang berubah
Baru: `js/awan.js`, `vendor/supabase.js`, `konfig.json`, `bangun-vercel.mjs`, folder `supabase/`. Diubah: `aplikasi.js`, `pusat.js`, `data.js`, `app.js`, `aset.js`, `beranda.js`, `pengaturan.js`, `inti.js` (nomor versi), `app.css` (tambahan di akhir), `index.html`, `sw.js`, `vercel.json`, `_headers`, `versi.json`.

## Pengujian (Chromium)
- Katalog online: 59 dari 59 (`uji_awan.py`), termasuk 15 butir pengujian wajib, percobaan menulis langsung ke server sebagai pengunjung dan akun guru, migrasi dari 1.4.0, server mati, dan offline.
- Fitur lama: 112 dari 112 (`uji.py`), Pusat Aplikasi 39 dari 39 (`uji_pusat.py`), foto beranda 11 dari 11 (`uji_foto.py`), dan pembaruan versi berikutnya (`uji2.py`).

## Belum diuji
Layanan Supabase asli (Auth, Storage, Realtime ditiru; tabel, pemicu, dan RLS diuji di PostgreSQL 16 asli), penerbitan Vercel asli, HP Android/iPhone sungguhan, Safari, Firefox.
