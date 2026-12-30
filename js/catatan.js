/* catatan.js — catatan, tugas, dan agenda pribadi */
TA.JENIS_CAT = { catatan: ['Catatan', 'sticky-note'], tugas: ['Tugas', 'list-checks'], agenda: ['Agenda', 'calendar-days'] };
TA.hal.catatan = {
  judul: 'Catatan & Agenda', st: { q: '', j: '', s: '', u: 'tanggal', hlm: 1 },
  pilih() {
    const { q, j, s, u } = this.st, l = TA.s.cat.filter(c => (!j || c.jenis === j) && (!s || (s === 'selesai') === (c.status === 'selesai')) && (!q || (c.judul + ' ' + c.isi).toLowerCase().includes(q.toLowerCase())));
    return l.sort(u === 'judul' ? (a, b) => a.judul.localeCompare(b.judul, 'id') : u === 'baru' ? (a, b) => b.dibuat - a.dibuat : (a, b) => (a.status === 'selesai') - (b.status === 'selesai') || (a.tanggal || '9').localeCompare(b.tanggal || '9'));
  },
  html() {
    const S = this.st, op = (o, v) => o.map(([k, l]) => `<option value="${k}" ${k === v ? 'selected' : ''}>${l}</option>`).join('');
    return `<div class="alat"><label class="cari">${TA.svg('search')}<input type="search" id="cq" value="${esc(S.q)}" placeholder="Cari judul atau isi" aria-label="Cari catatan"></label><select id="cj" aria-label="Jenis">${op([['', 'Semua jenis'], ...Object.entries(TA.JENIS_CAT).map(([k, v]) => [k, v[0]])], S.j)}</select><select id="cs" aria-label="Status">${op([['', 'Semua status'], ['belum', 'Belum selesai'], ['selesai', 'Selesai']], S.s)}</select><select id="cu" aria-label="Urutkan">${op([['tanggal', 'Tanggal terdekat'], ['baru', 'Terbaru dibuat'], ['judul', 'Judul A–Z']], S.u)}</select>
    <button class="btn" id="ci">${TA.svg('upload')}Impor</button><button class="btn" id="ce">${TA.svg('download')}Unduh</button><button class="btn utama" id="ct">${TA.svg('plus')}Tambah</button></div><div id="cl"></div>`;
  },
  daftar() {
    const l = this.pilih(), h = TA.halaman(l, this.st.hlm, 10), hr = isoTgl(); this.st.hlm = h.hlm; const c0 = TA.s.cat.some(c => c.contoh);
    $('#cl').innerHTML = (c0 ? `<div class="pita">Sebagian isi di bawah adalah data contoh. <button class="btn kecil" id="hc">Hapus data contoh</button></div>` : '') + (h.isi.map(c => `<article class="panel cat ${c.status === 'selesai' ? 'selesai' : ''}">${c.jenis === 'catatan' ? TA.ikon({ j: 'b', n: 'sticky-note' }) : `<button class="centang" data-s="${c.id}" aria-pressed="${c.status === 'selesai'}" aria-label="Selesai: ${esc(c.judul)}">${TA.svg('check')}</button>`}<div><h3>${esc(c.judul)}</h3>${c.isi ? `<p>${esc(c.isi)}</p>` : ''}<small>${TA.JENIS_CAT[c.jenis][0]}${c.tanggal ? ` · ${tglTeks(c.tanggal)}${c.jam ? ' pukul ' + esc(c.jam.replace(':', '.')) : ''}` : ''}${c.tanggal && c.tanggal < hr && c.status !== 'selesai' && c.jenis !== 'catatan' ? ' · <strong>terlewat</strong>' : ''}${c.contoh ? ' · contoh' : ''}</small></div><button class="bulat-btn" data-u="${c.id}" aria-label="Ubah ${esc(c.judul)}">${TA.svg('pencil')}</button><button class="bulat-btn" data-h="${c.id}" aria-label="Hapus ${esc(c.judul)}">${TA.svg('trash-2')}</button></article>`).join('') || (TA.s.cat.length ? TA.kosong('search', 'Tidak ada yang cocok', 'Ubah pencarian atau saringan.') : TA.kosong('notebook-pen', 'Belum ada catatan', 'Simpan ide, tugas, dan jadwal kegiatan di sini.', '<button class="btn" id="ic">Isi data contoh</button>'))) + h.html;
  },
  sunting(c = {}) {
    const baru = !c.id;
    return TA.dialogForm(baru ? 'Tambah catatan atau agenda' : 'Ubah', [{ n: 'jenis', l: 'Jenis', t: 'pilih', opsi: Object.entries(TA.JENIS_CAT).map(([k, v]) => [k, v[0]]) }, { n: 'judul', l: 'Judul', wajib: true, maks: 120 }, { n: 'tanggal', l: 'Tanggal', t: 'date', cek: (v, a) => a.jenis === 'agenda' && !v ? 'Agenda perlu tanggal.' : '' }, { n: 'jam', l: 'Pukul', t: 'time' }, { n: 'isi', l: 'Isi atau keterangan', t: 'panjang', baris: 5 }], { jenis: 'catatan', ...c }, async (v, F) => {
      if (baru && TA.s.cat.some(x => x.jenis === v.jenis && x.judul.toLowerCase() === v.judul.toLowerCase() && x.tanggal === v.tanggal)) { F.salah('judul', 'Judul yang sama pada tanggal ini sudah ada.'); return false; }
      const n = { status: 'belum', dibuat: Date.now(), ...c, ...v, id: c.id || uid(), userId: TA.s.pref.id, diubah: Date.now() }; delete n.contoh; await TA.db.simpan('catatan', n); await TA.muatAku(); TA.kabar('Tersimpan.'); TA.gambar();
    });
  },
  sumber() { const l = this.pilih(); return { judul: 'Catatan dan Agenda', sub: TA.s.aku?.nama && TA.s.set.login ? TA.s.aku.nama : '', kolom: [{ l: 'No', w: 8, r: 'center' }, { l: 'Jenis', w: 13 }, { l: 'Tanggal', w: 23 }, { l: 'Pukul', w: 12, r: 'center' }, { l: 'Judul', w: 30 }, { l: 'Keterangan', w: 42 }, { l: 'Status', w: 13 }], baris: l.map((c, i) => [i + 1, TA.JENIS_CAT[c.jenis][0], tglTeks(c.tanggal), (c.jam || '').replace(':', '.'), c.judul, c.isi, c.jenis === 'catatan' ? '-' : c.status === 'selesai' ? 'Selesai' : 'Belum']), mentah: l.map(({ jenis, judul, isi, tanggal, jam, status }) => ({ jenis, judul, isi, tanggal, jam, status })) }; },
  /* Impor: JSON hasil unduhan, atau CSV/XLSX dengan judul kolom Jenis, Tanggal, Pukul, Judul, Keterangan, Status */
  async bacaImpor(f) {
    const tgl = v => { if (!v) return ''; if (v instanceof Date) return `${v.getUTCFullYear()}-${dua(v.getUTCMonth() + 1)}-${dua(v.getUTCDate())}`; v = String(v).trim(); let m = v.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/); if (m) return `${m[1]}-${dua(m[2])}-${dua(m[3])}`; m = v.match(/^(\d{1,2})[\/.-](\d{1,2})[\/.-](\d{4})$/); if (m) return `${m[3]}-${dua(m[2])}-${dua(m[1])}`; m = v.match(/^(\d{1,2}) (\w+) (\d{4})$/); const b = m && BULAN.findIndex(x => x.toLowerCase() === m[2].toLowerCase()); return m && b >= 0 ? `${m[3]}-${dua(b + 1)}-${dua(m[1])}` : null; };
    let r = [];
    if (/\.json$/i.test(f.name)) { let j; try { j = JSON.parse(await f.text()); } catch { throw new Error('Berkas JSON rusak.'); } r = Array.isArray(j) ? j : j.data; if (!Array.isArray(r)) throw new Error('Isi JSON bukan daftar catatan.'); }
    else {
      let t = [];
      if (/\.xlsx$/i.test(f.name)) { await TA.pustaka('exceljs'); const b = new ExcelJS.Workbook(); try { await b.xlsx.load(await f.arrayBuffer()); } catch { throw new Error('Berkas Excel tidak dapat dibaca.'); } b.worksheets[0].eachRow(x => t.push(x.values.slice(1).map(v => v && typeof v === 'object' && !(v instanceof Date) ? v.text ?? v.result ?? (v.richText || []).map(z => z.text).join('') : v))); }
      else if (/\.csv$/i.test(f.name)) { const s = (await f.text()).replace(/^\ufeff/, ''), p = (s.split('\n')[0].match(/;/g) || []).length >= (s.split('\n')[0].match(/,/g) || []).length ? ';' : ','; let b = [], c = '', k = false; for (let i = 0; i < s.length; i++) { const x = s[i]; if (k) { if (x === '"') { if (s[i + 1] === '"') { c += '"'; i++; } else k = false; } else c += x; } else if (x === '"') k = true; else if (x === p) { b.push(c); c = ''; } else if (x === '\n') { b.push(c.replace(/\r$/, '')); t.push(b); b = []; c = ''; } else c += x; } if (c || b.length) { b.push(c); t.push(b); } }
      else throw new Error('Gunakan berkas JSON, CSV, atau XLSX.');
      const i = t.findIndex(x => x.some(v => /^judul$/i.test(String(v ?? '').trim()))); if (i < 0) throw new Error('Kolom "Judul" tidak ditemukan.');
      const K = {}; t[i].forEach((v, n) => K[String(v ?? '').trim().toLowerCase()] = n); r = t.slice(i + 1).map(x => ({ jenis: x[K.jenis], judul: x[K.judul], isi: x[K.keterangan ?? K.isi], tanggal: x[K.tanggal], jam: x[K.pukul ?? K.jam], status: x[K.status] }));
    }
    const baik = [], buruk = [];
    r.forEach((x, n) => { const judul = String(x?.judul ?? '').trim(); if (!judul && !x?.isi) return; const t = tgl(x.tanggal), jn = String(x.jenis || 'catatan').toLowerCase().trim(), jam = (String(x.jam ?? '').match(/^(\d{1,2})[.:](\d{2})/) || []); if (!judul || t === null || !TA.JENIS_CAT[jn]) return buruk.push(`Baris ${n + 1}: ${!judul ? 'judul kosong' : t === null ? 'tanggal tidak dikenali' : 'jenis tidak dikenali'}`); baik.push({ jenis: jn, judul: judul.slice(0, 120), isi: String(x.isi ?? '').slice(0, 5000), tanggal: t, jam: jam[1] ? `${dua(jam[1])}:${jam[2]}` : '', status: /^selesai$/i.test(x.status || '') ? 'selesai' : 'belum' }); });
    const ada = new Set(TA.s.cat.map(c => c.jenis + c.judul.toLowerCase() + (c.tanggal || ''))), baru = baik.filter(c => { const k = c.jenis + c.judul.toLowerCase() + c.tanggal; if (ada.has(k)) return false; ada.add(k); return true; });
    return { baru, kembar: baik.length - baru.length, buruk };
  },
  async impor(f) {
    const { baru, kembar, buruk } = await this.bacaImpor(f);
    await TA.dialog({ judul: 'Pratinjau impor', lebar: 700, isi: `<p><b>${baru.length}</b> catatan baru, ${kembar} sudah ada (dilewati), ${buruk.length} tidak dapat dibaca.</p>${buruk.length ? `<p class="bantu">${buruk.slice(0, 5).map(esc).join('<br>')}</p>` : ''}<table class="tabel"><thead><tr><th>Jenis</th><th>Tanggal</th><th>Judul</th></tr></thead><tbody>${baru.slice(0, 20).map(c => `<tr><td data-l="Jenis">${TA.JENIS_CAT[c.jenis][0]}</td><td data-l="Tanggal">${tglTeks(c.tanggal) || '-'}</td><td data-l="Judul">${esc(c.judul)}</td></tr>`).join('')}</tbody></table>`,
      tombol: baru.length ? [{ t: 'Batal' }, { t: `Masukkan ${baru.length} catatan`, utama: true, aksi: async () => { await TA.db.simpan('catatan', baru.map(c => ({ ...c, id: uid(), userId: TA.s.pref.id, dibuat: Date.now(), diubah: Date.now() }))); await TA.muatAku(); TA.kabar('Impor selesai.'); TA.gambar(); } }] : [{ t: 'Tutup' }] });
  },
  pasang(r) {
    const t = this; t.daftar(); $('#cq', r).oninput = e => { t.st.q = e.target.value; t.st.hlm = 1; t.daftar(); };[['cj', 'j'], ['cs', 's'], ['cu', 'u']].forEach(([i, k]) => $('#' + i, r).onchange = e => { t.st[k] = e.target.value; t.st.hlm = 1; t.daftar(); });
    $('#ct', r).onclick = () => t.sunting(); $('#ce', r).onclick = () => TA.ekspor.dialog(t.sumber()); $('#ci', r).onclick = e => TA.sibuk(e.currentTarget, async () => { const f = await TA.pilihBerkas('.json,.csv,.xlsx'); if (f) await t.impor(f); }, 'Berkas belum dapat diimpor');
    $('#cl', r).onclick = async e => {
      const b = e.target.closest('button'); if (!b) return; const c = TA.s.cat.find(x => x.id === (b.dataset.s || b.dataset.u || b.dataset.h));
      if (b.dataset.hlm) { t.st.hlm = +b.dataset.hlm; return t.daftar(); }
      if (b.id === 'hc') { await TA.db.hapus('catatan', TA.s.cat.filter(x => x.contoh).map(x => x.id)); await TA.muatAku(); TA.kabar('Data contoh dihapus.'); return TA.gambar(); }
      if (b.id === 'ic') { const d = n => { const x = new Date(); x.setDate(x.getDate() + n); return isoTgl(x); }; await TA.db.simpan('catatan', [['tugas', 'Contoh: periksa hasil kuis', d(0), '', 'Kelas dan mata pelajaran dapat ditulis di sini.'], ['agenda', 'Contoh: rapat dewan guru', d(2), '09:00', 'Ruang guru'], ['catatan', 'Contoh: ide permainan pembuka', '', '', 'Kuis cepat lima menit di awal pelajaran.']].map(x => ({ id: uid(), userId: TA.s.pref.id, jenis: x[0], judul: x[1], tanggal: x[2], jam: x[3], isi: x[4], status: 'belum', contoh: true, dibuat: Date.now(), diubah: Date.now() }))); await TA.muatAku(); return TA.gambar(); }
      if (b.dataset.s) { c.status = c.status === 'selesai' ? 'belum' : 'selesai'; c.diubah = Date.now(); await TA.db.simpan('catatan', c); t.daftar(); TA.lonceng(); } if (b.dataset.u) t.sunting(c);
      if (b.dataset.h && await TA.tanya('Hapus catatan', `"${c.judul}" akan dihapus permanen.`, { ya: 'Hapus', bahaya: true })) { await TA.db.hapus('catatan', c.id); await TA.muatAku(); TA.kabar('Catatan dihapus.'); TA.gambar(); }
    };
  }
};
