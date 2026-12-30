# Teman Ajar-Ku 1.4.0

Portal yang menyatukan aplikasi guru dalam satu tempat, untuk laptop, tablet, dan HP, online maupun offline.

Dibuat dan dikembangkan oleh Suriani, S.Pd. & M. Nasrullah, S.Pd.

## Isi folder

| Bagian | Kegunaan |
|---|---|
| `index.html`, `css/`, `js/`, `vendor/`, `font/`, `ikon/`, `sw.js`, `manifest.webmanifest`, `versi.json` | Aplikasi yang dijalankan |
| `gambar/` | Logo Spirit PJOK dan gambar bola |
| `vercel.json` | Aturan tambahan untuk Vercel (diabaikan hosting lain) |
| `_headers` | Aturan tambahan untuk Netlify (diabaikan GitHub Pages) |
| `.nojekyll` | Agar GitHub Pages menyajikan berkas apa adanya (berkas tersembunyi) |
| `deployment/` | Panduan unggah dan laporan audit |
| `source-backup/` | Skrip pembangun, skrip uji, dokumentasi teknis, dan versi 1.3.0 |

Langkah unggah, pembaruan, serta cadangan data ada di `deployment/DEPLOYMENT-GUIDE.md`.

## Kebutuhan server

Tidak ada. Aplikasi berjalan di hosting statis. Data disimpan di peramban tiap perangkat, tanpa sinkronisasi. Login hanya mengunci layar. Sinkronisasi antarperangkat atau login sungguhan memerlukan backend (misalnya Supabase atau Firebase), yang belum ada di aplikasi ini.

## Membangun ulang (hanya untuk pengembang)

Salin berkas aplikasi ke folder `web/`, taruh `alat/`, `uji/`, dan `DOKUMENTASI.md` di sebelahnya, lalu jalankan `python3 alat/bangun.py`. Pustaka di `vendor/` sudah jadi, jadi tidak perlu diunduh lagi.
