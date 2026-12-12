# thin.py <in.glb> <out.glb> <tris> : Blender decimate only (keeps UVs + textures), for optimisation
import bpy,sys
a=sys.argv[1:]; src,dst,T=a[0],a[1],int(a[2])
bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.import_scene.gltf(filepath=src)
for o in [o for o in bpy.context.scene.objects if o.type=='MESH']:
    n=sum(len(p.vertices)-2 for p in o.data.polygons); m=o.modifiers.new('d','DECIMATE'); m.ratio=min(1,T/n)
    bpy.context.view_layer.objects.active=o; bpy.ops.object.modifier_apply(modifier='d'); print('tris',n,'->',sum(len(p.vertices)-2 for p in o.data.polygons))
bpy.ops.export_scene.gltf(filepath=dst,export_format='GLB',export_image_format='AUTO'); print('WROTE',dst)
