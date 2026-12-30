/* aset.js — gambar logo dan ikon kustom, disimpan sebagai Blob di IndexedDB */
TA.aset = (() => {
  const urls = new Map(); const MAKS = 3 * 1048576;
  const muat = async () => { urls.forEach(u => URL.revokeObjectURL(u)); urls.clear(); (await TA.db.semua('aset')).forEach(a => urls.set(a.id, URL.createObjectURL(a.blob))); };
  const bersihSvg = teks => {
    const b = DOMPurify.sanitize(teks, { USE_PROFILES: { svg: true, svgFilters: true }, FORBID_TAGS: ['script', 'foreignObject', 'a', 'style'], FORBID_ATTR: ['style'] });
    const d = new DOMParser().parseFromString(b, 'image/svg+xml'), e = d.documentElement;
    if (e.nodeName !== 'svg' || d.querySelector('parsererror')) throw new Error('Berkas SVG tidak sah.');
    [e, ...e.querySelectorAll('*')].forEach(n => [...n.attributes].forEach(a => { if (/href$/i.test(a.name) && !/^(#|data:image\/(png|jpeg|webp))/i.test(a.value) || /url\(\s*['"]?(?!#)/i.test(a.value)) n.removeAttribute(a.name); }));
    if (!e.getAttribute('xmlns')) e.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
    if (!e.getAttribute('viewBox') && e.getAttribute('width')) e.setAttribute('viewBox', `0 0 ${parseFloat(e.getAttribute('width'))} ${parseFloat(e.getAttribute('height'))}`);
    e.setAttribute('width', 256); e.setAttribute('height', 256);
    return new XMLSerializer().serializeToString(e);
  };
  /* Memeriksa isi berkas (bukan hanya ekstensi), membersihkan SVG, dan mengecilkan gambar besar. */
  const olah = async (file, maks = 320, { batas = MAKS, tipe = 'image/png' } = {}) => {
    if (file.size > batas) throw new Error(`Ukuran gambar melebihi ${Math.round(batas / 1048576)} MB.`);
    const h = new Uint8Array(await file.slice(0, 12).arrayBuffer()), t = String.fromCharCode(...h);
    const jenis = h[0] === 0x89 && t.slice(1, 4) === 'PNG' ? 'png' : h[0] === 0xFF && h[1] === 0xD8 ? 'jpeg' : t.startsWith('RIFF') && t.slice(8, 12) === 'WEBP' ? 'webp' : null;
    if (!jenis) {
      if (/svg/i.test(file.type) || /\.svg$/i.test(file.name)) return new Blob([bersihSvg(await file.text())], { type: 'image/svg+xml' });
      throw new Error('Gunakan gambar PNG, JPG, WEBP, atau SVG.');
    }
    let g; try { g = await createImageBitmap(file); } catch { throw new Error('Gambar rusak atau tidak dapat dibaca.'); }
    const k = Math.min(1, maks / Math.max(g.width, g.height)), c = document.createElement('canvas');
    c.width = Math.max(1, Math.round(g.width * k)); c.height = Math.max(1, Math.round(g.height * k));
    const x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(g, 0, 0, c.width, c.height);
    return new Promise(ok => c.toBlob(ok, tipe, .86));
  };
  const simpan = async (blob, nama) => { const id = uid(); await TA.db.simpan('aset', { id, nama, mime: blob.type, blob }); urls.set(id, URL.createObjectURL(blob)); return id; };
  /* Aset yang tidak lagi dirujuk data mana pun dibuang agar penyimpanan hemat. */
  const rapikan = async () => {
    const rujuk = JSON.stringify([TA.s.set, TA.s.menu, TA.s.app, TA.s.hilang, TA.s.tautan]);
    const buang = [...urls.keys()].filter(k => !rujuk.includes(`"${k}"`));
    if (buang.length) { await TA.db.hapus('aset', buang); buang.forEach(k => { URL.revokeObjectURL(urls.get(k)); urls.delete(k); }); }
  };
  const keDataUrl = async id => { const a = await TA.db.ambil('aset', id); if (!a) return null;
    const im = new Image(); im.src = urls.get(id); await im.decode(); const c = document.createElement('canvas'); c.width = im.naturalWidth || 256; c.height = im.naturalHeight || 256; c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); return { url: c.toDataURL('image/png'), w: c.width, h: c.height }; };

  const pilihIkon = awal => {
    let v = { s: 100, x: 0, y: 0, b: 'ubin', ...(awal || { j: 'b', n: 'layout-grid' }) };
    const bawaan = v.j === 'b' ? { ...v } : { j: 'b', n: 'layout-grid', s: 100, x: 0, y: 0, b: 'ubin' };
    const isi = `<div class="ik-atur"><div class="ik-pv" aria-label="Pratinjau pada semua tema">${TA.TEMA.map(t => `<div class="pv-tema" data-tema="${t.id}"><span class="pv"></span></div>`).join('')}</div>
      <div class="ik-ctl">${[['s', 'Ukuran', 50, 170], ['x', 'Geser mendatar', -40, 40], ['y', 'Geser tegak', -40, 40]].map(([n, l, a, b]) => `<label class="lbl">${l}<div class="geser"><input type="range" data-g="${n}" min="${a}" max="${b}" value="${v[n]}"><output>${v[n]}</output></div></label>`).join('')}
      <label class="lbl">Bingkai<select data-g="b"><option value="ubin">Ubin</option><option value="bulat">Bulat</option><option value="polos">Tanpa bingkai</option></select></label>
      <label class="lbl warna">Warna ikon bawaan<span class="baris"><input type="color" data-g="w" value="${v.w || '#2f7f86'}"><button type="button" class="btn kecil" data-w0>Ikuti tema</button></span></label></div></div>
      <div class="baris rapat"><button type="button" class="btn" data-unggah>${TA.svg('upload')}Unggah gambar</button><button type="button" class="btn" data-bawaan>${TA.svg('rotate-ccw')}Kembali ke ikon bawaan</button></div>
      <p class="bantu">PNG, JPG, WEBP, atau SVG, paling besar 3 MB. Warna hanya berlaku untuk ikon bawaan.</p>
      <label class="lbl">Cari ikon bawaan<input type="search" data-cari placeholder="Misalnya: jurnal, nilai, bola"></label><div class="ik-kisi" role="listbox" aria-label="Ikon bawaan"></div>`;
    return TA.dialog({
      judul: 'Atur ikon', isi, lebar: 680, tombol: [{ t: 'Batal' }, { t: 'Pakai ikon ini', utama: true, aksi: () => v }], siap: d => {
        const pv = () => { $$('.pv', d).forEach(p => p.innerHTML = TA.ikon(v)); $('.warna', d).hidden = v.j === 'a'; $$('.ik-kisi button', d).forEach(b => b.setAttribute('aria-selected', v.j === 'b' && b.dataset.n === v.n)); };
        const kisi = q => { $('.ik-kisi', d).innerHTML = Object.entries(TA.IKON).filter(([n, [l]]) => !q || (n + ' ' + l).toLowerCase().includes(q)).map(([n, [l]]) => `<button type="button" role="option" data-n="${n}" title="${esc(l)}" aria-label="${esc(l)}">${TA.svg(n)}</button>`).join('') || '<p class="bantu">Tidak ada ikon yang cocok.</p>'; pv(); };
        $('[data-g=b]', d).value = v.b; kisi('');
        d.addEventListener('input', e => { const t = e.target; if (t.dataset.cari !== undefined) return kisi(t.value.toLowerCase().trim()); const g = t.dataset.g; if (!g) return; v = { ...v, [g]: t.type === 'range' ? +t.value : t.value }; if (t.type === 'range') t.nextElementSibling.textContent = t.value; pv(); });
        d.addEventListener('click', async e => {
          const n = e.target.closest('[data-n]'); if (n) { v = { ...v, j: 'b', n: n.dataset.n }; delete v.id; return pv(); }
          if (e.target.closest('[data-w0]')) { delete v.w; return pv(); }
          if (e.target.closest('[data-bawaan]')) { v = { ...bawaan }; $$('input[type=range]', d).forEach(i => { i.value = v[i.dataset.g]; i.nextElementSibling.textContent = i.value; }); $('[data-g=b]', d).value = v.b; return pv(); }
          if (e.target.closest('[data-unggah]')) { const f = await TA.pilihBerkas('.png,.jpg,.jpeg,.webp,.svg'); if (f) try { v = { ...v, j: 'a', id: await simpan(await olah(f), f.name) }; pv(); } catch (x) { TA.galat(x, 'Ikon belum dapat dipakai'); } }
        });
      }
    });
  };
  return { muat, olah, simpan, rapikan, keDataUrl, pilihIkon, bersihSvg, url: id => urls.get(id) };
})();
