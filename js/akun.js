/* akun.js — login lokal, peran, dan sesi.
   PENTING: ini kunci layar di perangkat, bukan autentikasi server. Kata sandi tidak disimpan;
   yang disimpan hanya hash PBKDF2-SHA-256 beserta garam acak. */
TA.akun = (() => {
  const ITER = 210000, SESI = 'ta:sesi'; let gagal = 0, tunggu = 0, diam;
  const b64 = b => btoa(String.fromCharCode(...new Uint8Array(b))), dari = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
  const hash = async (sandi, garam, iter) => {
    if (!crypto.subtle) throw new Error('Login memerlukan alamat https:// atau localhost.');
    const k = await crypto.subtle.importKey('raw', new TextEncoder().encode(sandi), 'PBKDF2', false, ['deriveBits']);
    return b64(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: dari(garam), iterations: iter }, k, 256));
  };
  const kunci = async sandi => { const garam = b64(crypto.getRandomValues(new Uint8Array(16))); return { garam, iter: ITER, hash: await hash(sandi, garam, ITER) }; };
  const cocok = async (sandi, k) => !!k && await hash(sandi, k.garam, k.iter) === k.hash;
  const kode = () => { const a = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789', r = crypto.getRandomValues(new Uint8Array(16)); return [...r].map((x, i) => a[x % 32] + (i % 4 === 3 && i < 15 ? '-' : '')).join(''); };
  const lokal = () => TA.s.pengguna.find(p => p.peran === 'admin' && p.aktif) || { id: 'lokal', nama: TA.s.set.pengguna, peran: 'admin' };
  const pulih = () => { /* menentukan pengguna saat aplikasi dibuka */
    if (!TA.s.set.login) return TA.s.aku = lokal();
    let s = null; try { s = JSON.parse(sessionStorage.getItem(SESI) || localStorage.getItem(SESI)); } catch { }
    TA.s.aku = (s && s.sampai > Date.now() && TA.s.pengguna.find(p => p.id === s.id && p.aktif && p.kunci.hash.slice(0, 12) === s.t)) || null; return TA.s.aku;
  };
  const buatSesi = (p, ingat) => { const v = JSON.stringify({ id: p.id, t: p.kunci.hash.slice(0, 12), sampai: Date.now() + (ingat ? 30 : 1) * 864e5 }); sessionStorage.setItem(SESI, v); ingat ? localStorage.setItem(SESI, v) : localStorage.removeItem(SESI); TA.s.aku = p; };
  const masuk = async (nama, sandi, ingat) => {
    if (Date.now() < tunggu) throw new Error(`Terlalu banyak percobaan. Coba lagi ${Math.ceil((tunggu - Date.now()) / 1000)} detik lagi.`);
    const p = TA.s.pengguna.find(x => x.username === nama.toLowerCase() && x.aktif), ok = p ? await cocok(sandi, p.kunci) : (await kunci(sandi), false);
    if (!ok) { if (++gagal >= 5) { tunggu = Date.now() + 30000; gagal = 0; } throw new Error('Nama pengguna atau kata sandi tidak cocok.'); }
    gagal = 0; buatSesi(p, ingat); return p;
  };
  const keluar = () => { sessionStorage.removeItem(SESI); localStorage.removeItem(SESI); TA.s.aku = null; location.hash = '#/beranda'; TA.gambar(); };
  const pantau = () => { /* kunci otomatis bila perangkat dibiarkan */
    const atur = () => { clearTimeout(diam); const m = +TA.s.set.kunciMenit; if (TA.s.set.login && TA.s.aku && m) diam = setTimeout(() => { TA.kabar('Sesi dikunci karena tidak ada aktivitas.', 'info'); keluar(); }, m * 60000); };
    ['pointerdown', 'keydown'].forEach(e => addEventListener(e, atur, { passive: true })); TA.akunAtur = atur;
    /* klik di dalam aplikasi tersemat tidak sampai ke sini; selama fokus ada di sana, waktu diperpanjang */
    setInterval(() => document.activeElement?.tagName === 'IFRAME' && atur(), 20000);
  };
  const cekSandi = s => s.length < 6 ? 'Kata sandi paling sedikit 6 karakter.' : '';
  return { kunci, cocok, kode, pulih, masuk, keluar, pantau, buatSesi, cekSandi, admin: () => TA.s.aku?.peran === 'admin' };
})();

TA.hal.masuk = {
  html: () => `<div class="masuk"><form class="panel" id="fmasuk" novalidate><div class="logo-besar">${TA.logo()}</div><h1>${esc(TA.s.set.namaApp)}</h1><p>${esc(TA.s.set.deskripsi)}</p>
    <label class="lbl" for="mu">Nama pengguna</label><input id="mu" autocomplete="username" autocapitalize="none" required>
    <label class="lbl" for="ms">Kata sandi</label><div class="sandi"><input id="ms" type="password" autocomplete="current-password" required><button type="button" class="bulat-btn" id="lihat" aria-label="Tampilkan kata sandi">${TA.svg('eye')}</button></div>
    <label class="saklar"><input type="checkbox" id="mi"><i></i><span><b>Ingat saya 30 hari</b></span></label>
    <p class="keliru-teks" id="mk" role="alert"></p><button class="btn utama besar" type="submit">${TA.svg('log-in')}Masuk</button><button class="btn polos" type="button" id="lupa">Lupa kata sandi</button></form></div>`,
  pasang(r) {
    $('#mu', r).focus();
    $('#lihat', r).onclick = () => { const i = $('#ms'); i.type = i.type === 'password' ? 'text' : 'password'; };
    $('#fmasuk', r).onsubmit = e => { e.preventDefault(); const b = $('[type=submit]', r); b.disabled = true; TA.akun.masuk($('#mu').value.trim(), $('#ms').value, $('#mi').checked).then(() => TA.mulaiSesi(), x => { $('#mk').textContent = x.message; b.disabled = false; $('#ms').select(); }); };
    $('#lupa', r).onclick = () => TA.dialogForm('Pulihkan akun administrator', [
      { n: 'html', t: 'html', html: '<p>Masukkan kode pemulihan yang diberikan saat login diaktifkan. Akun guru biasa disetel ulang oleh administrator.</p>' },
      { n: 'u', l: 'Nama pengguna administrator', wajib: true }, { n: 'k', l: 'Kode pemulihan', wajib: true, contoh: 'XXXX-XXXX-XXXX-XXXX' }, { n: 's', l: 'Kata sandi baru', t: 'password', wajib: true, cek: TA.akun.cekSandi }], {}, async (v, F) => {
        const p = TA.s.pengguna.find(x => x.username === v.u.toLowerCase() && x.peran === 'admin');
        if (!p || !await TA.akun.cocok(v.k.toUpperCase().trim(), p.pemulihan)) { F.salah('k', 'Kode pemulihan tidak cocok.'); return false; }
        p.kunci = await TA.akun.kunci(v.s); await TA.db.simpan('pengguna', p); TA.akun.buatSesi(p, false); TA.mulaiSesi(); TA.kabar('Kata sandi baru sudah berlaku.');
      });
  }
};
