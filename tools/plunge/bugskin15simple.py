import cv2, numpy as np, json, glob, sys
m=json.load(open('/tmp/rv/map.json')); out=sys.argv[1]; keys=sys.argv[2].split(',')
for k in keys:
  n=m[k]; f=glob.glob(f'/tmp/rv/src/{n}.*')[0]; im=cv2.imread(f)
  im=cv2.resize(im,(1024,1024),interpolation=cv2.INTER_AREA)
  a=cv2.pyrMeanShiftFiltering(im,10,28)          # merge the mottling into flat colour areas
  for i in range(2): a=cv2.bilateralFilter(a,9,30,6)
  lab=cv2.cvtColor(a,cv2.COLOR_BGR2LAB).astype(np.float32)
  L=lab[:,:,0]; Ls=cv2.bilateralFilter(L,31,22,24); lab[:,:,0]=L*0.2+Ls*0.8   # almost no painted shading: the lights do it
  a=cv2.cvtColor(np.clip(lab,0,255).astype(np.uint8),cv2.COLOR_LAB2BGR)
  cv2.imwrite(f'{out}/{k}.webp',a,[cv2.IMWRITE_WEBP_QUALITY,90])
