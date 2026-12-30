# Dokumentasi teknis

## Keputusan teknis

- **HTML, CSS, dan JavaScript tanpa framework.** Tidak perlu proses build untuk menjalankan, mudah dirawat, dan bisa digabung menjadi satu berkas.
- **IndexedDB** untuk semua data dan gambar; localStorage hanya untuk warna awal (`ta:tema`) dan sesi (`ta:sesi`).
- **Pustaka lokal**, dimuat saat diperlukan: jsPDF, AutoTable, docx, ExcelJS, JSZip, DOMPurify, ikon Lucide, huruf Cabin.
- **Service worker** menyimpan aplikasi untuk offline, melayani aplikasi terpasang di `lokal/<id>/...` dari IndexedDB, dan mengalihkan 4 alamat CDN yang dipakai aplikasi lama ke `vendor/cdn/`.

## Berkas

`inti.js` fungsi bantu, dialog, formulir · `db.js` basis data dan migrasi · `aset.js` gambar dan ikon · `data.js` bawaan, tema, tautan · `akun.js` login · `aplikasi.js` katalog, penampil, paket · `ekspor.js` dokumen · `beranda.js` · `catatan.js` · `cadangan.js` · `pengaturan.js` · `app.js` kerangka dan navigasi.

## Tabel IndexedDB `teman-ajarku` (versi 1, kunci `id`)

| Tabel | Isi |
|---|---|
| pengaturan | satu baris `umum`: identitas, beranda, kredit, login |
| preferensi | tema dan tampilan per pengguna |
| menu | `induk`, `urut`, `label`, `ikon`, `tujuan {jenis, nilai}`, `aktif`, `peran[]` |
| aplikasi | `nama`, `kategori`, `jenis` (berkas, zip, url), `utama`, `simpanData`, `bukaDi` |
| berkas | `<idAplikasi>/<jalur>` berisi Blob |
| aset | logo dan ikon kustom (Blob) |
| tautan | `jenis`, `label`, `url`, `posisi[]`, `aktif` |
| catatan | `jenis` (catatan, tugas, agenda), `tanggal`, `jam`, `status`, `userId` |
| pengguna | `username`, `peran`, `kunci {hash, garam, iter}`, `pemulihan` |
| favorit, aktivitas | per pengguna |

## Format cadangan

ZIP berisi `cadangan.json` dan folder `blob/`. `cadangan.json`: `format: "teman-ajarku-cadangan"`, `versi`, `versiData`, `dibuat`, `ringkasan`, `data.<tabel>[]`, dan `dataAplikasi {localStorage, indexedDB}`. Berkas biner diganti penanda `{"$blob": "blob/1", "mime": "..."}`.

## Format paket aplikasi

ZIP berisi `paket.json` (`format: "teman-ajarku-paket"`, `aplikasi[]`) dan `berkas/<id>/...`.

## Keamanan

- Teks pengguna selalu melalui `esc()`; tidak ada `eval`. Tautan hanya http, https, mailto, dan tel, termasuk saat memulihkan cadangan.
- SVG dibersihkan dengan DOMPurify dan ditampilkan lewat `<img>`; PNG, JPG, dan WEBP diperiksa dari isi berkasnya lalu digambar ulang.
- Aplikasi bertanda "tepercaya" berjalan pada alamat yang sama dan dapat membaca data portal. Bila tanda itu dimatikan, aplikasi berjalan di sandbox tanpa penyimpanan.
- Semua aplikasi berbagi kuota localStorage peramban (umumnya sekitar 5 juta karakter).

## Yang sudah diuji (Chromium, otomatis)

Menu dan submenu, katalog, 11 aplikasi terpasang, aplikasi ZIP, catatan, impor dan ekspor (PDF, DOCX, XLSX, CSV, JSON), logo dan ikon, tautan, 5 tema, login dan peran, kode pemulihan, cadangan dan pemulihan, mode offline, pembaruan versi dengan migrasi, versi satu berkas, lebar 390, 820, dan 1280 piksel.

## Yang belum diuji

HP Android dan iPhone sungguhan, Safari, Firefox, pemasangan PWA, situs Netlify yang sebenarnya, Microsoft Word dan Excel asli (dokumen diperiksa dengan LibreOffice), serta setiap tombol di dalam 11 aplikasi lama. Font Google di aplikasi lama hanya tampil offline setelah pernah dimuat saat online.

## Pusat Aplikasi (1.4.0)

- Memakai tabel `aplikasi` (jenis `url`). Kolom opsional baru: `status` (`aktif`, `pemeliharaan`, `segera`) dan `pusat` (id di katalog bersama). Tidak ada perubahan versi basis data.
- Pengaturan baru: `menuPusat` (menu sudah ditambahkan satu kali) dan `pusatBuang` (id katalog yang dihapus admin di perangkat ini). Preferensi baru: `temaSpirit`.
- `pusat.json`: `{format:'teman-ajarku-pusat', versi:1, aplikasi:[{id,nama,url,kategori,deskripsi,bukaDi,status,aktif,diubah,ikon,ikonData?}]}`. Diambil tanpa cache saat aplikasi dibuka. Satu entri tidak sah membuat seluruh katalog ditolak. Berkas yang tidak ada atau gagal diambil tidak mengubah apa pun.
- Entri diterapkan bila `diubah` lebih baru daripada milik perangkat. Entri yang hilang dari katalog dihapus dari perangkat bila berasal dari katalog.
- Penolakan iframe tidak dapat dideteksi pasti oleh peramban, jadi tombol tab baru selalu tampil untuk aplikasi URL. Situs yang diketahui menolak langsung diarahkan ke tab baru.
- Cek koneksi hanya memastikan server menjawab. Halaman 404 tetap terbaca sebagai terhubung.

## Katalog online (1.5.0)

- `js/awan.js` (`TA.awan`) aktif bila `konfig.json` berisi `supabaseUrl` dan `supabaseKey`. Salinan konfigurasi disimpan di `localStorage['ta:konfig']` agar portal tahu modusnya saat offline.
- Baris `applications` dipetakan ke tabel lokal `aplikasi` dengan kolom tambahan `awan` {versi, kat, jalur, sha, ikon}, `terpasang` (sha berkas yang ada di perangkat), `asalLokal`, dan `hilang` (sudah tidak ada di katalog; disembunyikan agar favorit kembali bila diaktifkan lagi). Versi IndexedDB tetap 1.
- Penyelarasan: Realtime pada `catalog_state`, cek ringan tiap 2 menit dan saat tab dibuka kembali, serta saat kembali online.
- `TA.bolehKelola(app)` menggantikan `TA.akun.admin()` untuk urusan aplikasi. Penjaga sebenarnya adalah RLS di `supabase/1-database.sql`.
- Sesi administrator ada di sessionStorage dan berakhir saat tab ditutup.
- Uji: `python3 uji/uji_awan.py` (perlu PostgreSQL, Node dengan paket `pg` dan `ws`, dan Playwright).
