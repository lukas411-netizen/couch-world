# Blender: lift the back and sides of Dad's shirt tail (Luke 2026-12-06: "you can see his red shirt under his bum on the couch").
# Red (shirt) vertices behind the front, below TOP, are squeezed up toward TOP; the front of the shirt keeps its length.
# usage: python tuck.py -- in.blend out.blend [top] [keep]   (also writes out.npy: give it to skin.py as POS=out.npy)
import bpy, sys, numpy as np
a = sys.argv[sys.argv.index('--')+1:]; src, out = a[0], a[1]; TOP = float(a[2]) if len(a) > 2 else 0.98; KEEP = float(a[3]) if len(a) > 3 else 0.35
bpy.ops.wm.open_mainfile(filepath=src)
o = bpy.data.objects['DadPic']; me = o.data; im = bpy.data.images['Image_0']
W, H = im.size; px = np.array(im.pixels[:]).reshape(H, W, 4); uv = me.uv_layers.active.data
col = np.zeros((len(me.vertices), 3)); n = np.zeros(len(me.vertices))
for l in me.loops:
    u, w = uv[l.index].uv; col[l.vertex_index] += px[min(H-1, int(w*H)), min(W-1, int(u*W))][:3]; n[l.vertex_index] += 1
col /= np.maximum(n, 1)[:, None]
moved = 0
for i, v in enumerate(me.vertices):
    x, y, z = v.co
    if z >= TOP or z < 0.7 or abs(x) > 0.25: continue
    c = col[i]
    if not (c[0] > c[1] * 1.6 and c[0] > c[2] * 1.4 and c[0] > 0.08): continue
    f = min(1, max(0, (y + 0.06) / 0.06))            # 0 at the front, 1 from the sides back
    if f <= 0: continue
    nz = TOP - (TOP - z) * KEEP; v.co.z = z + (nz - z) * f; moved += 1
me.update(); print('tucked', moved)
np.save(out.replace('.blend', '') + '.npy', np.array([v.co[:] for v in me.vertices]))
bpy.ops.wm.save_as_mainfile(filepath=out)
