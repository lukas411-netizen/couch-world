# Blender: smooth the painted texture on the head only (Meshy's paint leaves thin white streaks on the cap brim and a pale
# outline round the beard). A median filter in texture space removes lines a few texels wide and keeps big shapes.
# usage: python cleanhead.py -- in.blend out.blend [ymin] [size]
import bpy, sys, numpy as np
from PIL import Image, ImageDraw, ImageFilter
a = sys.argv[sys.argv.index('--')+1:]; src, out = a[0], a[1]; ymin = float(a[2]) if len(a) > 2 else 1.55; K = int(a[3]) if len(a) > 3 else 7
bpy.ops.wm.open_mainfile(filepath=src)
o = bpy.data.objects['DadPic']; me = o.data; uv = me.uv_layers.active.data
im = bpy.data.images['Image_0']; W, H = im.size
px = (np.array(im.pixels[:]).reshape(H, W, 4)[::-1] * 255).astype(np.uint8)   # top row first
mask = Image.new('L', (W, H), 0); d = ImageDraw.Draw(mask)
for p in me.polygons:
    if min(me.vertices[v].co.z for v in p.vertices) < ymin: continue
    d.polygon([(uv[l].uv[0] * W, (1 - uv[l].uv[1]) * H) for l in p.loop_indices], fill=255)
mask = mask.filter(ImageFilter.MaxFilter(5))
rgb = Image.fromarray(px[:, :, :3]); sm = rgb.filter(ImageFilter.MedianFilter(K))
res = Image.composite(sm, rgb, mask); arr = np.array(res).astype(np.float32) / 255
outp = np.concatenate([arr, np.ones((H, W, 1), np.float32)], 2)[::-1]
im.pixels[:] = outp.ravel(); im.pack(); print('head texels', int(np.array(mask).astype(bool).sum()))
bpy.ops.wm.save_as_mainfile(filepath=out)
