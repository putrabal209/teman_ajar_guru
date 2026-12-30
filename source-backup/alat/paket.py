import json,zipfile,re
A='''pjok|SPIRIT PJOK|Perangkat Ajar|dumbbell|Perangkat ajar PJOK Fase D: tujuan pembelajaran sampai modul
informatika|SPIRIT INFORMATIKA|Perangkat Ajar|cpu|Perangkat ajar Informatika Fase D
lingo|LINGO English|Perangkat Ajar|languages|Perangkat ajar Bahasa Inggris Fase D
saintika|SAINTIKA IPA|Perangkat Ajar|flask-conical|Perangkat ajar IPA Fase D
sipoin|SIPOIN Murid|Penilaian dan Murid|scale|Poin pelanggaran, kebaikan, dan surat pembinaan
minat|Pemetaan Minat & Gaya Belajar|Penilaian dan Murid|brain|Instrumen minat dan gaya belajar murid SMP
jurnal|Jurnal Harian PJOK|Administrasi|notebook-pen|Jurnal mengajar harian, tersimpan di perangkat
sigap|SIGAP Jadwal|Administrasi|calendar-days|Administrasi dan jadwal pelajaran sekolah
refleksi|Refleksi Guru|Administrasi|lightbulb|Refleksi akhir semester dan akhir tahun
meja|Meja Guru PJOK|Administrasi|pin|Catatan tempel, tugas, kalender, dan pomodoro
esensial|Materi Esensial PJOK|Referensi|book-open|Pemetaan materi esensial dan non-esensial PJOK'''
z=zipfile.ZipFile('hasil/Paket-Aplikasi-Guru.zip','w',zipfile.ZIP_DEFLATED);k=[]
for l in A.split('\n'):
    i,n,c,ik,d=l.split('|');h=open(f'apps/{i}.html',encoding='utf-8',newline='').read()
    # pustaka SIGAP disatukan ke dalam halamannya supaya tetap satu berkas dan offline
    if i=='sigap': h=re.sub(r'<script([^>]*) src="lib/([^"]+)"([^>]*)></script>',lambda m:'<script>'+re.sub(r'</(script)',r'<\\/\1',open('apps/sigap-lib/'+m[2],encoding='utf-8').read(),flags=re.I)+'</script>',h); assert 'src="lib/' not in h
    z.writestr(f'berkas/app-{i}/index.html',h)
    k.append(dict(id='app-'+i,nama=n,kategori=c,deskripsi=d,ikon=dict(j='b',n=ik,s=100,x=0,y=0,b='ubin'),jenis='berkas',utama='index.html',bukaDi='dalam',simpanData=True,berkas=['index.html']))
z.writestr('paket.json',json.dumps(dict(format='teman-ajarku-paket',versi=1,dibuat='2026-12-25T00:00:00Z',aplikasi=k),ensure_ascii=False,indent=1));z.close();print(len(k))
