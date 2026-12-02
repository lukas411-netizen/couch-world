import bpy, sys, mathutils
from mathutils.bvhtree import BVHTree
a = sys.argv[sys.argv.index('--')+1:]
bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.import_scene.gltf(filepath=a[0])
objs = [o for o in bpy.context.scene.objects if o.type == 'MESH']
print('objects', [(o.name, len(o.data.polygons), [m.name for m in o.data.materials]) for o in objs])
dg = bpy.context.evaluated_depsgraph_get()
o = objs[0]; bvh = BVHTree.FromObject(o, dg)
M = o.matrix_world
# width profile along x, and top-down hits along the centre line
for x in [i/20 for i in range(-19, 20, 2)]:
    hits = []; p = mathutils.Vector((x, 0, 1)); d = mathutils.Vector((0, 0, -1))
    # all hits down the centre line
    while True:
        h = bvh.ray_cast(p, d)
        if h[0] is None: break
        hits.append(round(h[0].z, 3)); p = h[0] + d * 0.002
    ys = [round(v.co.y, 2) for v in o.data.vertices if abs(v.co.x - x) < 0.03]
    print(f'x {x:+.2f} width {min(ys) if ys else 0:+.2f}..{max(ys) if ys else 0:+.2f} centre hits {hits}')
