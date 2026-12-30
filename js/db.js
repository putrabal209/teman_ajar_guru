/* db.js — penyimpanan IndexedDB dengan migrasi berversi.
   Aturan pembaruan: JANGAN mengubah langkah lama; tambahkan langkah baru di akhir MIGRASI.
   Semua langkah berjalan dalam satu transaksi, jadi bila gagal data lama tetap utuh. */
TA.TABEL = ['pengaturan', 'preferensi', 'menu', 'aplikasi', 'berkas', 'aset', 'tautan', 'catatan', 'pengguna', 'favorit', 'aktivitas'];
TA.MIGRASI = [
  db => { /* versi 1 */
    for (const t of TA.TABEL) {
      const s = db.createObjectStore(t, { keyPath: 'id' });
      if (t === 'berkas') s.createIndex('appId', 'appId');
      if (t === 'aktivitas') s.createIndex('waktu', 'waktu');
    }
  }
];
TA.db = (() => {
  const NAMA = 'teman-ajarku'; let db;
  const buka = () => new Promise((ok, no) => {
    if (!window.indexedDB) return no(new Error('Peramban ini tidak menyediakan IndexedDB (mungkin mode penyamaran).'));
    const r = indexedDB.open(NAMA, TA.MIGRASI.length);
    r.onupgradeneeded = e => { for (let i = e.oldVersion; i < TA.MIGRASI.length; i++) TA.MIGRASI[i](r.result, r.transaction); };
    r.onsuccess = () => { db = r.result; db.onversionchange = () => { db.close(); location.reload(); }; ok(db); };
    r.onerror = () => no(r.error); r.onblocked = () => TA.kabar('Tutup tab Teman Ajar-Ku yang lain agar pembaruan data dapat berjalan.', 'info');
  });
  const minta = r => new Promise((ok, no) => { r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
  /* tulis(['a','b'], s => {...}) — berhasil semua atau batal semua */
  const tulis = (tabel, fn) => new Promise((ok, no) => {
    const t = db.transaction(tabel, 'readwrite'); t.oncomplete = () => ok(); t.onerror = t.onabort = () => no(t.error || new Error('Penyimpanan dibatalkan'));
    try { fn(n => t.objectStore(n), t); } catch (e) { t.abort(); no(e); }
  });
  return {
    NAMA, buka, tulis,
    semua: t => minta(db.transaction(t).objectStore(t).getAll()),
    ambil: (t, k) => minta(db.transaction(t).objectStore(t).get(k)),
    lewatIndeks: (t, i, k) => minta(db.transaction(t).objectStore(t).index(i).getAll(k)),
    simpan: (t, v) => tulis([t], s => [].concat(v).forEach(x => s(t).put(x))),
    hapus: (t, k) => tulis([t], s => [].concat(k).forEach(x => s(t).delete(x))),
  };
})();
