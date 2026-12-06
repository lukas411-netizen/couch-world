# Blender: import Meshy Dad, scale to the studio Dad's height, centre, thin, save .blend + vertex dump
import bpy, sys, numpy as np
src, H, T, out = sys.argv[sys.argv.index('--')+1:]
H=float(H); T=int(T)
bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.import_scene.gltf(filepath=src)
ms=[o for o in bpy.context.scene.objects if o.type=='MESH']
for o in ms:
    bpy.context.view_layer.objects.active=o; o.select_set(True)
bpy.ops.object.parent_clear(type='CLEAR_KEEP_TRANSFORM'); bpy.ops.object.transform_apply(location=True,rotation=True,scale=True)
for o in [o for o in bpy.context.scene.objects if o.type=='EMPTY']: bpy.data.objects.remove(o)
o=ms[0]
v=np.array([x.co[:] for x in o.data.vertices]); print('verts',len(v),'tris',sum(len(p.vertices)-2 for p in o.data.polygons))
lo,hi=v.min(0),v.max(0); s=H/(hi[2]-lo[2])
# blender z up; centre x on the hips slice, y (depth) on the hips slice
hz=lo[2]+(hi[2]-lo[2])*0.5; sl=v[np.abs(v[:,2]-hz)<0.02*(hi[2]-lo[2])]
cx=(sl[:,0].min()+sl[:,0].max())/2; cy=(sl[:,1].min()+sl[:,1].max())/2
for x in o.data.vertices: x.co=((x.co[0]-cx)*s,(x.co[1]-cy)*s,(x.co[2]-lo[2])*s)
o.data.update()
import bmesh
bm=bmesh.new(); bm.from_mesh(o.data); r=bmesh.ops.remove_doubles(bm,verts=bm.verts,dist=0.0005); bm.to_mesh(o.data); bm.free(); print('welded, verts now',len(o.data.vertices))
n=sum(len(p.vertices)-2 for p in o.data.polygons); m=o.modifiers.new('d','DECIMATE'); m.ratio=min(1,T/n)
bpy.context.view_layer.objects.active=o; bpy.ops.object.modifier_apply(modifier='d')
print('tris now',sum(len(p.vertices)-2 for p in o.data.polygons))
for im in bpy.data.images:
    if im.size[0]>2048: im.scale(2048,2048); print('img',im.name,'->2048')
    im.pack()
o.name='DadPic'
v=np.array([x.co[:] for x in o.data.vertices]); np.save(out+'.npy', v)
bpy.ops.wm.save_as_mainfile(filepath=out+'.blend')
