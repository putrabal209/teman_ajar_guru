/* data.js — bawaan, pemuatan, dan perubahan data inti */
TA.TEMA = [
  { id: 'spirit', nama: 'Spirit PJOK', ket: 'Hitam, toska, dan emas', w: ['#10191b', '#dce7e6', '#0f6b70'] },
  { id: 'kabut', nama: 'Kabut Biru', ket: 'Biru abu yang lembut', w: ['#2a405c', '#9db1be', '#2f7f86'] },
  { id: 'gelap', nama: 'Dark Premium', ket: 'Gelap dan elegan', w: ['#15171c', '#22252d', '#d3b06b'] },
  { id: 'terang', nama: 'Light Modern', ket: 'Terang dan bersih', w: ['#ffffff', '#eaf0f4', '#23757c'] },
  { id: 'malam', nama: 'Midnight Blue', ket: 'Biru gelap modern', w: ['#0a1428', '#152544', '#6aa8f5'] },
  { id: 'zamrud', nama: 'Emerald Premium', ket: 'Hijau dengan aksen emas', w: ['#0f4336', '#d3e2d9', '#8a6416'] }
];
TA.AKSEN = [['', 'Ikuti tema'], ['#23757c', 'Toska'], ['#2563a8', 'Biru'], ['#6a4fa3', 'Ungu'], ['#a13d5c', 'Mawar'], ['#9a5a12', 'Tembaga'], ['#2f7a45', 'Hijau']];
TA.KATEGORI = ['Perangkat Ajar', 'Penilaian dan Murid', 'Administrasi', 'Referensi'];
TA.PERAN = { admin: 'Administrator', guru: 'Guru' };
Object.defineProperty(TA, 'PEMBUAT', { value: 'Suriani, S.Pd. & M. Nasrullah, S.Pd.', enumerable: true });
TA.SET0 = {
  id: 'umum', namaApp: 'Teman Ajar-Ku', deskripsi: 'Semua aplikasi mengajar dalam satu tempat', pengguna: 'Bapak/Ibu Guru',
  instansi: '', alamat: '', email: '', telepon: '', logo: null, logoAtur: { s: 100, x: 0, y: 0, b: 'bulat' }, favicon: null,
  foto: [], fotoBeranda: null, dashboard: true, halamanAwal: '#/beranda', bagian: ['jam', 'pesan', 'statistik', 'grafik', 'terakhir', 'agenda', 'ajakan'], hijriah: true,
  pengumuman: '', kutipanGanti: 'jam', kutipan: [
    'Satu pelajaran yang disiapkan dengan hati bisa diingat murid seumur hidup.', 'Murid belajar paling banyak dari cara gurunya memperlakukan mereka.', 'Kelas yang hangat lebih dulu dibangun, baru materinya masuk.',
    'Tidak perlu sempurna hari ini, cukup sedikit lebih baik dari kemarin.', 'Pertanyaan murid adalah tanda bahwa pelajaran Anda hidup.', 'Istirahat sejenak juga bagian dari mengajar dengan baik.', 'Kemajuan kecil seorang murid tetap layak dirayakan.', 'Guru yang terus belajar membuat muridnya ikut berani belajar.'],
  kredit: { tampil: true, aplikasi: '', versi: '' }, login: false, kunciMenit: 0, cadanganTerakhir: 0, ingatCadangan: 14
};
const b_ = n => ({ j: 'b', n, s: 100, x: 0, y: 0, b: 'polos' });
TA.menuBawaan = () => {
  const m = [['beranda', 'Beranda', 'house', 'halaman', 'beranda'], ['aplikasi', 'Aplikasi', 'layout-grid', 'halaman', 'aplikasi'], ['pusat', 'Pusat Aplikasi', 'globe', 'halaman', 'pusat'], ['favorit', 'Favorit', 'heart', 'halaman', 'favorit'], ['catatan', 'Catatan & Agenda', 'notebook-pen', 'halaman', 'catatan'], ['aktivitas', 'Aktivitas', 'activity', 'halaman', 'aktivitas'], ['kontak', 'Kontak & Tautan', 'link', 'halaman', 'kontak'], ['pengaturan', 'Pengaturan', 'settings', 'halaman', 'pengaturan']]
    .map(([id, label, ik, jenis, nilai], urut) => ({ id: 'm-' + id, induk: null, urut, label, ikon: b_(ik), tujuan: { jenis, nilai }, aktif: true, peran: id === 'pengaturan' ? ['admin'] : ['admin', 'guru'] }));
  TA.KATEGORI.forEach((k, i) => m.push({ id: 'm-kat' + i, induk: 'm-aplikasi', urut: i, label: k, ikon: b_(['book-open', 'clipboard-check', 'folder', 'library'][i]), tujuan: { jenis: 'kategori', nilai: k }, aktif: true, peran: ['admin', 'guru'] }));
  return m;
};
/* Halaman bawaan yang dapat menjadi tujuan menu */
TA.HALAMAN = { beranda: 'Beranda', aplikasi: 'Semua aplikasi', pusat: 'Pusat Aplikasi', favorit: 'Favorit', catatan: 'Catatan & Agenda', aktivitas: 'Aktivitas', kontak: 'Kontak & Tautan', pengaturan: 'Pengaturan' };

TA.urut = a => a.sort((x, y) => (x.urut ?? 0) - (y.urut ?? 0));
TA.muatSemua = async () => {
  const [p, menu, app, tautan, pengguna] = await Promise.all(['pengaturan', 'menu', 'aplikasi', 'tautan', 'pengguna'].map(TA.db.semua));
  const u = p.find(x => x.id === 'umum');
  TA.s.set = { ...salin(TA.SET0), ...u, kredit: { ...TA.SET0.kredit, ...u?.kredit }, logoAtur: { ...TA.SET0.logoAtur, ...u?.logoAtur } };
  delete TA.s.set.kredit.pembuat; // nama pembuat permanen (TA.PEMBUAT); nilai lama atau dari cadangan diabaikan
  if (!u) { await TA.db.tulis(['pengaturan', 'menu'], s => { s('pengaturan').put(TA.s.set); TA.menuBawaan().forEach(m => s('menu').put(m)); }); TA.s.menu = TA.menuBawaan(); } else TA.s.menu = menu;
  TA.urut(TA.s.menu); TA.s.app = TA.urut(app.filter(a => !a.hilang)); TA.s.hilang = app.filter(a => a.hilang); /* hilang = sudah tidak ada di katalog online */ TA.s.tautan = TA.urut(tautan); TA.s.pengguna = pengguna;
  await TA.aset.muat(); await TA.pusat.siapkanMenu();
};
/* Data milik pengguna yang sedang aktif */
TA.muatAku = async () => {
  const id = TA.s.aku?.id || 'lokal';
  const [pref, fav, akt, cat] = await Promise.all([TA.db.ambil('preferensi', id), TA.db.semua('favorit'), TA.db.semua('aktivitas'), TA.db.semua('catatan')]);
  TA.s.pref = { id, tema: 'spirit', aksen: '', gerak: true, tampil: 'kisi', ciut: false, padat: false, ...pref };
  if (!TA.s.pref.temaSpirit) { if (TA.s.pref.tema === 'kabut') TA.s.pref.tema = 'spirit'; TA.s.pref.temaSpirit = true; } /* tema bawaan lama beralih satu kali; pilihan tema lain tidak disentuh */
  TA.s.fav = new Set(fav.filter(f => f.userId === id).map(f => f.appId));
  TA.s.akt = akt.filter(a => a.userId === id).sort((a, b) => b.waktu - a.waktu);
  TA.s.cat = cat.filter(c => c.userId === id);
};
TA.simpanSet = async ubah => { const n = { ...TA.s.set, ...ubah }; await TA.db.simpan('pengaturan', n); TA.s.set = n; };
TA.simpanPref = async ubah => { TA.s.pref = { ...TA.s.pref, ...ubah }; await TA.db.simpan('preferensi', TA.s.pref); TA.pakaiTema(); };
TA.alihFavorit = async id => {
  const k = TA.s.pref.id + ':' + id, ada = TA.s.fav.has(id);
  ada ? await TA.db.hapus('favorit', k) : await TA.db.simpan('favorit', { id: k, userId: TA.s.pref.id, appId: id });
  ada ? TA.s.fav.delete(id) : TA.s.fav.add(id); return !ada;
};
TA.appAktif = () => TA.s.app.filter(a => a.aktif !== false);
TA.kategoriAda = () => [...new Set([...TA.awan.aktif() ? TA.awan.st.kategori.map(k => k.name) : [], ...TA.s.app.map(a => a.kategori), ...TA.KATEGORI].filter(Boolean))];

/* ---------- Tema ---------- */
TA.terangkah = h => { const c = [1, 3, 5].map(i => { const v = parseInt(h.slice(i, i + 2), 16) / 255; return v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; }); return .2126 * c[0] + .7152 * c[1] + .0722 * c[2]; };
TA.pakaiTema = () => {
  const p = TA.s.pref || { tema: 'spirit' }, r = document.documentElement; r.dataset.tema = p.tema; r.classList.toggle('tanpa-gerak', p.gerak === false); r.classList.toggle('padat', !!p.padat);
  if (/^#[0-9a-f]{6}$/i.test(p.aksen || '')) { r.style.setProperty('--aksen', p.aksen); r.style.setProperty('--diaksen', TA.terangkah(p.aksen) > .19 ? '#0d1720' : '#ffffff'); } else { r.style.removeProperty('--aksen'); r.style.removeProperty('--diaksen'); }
  try { localStorage.setItem('ta:tema', JSON.stringify([p.tema, p.aksen || ''])); } catch { }
  $('meta[name=theme-color]').content = TA.TEMA.find(t => t.id === p.tema)?.w[0] || '#10191b';
};

/* ---------- Tautan aman ---------- */
TA.JENIS_TAUTAN = { whatsapp: ['WhatsApp', 'message-circle'], instagram: ['Instagram', 'camera'], facebook: ['Facebook', 'thumbs-up'], youtube: ['YouTube', 'circle-play'], tiktok: ['TikTok', 'music'], telegram: ['Telegram', 'send'], web: ['Situs web', 'globe'], email: ['Surel', 'mail'], telepon: ['Telepon', 'phone'], lokasi: ['Lokasi / peta', 'map-pin'], lain: ['Tautan lain', 'link'] };
TA.POSISI = [['header', 'Bagian atas'], ['sidebar', 'Bilah sisi'], ['footer', 'Kaki halaman'], ['kontak', 'Halaman Kontak & Tautan']];
/* Mengembalikan URL yang aman atau melempar pesan. Hanya http(s), mailto, dan tel. */
TA.rapikanUrl = (jenis, t) => {
  t = String(t).trim(); if (!t) throw new Error('Alamat perlu diisi.');
  if (jenis === 'whatsapp' && /^[\d\s+().-]+$/.test(t)) { let n = t.replace(/\D/g, ''); if (n.startsWith('0')) n = '62' + n.slice(1); if (n.length < 9 || n.length > 15) throw new Error('Nomor WhatsApp tidak lengkap.'); return 'https://wa.me/' + n; }
  if (jenis === 'email') { const e = t.replace(/^mailto:/i, ''); if (!/^[^\s@?]+@[^\s@?]+\.[^\s@?]+$/.test(e)) throw new Error('Alamat surel tidak sah.'); return 'mailto:' + e; }
  if (jenis === 'telepon') { const n = t.replace(/^tel:/i, '').replace(/[^\d+]/g, ''); if (n.length < 3) throw new Error('Nomor telepon tidak sah.'); return 'tel:' + n; }
  if (/^@[\w.]+$/.test(t)) { const a = { instagram: 'https://www.instagram.com/', tiktok: 'https://www.tiktok.com/@', telegram: 'https://t.me/', youtube: 'https://www.youtube.com/@', facebook: 'https://www.facebook.com/' }[jenis]; if (a) t = a + t.slice(1); }
  if (jenis === 'lokasi' && !/^https?:/i.test(t)) return 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(t);
  if (!/^[a-z][a-z\d+.-]*:/i.test(t)) t = 'https://' + t;
  let u; try { u = new URL(t); } catch { throw new Error('Alamat tidak sah. Contoh: https://sekolah.sch.id'); }
  if (!['https:', 'http:'].includes(u.protocol) || !u.hostname.includes('.') && u.hostname !== 'localhost') throw new Error('Gunakan alamat yang diawali https:// atau http://.');
  return u.href;
};
TA.tautanHtml = (pos, kelas = '') => TA.s.tautan.filter(t => t.aktif && t.posisi.includes(pos)).map(t => `<a class="${kelas}" href="${esc(t.url)}" target="_blank" rel="noopener noreferrer" title="${esc(t.label)}">${TA.ikon({ ...t.ikon, b: 'polos' })}<span>${esc(t.label)}</span></a>`).join('');
