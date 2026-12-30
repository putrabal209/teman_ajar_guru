/* awan.js — katalog online di Supabase (sumber utama daftar aplikasi untuk semua perangkat).
   Tabel lokal `aplikasi` dan `berkas` tetap dipakai sebagai salinan agar portal berjalan offline.
   Hak mengubah katalog dijaga Row Level Security di server; pemeriksaan di sini hanya mengatur tampilan.
   Tanpa konfig.json yang terisi, modul ini diam dan aplikasi berjalan lokal seperti versi sebelumnya. */
TA.awan = (() => {
  const WADAH = 'aplikasi', MAKS = 50 * 1048576, K_KONFIG = 'ta:konfig', KOLOM = 'id,name,description,category_id,source_type,app_url,storage_path,entry_file,sha256,size_bytes,icon,status,open_mode,keep_data,sort_order,created_at,updated_at';
  const st = { konfig: null, db: null, admin: false, surel: '', keadaan: 'mati', pesan: '', realtime: false, terakhir: 0, versi: null, kategori: [] };
  const aktif = () => !!st.konfig;
  const sah = k => { try { const u = new URL(k.supabaseUrl); return /^https?:$/.test(u.protocol) && String(k.supabaseKey || '').length > 20 && !/^sb_secret_/.test(k.supabaseKey); } catch { return false; } };
  const web = () => /^https?:$/.test(location.protocol) && !window.TA_SATU_BERKAS;

  /* ---------- Mulai ---------- */
  const siapkanKonfig = async () => {
    if (!web()) return;
    let simpan = null; try { simpan = JSON.parse(localStorage.getItem(K_KONFIG)); } catch { }
    if (simpan && sah(simpan)) st.konfig = simpan;
    const ambil = async () => { const c = new AbortController(), t = setTimeout(() => c.abort(), 5000); try { const r = await fetch('konfig.json', { cache: 'no-store', signal: c.signal }); if (!r.ok) return; const k = await r.json(), baru = sah(k) ? { supabaseUrl: k.supabaseUrl.replace(/\/+$/, ''), supabaseKey: k.supabaseKey } : null;
      if (JSON.stringify(baru) !== JSON.stringify(simpan)) { try { baru ? localStorage.setItem(K_KONFIG, JSON.stringify(baru)) : localStorage.removeItem(K_KONFIG); } catch { } if (simpan && st.db) return location.reload(); }
      st.konfig = baru; } catch { } finally { clearTimeout(t); } };
    if (st.konfig) st.cekKonfig = ambil; else await ambil(); /* kunjungan berikutnya memakai salinan, lalu diperiksa di belakang layar */
    const c = await TA.db.ambil('pengaturan', 'awan'); if (c) { st.terakhir = c.terakhir || 0; st.kategori = c.kategori || []; }
    if (aktif()) st.keadaan = navigator.onLine ? 'memuat' : 'luring';
  };
  const mulai = async () => {
    if (!aktif()) return;
    try {
      await TA.pustaka('supabase');
      st.db = supabase.createClient(st.konfig.supabaseUrl, st.konfig.supabaseKey, { auth: { storageKey: 'ta:awan-sesi', storage: sessionStorage, detectSessionInUrl: false, persistSession: true, autoRefreshToken: true } });
      st.db.auth.onAuthStateChange(e => { if (e === 'SIGNED_OUT' && st.admin) setTimeout(() => { st.admin = false; st.surel = ''; selaras(true); }, 0); });
      await cekAdmin();
    } catch (e) { return tandai('gagal', e); }
    st.cekKonfig?.();
    st.db.channel('katalog').on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'catalog_state' }, () => tunda()).subscribe(s => { const n = s === 'SUBSCRIBED'; if (n && !st.realtime && st.versi !== null) tunda(); st.realtime = n; lencana(); });
    await selaras();
    addEventListener('online', () => { lencana(); cekAdmin().catch(() => { }).then(() => selaras()); }); addEventListener('offline', () => tandai('luring'));
    document.addEventListener('visibilitychange', () => document.visibilityState === 'visible' && intip()); setInterval(() => document.visibilityState === 'visible' && intip(), 120000);
  };
  let tm; const tunda = () => { clearTimeout(tm); tm = setTimeout(() => selaras(), 350); };
  /* Pemeriksaan ringan (satu baris) sebagai pengganti bila realtime terputus */
  const intip = async () => { if (!st.db || !navigator.onLine) return; try { const { data, error } = await st.db.from('catalog_state').select('version').eq('id', 1).maybeSingle(); if (error) throw error; if (!data || data.version !== st.versi || st.keadaan !== 'tersambung') await selaras(); } catch (e) { tandai('gagal', e); } };

  /* ---------- Administrator ---------- */
  const cekAdmin = async () => {
    const { data: { session } } = await st.db.auth.getSession(); if (!session) { st.admin = false; st.surel = ''; return false; }
    if (!navigator.onLine) { st.admin = false; return false; }
    const { data, error } = await st.db.rpc('is_admin'); if (error) throw error; st.admin = data === true; st.surel = st.admin ? session.user.email : ''; return st.admin;
  };
  const masuk = async (surel, sandi) => {
    if (!st.db) throw new Error('Belum terhubung ke server.'); perluOnline();
    const { error } = await st.db.auth.signInWithPassword({ email: surel, password: sandi }); if (error) throw terjemah(error);
    let ok = false; try { ok = await cekAdmin(); } catch (e) { await st.db.auth.signOut({ scope: 'local' }); throw terjemah(e); }
    if (!ok) { await st.db.auth.signOut({ scope: 'local' }); throw new Error('Akun ini bukan administrator katalog.'); } await selaras(true);
  };
  const keluar = async () => { st.admin = false; st.surel = ''; await st.db.auth.signOut({ scope: 'local' }); await selaras(true); };
  const gantiSandi = async s => { perluOnline(); const { error } = await st.db.auth.updateUser({ password: s }); if (error) throw terjemah(error); };
  const perluOnline = () => { if (!navigator.onLine) throw new Error('Perangkat sedang offline. Perubahan katalog belum disimpan.'); };
  const perluAdmin = () => { perluOnline(); if (!st.db || !st.admin) throw new Error('Masuk sebagai administrator katalog lebih dulu.'); };

  /* ---------- Pesan ---------- */
  const terjemah = e => {
    const m = String(e?.message || e), k = e?.code || e?.statusCode || '';
    const t = /failed to fetch|networkerror|load failed|abort/i.test(m) ? 'Server katalog tidak dapat dihubungi. Periksa internet, atau proyek Supabase mungkin sedang dijeda.' : /invalid login/i.test(m) ? 'Surel atau kata sandi tidak cocok.' : /email not confirmed/i.test(m) ? 'Akun ini belum dikonfirmasi di Supabase.' : /rate limit/i.test(m) ? 'Terlalu banyak percobaan. Tunggu beberapa menit.' : k === '23505' ? (/url/.test(m) ? 'Alamat ini sudah ada di katalog online.' : /storage/.test(m) ? 'Berkas ini sudah ada di katalog online.' : /categories/.test(m) ? 'Kategori ini sudah ada.' : 'Nama atau kode aplikasi ini sudah ada di katalog online.') : k === '23503' ? 'Kategori ini masih dipakai aplikasi. Pindahkan aplikasinya dulu.' : k === '42501' || /row-level security|permission denied/i.test(m) ? 'Server menolak: akun ini tidak berhak, atau sesi sudah habis. Masuk lagi.' : /JWT|token/i.test(m) ? 'Sesi administrator habis. Masuk lagi.' : k === '42P01' || k === 'PGRST205' ? 'Tabel belum ada di Supabase. Jalankan 1-database.sql.' : /exceeded|too large|413/i.test(m + k) ? 'Berkas melebihi batas 50 MB.' : m;
    const x = new Error(t); x.asal = e; return x;
  };
  const cek = r => { if (r.error) throw terjemah(r.error); return r.data; };
  const TANDA = { memuat: ['refresh-cw', 'Memuat katalog'], tersambung: ['cloud', 'Tersinkron'], luring: ['wifi-off', 'Offline'], gagal: ['triangle-alert', 'Belum tersambung'] };
  const tanda = () => { const k = !navigator.onLine ? 'luring' : st.keadaan; return { k, ik: TANDA[k]?.[0] || 'cloud', t: TANDA[k]?.[1] || '' }; };
  const lencana = () => { const e = $('#aw'); if (!e) return; const t = tanda(); e.className = 'awan-st ' + t.k; e.innerHTML = TA.svg(t.ik) + `<span>${t.t}</span>`; e.setAttribute('aria-label', 'Katalog: ' + t.t); const p = $('#aw-ket'); if (p) p.innerHTML = keterangan(); };
  const tandai = (k, e) => { st.keadaan = k; st.pesan = e ? terjemah(e).message : ''; if (e) console.warn('Katalog online:', e); lencana(); if (k === 'gagal') gambarUlang(); };
  const keterangan = () => { const t = tanda(); return `<b>${esc(t.t)}</b>${st.pesan && t.k === 'gagal' ? ` ${esc(st.pesan)}` : ''} ${st.terakhir ? `Terakhir diperbarui ${esc(TA.sejak(st.terakhir))}.` : 'Belum pernah diperbarui di perangkat ini.'}`; };
  const gambarUlang = () => {
    if (!TA.siap || !TA.s.aku || $('dialog[open]')) return; const n = TA.rute().n, H = TA.hal[n], f = document.activeElement;
    if (f && $('#isi')?.contains(f) && /INPUT|TEXTAREA/.test(f.tagName)) { if (H.daftar) H.daftar(); return; }
    if (['beranda', 'aplikasi', 'pusat', 'favorit', 'katalog'].includes(n)) TA.gambar();
  };

  /* ---------- Penyelarasan: server ke perangkat ---------- */
  const sidik = s => { let h = 5381; for (let i = 0; i < s.length; i++) h = (h * 33 ^ s.charCodeAt(i)) >>> 0; return h.toString(36) + s.length; };
  const dariBaris = (r, kat) => {
    const id = String(r.id); if (!/^[\w-]{1,60}$/.test(id) || !r.name || !kat.has(r.category_id)) throw new Error('Baris tidak sah');
    const jenis = { url: 'url', html: 'berkas', zip: 'zip' }[r.source_type]; if (!jenis) throw new Error('Sumber tidak dikenal');
    let ik = {}; try { ik = JSON.parse(r.icon) || {}; } catch { }
    return { ik, a: { id, nama: String(r.name).slice(0, 60), kategori: kat.get(r.category_id).name, deskripsi: String(r.description || '').slice(0, 200), jenis, url: jenis === 'url' ? TA.rapikanUrl('web', r.app_url) : undefined, utama: r.entry_file || 'index.html', bukaDi: r.open_mode === 'tab' ? 'tab' : 'dalam', status: TA.STATUS[r.status] ? r.status : 'aktif', aktif: r.status !== 'nonaktif', simpanData: r.keep_data !== false, ukuran: +r.size_bytes || 0, dibuat: Date.parse(r.created_at) || 0, diubah: Date.parse(r.updated_at) || 0, urut: +r.sort_order || 0, awan: { versi: r.updated_at, kat: r.category_id, jalur: r.storage_path || null, sha: r.sha256 || null, ikon: sidik(r.icon || '') } } };
  };
  let jalan = null, lagi = false;
  /* Selalu satu proses; permintaan yang datang saat berjalan diulang setelahnya agar hasil terakhir yang dipakai. */
  const selaras = paksaGambar => { if (!st.db) return Promise.resolve(); if (jalan) { lagi = true; return jalan; } return jalan = (async () => { do { lagi = false; await sekali(paksaGambar); } while (lagi); })().finally(() => { jalan = null; }); };
  const sekali = async paksaGambar => {
    if (!navigator.onLine) return tandai('luring'); if (st.keadaan !== 'tersambung') { st.keadaan = 'memuat'; lencana(); }
    try {
      const v = cek(await st.db.from('catalog_state').select('version').eq('id', 1).maybeSingle()), kat = cek(await st.db.from('categories').select('id,name,description,sort_order').order('sort_order').order('name')), baris = [];
      for (let i = 0; ; i += 500) { const p = cek(await st.db.from('applications').select(KOLOM).order('sort_order').order('id').range(i, i + 499)); baris.push(...p); if (p.length < 500) break; }
      const n = await terapkan(baris, kat); st.versi = v ? v.version : null; st.terakhir = Date.now(); await TA.db.simpan('pengaturan', { id: 'awan', terakhir: st.terakhir, kategori: kat }); st.kategori = kat; const dulu = st.keadaan; st.keadaan = 'tersambung'; st.pesan = ''; lencana(); if (n || paksaGambar || dulu !== 'tersambung') gambarUlang();
    } catch (e) { tandai(navigator.onLine ? 'gagal' : 'luring', e.asal || e); }
  };
  const terapkan = async (baris, kat) => {
    const K = new Map(kat.map(k => [k.id, k])), semua = [...TA.s.app, ...TA.s.hilang], tulis = [], ada = new Set(), buang = []; let n = 0;
    for (const r of baris) {
      let x; try { x = dariBaris(r, K); } catch (e) { console.warn('Aplikasi dilewati:', r.id, e.message); ada.add(String(r.id)); continue; }
      const { a, ik } = x, l = semua.find(y => y.id === a.id) || (a.url && semua.find(y => !y.awan && y.jenis === 'url' && y.url === a.url)); ada.add(a.id);
      if (l?.awan && !l.hilang && l.awan.versi === a.awan.versi && l.kategori === a.kategori) continue;
      const { hilang, pusat, ...dasar } = l || {}, h = { ...dasar, ...a, ikon: l?.awan?.ikon === a.awan.ikon ? l.ikon : await TA.pusat.susunIkon({ ikon: ik, ikonData: TA.pusat.ikonDataSah(ik.data), nama: a.nama }, l?.ikon) };
      if (l && l.id !== a.id) { h.id = a.id; buang.push([l.id, a.id]); } if (a.url === undefined) delete h.url; tulis.push(h); n++;
    }
    /* Tidak ada lagi di katalog (dihapus atau dinonaktifkan): disembunyikan, bukan dihapus, agar favorit dan riwayat kembali bila diaktifkan lagi */
    const tutup = []; for (const l of semua) if (l.awan && !l.hilang && !ada.has(l.id)) { tulis.push({ ...l, hilang: true, ...(l.asalLokal ? {} : { terpasang: null }) }); if (!l.asalLokal) tutup.push(l.id); n++; }
    if (!n) return 0;
    const [fav, akt] = buang.length ? await Promise.all([TA.db.semua('favorit'), TA.db.semua('aktivitas')]) : [[], []], hapusB = []; for (const id of tutup) hapusB.push(...(await TA.db.lewatIndeks('berkas', 'appId', id)).map(b => b.id));
    await TA.db.tulis(['aplikasi', 'berkas', 'favorit', 'aktivitas'], s => {
      tulis.forEach(a => s('aplikasi').put(a)); hapusB.forEach(k => s('berkas').delete(k));
      for (const [dari, ke] of buang) { s('aplikasi').delete(dari); fav.filter(f => f.appId === dari).forEach(f => { s('favorit').delete(f.id); s('favorit').put({ ...f, id: f.userId + ':' + ke, appId: ke }); }); akt.filter(f => f.appId === dari).forEach(f => s('aktivitas').put({ ...f, appId: ke })); }
    });
    const apps = await TA.db.semua('aplikasi'); TA.s.app = TA.urut(apps.filter(a => !a.hilang)); TA.s.hilang = apps.filter(a => a.hilang);
    if (buang.length) { const m = TA.s.menu.filter(x => x.tujuan.jenis === 'aplikasi' && buang.some(b => b[0] === x.tujuan.nilai)); m.forEach(x => x.tujuan.nilai = buang.find(b => b[0] === x.tujuan.nilai)[1]); if (m.length) await TA.db.simpan('menu', m); if (TA.s.aku) await TA.muatAku(); }
    await TA.aset.rapikan(); return n;
  };

  /* ---------- Berkas aplikasi ---------- */
  const hash = async b => [...new Uint8Array(await crypto.subtle.digest('SHA-256', await b.arrayBuffer()))].map(x => x.toString(16).padStart(2, '0')).join('');
  const kemas = async berkas => { await TA.pustaka('jszip'); const z = new JSZip(), date = new Date('2026-01-01T00:00:00Z'); [...berkas].sort((a, b) => a.path < b.path ? -1 : 1).forEach(b => z.file(b.path, b.blob, { date, createFolders: false })); const blob = await z.generateAsync({ type: 'blob', compression: 'DEFLATE', mimeType: 'application/zip' }); if (blob.size > MAKS) throw new Error('Aplikasi ini melebihi batas 50 MB di Supabase.'); return { blob, sha: await hash(blob) }; };
  const ambilBerkas = async (jalur, sha) => { const { data, error } = await st.db.storage.from(WADAH).download(jalur); if (error) throw terjemah(error); if (await hash(data) !== sha) throw new Error('Berkas yang diunduh tidak utuh. Coba lagi.'); return data; };
  const perluUnduh = a => !!a.awan?.jalur && a.terpasang !== a.awan.sha;
  const unduhan = new Map();
  /* Memastikan berkas aplikasi versi terbaru sudah ada di perangkat. Offline: versi lama tetap dipakai bila ada. */
  const siapkan = a => {
    if (!perluUnduh(a)) return Promise.resolve(); if (unduhan.has(a.id)) return unduhan.get(a.id);
    const p = (async () => {
      try {
        if (!navigator.onLine || !st.db) throw new Error('Aplikasi ini perlu diunduh sekali saat online sebelum bisa dipakai offline.');
        const sha = a.awan.sha, isi = await TA.apl.baca(new File([await ambilBerkas(a.awan.jalur, sha)], 'a.zip')); if (!isi.berkas.some(b => b.path === a.utama)) throw new Error('Halaman utama aplikasi tidak ditemukan di berkasnya.');
        const kini = TA.s.app.find(x => x.id === a.id) || a; kini.terpasang = sha; a.terpasang = sha; await TA.apl.pasang(kini, { berkas: isi.berkas });
      } catch (e) { if ((await TA.db.lewatIndeks('berkas', 'appId', a.id)).length) { TA.kabar('Memakai versi yang tersimpan di perangkat.', 'info'); return; } throw e; }
    })().finally(() => unduhan.delete(a.id)); unduhan.set(a.id, p); return p;
  };

  /* ---------- Penulisan: hanya dianggap tersimpan setelah server menjawab ---------- */
  const idKategori = async nama => {
    const c = l => l.find(k => k.name.toLowerCase() === nama.toLowerCase()); let k = c(st.kategori); if (k) return k.id;
    const r = await st.db.from('categories').insert({ name: nama, sort_order: st.kategori.length }).select('id,name,description,sort_order').single();
    if (r.error?.code === '23505') { st.kategori = cek(await st.db.from('categories').select('id,name,description,sort_order')); k = c(st.kategori); if (k) return k.id; } cek(r); st.kategori.push(r.data); return r.data.id;
  };
  const ikonTeks = async a => {
    const { id, j, ...o } = a.ikon || {}; if (j !== 'a') return JSON.stringify({ ...o, j: 'b' }); const g = await TA.db.ambil('aset', id); if (!g) return JSON.stringify({ ...o, j: 'b', n: 'layout-grid' });
    if (g.mime.includes('svg') && g.blob.size < 90000) return JSON.stringify({ ...o, j: 'a', data: await TA.pusat.keData(g.blob) });
    const im = new Image(); im.src = TA.aset.url(id); await im.decode(); const s = Math.min(1, 192 / Math.max(im.naturalWidth, im.naturalHeight)), c = document.createElement('canvas'); c.width = Math.max(1, im.naturalWidth * s | 0); c.height = Math.max(1, im.naturalHeight * s | 0); c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); return JSON.stringify({ ...o, j: 'a', data: c.toDataURL('image/webp', .85) });
  };
  /* isi = hasil TA.apl.baca, atau null bila berkasnya tidak diganti */
  const simpan = async (a, isi) => {
    perluAdmin(); const lama = a.awan, k = lama?.jalur || null, file = a.jenis !== 'url'; let jalur = file ? k : null, sha = file ? lama?.sha : null, unggahan = null;
    if (file && !isi && !jalur) throw new Error('Pilih berkas aplikasinya dulu.');
    const baris = { name: a.nama, description: a.deskripsi || '', category_id: await idKategori(a.kategori), source_type: { url: 'url', zip: 'zip' }[a.jenis] || 'html', app_url: file ? null : a.url, icon: await ikonTeks(a), status: a.aktif === false ? 'nonaktif' : TA.statusApp(a), open_mode: a.bukaDi === 'tab' ? 'tab' : 'dalam', keep_data: a.simpanData !== false, sort_order: Math.round(a.urut ?? TA.s.app.length) };
    if (file && isi) { const z = await kemas(isi.berkas); sha = z.sha; jalur = `${a.id}/${sha}.zip`; if (jalur !== k) { cek(await st.db.storage.from(WADAH).upload(jalur, z.blob, { contentType: 'application/zip', upsert: true, cacheControl: '31536000' })); unggahan = jalur; } }
    Object.assign(baris, { storage_path: jalur, sha256: sha, entry_file: file ? a.utama : null, size_bytes: file ? Math.round(a.ukuran || 0) : 0 });
    let hasil; try {
      if (lama) { const d = cek(await st.db.from('applications').update(baris).eq('id', a.id).eq('updated_at', lama.versi).select(KOLOM)); if (!d.length) { selaras(); throw new Error('Aplikasi ini baru saja diubah dari perangkat lain, atau sesi sudah habis. Tutup jendela ini, lalu coba lagi.'); } hasil = d[0]; }
      else hasil = cek(await st.db.from('applications').insert({ id: a.id, ...baris }).select(KOLOM).single());
    } catch (e) { if (unggahan) await st.db.storage.from(WADAH).remove([unggahan]).catch(() => { }); throw e; }
    if (k && k !== jalur) await st.db.storage.from(WADAH).remove([k]).catch(() => { });
    const x = dariBaris(hasil, new Map(st.kategori.map(q => [q.id, q]))), h = { ...a, ...x.a, ikon: a.ikon, ...(isi ? { terpasang: sha } : {}) }; if (!h.url) delete h.url; delete h.pusat;
    await TA.apl.pasang(h, isi ? { berkas: isi.berkas } : file ? null : { berkas: [] }); await selaras(true); return h;
  };
  const ubahStatus = async (a, status) => { perluAdmin(); if (!cek(await st.db.from('applications').update({ status }).eq('id', a.id).select('id')).length) throw new Error('Perubahan ditolak server. Masuk lagi sebagai administrator.'); await selaras(true); };
  const ubahCara = async (a, open_mode) => { perluAdmin(); if (!cek(await st.db.from('applications').update({ open_mode }).eq('id', a.id).select('id')).length) throw new Error('Perubahan ditolak server. Masuk lagi sebagai administrator.'); await selaras(); };
  const hapus = async a => { perluAdmin(); if (!cek(await st.db.from('applications').delete().eq('id', a.id).select('id')).length) throw new Error('Penghapusan ditolak server. Masuk lagi sebagai administrator.'); if (a.awan.jalur) await st.db.storage.from(WADAH).remove([a.awan.jalur]).catch(() => { }); await TA.apl.hapus(a.id); await selaras(true); };
  const simpanUrutan = async l => { perluAdmin(); const L = l.filter(a => !a.awan); for (const a of l) if (a.awan) { cek(await st.db.from('applications').update({ sort_order: a.urut }).eq('id', a.id).neq('sort_order', a.urut).select('id')); } if (L.length) await TA.db.simpan('aplikasi', L); await selaras(true); };
  const kategori = { tambah: async nama => { perluAdmin(); await idKategori(nama); await selaras(true); }, ubah: async (id, o) => { perluAdmin(); if (!cek(await st.db.from('categories').update(o).eq('id', id).select('id')).length) throw new Error('Perubahan ditolak server.'); await selaras(true); }, hapus: async id => { perluAdmin(); if (!cek(await st.db.from('categories').delete().eq('id', id).select('id')).length) throw new Error('Penghapusan ditolak server.'); await selaras(true); } };
  const riwayat = async () => cek(await st.db.from('catalog_log').select('id,at,entity,name,action,detail').order('id', { ascending: false }).limit(30));

  /* ---------- Cadangan katalog ---------- */
  const ekspor = async lengkap => {
    perluAdmin(); const kat = cek(await st.db.from('categories').select('*').order('sort_order')), app = []; for (let i = 0; ; i += 500) { const p = cek(await st.db.from('applications').select(KOLOM).order('sort_order').order('id').range(i, i + 499)); app.push(...p); if (p.length < 500) break; }
    const j = JSON.stringify({ format: 'teman-ajarku-katalog', versi: 1, dibuat: new Date().toISOString(), kategori: kat, aplikasi: app }, null, 1); if (!lengkap) return new Blob([j], { type: 'application/json' });
    await TA.pustaka('jszip'); const z = new JSZip(); z.file('katalog.json', j); for (const r of app) if (r.storage_path) z.file('berkas/' + r.storage_path, await ambilBerkas(r.storage_path, r.sha256)); return z.generateAsync({ type: 'blob' });
  };
  /* Membaca katalog.json, ZIP cadangan katalog, pusat.json lama, atau paket aplikasi menjadi daftar calon {a, ambil()} */
  const bacaImpor = async file => {
    let j, z; if (/\.zip$/i.test(file.name)) { await TA.pustaka('jszip'); try { z = await JSZip.loadAsync(file); j = JSON.parse(await z.file('katalog.json').async('string')); } catch { throw new Error('ZIP ini bukan cadangan katalog Teman Ajar-Ku.'); } } else { try { j = JSON.parse(await file.text()); } catch { throw new Error('Berkas JSON rusak atau tidak dapat dibaca.'); } }
    if (j.format === 'teman-ajarku-pusat') return (TA.pusat.periksa(j).map(x => ({ a: { ...x, jenis: 'url', simpanData: true, ikon: x.ikonData ? null : x.ikon }, ikon: () => TA.pusat.susunIkon(x), ambil: async () => null })));
    if (j.format !== 'teman-ajarku-katalog' || j.versi !== 1 || !Array.isArray(j.aplikasi) || !Array.isArray(j.kategori)) throw new Error('Format katalog tidak dikenal.');
    const K = new Map(j.kategori.map(k => [k.id, k])), h = []; for (const r of j.aplikasi) { let x; try { x = dariBaris(r, K); } catch { h.push({ a: { nama: String(r?.name || 'Tanpa nama') }, salah: 'Data tidak sah' }); continue; } const { awan, ...a } = x.a; a.ikon = x.ik.j === 'b' ? x.ik : null; const f = awan.jalur && z?.file('berkas/' + awan.jalur);
      h.push({ a, ikon: () => TA.pusat.susunIkon({ ikon: x.ik, ikonData: TA.pusat.ikonDataSah(x.ik.data), nama: a.nama }), salah: awan.jalur && !f ? 'Berkasnya hanya ada di cadangan lengkap (ZIP)' : '', ambil: async () => { if (!f) return null; const b = await f.async('blob'); if (await hash(b) !== awan.sha) throw new Error('Berkas di cadangan tidak utuh'); return TA.apl.baca(new File([b], 'a.zip')); } }); }
    return h;
  };
  const calonLokal = () => TA.s.app.filter(a => !a.awan).map(a => ({ a, ambil: async () => a.jenis === 'url' ? null : { berkas: (await TA.db.lewatIndeks('berkas', 'appId', a.id)).map(({ path, mime, blob }) => ({ path, mime, blob })) } }));
  /* Mengirim calon ke server satu per satu. Tiap aplikasi dibaca ulang dari server sebelum dinyatakan berhasil. */
  const kirim = async (calon, lapor) => {
    perluAdmin(); const h = []; await selaras(); let urut = Math.max(-1, ...TA.s.app.filter(a => a.awan).map(a => a.urut)) + 1;
    for (const [i, c] of calon.entries()) {
      lapor?.(i, c.a.nama); const r = { nama: c.a.nama, hasil: 'berhasil', ket: '' }; h.push(r);
      try {
        if (c.salah) throw new Error(c.salah); const nama = String(c.a.nama).trim().slice(0, 60); if (!nama) throw new Error('Nama kosong');
        const url = c.a.jenis === 'url' ? TA.rapikanUrl('web', c.a.url) : null, kembar = TA.s.app.find(x => x.awan && x !== c.a && (x.id === c.a.id || x.nama.toLowerCase() === nama.toLowerCase() || url && x.url === url)); if (kembar) { r.hasil = 'dilewati'; r.ket = `Sudah ada di katalog sebagai ${kembar.nama}`; continue; }
        const isi = await c.ambil(); if (c.a.jenis !== 'url' && !isi?.berkas.length) throw new Error('Berkas aplikasi tidak ditemukan');
        const a = { ...c.a, id: /^[\w-]{1,60}$/.test(c.a.id || '') ? c.a.id : uid(), nama, kategori: String(c.a.kategori || 'Referensi').trim().slice(0, 40) || 'Referensi', url: url || undefined, urut: urut++, ...(TA.s.app.includes(c.a) ? { asalLokal: true } : {}) }; if (c.ikon) a.ikon = await c.ikon(); if (isi) a.ukuran = isi.berkas.reduce((n, b) => n + b.blob.size, 0);
        const s = await simpan(a, isi), d = cek(await st.db.from('applications').select('id,sha256').eq('id', a.id).single()); if (s.awan.jalur) await ambilBerkas(s.awan.jalur, d.sha256); r.ket = 'Tersimpan dan sudah diperiksa di server';
      } catch (e) { r.hasil = 'gagal'; r.ket = e.message; if (!navigator.onLine || !st.admin) { calon.slice(i + 1).forEach(x => h.push({ nama: x.a.nama, hasil: 'gagal', ket: 'Belum dikirim karena koneksi atau sesi terputus' })); break; } }
    }
    return h;
  };
  return { st, aktif, admin: () => aktif() && st.admin, siapkanKonfig, mulai, selaras, intip, masuk, keluar, gantiSandi, tanda, keterangan, simpan, ubahStatus, ubahCara, hapus, simpanUrutan, kategori, riwayat, ekspor, bacaImpor, calonLokal, kirim, siapkan, perluUnduh };
})();
/* Siapa yang boleh mengelola aplikasi. Bila katalog online aktif: administrator katalog; aplikasi yang hanya ada di perangkat ini tetap milik perangkatnya. */
TA.bolehKelola = a => TA.awan.aktif() ? TA.awan.admin() || !!a && !a.awan && TA.akun.admin() : TA.akun.admin();

/* ---------- Halaman Kelola Katalog ---------- */
TA.hal.katalog = {
  judul: 'Kelola Katalog',
  html() {
    const W = TA.awan;
    if (!W.aktif()) return TA.kosong('cloud', 'Katalog online belum dihubungkan', 'Isi alamat dan kunci publik Supabase di Vercel, lalu terbitkan ulang. Panduannya ada di berkas PANDUAN-SUPABASE.md.');
    if (!W.admin()) return `<section class="panel masuk-awan"><header><h3>Masuk administrator katalog</h3></header><p>Untuk menambah, mengubah, atau menghapus aplikasi di semua perangkat. Guru tidak perlu masuk.</p><form id="kf" novalidate><label class="lbl" for="ke">Surel</label><input id="ke" type="email" autocomplete="username" maxlength="120"><label class="lbl" for="kp">Kata sandi</label><input id="kp" type="password" autocomplete="current-password" maxlength="200"><p class="keliru-teks" id="kk" role="alert"></p><button class="btn utama" type="submit">${TA.svg('log-in')}Masuk</button></form><p class="bantu" id="aw-ket">${W.keterangan()}</p></section>`;
    const l = TA.s.app.filter(a => a.awan), m = l.filter(a => a.aktif === false).length, lokal = W.calonLokal().length;
    return `<section class="stat" aria-label="Ringkasan katalog">${[['k1', 'layout-grid', 'Seluruh Aplikasi', l.length], ['k2', 'circle-check', 'Aktif', l.length - m], ['k3', 'eye-off', 'Nonaktif', m], ['k4', 'folder', 'Kategori', W.st.kategori.length]].map(x => `<a class="${x[0]}" href="#/${x[1] === 'folder' ? 'katalog' : 'pusat'}">${TA.ikon({ j: 'b', n: x[1] })}<span>${x[2]}</span><b>${x[3]}</b><small>di katalog online</small></a>`).join('')}</section>
      ${lokal ? `<section class="panel pita"><b>${lokal} aplikasi masih hanya ada di perangkat ini.</b> Pindahkan agar guru lain bisa memakainya. Data lama tidak dihapus.<div class="baris rapat"><button class="btn utama" id="km">${TA.svg('upload')}Pindahkan ke katalog online</button></div></section>` : ''}
      <section class="panel"><header><h3>Status</h3></header><p id="aw-ket">${W.keterangan()}</p><p class="bantu">Pembaruan langsung: ${W.st.realtime ? 'aktif' : 'belum aktif, diperiksa tiap 2 menit'}. Masuk sebagai ${esc(W.st.surel)}.</p><div class="baris rapat"><button class="btn utama" id="ktb">${TA.svg('plus')}Tambah aplikasi</button><button class="btn" id="ks">${TA.svg('refresh-cw')}Sinkronkan</button><button class="btn" id="kg">${TA.svg('key-round')}Ganti kata sandi</button><button class="btn" id="kl">${TA.svg('log-out')}Keluar</button></div></section>
      <section class="panel"><header><h3>Cadangan katalog</h3></header><p class="bantu">Cadangan lengkap menyertakan berkas HTML dan ZIP. Isian guru di dalam aplikasi tidak termasuk, karena tersimpan di perangkat masing-masing.</p><div class="baris rapat"><button class="btn" id="kj">${TA.svg('file-code')}Ekspor JSON</button><button class="btn" id="kz">${TA.svg('download')}Cadangan lengkap (ZIP)</button><button class="btn" id="ki">${TA.svg('upload')}Impor</button></div></section>
      <section class="panel"><header><h3>Kategori</h3><button class="btn kecil" id="kn">${TA.svg('plus')}Tambah</button></header>${W.st.kategori.length ? `<ul class="susun">${W.st.kategori.map(k => `<li><div><b>${esc(k.name)}</b><small>${l.filter(a => a.awan.kat === k.id).length} aplikasi${k.description ? ' · ' + esc(k.description) : ''}</small></div><div class="alat-baris"><button class="bulat-btn" data-ku="${esc(k.id)}" aria-label="Ubah ${esc(k.name)}">${TA.svg('pencil')}</button><button class="bulat-btn" data-kh="${esc(k.id)}" aria-label="Hapus ${esc(k.name)}">${TA.svg('trash-2')}</button></div></li>`).join('')}</ul>` : '<p class="bantu">Kategori dibuat otomatis saat aplikasi pertama disimpan.</p>'}</section>
      <section class="panel"><header><h3>Riwayat perubahan</h3></header><div id="kr"><p class="bantu">Memuat…</p></div></section>`;
  },
  laporan(h) { const n = k => h.filter(x => x.hasil === k).length; return TA.dialog({ judul: 'Laporan', lebar: 600, isi: `<p id="lap"><b>${n('berhasil')}</b> berhasil, <b>${n('dilewati')}</b> dilewati, <b>${n('gagal')}</b> gagal.</p><ul class="susun">${h.map(x => `<li>${TA.svg({ berhasil: 'circle-check', dilewati: 'info', gagal: 'triangle-alert' }[x.hasil])}<div><b>${esc(x.nama)}</b><small>${esc(x.ket)}</small></div></li>`).join('')}</ul>`, tombol: [{ t: 'Selesai', utama: true }] }); },
  async pilihKirim(judul, calon, cadangkan) {
    let h; await TA.dialog({ judul, lebar: 620, isi: `<div class="awas-berkas" role="note"><p>Aplikasi di katalog online dapat dibuka dan diunduh siapa pun yang tahu alamat portal. Jangan sertakan berkas yang memuat data murid, NIP, atau data pribadi lain.</p></div><div class="pilih-daftar">${calon.map((c, i) => `<label><input type="checkbox" value="${i}" ${c.salah ? 'disabled' : 'checked'}>${TA.ikon(c.a.ikon)}<span><b>${esc(c.a.nama)}</b><small>${esc(c.salah || (c.a.jenis === 'url' ? c.a.url : `Berkas ${ukuranTeks(c.a.ukuran || 0)}`))}</small></span></label>`).join('')}</div>${cadangkan ? '<label class="saklar"><input type="checkbox" id="kc" checked><i></i><span><b>Unduh cadangan perangkat ini lebih dulu</b></span></label>' : ''}<p class="bantu" id="kmaju" role="status"></p>`,
      tombol: [{ t: 'Batal' }, { t: 'Kirim', utama: true, ikon: 'upload', aksi: async d => { const p = $$('.pilih-daftar input:checked', d).map(i => calon[+i.value]); if (!p.length) { TA.kabar('Pilih paling sedikit satu aplikasi.', 'salah'); return false; } if ($('#kc', d)?.checked) await TA.cad.unduh(); h = await TA.awan.kirim(p, (i, n) => { $('#kmaju', d).textContent = `Mengirim ${i + 1} dari ${p.length}: ${n}`; }); } }] });
    if (h) { TA.gambar(); await this.laporan(h); }
  },
  pasang(r) {
    const W = TA.awan, on = (s, f, awal) => { const b = $(s, r); if (b) b.onclick = () => TA.sibuk(b, f, awal); };
    if ($('#kf', r)) $('#kf', r).onsubmit = e => { e.preventDefault(); const b = $('#kf [type=submit]', r); $('#kk').textContent = ''; b.disabled = true; W.masuk($('#ke').value.trim(), $('#kp').value).then(() => { TA.kabar('Masuk sebagai administrator katalog.'); TA.gambar(); }, x => { if ($('#kk')) $('#kk').textContent = x.message; b.disabled = false; }); };
    on("#ktb", () => TA.apl.sunting()); on('#ks', async () => { await W.selaras(true); if (W.st.keadaan === 'tersambung') TA.kabar('Katalog sudah terbaru.'); else throw new Error(W.st.pesan || 'Perangkat sedang offline.'); }, 'Belum tersinkron');
    on('#kl', async () => { await W.keluar(); TA.gambar(); }); on('#kj', async () => TA.unduh(await W.ekspor(false), `Katalog_${isoTgl()}.json`), 'Ekspor gagal'); on('#kz', async () => TA.unduh(await W.ekspor(true), `Cadangan-Katalog_${isoTgl()}.zip`), 'Cadangan gagal');
    on('#ki', async () => { const f = await TA.pilihBerkas('.json,.zip'); if (f) await this.pilihKirim('Impor ke katalog online', await W.bacaImpor(f)); }, 'Belum dapat diimpor'); on('#km', () => this.pilihKirim('Pindahkan aplikasi lama', W.calonLokal(), true));
    on('#kg', () => TA.dialogForm('Ganti kata sandi administrator', [{ n: 'a', l: 'Kata sandi baru', t: 'password', wajib: true, cek: s => s.length < 10 ? 'Paling sedikit 10 karakter.' : '' }, { n: 'b', l: 'Ulangi kata sandi baru', t: 'password', wajib: true, cek: (v, a) => v !== a.a ? 'Kata sandi tidak sama.' : '' }], {}, async v => { await W.gantiSandi(v.a); TA.kabar('Kata sandi diganti.'); }));
    const f = [{ n: 'name', l: 'Nama kategori', wajib: true, maks: 40 }, { n: 'description', l: 'Keterangan', maks: 200 }, { n: 'sort_order', l: 'Urutan', t: 'number' }];
    on('#kn', () => TA.dialogForm('Tambah kategori', [f[0]], {}, async v => { await W.kategori.tambah(v.name); TA.gambar(); }));
    $$('[data-ku]', r).forEach(b => b.onclick = () => { const k = W.st.kategori.find(x => x.id === b.dataset.ku); TA.dialogForm('Ubah kategori', f, k, async v => { await W.kategori.ubah(k.id, { name: v.name, description: v.description, sort_order: Math.round(v.sort_order) || 0 }); TA.gambar(); }); });
    $$('[data-kh]', r).forEach(b => b.onclick = () => TA.sibuk(b, async () => { const k = W.st.kategori.find(x => x.id === b.dataset.kh); if (await TA.tanya('Hapus kategori', `Kategori ${k.name} dihapus dari katalog online.`, { ya: 'Hapus', bahaya: true })) { await W.kategori.hapus(k.id); TA.gambar(); } }, 'Belum terhapus'));
    if ($('#kr', r)) W.riwayat().then(l => { const e = $('#kr'); if (e) e.innerHTML = l.length ? `<ul class="susun">${l.map(x => `<li><div><b>${esc(x.name)}</b><small>${esc({ tambah: 'Ditambahkan', ubah: 'Diubah', hapus: 'Dihapus', aktifkan: 'Diaktifkan', nonaktifkan: 'Dinonaktifkan' }[x.action] || x.action)}${x.entity === 'kategori' ? ' (kategori)' : ''} · ${esc(tglPanjang(new Date(x.at)))} ${jamTeks(new Date(x.at))}</small></div></li>`).join('')}</ul>` : '<p class="bantu">Belum ada perubahan.</p>'; }, e => { if ($('#kr')) $('#kr').innerHTML = `<p class="bantu">${esc(e.message)}</p>`; });
  }
};
