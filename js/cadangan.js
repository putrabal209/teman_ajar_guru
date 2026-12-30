/* cadangan.js — cadangan ZIP: cadangan.json (terstruktur) + folder blob/ (aplikasi, logo, ikon)
   Penanda khusus dalam JSON: {$blob}, {$tgl}, {$biner}. Lihat DOKUMENTASI.md untuk formatnya. */
TA.cad = (() => {
  const FORMAT = 'teman-ajarku-cadangan';
  /* Penyimpanan milik aplikasi tersemat: localStorage selain "ta:" dan IndexedDB selain milik portal */
  const lsApp = () => Object.fromEntries(Object.keys(localStorage).filter(k => !k.startsWith('ta:')).map(k => [k, localStorage.getItem(k)]));
  const minta = r => new Promise((ok, no) => { r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
  const idbApp = async () => {
    if (!indexedDB.databases) return []; const h = [];
    for (const { name } of await indexedDB.databases()) {
      if (!name || name === TA.db.NAMA) continue; const db = await minta(indexedDB.open(name)), toko = [];
      for (const n of db.objectStoreNames) { const s = db.transaction(n).objectStore(n), o = { n, keyPath: s.keyPath, auto: s.autoIncrement, idx: [...s.indexNames].map(i => { const x = s.index(i); return { n: i, k: x.keyPath, u: x.unique, m: x.multiEntry }; }) };[o.kunci, o.isi] = await Promise.all([minta(s.getAllKeys()), minta(s.getAll())]); toko.push(o); }
      h.push({ nama: name, versi: db.version, toko }); db.close();
    } return h;
  };
  const kemas = async (v, z, n = { i: 0 }) => {
    if (v instanceof Blob) { const id = 'blob/' + (++n.i); z.file(id, v); return { $blob: id, mime: v.type }; }
    if (v instanceof Date) return { $tgl: +v };
    if (v instanceof ArrayBuffer || ArrayBuffer.isView(v)) { const id = 'blob/' + (++n.i); z.file(id, v instanceof ArrayBuffer ? v : v.buffer.slice(v.byteOffset, v.byteOffset + v.byteLength)); return { $biner: id, jenis: v.constructor.name }; }
    if (Array.isArray(v)) { const a = []; for (const x of v) a.push(await kemas(x, z, n)); return a; }
    if (v && typeof v === 'object') { const o = {}; for (const k in v) o[k] = await kemas(v[k], z, n); return o; } return v;
  };
  const buka = async (v, z) => {
    if (Array.isArray(v)) { const a = []; for (const x of v) a.push(await buka(x, z)); return a; }
    if (v && typeof v === 'object') {
      if (v.$blob || v.$biner) { const f = z.file(v.$blob || v.$biner); if (!f) throw new Error('Sebagian berkas di dalam cadangan hilang.'); const b = await f.async('arraybuffer'); if (v.$blob) return new Blob([b], { type: v.mime }); const J = { Uint8Array, Uint16Array, Uint32Array, Int8Array, Int16Array, Int32Array, Float32Array, Float64Array, Uint8ClampedArray, DataView }[v.jenis]; return J ? new J(b) : b; }
      if (v.$tgl) return new Date(v.$tgl); const o = {}; for (const k in v) if (k !== '__proto__') o[k] = await buka(v[k], z); return o;
    } return v;
  };
  const buat = async ({ dataApp = true, akun = true } = {}) => {
    await TA.pustaka('jszip'); const z = new JSZip(), n = { i: 0 }, data = {};
    for (const t of TA.TABEL) if (t !== 'pengguna' || akun) data[t] = await kemas(await TA.db.semua(t), z, n);
    const ls = dataApp ? lsApp() : {}, db = dataApp ? await idbApp() : [];
    const c = { format: FORMAT, versi: 1, versiApp: TA.VERSI, versiData: TA.MIGRASI.length, dibuat: new Date().toISOString(), namaApp: TA.s.set.namaApp, ringkasan: Object.fromEntries(TA.TABEL.map(t => [t, (data[t] || []).length])), data, dataAplikasi: { localStorage: ls, indexedDB: await kemas(db, z, n) } };
    z.file('cadangan.json', JSON.stringify(c)); return z.generateAsync({ type: 'blob', compression: 'DEFLATE' });
  };
  const unduh = async o => { const b = await buat(o), d = new Date(); TA.unduh(b, `Cadangan-${namaBerkas(TA.s.set.namaApp)}_${isoTgl(d)}_${dua(d.getHours())}${dua(d.getMinutes())}.zip`); await TA.simpanSet({ cadanganTerakhir: Date.now() }); TA.kabar(`Cadangan ${ukuranTeks(b.size)} diunduh.`); return b; };
  const baca = async file => {
    await TA.pustaka('jszip'); let z, c; try { z = await JSZip.loadAsync(file); c = JSON.parse(await z.file('cadangan.json').async('string')); } catch { throw new Error('Ini bukan berkas cadangan Teman Ajar-Ku, atau berkasnya rusak.'); }
    if (c.format !== FORMAT || c.versi !== 1 || !c.data?.pengaturan) throw new Error('Format cadangan tidak dikenal.');
    if (c.versiData > TA.MIGRASI.length) throw new Error('Cadangan ini dibuat oleh versi yang lebih baru. Perbarui aplikasi dulu.');
    for (const t of TA.TABEL) if (c.data[t] && (!Array.isArray(c.data[t]) || c.data[t].some(x => !x || typeof x.id !== 'string'))) throw new Error(`Isi tabel ${t} tidak sah.`);
    return { z, c };
  };
  /* Alamat dari berkas luar diperiksa ulang agar skema berbahaya (misalnya javascript:) tidak ikut masuk. */
  const saring = d => {
    const url = u => { try { return /^(mailto:|tel:)/i.test(u) ? TA.rapikanUrl(/^mailto/i.test(u) ? 'email' : 'telepon', u) : TA.rapikanUrl('web', u); } catch { return null; } };
    d.tautan = (d.tautan || []).filter(t => t.url = url(t.url)); d.aplikasi = (d.aplikasi || []).filter(a => a.jenis !== 'url' || (a.url = url(a.url))); d.menu = (d.menu || []).filter(m => m.tujuan && (m.tujuan.jenis !== 'url' || (m.tujuan.nilai = url(m.tujuan.nilai)))); return d;
  };
  const pulihIdb = async daftar => { for (const d of daftar) { await new Promise((ok, no) => { const r = indexedDB.deleteDatabase(d.nama); r.onsuccess = ok; r.onerror = () => no(r.error); r.onblocked = () => no(new Error('Tutup dulu aplikasi yang sedang terbuka di tab lain.')); });
    const db = await new Promise((ok, no) => { const r = indexedDB.open(d.nama, d.versi); r.onupgradeneeded = () => d.toko.forEach(o => { const s = r.result.createObjectStore(o.n, { keyPath: o.keyPath ?? undefined, autoIncrement: o.auto }); o.idx.forEach(i => s.createIndex(i.n, i.k, { unique: i.u, multiEntry: i.m })); }); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
    if (d.toko.length) await new Promise((ok, no) => { const t = db.transaction(d.toko.map(o => o.n), 'readwrite'); t.oncomplete = ok; t.onerror = () => no(t.error); d.toko.forEach(o => o.isi.forEach((v, i) => o.keyPath == null ? t.objectStore(o.n).put(v, o.kunci[i]) : t.objectStore(o.n).put(v))); }); db.close(); } };
  /* cara: 'ganti' menimpa semuanya; 'gabung' menambah yang belum ada dan memakai versi terbaru bila sama. */
  const pulihkan = async ({ z, c }, { cara, dataApp }) => {
    const d = saring(await buka(c.data, z)), idb = dataApp ? await buka(c.dataAplikasi?.indexedDB || [], z) : [], ada = {}; for (const t of TA.TABEL) ada[t] = new Map((await TA.db.semua(t)).map(x => [x.id, x]));
    if (cara === 'ganti' && !c.data.pengguna) d.pengaturan.forEach(p => p.login = false); /* cadangan tanpa akun: jangan sampai terkunci */
    const punyaAdmin = (d.pengguna || []).some(p => p.peran === 'admin' && p.aktif && p.kunci?.hash); if (cara === 'ganti' && !punyaAdmin) d.pengaturan.forEach(p => p.login = false);
    await TA.db.tulis(TA.TABEL, s => {
      if (cara === 'ganti') { TA.TABEL.forEach(t => { s(t).clear(); (d[t] || []).forEach(x => s(t).put(x)); }); return; }
      const appBaru = new Set((d.aplikasi || []).filter(a => !ada.aplikasi.has(a.id) || (a.diubah || 0) > (ada.aplikasi.get(a.id).diubah || 0)).map(a => a.id));
      for (const t of TA.TABEL) { if (['pengaturan', 'pengguna', 'preferensi'].includes(t)) continue; for (const x of d[t] || []) { const l = ada[t].get(x.id); if (t === 'berkas' ? appBaru.has(x.appId) : !l || (x.diubah || 0) > (l.diubah || 0)) s(t).put(x); } }
    });
    if (dataApp) { const ls = c.dataAplikasi?.localStorage || {}; if (cara === 'ganti') Object.keys(lsApp()).forEach(k => localStorage.removeItem(k)); for (const k in ls) if (!k.startsWith('ta:') && typeof ls[k] === 'string' && (cara === 'ganti' || localStorage.getItem(k) === null)) localStorage.setItem(k, ls[k]); if (cara === 'ganti') await pulihIdb(idb); else { const n = new Set((await indexedDB.databases?.() || []).map(x => x.name)); await pulihIdb(idb.filter(x => !n.has(x.nama))); } }
  };
  const dialogPulih = async file => {
    const b = await baca(file), r = b.c.ringkasan || {}, ls = Object.keys(b.c.dataAplikasi?.localStorage || {}).length + (b.c.dataAplikasi?.indexedDB || []).length;
    return TA.dialog({
      judul: 'Pulihkan cadangan', lebar: 560, isi: `<p>Dibuat ${tglPanjang(new Date(b.c.dibuat))} pukul ${jamTeks(new Date(b.c.dibuat))} dari ${esc(b.c.namaApp)} versi ${esc(b.c.versiApp)}.</p><ul class="ringkas">${[['aplikasi', 'aplikasi'], ['menu', 'menu dan submenu'], ['tautan', 'tautan'], ['catatan', 'catatan dan agenda'], ['aset', 'logo dan ikon'], ['pengguna', 'akun pengguna']].map(([k, l]) => `<li><b>${+r[k] || 0}</b> ${l}</li>`).join('')}<li><b>${ls}</b> kelompok data dari dalam aplikasi</li></ul>
      <div class="pilihan"><label><input type="radio" name="cr" value="gabung" checked><span><b>Gabungkan</b><small>Data di perangkat ini dipertahankan. Yang belum ada ditambahkan; bila sama, versi terbaru yang dipakai. Pengaturan dan akun tidak berubah.</small></span></label><label><input type="radio" name="cr" value="ganti"><span><b>Ganti seluruhnya</b><small>Semua data di perangkat ini dihapus dan diganti isi cadangan.</small></span></label></div>
      <label class="saklar"><input type="checkbox" id="pa" checked><i></i><span><b>Pulihkan juga isian di dalam aplikasi</b><small>Misalnya data murid di aplikasi yang terpasang.</small></span></label><label class="saklar"><input type="checkbox" id="pc" checked><i></i><span><b>Unduh cadangan keadaan sekarang lebih dulu</b></span></label>`,
      tombol: [{ t: 'Batal' }, { t: 'Pulihkan', utama: true, aksi: async d => { const cara = $('[name=cr]:checked', d).value, dataApp = $('#pa', d).checked; if (cara === 'ganti' && !await TA.tanya('Ganti seluruh data', 'Data yang ada di perangkat ini akan dihapus dan diganti isi cadangan.', { ya: 'Ganti seluruhnya', bahaya: true })) return false; if ($('#pc', d).checked) await unduh(); await pulihkan(b, { cara, dataApp }); sessionStorage.setItem('ta:kabar', 'Cadangan berhasil dipulihkan.'); location.hash = '#/beranda'; location.reload(); } }]
    });
  };
  return { buat, unduh, baca, pulihkan, dialogPulih, lsApp };
})();
