/* app.js — kerangka tampilan, navigasi, dan proses mulai */
TA.tujuan = m => ({ halaman: '#/' + m.tujuan.nilai, kategori: '#/aplikasi/' + encodeURIComponent(m.tujuan.nilai), aplikasi: '#/buka/' + m.tujuan.nilai, url: m.tujuan.nilai, teks: '#/teks/' + m.id }[m.tujuan.jenis] || '');
TA.menuTampil = () => TA.s.menu.filter(m => m.aktif && m.peran.includes(TA.s.aku.peran) && !(m.tujuan.nilai === 'beranda' && m.tujuan.jenis === 'halaman' && !TA.s.set.dashboard) && !(m.tujuan.jenis === 'aplikasi' && !TA.s.app.some(a => a.id === m.tujuan.nilai)));
TA.rute = () => { let h = location.hash; const awal = TA.s.set.dashboard ? TA.s.set.halamanAwal : TA.s.set.halamanAwal === '#/beranda' ? '#/aplikasi' : TA.s.set.halamanAwal; if (!h || h === '#' || h === '#/' || (h === '#/beranda' && !TA.s.set.dashboard)) h = awal; const [, n, ...a] = h.split('/'); let arg; try { arg = a.length ? decodeURIComponent(a.join('/')) : undefined; } catch { } return TA.hal[n] && n !== 'masuk' ? { n, arg, h } : { n: 'aplikasi', h: '#/aplikasi' }; };
let terbuka = new Set(), ruteLalu = '';
TA.sisi = r => {
  const M = TA.menuTampil(), kini = decodeURIComponent(r.h), cocok = m => decodeURIComponent(TA.tujuan(m)) === kini || (m.tujuan.jenis === 'halaman' && r.n === m.tujuan.nilai && (r.n !== 'aplikasi' || !r.arg));
  const a = (m, k = '') => { const t = TA.tujuan(m), l = m.tujuan.jenis === 'url'; return `<a href="${esc(t)}" class="${k}" ${l ? 'target="_blank" rel="noopener noreferrer"' : ''} ${cocok(m) ? 'aria-current="page"' : ''} title="${esc(m.label)}">${TA.ikon(m.ikon)}<span>${esc(m.label)}</span></a>`; };
  return `<div class="merek">${TA.logo()}<b>${esc(TA.s.set.namaApp)}</b></div><nav aria-label="Menu utama">${M.filter(m => !m.induk).map(m => {
    const s = M.filter(x => x.induk === m.id), buka = terbuka.has(m.id) || s.some(cocok); if (!s.length) return m.tujuan.jenis === 'grup' ? '' : a(m);
    return `<div class="grup">${m.tujuan.jenis === 'grup' ? `<button class="gjudul" data-grup="${m.id}">${TA.ikon(m.ikon)}<span>${esc(m.label)}</span></button>` : a(m)}<button class="lipat" data-grup="${m.id}" aria-expanded="${buka}" aria-label="Submenu ${esc(m.label)}">${TA.svg('chevron-down')}</button><div class="anak" ${buka ? '' : 'hidden'}>${s.map(x => a(x, 'sub')).join('')}</div></div>`;
  }).join('')}</nav>${TA.s.tautan.some(t => t.aktif && t.posisi.includes('sidebar')) ? `<div class="sisi-taut">${TA.tautanHtml('sidebar')}</div>` : ''}${TA.akun.admin() ? `<div class="sisi-kartu">${TA.ikon({ j: 'b', n: 'shield-check', b: 'polos' })}<b>Jaga Data Anda</b><small>${TA.s.set.cadanganTerakhir ? 'Cadangan terakhir ' + TA.sejak(TA.s.set.cadanganTerakhir) : 'Belum pernah dicadangkan'}</small><button class="btn utama kecil" id="sc">Cadangkan</button></div>` : ''}`;
};
TA.kaki = () => { const k = TA.s.set.kredit, t = TA.tautanHtml('footer'); return (t ? `<div class="kaki-taut">${t}</div>` : '') + (k.tampil ? `<div class="kredit"><span>Designed &amp; Developed by ${esc(TA.PEMBUAT)}</span><span>Powered by ${esc(k.aplikasi || TA.s.set.namaApp)}</span><span>Version ${esc(k.versi || TA.VERSI)}</span></div>` : ''); };
TA.lonceng = () => { const n = TA.perluDiingat().length, b = $('#lc'); if (b) { $('i', b).textContent = n; $('i', b).hidden = !n; b.setAttribute('aria-label', `Pengingat, ${n} hal`); } };
TA.gambar = () => {
  const s = TA.s.set, app = $('#app'); document.title = s.namaApp;
  const fv = TA.aset.url(s.favicon) || TA.aset.url(s.logo); $('#fv').href = fv || $('#fv').dataset.asal;
  if (!TA.s.aku) { document.body.className = 'di-masuk'; app.innerHTML = TA.hal.masuk.html(); TA.hal.masuk.pasang(app); return; }
  const r = TA.rute(), H = TA.hal[r.n], jd = typeof H.judul === 'function' ? H.judul(r.arg) : H.judul, sama = ruteLalu === r.h, gulir = sama ? $('#isi')?.scrollTop : 0;
  if (r.n === 'buka' && sama && $('.bingkai iframe')) { TA.lonceng(); return; } /* jangan memuat ulang aplikasi yang sedang dibuka */
  document.body.className = (H.penuh ? 'mode-app ' : '') + (TA.s.pref.ciut ? 'ciut' : '');
  app.innerHTML = `<a class="lewati" href="#isi">Langsung ke isi</a><aside class="sisi" id="sisi">${TA.sisi(r)}</aside><div class="tirai" id="tirai"></div><div class="badan"><header class="atas"><button class="bulat-btn" id="bm" aria-label="Buka atau tutup menu" aria-controls="sisi">${TA.svg('menu')}</button><h1>${esc(jd)}</h1><div class="cari-global"><label class="cari">${TA.svg('search')}<input type="search" id="gq" placeholder="Cari aplikasi, catatan…" aria-label="Cari di seluruh aplikasi" autocomplete="off"></label><div class="hasil" id="gh" hidden></div></div><div class="atas-taut">${TA.tautanHtml('header', 'bulat-btn')}</div>${TA.awan.aktif() ? (t => `<a class="awan-st ${t.k}" id="aw" href="#/pusat" aria-label="Katalog: ${t.t}">${TA.svg(t.ik)}<span>${t.t}</span></a>`)(TA.awan.tanda()) : ''}<button class="bulat-btn besar" id="lc">${TA.svg('bell')}<i hidden></i></button><button class="bulat-btn besar profil" id="pf" aria-label="Profil dan akun">${TA.svg('user')}</button></header><main id="isi" tabindex="-1"><div class="hal hal-${r.n}">${H.html(r.arg)}</div>${H.penuh ? '' : `<footer class="kaki">${TA.kaki()}</footer>`}</main></div>`;
  H.pasang && H.pasang($('.hal'), r.arg); TA.lonceng(); ruteLalu = r.h; if (gulir) $('#isi').scrollTop = gulir;
};
TA.mulaiSesi = async () => { await TA.muatAku(); TA.pakaiTema(); TA.akunAtur?.(); TA.gambar(); };
const cariGlobal = q => {
  q = q.toLowerCase().trim(); const h = $('#gh'); if (!q) { h.hidden = true; return; } const ada = t => String(t || '').toLowerCase().includes(q), r = [];
  TA.appAktif().filter(a => ada(a.nama) || ada(a.deskripsi) || ada(a.kategori)).slice(0, 6).forEach(a => r.push(`<button data-buka="${esc(a.id)}">${TA.ikon(a.ikon, 'kecil')}<span>${esc(a.nama)}<small>Aplikasi</small></span></button>`));
  TA.menuTampil().filter(m => m.tujuan.jenis !== 'grup' && ada(m.label)).slice(0, 4).forEach(m => r.push(`<a href="${esc(TA.tujuan(m))}" ${m.tujuan.jenis === 'url' ? 'target="_blank" rel="noopener noreferrer"' : ''}>${TA.ikon(m.ikon, 'kecil')}<span>${esc(m.label)}<small>Menu</small></span></a>`));
  TA.s.cat.filter(c => ada(c.judul) || ada(c.isi)).slice(0, 5).forEach(c => r.push(`<button data-cat="${esc(c.id)}">${TA.ikon({ j: 'b', n: TA.JENIS_CAT[c.jenis][1] }, 'kecil')}<span>${esc(c.judul)}<small>${TA.JENIS_CAT[c.jenis][0]}</small></span></button>`));
  TA.s.tautan.filter(t => t.aktif && ada(t.label)).slice(0, 3).forEach(t => r.push(`<a href="${esc(t.url)}" target="_blank" rel="noopener noreferrer">${TA.ikon(t.ikon, 'kecil')}<span>${esc(t.label)}<small>Tautan</small></span></a>`));
  h.innerHTML = r.join('') || '<p class="bantu">Tidak ditemukan.</p>'; h.hidden = false;
};
const panelKecil = (judul, isi, siap) => TA.dialog({ judul, isi, lebar: 420, siap });
document.addEventListener('click', e => {
  const t = e.target.closest('button,a'), x = t?.dataset || {};
  if (!e.target.closest('.cari-global')) { const h = $('#gh'); if (h) h.hidden = true; }
  if (e.target.id === 'tirai') return document.body.classList.remove('sisi-buka'); if (!t) return;
  if (t.closest('.sisi') && t.matches('a')) document.body.classList.remove('sisi-buka');
  if (t.classList.contains('lewati')) { e.preventDefault(); return $('#isi').focus(); }
  if (x.awanUlang !== undefined) TA.sibuk(t, () => TA.awan.selaras(true)); else if (x.buka) { TA.buka(x.buka); } else if (x.fav) TA.sibuk(null, async () => { const n = await TA.alihFavorit(x.fav); $$(`[data-fav="${x.fav}"]`).forEach(b => { b.classList.toggle('nyala', n); b.setAttribute('aria-pressed', n); }); TA.kabar(n ? 'Masuk favorit.' : 'Dikeluarkan dari favorit.'); if (TA.rute().n === 'favorit') TA.gambar(); });
  else if (x.lain) TA.kelolaApp(x.lain); else if (x.cat) { $('#gh').hidden = true; TA.hal.catatan.sunting(TA.s.cat.find(c => c.id === x.cat)); }
  else if (x.grup) { const g = t.closest('.grup'), a = $('.anak', g); a.hidden = !a.hidden; $('.lipat', g).setAttribute('aria-expanded', !a.hidden); a.hidden ? terbuka.delete(x.grup) : terbuka.add(x.grup); }
  else if (t.id === 'bm') { if (matchMedia('(max-width:900px)').matches || document.body.classList.contains('mode-app')) document.body.classList.toggle('sisi-buka'); else { TA.simpanPref({ ciut: !TA.s.pref.ciut }); document.body.classList.toggle('ciut', TA.s.pref.ciut); } }
  else if (t.id === 'sc') TA.sibuk(t, async () => { await TA.cad.unduh(); TA.gambar(); }, 'Cadangan gagal dibuat');
  else if (t.id === 'lc') { const l = TA.perluDiingat(); panelKecil('Pengingat', l.length ? `<div class="aksi-daftar">${l.map(p => `<a href="${p.h}" data-tutup>${TA.svg(p.ik)}<span>${esc(p.t)}<small>${esc(p.s)}</small></span></a>`).join('')}</div>` : '<p class="bantu">Tidak ada yang perlu diingat saat ini.</p>'); }
  else if (t.id === 'pf') { const lg = TA.s.set.login; panelKecil(lg ? TA.s.aku.nama : TA.s.set.pengguna, `<p class="bantu">${lg ? TA.PERAN[TA.s.aku.peran] : 'Login nonaktif'}</p><div class="aksi-daftar"><a href="#/pengaturan/tampilan" data-tutup>${TA.svg('palette')}Tema dan tampilan</a>${TA.akun.admin() ? `<a href="#/pengaturan" data-tutup>${TA.svg('settings')}Pengaturan</a>` : ''}${TA.awan.aktif() ? `<a href="#/katalog" data-tutup>${TA.svg('cloud')}${TA.awan.admin() ? 'Kelola katalog' : 'Masuk administrator katalog'}</a>` : ''}${lg ? `<button type="button" id="gs">${TA.svg('key-round')}Ubah kata sandi</button><button type="button" id="kl">${TA.svg('log-out')}Keluar</button>` : ''}</div>`, (d, tutup) => { if (lg) { $('#gs', d).onclick = () => { tutup(); TA.gantiSandi(TA.s.aku); }; $('#kl', d).onclick = () => { tutup(); TA.akun.keluar(); }; } }); }
});
document.addEventListener('input', e => { if (e.target.id === 'gq') cariGlobal(e.target.value); });
document.addEventListener('keydown', e => { if (e.key === 'Escape') { document.body.classList.remove('sisi-buka'); const h = $('#gh'); if (h) h.hidden = true; } if (e.key === 'Enter' && e.target.id === 'gq') $('#gh button, #gh a')?.click(); if (e.key === '/' && !/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName) && $('#gq')) { e.preventDefault(); $('#gq').focus(); } });
let balik = false;
addEventListener('hashchange', async e => {
  if (!TA.siap) return; // masih memuat; gambar pertama sudah memakai alamat terbaru
  if (balik) { balik = false; return; }
  if (TA.hal.pengaturan.kotor()) { const lama = new URL(e.oldURL).hash, baru = location.hash; balik = true; location.hash = lama; if (!await TA.tanya('Perubahan belum disimpan', 'Pindah halaman tanpa menyimpan perubahan pengaturan?', { ya: 'Pindah tanpa menyimpan' })) return; TA.hal.pengaturan.bersih(); location.hash = baru; return; }
  document.body.classList.remove('sisi-buka'); TA.gambar();
});
addEventListener('beforeinstallprompt', e => { e.preventDefault(); TA.pasangSiap = e; });
addEventListener('unhandledrejection', e => TA.galat(e.reason));

TA.pembaruan = { siap: null };
const daftarSW = async () => {
  if (!('serviceWorker' in navigator) || !/^https?:$/.test(location.protocol) || window.TA_SATU_BERKAS) return;
  let pernah = !!navigator.serviceWorker.controller, muat = false;
  navigator.serviceWorker.addEventListener('controllerchange', () => { if ((pernah || TA.pembaruan.minta) && !muat) { muat = true; location.reload(); } pernah = true; });
  try {
    const r = await navigator.serviceWorker.register('sw.js'), siap = w => { TA.pembaruan.siap = w; TA.lonceng(); TA.kabar('Versi baru tersedia. Buka lonceng pengingat untuk memperbarui.', 'info'); };
    if (r.waiting && navigator.serviceWorker.controller) siap(r.waiting); r.addEventListener('updatefound', () => { const w = r.installing; w.addEventListener('statechange', () => { if (w.state === 'installed' && navigator.serviceWorker.controller) siap(w); }); });
  } catch (e) { console.warn('Service worker tidak terpasang', e); }
};
(async () => {
  try {
    await TA.db.buka(); await TA.awan.siapkanKonfig(); await TA.muatSemua(); TA.akun.pulih(); if (TA.s.aku) await TA.muatAku(); TA.pakaiTema(); TA.siap = true; TA.gambar(); TA.akun.pantau(); TA.akunAtur();
    const k = sessionStorage.getItem('ta:kabar'); if (k) { sessionStorage.removeItem('ta:kabar'); TA.kabar(k); }
    setInterval(() => { if ($('#jm')) TA.hal.beranda.jam(); }, 1000); setInterval(TA.lonceng, 60000); daftarSW();
    TA.awan.mulai().catch(e => console.warn('Katalog online:', e));
    TA.pusat.selaras().then(n => { if (n && TA.s.aku && ['beranda', 'aplikasi', 'pusat', 'favorit'].includes(TA.rute().n) && !$('dialog[open]')) TA.gambar(); }).catch(e => console.warn('Katalog pusat dilewati:', e.message));
  } catch (e) { console.error(e); $('#app').innerHTML = `<div class="masuk"><div class="panel"><h1>Aplikasi belum dapat dibuka</h1><p>${esc(e.message || e)}</p><p>Coba buka dengan Chrome atau Edge terbaru, bukan mode penyamaran.</p><button class="btn utama" onclick="location.reload()">Coba lagi</button></div></div>`; }
})();
