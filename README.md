# Teman Ajar-Ku 1.5.0

Portal yang menyatukan aplikasi guru dalam satu tempat, untuk laptop, tablet, dan HP, online maupun offline.

Dibuat dan dikembangkan oleh Suriani, S.Pd. & M. Nasrullah, S.Pd.

## Isi folder

| Bagian | Kegunaan |
|---|---|
| `index.html`, `css/`, `js/`, `vendor/`, `font/`, `ikon/`, `sw.js`, `manifest.webmanifest`, `versi.json` | Aplikasi yang dijalankan |
| `gambar/` | Logo Spirit PJOK dan gambar bola |
| `konfig.json` | Alamat dan kunci publik Supabase; di Vercel diisi otomatis dari Environment Variables |
| `bangun-vercel.mjs` | Dijalankan Vercel saat menerbitkan |
| `supabase/` | SQL: database dan RLS, administrator pertama, pemeriksaan keamanan |
| `vercel.json` | Aturan tambahan untuk Vercel (diabaikan hosting lain) |
| `_headers` | Aturan tambahan untuk Netlify (diabaikan GitHub Pages) |
| `.nojekyll` | Agar GitHub Pages menyajikan berkas apa adanya (berkas tersembunyi) |
| `deployment/` | Panduan unggah dan laporan audit |
| `source-backup/` | Skrip pembangun, skrip uji, dokumentasi teknis, dan versi 1.4.0 |

**Mulai dari `deployment/PANDUAN-SUPABASE.md`.** Penerbitan ke GitHub Pages dan Netlify ada di `deployment/DEPLOYMENT-GUIDE.md`.

## Kebutuhan server

Tanpa Supabase, aplikasi berjalan lokal di tiap perangkat. Dengan Supabase, katalog aplikasi dan berkasnya sama di semua perangkat. Catatan, favorit, pengaturan, dan isian aplikasi tetap di perangkat masing-masing.

## Membangun ulang (hanya untuk pengembang)

Salin berkas aplikasi ke folder `web/`, taruh `alat/`, `uji/`, dan `DOKUMENTASI.md` di sebelahnya, lalu jalankan `python3 alat/bangun.py`. Pustaka di `vendor/` sudah jadi, jadi tidak perlu diunduh lagi.
