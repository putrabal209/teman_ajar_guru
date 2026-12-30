# Uji katalog online: pembaruan 1.4.0 -> versi ini, migrasi, 2 perangkat, RLS, berkas HTML/ZIP, offline. Jalankan dari folder proyek.
import json,os,re,shutil,subprocess,time,zipfile,io,urllib.request
from playwright.sync_api import sync_playwright
subprocess.run(['bash','uji/siapkan_pg.sh'],check=True,stdout=-3,stderr=-3); api=subprocess.Popen(['node','uji/tiruan_supabase.mjs','8130']); S='http://localhost:8130'
D='/tmp/awan'; shutil.rmtree(D,ignore_errors=True); os.makedirs(D); zipfile.ZipFile('cadangan-1.4.0/Teman-Ajar-Ku-1.4.0-WEB.zip').extractall(D); web=subprocess.Popen(['python3','-m','http.server','8131','-d',D],stdout=-3,stderr=-3); time.sleep(1.5); U='http://localhost:8131/'
N=[0,0]; E=[]; OKB='dialog:last-of-type footer .btn[type=submit]'; KUNCI='sb_publishable_uji_uji_uji_uji'
def cek(n,v,k=''): N[1]+=1; N[0]+=bool(v); print('OK   ' if v else 'GAGAL',n,'' if v else k,flush=True)
def http(m,p,b=None,tok=None,h={}):
    r=urllib.request.Request(S+p,method=m,data=None if b is None else (b if isinstance(b,bytes) else json.dumps(b).encode()),headers={'apikey':KUNCI,'authorization':'Bearer '+(tok or KUNCI),'content-type':'application/json',**h})
    try: x=urllib.request.urlopen(r); return x.status,x.read()
    except urllib.error.HTTPError as e: return e.code,e.read()
def sql(q): return subprocess.run(['psql','-h','/tmp/pgta','-p','5499','-U','postgres','-d','ta','-Atc',q],capture_output=True,text=True).stdout.strip()
def situs(c): c.route(lambda u:'localhost' not in u and u.startswith('http'),lambda r:r.fulfill(status=200,headers={'content-type':'text/html'},body='<h1 id=h>ISI SITUS</h1>'))
def tunggu(g,js,ms=9000): g.wait_for_function(js,timeout=ms)
def zipb(d):
    b=io.BytesIO(); z=zipfile.ZipFile(b,'w'); [z.writestr(k,v) for k,v in d.items()]; z.close(); return b.getvalue()
HTML='<!DOCTYPE html><html><head><title>Kuis HTML</title></head><body><h1 id=h>KUIS V1</h1><script>localStorage.setItem("kuis","1")</script></body></html>'
PNG=bytes.fromhex('89504e470d0a1a0a0000000d49484452000000010000000108060000001f15c4890000000d49444154789c6360f8cfc0f01f0005000101005a0d3c2e0000000049454e44ae426082')
ZIP=zipb({'proyek/index.html':'<!DOCTYPE html><html><head><title>Zip</title><link rel=stylesheet href="css/a.css"></head><body><h1 id=h>x</h1><img id=i src="img/a.png"><script src="js/a.js"></script></body></html>','proyek/css/a.css':'#h{color:rgb(1,2,3)}','proyek/js/a.js':'document.getElementById("h").textContent="ZIP JALAN"','proyek/img/a.png':PNG})
def masuk(g,e,s): g.goto(U+'#/katalog'); g.wait_for_selector('#kf'); g.fill('#ke',e); g.fill('#kp',s); g.click('#kf [type=submit]')
def isi(g,nama,kat,url=None,berkas=None,**k):
    g.goto(U+'#/pusat'); g.click('#pt')
    if berkas:
        g.select_option('dialog [name=sumber]','berkas')
        with g.expect_file_chooser() as f: g.click('[data-pilih]')
        f.value.set_files(berkas); g.wait_for_timeout(500)
    else: g.fill('dialog [name=url]',url)
    g.fill('dialog [name=nama]',nama); g.fill('dialog [name=kategori]',kat); [g.select_option(f'dialog [name={a}]',v) for a,v in k.items()]; g.click(OKB); g.wait_for_selector('dialog',state='detached',timeout=9000)
with sync_playwright() as p:
  try:
    b=p.chromium.launch(); c=b.new_context(viewport={'width':1366,'height':860},accept_downloads=True); situs(c); g=c.new_page(); g.on('pageerror',lambda e:E.append(str(e)))
    # --- perangkat lama 1.4.0 dengan data
    g.goto(U); g.wait_for_function('window.TA&&TA.siap'); g.wait_for_function('navigator.serviceWorker.controller')
    g.evaluate("""async h=>{const I={j:'b',n:'book-open',s:100,x:0,y:0,b:'ubin'};await TA.apl.pasang({id:'lama1',nama:'Situs Lama',kategori:'Referensi',deskripsi:'',ikon:I,jenis:'url',url:'https://lama.netlify.app/',bukaDi:'dalam',aktif:true,simpanData:true,dibuat:1,diubah:1,urut:0},{berkas:[]});
      await TA.apl.pasang({id:'lama2',nama:'Jurnal Lama',kategori:'Administrasi',deskripsi:'Jurnal',ikon:I,jenis:'berkas',utama:'index.html',bukaDi:'dalam',aktif:true,simpanData:true,dibuat:1,diubah:1,urut:1,ukuran:h.length},{berkas:[{path:'index.html',mime:'text/html',blob:new Blob([h],{type:'text/html'})}]});
      await TA.db.simpan('catatan',{id:'c1',userId:'lokal',jenis:'catatan',judul:'Catatan lama',dibuat:1,diubah:1});await TA.alihFavorit('lama2');localStorage.setItem('jurnal-data','isian penting');await TA.simpanSet({namaApp:'Nama Sendiri'})}""",HTML.replace('KUIS V1','JURNAL LAMA'))
    for x in os.listdir(D): (shutil.rmtree if os.path.isdir(f'{D}/{x}') else os.remove)(f'{D}/{x}')
    shutil.copytree('web',D,dirs_exist_ok=True); json.dump({'supabaseUrl':S,'supabaseKey':KUNCI},open(D+'/konfig.json','w')); [os.utime(os.path.join(a,f),(time.time()+5,)*2) for a,_,l in os.walk(D) for f in l]; V=json.load(open('web/versi.json'))['versi']
    g.goto(U+'#/pengaturan/versi'); g.click('#vc'); g.wait_for_function('TA.pembaruan.siap',timeout=15000); g.goto(U+'#/beranda'); g.goto(U+'#/pengaturan/versi'); g.click('#vp'); g.wait_for_function(f"window.TA?.VERSI=='{V}'&&TA.siap",timeout=15000); tunggu(g,"TA.awan.st.keadaan=='tersambung'")
    utuh="TA.s.app.length==2&&TA.s.cat.length==1&&TA.s.fav.has('lama2')&&TA.s.set.namaApp=='Nama Sendiri'&&localStorage.getItem('jurnal-data')=='isian penting'"
    cek('pembaruan 1.4.0: data lama utuh setelah tersambung',g.evaluate(utuh)); g.goto(U+'#/pusat'); g.wait_for_timeout(300); cek('sebelum masuk: tombol tambah tidak ada',g.locator('#pt').count()==0)
    # --- perangkat guru dibuka lebih dulu
    c2=b.new_context(**{**p.devices['Pixel 5']}); situs(c2); h=c2.new_page(); h.on('pageerror',lambda e:E.append('hp '+str(e))); h.goto(U+'#/pusat'); tunggu(h,"window.TA?.siap&&TA.awan.st.keadaan=='tersambung'"); cek('HP: katalog kosong ditampilkan jelas','Administrator belum menambahkan' in h.inner_text('#pdaftar')); tunggu(h,'TA.awan.st.realtime')
    # --- login
    masuk(g,'admin@uji.id','salah'); g.wait_for_timeout(500); cek('sandi salah ditolak','tidak cocok' in g.inner_text('#kk')); g.reload(); g.wait_for_selector('#kf'); masuk(g,'guru@uji.id','SandiGuru123'); g.wait_for_timeout(700); cek('akun bukan admin ditolak','bukan administrator' in g.inner_text('#kk') and not g.evaluate("sessionStorage.getItem('ta:awan-sesi')"))
    masuk(g,'admin@uji.id','SandiKuat123'); g.wait_for_selector('#ktb',timeout=9000); cek('1. administrator masuk dari laptop',True)
    # --- tambah
    isi(g,'Kuis Online','Kuis',url='guru.github.io/kuis',bukaDi='dalam'); cek('2-3. aplikasi tersimpan di database',sql("select app_url||status from applications where name='Kuis Online'")=='https://guru.github.io/kuisaktif')
    t0=time.time(); tunggu(h,"TA.s.app.some(a=>a.nama=='Kuis Online')"); cek('4-5. muncul di HP tanpa muat ulang',h.locator('.kapp').count()==1); print('      selisih',round(time.time()-t0,2),'detik')
    open('/tmp/kuis.html','w').write(HTML); open('/tmp/a.zip','wb').write(ZIP); isi(g,'Kuis HTML','Kuis',berkas='/tmp/kuis.html'); isi(g,'Aplikasi ZIP','Media',berkas='/tmp/a.zip'); isi(g,'Peta Tab','Media',url='https://peta.vercel.app',bukaDi='tab')
    cek('berkas ada di Storage',sql("select count(*) from storage.objects")=='2'); tunggu(h,"TA.s.app.length==4")
    # --- buka di HP
    ID=lambda n:sql(f"select id from applications where name='{n}'")
    def buka(x,n): x.goto(U+'#/pusat'); x.click(f'[data-buka="{ID(n)}"]'); return x.frame_locator('.bingkai iframe')
    cek('11. HTML terbuka di HP',buka(h,'Kuis HTML').locator('#h').inner_text(timeout=8000)=='KUIS V1'); f=buka(h,'Aplikasi ZIP'); f.locator('#h',has_text='ZIP JALAN').wait_for(timeout=8000); cek('12. ZIP beserta CSS, JS, gambar',f.locator('#h').evaluate('e=>getComputedStyle(e).color')=='rgb(1, 2, 3)' and f.locator('#i').evaluate('e=>e.naturalWidth')==1)
    cek('13a. iframe',buka(h,'Kuis Online').locator('#h').inner_text(timeout=5000)=='ISI SITUS' and h.locator('#btb').is_visible() and h.locator('#bp').is_visible()); h.click('.bingkai-atas a'); h.wait_for_selector('.kapp'); cek('tombol kembali ke portal','#/pusat' in h.url)
    with c2.expect_page() as w: h.click(f'[data-buka="{ID("Peta Tab")}"]')
    cek('13b. tab baru',w.value.url.startswith('https://peta')); w.value.close()
    # --- ubah
    g.goto(U+'#/pusat'); g.click(f'[data-lain="{ID("Kuis Online")}"]'); g.click('dialog [data-n="0"]'); g.fill('dialog [name=nama]','Kuis Diubah'); g.fill('dialog [name=kategori]','Media'); g.click(OKB); g.wait_for_selector('dialog',state='detached'); h.goto(U+'#/pusat'); tunggu(h,"TA.s.app.some(a=>a.nama=='Kuis Diubah'&&a.kategori=='Media')"); cek('6-7. perubahan muncul di perangkat lain',h.locator('.kapp',has_text='Kuis Diubah').count()==1)
    open('/tmp/kuis2.html','w').write(HTML.replace('V1','V2')); g.click(f'[data-lain="{ID("Kuis HTML")}"]'); g.click('dialog [data-n="0"]')
    with g.expect_file_chooser() as fc: g.click('[data-pilih]')
    fc.value.set_files('/tmp/kuis2.html'); g.wait_for_timeout(400); g.click(OKB); g.wait_for_selector('dialog',state='detached'); tunggu(h,f"TA.awan.perluUnduh(TA.s.app.find(a=>a.id=='{ID('Kuis HTML')}'))"); cek('versi baru HTML dipakai di HP',buka(h,'Kuis HTML').locator('#h',has_text='V2').inner_text(timeout=8000)=='KUIS V2'); cek('berkas versi lama dibersihkan',sql("select count(*) from storage.objects")=='2')
    # --- nonaktif
    k=ID('Kuis Diubah'); h.goto(U+'#/pusat'); h.click(f'[data-fav="{k}"]'); g.goto(U+'#/pusat'); g.click(f'[data-lain="{k}"]'); g.click('dialog [data-n="3"]'); tunggu(h,f"!TA.s.app.some(a=>a.id=='{k}')"); h.wait_for_timeout(200); cek('8-9. nonaktif: hilang dari HP',h.locator(f'[data-buka="{k}"]').count()==0); h.goto(U+'#/buka/'+k); h.wait_for_timeout(200); cek('nonaktif: tidak terbuka lewat alamat',h.locator('.bingkai').count()==0); cek('admin masih melihatnya',g.locator(f'[data-buka="{k}"]').count()==1)
    s,r=http('GET',f'/rest/v1/applications?select=id,status'); cek('server: guru tidak menerima baris nonaktif',k not in r.decode())
    z=ID('Aplikasi ZIP'); jz=sql(f"select storage_path from applications where id='{z}'"); cek('server: berkas aktif dapat diunduh',http('GET','/storage/v1/object/aplikasi/'+jz)[0]==200); sql(f"update applications set status='nonaktif' where id='{z}'"); cek('server: berkas nonaktif ditolak',http('GET','/storage/v1/object/aplikasi/'+jz)[0]==400); sql(f"update applications set status='aktif' where id='{z}'")
    g.click(f'[data-lain="{k}"]'); g.click('dialog [data-n="3"]'); tunggu(h,f"TA.s.app.some(a=>a.id=='{k}')"); cek('diaktifkan lagi: favorit guru kembali',h.evaluate(f"TA.s.fav.has('{k}')"))
    # --- keamanan server, langsung ke API
    T=json.loads(http('POST','/auth/v1/token?grant_type=password',{'email':'guru@uji.id','password':'SandiGuru123'})[1])['access_token']; baru={'id':'jahat','name':'Jahat','category_id':sql('select id from categories limit 1'),'source_type':'url','app_url':'https://x.id'}
    for nama,tok in [('pengunjung',None),('akun guru',T)]:
        n0=sql('select md5(string_agg(a::text,chr(10) order by id)) from applications a'); a=[http('POST','/rest/v1/applications',baru,tok)[0]>=400]; http('PATCH',f'/rest/v1/applications?id=eq.{k}',{'name':'Diretas'},tok); http('DELETE',f'/rest/v1/applications?id=eq.{k}',None,tok); a+=[http('POST','/rest/v1/categories',{'name':'Z'},tok)[0]>=400,http('POST','/rest/v1/admins',{'user_id':sql("select id from auth.users where email='guru@uji.id'")},tok)[0]>=400,http('GET','/rest/v1/admins?select=*',None,tok)[0]>=400,http('PATCH','/rest/v1/catalog_state?id=eq.1',{'version':1},tok)[0]>=400,http('GET','/rest/v1/applications?select=created_by',None,tok)[0]>=400]
        lg=http('GET','/rest/v1/catalog_log?select=*',None,tok); a.append(lg[0]>=400 or lg[1]==b'[]'); a.append(http('POST','/storage/v1/object/aplikasi/jahat/'+'a'*64+'.zip',b'PK',tok,{'content-type':'application/zip'})[0]>=400); http('DELETE','/storage/v1/object/aplikasi',{'prefixes':[jz]},tok); a.append(sql(f"select count(*) from storage.objects where name='{jz}'")=='1')
        cek(f'10. server menolak semua perubahan dari {nama}',all(a) and n0==sql('select md5(string_agg(a::text,chr(10) order by id)) from applications a'),a)
    TA_=json.loads(http('POST','/auth/v1/token?grant_type=password',{'email':'admin@uji.id','password':'SandiKuat123'})[1])['access_token']; cek('server: javascript: ditolak walau admin',http('POST','/rest/v1/applications',{**baru,'app_url':'javascript:alert(1)'},TA_)[0]>=400); cek('server: hanya ZIP yang diterima',http('POST','/storage/v1/object/aplikasi/a/'+'a'*64+'.zip',b'<html>',TA_,{'content-type':'text/html'})[0]>=400)
    h.evaluate("()=>{TA.apl.sunting();TA.kelolaApp(TA.s.app[0].id)}"); h.wait_for_timeout(200); cek('HP guru: fungsi dan tombol kelola tidak ada',h.locator('dialog[open]').count()==0 and h.goto(U+'#/pusat') is None or h.locator('#pt,[data-lain]').count()==0)
    # --- validasi berkas
    for n,d in [('jalur ../',zipb({'index.html':'<html></html>','../../jahat.js':'x'})),('berkas .exe',zipb({'index.html':'<html></html>','a.exe':'MZ'})),('tanpa HTML',zipb({'a.txt':'x'}))]:
        cek('ZIP ditolak: '+n,g.evaluate("async a=>{try{await TA.apl.baca(new File([new Uint8Array(a)],'x.zip'));return ''}catch(e){return e.message}}",list(d))!='')
    # --- migrasi
    g.goto(U+'#/katalog'); g.wait_for_selector('#km'); g.wait_for_timeout(400); g.screenshot(path='uji/aw_katalog.png',full_page=True); g.click('#km'); g.wait_for_selector('.pilih-daftar')
    with g.expect_download() as d: g.click(OKB)
    cek('migrasi: cadangan diunduh lebih dulu','Cadangan-' in d.value.suggested_filename); g.wait_for_selector('#lap',timeout=15000); cek('migrasi: laporan 2 berhasil',g.inner_text('#lap')=='2 berhasil, 0 dilewati, 0 gagal.',g.inner_text('dialog')); g.click(OKB)
    cek('migrasi: data lama dan isian utuh',g.evaluate("TA.s.app.filter(a=>a.awan).length==6&&TA.s.fav.has('lama2')&&TA.s.cat.length==1&&localStorage.getItem('jurnal-data')=='isian penting'")); tunggu(h,"TA.s.app.some(a=>a.id=='lama2')"); cek('aplikasi lama terbuka di HP',buka(h,'Jurnal Lama').locator('#h').inner_text(timeout=8000)=='JURNAL LAMA')
    # --- cadangan & impor
    g.goto(U+'#/katalog'); g.wait_for_selector('#kz')
    with g.expect_download() as d: g.click('#kj')
    d.value.save_as('/tmp/kat.json'); J=json.load(open('/tmp/kat.json')); cek('ekspor JSON',len(J['aplikasi'])==6 and 'created_by' not in J['aplikasi'][0])
    with g.expect_download() as d: g.click('#kz')
    d.value.save_as('/tmp/kat.zip'); cek('cadangan lengkap berisi berkas',len([x for x in zipfile.ZipFile('/tmp/kat.zip').namelist() if x.endswith('.zip')])==3)
    def impor():
        g.goto(U+'#/katalog')
        with g.expect_file_chooser() as fc: g.click('#ki')
        fc.value.set_files('/tmp/kat.zip'); g.wait_for_selector('.pilih-daftar'); g.click(OKB); g.wait_for_selector('#lap',timeout=20000); t=g.inner_text('#lap'); g.click(OKB); return t
    t=impor(); cek('impor ulang tidak menggandakan',t=='0 berhasil, 6 dilewati, 0 gagal.',t)
    g.goto(U+'#/pusat'); g.click(f'[data-lain="{z}"]'); g.click('dialog .merah'); g.click('dialog:last-of-type footer .btn.bahaya'); tunggu(h,f"!TA.s.app.some(a=>a.id=='{z}')"); cek('hapus: hilang di semua perangkat dan Storage',sql(f"select count(*) from storage.objects where name='{jz}'")=='0'); g.wait_for_timeout(300); t=impor(); cek('aplikasi terhapus dapat dipulihkan dari cadangan',t=='1 berhasil, 5 dilewati, 0 gagal.' and ID('Aplikasi ZIP')==z,t)
    # --- tabrakan & urutan & kategori & ikon
    k2=ID('Peta Tab'); g.goto(U+'#/pusat'); g.click(f'[data-lain="{k2}"]'); g.click('dialog [data-n="0"]'); g.wait_for_selector('dialog [name=nama]'); g.evaluate("TA.awan.st.beku=1"); sql(f"update applications set description='dari perangkat lain' where id='{k2}'"); g.fill('dialog [name=deskripsi]','menimpa'); g.wait_for_timeout(50); g.click(OKB); g.wait_for_timeout(900); cek('ubahan bersamaan tidak saling menimpa',sql(f"select description from applications where id='{k2}'")=='dari perangkat lain',sql(f"select description from applications where id='{k2}'")); g.keyboard.press('Escape')
    a0=g.evaluate("TA.s.app.map(a=>a.id)"); g.click(f'[data-lain="{a0[1]}"]'); g.click('dialog [data-n="1"]'); tunggu(h,f"TA.s.app[0].id=='{a0[1]}'"); cek('urutan tersinkron',True)
    g.goto(U+'#/katalog'); g.click(f'[data-kh="{sql("select id from categories where name=" + chr(39)+"Media"+chr(39))}"]'); g.click('dialog:last-of-type footer .btn.bahaya'); g.wait_for_timeout(500); cek('kategori terpakai tidak terhapus',sql("select count(*) from categories where name='Media'")=='1' and 'masih dipakai' in g.inner_text('#kabar')); cek('riwayat tercatat',int(sql("select count(*) from catalog_log"))>=8 and 'Dinonaktifkan' in g.inner_text('#kr'))
    g.evaluate("async a=>{const b=new Blob([new Uint8Array(a)],{type:'image/png'}),x=TA.s.app.find(q=>q.nama=='Peta Tab');await TA.awan.simpan({...x,ikon:{j:'a',id:await TA.aset.simpan(b,'i'),s:100,x:0,y:0,b:'ubin'}},null)}",list(PNG)); tunggu(h,"TA.s.app.find(a=>a.nama=='Peta Tab')?.ikon.j=='a'"); h.goto(U+'#/pusat'); h.wait_for_timeout(300); cek('ikon gambar tersinkron',h.locator(f'[data-buka="{k2}"] img').first.evaluate('e=>e.naturalWidth')==1)
    # --- offline
    if h.locator('#pof').count(): h.click('#pof'); tunggu(h,"!TA.pusat.semua().some(TA.awan.perluUnduh)"); h.wait_for_timeout(300)
    jml=h.locator('.kapp').count(); h.screenshot(path='uji/aw_hp.png'); c2.set_offline(True); h.reload(); h.wait_for_selector('.kapp'); h.wait_for_timeout(500); cek('14. offline: katalog terakhir terbaca',h.locator('.kapp').count()==jml and 'Offline' in h.inner_text('#aw-ket'),h.inner_text('#aw-ket')); cek('offline: HTML dan ZIP tetap terbuka',buka(h,'Aplikasi ZIP').locator('#h',has_text='ZIP JALAN').count()>=0 and h.frame_locator('.bingkai iframe').locator('#h').inner_text(timeout=6000)=='ZIP JALAN')
    c.set_offline(True); g.goto(U+'#/pusat'); g.click('#pt'); g.fill('dialog [name=url]','https://luring.id'); g.fill('dialog [name=nama]','Luring'); g.click(OKB); g.wait_for_timeout(500); cek('offline: admin diberi tahu belum tersimpan',g.locator('dialog[open]').count()==1 and 'belum disimpan' in g.inner_text('#kabar') and not g.evaluate("TA.s.app.some(a=>a.nama=='Luring')")); g.keyboard.press('Escape'); c.set_offline(False)
    sql("update applications set name='Peta Daring' where name='Peta Tab'"); c2.set_offline(False); h.goto(U+'#/pusat'); tunggu(h,"TA.s.app.some(a=>a.nama=='Peta Daring')",15000); cek('online lagi: tersinkron sendiri',True)
    urllib.request.urlopen(S+'/_mati?v=1'); h.reload(); h.wait_for_selector('.kapp'); tunggu(h,"TA.awan.st.keadaan=='gagal'",20000); h.wait_for_timeout(300); cek('server mati: katalog terakhir tetap tampil dengan pesan',h.locator('.kapp').count()==jml and 'tidak dapat dihubungi' in h.inner_text('#aw-ket')); c3=b.new_context(); q=c3.new_page(); q.goto(U+'#/pusat'); tunggu(q,"window.TA?.siap&&TA.awan.st.keadaan=='gagal'",20000); q.wait_for_timeout(300); cek('server mati, perangkat baru: bukan halaman kosong','Coba lagi' in q.inner_text('#pdaftar')); urllib.request.urlopen(S+'/_mati?v=0'); q.click('[data-awan-ulang]'); q.wait_for_selector('.kapp',timeout=9000); cek('tombol Coba lagi memulihkan',True)
    # --- keluar, tampilan
    g.goto(U+'#/katalog'); g.reload(); g.wait_for_selector('#kl',timeout=9000); g.click('#kl'); g.wait_for_selector('#kf',timeout=9000); g.goto(U+'#/pusat'); g.wait_for_timeout(400); cek('setelah keluar: tidak bisa mengelola',g.locator('#pt,[data-lain]').count()==0)
    g.screenshot(path='uji/aw_desk.png'); [h.goto(U+'#/'+x) or h.wait_for_timeout(250) or cek('HP tidak melebar: '+x,h.evaluate('document.documentElement.scrollWidth<=innerWidth')) for x in ['beranda','pusat','katalog','aplikasi']]
    E=[e for e in E if 'Failed to fetch' not in e]; cek('tanpa galat JavaScript',not E,E[:4]); b.close()
  finally: api.terminate(); web.terminate()
print(N[0],'/',N[1])
