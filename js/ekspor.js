/* ekspor.js — dokumen PDF, DOCX, XLSX, CSV, JSON dari satu sumber tabel.
   sumber: {judul, sub, kolom:[{l,w(bobot lebar),r(ata: 'center')}], baris:[[...]], mentah:[objek]} */
TA.ekspor = (() => {
  const KERTAS = { a4: [210, 297, 'A4 (21 × 29,7 cm)'], f4: [215, 330, 'F4 (21,5 × 33 cm)'], letter: [216, 279, 'Letter'] }, KEPALA = '#23757c';
  const nama = (s, x) => `${namaBerkas(s.judul)}_${isoTgl()}.${x}`;
  const kaki = () => `${TA.s.set.namaApp}, dicetak ${tglPanjang(new Date())} pukul ${jamTeks(new Date())}`;
  const ident = () => [TA.s.set.instansi, TA.s.set.alamat, [TA.s.set.telepon, TA.s.set.email].filter(Boolean).join(' | ')].filter(Boolean);
  const logo = () => TA.s.set.logo ? TA.aset.keDataUrl(TA.s.set.logo).catch(() => null) : null;
  const pdf = async (s, o) => {
    await TA.pustaka('jspdf'); await TA.pustaka('autotable');
    const [w, h] = KERTAS[o.kertas], d = new jspdf.jsPDF({ unit: 'mm', format: [w, h], orientation: o.arah }), L = d.internal.pageSize.getWidth(), T = d.internal.pageSize.getHeight(), m = 15; let y = 16;
    const id = ident(), g = await logo();
    if (g) { const t = 18, k = Math.min(t / g.h, 26 / g.w); d.addImage(g.url, 'PNG', m, 11, g.w * k, g.h * k); }
    if (id.length) { d.setFont('helvetica', 'bold').setFontSize(13).text(id[0], L / 2, y, { align: 'center', maxWidth: L - 80 }); d.setFont('helvetica', 'normal').setFontSize(9); id.slice(1).forEach(t => { y += 5; d.text(t, L / 2, y, { align: 'center', maxWidth: L - 80 }); }); y = Math.max(y + 4, g ? 31 : 0); d.setLineWidth(.6).line(m, y, L - m, y); y += 9; } else if (g) y = 34;
    d.setFont('helvetica', 'bold').setFontSize(14).text(s.judul, L / 2, y, { align: 'center' }); y += 6; if (s.sub) { d.setFont('helvetica', 'normal').setFontSize(10).text(s.sub, L / 2, y, { align: 'center' }); y += 4; }
    const jml = s.kolom.reduce((a, k) => a + k.w, 0);
    d.autoTable({ startY: y + 2, margin: { left: m, right: m, bottom: 18, top: 15 }, head: [s.kolom.map(k => k.l)], body: s.baris.map(b => b.map(x => String(x ?? ''))), theme: 'grid', rowPageBreak: 'avoid', styles: { font: 'helvetica', fontSize: 9.5, cellPadding: 2, lineColor: 0, lineWidth: .2, textColor: 20, overflow: 'linebreak', valign: 'top' }, headStyles: { fillColor: KEPALA, textColor: 255, halign: 'center', valign: 'middle' }, columnStyles: Object.fromEntries(s.kolom.map((k, i) => [i, { cellWidth: (L - 2 * m) * k.w / jml, halign: k.r || 'left' }])) });
    const n = d.getNumberOfPages(); for (let i = 1; i <= n; i++) { d.setPage(i).setFont('helvetica', 'normal').setFontSize(8.5).setTextColor(70); d.text(kaki(), m, T - 9); d.text(`Halaman ${i} dari ${n}`, L - m, T - 9, { align: 'right' }); }
    d.setProperties({ title: s.judul, author: id[0] || TA.s.set.namaApp }); return d.output('blob');
  };
  const docx_ = async (s, o) => {
    await TA.pustaka('docx'); const D = window.docx, mm = x => Math.round(x * 56.693), [w, h] = KERTAS[o.kertas], lebar = (o.arah === 'landscape' ? h : w) - 40, jml = s.kolom.reduce((a, k) => a + k.w, 0), W = s.kolom.map(k => mm(lebar * k.w / jml)), g = await logo(), id = ident();
    const gr = { style: D.BorderStyle.SINGLE, size: 6, color: '000000' }, B = { top: gr, bottom: gr, left: gr, right: gr }, T = D.AlignmentType, p = (t, x = {}, r = {}) => new D.Paragraph({ spacing: { after: 40 }, ...x, children: [new D.TextRun({ text: String(t ?? ''), ...r })] });
    const sel = (t, i, kep) => new D.TableCell({ width: { size: W[i], type: D.WidthType.DXA }, borders: B, margins: { top: 60, bottom: 60, left: 90, right: 90 }, ...(kep ? { shading: { type: D.ShadingType.CLEAR, fill: KEPALA.slice(1), color: 'auto' }, verticalAlign: D.VerticalAlign.CENTER } : {}), children: String(t ?? '').split('\n').map(z => p(z, { spacing: { after: 0 }, alignment: kep || s.kolom[i].r ? T.CENTER : T.LEFT }, kep ? { bold: true, color: 'FFFFFF', size: 20 } : { size: 20 })) });
    const isi = []; if (g) { const k = 68 / Math.max(g.w, g.h); isi.push(new D.Paragraph({ alignment: T.CENTER, spacing: { after: 60 }, children: [new D.ImageRun({ type: 'png', data: Uint8Array.from(atob(g.url.split(',')[1]), c => c.charCodeAt(0)), transformation: { width: Math.round(g.w * k), height: Math.round(g.h * k) } })] })); }
    id.forEach((t, i) => isi.push(p(t, { alignment: T.CENTER, ...(i === id.length - 1 ? { border: { bottom: { style: D.BorderStyle.SINGLE, size: 12, color: '000000', space: 6 } }, spacing: { after: 240 } } : {}) }, i ? { size: 19 } : { bold: true, size: 26 })));
    isi.push(p(s.judul, { alignment: T.CENTER, heading: D.HeadingLevel.HEADING_1 }, { bold: true, size: 28, color: '000000' })); if (s.sub) isi.push(p(s.sub, { alignment: T.CENTER, spacing: { after: 160 } }, { size: 20 }));
    isi.push(new D.Table({ width: { size: W.reduce((a, b) => a + b), type: D.WidthType.DXA }, columnWidths: W, layout: D.TableLayoutType.FIXED, rows: [new D.TableRow({ tableHeader: true, cantSplit: true, children: s.kolom.map((k, i) => sel(k.l, i, true)) }), ...s.baris.map(b => new D.TableRow({ cantSplit: true, children: b.map((x, i) => sel(x, i)) }))] }));
    const doc = new D.Document({ creator: id[0] || TA.s.set.namaApp, title: s.judul, styles: { default: { document: { run: { font: 'Calibri', size: 22 } } } }, sections: [{ properties: { page: { size: { width: mm(w), height: mm(h), orientation: o.arah === 'landscape' ? D.PageOrientation.LANDSCAPE : D.PageOrientation.PORTRAIT }, margin: { top: mm(18), bottom: mm(18), left: mm(20), right: mm(20) } } }, footers: { default: new D.Footer({ children: [new D.Paragraph({ alignment: T.CENTER, children: [new D.TextRun({ size: 17, children: [kaki() + ' | Halaman ', D.PageNumber.CURRENT, ' dari ', D.PageNumber.TOTAL_PAGES] })] })] }) }, children: isi }] });
    return D.Packer.toBlob(doc);
  };
  const xlsx = async (s, o) => {
    await TA.pustaka('exceljs'); const b = new ExcelJS.Workbook(), n = s.kolom.length, id = ident(), h = b.addWorksheet(s.judul.replace(/[\\/*?:[\]]/g, ' ').slice(0, 31), { pageSetup: { paperSize: o.kertas === 'letter' ? 1 : o.kertas === 'f4' ? 14 : 9, orientation: o.arah, fitToPage: true, fitToWidth: 1, fitToHeight: 0, margins: { left: .5, right: .5, top: .6, bottom: .7, header: .3, footer: .3 } } }); b.creator = id[0] || TA.s.set.namaApp;
    const jdl = (t, f) => { const r = h.addRow([t]); h.mergeCells(r.number, 1, r.number, n); r.getCell(1).font = f; r.getCell(1).alignment = { horizontal: 'center', wrapText: true }; };
    id.forEach((t, i) => jdl(t, i ? { size: 10 } : { bold: true, size: 13 })); jdl(s.judul, { bold: true, size: 14 }); if (s.sub) jdl(s.sub, { size: 10 }); h.addRow([]);
    const g = { style: 'thin', color: { argb: 'FF000000' } }, B = { top: g, left: g, bottom: g, right: g }, k = h.addRow(s.kolom.map(x => x.l)); k.height = 22;
    k.eachCell(c => { c.font = { bold: true, color: { argb: 'FFFFFFFF' } }; c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF' + KEPALA.slice(1) } }; c.alignment = { horizontal: 'center', vertical: 'middle', wrapText: true }; c.border = B; });
    s.baris.forEach(x => { const r = h.addRow(x.map(v => v ?? '')); for (let i = 1; i <= n; i++) { const c = r.getCell(i); c.border = B; c.alignment = { vertical: 'top', wrapText: true, horizontal: s.kolom[i - 1].r || 'left' }; } });
    s.kolom.forEach((x, i) => h.getColumn(i + 1).width = Math.max(6, x.w * 1.15)); h.views = [{ state: 'frozen', ySplit: k.number }]; if (s.baris.length) h.autoFilter = { from: { row: k.number, column: 1 }, to: { row: k.number + s.baris.length, column: n } }; h.pageSetup.printTitlesRow = `${k.number}:${k.number}`; h.headerFooter.oddFooter = `&L${kaki().replace(/&/g, '&&')}&RHalaman &P dari &N`;
    return new Blob([await b.xlsx.writeBuffer()], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
  };
  /* Tanda = + - @ di awal sel diberi kutip agar tidak dijalankan sebagai rumus oleh Excel. */
  const sel = v => { v = String(v ?? ''); if (/^[=+\-@\t]/.test(v) && isNaN(v)) v = "'" + v; return /[";\n]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v; };
  const csv = async s => new Blob(['\ufeff' + [s.kolom.map(k => k.l), ...s.baris].map(b => b.map(sel).join(';')).join('\r\n')], { type: 'text/csv;charset=utf-8' });
  const json = async s => new Blob([JSON.stringify({ format: 'teman-ajarku-data', versi: 1, judul: s.judul, dibuat: new Date().toISOString(), data: s.mentah }, null, 2)], { type: 'application/json' });
  const F = { pdf: ['PDF', pdf], docx: ['Word (DOCX)', docx_], xlsx: ['Excel (XLSX)', xlsx], csv: ['CSV', csv], json: ['JSON', json] };
  const dialog = s => {
    if (!s.baris.length) return TA.kabar('Belum ada data untuk diunduh.', 'info');
    return TA.dialog({
      judul: 'Unduh dokumen', lebar: 860, isi: `<div class="keping" role="radiogroup" aria-label="Format">${Object.entries(F).map(([k, [l]], i) => `<label class="kf"><input type="radio" name="ff" value="${k}" ${i ? '' : 'checked'}><span>${l}</span></label>`).join('')}</div>
      <div class="form"><div class="isian"><label class="lbl" for="ek">Ukuran kertas</label><select id="ek">${Object.entries(KERTAS).map(([k, v]) => `<option value="${k}">${v[2]}</option>`).join('')}</select></div><div class="isian"><label class="lbl" for="ea">Arah kertas</label><select id="ea"><option value="portrait">Tegak</option><option value="landscape">Mendatar</option></select></div></div>
      <p class="bantu">Pratinjau isi (${s.baris.length} baris). Kop mengikuti Pengaturan, bagian Identitas.</p><div class="kertas" tabindex="0">${ident().map((t, i) => `<div class="${i ? '' : 'kp'}">${esc(t)}</div>`).join('')}<h3>${esc(s.judul)}</h3><p>${esc(s.sub)}</p><table><thead><tr>${s.kolom.map(k => `<th>${esc(k.l)}</th>`).join('')}</tr></thead><tbody>${s.baris.slice(0, 25).map(b => `<tr>${b.map(x => `<td>${esc(x)}</td>`).join('')}</tr>`).join('')}</tbody></table>${s.baris.length > 25 ? `<p>… dan ${s.baris.length - 25} baris lagi</p>` : ''}</div>`,
      tombol: [{ t: 'Batal' }, { t: 'Unduh', ikon: 'download', utama: true, aksi: async d => { const f = $('[name=ff]:checked', d).value, b = await F[f][1](s, { kertas: $('#ek', d).value, arah: $('#ea', d).value }); TA.unduh(b, nama(s, f)); TA.kabar(`${nama(s, f)} diunduh.`); } }]
    });
  };
  return { dialog, F, KERTAS };
})();
