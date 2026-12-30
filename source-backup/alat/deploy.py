# deploy.py: menyusun hasil/Teman-Ajar-Ku-DEPLOY.zip (jalankan setelah bangun.py)
import zipfile
from pathlib import Path
A=Path(__file__).resolve().parent.parent; R='Teman-Ajar-Ku-DEPLOY/'
def isi():
    for p in sorted((A/'web').rglob('*')):
        if p.is_file(): yield p, str(p.relative_to(A/'web'))
    yield A/'LISENSI-PUSTAKA.txt','LISENSI-PUSTAKA.txt'
    yield A/'deploy/README.md','README.md'
    for n in ('PANDUAN-SUPABASE.md','CHECKLIST-PENGUJIAN.md','DEPLOYMENT-GUIDE.md','LAPORAN-AUDIT.md'): yield A/'deploy'/n,'deployment/'+n
    for p in sorted((A/'supabase').glob('*.sql')): yield p,'supabase/'+p.name
    yield A/'DOKUMENTASI.md','source-backup/DOKUMENTASI.md'
    for p in sorted((A/'alat').glob('*.*')): yield p,'source-backup/alat/'+p.name
    for p in sorted((A/'uji').glob('*.*')):
        if p.suffix in ('.py','.mjs','.sh') and p.name.startswith(('uji','tiruan','siapkan')): yield p,'source-backup/uji/'+p.name
    yield A/'cadangan-1.4.0/Teman-Ajar-Ku-1.4.0-WEB.zip','source-backup/versi-sebelumnya/Teman-Ajar-Ku-1.4.0-WEB.zip'
with zipfile.ZipFile(A/'hasil/Teman-Ajar-Ku-DEPLOY.zip','w',zipfile.ZIP_DEFLATED) as z:
    for p,n in isi(): z.write(p,R+n)
