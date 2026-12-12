import sys,numpy as np
from PIL import Image,ImageFilter
from collections import deque
src,dst=sys.argv[1],sys.argv[2]
im=Image.open(src).convert('RGB'); a=np.asarray(im).astype(int); H,W,_=a.shape
bg=np.zeros((H,W),bool); q=deque()
for x in range(W):
    for y in (0,H-1): q.append((y,x))
for y in range(H):
    for x in (0,W-1): q.append((y,x))
ref=np.median(np.concatenate([a[0],a[-1],a[:,0],a[:,-1]]),axis=0)
def isbg(y,x): return np.abs(a[y,x]-ref).sum()<int(sys.argv[3]) if len(sys.argv)>3 else np.abs(a[y,x]-ref).sum()<70
while q:
    y,x=q.popleft()
    if bg[y,x] or not isbg(y,x): continue
    bg[y,x]=True
    for dy,dx in((1,0),(-1,0),(0,1),(0,-1)):
        ny,nx=y+dy,x+dx
        if 0<=ny<H and 0<=nx<W and not bg[ny,nx]: q.append((ny,nx))
m=Image.fromarray(((~bg)*255).astype('uint8')).filter(ImageFilter.MinFilter(3)).filter(ImageFilter.GaussianBlur(1.2))
im.putalpha(m); im=im.crop(im.getbbox()); im.save(dst); print(dst,im.size)
