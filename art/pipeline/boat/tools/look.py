# look.py in.glb out_prefix : import a glb, print its size, render 4 views (side, front, top, 3/4) with Cycles CPU
import bpy, sys, math, mathutils
a = sys.argv[sys.argv.index('--')+1:]; src, out = a[0], a[1]
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=src)
objs = [o for o in bpy.context.scene.objects if o.type == 'MESH']
mn = mathutils.Vector((1e9,)*3); mx = -mn
for o in objs:
    for c in o.bound_box:
        w = o.matrix_world @ mathutils.Vector(c); mn = mathutils.Vector(map(min, mn, w)); mx = mathutils.Vector(map(max, mx, w))
print('BOUNDS', [round(v,3) for v in mn], [round(v,3) for v in mx], 'tris', sum(len(o.data.polygons) for o in objs))
ctr = (mn+mx)/2; size = (mx-mn).length
sc = bpy.context.scene; sc.render.engine = 'CYCLES'; sc.cycles.samples = 24; sc.cycles.device = 'CPU'
sc.render.resolution_x = 640; sc.render.resolution_y = 480; sc.render.film_transparent = False
w = bpy.data.worlds.new('w'); w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (0.75,0.78,0.82,1); w.node_tree.nodes['Background'].inputs[1].default_value = 1.0; sc.world = w
sun = bpy.data.objects.new('sun', bpy.data.lights.new('sun', 'SUN')); sun.data.energy = 3; sun.rotation_euler = (0.7, 0.2, 0.6); sc.collection.objects.link(sun)
cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam')); sc.collection.objects.link(cam); sc.camera = cam
views = {'side': (1,0,0.25), 'front': (0,1,0.25), 'top': (0.001,0.001,1), 'q': (0.8,0.8,0.6)}
if len(a) > 2: views = {k: views[k] for k in a[2].split(',')}
for n, d in views.items():
    d = mathutils.Vector(d).normalized(); cam.location = ctr + d * size * 1.25
    cam.rotation_euler = (ctr - cam.location).to_track_quat('-Z', 'Y').to_euler()
    sc.render.filepath = f'{out}-{n}.png'; bpy.ops.render.render(write_still=True)
