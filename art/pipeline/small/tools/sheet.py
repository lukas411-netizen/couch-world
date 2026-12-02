# sheet.py out.png a.glb b.glb ... : one quick picture per model (3/4 view and front), side by side with names (Workbench)
import bpy, sys, os, mathutils
from PIL import Image, ImageDraw
a = sys.argv[sys.argv.index('--') + 1:]; out, files = a[0], a[1:]
tiles = []
for f in files:
    bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.import_scene.gltf(filepath=f)
    objs = [o for o in bpy.context.scene.objects if o.type == 'MESH']
    mn = mathutils.Vector((1e9,) * 3); mx = -mn
    for o in objs:
        for v in o.data.vertices: w = o.matrix_world @ v.co; mn = mathutils.Vector(map(min, mn, w)); mx = mathutils.Vector(map(max, mx, w))
    ctr = (mn + mx) / 2; size = (mx - mn).length
    sc = bpy.context.scene; sc.render.engine = 'CYCLES'; sc.cycles.samples = 12; sc.cycles.device = 'CPU'
    w = bpy.data.worlds.new('w'); w.use_nodes = True; bg = w.node_tree.nodes['Background']; bg.inputs[0].default_value = (0.75, 0.73, 0.7, 1); bg.inputs[1].default_value = 1.0; sc.world = w
    sun = bpy.data.objects.new('sun', bpy.data.lights.new('sun', 'SUN')); sun.data.energy = 3; sun.rotation_euler = (0.7, 0.2, -0.6); sc.collection.objects.link(sun)
    sc.render.resolution_x = sc.render.resolution_y = 300
    cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam')); sc.collection.objects.link(cam); sc.camera = cam
    for n, d in (('q', (0.8, -1, 0.7)), ('f', (0, -1, 0.15)), ('t', (0, -0.05, 1))):
        d = mathutils.Vector(d).normalized(); cam.location = ctr + d * size * 1.7
        cam.rotation_euler = (ctr - cam.location).to_track_quat('-Z', 'Y').to_euler()
        p = f'/tmp/_sh_{n}.png'; sc.render.filepath = p; bpy.ops.render.render(write_still=True); tiles.append((os.path.basename(f) + ' ' + n, Image.open(p).convert('RGB')))
cols = 6; rows = (len(tiles) + cols - 1) // cols
S = Image.new('RGB', (cols * 300, rows * 320), (230, 225, 210)); d = ImageDraw.Draw(S)
for i, (n, im) in enumerate(tiles): x, y = i % cols * 300, i // cols * 320; S.paste(im, (x, y)); d.text((x + 4, y + 302), n, fill=(0, 0, 0))
S.save(out)
