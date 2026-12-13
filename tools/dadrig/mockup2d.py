from PIL import Image, ImageDraw, ImageFont, ImageFilter
import numpy as np, glob
def cut(p):
    im=Image.open(p).convert('RGB'); a=np.asarray(im).astype(int)
    light=(a.min(2)>215)&((a.max(2)-a.min(2))<22)
    mm=Image.fromarray((light*255).astype('uint8')).copy(); W,H=mm.size
    for x,y in [(0,0),(W-1,0),(0,H-1),(W-1,H-1),(W//2,0),(W//2,H-1),(0,H//2),(W-1,H//2)]:
        if mm.getpixel((x,y))==255: ImageDraw.floodfill(mm,(x,y),128)
    bg=np.asarray(mm)==128
    al=Image.fromarray(((~bg)*255).astype('uint8')).filter(ImageFilter.MinFilter(3)).filter(ImageFilter.GaussianBlur(1))
    rgba=im.convert('RGBA'); rgba.putalpha(al); return rgba.crop(rgba.getbbox())
def place(bg, spr, cx, bottom=None, cy=None, h=100):
    s=spr.resize((int(spr.width*h/spr.height),h), Image.LANCZOS); o=bg.copy()
    x=int(cx-s.width/2); y=int(bottom-h) if bottom is not None else int(cy-h/2)
    o.alpha_composite(s,(x,y)); return o
lr=Image.open('/tmp/dr/lrB.png').convert('RGBA'); cl=Image.open('/tmp/dr/clB.png').convert('RGBA')
lrW=Image.open('/tmp/dr/lrB-with.png').convert('RGBA'); clW=Image.open('/tmp/dr/clB-with.png').convert('RGBA')
D=2; LB=dict(l=50.3,r=140.4,t=405,b=606); CB=dict(l=184.8,r=245.3,t=577.5,b=636)
lcx=(LB['l']+LB['r'])/2*D; ccx=(CB['l']+CB['r'])/2*D; ccy=(CB['t']+CB['b'])/2*D
LRC=(0,700,600,1320); CLC=(int(ccx)-260,int(ccy)-330,int(ccx)+260,int(ccy)+290)
rows=[[lrW.crop(LRC),clW.crop(CLC)]]
for tag in ['','A']:
    sit=cut(f'meshy/sp{tag}-sit-ref.png'); up=cut(f'meshy/sp{tag}-up-ref.png'); dn=cut(f'meshy/sp{tag}-down-ref.png')
    rows.append([place(lr,sit,lcx+10,bottom=LB['b']*D+6,h=int(200*D*1.02)).crop(LRC), place(cl,up,ccx,cy=ccy,h=int(88*D)).crop(CLC), place(cl,dn,ccx,cy=ccy,h=int(70*D)).crop(CLC)])
h=rows[0][0].height; w=600+520*2
out=Image.new('RGB',(w,h*3),(40,32,28))
for r,row in enumerate(rows):
    x=0
    for im in row: out.paste(im.convert('RGB'),(x,r*h)); x+=im.width
F=ImageFont.truetype(glob.glob('/home/user/couch-world/node_modules/**/alfa-slab-one*latin-400*.woff',recursive=True)[0],40)
d=ImageDraw.Draw(out)
for r,t in enumerate(['NOW: live 3D','1: backwards cap (2D)','2: front cap, smudges (2D)']):
    d.rectangle((10,r*h+10,10+len(t)*24,r*h+64),fill=(255,226,77)); d.text((20,r*h+14),t,fill=(30,20,10),font=F)
out.save('/mnt/project-files/dad/17-2d-sprites-vs-3d.png')
s=Image.new('RGB',(1792,1200),'white'); s.paste(Image.open('/tmp/dr/setB.png'),(0,0)); s.paste(Image.open('/tmp/dr/setA.png').resize((1792,600)),(0,600)); s.save('/mnt/project-files/dad/17-2d-poses-both-styles.png')
