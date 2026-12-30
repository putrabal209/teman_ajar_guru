import shutil,subprocess,re,json,time
from playwright.sync_api import sync_playwright
D='/tmp/perbarui'; shutil.rmtree(D,ignore_errors=True); shutil.copytree('web',D)
s=subprocess.Popen(['python3','-m','http.server','8124','-d',D],stdout=-3,stderr=-3); time.sleep(1)
with sync_playwright() as p:
    b=p.chromium.launch(); c=b.new_context(viewport={'width':1280,'height':900}); g=c.new_page(); g.on('console',lambda m:print('K',m.text[:300])); g.on('pageerror',lambda e:print('E',e)); g.on('framenavigated',lambda f:print('NAV',f.url)); U='http://localhost:8124/'
    g.goto(U+'#/catatan'); g.click('#ic'); g.wait_for_selector('.cat'); g.reload(); g.wait_for_selector('.cat')
    def ub(f,a,z): t=open(f'{D}/{f}').read(); assert a in t,f; open(f'{D}/{f}','w').write(t.replace(a,z))
    ub('js/inti.js',"VERSI: '1.0.0'","VERSI: '1.1.0'"); ub('sw.js',"VERSI = '1.0.0'","VERSI = '1.1.0'"); ub('versi.json','{"versi":"1.0.0"','{"versi":"1.1.0"'); ub('js/db.js',"  }\n];","  },\n  (db, t) => t.objectStore('catatan').createIndex('tanggal', 'tanggal')\n];")
    g.goto(U+'#/pengaturan/versi'); g.click('#vc'); g.wait_for_function('TA.pembaruan.siap',timeout=15000); print('versi lama tetap dipakai sampai disetujui:',g.evaluate('TA.VERSI')); g.goto(U+'#/beranda'); g.goto(U+'#/pengaturan/versi'); g.click('#vp'); g.wait_for_timeout(3000); print(g.evaluate('[TA.VERSI,!!TA.s.cat,document.body.innerText.slice(0,200),navigator.serviceWorker.controller?.state]')); print(g.evaluate('navigator.serviceWorker.getRegistration().then(r=>[r.waiting?.state,r.active?.state])'))
    print('versi',g.evaluate('TA.VERSI'),'catatan utuh',g.evaluate('TA.s.cat.length'),'versi basis data',g.evaluate("indexedDB.databases().then(d=>d.find(x=>x.name=='teman-ajarku').version)"))
    # kontras teks utama tiap tema pada panel
    r=g.evaluate("""()=>{const L=c=>{const v=c.map(x=>{x/=255;return x<=.03928?x/12.92:((x+.055)/1.055)**2.4});return .2126*v[0]+.7152*v[1]+.0722*v[2]},cv=document.createElement('canvas').getContext('2d',{willReadFrequently:true});cv.canvas.width=cv.canvas.height=1;const px=(...cs)=>{cv.clearRect(0,0,1,1);cs.forEach(c=>{cv.fillStyle=c;cv.fillRect(0,0,1,1)});return [...cv.getImageData(0,0,1,1).data].slice(0,3)},K=(a,b)=>{a=L(a);b=L(b);return +((Math.max(a,b)+.05)/(Math.min(a,b)+.05)).toFixed(1)},o={};for(const t of TA.TEMA){document.documentElement.dataset.tema=t.id;const s=getComputedStyle(document.documentElement),v=n=>s.getPropertyValue('--'+n).trim();const pn=px(v('kanvas2'),v('panel2'));o[t.id]={teks:K(px(v('teks')),pn),teks2:K(px(v('teks2')),pn),teks2_dasar:K(px(v('teks2')),px(v('kanvas2'))),aksen:K(px(v('diaksen')),px(v('aksen'))),sisi:K(px(v('sisi-t')),px(v('sisi'))),hero:K([255,255,255],px(v('hero'))),stat:Math.min(...['k1','k2','k3','k4'].map(k=>K(px(v('kt')),px(v(k))))),merah:K(px(v('merah')),pn)}}return o}"""); 
    for k,v in r.items(): print(k,v)
    b.close()
s.terminate()
