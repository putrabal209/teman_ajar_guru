/* aplikasi.js — katalog aplikasi, pemasangan, dan penampil */
TA.apl = (() => {
  const MIME = { html: 'text/html', htm: 'text/html', css: 'text/css', js: 'text/javascript', mjs: 'text/javascript', json: 'application/json', webmanifest: 'application/manifest+json', svg: 'image/svg+xml', png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', webp: 'image/webp', gif: 'image/gif', ico: 'image/x-icon', woff: 'font/woff', woff2: 'font/woff2', ttf: 'font/ttf', txt: 'text/plain', csv: 'text/csv', pdf: 'application/pdf', mp3: 'audio/mpeg', mp4: 'video/mp4', wasm: 'application/wasm' };
  const mime = p => MIME[p.split('.').pop().toLowerCase()] || 'application/octet-stream';
  const swSiap = () => !!(navigator.serviceWorker && navigator.serviceWorker.controller);
  const jalur = p => p.replace(/\\/g, '/').split('/').filter(x => x && x !== '.' && x !== '..').join('/');

  /* Mencari hal yang akan membuat aplikasi gagal saat dipakai: berkas pendukung yang tidak ikut, dan sumber dari internet. */
  const CDN_LOKAL = ['cdn.jsdelivr.net/npm/pdfmake@0.2.10/build/pdfmake.min.js', 'cdn.jsdelivr.net/npm/pdfmake@0.2.10/build/vfs_fonts.js', 'cdn.jsdelivr.net/npm/docx@8.5.0/build/index.umd.js', 'cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js'];
  const periksa = async berkas => {
    const ada = new Set(berkas.map(b => b.path)), kurang = new Set(), luar = new Set();
    for (const b of berkas.filter(b => b.mime === 'text/html')) {
      const d = new DOMParser().parseFromString(await b.blob.text(), 'text/html');
      if (d.querySelector('base[href]')) continue;
      for (const el of d.querySelectorAll('script[src],link[rel~="stylesheet"][href],img[src]')) {
        const u = (el.getAttribute('src') || el.getAttribute('href') || '').trim(); if (!u || /^(data|blob|#|about|javascript):?/i.test(u)) continue;
        if (/^(https?:)?\/\//i.test(u)) { if (!CDN_LOKAL.includes(u.replace(/^(https?:)?\/\//i, '').split(/[?#]/)[0])) { try { luar.add(new URL(u, 'https://x/').hostname); } catch { } } continue; }
        try { const p = decodeURIComponent(new URL(u, 'https://x/a/' + b.path).pathname); if (!p.startsWith('/a/') || !ada.has(p.slice(3))) kurang.add(u.split(/[?#]/)[0]); } catch { kurang.add(u); }
      }
    }
    return [kurang.size ? `Ada berkas pendukung yang tidak ikut (${[...kurang].slice(0, 3).join(', ')}${kurang.size > 3 ? ', dan lainnya' : ''}). Satukan folder aplikasinya menjadi ZIP lalu pilih ZIP itu.` : '',
      luar.size ? `Mengambil berkas dari internet (${[...luar].slice(0, 3).join(', ')}). Sebelum dipakai offline, buka dulu sekali saat online; sebagian fitur mungkin tetap perlu internet.` : ''].filter(Boolean);
  };

  /* Membaca berkas .html atau .zip menjadi {berkas:[{path,mime,blob}], utama, judul} */
  const baca = async file => {
    if (file.size > 60 * 1048576) throw new Error('Berkas melebihi 60 MB.');
    if (/\.html?$/i.test(file.name)) {
      const t = await file.text(); if (!/<(html|body|script|div|!doctype)/i.test(t)) throw new Error('Isi berkas ini bukan halaman HTML.');
      return { jenis: 'berkas', utama: 'index.html', judul: (new DOMParser().parseFromString(t, 'text/html').title || file.name.replace(/\.html?$/i, '')).trim(), berkas: [{ path: 'index.html', mime: 'text/html', blob: new Blob([t], { type: 'text/html' }) }], ukuran: file.size };
    }
    if (!/\.zip$/i.test(file.name)) throw new Error('Pilih berkas .html atau .zip.');
    await TA.pustaka('jszip'); let z; try { z = await JSZip.loadAsync(file); } catch { throw new Error('Berkas ZIP rusak atau tidak dapat dibaca.'); }
    let n = Object.values(z.files).filter(f => !f.dir && !/(^|\/)(__MACOSX|\.git|node_modules)\//.test(f.name) && !/\.DS_Store$/.test(f.name));
    if (n.some(f => /(^|\/)(paket|cadangan)\.json$/.test(f.name)) && z.file('paket.json')) throw new Error('Ini berkas paket aplikasi. Gunakan tombol Pasang paket.');
    if (Object.values(z.files).some(f => /(^|[\\/])\.\.([\\/]|$)|^[\\/]|^[a-z]:|\0/i.test(f.unsafeOriginalName || f.name))) throw new Error('ZIP ini berisi jalur berkas yang tidak aman.');
    const jahat = n.find(f => /\.(exe|msi|bat|cmd|com|scr|pif|ps1|vbs|jar|dll|apk|sh|php|lnk|hta)$/i.test(f.name)); if (jahat) throw new Error(`ZIP berisi jenis berkas yang tidak diizinkan: ${jahat.name.split('/').pop()}.`);
    const hal = n.filter(f => /\.html?$/i.test(f.name)).sort((a, b) => a.name.split('/').length - b.name.split('/').length || (/index\.html?$/i.test(b.name) - /index\.html?$/i.test(a.name)));
    if (!hal.length) throw new Error('ZIP ini tidak berisi halaman HTML.');
    if (n.length > 2000) throw new Error('ZIP berisi terlalu banyak berkas.'); if (n.reduce((s, f) => s + (f._data?.uncompressedSize || 0), 0) > 200 * 1048576) throw new Error('Isi ZIP melebihi 200 MB.');
    const akar = hal[0].name.includes('/') ? hal[0].name.slice(0, hal[0].name.lastIndexOf('/') + 1) : ''; n = n.filter(f => f.name.startsWith(akar));
    const berkas = []; let ukuran = 0;
    for (const f of n) { const p = jalur(f.name.slice(akar.length)), m = mime(p), b = new Blob([await f.async('arraybuffer')], { type: m }); ukuran += b.size; if (ukuran > 200 * 1048576) throw new Error('Isi ZIP melebihi 200 MB.'); berkas.push({ path: p, mime: m, blob: b }); }
    const utama = jalur(hal[0].name.slice(akar.length)), t = await berkas.find(b => b.path === utama).blob.text();
    return { jenis: berkas.length === 1 ? 'berkas' : 'zip', utama, judul: (new DOMParser().parseFromString(t, 'text/html').title || file.name.replace(/\.zip$/i, '')).trim(), berkas, ukuran };
  };
  const pasang = async (app, isi) => { /* isi = null berarti berkas lama dipertahankan */
    const lama = isi ? (await TA.db.lewatIndeks('berkas', 'appId', app.id)).map(b => b.id) : [];
    await TA.db.tulis(['aplikasi', 'berkas'], s => { s('aplikasi').put(app); if (isi) { lama.forEach(k => s('berkas').delete(k)); isi.berkas.forEach(b => s('berkas').put({ id: app.id + '/' + b.path, appId: app.id, ...b })); } });
    const i = TA.s.app.findIndex(a => a.id === app.id); i < 0 ? TA.s.app.push(app) : TA.s.app[i] = app; TA.urut(TA.s.app);
  };
  const hapus = async id => {
    const b = await TA.db.lewatIndeks('berkas', 'appId', id), f = await TA.db.semua('favorit'), k = await TA.db.semua('aktivitas');
    await TA.db.tulis(['aplikasi', 'berkas', 'favorit', 'aktivitas', 'menu'], s => { s('aplikasi').delete(id); b.forEach(x => s('berkas').delete(x.id)); f.filter(x => x.appId === id).forEach(x => s('favorit').delete(x.id)); k.filter(x => x.appId === id).forEach(x => s('aktivitas').delete(x.id)); TA.s.menu.filter(m => m.tujuan.jenis === 'aplikasi' && m.tujuan.nilai === id).forEach(m => s('menu').delete(m.id)); });
    TA.s.app = TA.s.app.filter(a => a.id !== id); TA.s.menu = TA.s.menu.filter(m => !(m.tujuan.jenis === 'aplikasi' && m.tujuan.nilai === id)); await TA.muatAku(); await TA.aset.rapikan();
  };
  const catat = async app => { const r = { id: uid(), userId: TA.s.pref.id, appId: app.id, nama: app.nama, kategori: app.kategori, waktu: Date.now() }; await TA.db.simpan('aktivitas', r); TA.s.akt.unshift(r); };

  const sunting = (app, kat, sbrAwal) => {
    if (!TA.bolehKelola(app)) return TA.kabar(TA.awan.aktif() && TA.akun.admin() ? 'Masuk sebagai administrator katalog lebih dulu.' : 'Hanya administrator yang dapat mengelola aplikasi.', 'salah');
    const awan = TA.awan.aktif() && (!app || !!app.awan);
    const baru = !app; let isi = null; const a = app || { ikon: { j: 'b', n: 'layout-grid', s: 100, x: 0, y: 0, b: 'ubin' }, kategori: kat || 'Perangkat Ajar', sumber: 'berkas', bukaDi: 'dalam', simpanData: true, aktif: true };
    const nilai = { ...a, sumber: a.jenis === 'url' || sbrAwal === 'url' ? 'url' : 'berkas', status: TA.statusApp(a) };
    if (baru && sbrAwal === 'url') { nilai.ikon = { ...a.ikon, n: 'globe' }; nilai.kategori = kat || 'Referensi'; }
    const sbr = (d, v) => { $('[data-k=url]', d).hidden = $('[data-k=bukaDi]', d).hidden = $('[data-k=status]', d).hidden = v !== 'url'; $('[data-sbr]', d).hidden = v === 'url'; $('.saklar.lebar', d).hidden = v === 'url'; };
    return TA.dialogForm(baru ? 'Tambah aplikasi' : 'Ubah aplikasi', [
      { n: 'sumber', l: 'Sumber aplikasi', t: 'pilih', lebar: true, opsi: [['berkas', 'Berkas HTML atau ZIP (bisa dipakai offline)'], ['url', 'Alamat situs (perlu internet)']] },
      { n: 'x', t: 'html', html: `<div data-sbr class="jatuh"><button type="button" class="btn" data-pilih>${TA.svg('upload')}${baru ? 'Pilih berkas aplikasi' : 'Ganti berkas (perbarui versi)'}</button><span data-nama>${baru ? 'HTML satu berkas, atau ZIP yang berisi index.html' : 'Data yang sudah diisi di aplikasi tidak terhapus.'}</span></div>${awan ? '<p class="bantu">Aplikasi di katalog online dapat dibuka dan diunduh siapa pun yang tahu alamat portal. Jangan unggah berkas yang memuat data murid atau data pribadi.</p>' : ''}` },
      { n: 'url', l: 'Alamat situs', contoh: 'https://…', lebar: true, p: 'Misalnya alamat dari GitHub Pages, Vercel, Netlify, atau Google Formulir.' },
      { n: 'bukaDi', l: 'Cara membuka', t: 'pilih', opsi: [['tab', 'Tab baru (paling aman)'], ['dalam', 'Di dalam Teman Ajar-Ku']], p: 'Bila situsnya menolak dibuka di dalam, tombol tab baru selalu tersedia.' }, { n: 'status', l: 'Status', t: 'pilih', opsi: Object.entries(TA.STATUS).map(([k, v]) => [k, v[0]]), p: 'Aplikasi berstatus Segera hadir belum dapat dibuka guru.' },
      { n: 'nama', l: 'Nama aplikasi', wajib: true, maks: 60 }, { n: 'kategori', l: 'Kategori', wajib: true, maks: 40, p: 'Ketik nama baru untuk membuat kategori baru.' },
      { n: 'deskripsi', l: 'Keterangan singkat', t: 'panjang', baris: 2, maks: 200 }, { n: 'ikon', l: 'Ikon', t: 'ikon' },
      { n: 'simpanData', l: 'Aplikasi tepercaya, boleh menyimpan data', t: 'cek', lebar: true, p: 'Aktifkan hanya untuk aplikasi buatan sendiri atau yang Anda percaya, karena ia dapat membaca data lain di Teman Ajar-Ku. Bila nonaktif, aplikasi berjalan terisolasi dan isiannya tidak tersimpan.' },
      { n: 'aktif', l: 'Tampilkan di katalog', t: 'cek' }
    ], nilai, async (v, F) => {
      const n = { ...a, id: a.id || uid(), nama: v.nama, kategori: v.kategori, deskripsi: v.deskripsi, ikon: v.ikon, aktif: v.aktif, simpanData: v.simpanData, bukaDi: v.sumber === 'url' ? v.bukaDi : 'dalam', diubah: Date.now(), dibuat: a.dibuat || Date.now(), urut: a.urut ?? TA.s.app.length };
      if (TA.s.app.some(x => x.id !== n.id && x.nama.toLowerCase() === n.nama.toLowerCase())) { F.salah('nama', 'Nama ini sudah dipakai aplikasi lain.'); return false; }
      if (v.sumber === 'url') { try { n.url = TA.rapikanUrl('web', v.url); } catch (e) { F.salah('url', e.message); return false; } const kembar = TA.s.app.find(x => x.id !== n.id && x.jenis === 'url' && x.url === n.url); if (kembar) { F.salah('url', `Alamat ini sudah dipakai ${kembar.nama}.`); return false; } n.jenis = 'url'; n.ukuran = 0; n.status = v.status; const alasan = n.bukaDi === 'dalam' && TA.pusat.alasanTab(n.url); if (alasan) { n.bukaDi = 'tab'; TA.kabar(alasan + ' Cara membuka diatur ke tab baru.', 'info'); } await (awan ? TA.awan.simpan(n, null) : pasang(n, { berkas: [] })); }
      else { if (!isi && (baru || a.jenis === 'url')) { TA.kabar('Pilih berkas aplikasinya dulu.', 'salah'); return false; } if (isi) Object.assign(n, { jenis: isi.jenis, utama: isi.utama, ukuran: isi.ukuran }); if (n.jenis === 'zip' && !n.simpanData) { TA.kabar('Aplikasi ZIP perlu izin menyimpan data agar berkasnya dapat dimuat.', 'salah'); return false; } await (awan ? TA.awan.simpan(n, isi) : pasang(n, isi)); }
      await TA.aset.rapikan(); TA.kabar(awan ? 'Tersimpan di katalog online.' : baru ? 'Aplikasi terpasang.' : 'Perubahan tersimpan.'); TA.gambar();
    }, {
      ya: baru ? 'Pasang' : 'Simpan', siap: (d, F) => {
        const k = $('[name=kategori]', d); k.setAttribute('list', 'dk'); k.insertAdjacentHTML('afterend', `<datalist id="dk">${TA.kategoriAda().map(x => `<option value="${esc(x)}">`).join('')}</datalist>`);
        const s = $('[name=sumber]', d); sbr(d, s.value); s.onchange = () => sbr(d, s.value);
        $('[data-pilih]', d).onclick = e => TA.sibuk(e.currentTarget, async () => { const f = await TA.pilihBerkas('.html,.htm,.zip'); if (!f) return; isi = await baca(f); $('[data-nama]', d).textContent = `${f.name}, ${ukuranTeks(f.size)}`; $('.awas-berkas', d)?.remove(); const w = await periksa(isi.berkas); if (w.length) $('[data-sbr]', d).insertAdjacentHTML('afterend', `<div class="awas-berkas" role="alert">${w.map(x => `<p>${esc(x)}</p>`).join('')}</div>`); const n = $('[name=nama]', d); if (!n.value) n.value = isi.judul.slice(0, 60); }, 'Berkas belum dapat dipakai');
      }
    });
  };

  /* ---------- Paket aplikasi: memindahkan beberapa aplikasi sekaligus ---------- */
  const bacaPaket = async file => {
    await TA.pustaka('jszip'); let z, p; try { z = await JSZip.loadAsync(file); p = JSON.parse(await z.file('paket.json').async('string')); } catch { throw new Error('Ini bukan berkas paket Teman Ajar-Ku.'); }
    if (p.format !== 'teman-ajarku-paket' || !Array.isArray(p.aplikasi)) throw new Error('Format paket tidak dikenal.');
    return { z, p };
  };
  const pasangPaket = async file => {
    if (!TA.bolehKelola()) throw new Error('Hanya administrator yang dapat memasang aplikasi.');
    const { z, p } = await bacaPaket(file), sama = a => TA.s.app.find(x => x.id === a.id || x.nama.toLowerCase() === String(a.nama).toLowerCase());
    const diAwan = a => !!sama(a)?.awan;
    return TA.dialog({
      judul: 'Pasang paket aplikasi', lebar: 620, isi: `<p>Pilih aplikasi yang akan dipasang. Pasang hanya paket dari sumber yang Anda percaya, karena aplikasi di dalamnya dapat membaca data di Teman Ajar-Ku.</p><div class="pilih-daftar">${p.aplikasi.map((a, i) => `<label><input type="checkbox" value="${i}" ${diAwan(a) ? 'disabled' : 'checked'}>${TA.ikon(a.ikon?.j === 'b' ? a.ikon : null)}<span><b>${esc(a.nama)}</b><small>${esc(a.kategori)}${diAwan(a) ? ' · sudah ada di katalog online' : sama(a) ? ' · sudah ada, akan diperbarui (data isian tetap)' : ''}</small></span></label>`).join('')}</div>`,
      tombol: [{ t: 'Batal' }, {
        t: 'Pasang', utama: true, aksi: async d => {
          const n = $$('input:checked', d).map(i => p.aplikasi[+i.value]); if (!n.length) { TA.kabar('Pilih paling sedikit satu aplikasi.', 'salah'); return false; }
          for (const a of n) {
            const ada = sama(a), berkas = []; let ukuran = 0;
            for (const q of a.berkas || []) { const f = z.file(`berkas/${a.id}/${q}`); if (!f) throw new Error(`Berkas ${q} hilang dari paket.`); const b = new Blob([await f.async('arraybuffer')], { type: mime(q) }); ukuran += b.size; berkas.push({ path: jalur(q), mime: mime(q), blob: b }); }
            let ikon = { j: 'b', n: TA.IKON[a.ikon?.n] ? a.ikon.n : 'layout-grid', s: 100, x: 0, y: 0, b: 'ubin', w: a.ikon?.w };
            if (a.ikonBerkas && z.file(a.ikonBerkas)) { const b = await z.file(a.ikonBerkas).async('arraybuffer'), g = await TA.aset.olah(new File([b], a.ikonBerkas, { type: mime(a.ikonBerkas) })); ikon = { ...ikon, ...a.ikon, j: 'a', id: await TA.aset.simpan(g, a.nama) }; }
            const url = a.jenis === 'url' ? TA.rapikanUrl('web', a.url) : undefined;
            if (a.jenis !== 'url' && !berkas.length) throw new Error(`${a.nama} tidak memiliki berkas.`);
            await pasang({ id: ada?.id || String(a.id).replace(/[^\w-]/g, '') || uid(), nama: String(a.nama).slice(0, 60), kategori: String(a.kategori || 'Referensi').slice(0, 40), deskripsi: String(a.deskripsi || '').slice(0, 200), ikon: ada?.ikon || ikon, jenis: a.jenis === 'url' ? 'url' : berkas.length > 1 ? 'zip' : 'berkas', url, utama: jalur(a.utama || 'index.html'), bukaDi: a.bukaDi === 'tab' ? 'tab' : 'dalam', status: TA.statusApp(a), simpanData: a.simpanData !== false, aktif: true, ukuran, dibuat: ada?.dibuat || Date.now(), diubah: Date.now(), urut: ada?.urut ?? TA.s.app.length }, { berkas });
          }
          TA.kabar(`${n.length} aplikasi terpasang.${TA.awan.aktif() ? ' Buka Kelola Katalog untuk memindahkannya ke katalog online.' : ''}`); TA.gambar();
        }
      }]
    });
  };
  const buatPaket = async apps => {
    await TA.pustaka('jszip'); const z = new JSZip(), k = [];
    for (const a of apps) {
      await TA.awan.siapkan(a); const o = { id: a.id, nama: a.nama, kategori: a.kategori, deskripsi: a.deskripsi, ikon: a.ikon, jenis: a.jenis, url: a.url, utama: a.utama, bukaDi: a.bukaDi, status: a.status, simpanData: a.simpanData, berkas: [] };
      for (const b of await TA.db.lewatIndeks('berkas', 'appId', a.id)) { o.berkas.push(b.path); z.file(`berkas/${a.id}/${b.path}`, b.blob); }
      if (a.ikon?.j === 'a') { const g = await TA.db.ambil('aset', a.ikon.id); if (g) { o.ikonBerkas = `ikon/${a.id}.${g.mime.includes('svg') ? 'svg' : 'png'}`; z.file(o.ikonBerkas, g.blob); } } k.push(o);
    }
    z.file('paket.json', JSON.stringify({ format: 'teman-ajarku-paket', versi: 1, dibuat: new Date().toISOString(), aplikasi: k }, null, 1));
    return z.generateAsync({ type: 'blob', compression: 'DEFLATE' });
  };

  const sumber = async a => {
    if (a.jenis === 'url') return { src: a.url };
    await TA.awan.siapkan(a);
    if (swSiap() && a.simpanData) return { src: `lokal/${encodeURIComponent(a.id)}/${a.utama || 'index.html'}` };
    if (a.jenis === 'zip') throw new Error('Aplikasi dengan banyak berkas hanya dapat dibuka dari alamat web (https), setelah halaman dimuat ulang satu kali.');
    const b = await TA.db.ambil('berkas', a.id + '/' + (a.utama || 'index.html')); if (!b) throw new Error('Berkas aplikasi tidak ditemukan. Pasang ulang aplikasinya.');
    const t = await b.blob.text(); /* basis about:srcdoc membuat tautan #bagian tetap berfungsi */
    return { srcdoc: /<head[^>]*>/i.test(t) ? t.replace(/<head[^>]*>/i, m => m + '<base href="about:srcdoc">') : '<base href="about:srcdoc">' + t };
  };
  return { baca, pasang, hapus, catat, sunting, pasangPaket, buatPaket, sumber, swSiap, mime };
})();

TA.bolehBuka = a => TA.bolehKelola(a) || (a.aktif !== false && TA.statusApp(a) !== 'segera');
TA.buka = id => {
  const a = TA.s.app.find(x => x.id === id); if (!a) return TA.kabar('Aplikasi tidak ditemukan.', 'salah');
  const st = TA.statusApp(a); if (!TA.bolehBuka(a)) return TA.kabar(a.aktif === false ? 'Aplikasi ini sedang dinonaktifkan.' : 'Aplikasi ini segera hadir.', 'info');
  if (st === 'pemeliharaan') TA.kabar('Aplikasi ini sedang dalam pemeliharaan, mungkin belum berjalan lancar.', 'info');
  if (a.jenis === 'url' && (a.bukaDi === 'tab' || TA.pusat.alasanTab(a.url))) { window.open(a.url, '_blank', 'noopener,noreferrer'); TA.apl.catat(a).then(() => TA.gambar()); return; }
  location.hash = '#/buka/' + id;
};
TA.kartuApp = a => `<article class="panel kapp" data-app="${esc(a.id)}"><button class="kbuka" data-buka="${esc(a.id)}">${TA.ikon(a.ikon, 'besar')}<b>${esc(a.nama)}</b><span>${esc(a.deskripsi || 'Belum ada keterangan')}</span><small>${esc(a.kategori)}${a.jenis === 'url' ? ' · perlu internet' : ''}${a.aktif === false && a.jenis !== 'url' && !a.awan ? ' · dinonaktifkan' : ''}${TA.awan.admin() && !a.awan ? ' · hanya di perangkat ini' : ''}</small>${a.jenis === 'url' || a.awan ? TA.lencanaApp(a) : ''}</button>
  <div class="kaksi"><button class="bulat-btn ${TA.s.fav.has(a.id) ? 'nyala' : ''}" data-fav="${esc(a.id)}" aria-pressed="${TA.s.fav.has(a.id)}" aria-label="Favorit: ${esc(a.nama)}">${TA.svg('heart')}</button>${TA.bolehKelola(a) ? `<button class="bulat-btn" data-lain="${esc(a.id)}" aria-label="Kelola ${esc(a.nama)}">${TA.svg('ellipsis-vertical')}</button>` : ''}</div></article>`;
TA.kosong = (ik, judul, teks, tombol = '') => `<div class="kosong">${TA.ikon({ j: 'b', n: ik }, 'besar')}<h3>${esc(judul)}</h3><p>${esc(teks)}</p>${tombol}</div>`;

TA.hal.aplikasi = {
  judul: 'Aplikasi', st: { q: '', k: '', u: 'urut' },
  html(arg) {
    if (arg !== undefined) this.st.k = arg || '';
    return `<div class="alat"><label class="cari">${TA.svg('search')}<input type="search" id="aq" placeholder="Cari nama atau keterangan" value="${esc(this.st.q)}" aria-label="Cari aplikasi"></label>
    <select id="au" aria-label="Urutkan"><option value="urut">Urutan sendiri</option><option value="nama">Nama A–Z</option><option value="baru">Terbaru dipasang</option><option value="sering">Paling sering dibuka</option></select>
    <button class="btn" id="tampil" aria-label="Ganti tampilan">${TA.svg(TA.s.pref.tampil === 'kisi' ? 'table' : 'layout-grid')}<span>${TA.s.pref.tampil === 'kisi' ? 'Daftar' : 'Kisi'}</span></button>
    ${TA.bolehKelola() ? `<button class="btn" id="paket">${TA.svg('package')}Pasang paket</button><button class="btn utama" id="tambah">${TA.svg('plus')}Tambah aplikasi</button>` : ''}</div>
    <div class="keping" role="group" aria-label="Kategori"><button data-kat="" aria-pressed="${!this.st.k}">Semua</button>${TA.kategoriAda().map(k => `<button data-kat="${esc(k)}" aria-pressed="${this.st.k === k}">${esc(k)}</button>`).join('')}</div><div id="adaftar"></div>`;
  },
  daftar() {
    const { q, k, u } = this.st, s = {}; TA.s.akt.forEach(a => s[a.appId] = (s[a.appId] || 0) + 1);
    let l = TA.s.app.filter(a => (a.aktif !== false || TA.bolehKelola(a)) && (!k || a.kategori === k) && (!q || (a.nama + ' ' + a.deskripsi).toLowerCase().includes(q.toLowerCase())));
    if (u === 'nama') l = [...l].sort((a, b) => a.nama.localeCompare(b.nama, 'id')); if (u === 'baru') l = [...l].sort((a, b) => b.dibuat - a.dibuat); if (u === 'sering') l = [...l].sort((a, b) => (s[b.id] || 0) - (s[a.id] || 0));
    $('#adaftar').className = TA.s.pref.tampil === 'kisi' ? 'kisi-app' : 'daftar-app';
    $('#adaftar').innerHTML = l.map(TA.kartuApp).join('') || (TA.s.app.length ? TA.kosong('search', 'Tidak ada yang cocok', 'Coba kata lain atau pilih kategori Semua.') : TA.kosong('package', 'Belum ada aplikasi', 'Pasang paket aplikasi yang sudah ada, atau tambahkan satu per satu dari berkas HTML.'));
  },
  pasang(r) {
    const t = this; $('#au', r).value = t.st.u; t.daftar();
    $('#aq', r).oninput = e => { t.st.q = e.target.value; t.daftar(); }; $('#au', r).onchange = e => { t.st.u = e.target.value; t.daftar(); };
    $$('[data-kat]', r).forEach(b => b.onclick = () => { t.st.k = b.dataset.kat; $$('[data-kat]', r).forEach(x => x.setAttribute('aria-pressed', x === b)); t.daftar(); });
    $('#tampil', r).onclick = async () => { await TA.simpanPref({ tampil: TA.s.pref.tampil === 'kisi' ? 'daftar' : 'kisi' }); TA.gambar(); };
    if ($('#tambah', r)) { $('#tambah', r).onclick = () => TA.apl.sunting(null, t.st.k); $('#paket', r).onclick = e => TA.sibuk(e.currentTarget, async () => { const f = await TA.pilihBerkas('.zip'); if (f) await TA.apl.pasangPaket(f); }, 'Paket belum dapat dipasang'); }
  }
};
TA.kelolaApp = id => {
  const a = TA.s.app.find(x => x.id === id); if (!a || !TA.bolehKelola(a)) return;
  const aksi = [['pencil', 'Ubah atau perbarui berkas', () => TA.apl.sunting(a)], ['arrow-up', 'Naikkan urutan', () => geser(-1)], ['arrow-down', 'Turunkan urutan', () => geser(1)], [a.aktif === false ? 'eye' : 'eye-off', a.aktif === false ? 'Aktifkan' : 'Nonaktifkan', async () => { if (a.awan) return TA.awan.ubahStatus(a, a.aktif === false ? 'aktif' : 'nonaktif'); a.aktif = a.aktif === false; a.diubah = Date.now(); await TA.db.simpan('aplikasi', a); }], ['package', 'Unduh sebagai paket', async () => TA.unduh(await TA.apl.buatPaket([a]), `Paket-${namaBerkas(a.nama)}.zip`)], ['trash-2', 'Hapus aplikasi', async () => { if (await TA.tanya('Hapus aplikasi', `${a.nama} akan dihapus dari ${a.awan ? 'katalog online, sehingga hilang di semua perangkat' : 'Teman Ajar-Ku'}. Data yang pernah diisi di dalamnya tetap ada di peramban dan muncul lagi bila aplikasi dipasang ulang.`, { ya: 'Hapus', bahaya: true })) { if (a.awan) { await TA.awan.hapus(a); return TA.kabar('Aplikasi dihapus dari katalog online.'); } await TA.apl.hapus(id); if (a.pusat) await TA.simpanSet({ pusatBuang: [...new Set([...(TA.s.set.pusatBuang || []), a.pusat])] }); TA.kabar('Aplikasi dihapus.'); } }]];
  const geser = async n => { const l = TA.s.app, i = l.indexOf(a), j = i + n; if (j < 0 || j >= l.length) return; [l[i], l[j]] = [l[j], l[i]]; l.forEach((x, k) => x.urut = k); if (!a.awan) return TA.db.simpan('aplikasi', l); try { await TA.awan.simpanUrutan(l); } catch (e) { TA.s.app = TA.urut((await TA.db.semua('aplikasi')).filter(x => !x.hilang)); throw e; } };
  TA.dialog({ judul: a.nama, lebar: 420, isi: `<div class="aksi-daftar">${aksi.map(([k, t], i) => `<button type="button" data-n="${i}" class="${k === 'trash-2' ? 'merah' : ''}">${TA.svg(k)}${t}</button>`).join('')}</div>`, siap: (d, tutup) => $$('[data-n]', d).forEach(b => b.onclick = () => { tutup(); TA.sibuk(null, async () => { await aksi[+b.dataset.n][2](); TA.gambar(); }); }) });
};
TA.hal.favorit = { judul: 'Favorit', html: () => { const l = TA.appAktif().filter(a => TA.s.fav.has(a.id)); return `<div class="kisi-app">${l.map(TA.kartuApp).join('') || TA.kosong('heart', 'Belum ada favorit', 'Ketuk ikon hati pada kartu aplikasi agar muncul di sini.', '<a class="btn utama" href="#/aplikasi">Lihat aplikasi</a>')}</div>`; } };
TA.hal.buka = {
  penuh: true, judul: id => TA.s.app.find(a => a.id === id)?.nama || 'Aplikasi',
  html(id) {
    const a = TA.s.app.find(x => x.id === id); if (!a || !TA.bolehBuka(a)) return TA.kosong('package', a ? 'Aplikasi belum tersedia' : 'Aplikasi tidak ditemukan', a ? 'Administrator belum mengaktifkannya.' : 'Mungkin sudah dihapus.', '<a class="btn utama" href="#/aplikasi">Ke daftar aplikasi</a>');
    const kembali = a.jenis === 'url' || a.awan ? 'pusat' : 'aplikasi';
    return `<div class="bingkai"><div class="bingkai-atas"><a class="bulat-btn" href="#/${kembali}" aria-label="Kembali ke daftar aplikasi">${TA.svg('arrow-left')}</a>${TA.ikon(a.ikon, 'kecil')}<b>${esc(a.nama)}</b><span class="isi"></span>
      <button class="bulat-btn ${TA.s.fav.has(id) ? 'nyala' : ''}" data-fav="${esc(id)}" aria-label="Favorit" aria-pressed="${TA.s.fav.has(id)}">${TA.svg('heart')}</button><button class="bulat-btn" id="bu" aria-label="Muat ulang">${TA.svg('refresh-cw')}</button><button class="bulat-btn" id="bt" aria-label="Buka di tab baru">${TA.svg('external-link')}</button><button class="bulat-btn" id="bp" aria-label="Layar penuh">${TA.svg('maximize')}</button></div>
      ${a.jenis !== 'url' && !a.simpanData ? '<p class="pita">Mode terisolasi: isian di aplikasi ini tidak disimpan.</p>' : ''}${a.jenis === 'url' ? `<div class="pita-tab"><span>Halaman kosong atau menolak tampil?</span><button class="btn kecil utama" id="btb">${TA.svg('external-link')}Buka di tab baru</button>${TA.bolehKelola(a) && a.bukaDi !== 'tab' ? '<button class="btn kecil" id="bts">Selalu tab baru</button>' : ''}</div>` : ''}<div class="bingkai-isi"><div class="memuat-app" role="status">Membuka ${esc(a.nama)}…</div></div></div>`;
  },
  pasang(r, id) {
    const a = TA.s.app.find(x => x.id === id); if (!a || !TA.bolehBuka(a)) return; const w = $('.bingkai-isi', r);
    const muat = async () => {
      try {
        const alasan = a.jenis === 'url' && TA.pusat.alasanTab(a.url); if (alasan) { w.innerHTML = TA.kosong('external-link', 'Buka di tab baru', alasan); return; }
        if (TA.awan.perluUnduh(a) && $('.memuat-app', w)) $('.memuat-app', w).textContent = `Mengunduh ${a.nama}…`;
        const s = await TA.apl.sumber(a), f = document.createElement('iframe'); f.title = a.nama; f.allow = 'fullscreen; clipboard-write; camera; microphone; geolocation';
        if (a.jenis === 'url') { f.sandbox = 'allow-scripts allow-same-origin allow-forms allow-popups allow-popups-to-escape-sandbox allow-modals allow-downloads'; f.referrerPolicy = 'no-referrer'; } else if (!a.simpanData) f.sandbox = 'allow-scripts allow-forms allow-modals allow-downloads allow-popups';
        f.onload = () => $('.memuat-app', w)?.remove(); $$('iframe', w).forEach(x => x.remove()); s.src ? f.src = s.src : f.srcdoc = s.srcdoc; w.append(f);
      } catch (e) { w.innerHTML = TA.kosong('triangle-alert', 'Aplikasi belum dapat dibuka', e.message); }
    };
    if ($('#btb', r)) $('#btb', r).onclick = () => window.open(a.url, '_blank', 'noopener,noreferrer');
    if ($('#bts', r)) $('#bts', r).onclick = e => TA.sibuk(e.currentTarget, async () => { if (a.awan) await TA.awan.ubahCara(a, 'tab'); else { a.bukaDi = 'tab'; a.diubah = Date.now(); await TA.db.simpan('aplikasi', a); } $('#bts', r)?.remove(); TA.kabar(`${a.nama} selanjutnya dibuka di tab baru.`); });
    muat(); TA.apl.catat(a).catch(TA.galat); $('#bu', r).onclick = muat;
    $('#bp', r).onclick = () => { const e = $('.bingkai', r); document.fullscreenElement ? document.exitFullscreen() : (e.requestFullscreen?.() || Promise.reject()).catch(() => TA.kabar('Layar penuh tidak didukung di perangkat ini.', 'info')); };
    $('#bt', r).onclick = async () => { const s = await TA.apl.sumber(a).catch(TA.galat); if (!s) return; if (s.src) window.open(s.src, '_blank', a.jenis === 'url' ? 'noopener' : ''); else TA.kabar('Buka di tab baru tersedia bila Teman Ajar-Ku dibuka dari alamat web (https).', 'info'); };
  }
};
