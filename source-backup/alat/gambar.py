# gambar.py: menyiapkan gambar beranda. Pakai: python3 alat/gambar.py logo.webp pemain.png bola.png
import sys
from pathlib import Path
import numpy as np, cv2
from PIL import Image
W=Path(__file__).resolve().parent.parent/'web/gambar'; W.mkdir(exist_ok=True)
logo,pemain,bola=sys.argv[1:4]
# logo: buang latar putih yang tersambung ke tepi dan lubang putih besar di dalam lingkaran
a=np.array(Image.open(logo).convert('RGB')); p=(a.min(2)>=244).astype('uint8')
n,L,S,_=cv2.connectedComponentsWithStats(p,connectivity=4)
tepi=set(L[0])|set(L[-1])|set(L[:,0])|set(L[:,-1])
bg=np.zeros(p.shape,bool)
for i in range(1,n):
    if (i in tepi and p[L==i].any()) or S[i,4]>250 or (S[i,4]>45 and a[L==i].mean()>251.5 and not (300<S[i,0]<340 and 125<S[i,1]<190)): bg|=L==i; print('latar',i,S[i])
m=np.where(bg,0,255).astype('uint8'); m=cv2.resize(m,None,fx=2,fy=2,interpolation=cv2.INTER_CUBIC); m=cv2.erode(m,np.ones((3,3),'uint8')); m=cv2.GaussianBlur(m,(0,0),1.1)
im=Image.open(logo).convert('RGB').resize((m.shape[1],m.shape[0]),Image.LANCZOS); im.putalpha(Image.fromarray(m)); im=im.crop(im.getbbox()); im.thumbnail((640,640),Image.LANCZOS); im.save(W/'spirit-pjok.webp',quality=88,method=6)
# bola: bayangan aslinya memakai kotak putih pekat; ubah putih di luar bola menjadi transparan
b=np.array(Image.open(bola).convert('RGBA')).astype('float32'); h,w=b.shape[:2]; y,x=np.mgrid[:h,:w]; k=w/2532
luar=((x-975*k)**2+(y-1421*k)**2>(436*k)**2)&(b[...,3]>2); c=b[...,:3]/255; al=1-c.min(2); d=np.where(al[...,None]>.004,(c-(1-al[...,None]))/np.maximum(al[...,None],.004),0)
b[luar]=np.dstack([d*255,al*b[...,3]])[luar]; bola=Image.fromarray(b.clip(0,255).astype('uint8'),'RGBA')
for f,n,s in ((pemain,'pemain',900),(bola,'bola',620)):
    i=f if isinstance(f,Image.Image) else Image.open(f).convert('RGBA'); i=i.crop(i.getbbox()); i.thumbnail((s,s),Image.LANCZOS); i.save(W/f'{n}.webp',quality=84,method=6)
