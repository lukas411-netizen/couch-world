import numpy as np, sys, glob, os
from PIL import Image
from scipy import ndimage as nd
exec(open(''+__import__('os').path.dirname(__file__)+'/cut.py').read().split('fr=[]')[0].split("def cells")[0])  # imports
src=open(''+__import__('os').path.dirname(__file__)+'/cut.py').read(); i=src.index('def cut(a):'); j=src.index('fr=[]'); exec(src[i:j])
out=sys.argv[2]; os.makedirs(out,exist_ok=True)
for f in sorted(glob.glob(sys.argv[1]+'/*.png')):
    a=np.asarray(Image.open(f).convert('RGB'))
    try: im,k=cut(a)
    except Exception as e: print('fail',f,e); im=np.dstack([a,np.zeros(a.shape[:2],np.uint8)])
    Image.fromarray(im,'RGBA').save(out+'/'+os.path.basename(f))
