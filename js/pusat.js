/* pusat.js — Pusat Aplikasi: aplikasi pendidikan online (GitHub Pages, Vercel, Netlify, URL lain).
   Memakai tabel `aplikasi` yang sudah ada (jenis 'url') dengan kolom tambahan opsional: status, pusat.
   Katalog bersama dibaca dari pusat.json di hosting. Berkas itu hanya dapat diubah oleh pemilik
   repositori, jadi hak mengubah katalog untuk semua orang dijaga di sisi server hosting. */
TA.STATUS = { aktif: ['Aktif', 'circle-check'], pemeliharaan: ['Pemeliharaan', 'triangle-alert'], segera: ['Segera hadir', 'clock'] };
TA.statusApp = a => TA.STATUS[a.status] ? a.status : 'aktif';

TA.pusat = (() => {
  const FORMAT = 'teman-ajarku-pusat', MAKS = 300, WADAH = [[/(^|\.)github\.io$/, 'GitHub Pages'], [/(^|\.)github\.com$/, 'GitHub'], [/(^|\.)vercel\.app$/, 'Vercel'], [/(^|\.)netlify\.app$/, 'Netlify']];
  /* Situs yang diketahui menolak ditampilkan di dalam halaman lain */
  const TOLAK = /(^|\.)(github\.com|vercel\.com|netlify\.com|google\.(com|co\.id)|youtube\.com|youtu\.be|facebook\.com|instagram\.com|tiktok\.com|whatsapp\.com|wa\.me|x\.com|twitter\.com|kemdikbud\.go\.id|kemendikdasmen\.go\.id|chatgpt\.com|claude\.ai)$/;
  const BOLEH = /^https:\/\/(docs\.google\.com\/(forms|presentation|document|spreadsheets)\/|sites\.google\.com\/|drive\.google\.com\/file\/|www\.youtube\.com\/embed\/)/;
  const inang = u => { try { return new URL(u).hostname.toLowerCase(); } catch { return ''; } };
  const wadah = u => WADAH.find(w => w[0].test(inang(u)))?.[1] || 'Situs web';
  /* '' bila boleh dicoba di dalam portal, atau alasan mengapa harus tab baru */
  const alasanTab = u => /^http:/i.test(u) && location.protocol === 'https:' ? 'Alamat http:// tidak dapat ditampilkan di dalam situs https.' : TOLAK.test(inang(u)) && !BOLEH.test(u) ? `${inang(u)} tidak mengizinkan ditampilkan di dalam aplikasi lain.` : '';
  const online = () => TA.s.app.filter(a => a.jenis === 'url');
  const semua = () => TA.s.app.filter(a => a.jenis === 'url' || a.awan); /* termasuk berkas HTML/ZIP dari katalog online */
  const ikonDataSah = v => typeof v === 'string' && /^data:image\/(png|jpeg|webp|svg\+xml);base64,/.test(v) ? v : '';

  /* ---------- Katalog bersama ---------- */
  const teks = (v, n) => String(v ?? '').trim().slice(0, n);
  const periksa = o => {
    if (!o || o.format !== FORMAT || o.versi !== 1 || !Array.isArray(o.aplikasi) || o.aplikasi.length > MAKS) throw new Error('Format katalog pusat tidak dikenal.');
    const id = new Set();
    return o.aplikasi.map(a => {
      const k = teks(a?.id, 60).replace(/[^\w-]/g, ''), nama = teks(a?.nama, 60); if (!k || !nama || id.has(k)) throw new Error('Isi katalog pusat tidak sah.'); id.add(k);
      const url = TA.rapikanUrl('web', a.url);
      return { id: k, nama, url, kategori: teks(a.kategori, 40) || 'Referensi', deskripsi: teks(a.deskripsi, 200), bukaDi: a.bukaDi === 'dalam' ? 'dalam' : 'tab', status: TA.STATUS[a.status] ? a.status : 'aktif', aktif: a.aktif !== false, diubah: +a.diubah || 0, ikon: a.ikon, ikonData: ikonDataSah(a.ikonData) };
    });
  };
  const susunIkon = async (a, lama) => {
    const p = a.ikon || {}, n = (v, i, x, d) => Math.min(x, Math.max(i, Number.isFinite(+v) ? +v : d)), dasar = { s: n(p.s, 20, 200, 100), x: n(p.x, -50, 50, 0), y: n(p.y, -50, 50, 0), b: ['ubin', 'bulat', 'polos'].includes(p.b) ? p.b : 'ubin' };
    if (a.ikonData) { try { const b = await (await fetch(a.ikonData)).blob(), g = await TA.aset.olah(new File([b], 'ikon', { type: b.type })); return { ...dasar, j: 'a', id: await TA.aset.simpan(g, a.nama) }; } catch { if (lama) return lama; } }
    return { ...dasar, j: 'b', n: TA.IKON[p.n] ? p.n : 'globe', ...(/^#[0-9a-f]{6}$/i.test(p.w || '') ? { w: p.w } : {}) };
  };
  /* Menyelaraskan katalog. Gagal mengambil atau berkas tidak ada = tidak ada yang diubah. Mengembalikan jumlah perubahan. */
  const selaras = async isi => {
    if (!isi && TA.awan.aktif()) return 0; /* sumber katalog adalah Supabase */
    let l; if (isi) l = periksa(isi); else {
      if (window.TA_SATU_BERKAS || !/^https?:$/.test(location.protocol)) return 0;
      const r = await fetch('pusat.json', { cache: 'no-store' }); if (!r.ok) return 0; let o; try { o = await r.json(); } catch { return 0; } l = periksa(o);
    }
    const buang = new Set(TA.s.set.pusatBuang || []); let n = 0;
    for (const a of l) {
      const ada = TA.s.app.find(x => x.id === a.id) || online().find(x => x.url === a.url); if (!ada && buang.has(a.id)) continue; if (ada && ada.jenis !== 'url') continue;
      if (ada && ada.pusat && (ada.diubah || 0) >= a.diubah) continue;
      const { ikonData, ikon, ...x } = a, baru = !ada || a.diubah > (ada.diubah || 0);
      const h = baru ? { ...ada, ...x, id: ada?.id || a.id, ikon: await susunIkon(a, ada?.ikon), jenis: 'url', ukuran: 0, simpanData: true, dibuat: ada?.dibuat || Date.now(), urut: ada?.urut ?? TA.s.app.length } : { ...ada };
      h.pusat = a.id; await TA.apl.pasang(h, baru ? { berkas: [] } : null); n++;
    }
    const kini = new Set(l.map(a => a.id)); for (const a of online().filter(a => a.pusat && !kini.has(a.pusat))) { await TA.apl.hapus(a.id); n++; }
    if (n) await TA.aset.rapikan(); return n;
  };
  const keData = b => new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = () => no(r.error); r.readAsDataURL(b); });
  const buat = async apps => {
    const l = []; for (const a of apps) {
      const o = { id: a.pusat || a.id, nama: a.nama, url: a.url, kategori: a.kategori, deskripsi: a.deskripsi || '', bukaDi: a.bukaDi, status: TA.statusApp(a), aktif: a.aktif !== false, diubah: a.diubah || a.dibuat || 1, ikon: { ...a.ikon } };
      if (a.ikon?.j === 'a') { const g = await TA.db.ambil('aset', a.ikon.id); delete o.ikon.id; if (g) o.ikonData = await keData(g.blob); } l.push(o);
    } return { format: FORMAT, versi: 1, dibuat: new Date().toISOString(), aplikasi: l };
  };
  const terbitkan = () => {
    if (!TA.akun.admin()) return; const l = online();
    return TA.dialog({
      judul: 'Terbitkan katalog', lebar: 600, isi: `<p>Aplikasi yang dicentang akan muncul di semua perangkat yang membuka situs ini. Yang tidak dicentang ditarik dari katalog bersama.</p><div class="pilih-daftar">${l.map((a, i) => `<label><input type="checkbox" value="${i}" checked>${TA.ikon(a.ikon)}<span><b>${esc(a.nama)}</b><small>${esc(a.url)}</small></span></label>`).join('')}</div>
      <ol class="langkah"><li>Unduh <b>pusat.json</b>.</li><li>Di GitHub, buka repositori Teman Ajar-Ku, pilih <b>Add file</b>, lalu <b>Upload files</b>.</li><li>Unggah berkas itu di sebelah <b>index.html</b>, lalu <b>Commit changes</b>.</li></ol><p class="bantu">Berkas ini dapat dibaca siapa pun yang tahu alamat situs. Jangan masukkan tautan rahasia. Hanya pemilik akun GitHub yang dapat menggantinya.</p>`,
      tombol: [{ t: 'Batal' }, { t: 'Unduh pusat.json', utama: true, ikon: 'download', aksi: async d => { const p = $$('.pilih-daftar input:checked', d).map(i => l[+i.value]); TA.unduh(new Blob([JSON.stringify(await buat(p), null, 1)], { type: 'application/json' }), 'pusat.json'); TA.kabar('pusat.json diunduh. Unggah ke GitHub agar berlaku.'); } }]
    });
  };

  /* ---------- Koneksi: hanya memastikan alamat menjawab, bukan memeriksa isi atau kode galatnya ---------- */
  const koneksi = new Map();
  const cek = async a => {
    if (!navigator.onLine) { koneksi.set(a.id, 'luring'); return; } const c = new AbortController(), t = setTimeout(() => c.abort(), 9000);
    try { await fetch(a.url, { mode: 'no-cors', cache: 'no-store', credentials: 'omit', referrerPolicy: 'no-referrer', signal: c.signal }); koneksi.set(a.id, 'ada'); } catch { koneksi.set(a.id, 'putus'); } finally { clearTimeout(t); }
  };
  /* Pengguna lama: tambahkan menu Pusat Aplikasi satu kali. Bila kemudian dihapus admin, tidak dikembalikan. */
  const siapkanMenu = async () => {
    if (TA.s.set.menuPusat) return; const m = TA.menuBawaan().find(x => x.id === 'm-pusat'), S = { ...TA.s.set, menuPusat: true };
    let daftar = TA.s.menu; if (!daftar.some(x => x.id === 'm-pusat')) { const u = TA.urut(daftar.filter(x => !x.induk)), i = u.findIndex(x => x.id === 'm-aplikasi'); u.splice(i < 0 ? 1 : i + 1, 0, m); daftar = [...u.map((x, urut) => ({ ...x, urut })), ...daftar.filter(x => x.induk)]; }
    await TA.db.tulis(['pengaturan', 'menu'], s => { s('pengaturan').put(S); daftar.forEach(x => s('menu').put(x)); }); TA.s.set = S; TA.s.menu = TA.urut(daftar);
  };
  return { wadah, alasanTab, online, semua, periksa, susunIkon, ikonDataSah, keData, selaras, buat, terbitkan, cek, koneksi, siapkanMenu, inang };
})();

TA.lencanaApp = a => { const s = TA.statusApp(a), k = TA.pusat.koneksi.get(a.id), K = { ada: ['Terhubung', 'circle-check'], putus: ['Tidak terhubung', 'wifi-off'], luring: ['Perangkat offline', 'wifi-off'] }[k]; return `<span class="lencana">${a.jenis === 'url' ? `<i>${TA.svg('globe')}${esc(TA.pusat.wadah(a.url))}</i>` : `<i>${TA.svg(TA.awan.perluUnduh(a) ? 'cloud' : 'circle-check')}${TA.awan.perluUnduh(a) ? 'Diunduh saat dibuka' : 'Siap offline'}</i>`}${a.aktif === false ? `<i>${TA.svg('eye-off')}Nonaktif</i>` : `<i class="st-${s}">${TA.svg(TA.STATUS[s][1])}${TA.STATUS[s][0]}</i>`}${K ? `<i class="kn-${k}">${TA.svg(K[1])}${K[0]}</i>` : ''}</span>`; };

TA.hal.pusat = {
  judul: 'Pusat Aplikasi', st: { q: '', k: '', s: '', f: false },
  html() {
    const l = TA.pusat.semua(), ada = TA.bolehKelola(), W = TA.awan, unduh = l.filter(a => a.aktif !== false && W.perluUnduh(a)).length, kat = [...new Set(l.map(a => a.kategori))].sort((a, b) => a.localeCompare(b, 'id')); if (!kat.includes(this.st.k)) this.st.k = '';
    const akhir = [...new Set(TA.s.akt.map(a => a.appId))].map(i => l.find(a => a.id === i)).filter(a => a && a.aktif !== false).slice(0, 5), buang = (TA.s.set.pusatBuang || []).length;
    return `<section class="papan"><div><h2>Aplikasi pendidikan online</h2><p>Buka aplikasi dari GitHub, Vercel, Netlify, dan situs lain dari satu tempat.</p>${ada ? `<div class="baris"><button class="btn utama" id="pt">${TA.svg('plus')}Tambah aplikasi</button>${W.aktif() ? `<a class="btn" href="#/katalog">${TA.svg('cloud')}Kelola katalog</a>` : l.length ? `<button class="btn" id="pk">${TA.svg('upload')}Terbitkan katalog</button>` : ''}</div>` : ''}</div>${TA.pemainImg}</section>${W.aktif() ? `<div class="baris-awan"><span class="bantu" id="aw-ket" role="status">${W.keterangan()}</span><button class="btn kecil" id="psk">${TA.svg('refresh-cw')}Segarkan</button>${unduh ? `<button class="btn kecil" id="pof">${TA.svg('download')}Siapkan ${unduh} aplikasi untuk offline</button>` : ''}${ada ? '' : `<a class="btn kecil polos" href="#/katalog">${TA.svg('lock')}Administrator</a>`}</div>` : ''}
      ${akhir.length ? `<section class="terkini" aria-label="Terakhir dibuka"><h3>Terakhir dibuka</h3><div>${akhir.map(a => `<button data-buka="${esc(a.id)}">${TA.ikon(a.ikon, 'kecil')}<span>${esc(a.nama)}</span></button>`).join('')}</div></section>` : ''}
      ${l.length ? `<div class="alat"><label class="cari">${TA.svg('search')}<input type="search" id="pq" placeholder="Cari nama, keterangan, atau alamat" value="${esc(this.st.q)}" aria-label="Cari di Pusat Aplikasi"></label><select id="ps" aria-label="Status"><option value="">Semua status</option>${Object.entries(TA.STATUS).map(([k, v]) => `<option value="${k}">${v[0]}</option>`).join('')}${ada ? '<option value="mati">Dinonaktifkan</option>' : ''}</select><button class="btn" id="pf2" aria-pressed="${this.st.f}">${TA.svg('heart')}Favorit</button><button class="btn" id="pc2">${TA.svg('refresh-cw')}Cek koneksi</button></div>
      <div class="keping" role="group" aria-label="Kategori"><button data-kat="" aria-pressed="${!this.st.k}">Semua</button>${kat.map(k => `<button data-kat="${esc(k)}" aria-pressed="${this.st.k === k}">${esc(k)}</button>`).join('')}</div>` : ''}<div id="pdaftar" class="kisi-app"></div>
      ${ada && buang ? `<p class="bantu">${buang} aplikasi dari katalog bersama dihapus di perangkat ini. <button class="btn kecil" id="pb">Tampilkan lagi</button></p>` : ''}`;
  },
  daftar() {
    const { q, k, s, f } = this.st, t = q.toLowerCase().trim(), ada = TA.bolehKelola(), semua = TA.pusat.semua(), W = TA.awan, tg = W.aktif() && W.tanda().k;
    const l = semua.filter(a => (a.aktif !== false || TA.bolehKelola(a)) && (!k || a.kategori === k) && (!s || (s === 'mati' ? a.aktif === false : a.aktif !== false && TA.statusApp(a) === s)) && (!f || TA.s.fav.has(a.id)) && (!t || `${a.nama} ${a.deskripsi || ''} ${a.kategori} ${a.url || ''}`.toLowerCase().includes(t)));
    $('#pdaftar').innerHTML = l.map(TA.kartuApp).join('') || (semua.some(a => ada || a.aktif !== false) ? TA.kosong('search', 'Tidak ada yang cocok', 'Coba kata lain, atau pilih Semua pada kategori dan status.') : tg === 'memuat' ? TA.kosong('refresh-cw', 'Memuat katalog…', 'Daftar aplikasi sedang diambil dari server.') : tg === 'gagal' || tg === 'luring' ? TA.kosong('wifi-off', 'Katalog belum dapat dimuat', tg === 'luring' ? 'Perangkat sedang offline. Hubungkan internet sekali untuk mengambil daftar aplikasi.' : W.st.pesan, '<button class="btn utama" data-awan-ulang>Coba lagi</button>') : TA.kosong('globe', 'Belum ada aplikasi online', ada ? 'Tempel alamat aplikasi dari GitHub Pages, Vercel, Netlify, atau situs lain.' : 'Administrator belum menambahkan aplikasi.'));
  },
  pasang(r) {
    const t = this, on = (s, e, f) => { const x = $(s, r); if (x) x[e] = f; }; t.daftar(); if ($('#ps', r)) $('#ps', r).value = t.st.s;
    on('#pt', 'onclick', () => TA.apl.sunting(null, t.st.k, 'url')); on('#pk', 'onclick', () => TA.pusat.terbitkan());
    on('#pq', 'oninput', e => { t.st.q = e.target.value; t.daftar(); }); on('#ps', 'onchange', e => { t.st.s = e.target.value; t.daftar(); });
    on('#pf2', 'onclick', e => { t.st.f = !t.st.f; e.currentTarget.setAttribute('aria-pressed', t.st.f); t.daftar(); });
    on('#psk', 'onclick', e => TA.sibuk(e.currentTarget, async () => { await TA.awan.selaras(true); if (TA.awan.st.keadaan === 'tersambung') TA.kabar('Katalog sudah terbaru.'); else TA.kabar(TA.awan.st.pesan || 'Perangkat sedang offline. Menampilkan katalog terakhir.', 'info'); }));
    on('#pof', 'onclick', e => TA.sibuk(e.currentTarget, async () => { const l = TA.pusat.semua().filter(a => a.aktif !== false && TA.awan.perluUnduh(a)); let n = 0; for (const a of l) try { await TA.awan.siapkan(a); n++; } catch (x) { console.warn(a.nama, x.message); } TA.kabar(`${n} dari ${l.length} aplikasi siap dipakai offline.`, n < l.length ? 'info' : undefined); TA.gambar(); }));
    on('#pc2', 'onclick', e => TA.sibuk(e.currentTarget, async () => { const l = TA.pusat.online().filter(a => a.aktif !== false); await Promise.all(l.map(TA.pusat.cek)); if ($('#pdaftar')) t.daftar(); const p = l.filter(a => TA.pusat.koneksi.get(a.id) !== 'ada').length; TA.kabar(p ? `${p} dari ${l.length} aplikasi tidak terhubung.` : 'Semua aplikasi terhubung.', p ? 'info' : undefined); }));
    on('#pb', 'onclick', e => TA.sibuk(e.currentTarget, async () => { await TA.simpanSet({ pusatBuang: [] }); await TA.pusat.selaras(); TA.gambar(); }, 'Katalog belum dapat diambil'));
    $$('[data-kat]', r).forEach(b => b.onclick = () => { t.st.k = b.dataset.kat; $$('[data-kat]', r).forEach(x => x.setAttribute('aria-pressed', x === b)); t.daftar(); });
  }
};
