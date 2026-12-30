/* inti.js — fungsi bantu umum yang dipakai semua modul */
const TA = window.TA = { VERSI: '1.4.0', hal: {}, s: {} };
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
/* Semua teks milik pengguna wajib lewat esc() sebelum masuk ke HTML. */
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
const dua = n => String(n).padStart(2, '0');
const BULAN = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
const HARI = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
const isoTgl = (d = new Date()) => `${d.getFullYear()}-${dua(d.getMonth() + 1)}-${dua(d.getDate())}`;
const dariIso = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
const tglPanjang = d => `${d.getDate()} ${BULAN[d.getMonth()]} ${d.getFullYear()}`;
const tglTeks = s => s ? tglPanjang(dariIso(s)) : '';
const jamTeks = d => `${dua(d.getHours())}.${dua(d.getMinutes())}`;
const ukuranTeks = b => b < 1024 ? b + ' B' : b < 1048576 ? (b / 1024).toFixed(0) + ' KB' : (b / 1048576).toFixed(1).replace('.', ',') + ' MB';
const namaBerkas = s => String(s).normalize('NFKD').replace(/[^\w\- ]+/g, '').trim().replace(/\s+/g, '-').slice(0, 60) || 'berkas';
const salin = o => structuredClone(o);

TA.zona = () => ({ '-420': 'WIB', '-480': 'WITA', '-540': 'WIT' }[new Date().getTimezoneOffset()] || '');
TA.hijriah = d => {
  try {
    const p = new Intl.DateTimeFormat('id-ID-u-ca-islamic-umalqura', { day: 'numeric', month: 'long', year: 'numeric' }).formatToParts(d);
    const a = t => (p.find(x => x.type === t) || {}).value || '';
    return `${a('day')} ${a('month')} ${a('year')} H`;
  } catch { return ''; }
};

/* ---------- Ikon ---------- */
TA.svg = (n, k = '') => `<svg class="ik ${k}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${(TA.IKON[n] || TA.IKON['layout-grid'])[1]}</svg>`;
/* Objek ikon: {j:'b',n:nama Lucide,w:warna} atau {j:'a',id:aset}; plus s=skala, x/y=geser, b=bingkai */
TA.ikon = (ik, kelas = '') => {
  ik = ik || { j: 'b', n: 'layout-grid' };
  const g = `style="transform:translate(${+ik.x || 0}%,${+ik.y || 0}%) scale(${(+ik.s || 100) / 100})${ik.j !== 'a' && /^#[0-9a-f]{6}$/i.test(ik.w || '') ? `;color:${ik.w}` : ''}"`;
  const url = ik.j === 'a' && TA.aset.url(ik.id);
  const isi = url ? `<img src="${url}" alt="" ${g}>` : `<span class="gl" ${g}>${TA.svg(ik.j === 'a' ? 'image' : ik.n)}</span>`;
  return `<span class="ikon ${ik.b === 'bulat' ? 'bulat' : ik.b === 'polos' ? 'polos' : 'ubin'} ${url ? 'gbr' : ''} ${kelas}">${isi}</span>`;
};

/* ---------- Pemberitahuan singkat ---------- */
TA.kabar = (teks, jenis = 'ok') => {
  const w = $('#kabar'), e = document.createElement('div');
  e.className = 'kabar ' + jenis; e.setAttribute('role', jenis === 'salah' ? 'alert' : 'status');
  e.innerHTML = TA.svg(jenis === 'salah' ? 'triangle-alert' : jenis === 'info' ? 'info' : 'circle-check') + `<span>${esc(teks)}</span>`;
  try { if (w.matches(':popover-open')) w.hidePopover(); w.showPopover(); } catch { }
  w.append(e); setTimeout(() => { e.remove(); if (!w.children.length) try { w.hidePopover(); } catch { } }, jenis === 'salah' ? 7000 : 3600);
};
TA.galat = (e, awal = 'Terjadi kendala') => {
  console.error(e);
  const m = e && e.name === 'QuotaExceededError' ? 'Ruang penyimpanan perangkat penuh. Unduh cadangan, lalu hapus aplikasi atau berkas yang tidak dipakai.' : (e && e.message) || String(e);
  TA.kabar(`${awal}: ${m}`, 'salah');
};
/* Menjalankan tugas async pada tombol: tombol terkunci dan bertanda memuat. */
TA.sibuk = async (btn, fn, awal) => {
  if (btn) { if (btn.dataset.sibuk) return; btn.dataset.sibuk = 1; btn.disabled = true; btn.classList.add('memuat'); }
  try { return await fn(); } catch (e) { TA.galat(e, awal); } finally { if (btn) { delete btn.dataset.sibuk; btn.disabled = false; btn.classList.remove('memuat'); } }
};

/* ---------- Dialog (elemen <dialog> bawaan: fokus terkunci dan Esc berfungsi) ---------- */
TA.dialog = ({ judul, isi, tombol = [], lebar = 520, siap }) => new Promise(res => {
  const d = document.createElement('dialog'); d.className = 'dlg'; d.style.maxWidth = `min(${lebar}px, calc(100vw - 20px))`;
  const jd = 'j' + uid(); d.setAttribute('aria-labelledby', jd);
  d.innerHTML = `<form method="dialog" novalidate><header><h2 id="${jd}">${esc(judul)}</h2><button type="button" class="bulat-btn" data-tutup aria-label="Tutup">${TA.svg('x')}</button></header><div class="dlg-isi">${isi}</div>${tombol.length ? `<footer>${tombol.map((t, i) => `<button type="${t.utama ? 'submit' : 'button'}" class="btn ${t.kelas || (t.utama ? 'utama' : '')}" data-i="${i}">${t.ikon ? TA.svg(t.ikon) : ''}${esc(t.t)}</button>`).join('')}</footer>` : ''}</form>`;
  document.body.append(d);
  let hasil; const tutup = v => { hasil = v; d.close(); };
  d.addEventListener('close', () => { d.remove(); res(hasil); });
  d.addEventListener('click', e => { if (e.target.closest('[data-tutup]')) tutup(); });
  const jalan = async i => { const t = tombol[i], b = $(`footer [data-i="${i}"]`, d); if (!t.aksi) return tutup(t.nilai); await TA.sibuk(b, async () => { const v = await t.aksi(d); if (v !== false) tutup(v); }); };
  $('form', d).addEventListener('submit', e => { e.preventDefault(); const i = tombol.findIndex(t => t.utama); if (i >= 0) jalan(i); });
  $$('footer button[type=button]', d).forEach(b => b.onclick = () => jalan(+b.dataset.i));
  d.showModal(); siap && siap(d, tutup);
});
TA.tanya = (judul, pesan, { ya = 'Ya, lanjutkan', bahaya = false } = {}) =>
  TA.dialog({ judul, isi: `<p>${esc(pesan)}</p>`, lebar: 440, tombol: [{ t: 'Batal', nilai: false }, { t: ya, nilai: true, utama: true, kelas: bahaya ? 'bahaya' : 'utama' }] }).then(Boolean);

/* ---------- Pembuat formulir ----------
   f: [{n,l,t,opsi,p(etunjuk),wajib,maks,min,cek(fn)}]; mengembalikan {html, pasang(root), baca()} */
TA.form = (f, nilai = {}) => {
  const id = 'f' + uid().slice(-5), v = { ...nilai }; let akar;
  const satu = x => {
    const i = `${id}-${x.n}`, a = `id="${i}" name="${x.n}" ${x.wajib ? 'aria-required="true"' : ''} aria-describedby="${i}-b"`, val = v[x.n] ?? '';
    if (x.t === 'judul') return `<h3 class="lebar">${esc(x.l)}</h3>`;
    if (x.t === 'html') return `<div class="lebar">${x.html}</div>`;
    if (x.t === 'cek') return `<label class="saklar ${x.lebar ? 'lebar' : ''}"><input type="checkbox" ${a} ${val ? 'checked' : ''}><i></i><span><b>${esc(x.l)}</b>${x.p ? `<small>${esc(x.p)}</small>` : ''}</span></label>`;
    let el;
    if (x.t === 'pilih') el = `<select ${a}>${x.opsi.map(([k, l]) => `<option value="${esc(k)}" ${String(k) === String(val) ? 'selected' : ''}>${esc(l)}</option>`).join('')}</select>`;
    else if (x.t === 'panjang') el = `<textarea ${a} rows="${x.baris || 3}" maxlength="${x.maks || 5000}" placeholder="${esc(x.contoh)}">${esc(val)}</textarea>`;
    else if (x.t === 'banyak') el = `<div class="banyak" id="${i}" role="group" aria-label="${esc(x.l)}">${x.opsi.map(([k, l]) => `<label><input type="checkbox" value="${esc(k)}" ${(val || []).includes(k) ? 'checked' : ''}><span>${esc(l)}</span></label>`).join('')}</div>`;
    else if (x.t === 'ikon') el = `<div class="pilih-ikon" id="${i}"><span class="pv">${TA.ikon(val)}</span><button type="button" class="btn kecil" data-ikon="${x.n}">${TA.svg('image')}Pilih atau unggah ikon</button></div>`;
    else if (x.t === 'geser') el = `<div class="geser"><input type="range" ${a} min="${x.min}" max="${x.maks}" value="${esc(val)}"><output>${esc(val)}</output></div>`;
    else el = `<input type="${x.t || 'text'}" ${a} value="${esc(val)}" maxlength="${x.maks || 300}" placeholder="${esc(x.contoh)}" ${x.t === 'password' ? 'autocomplete="new-password"' : 'autocomplete="off"'}>`;
    const lbl = ['banyak', 'ikon'].includes(x.t) ? `<span class="lbl">${esc(x.l)}</span>` : `<label class="lbl" for="${i}">${esc(x.l)}${x.wajib ? ' <em>wajib</em>' : ''}</label>`;
    return `<div class="isian ${x.lebar || x.t === 'panjang' || x.t === 'banyak' ? 'lebar' : ''}" data-k="${x.n}">${lbl}${el}<small id="${i}-b" class="bantu">${esc(x.p)}</small></div>`;
  };
  const salah = (n, m) => { const w = $(`[data-k="${n}"]`, akar); if (!w) return; w.classList.toggle('keliru', !!m); const b = $('.bantu', w); b.textContent = m || (f.find(x => x.n === n).p || ''); const e = $('input,select,textarea', w); if (e) e.setAttribute('aria-invalid', m ? 'true' : 'false'); };
  return {
    html: `<div class="form">${f.map(satu).join('')}</div>`, v, salah,
    pasang(r) {
      akar = r;
      r.addEventListener('click', async e => { const b = e.target.closest('[data-ikon]'); if (!b) return; const n = b.dataset.ikon, h = await TA.aset.pilihIkon(v[n]); if (h) { v[n] = h; $('.pv', b.parentElement).innerHTML = TA.ikon(h); r.dispatchEvent(new Event('input', { bubbles: true })); } });
      r.addEventListener('input', e => { if (e.target.type === 'range') e.target.nextElementSibling.textContent = e.target.value; });
    },
    baca() { /* null bila ada isian keliru */
      let baik = true, awal;
      for (const x of f) {
        if (['judul', 'html', 'ikon'].includes(x.t)) continue;
        const e = document.getElementById(`${id}-${x.n}`); let h;
        if (x.t === 'cek') h = e.checked; else if (x.t === 'banyak') h = $$('input:checked', e).map(i => i.value); else if (x.t === 'geser' || x.t === 'number') h = +e.value; else h = x.t === 'password' ? e.value : e.value.trim();
        v[x.n] = h;
        const m = x.wajib && (h === '' || h == null) ? `${x.l} perlu diisi.` : x.cek ? x.cek(h, v) : '';
        if (x.t !== 'cek') salah(x.n, m); if (m) { baik = false; awal ??= e; }
      }
      if (awal) awal.focus(); return baik ? v : null;
    }
  };
};
/* Formulir di dalam dialog; simpan(v, form) boleh mengembalikan false agar dialog tetap terbuka. */
TA.dialogForm = (judul, f, nilai, simpan, { lebar = 620, ya = 'Simpan', siap } = {}) => {
  const F = TA.form(f, nilai);
  return TA.dialog({ judul, isi: F.html, lebar, siap: d => { F.pasang(d); siap && siap(d, F); }, tombol: [{ t: 'Batal' }, { t: ya, utama: true, aksi: async d => { const v = F.baca(); if (!v) return false; const h = await simpan(v, F, d); return h === undefined ? true : h; } }] });
};
TA.pilihBerkas = (accept, banyak = false) => new Promise(res => {
  const i = document.createElement('input'); i.type = 'file'; i.accept = accept; i.multiple = banyak; i.style.display = 'none'; i.className = 'berkas-masuk'; document.body.append(i);
  i.onchange = () => { const f = [...i.files]; i.remove(); res(banyak ? f : f[0]); }; i.oncancel = () => { i.remove(); res(banyak ? [] : null); }; i.click();
});
TA.unduh = (blob, nama) => { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = nama; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 60000); };
/* Pustaka besar hanya dimuat saat dibutuhkan, dari berkas lokal (bukan CDN). */
const _muat = {};
TA.pustaka = n => _muat[n] ||= new Promise((ok, no) => {
  const t = document.getElementById('lib-' + n), s = document.createElement('script');
  if (t) { s.textContent = t.textContent; document.head.append(s); return ok(); } /* versi satu berkas */
  s.src = `vendor/${n}.js`; s.onload = ok; s.onerror = () => { delete _muat[n]; no(new Error('Pustaka ' + n + ' gagal dimuat')); }; document.head.append(s);
});
