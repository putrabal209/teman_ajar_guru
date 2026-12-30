/* sw.js — Service Worker Teman Ajar-Ku (dibuat oleh alat/bangun.py)
   1) berkas inti disimpan agar aplikasi berjalan offline
   2) lokal/<id>/... melayani aplikasi terpasang dari IndexedDB
   3) pustaka CDN yang dipakai aplikasi lama dialihkan ke salinan lokal */
const VERSI = '1.5.0', CACHE = 'temanajar-' + VERSI, LUAR = 'temanajar-luar';
const INTI = ["./", "index.html", "manifest.webmanifest", "css/app.css", "js/akun.js", "js/aplikasi.js", "js/app.js", "js/aset.js", "js/awan.js", "js/beranda.js", "js/cadangan.js", "js/catatan.js", "js/data.js", "js/db.js", "js/ekspor.js", "js/ikon.js", "js/ilustrasi.js", "js/inti.js", "js/pengaturan.js", "js/pusat.js", "font/cabin-400.woff2", "font/cabin-600.woff2", "font/cabin-700.woff2", "ikon/ikon-192.png", "ikon/ikon-512.png", "ikon/ikon-maskable.png", "gambar/bola.webp", "gambar/pemain.webp", "gambar/spirit-pjok.webp", "vendor/purify.js", "vendor/jszip.js", "vendor/jspdf.js", "vendor/autotable.js", "vendor/docx.js", "vendor/exceljs.js", "vendor/supabase.js"];
const CDN = {
 "https://cdn.jsdelivr.net/npm/pdfmake@0.2.10/build/pdfmake.min.js": "vendor/cdn/pdfmake.js",
 "https://cdn.jsdelivr.net/npm/pdfmake@0.2.10/build/vfs_fonts.js": "vendor/cdn/vfs_fonts.js",
 "https://cdn.jsdelivr.net/npm/docx@8.5.0/build/index.umd.js": "vendor/cdn/docx8.js",
 "https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js": "vendor/cdn/xlsx.js"
};
const NAMA_DB = 'teman-ajarku', AKAR = new URL('./', self.location).href;
self.addEventListener('install', e => e.waitUntil((async () => {
  const c = await caches.open(CACHE); await c.addAll(INTI.map(u => new Request(u, { cache: 'reload' })));
  await Promise.allSettled(Object.values(CDN).map(u => c.add(u)));
  if (!self.registration.active) await self.skipWaiting(); /* pemasangan pertama saja; pembaruan menunggu persetujuan */
})()));
self.addEventListener('activate', e => e.waitUntil((async () => {
  for (const k of await caches.keys()) if (k.startsWith('temanajar-') && ![CACHE, LUAR].includes(k)) await caches.delete(k);
  await self.clients.claim();
})()));
self.addEventListener('message', e => { if (e.data === 'PAKAI_VERSI_BARU') self.skipWaiting(); });
const ambil = kunci => new Promise((ok, no) => { const r = indexedDB.open(NAMA_DB); r.onupgradeneeded = () => r.transaction.abort(); r.onerror = () => no(r.error); r.onsuccess = () => { const d = r.result; try { const q = d.transaction('berkas').objectStore('berkas').get(kunci); q.onsuccess = () => { d.close(); ok(q.result); }; q.onerror = () => { d.close(); no(q.error); }; } catch (x) { d.close(); no(x); } }; });
const lokal = async u => {
  let p = decodeURIComponent(u.pathname.slice(new URL(AKAR).pathname.length + 6)); if (p.endsWith('/')) p += 'index.html';
  try { const b = await ambil(p); if (b) return new Response(b.blob, { headers: { 'Content-Type': b.mime + (/^text\/|json|javascript/.test(b.mime) ? '; charset=utf-8' : ''), 'Cache-Control': 'no-store' } }); } catch (x) { }
  return new Response('Berkas aplikasi tidak ditemukan.', { status: 404, headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
};
self.addEventListener('fetch', e => {
  const r = e.request, u = new URL(r.url); if (r.method !== 'GET' || !/^https?:$/.test(u.protocol)) return;
  if (r.url.startsWith(AKAR)) {
    const p = r.url.slice(AKAR.length).split(/[?#]/)[0];
    if (p.startsWith('lokal/')) return e.respondWith(lokal(u));
    if (p === 'versi.json' || p === 'pusat.json' || p === 'konfig.json') return; /* selalu dari jaringan */
    if (r.mode === 'navigate' && !/\.\w+$/.test(p)) return e.respondWith(caches.match('index.html', { cacheName: CACHE }).then(x => x || fetch(r)));
    return e.respondWith(caches.match(r, { cacheName: CACHE, ignoreSearch: true }).then(x => x || fetch(r)));
  }
  const cdn = CDN[u.origin + u.pathname]; if (cdn) return e.respondWith(caches.match(cdn, { cacheName: CACHE }).then(x => x || fetch(cdn)).catch(() => fetch(r)));
  if (/^(fonts\.(googleapis|gstatic)\.com|cdn\.jsdelivr\.net|cdnjs\.cloudflare\.com|unpkg\.com)$/.test(u.hostname)) e.respondWith((async () => { const c = await caches.open(LUAR), x = await c.match(r); if (x) return x; try { const y = await fetch(r); if (y.ok || y.type === 'opaque') c.put(r, y.clone()); return y; } catch { return new Response('', { status: 504 }); } })());
});
