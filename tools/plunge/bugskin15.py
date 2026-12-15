# 2026-12-15 manual close-up skins: Meshy's full-size picture per bug -> bilateral clean + evened lightness -> public/plunge/bobhd/<key>.webp. Needs /tmp/rv/map.json (key -> art/pipeline/minis/meshy/bob*r.glb texture, matched by picture) and the textures pulled out to /tmp/rv/src.
import cv2, numpy as np, json, glob, os, sys
m=json.load(open('/tmp/rv/map.json')); out=sys.argv[1]; size=int(sys.argv[2])
for k,n in m.items():
  f=glob.glob(f'/tmp/rv/src/{n}.*')[0]; im=cv2.imread(f)
  a=im
  for i in range(3): a=cv2.bilateralFilter(a,9,20,6)
  # even out the blotches: pull lightness toward a wide edge-aware average (keeps colour edges, drops mottling)
  lab=cv2.cvtColor(a,cv2.COLOR_BGR2LAB).astype(np.float32)
  L=lab[:,:,0]; Ls=cv2.bilateralFilter(L,25,14,18)
  lab[:,:,0]=L*0.45+Ls*0.55
  ab=cv2.bilateralFilter(lab[:,:,1:].copy(),15,10,10) if False else lab[:,:,1:]
  a=cv2.cvtColor(np.clip(lab,0,255).astype(np.uint8),cv2.COLOR_LAB2BGR)
  a=cv2.resize(a,(size,size),interpolation=cv2.INTER_AREA)
  cv2.imwrite(f'{out}/{k}.webp',a,[cv2.IMWRITE_WEBP_QUALITY,88])
