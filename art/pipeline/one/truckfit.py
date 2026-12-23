from PIL import Image, ImageFilter
import numpy as np, subprocess, io
exec(open('fit.py').read().split("D='/home")[0])
G='git -C /home/user/couch-world show cf55e31:public/plunge/world/truckone/'
def orig(n): return Image.open(io.BytesIO(subprocess.check_output((G+n+'.webp').split()))).convert('RGBA')
o=orig('hood'); o2=orig('dash'); ob=o.getbbox()
n=key(Image.open('t-hood-a.png')); n=n.crop(n.getbbox())
h=Image.new('RGBA',o.size,(0,0,0,0)); h.paste(n.resize((ob[2]-ob[0],ob[3]-ob[1]),Image.LANCZOS),(ob[0],ob[1]))
a=Image.open('t-dash-a.png').convert('RGB'); b=Image.open('t-dash-b.png').convert('RGB').resize(a.size)
A=np.asarray(a).astype(np.int32); d=np.abs(A-np.asarray(b)).sum(2)
r,g,bl=A[...,0],A[...,1],A[...,2]
toy=~((g-bl>35)&(r>g))
m=(d>60)&toy; m[:, :250]=False; m[:,720:]=False; m[640:]=False
mi=Image.fromarray((m*255).astype(np.uint8)).filter(ImageFilter.MedianFilter(7)).filter(ImageFilter.MaxFilter(9)).filter(ImageFilter.MinFilter(11)).filter(ImageFilter.GaussianBlur(1.5))
ys,xs=np.nonzero(np.asarray(mi)>128); x0,y0,x1,y1=xs.min(),ys.min(),xs.max(),ys.max(); print('toy',x0,y0,x1,y1)
bob=a.convert('RGBA'); bob.putalpha(mi); bob=bob.crop((x0,y0,x1+1,y1+1))
TOP=236; ky=0.30; kx=1376/3168
dn=key(b); dn=dn.resize((1376,int(dn.height*ky)),Image.LANCZOS)
dt=np.nonzero(np.asarray(dn)[:,688,3]>128)[0].min()
dash=Image.new('RGBA',o2.size,(0,0,0,0)); dash.paste(dn,(0,TOP-dt))
sb=0.40; bob=bob.resize((int(bob.width*sb),int(bob.height*sb)),Image.LANCZOS)
dash.alpha_composite(bob,(int(150-0.39*bob.width),int(194-0.29*bob.height)))
h.save('t-hood-fit.png'); dash.save('t-dash-fit.png')
dg=orig('doghead')
s=Image.new('RGB',(1376,368*2),(120,170,220))
s.paste(o,(0,0),o); s.paste(o2,(0,0),o2); s.paste(dg,(150-86,190-159),dg); s.paste(h,(0,368),h); s.paste(dash,(0,368),dash); s.paste(dg,(150-86,368+190-159),dg); s.save('/tmp/fit.jpg',quality=88)
