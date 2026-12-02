import sys
from PIL import Image
n=sys.argv[1]; k=int(sys.argv[2]); sc=float(sys.argv[3]) if len(sys.argv)>3 else 0.6
ims=[Image.open(f'/home/user/shots/{n}{i}.png') for i in range(k)]
w,h=ims[0].size
im=Image.new('RGB',((w+8)*k,h),'white')
for i,a in enumerate(ims): im.paste(a,(i*(w+8),0))
im=im.resize((int(im.width*sc),int(im.height*sc))); im.save(f'/home/user/shots/{n}_all.png'); print(im.size)
