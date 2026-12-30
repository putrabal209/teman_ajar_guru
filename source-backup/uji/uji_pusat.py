# Uji Pusat Aplikasi, katalog bersama, hak akses, dan pembaruan 1.3.0 ke versi ini. Jalankan dari folder proyek.
import json,shutil,subprocess,time,zipfile,os,sys
from playwright.sync_api import sync_playwright
D='/tmp/pusat'; shutil.rmtree(D,ignore_errors=True); os.makedirs(D); LAMA=sys.argv[1] if len(sys.argv)>1 else 'cadangan-1.3.0/Teman-Ajar-Ku-1.3.0-WEB.zip'
zipfile.ZipFile(LAMA).extractall(D); s=subprocess.Popen(['python3','-m','http.server','8126','-d',D],stdout=-3,stderr=-3); time.sleep(1)
U='http://localhost:8126/'; N=[0,0]; E=[]; OKB='dialog:last-of-type footer .btn[type=submit]'
def cek(n,v,k=''): N[1]+=1; N[0]+=bool(v); print('OK  ' if v else 'GAGAL',n,'' if v else k)
def rute(c):
    def f(r):
        u=r.request.url
        if 'mati.' in u: return r.abort()
        h={'content-type':'text/html'}
        if 'tolak.' in u: h['x-frame-options']='DENY'
        r.fulfill(status=200,headers=h,body='<h1 id=h>ISI SITUS</h1>')
    c.route(lambda u:'localhost' not in u and u.startswith('http'),f)
def tambah(g,nama,url,kat='Uji Online',buka='dalam',st='aktif'):
    g.goto(U+'#/pusat'); g.click('#pt'); g.fill('dialog [name=nama]',nama); g.fill('dialog [name=url]',url); g.fill('dialog [name=kategori]',kat); g.select_option('dialog [name=bukaDi]',buka); g.select_option('dialog [name=status]',st); g.click(OKB); g.wait_for_timeout(350)
with sync_playwright() as p:
  try:
    b=p.chromium.launch(); c=b.new_context(viewport={'width':1366,'height':860},accept_downloads=True); rute(c); g=c.new_page(); g.on('pageerror',lambda e:E.append(str(e)))
    # data di versi lama
    g.goto(U); g.wait_for_function('window.TA&&TA.siap'); g.wait_for_function('navigator.serviceWorker.controller')
    g.evaluate("""async()=>{await TA.apl.pasang({id:'lama1',nama:'Situs Lama',kategori:'Referensi',deskripsi:'',ikon:{j:'b',n:'book-open'},jenis:'url',url:'https://lama.netlify.app/',bukaDi:'dalam',aktif:true,simpanData:true,dibuat:1,diubah:1,urut:0},{berkas:[]});await TA.db.simpan('catatan',{id:'c1',userId:'lokal',jenis:'catatan',judul:'Catatan lama',dibuat:1,diubah:1});await TA.alihFavorit('lama1');await TA.simpanSet({namaApp:'Nama Sendiri'})}""")
    for x in os.listdir(D): (shutil.rmtree if os.path.isdir(f'{D}/{x}') else os.remove)(f'{D}/{x}')
    shutil.copytree('web',D,dirs_exist_ok=True); [os.utime(os.path.join(a,f),(time.time()+5,)*2) for a,_,l in os.walk(D) for f in l]; V=json.load(open('web/versi.json'))['versi']
    g.goto(U+'#/pengaturan/versi'); g.click('#vc'); g.wait_for_function('TA.pembaruan.siap',timeout=15000); g.goto(U+'#/beranda'); g.goto(U+'#/pengaturan/versi'); g.click('#vp'); g.wait_for_function(f"window.TA?.VERSI=='{V}'&&TA.siap",timeout=15000)
    cek('pembaruan: data lama utuh',g.evaluate("TA.s.app.length==1&&TA.s.cat.length==1&&TA.s.fav.has('lama1')&&TA.s.set.namaApp=='Nama Sendiri'"))
    cek('menu Pusat Aplikasi muncul di pengguna lama',g.locator('.sisi a[href="#/pusat"]').count()==1); cek('tema bawaan menjadi Spirit',g.evaluate("document.documentElement.dataset.tema")=='spirit')
    g.goto(U+'#/pusat'); cek('aplikasi URL lama tampil di pusat',g.locator('.kapp').count()==1 and 'Netlify' in g.inner_text('.kapp'))
    # kelola
    tambah(g,'Kuis GitHub','guru.github.io/kuis','Kuis'); tambah(g,'Peta Vercel','https://peta.vercel.app','Peta','tab'); tambah(g,'Situs Menolak','https://tolak.contoh.id'); tambah(g,'Situs Mati','https://mati.contoh.id'); tambah(g,'Nanti','https://nanti.contoh.id',st='segera'); tambah(g,'Dirawat','https://rawat.contoh.id',st='pemeliharaan')
    cek('tambah 6 aplikasi',g.evaluate('TA.pusat.online().length')==7,g.evaluate('TA.pusat.online().length')); t=g.inner_text('#pdaftar'); cek('asal hosting dikenali',all(x in t for x in ['GitHub Pages','Vercel','Netlify'])); cek('status tampil','Segera hadir' in t and 'Pemeliharaan' in t)
    g.click('#pt'); g.fill('dialog [name=nama]','X'); g.fill('dialog [name=url]','javascript:alert(1)'); g.click(OKB); g.wait_for_timeout(150); cek('skema berbahaya ditolak',g.locator('dialog .keliru').count()>=1); g.fill('dialog [name=url]','https://peta.vercel.app/'); g.click(OKB); g.wait_for_timeout(150); cek('alamat kembar ditolak','sudah dipakai' in g.inner_text('dialog')); g.keyboard.press('Escape')
    tambah(g,'Repo','https://github.com/a/b'); cek('github.com otomatis tab baru',g.evaluate("TA.s.app.find(a=>a.nama=='Repo').bukaDi")=='tab')
    g.fill('#pq','kuis'); cek('cari',g.locator('.kapp').count()==1); g.fill('#pq',''); g.click('.keping [data-kat=Peta]'); cek('kategori',g.locator('.kapp').count()==1); g.click('.keping [data-kat=""]'); g.select_option('#ps','segera'); cek('saring status',g.locator('.kapp').count()==1); g.select_option('#ps',''); g.click('#pf2'); cek('saring favorit',g.locator('.kapp').count()==1); g.click('#pf2')
    g.click('#pc2'); g.wait_for_function("TA.pusat.koneksi.size==8",timeout=20000); g.wait_for_timeout(300); cek('cek koneksi membedakan situs mati',g.evaluate("TA.pusat.koneksi.get(TA.s.app.find(a=>a.nama=='Situs Mati').id)+TA.pusat.koneksi.get(TA.s.app.find(a=>a.nama=='Kuis GitHub').id)")=='putusada')
    g.screenshot(path='uji/pu_desk.png')
    # membuka
    id=lambda n:g.evaluate("n=>TA.s.app.find(a=>a.nama==n).id",n)
    k=id('Kuis GitHub'); g.click(f'[data-buka="{k}"]'); g.wait_for_timeout(900); cek('iframe berjalan',g.frame_locator('.bingkai iframe').locator('#h').inner_text(timeout=4000)=='ISI SITUS')
    m=id('Situs Menolak'); g.goto(U+'#/buka/'+m); g.wait_for_timeout(700); g.screenshot(path='uji/pu_tolak.png')
    with c.expect_page() as w: g.click('#btb')
    cek('situs menolak iframe: tab baru',w.value.url.startswith('https://tolak')); w.value.close(); g.click('#bts'); g.wait_for_timeout(300); cek('selalu tab baru tersimpan',g.evaluate("n=>TA.db.ambil('aplikasi',n).then(a=>a.bukaDi)",m)=='tab')
    g.goto(U+'#/pusat')
    with c.expect_page() as w: g.click(f'[data-buka="{id("Peta Vercel")}"]')
    w.value.close(); g.wait_for_timeout(300); cek('riwayat terakhir dibuka',g.inner_text('.terkini div').split('\n')[0]=='Peta Vercel',g.inner_text('.terkini'))
    # nonaktif
    n=id('Dirawat'); g.click(f'[data-lain="{n}"]'); g.click('dialog [data-n="3"]'); g.wait_for_timeout(250); cek('nonaktifkan',g.evaluate("n=>TA.s.app.find(a=>a.id==n).aktif",n)==False)
    # katalog bersama
    g.click('#pk'); g.locator('dialog .pilih-daftar label',has_text='Situs Mati').locator('input').uncheck()
    with g.expect_download() as d: g.click(OKB)
    cek('nama berkas katalog',d.value.suggested_filename=='pusat.json'); d.value.save_as(D+'/pusat.json'); J=json.load(open(D+'/pusat.json')); cek('isi katalog',len(J['aplikasi'])==7)
    c2=b.new_context(); rute(c2); h=c2.new_page(); h.on('pageerror',lambda e:E.append('h '+str(e))); h.goto(U+'#/pusat'); h.wait_for_function("window.TA&&TA.siap&&TA.pusat.online().length==7",timeout=9000); h.wait_for_timeout(300); cek('perangkat lain menerima katalog',h.locator('.kapp').count()==7)
    h.reload(); h.wait_for_function('TA.siap'); h.wait_for_timeout(500); cek('tidak dobel saat dimuat ulang',h.evaluate('TA.s.app.length')==7)
    J['aplikasi'][1].update(nama='Kuis Baru',diubah=int(time.time()*1000)+5000); J['aplikasi'].pop(); json.dump(J,open(D+'/pusat.json','w')); h.evaluate("async()=>{await TA.alihFavorit(TA.s.app[0].id)}"); h.reload(); h.wait_for_function("window.TA?.siap&&TA.s.app.some(a=>a.nama=='Kuis Baru')&&TA.s.app.length==6",timeout=9000); cek('perubahan dan penarikan katalog berlaku, favorit tetap',h.evaluate('TA.s.fav.size')==1)
    x=h.evaluate('TA.s.app[0].id'); h.goto(U+'#/pusat'); h.click(f'[data-lain="{x}"]'); h.click('dialog .merah'); h.click('dialog:last-of-type footer .btn.bahaya'); h.wait_for_timeout(400); h.reload(); h.wait_for_function('TA.siap'); h.wait_for_timeout(500); cek('yang dihapus admin tidak muncul lagi',h.evaluate('TA.s.app.length')==5); h.click('#pb'); h.wait_for_timeout(600); cek('tampilkan lagi',h.evaluate('TA.s.app.length')==6)
    os.remove(D+'/pusat.json'); h.reload(); h.wait_for_function('TA.siap'); h.wait_for_timeout(500); cek('pusat.json hilang: aplikasi tetap ada',h.evaluate('TA.s.app.length')==6)
    open(D+'/pusat.json','w').write('{"format":"teman-ajarku-pusat","versi":1,"aplikasi":[{"id":"z","nama":"Jahat","url":"javascript:alert(1)"}]}'); h.reload(); h.wait_for_function('TA.siap'); h.wait_for_timeout(500); cek('katalog berbahaya ditolak seluruhnya',h.evaluate("TA.s.app.length==6&&!TA.s.app.some(a=>a.nama=='Jahat')")); os.remove(D+'/pusat.json')
    c2.set_offline(True); h.reload(); h.wait_for_selector('.kapp'); cek('offline: daftar pusat tetap terbuka',h.locator('.kapp').count()==6); h.click('#pc2'); h.wait_for_timeout(400); cek('offline dikenali','Perangkat offline' in h.inner_text('#pdaftar'))
    # guru
    g.evaluate("async()=>{const k=await TA.akun.kunci('rahasia1');await TA.db.simpan('pengguna',[{id:'a1',nama:'Admin',username:'admin',peran:'admin',aktif:true,kunci:k},{id:'g1',nama:'Guru',username:'guru',peran:'guru',aktif:true,kunci:k}]);await TA.simpanSet({login:true})}"); g.goto(U+'#/pusat'); g.reload(); g.wait_for_selector('#fmasuk'); g.fill('#mu','guru'); g.fill('#ms','rahasia1'); g.click('#fmasuk [type=submit]'); g.wait_for_selector('.sisi',timeout=9000); g.goto(U+'#/pusat'); g.wait_for_timeout(300)
    cek('guru: tanpa tombol kelola',g.locator('#pt,#pk,[data-lain],#pb').count()==0 and g.locator('.kapp').count()==7,g.locator('.kapp').count()); g.goto(U+'#/buka/'+n); g.wait_for_timeout(300); cek('guru: aplikasi nonaktif tak terbuka lewat alamat',g.locator('.bingkai').count()==0); g.goto(U+'#/pusat'); g.click(f'[data-buka="{id("Nanti")}"]'); g.wait_for_timeout(200); cek('guru: segera hadir tak terbuka','#/pusat' in g.url)
    g.evaluate("()=>{TA.apl.sunting();TA.kelolaApp(TA.s.app[0].id);TA.pusat.terbitkan()}"); g.wait_for_timeout(200); cek('guru: fungsi kelola menolak',g.locator('dialog[open]').count()==0)
    # tampilan
    c3=b.new_context(viewport={'width':390,'height':844},device_scale_factor=1.5); rute(c3); m=c3.new_page(); m.goto(U); m.wait_for_selector('.hero'); m.wait_for_timeout(500); m.screenshot(path='uji/pu_hp1.png'); cek('HP: beranda tak melebar',m.evaluate('document.documentElement.scrollWidth<=390'))
    m.evaluate("async j=>{await TA.pusat.selaras(j)}",J); m.goto(U+'#/pusat'); m.wait_for_timeout(500); m.screenshot(path='uji/pu_hp2.png'); cek('HP: pusat tak melebar',m.evaluate('document.documentElement.scrollWidth<=390'))
    g.set_viewport_size({'width':1366,'height':860}); g.goto(U+'#/beranda'); g.wait_for_timeout(500); g.screenshot(path='uji/pu_beranda.png'); cek('gambar beranda termuat',g.evaluate("[...document.querySelectorAll('.hero img')].length==2&&[...document.querySelectorAll('.hero img')].every(i=>i.naturalWidth>0)"))
    cek('tanpa galat JavaScript',not E,E[:4]); b.close()
  finally: s.terminate()
print(N[0],'/',N[1])
