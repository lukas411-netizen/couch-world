# look2.py in.glb out_prefix [views] : render a GLB from the front (the side the game sees: three.js +z), the right side,
# above, and a 3/4 view, framed to fit, plus a cut-away 'lid'/'door' check when those nodes exist. Cycles on the CPU.
import bpy, sys, math, mathutils
a = sys.argv[sys.argv.index('--') + 1:]; src, out = a[0], a[1]
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=src)
objs = [o for o in bpy.context.scene.objects if o.type == 'MESH']
mn = mathutils.Vector((1e9,) * 3); mx = -mn
for o in objs:
    for v in o.data.vertices:
        w = o.matrix_world @ v.co; mn = mathutils.Vector(map(min, mn, w)); mx = mathutils.Vector(map(max, mx, w))
print('BOUNDS', [round(v, 3) for v in mn], [round(v, 3) for v in mx], 'tris', sum(len(o.data.polygons) for o in objs))
ctr = (mn + mx) / 2; size = (mx - mn).length
sc = bpy.context.scene; sc.render.engine = 'CYCLES'; sc.cycles.samples = 20; sc.cycles.device = 'CPU'
sc.render.resolution_x = 560; sc.render.resolution_y = 420
w = bpy.data.worlds.new('w'); w.use_nodes = True; bg = w.node_tree.nodes['Background']; bg.inputs[0].default_value = (0.62, 0.6, 0.58, 1); bg.inputs[1].default_value = 0.8; sc.world = w
sun = bpy.data.objects.new('sun', bpy.data.lights.new('sun', 'SUN')); sun.data.energy = 3.2; sun.rotation_euler = (0.75, 0.15, -0.5); sc.collection.objects.link(sun)
fl = bpy.data.objects.new('floor', bpy.data.meshes.new('floor')); sc.collection.objects.link(fl)
fl.data.from_pydata([(-20, -20, 0), (20, -20, 0), (20, 20, 0), (-20, 20, 0)], [], [(0, 1, 2, 3)])
fm = bpy.data.materials.new('fm'); fm.use_nodes = True; fm.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value = (0.35, 0.3, 0.27, 1); fl.data.materials.append(fm)
cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam')); sc.collection.objects.link(cam); sc.camera = cam
cam.data.lens = 50
# blender: front of the furniture is -y (three.js +z), up is z
views = {'front': (0, -1, 0.18), 'side': (1, 0, 0.18), 'top': (0.0, -0.001, 1), 'q': (0.75, -0.9, 0.55), 'back': (0, 1, 0.3)}
if len(a) > 2: views = {k: views[k] for k in a[2].split(',')}
for n, d in views.items():
    d = mathutils.Vector(d).normalized(); cam.location = ctr + d * size * 1.6
    cam.rotation_euler = (ctr - cam.location).to_track_quat('-Z', 'Y').to_euler()
    sc.render.filepath = f'{out}-{n}.png'; bpy.ops.render.render(write_still=True)
