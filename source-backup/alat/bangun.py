# bangun.py: menyiapkan web/ (pustaka, ikon, sw.js), versi satu berkas, dan ZIP siap unggah
import json,re,base64,shutil,os,glob,zipfile,sys
from pathlib import Path
A=Path(__file__).resolve().parent.parent; W=A/'web'; N=A/'npm/node_modules'; C=A/'npm/cdn/node_modules'
OUT=A/'hasil'; OUT.mkdir(exist_ok=True)
if N.exists():
    for s,d in [(N/'jszip/dist/jszip.min.js','jszip'),(N/'jspdf/dist/jspdf.umd.min.js','jspdf'),(N/'jspdf-autotable/dist/jspdf.plugin.autotable.min.js','autotable'),(N/'docx/dist/index.iife.js','docx'),(N/'exceljs/dist/exceljs.min.js','exceljs'),(N/'dompurify/dist/purify.min.js','purify'),(N/'@supabase/supabase-js/dist/umd/supabase.js','supabase'),(C/'pdfmake/build/pdfmake.min.js','cdn/pdfmake'),(C/'pdfmake/build/vfs_fonts.js','cdn/vfs_fonts'),(C/'docx8/build/index.umd.js','cdn/docx8'),(C/'xlsx/dist/xlsx.full.min.js','cdn/xlsx')]:
        t=s.read_text('utf-8'); (W/f'vendor/{d}.js').write_text(re.sub(r'\n?//# sourceMappingURL=.*','',t),'utf-8')
    for w in (400,600,700): shutil.copy(N/f'@fontsource/cabin/files/cabin-latin-{w}-normal.woff2',W/f'font/cabin-{w}.woff2')
versi=re.search(r"VERSI: '([^']+)'",(W/'js/inti.js').read_text()).group(1)
if json.loads((W/'versi.json').read_text())['versi']!=versi: sys.exit('versi.json dan js/inti.js tidak sama')
# ikon
if not (W/'ikon/ikon-512.png').exists() or '--ikon' in sys.argv:
    from playwright.sync_api import sync_playwright
    svg=re.search(r'TA\.logoSvg = `(.*?)`;',(W/'js/ilustrasi.js').read_text(),re.S).group(1)
    with sync_playwright() as p:
        b=p.chromium.launch(); 
        for n,s,r in [('ikon-192',192,'22%'),('ikon-512',512,'22%'),('ikon-maskable',512,'0')]:
            g=b.new_page(viewport={'width':s,'height':s}); k=.78 if 'mask' in n else 1
            g.set_content(f'<style>body{{margin:0;background:{"linear-gradient(#4aa5a8,#1f5f6b)" if k<1 else "transparent"};height:100vh;display:grid;place-items:center}}svg{{width:{k*100}%;display:block;border-radius:{r}}}</style>'+svg); g.screenshot(path=str(W/f'ikon/{n}.png'),omit_background=True)
        b.close()
inti=['./','index.html','manifest.webmanifest','css/app.css']+[str(p.relative_to(W)) for d in ('js','font','ikon','gambar') for p in sorted((W/d).glob('*'))]+[f'vendor/{n}.js' for n in ('purify','jszip','jspdf','autotable','docx','exceljs','supabase')]
cdn={'https://cdn.jsdelivr.net/npm/pdfmake@0.2.10/build/pdfmake.min.js':'vendor/cdn/pdfmake.js','https://cdn.jsdelivr.net/npm/pdfmake@0.2.10/build/vfs_fonts.js':'vendor/cdn/vfs_fonts.js','https://cdn.jsdelivr.net/npm/docx@8.5.0/build/index.umd.js':'vendor/cdn/docx8.js','https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js':'vendor/cdn/xlsx.js'}
(W/'sw.js').write_text((A/'alat/sw.tpl.js').read_text().replace('@VERSI@',versi).replace('@INTI@',json.dumps(inti)).replace('@CDN@',json.dumps(cdn,indent=1)))
# satu berkas
h=(W/'index.html').read_text(); b64=lambda p:base64.b64encode(p.read_bytes()).decode(); esc=lambda s:re.sub(r'</(script)',r'<\\/\1',s,flags=re.I).replace('<!--','<\\!--')
css=re.sub(r'url\(\.\./font/([\w-]+\.woff2)\)',lambda m:f'url(data:font/woff2;base64,{b64(W/"font"/m.group(1))})',(W/'css/app.css').read_text())
h=h.replace('<link rel="stylesheet" href="css/app.css">','<style>'+css+'</style>').replace('<link rel="manifest" href="manifest.webmanifest">\n','').replace('<link rel="apple-touch-icon" href="ikon/ikon-192.png">\n','').replace('ikon/ikon-192.png','data:image/png;base64,'+b64(W/'ikon/ikon-192.png'))
lib=''.join(f'<script type="text/plain" id="lib-{n}">{esc((W/f"vendor/{n}.js").read_text())}</script>\n' for n in ('jszip','jspdf','autotable','docx','exceljs'))
h=h.replace('<script src="vendor/purify.js">',lib+'<script>window.TA_SATU_BERKAS=1</script>\n<script src="vendor/purify.js">')
h=re.sub(r'<script src="([^"]+)"></script>',lambda m:'<script>'+esc((W/m.group(1)).read_text())+'</script>',h)
h=re.sub(r'gambar/([\w-]+\.webp)',lambda m:'data:image/webp;base64,'+b64(W/'gambar'/m.group(1)),h)
(OUT/'Teman-Ajar-Ku.html').write_text(h)
with zipfile.ZipFile(OUT/'Teman-Ajar-Ku-WEB.zip','w',zipfile.ZIP_DEFLATED) as z:
    for p in sorted(W.rglob('*')):
        if p.is_file(): z.write(p,p.relative_to(W))
print('versi',versi,{p.name:p.stat().st_size//1024 for p in OUT.iterdir() if p.is_file()})
