import json,re,sys,zipfile
from playwright.sync_api import sync_playwright
import os
U=os.environ.get('TA_URL','http://localhost:8123/'); H=[]
def cek(n,ok,k=''): H.append((n,bool(ok))); print('OK  ' if ok else 'GAGAL',n,k if not ok else '')
def pasang_dialog(g): 
    g.on('console',lambda m:m.type=='error' and 'ERR_' not in m.text and '403' not in m.text and '404' not in m.text and 'Error: ' not in m.text and G.append(g.url+' '+m.text[:200])); g.on('pageerror',lambda e:G.append(g.url+' '+str(e)[:200]))
G=[]
def pilih(g,sel,f):
    with g.expect_file_chooser() as c: g.click(sel)
    c.value.set_files(f)
def unduh(g,sel,ke):
    with g.expect_download(timeout=60000) as d: g.click(sel)
    d.value.save_as(ke); return d.value.suggested_filename
OKB='dialog:last-of-type footer .btn[type=submit]'
with sync_playwright() as p:
    b=p.chromium.launch(); c=b.new_context(viewport={'width':1280,'height':900},timezone_id='Asia/Makassar',locale='id-ID',accept_downloads=True); g=c.new_page(); pasang_dialog(g)
    g.goto(U); g.wait_for_selector('.hero'); cek('mulai kosong tanpa data palsu',g.evaluate('TA.s.app.length+TA.s.cat.length')==0)
    a=g.inner_text('#jd'); g.wait_for_timeout(1200); cek('jam berjalan',a!=g.inner_text('#jd'))
    for m in ['aplikasi','pusat','favorit','catatan','aktivitas','kontak','pengaturan','beranda']:
        g.click(f'.sisi nav a[href="#/{m}"]'); g.wait_for_timeout(80); cek('menu '+m,g.locator('.hal-'+m).count()==1)
    # paket + buka tiap aplikasi
    g.goto(U+'#/aplikasi'); pilih(g,'#paket','hasil/Paket-Aplikasi-Guru.zip'); g.click(OKB); g.wait_for_selector('.kapp',timeout=20000); cek('paket 11 aplikasi',g.evaluate('TA.s.app.length')==11)
    g.reload(); g.wait_for_selector('.kapp'); cek('service worker aktif',g.evaluate('TA.apl.swSiap()'))
    for a in g.evaluate('TA.s.app.map(a=>a.id)'):
        n=len(G); g.goto(U+'#/buka/'+a); g.wait_for_selector('.bingkai iframe'); g.wait_for_timeout(1300); f=[x for x in g.frames if '/lokal/' in x.url]
        t=f[0].evaluate('document.body.innerText.length') if f else 0; cek('buka '+a,t>150 and len(G)==n,str(t)+str(G[n:]))
        if a in('app-sipoin','app-sigap','app-pjok','app-jurnal'): g.screenshot(path=f'uji/a_{a}.png')
    f=None; g.goto(U+'#/buka/app-sipoin'); g.wait_for_timeout(1200); f=[x for x in g.frames if 'lokal/app-sipoin' in x.url][0]; f.click('#nav a[data-v=siswa]'); f.click('#sAdd'); f.fill('#f_nama','Murid Uji'); f.click('#fSave'); g.wait_for_timeout(500)
    g.goto(U+'#/beranda'); g.reload(); g.goto(U+'#/buka/app-sipoin'); g.wait_for_timeout(1200); f=[x for x in g.frames if 'lokal/app-sipoin' in x.url][0]; cek('data di dalam aplikasi bertahan',f.evaluate("localStorage.getItem('sipoin_murid_v1').includes('Murid Uji')"))
    g.goto(U+'#/buka/app-sigap'); g.wait_for_timeout(1200); f=[x for x in g.frames if 'lokal/app-sigap' in x.url][0]; cek('pustaka SIGAP',f.evaluate('typeof jspdf+typeof JSZip+typeof XLSX')=='objectfunctionobject')
    # ZIP multi berkas
    g.goto(U+'#/aplikasi'); g.click('#tambah'); pilih(g,'dialog [data-pilih]','uji/multi.zip'); g.wait_for_timeout(400); cek('judul otomatis',g.input_value('dialog [name=nama]')=='Aplikasi Multi'); g.fill('dialog [name=kategori]','Kategori Baru'); g.click(OKB); g.wait_for_function('TA.s.app.length==12')
    i=g.evaluate("TA.s.app.find(a=>a.nama=='Aplikasi Multi').id"); g.goto(U+'#/buka/'+i); g.wait_for_timeout(900); f=[x for x in g.frames if 'lokal/'+i in x.url][0]; cek('ZIP banyak berkas berjalan',f.inner_text('#h')=='jalan' and f.evaluate("getComputedStyle(h).color")=='rgb(1, 2, 3)')
    g.goto(U+'#/aplikasi'); g.click('#tambah'); g.click('dialog [data-pilih]') if 0 else None; g.click(OKB); cek('tambah tanpa isian ditolak',g.locator('dialog[open]').count()==1 and g.evaluate('TA.s.app.length')==12)
    g.select_option('dialog [name=sumber]','url'); g.fill('dialog [name=nama]','Situs'); g.fill('dialog [name=url]','javascript:alert(1)'); g.click(OKB); g.wait_for_timeout(200); cek('javascript: ditolak',g.locator('dialog .keliru').count()==1); g.fill('dialog [name=url]','contoh.sch.id'); g.click(OKB); g.wait_for_function('TA.s.app.length==13'); cek('situs dirapikan',g.evaluate("TA.s.app.at(-1).url")=='https://contoh.sch.id/')
    # favorit, urut, sembunyi, hapus
    g.click('[data-fav=app-jurnal]'); g.wait_for_timeout(150); g.goto(U+'#/favorit'); cek('favorit',g.locator('.kapp').count()==1)
    g.goto(U+'#/aplikasi'); g.click('[data-lain=app-lingo]'); g.click('dialog [data-n="1"]'); g.wait_for_timeout(250); cek('urutan naik',g.evaluate("TA.s.app.findIndex(a=>a.id=='app-lingo')")==1)
    g.fill('#aq','ipa'); cek('cari aplikasi',g.locator('.kapp').count()==1); g.fill('#aq',''); g.fill('#gq','sigap'); cek('cari global',g.locator('#gh button').count()>=1); g.keyboard.press('Escape')
    n=unduh_n=None
    g.click('[data-lain=app-jurnal]'); n=unduh(g,'dialog [data-n="4"]','uji/satu.zip'); cek('unduh paket satu aplikasi','paket.json' in zipfile.ZipFile('uji/satu.zip').namelist())
    # catatan
    g.goto(U+'#/catatan'); g.click('#ct'); g.select_option('dialog [name=jenis]','agenda'); g.fill('dialog [name=judul]','Rapat <b>orang tua</b>'); g.click(OKB); cek('agenda wajib tanggal',g.locator('dialog .keliru').count()==1); g.fill('dialog [name=tanggal]','2026-12-20'); g.fill('dialog [name=jam]','08:30'); g.fill('dialog [name=isi]','=1+1 & "kutip"; baris\nkedua'); g.click(OKB); g.wait_for_selector('.cat'); cek('teks HTML tidak dijalankan',g.locator('.cat h3 b').count()==0 and '<b>' in g.inner_text('.cat h3'))
    g.evaluate("async()=>{await TA.db.simpan('catatan',Array.from({length:60},(_,i)=>({id:'x'+i,userId:'lokal',jenis:i%2?'tugas':'catatan',judul:'Uji '+i,tanggal:i%3?'2027-01-'+dua(i%28+1):'',jam:'',isi:'Keterangan cukup panjang untuk menguji pemenggalan baris pada kolom dokumen nomor '+i,status:i%4?'belum':'selesai',dibuat:i,diubah:i})));await TA.muatAku();TA.gambar()}")
    cek('pagination',g.locator('.cat').count()==10); g.click('[data-hlm="2"]'); cek('halaman 2','Halaman 2 dari 7' in g.inner_text('.hlm'))
    g.click('[data-hlm="1"]'); g.select_option('#cj','agenda'); cek('saring jenis',g.locator('.cat').count()==1); cek('pengingat terlewat',g.locator('.cat strong').count()==1); g.select_option('#cj','')
    for k in ['pdf','docx','xlsx','csv','json']:
        g.click('#ce'); g.check(f'dialog [value={k}]',force=True); g.select_option('#ea','landscape' if k=='docx' else 'portrait'); g.select_option('#ek','f4'); n=unduh(g,OKB,f'uji/e.{k}'); cek('unduh '+k,n.endswith('.'+k),n); g.wait_for_timeout(150)
    n0=g.evaluate('TA.s.cat.length')
    for k in ['json','csv','xlsx']:
        g.evaluate("async()=>{await TA.db.hapus('catatan',TA.s.cat.map(c=>c.id));await TA.muatAku();TA.gambar()}"); pilih(g,'#ci',f'uji/e.{k}'); g.wait_for_selector('dialog .tabel',timeout=15000); g.click(OKB); g.wait_for_timeout(500); r=g.evaluate("[TA.s.cat.length,TA.s.cat.find(c=>c.jenis=='agenda')?.tanggal,TA.s.cat.find(c=>c.jenis=='agenda')?.jam,TA.s.cat.filter(c=>c.status=='selesai'&&c.jenis!='catatan').length]"); cek('impor '+k,r[:3]==[n0,'2026-12-20','08:30'],str(r))
    pilih(g,'#ci','uji/e.json'); g.wait_for_selector('dialog[open]'); cek('impor kembar dilewati','0 catatan baru' in g.inner_text('dialog') ); g.keyboard.press('Escape')
    pilih(g,'#ci','uji/palsu.png'); g.wait_for_timeout(200); cek('impor berkas salah ditolak',g.locator('.kabar.salah').count()>=1)
    # identitas/logo
    g.goto(U+'#/pengaturan/identitas'); pilih(g,'#lu','uji/logo.png'); g.wait_for_selector('.pv-logo img'); pilih(g,'#fu','uji/logo.png'); g.wait_for_selector('#fh'); cek('logo & favicon',g.get_attribute('#fv','href').startswith('blob:'))
    pilih(g,'#lu','uji/palsu.png'); g.wait_for_timeout(300); cek('gambar palsu ditolak',g.locator('.kabar.salah').count()>=1)
    g.click('#la'); g.fill('dialog [name=s]','130'); g.click(OKB); g.wait_for_timeout(250); cek('atur logo',g.evaluate('TA.s.set.logoAtur.s')==130)
    g.fill('[name=namaApp]','Ruang Uji'); g.fill('[name=instansi]','SMP Uji Coba'); g.fill('[name=alamat]','Jl. Contoh No. 1'); g.click('.sisi nav a[href="#/aplikasi"]'); g.wait_for_timeout(200); cek('peringatan belum disimpan',g.locator('dialog[open]').count()==1); g.click('dialog footer .btn >> nth=0'); g.wait_for_timeout(150); cek('isian tetap ada setelah batal pindah',g.input_value('[name=namaApp]')=='Ruang Uji'); g.click('[data-simpan]'); g.wait_for_timeout(300); cek('nama tampil di sisi',g.inner_text('.merek b')=='Ruang Uji')
    g.locator('[name=kt]').uncheck(force=True); g.click('[data-simpan]'); g.wait_for_timeout(250); cek('kredit hilang tanpa ruang',g.locator('.kredit').count()==0 and g.locator('.kaki').bounding_box() is None); g.locator('[name=kt]').check(force=True); g.click('[data-simpan]'); g.wait_for_timeout(250); cek('kredit tampil','Suriani' in g.inner_text('.kredit'))
    cek('nama pembuat tidak bisa diubah',g.locator('[name=kp]').count()==0)
    g.evaluate("TA.simpanSet({kredit:{...TA.s.set.kredit,pembuat:'Orang Lain'}})"); g.reload(); g.wait_for_selector('.kredit'); cek('nama pembuat tetap walau data diubah','Orang Lain' not in g.inner_text('.kredit') and 'M. Nasrullah' in g.inner_text('.kredit'))
    # menu
    g.goto(U+'#/pengaturan/menu'); g.click('#mt'); g.fill('dialog [name=label]','Tata Tertib'); g.select_option('dialog [name=induk]','m-kontak'); g.select_option('dialog [name=jenis]','teks'); g.fill('dialog [name=t_teks]','Isi tata tertib'); g.click('dialog [data-ikon]'); pilih(g,'dialog [data-unggah]','uji/jahat.svg'); g.wait_for_timeout(400); g.locator('dialog').last.locator('footer [type=submit]').click(); g.wait_for_timeout(200); g.click(OKB); g.wait_for_timeout(400)
    s=g.evaluate("(async()=>{const a=await TA.db.semua('aset');return (await Promise.all(a.map(x=>x.mime.includes('svg')?x.blob.text():''))).join('')})()"); cek('SVG dibersihkan',s and not re.search('script|onload|onclick|javascript|jahat',s) and 'circle' in s and not g.evaluate('window.KENA'),s)
    g.click('.lipat[data-grup=m-kontak]'); g.click('.anak a:has-text("Tata Tertib")'); g.wait_for_timeout(150); cek('submenu ke halaman tulisan',g.inner_text('.tulisan')=='Isi tata tertib'); cek('ikon kustom di sisi',g.locator('.anak .ikon img').count()==1)
    g.goto(U+'#/pengaturan/menu'); g.locator('[data-aktif=m-favorit]').uncheck(force=True); g.wait_for_timeout(150); cek('menu nonaktif',g.locator('.sisi a[href="#/favorit"]').count()==0); g.click('[data-turun=m-beranda]'); g.wait_for_timeout(200); cek('urut menu',g.evaluate("TA.s.menu.filter(m=>!m.induk)[1].id")=='m-beranda'); g.click('[data-hapus=m-aktivitas]'); g.click(OKB); g.wait_for_timeout(200); cek('hapus menu',g.locator('.sisi a[href="#/aktivitas"]').count()==0)
    # tautan
    g.goto(U+'#/pengaturan/tautan')
    for j,v,h in [('whatsapp','0812 3456 7890','https://wa.me/6281234567890'),('instagram','@guru.ku','https://www.instagram.com/guru.ku'),('email','a@b.id','mailto:a@b.id'),('lokasi','SMPN 2 Paringin','https://www.google.com/maps/search/?api=1&query=SMPN%202%20Paringin')]:
        g.click('#tt'); g.select_option('dialog [name=jenis]',j); g.fill('dialog [name=url]',v); g.locator('dialog .banyak input').first.check(force=True); g.click(OKB); g.wait_for_timeout(200); cek('tautan '+j,g.evaluate('TA.s.tautan.at(-1).url')==h,g.evaluate('TA.s.tautan.at(-1)?.url'))
    cek('tautan di atas & kaki',g.locator('.atas-taut a').count()==4 and g.locator('.kaki-taut a').count()==4); cek('tautan aman',g.get_attribute('.atas-taut a >> nth=0','rel')=='noopener noreferrer')
    # tema
    g.goto(U+'#/pengaturan/tampilan')
    for t in ['gelap','terang','malam','zamrud']: g.click(f'[data-t={t}]'); g.wait_for_timeout(80); cek('tema '+t,g.evaluate('document.documentElement.dataset.tema')==t)
    g.click('[data-a="#6a4fa3"]'); g.wait_for_timeout(80); g.reload(); g.wait_for_selector('.aksen'); cek('tema & aksen tersimpan',g.evaluate("[document.documentElement.dataset.tema,TA.s.pref.aksen].join()")=='zamrud,#6a4fa3')
    # beranda mati
    g.goto(U+'#/pengaturan/beranda'); g.locator('[name=dashboard]').uncheck(force=True); g.click('[data-simpan]'); cek('halaman awal wajib diganti',g.locator('.keliru').count()==1); g.select_option('[name=halamanAwal]','#/aplikasi'); g.click('[data-simpan]'); g.wait_for_timeout(200); g.goto(U); g.reload(); g.wait_for_timeout(500); cek('beranda nonaktif',g.locator('.hal-aplikasi').count()==1 and g.locator('.sisi a[href="#/beranda"]').count()==0)
    # cadangan -> hapus semua -> pulihkan
    g.goto(U+'#/pengaturan/data'); n=unduh(g,'#db','uji/cad.zip'); cek('nama cadangan',re.match(r'Cadangan-Ruang-Uji_\d{4}-\d\d-\d\d_\d{4}\.zip',n),n); g.wait_for_timeout(400)
    q="(async()=>{const o={};for(const t of TA.TABEL)o[t]=(await TA.db.semua(t)).length;return JSON.stringify(o)})()"; s0=g.evaluate(q)
    g.click('#dh'); g.fill('dialog [name=k]','HAPUS'); g.locator('dialog [name=a]').check(force=True); g.click(OKB); g.wait_for_selector('.hero',timeout=9000); g.wait_for_timeout(300); cek('hapus semua',g.evaluate("TA.s.app.length+Object.keys(TA.cad.lsApp()).length")==0)
    g.goto(U+'#/pengaturan/data'); pilih(g,'#dp','uji/palsu.png'); g.wait_for_timeout(300); cek('cadangan palsu ditolak',g.locator('.kabar.salah').count()>=1)
    pilih(g,'#dp','uji/cad.zip'); g.wait_for_selector('dialog .ringkas'); g.screenshot(path='uji/d_pulih.png'); g.check('dialog [value=ganti]'); g.locator('#pc').uncheck(force=True); g.click(OKB); g.wait_for_timeout(200); g.click(OKB); g.wait_for_function("TA.s.app?.length==13",timeout=20000); g.wait_for_timeout(500); s1=g.evaluate(q); cek('pulihkan sama persis',s0==s1,s0+s1)
    cek('logo & ikon pulih',g.locator('.merek img').count()==1 and g.evaluate("$('.merek img').naturalWidth")>0); cek('isian aplikasi pulih',g.evaluate("localStorage.getItem('sipoin_murid_v1').includes('Murid Uji')"))
    r=g.evaluate("new Promise(k=>{const r=indexedDB.open('multi-db');r.onsuccess=()=>{const q=r.result.transaction('t').objectStore('t').index('n').get('murid');q.onsuccess=async()=>{const v=[r.result.version,await q.result.b.text(),+q.result.w].join();r.result.close();k(v)}}})"); cek('IndexedDB aplikasi pulih',r=='2,halo,5',r)
    # gabung
    g.evaluate("async()=>{await TA.db.hapus('catatan',TA.s.cat[0].id);await TA.db.simpan('catatan',{id:'lokalbaru',userId:'lokal',jenis:'catatan',judul:'Baru',status:'belum',tanggal:'',diubah:9})}"); g.goto(U+'#/pengaturan/data'); g.wait_for_selector('#dp'); pilih(g,'#dp','uji/cad.zip'); g.locator('#pc').uncheck(force=True); g.click(OKB); g.wait_for_timeout(1500); g.wait_for_function("window.TA&&TA.s.cat",timeout=9000); cek('gabung menambah tanpa menghapus',g.evaluate("TA.s.cat.length")==json.loads(s0)['catatan']+1 and g.evaluate("TA.s.cat.some(c=>c.id=='lokalbaru')"))
    # cadangan jahat
    z=zipfile.ZipFile('uji/cad.zip'); d=json.loads(z.read('cadangan.json')); d['data']['tautan'].append({**d['data']['tautan'][0],'id':'jahat','url':'javascript:alert(1)'}); y=zipfile.ZipFile('uji/cadj.zip','w'); [y.writestr(n,json.dumps(d) if n=='cadangan.json' else z.read(n)) for n in z.namelist()]; y.close()
    g.goto(U+'#/pengaturan/data'); g.wait_for_selector('#dp'); pilih(g,'#dp','uji/cadj.zip'); g.locator('#pc').uncheck(force=True); g.click(OKB); g.wait_for_timeout(1500); g.wait_for_function("window.TA&&TA.s.cat"); cek('tautan berbahaya dalam cadangan dibuang',not g.evaluate("TA.s.tautan.some(t=>t.url.startsWith('javascript'))"))
    # login & peran
    g.goto(U+'#/pengaturan/pengguna'); g.click('#la'); g.fill('dialog [name=nama]','Admin Uji'); g.fill('dialog [name=username]','admin'); g.fill('dialog [name=s1]','rahasia1'); g.fill('dialog [name=s2]','beda'); g.click(OKB); g.wait_for_timeout(200); cek('sandi beda ditolak',g.locator('dialog .keliru').count()==1); g.fill('dialog [name=s2]','rahasia1'); g.click(OKB); g.wait_for_selector('.kode'); kode=g.inner_text('.kode'); g.locator('dialog').last.locator('footer .btn').click(); g.wait_for_selector('#pt')
    cek('sandi tidak tersimpan sebagai teks','rahasia1' not in g.evaluate("(async()=>JSON.stringify(await TA.db.semua('pengguna')))()"))
    g.click('#pt'); g.fill('dialog [name=nama]','Guru Uji'); g.fill('dialog [name=username]','guru'); g.fill('dialog [name=sandi]','gurupass'); g.click(OKB); g.wait_for_function('TA.s.pengguna.length==2')
    g.click('#pf'); g.click('#kl'); g.wait_for_selector('#fmasuk'); g.screenshot(path='uji/d_masuk.png'); g.goto(U+'#/pengaturan/data'); g.wait_for_timeout(200); cek('halaman terkunci saat keluar',g.locator('#fmasuk').count()==1)
    g.fill('#mu','guru'); g.fill('#ms','salah'); g.click('#fmasuk [type=submit]'); g.wait_for_function("$('#mk').textContent"); cek('sandi salah ditolak',True); g.fill('#ms','gurupass'); g.click('#fmasuk [type=submit]'); g.wait_for_selector('.sisi',timeout=8000)
    g.goto(U+'#/pengaturan/data'); g.wait_for_timeout(200); cek('guru tak bisa buka pengaturan admin',g.locator('#db').count()==0 and g.locator('.tema-kisi').count()==1); cek('guru: menu Pengaturan & kelola tersembunyi',g.locator('.sisi a[href="#/pengaturan"]').count()==0); g.goto(U+'#/aplikasi'); cek('guru tak bisa tambah aplikasi',g.locator('#tambah').count()==0 and g.locator('[data-lain]').count()==0); cek('catatan terpisah per akun',g.evaluate('TA.s.cat.length')==0)
    g.reload(); g.wait_for_selector('.sisi'); cek('sesi bertahan saat muat ulang',g.evaluate('TA.s.aku.username')=='guru')
    g.click('#pf'); g.click('#gs'); g.fill('dialog [name=l]','gurupass'); g.fill('dialog [name=b]','gurubaru'); g.fill('dialog [name=u]','gurubaru'); g.click(OKB); g.wait_for_timeout(900); g.click('#pf'); g.click('#kl'); g.wait_for_selector('#fmasuk'); g.fill('#mu','guru'); g.fill('#ms','gurubaru'); g.click('#fmasuk [type=submit]'); g.wait_for_selector('.sisi',timeout=8000); cek('ubah kata sandi',True)
    g.click('#pf'); g.click('#kl'); g.click('#lupa'); g.fill('dialog [name=u]','admin'); g.fill('dialog [name=k]',kode); g.fill('dialog [name=s]','sandibaru'); g.click(OKB); g.wait_for_selector('.sisi',timeout=9000); cek('pulih dengan kode',g.evaluate('TA.s.aku.username')=='admin'); cek('catatan lama tetap milik admin',g.evaluate('TA.s.cat.length')>50)
    # offline
    g.goto(U+'#/beranda'); g.reload(); g.wait_for_timeout(500); c.set_offline(True); g.goto(U); g.wait_for_selector('.sisi',timeout=8000); g.goto(U+'#/buka/app-pjok'); g.wait_for_timeout(1500); f=[x for x in g.frames if 'lokal/app-pjok' in x.url]; cek('offline: aplikasi terpasang terbuka',f and f[0].evaluate('document.body.innerText.length')>150)
    r=f[0].evaluate("""async()=>{const o=[];for(const u of ['https://cdn.jsdelivr.net/npm/docx@8.5.0/build/index.umd.js','https://cdn.jsdelivr.net/npm/pdfmake@0.2.10/build/pdfmake.min.js','https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js'])o.push(await new Promise(k=>{const s=document.createElement('script');s.src=u;s.onload=()=>k(1);s.onerror=()=>k(0);document.head.append(s)}));return o.concat(typeof docx,typeof pdfMake,typeof XLSX).join()}"""); cek('offline: pustaka unduhan aplikasi lama',r=='1,1,1,object,object,object',r)
    g.goto(U+'#/catatan'); g.click('#ce'); n=unduh(g,OKB,'uji/off.pdf'); cek('offline: unduh PDF',open('uji/off.pdf','rb').read(4)==b'%PDF'); c.set_offline(False)
    cek('tanpa galat JavaScript',not G,str(G[:6])); b.close()
    # satu berkas dari file://
    b=p.chromium.launch(); g=b.new_page(); G.clear(); pasang_dialog(g); g.goto('file:///home/claude/ta/hasil/Teman-Ajar-Ku.html#/aplikasi'); g.wait_for_selector('#paket'); pilih(g,'#paket','hasil/Paket-Aplikasi-Guru.zip'); g.click(OKB); g.wait_for_selector('.kapp',timeout=20000)
    for a in ['app-sipoin','app-pjok','app-sigap']:
        g.goto(f'file:///home/claude/ta/hasil/Teman-Ajar-Ku.html#/buka/{a}'); g.wait_for_timeout(1500); f=g.frames[-1]; cek('satu berkas: '+a,f.evaluate('document.body.innerText.length')>150)
        if a=='app-sipoin': f.click('#nav a[data-v=siswa]'); g.wait_for_timeout(200); cek('satu berkas: navigasi # di dalam aplikasi',f.is_visible('#v-siswa'))
    g.goto('file:///home/claude/ta/hasil/Teman-Ajar-Ku.html#/catatan'); g.click('#ic'); g.click('#ce'); n=unduh(g,OKB,'uji/sb.pdf'); cek('satu berkas: PDF',open('uji/sb.pdf','rb').read(4)==b'%PDF'); g.reload(); g.wait_for_timeout(600); cek('satu berkas: data bertahan',g.evaluate('TA.s.app.length')==11); cek('satu berkas: tanpa galat',not G,str(G[:5])); b.close()
print(sum(x[1] for x in H),'/',len(H))
