import pickle,numpy as np,json
from PIL import Image
from scipy import ndimage as nd
fr=pickle.load(open('frames.pkl','rb'))
def h(k): ys=np.flatnonzero(k.any(1)); return ys[-1]-ys[0]
def core(k): return nd.binary_opening(k,iterations=10)
ref={}
for n,im,k in fr:
    if n[2]=='0': ref[n[:2]]=h(core(k))   # body height of the front grin, no antennae/legs
base=ref['s1']; print(ref)
C=384; SIDE=500; cols=5
atlas=Image.new('RGBA',(C*cols,C*cols),(0,0,0,0)); meta=[]
for i,(n,im,k) in enumerate(fr):
    s=base/ref[n[:2]]
    cy,cx=nd.center_of_mass(core(k))
    pil=Image.fromarray(im,'RGBA'); W,H=pil.size
    pil=pil.resize((round(W*s),round(H*s)),Image.LANCZOS); cx*=s; cy*=s
    big=Image.new('RGBA',(SIDE*3,SIDE*3),(0,0,0,0)); big.paste(pil,(round(SIDE*1.5-cx),round(SIDE*1.5-cy)))
    crop=big.crop((SIDE,SIDE,SIDE*2,SIDE*2))
    a=np.asarray(big)[...,3]; outside=(a>20).sum()-(np.asarray(crop)[...,3]>20).sum()
    crop=crop.resize((C,C),Image.LANCZOS)
    atlas.paste(crop,((i%cols)*C,(i//cols)*C)); meta.append(n)
    if outside>50: print('clipped',n,outside)
atlas.save('out/doug-sprites.png')
print(meta)
