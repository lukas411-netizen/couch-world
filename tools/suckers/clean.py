# keep big connected pieces only, kill green/magenta spill, trim, save
import sys, numpy as np
from PIL import Image
from scipy import ndimage as ni
src,dst,mx,keep=sys.argv[1],sys.argv[2],int(sys.argv[3]),float(sys.argv[4])
im=Image.open(src).convert('RGBA'); a=np.array(im)
m=a[...,3]>40
lab,n=ni.label(m)
if n>1:
    sz=ni.sum(m,lab,range(1,n+1)); big=sz.max()
    ok=np.isin(lab,[i+1 for i,s in enumerate(sz) if s>=big*keep])
    a[...,3]=np.where(ok|~m, a[...,3], 0); a[...,3]=np.where(ok,a[...,3],0)
r,g,b=[a[...,i].astype(np.int16) for i in range(3)]
if src.split('/')[-1].startswith('k_c_'):   # green spill
    g2=np.minimum(g,np.maximum(r,b)+12); a[...,1]=g2.astype(np.uint8)
else:                                       # magenta spill on soft edges only
    edge=a[...,3]<250
    mag=edge&(r>g+40)&(b>g+40)
    a[...,3]=np.where(mag,(a[...,3]*0.25).astype(np.uint8),a[...,3])
im=Image.fromarray(a); bb=im.getchannel('A').point(lambda v:255 if v>20 else 0).getbbox(); im=im.crop(bb); im.thumbnail((mx,mx),Image.LANCZOS); im.save(dst); print(dst,im.size)
