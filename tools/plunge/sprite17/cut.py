import numpy as np, sys
from PIL import Image
from scipy import ndimage as nd
S='/home/user/scratch/src/'; O='/home/user/scratch/out/'
def cells(f,n):
    a=np.asarray(Image.open(S+f).convert('RGB'))
    h,w,_=a.shape; out=[]
    for r in range(n):
        for c in range(n):
            out.append(a[r*h//n:(r+1)*h//n, c*w//n:(c+1)*w//n])
    return out
def cut(a):
    f=a.astype(np.int16); mn=f.min(2); mx=f.max(2); sat=(mx-mn)
    # bg reference = border median
    # body = saturated (green/pink/yellow body) pixels
    body=(sat>38)&(mx<250)|(mx<150)
    body=nd.binary_opening(body,iterations=1)
    lab,n=nd.label(body); sizes=nd.sum(body,lab,range(1,n+1))
    keep=np.isin(lab, 1+np.flatnonzero(sizes>2500))
    keep=nd.binary_closing(keep,iterations=3); keep=nd.binary_fill_holes(keep)
    # background: light pixels connected to the border
    ref0=np.median(np.r_[mn[0],mn[-1],mn[:,0],mn[:,-1]])
    light=nd.binary_opening(mn>ref0-7,iterations=1)
    lab2,_=nd.label(light); edge=set(np.unique(np.r_[lab2[0],lab2[-1],lab2[:,0],lab2[:,-1]]))-{0}
    bg=np.isin(lab2,list(edge))
    c2a=(255-mn)/255.0
    # border-connected pixels slightly off white are motion lines/shadow: c2a, with the panel tone removed
    ref=np.median(np.r_[mn[0],mn[-1],mn[:,0],mn[:,-1]])
    c2a=np.clip((ref-mn)/max(ref,1),0,1)
    alpha=c2a.copy()
    wing=(~keep)&(~bg)                      # enclosed light areas off the body: wing membrane
    lw,nw=nd.label(wing)
    for i in range(1,nw+1):
        m=lw==i; ar=m.sum()
        if ar<6: continue
        med=np.median(mn[m])
        if med>=ref0-5:                                          # a gap of plain background closed in by legs
            wing&=~m; bg|=m
    core=nd.binary_dilation(nd.binary_opening(keep,iterations=10),iterations=16)   # head and body, no legs or antennae
    ky=np.flatnonzero(keep.any(1)); top=np.zeros_like(keep); top[:ky[0]+int((ky[-1]-ky[0])*0.48)]=True
    eye=wing&core&top&(sat<60); keep|=eye; wing&=~eye
    import os
    if os.environ.get('NOWING'): alpha[wing]=c2a[wing]; alpha[(~keep)&(alpha<0.14)]=0   # no see-through wings on this one: light haze off the body goes
    else: alpha[wing]=np.maximum(c2a[wing]*1.6,0.42)
    alpha[keep]=1.0
    # kill the floor shadow: anything off-body below the body's bottom
    ys=np.flatnonzero(keep.any(1))
    if len(ys): alpha[ys[-1]+4:,:]=np.where(keep[ys[-1]+4:,:],1,0)
    # soft body edge
    e=nd.binary_dilation(keep,iterations=1)&~keep
    alpha[e]=np.maximum(alpha[e],0.6)
    # un-mix white from partially transparent pixels
    rgb=f.astype(np.float32)
    a3=np.clip(alpha,1e-3,1)[...,None]
    W=np.float32(ref)
    col=np.where(a3<0.999,(rgb-W*(1-a3))/a3,rgb)
    col[wing]=rgb[wing]  # keep the milky membrane colour
    col=np.clip(col,0,255)
    return np.dstack([col.astype(np.uint8),(alpha*255).astype(np.uint8)]),keep
fr=[]
for f,n in [('s1.png',2),('s2.png',2),('s3.png',2),('s4.png',3)]:
    for i,c in enumerate(cells(f,n)):
        im,k=cut(c); fr.append((f[:2]+str(i),im,k))
import pickle; pickle.dump(fr,open('/home/user/scratch/frames.pkl','wb'))
# preview on checker + dark
tiles=[]
for name,im,k in fr:
    h,w=im.shape[:2]; bgc=np.zeros((h,w,3),np.float32)+np.array([40,70,110],np.float32)
    yy,xx=np.mgrid[:h,:w]; bgc[((yy//24+xx//24)%2)==0]=[90,120,150]
    a=im[...,3:4]/255.0; comp=(im[...,:3]*a+bgc*(1-a)).astype(np.uint8)
    tiles.append(Image.fromarray(comp).resize((300,int(300*h/w))))
cols=6; rows=(len(tiles)+cols-1)//cols; sheet=Image.new('RGB',(300*cols,300*rows))
for i,t in enumerate(tiles): sheet.paste(t,((i%cols)*300,(i//cols)*300))
sheet.save(O+'preview.jpg',quality=85)
print(len(fr))
