# thin_rigged.py <in.glb> <out.glb> <tris> <texpx> : decimate a rigged Meshy GLB (weights kept), shrink its texture, JPEG out
import bpy,sys
a=sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else sys.argv[1:]
src,dst,T,PX=a[0],a[1],int(a[2]),int(a[3])
bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.import_scene.gltf(filepath=src)
for o in [o for o in bpy.context.scene.objects if o.type=='MESH']:
    n=sum(len(p.vertices)-2 for p in o.data.polygons); m=o.modifiers.new('d','DECIMATE'); m.ratio=min(1,T/n)
    bpy.context.view_layer.objects.active=o
    with bpy.context.temp_override(object=o): bpy.ops.object.modifier_move_to_index(modifier='d',index=0); bpy.ops.object.modifier_apply(modifier='d')
    print('tris',n,'->',sum(len(p.vertices)-2 for p in o.data.polygons))
for im in bpy.data.images:
    if im.size[0]>PX: im.scale(PX,PX); print('tex',im.name,'->',PX)
bpy.ops.export_scene.gltf(filepath=dst,export_format='GLB',export_image_format='JPEG',export_jpeg_quality=88,export_animations=False); print('WROTE',dst)
