# Laporan Audit dan Perubahan Teman Ajar-Ku 1.4.0 (30 Desember 2026)

## Struktur sebelum perubahan (1.3.0)
- **Aplikasi:** HTML, CSS, JavaScript tanpa framework dan tanpa server. 14 modul di `js/`, service worker, manifest PWA.
- **Database:** IndexedDB `teman-ajarku` versi 1, 11 tabel: pengaturan, preferensi, menu, aplikasi, berkas, aset, tautan, catatan, pengguna, favorit, aktivitas.
- **Autentikasi:** login lokal opsional (hash PBKDF2), peran Administrator dan Guru. Mengunci tampilan di perangkat, bukan autentikasi server.
- **Sudah ada:** kelola aplikasi, iframe atau tab baru, kategori, pencarian, favorit, riwayat, cadangan, enam bagian pengaturan, ekspor.

## Temuan dan perubahan
| No | Temuan | Tindakan |
|---|---|---|
| 1 | Aplikasi online bercampur dengan aplikasi terpasang | Menu Pusat Aplikasi (`js/pusat.js`) |
| 2 | Tidak ada status aplikasi | Status Aktif, Pemeliharaan, Segera hadir, Nonaktif, dan cek koneksi |
| 3 | Situs yang menolak iframe tampil kosong tanpa penjelasan | Tombol tab baru selalu tampil; situs yang dikenal menolak langsung ke tab baru |
| 4 | Katalog hanya ada di satu perangkat dan tidak dijaga server | `pusat.json` di repositori; hanya pemilik akses GitHub yang dapat mengubah |
| 5 | Guru dapat membuka aplikasi tersembunyi lewat alamatnya | Ditutup, dan fungsi kelola memeriksa peran |
| 6 | Belum ada pengaturan Vercel | `vercel.json` |
| 7 | Alamat aplikasi yang sama bisa ditambahkan dua kali | Ditolak dengan pesan |

Tabel lama tidak diubah. Data dari 1.3.0 terbaca langsung. Ilustrasi guru dan bola sebelumnya diganti gambar kiriman pemilik.

## Hasil uji nyata (Chromium, otomatis)
| Uji | Hasil |
|---|---|
| Fitur lama, alamat akar | 112 dari 112 lolos |
| Fitur lama, subfolder seperti GitHub Pages | 112 dari 112 lolos |
| Gambar beranda | 11 dari 11 lolos |
| Pusat Aplikasi, katalog, hak akses, pembaruan dari 1.3.0 | 39 dari 39 lolos |
| Pembaruan dengan migrasi basis data | Lolos |
| Kontras teks enam tema | Paling rendah 4,9 |

Situs tujuan pada uji Pusat Aplikasi adalah situs tiruan, bukan situs sungguhan.

## Belum diuji
GitHub Pages, Vercel, dan Netlify sungguhan; HP Android/iPhone; Safari; Firefox; pemasangan PWA; hasil ekspor di MS Word/Excel; setiap tombol di dalam 11 aplikasi lama.

## Batas yang tersisa
- Login, catatan, favorit, dan riwayat tetap per perangkat. Akun yang berlaku di semua perangkat memerlukan backend.
- Administrator di sebuah perangkat dapat mengubah daftar di perangkat itu saja. Selama login nonaktif, siapa pun yang membuka aplikasi dianggap administrator di perangkatnya.
- Cek koneksi hanya memastikan server menjawab, bukan bahwa aplikasinya berjalan benar.
- Situs di akun GitHub Pages yang sama berbagi penyimpanan peramban.
