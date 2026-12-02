# heights.py in.glb x,z x,z ... : every surface height straight down through each (three.js x, z) point of a finished GLB
import bpy, sys, mathutils
from mathutils.bvhtree import BVHTree
a = sys.argv[sys.argv.index('--') + 1:]
bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.import_scene.gltf(filepath=a[0])
dg = bpy.context.evaluated_depsgraph_get()
trees = [BVHTree.FromObject(o, dg) for o in bpy.context.scene.objects if o.type == 'MESH']
for p in a[1:]:
    x, z = map(float, p.split(',')); hs = []
    for t in trees:
        q = mathutils.Vector((x, -z, 5)); d = mathutils.Vector((0, 0, -1))
        while True:
            h = t.ray_cast(q, d)
            if h[0] is None: break
            hs.append(round(h[0].z, 3)); q = h[0] + d * 0.002
    print('H', p, sorted(hs, reverse=True))
