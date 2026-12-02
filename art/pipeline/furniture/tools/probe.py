# probe.py a.glb b.glb ... : bounds (blender z up) and triangle count and texture sizes of each
import bpy, sys, mathutils
for src in sys.argv[sys.argv.index('--')+1:]:
    bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.import_scene.gltf(filepath=src)
    objs = [o for o in bpy.context.scene.objects if o.type == 'MESH']
    mn = mathutils.Vector((1e9,)*3); mx = -mn
    for o in objs:
        for v in o.data.vertices:
            w = o.matrix_world @ v.co; mn = mathutils.Vector(map(min, mn, w)); mx = mathutils.Vector(map(max, mx, w))
    print('PROBE', src.split('/')[-1], 'min', [round(v,3) for v in mn], 'max', [round(v,3) for v in mx], 'tris', sum(len(o.data.polygons) for o in objs), 'objs', len(objs), [i.size[:] for i in bpy.data.images])
