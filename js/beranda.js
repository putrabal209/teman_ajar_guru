/* beranda.js — halaman utama */
TA.logo = () => { const s = TA.s.set, a = s.logoAtur, u = s.logo && TA.aset.url(s.logo); return `<span class="logo ${a.b === 'polos' ? 'polos' : a.b === 'ubin' ? 'ubin' : 'bulat'}">${u ? `<img src="${u}" alt="Logo ${esc(s.namaApp)}" style="transform:translate(${+a.x || 0}%,${+a.y || 0}%) scale(${(+a.s || 100) / 100})">` : TA.logoSvg}</span>`; };
TA.sapa = () => { const j = new Date().getHours(); return j < 4 ? 'Selamat malam' : j < 11 ? 'Selamat pagi' : j < 15 ? 'Selamat siang' : j < 18 ? 'Selamat sore' : 'Selamat malam'; };
TA.pesan = () => { const k = TA.s.set.kutipan.filter(Boolean), d = new Date(); if (!k.length) return ''; const n = TA.s.set.kutipanGanti === 'tetap' ? 0 : Math.floor((d - d.getTimezoneOffset() * 60000) / (TA.s.set.kutipanGanti === 'hari' ? 864e5 : 36e5)); return k[n % k.length]; };
TA.perluDiingat = () => {
  const h = isoTgl(), l = TA.s.cat.filter(c => c.tanggal && c.tanggal <= h && c.status !== 'selesai' && c.jenis !== 'catatan').sort((a, b) => a.tanggal.localeCompare(b.tanggal)).map(c => ({ ik: c.jenis === 'agenda' ? 'calendar-check' : 'list-checks', t: c.judul, s: c.tanggal < h ? 'Lewat sejak ' + tglTeks(c.tanggal) : 'Hari ini' + (c.jam ? ' pukul ' + c.jam.replace(':', '.') : ''), h: '#/catatan' }));
  const s = TA.s.set, isi = TA.s.app.length + TA.s.cat.length;
  if (TA.akun.admin() && s.ingatCadangan && isi && Date.now() - s.cadanganTerakhir > s.ingatCadangan * 864e5) l.push({ ik: 'save', t: 'Data belum dicadangkan', s: s.cadanganTerakhir ? 'Terakhir ' + tglPanjang(new Date(s.cadanganTerakhir)) : 'Belum pernah dicadangkan', h: '#/pengaturan/data' });
  if (TA.pembaruan?.siap) l.push({ ik: 'sparkles', t: 'Versi baru tersedia', s: 'Ketuk untuk memperbarui', h: '#/pengaturan/versi' }); return l;
};
const awalHari = (d = new Date()) => new Date(d.getFullYear(), d.getMonth(), d.getDate());
TA.hal.beranda = {
  judul: 'Beranda', rentang: 'hari',
  hitung() {
    const k = TA.s.akt, h0 = +awalHari(), mg = h0 - 6 * 864e5, ini = k.filter(a => a.waktu >= mg).length, lalu = k.filter(a => a.waktu >= mg - 7 * 864e5 && a.waktu < mg).length;
    const hari = new Set(k.map(a => isoTgl(new Date(a.waktu)))); let r = 0; const d = awalHari(); if (!hari.has(isoTgl(d))) d.setDate(d.getDate() - 1); while (hari.has(isoTgl(d))) { r++; d.setDate(d.getDate() - 1); }
    return { ini, beda: ini - lalu, runtun: r };
  },
  batang() {
    const n = this.rentang === 'hari' ? 7 : 4, b = []; for (let i = n - 1; i >= 0; i--) { const a = awalHari(), z = awalHari(); if (n === 7) { a.setDate(a.getDate() - i); z.setDate(z.getDate() - i + 1); b.push({ l: HARI[a.getDay()].slice(0, 3), a, z }); } else { a.setDate(a.getDate() - i * 7 - 6); z.setDate(z.getDate() - i * 7 + 1); b.push({ l: `${a.getDate()} ${BULAN[a.getMonth()].slice(0, 3)}`, a, z }); } }
    b.forEach(x => x.n = TA.s.akt.filter(k => k.waktu >= +x.a && k.waktu < +x.z).length); const m = Math.max(...b.map(x => x.n)), puncak = m <= 3 ? 3 : Math.ceil(m / 3) * 3;
    return `<div class="grafik" role="img" aria-label="Jumlah pembukaan aplikasi: ${b.map(x => `${x.l} ${x.n}`).join(', ')}"><div class="sumbu">${[3, 2, 1, 0].map(i => `<span>${puncak * i / 3}</span>`).join('')}</div><div class="btg">${b.map((x, i) => `<div title="${x.l}: ${x.n} kali"><div class="tb"><i class="w${n === 7 ? i : i * 2}" style="height:${x.n ? Math.max(4, x.n / puncak * 100) : 0}%"><em>${x.n || ''}</em></i></div><span>${x.l}</span></div>`).join('')}</div></div>`;
  },
  donat() {
    const n = {}; TA.appAktif().forEach(a => n[a.kategori] = (n[a.kategori] || 0) + 1); let e = Object.entries(n).sort((a, b) => b[1] - a[1]); if (e.length > 5) e = [...e.slice(0, 4), ['Lainnya', e.slice(4).reduce((a, x) => a + x[1], 0)]];
    const t = e.reduce((a, x) => a + x[1], 0); if (!t) return '<p class="bantu tengah">Grafik muncul setelah ada aplikasi terpasang.</p>'; let s = 0; const K = 2 * Math.PI * 38, W = [4, 3, 6, 0, 2];
    return `<div class="donat"><svg viewBox="0 0 120 120" role="img" aria-label="Aplikasi per kategori">${e.map(([k, v], i) => { const p = v / t * K, r = `<circle class="s${W[i]}" cx="60" cy="60" r="38" fill="none" stroke-width="27" stroke-dasharray="${Math.max(0, p - (e.length > 1 ? 1.6 : 0))} ${K}" stroke-dashoffset="${-s}" transform="rotate(-90 60 60)"/>`; s += p; return r; }).join('')}<text x="60" y="59">${t}</text><text x="60" y="70" class="kcl">aplikasi</text></svg><ul>${e.map(([k, v], i) => `<li><i class="s${W[i]}"></i><span>${esc(k)}</span><b>${v}</b></li>`).join('')}</ul></div>`;
  },
  html() {
    const S = TA.s.set, ada = x => S.bagian.includes(x), h = this.hitung(), akhir = [...new Map([...TA.s.akt].reverse().map(a => [a.appId, a])).values()].sort((a, b) => b.waktu - a.waktu).map(a => ({ a: TA.s.app.find(x => x.id === a.appId), w: a.waktu })).filter(x => x.a && x.a.aktif !== false).slice(0, 4);
    const ag = TA.s.cat.filter(c => c.jenis !== 'catatan' && c.status !== 'selesai').sort((a, b) => (a.tanggal || '9').localeCompare(b.tanggal || '9') || (a.jam || '').localeCompare(b.jam || '')).slice(0, 4), nama = TA.s.aku?.id !== 'lokal' || S.login ? TA.s.aku.nama : S.pengguna;
    return `<section class="hero">${TA.gambarHero()}<div class="hero-teks"><h2>${TA.sapa()}, ${esc(nama)}!</h2>${ada('pesan') ? `<p id="pesan">${esc(TA.pesan())}</p>` : ''}
      ${akhir[0] ? `<button class="btn utama" data-buka="${esc(akhir[0].a.id)}">${TA.svg('play', 'isi-penuh')}Lanjutkan ${esc(akhir[0].a.nama)}</button>` : `<a class="btn utama" href="#/aplikasi">${TA.svg('play', 'isi-penuh')}Buka aplikasi</a>`}</div>
      ${ada('jam') ? `<div class="jam"><b><span id="jm">--.--</span><small id="jd"></small></b><span id="jt"></span>${S.hijriah ? '<span id="jh"></span>' : ''}</div>` : ''}${TA.bolaImg}</section>
      ${S.pengumuman ? `<section class="panel umum">${TA.svg('megaphone')}<p>${esc(S.pengumuman)}</p></section>` : ''}
      ${ada('statistik') ? `<section class="stat" aria-label="Ringkasan">${[['k1', 'layout-grid', 'Aplikasi Terpasang', TA.appAktif().length, new Set(TA.appAktif().map(a => a.kategori)).size + ' kategori', '#/aplikasi'], ['k2', 'heart', 'Favorit', TA.appAktif().filter(a => TA.s.fav.has(a.id)).length, 'aplikasi pilihan', '#/favorit'], ['k3', 'clock', 'Dibuka 7 Hari', h.ini, h.beda ? `${h.beda > 0 ? '+' : '−'}${Math.abs(h.beda)} dari pekan lalu` : 'sama dengan pekan lalu', '#/aktivitas'], ['k4', 'flame', 'Hari Beruntun', h.runtun, 'hari aktif', '#/aktivitas']].map(x => `<a class="${x[0]}" href="${x[5]}">${TA.ikon({ j: 'b', n: x[1] })}<span>${x[2]}</span><b>${x[3]}</b><small>${x[4]}</small></a>`).join('')}</section>` : ''}
      <div class="dua">${ada('grafik') ? `<section class="panel"><header><h3>Pemakaian Aplikasi</h3><select id="gr" class="kecil" aria-label="Rentang grafik"><option value="hari">7 hari</option><option value="pekan" ${this.rentang === 'pekan' ? 'selected' : ''}>4 pekan</option></select></header><div id="gb">${this.batang()}</div></section><section class="panel"><header><h3>Kategori Aplikasi</h3></header>${this.donat()}</section>` : ''}
      ${ada('terakhir') ? `<section class="panel"><header><h3>Terakhir Dibuka</h3><a class="btn kecil" href="#/aktivitas">Lihat semua</a></header>${akhir.map(({ a, w }) => `<div class="baris-app">${TA.ikon(a.ikon)}<div><b>${esc(a.nama)}</b><small>${esc(a.kategori)} · ${TA.sejak(w)}</small></div><button class="putar" data-buka="${esc(a.id)}" aria-label="Buka ${esc(a.nama)}">${TA.svg('play', 'isi-penuh')}</button></div>`).join('') || '<p class="bantu tengah">Aplikasi yang Anda buka akan muncul di sini.</p>'}</section>` : ''}
      ${ada('agenda') ? `<section class="panel"><header><h3>Agenda dan Tugas</h3><a class="btn kecil" href="#/catatan">Lihat semua</a></header>${ag.map(c => `<div class="baris-app">${TA.ikon({ j: 'b', n: c.jenis === 'agenda' ? 'calendar-days' : 'list-checks' })}<div><b>${esc(c.judul)}</b><small>${c.tanggal ? tglTeks(c.tanggal) + (c.jam ? ', ' + esc(c.jam.replace(':', '.')) : '') : 'Tanpa tanggal'}</small></div><button class="putar" data-selesai="${esc(c.id)}" aria-label="Tandai selesai: ${esc(c.judul)}">${TA.svg('check')}</button></div>`).join('') || `<div class="tengah"><p class="bantu">Tidak ada agenda atau tugas yang menunggu.</p><button class="btn kecil" data-catat>${TA.svg('plus')}Tambah agenda</button></div>`}</section>` : ''}</div>
      ${ada('ajakan') && TA.bolehKelola() ? `<section class="panel ajak">${TA.bintangSvg}<p><b>Punya aplikasi lain?</b><span>Satukan di sini supaya mudah ditemukan</span></p><button class="btn utama" data-tambah-app>Tambah aplikasi</button></section>` : ''}`;
  },
  pasang(r) {
    this.jam(); if ($('#gr', r)) $('#gr', r).onchange = e => { this.rentang = e.target.value; $('#gb', r).innerHTML = this.batang(); };
    $('[data-catat]', r)?.addEventListener('click', () => TA.hal.catatan.sunting({ jenis: 'agenda' })); $('[data-tambah-app]', r)?.addEventListener('click', () => TA.apl.sunting());
    $$('[data-selesai]', r).forEach(b => b.onclick = () => TA.sibuk(b, async () => { const c = TA.s.cat.find(x => x.id === b.dataset.selesai); c.status = 'selesai'; c.diubah = Date.now(); await TA.db.simpan('catatan', c); TA.kabar('Ditandai selesai.'); TA.gambar(); }));
  },
  jam() {
    const d = new Date(), t = (i, v) => { const e = document.getElementById(i); if (e && e.textContent !== v) e.textContent = v; };
    t('jm', jamTeks(d)); t('jd', `.${dua(d.getSeconds())} ${TA.zona()}`); t('jt', `${HARI[d.getDay()]}, ${tglPanjang(d)}`); t('jh', TA.hijriah(d)); t('pesan', TA.pesan());
  }
};
TA.sejak = w => { const m = Math.floor((Date.now() - w) / 60000); if (m < 1) return 'baru saja'; if (m < 60) return m + ' menit lalu'; const d = new Date(w), b = Math.round((awalHari() - awalHari(d)) / 864e5); return b === 0 ? 'hari ini ' + jamTeks(d) : b === 1 ? 'kemarin ' + jamTeks(d) : b < 7 ? b + ' hari lalu' : tglPanjang(d); };

/* ---------- Aktivitas ---------- */
TA.hal.aktivitas = {
  judul: 'Aktivitas', st: { dari: '', sampai: '', hlm: 1 },
  pilih() { const { dari, sampai } = this.st; return TA.s.akt.filter(a => { const t = isoTgl(new Date(a.waktu)); return (!dari || t >= dari) && (!sampai || t <= sampai); }); },
  html() { return `<div class="alat"><label class="lbl sebaris">Dari<input type="date" id="kd" value="${this.st.dari}"></label><label class="lbl sebaris">Sampai<input type="date" id="ks" value="${this.st.sampai}"></label><span class="isi"></span><button class="btn" id="ku">${TA.svg('download')}Unduh</button><button class="btn" id="kh">${TA.svg('trash-2')}Kosongkan riwayat</button></div><div id="kt"></div>`; },
  isi() {
    const l = this.pilih(), n = {}; l.forEach(a => { const x = n[a.appId] ||= { nama: a.nama, k: a.kategori, j: 0, w: 0 }; x.j++; x.w = Math.max(x.w, a.waktu); }); const r = Object.values(n).sort((a, b) => b.j - a.j);
    const h = TA.halaman(l, this.st.hlm, 15); this.st.hlm = h.hlm;
    $('#kt').innerHTML = !l.length ? TA.kosong('activity', 'Belum ada riwayat', 'Setiap kali aplikasi dibuka, catatannya muncul di sini.') : `<section class="panel"><header><h3>Ringkasan per aplikasi</h3></header><table class="tabel"><thead><tr><th>Aplikasi</th><th>Kategori</th><th>Dibuka</th><th>Terakhir</th></tr></thead><tbody>${r.map(x => `<tr><td data-l="Aplikasi"><b>${esc(x.nama)}</b></td><td data-l="Kategori">${esc(x.k)}</td><td data-l="Dibuka">${x.j} kali</td><td data-l="Terakhir">${TA.sejak(x.w)}</td></tr>`).join('')}</tbody></table></section><section class="panel"><header><h3>Riwayat pembukaan</h3></header><table class="tabel"><thead><tr><th>Waktu</th><th>Aplikasi</th><th>Kategori</th></tr></thead><tbody>${h.isi.map(a => `<tr><td data-l="Waktu">${tglPanjang(new Date(a.waktu))}, ${jamTeks(new Date(a.waktu))}</td><td data-l="Aplikasi">${esc(a.nama)}</td><td data-l="Kategori">${esc(a.kategori)}</td></tr>`).join('')}</tbody></table>${h.html}</section>`;
  },
  pasang(r) {
    this.isi(); ['kd', 'ks'].forEach((i, j) => $('#' + i, r).onchange = e => { this.st[j ? 'sampai' : 'dari'] = e.target.value; this.st.hlm = 1; this.isi(); });
    r.addEventListener('click', e => { const b = e.target.closest('[data-hlm]'); if (b) { this.st.hlm = +b.dataset.hlm; this.isi(); } });
    $('#ku', r).onclick = () => { const l = this.pilih(); TA.ekspor.dialog({ judul: 'Riwayat Pemakaian Aplikasi', sub: this.st.dari || this.st.sampai ? `Periode ${tglTeks(this.st.dari) || 'awal'} sampai ${tglTeks(this.st.sampai) || 'hari ini'}` : '', kolom: [{ l: 'No', w: 8, r: 'center' }, { l: 'Tanggal', w: 24 }, { l: 'Pukul', w: 10, r: 'center' }, { l: 'Aplikasi', w: 38 }, { l: 'Kategori', w: 28 }], baris: l.map((a, i) => [i + 1, tglPanjang(new Date(a.waktu)), jamTeks(new Date(a.waktu)), a.nama, a.kategori]), mentah: l }); };
    $('#kh', r).onclick = async () => { if (TA.s.akt.length && await TA.tanya('Kosongkan riwayat', 'Seluruh riwayat pembukaan aplikasi milik Anda akan dihapus dan tidak dapat dikembalikan.', { ya: 'Kosongkan', bahaya: true })) { await TA.db.hapus('aktivitas', TA.s.akt.map(a => a.id)); await TA.muatAku(); TA.gambar(); } };
  }
};
TA.halaman = (l, hlm, per) => { const n = Math.max(1, Math.ceil(l.length / per)); hlm = Math.min(Math.max(1, hlm), n); return { hlm, isi: l.slice((hlm - 1) * per, hlm * per), html: n < 2 ? '' : `<nav class="hlm" aria-label="Halaman"><button class="btn kecil" data-hlm="${hlm - 1}" ${hlm < 2 ? 'disabled' : ''}>Sebelumnya</button><span>Halaman ${hlm} dari ${n}</span><button class="btn kecil" data-hlm="${hlm + 1}" ${hlm >= n ? 'disabled' : ''}>Berikutnya</button></nav>` }; };

/* ---------- Kontak & tautan ---------- */
TA.hal.kontak = {
  judul: 'Kontak & Tautan', html() {
    const s = TA.s.set, b = [['school', s.instansi], ['map-pin', s.alamat], ['mail', s.email], ['phone', s.telepon]].filter(x => x[1]), t = TA.tautanHtml('kontak', 'panel ktaut');
    return `${b.length ? `<section class="panel"><header><h3>Identitas</h3></header>${b.map(x => `<p class="dgn-ikon">${TA.svg(x[0])}<span>${esc(x[1])}</span></p>`).join('')}</section>` : ''}${t ? `<div class="kisi-taut">${t}</div>` : TA.kosong('link', 'Belum ada tautan', 'Tambahkan WhatsApp, media sosial, situs sekolah, atau folder Google Drive.', TA.akun.admin() ? '<a class="btn utama" href="#/pengaturan/tautan">Atur tautan</a>' : '')}${t && TA.akun.admin() ? `<p><a class="btn" href="#/pengaturan/tautan">${TA.svg('pencil')}Atur tautan</a></p>` : ''}`;
  }
};
TA.hal.teks = { judul: id => TA.s.menu.find(m => m.id === id)?.label || 'Halaman', html(id) { const m = TA.s.menu.find(x => x.id === id && x.tujuan.jenis === 'teks'); return m ? `<section class="panel tulisan">${esc(m.tujuan.nilai)}</section>` : TA.kosong('file-text', 'Halaman tidak ditemukan', 'Menu ini mungkin sudah dihapus.'); } };

/* Gambar di beranda: ilustrasi bawaan, atau foto unggahan pengguna (set.foto, set.fotoBeranda) */
TA.fotoHtml = f => {
  const n = (v, a, b, d) => Math.min(b, Math.max(a, Number.isFinite(+v) ? +v : d)), s = n(f.s, 50, 250, 100) / 100, x = n(f.x, 0, 100, 50), y = n(f.y, 0, 100, 20), utuh = f.bentuk === 'utuh';
  return `<div class="guru foto ${utuh ? 'utuh' : 'berbingkai'}"><img src="${esc(TA.aset.url(f.id))}" alt="Foto beranda" style="${utuh ? `scale:${s};transform-origin:50% 100%` : `object-position:${x}% ${y}%;scale:${s};transform-origin:${x}% ${y}%`}"></div>`;
};
TA.gambarHero = () => { const f = (TA.s.set.foto || []).find(x => x.id === TA.s.set.fotoBeranda); return f && TA.aset.url(f.id) ? TA.fotoHtml(f) : TA.spiritImg; };
