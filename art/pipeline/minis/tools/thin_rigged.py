# thin_rigged.py <in.glb> <out.glb> <tris> <texpx> : decimate a rigged Meshy GLB (weights kept), shrink its texture, JPEG out
import bpy,sys
a=sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else sys.argv[1:]
src,dst,T,PX=a[0],a[1],int(a[2]),int(a[3]); SM=int(a[4]) if len(a)>4 else 0   # SM: weight smoothing passes (soften Meshy's auto-rig flaps)
bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.import_scene.gltf(filepath=src)
for o in [o for o in bpy.context.scene.objects if o.type=='MESH']:
    n=sum(len(p.vertices)-2 for p in o.data.polygons); m=o.modifiers.new('d','DECIMATE'); m.ratio=min(1,T/n)
    bpy.context.view_layer.objects.active=o
    with bpy.context.temp_override(object=o): bpy.ops.object.modifier_move_to_index(modifier='d',index=0); bpy.ops.object.modifier_apply(modifier='d')
    if SM:
        import numpy as np
        me=o.data; nv=len(me.vertices); G=len(o.vertex_groups); W=np.zeros((nv,G))
        for v in me.vertices:
            for g in v.groups: W[v.index,g.group]=g.weight
        e=np.array([ed.vertices[:] for ed in me.edges]); 
        for _ in range(SM):
            acc=np.zeros_like(W); cnt=np.zeros(nv)
            np.add.at(acc,e[:,0],W[e[:,1]]); np.add.at(acc,e[:,1],W[e[:,0]]); np.add.at(cnt,e[:,0],1); np.add.at(cnt,e[:,1],1)
            W=0.5*W+0.5*acc/np.maximum(cnt,1)[:,None]
        top=np.argsort(-W,1)[:,:4]; K=np.zeros_like(W); r=np.arange(nv)[:,None]; K[r,top]=W[r,top]; K/=np.maximum(K.sum(1,keepdims=True),1e-9)
        for g in o.vertex_groups:
            col=K[:,g.index]; g.remove(list(range(nv)))
            for idx in np.nonzero(col>1e-4)[0]: g.add([int(idx)],float(col[idx]),'REPLACE')
        print('smoothed',SM)
    print('tris',n,'->',sum(len(p.vertices)-2 for p in o.data.polygons))
for im in bpy.data.images:
    if im.size[0]>PX: im.scale(PX,PX); print('tex',im.name,'->',PX)
bpy.ops.export_scene.gltf(filepath=dst,export_format='GLB',export_image_format='JPEG',export_jpeg_quality=88,export_animations=False); print('WROTE',dst)
