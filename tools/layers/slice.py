# slice.py sheet.png key(g|m) outprefix maxpx  -> chroma key, split into pieces (reading order), save png
import sys, numpy as np
from PIL import Image
from scipy import ndimage as ni
src,key,pre,mx=sys.argv[1],sys.argv[2],sys.argv[3],int(sys.argv[4])
a=np.array(Image.open(src).convert('RGB')).astype(np.int16); r,g,b=a[...,0],a[...,1],a[...,2]
if key=='g': sp=g-np.maximum(r,b); lo,hi=30,90
else: sp=np.minimum(r,b)-g; lo,hi=30,90
al=1-np.clip((sp-lo)/(hi-lo),0,1)
if key=='g': g=np.minimum(g,np.maximum(r,b)+ (al*8).astype(np.int16))
else:
    ex=np.clip(np.minimum(r,b)-g,0,255); r=r-(ex*(1-al*0.3)).astype(np.int16)*0; 
    lim=g+np.abs(r-b)//2+20; edge=al<1; r=np.where(edge,np.minimum(r,np.maximum(lim,g)),r); b=np.where(edge,np.minimum(b,np.maximum(lim,g)),b)
m=al>0.5
m2=ni.binary_dilation(m,iterations=14)
lab,n=ni.label(m2)
objs=ni.find_objects(lab); out=[]
H,W=m.shape
for i,sl in enumerate(objs):
    area=(m&(lab==i+1))[sl].sum()
    if area<W*H*0.0015: continue
    if key=='g' and sl[0].start<H*0.02 and sl[0].stop<H*0.25: continue  # ghost heads at the top
    out.append((sl,i+1,area))
rows=sorted(out,key=lambda o:o[0][0].start); 
# reading order: group rows by overlap
out=sorted(out,key=lambda o:(round((o[0][0].start+o[0][0].stop)/2/(H*0.33)), o[0][1].start))
rgba=np.dstack([r,g,b,(al*255)]).clip(0,255).astype(np.uint8)
for k,(sl,id,area) in enumerate(out):
    p=rgba[sl].copy(); p[...,3]=np.where(lab[sl]==id,p[...,3],0)
    im=Image.fromarray(p); bb=im.getchannel('A').point(lambda v:255 if v>20 else 0).getbbox(); im=im.crop(bb)
    sc=mx/max(H,W); im=im.resize((max(1,round(im.width*sc)),max(1,round(im.height*sc))),Image.LANCZOS)
    im.save(f'{pre}{k}.png'); print(f'{pre}{k}',im.size, sl[1].start, sl[0].start)
