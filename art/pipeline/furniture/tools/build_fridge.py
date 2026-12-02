# build_fridge.py : the fridge (art pipeline asset 2). The AI fridge (meshy/fridger) had the right look but a ragged shell
# (jagged cracks down the sides, dents in the top), and a second try came out squat with made-up writing on it, so the body
# is built here instead, like the pier: one soft block with a big round top, cut into body and door exactly where the game
# hinges its door. The AI's chrome lever handle is kept (taken off the finished AI door, out/fridge.glb, at the same size).
#   python build_fridge.py   -> out/fridge.glb (nodes 'body' and 'door'), sizes match room.ts buildFridge: W 0.9, H 1.95,
#   body back at z -0.36, door from z 0.365 to its front at 0.44 (magnets and notes sit on it), hinge on the right (+x).
import bpy, bmesh, os, math, mathutils
HERE = os.path.dirname(os.path.abspath(__file__)); OUT = os.path.join(HERE, '..', 'out')
W, H, Z0, Z1, CUT = 0.9, 1.95, -0.36, 0.44, 0.365
B = lambda x, y, z: (x, -z, y)       # three.js (x, up, z) -> blender
bpy.ops.wm.read_factory_settings(use_empty=True)
src_handle = None
bpy.ops.import_scene.gltf(filepath=os.path.join(OUT, 'fridge-ai.glb'))
for o in list(bpy.context.scene.objects):
    if o.type == 'MESH' and o.name.startswith('door'): src_handle = o
    o.name = 'ai_' + o.name
    if o.type == 'MESH': o.data.name = 'ai_' + o.data.name
def pmat(name, hexc, rough, metal=0.0):
    m = bpy.data.materials.new(name); m.use_nodes = True; b = m.node_tree.nodes['Principled BSDF']
    c = [int(hexc[i:i + 2], 16) / 255 for i in (0, 2, 4)]; b.inputs['Base Color'].default_value = [x ** 2.2 for x in c] + [1]
    b.inputs['Roughness'].default_value = rough; b.inputs['Metallic'].default_value = metal; return m
enamel, chrome, dark, liner = pmat('enamel', 'a9c7c0', 0.32), pmat('chrome', 'd8dcdc', 0.22, 0.9), pmat('grille', '2a2e30', 0.6), pmat('liner', 'e6ebe8', 0.6)

# ---- the block: a box with a big round along the top front and back, small rounds everywhere else
bm = bmesh.new()
bmesh.ops.create_cube(bm, size=1.0)
bmesh.ops.scale(bm, vec=(W, Z1 - Z0, H), verts=bm.verts)
bmesh.ops.translate(bm, vec=(0, -(Z0 + Z1) / 2, H / 2), verts=bm.verts)
top_fb = [e for e in bm.edges if all(v.co.z > H - 1e-4 for v in e.verts) and abs(e.verts[0].co.x - e.verts[1].co.x) > 0.1]
bmesh.ops.bevel(bm, geom=top_fb, offset=0.13, segments=8, profile=0.5, affect='EDGES', clamp_overlap=True)
rest = [e for e in bm.edges if e.calc_length() > 0.2 and abs((e.verts[0].co - e.verts[1].co).normalized().y) < 0.01 and not (all(v.co.z > H - 0.14 for v in e.verts))]
# the four upright corners
ups = [e for e in bm.edges if abs((e.verts[0].co - e.verts[1].co).normalized().z) > 0.99 and abs(abs(e.verts[0].co.x) - W / 2) < 1e-4]
bmesh.ops.bevel(bm, geom=ups, offset=0.035, segments=4, profile=0.5, affect='EDGES', clamp_overlap=True)
bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
me = bpy.data.meshes.new('body'); bm.to_mesh(me); bm.free()
body = bpy.data.objects.new('body', me); bpy.context.scene.collection.objects.link(body); me.materials.append(enamel); me.materials.append(liner)
# cut the door off the front
bm = bmesh.new(); bm.from_mesh(me)
bmesh.ops.bisect_plane(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:], plane_co=(0, -CUT, 0), plane_no=(0, 1, 0))
door_faces = [f for f in bm.faces if -f.calc_center_median().y > CUT]
ret = bmesh.ops.split(bm, geom=door_faces)
bm.to_mesh(me); bm.free()
# separate the loose door part into its own object
bpy.context.view_layer.objects.active = body; body.select_set(True)
bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='DESELECT'); bpy.ops.object.mode_set(mode='OBJECT')
for f in me.polygons: f.select = -f.center.y > CUT
bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.separate(type='SELECTED'); bpy.ops.object.mode_set(mode='OBJECT')
door = [o for o in bpy.context.scene.objects if o.name.startswith('body.')][0]
body.name = 'body'; me.name = 'body'; door.name = 'door'; door.data.name = 'door'
for o, liner_face in ((body, 1), (door, 1)):
    bm = bmesh.new(); bm.from_mesh(o.data)
    r = bmesh.ops.holes_fill(bm, edges=[e for e in bm.edges if e.is_boundary], sides=0)
    for f in r['faces']: f.material_index = liner_face
    bm.to_mesh(o.data); bm.free()
# the body's open front gets a liner a little way in, the door's back a liner too (the holes_fill caps above)
# ---- trim on the door: the AI handle, a grille low down, a little chrome badge up high
parts = []
if src_handle:
    hm = src_handle.data.copy(); h = bpy.data.objects.new('handle', hm); bpy.context.scene.collection.objects.link(h)
    h.matrix_world = src_handle.matrix_world
    bm = bmesh.new(); bm.from_mesh(hm); bm.transform(h.matrix_world)
    gone = [f for f in bm.faces if -f.calc_center_median().y < 0.452 or f.calc_center_median().z < 0.5]
    bmesh.ops.delete(bm, geom=gone, context='FACES')
    zs = [-v.co.y for v in bm.verts]; print('HANDLE verts', len(bm.verts), 'front z', round(min(zs), 3), round(max(zs), 3))
    # sit it on this door's front (0.44): its base was at the AI door's face
    bm.to_mesh(hm); bm.free(); h.matrix_world = mathutils.Matrix()
    hm.materials.clear(); hm.materials.append(chrome); parts.append(h)
def boxo(name, sx, sy, sz, at, mat, bevel=0.004):
    bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1.0); bmesh.ops.scale(bm, vec=(sx, sz, sy), verts=bm.verts)
    bmesh.ops.bevel(bm, geom=bm.edges[:], offset=bevel, segments=2, affect='EDGES', clamp_overlap=True)
    bmesh.ops.translate(bm, vec=B(*at), verts=bm.verts)
    m = bpy.data.meshes.new(name); bm.to_mesh(m); bm.free(); m.materials.append(mat)
    o = bpy.data.objects.new(name, m); bpy.context.scene.collection.objects.link(o); parts.append(o); return o
boxo('grilleBack', 0.56, 0.13, 0.008, (0, 0.15, Z1 + 0.002), dark, 0.003)
for i in range(3): boxo(f'grilleBar{i}', 0.54, 0.014, 0.012, (0, 0.105 + i * 0.045, Z1 + 0.006), chrome, 0.004)
boxo('grilleRim', 0.58, 0.012, 0.01, (0, 0.222, Z1 + 0.004), chrome, 0.004)
boxo('badge', 0.17, 0.022, 0.008, (-0.05, 1.74, Z1 + 0.003), chrome, 0.004)
for o in bpy.context.scene.objects: o.select_set(False)
for o in parts: o.select_set(True)
door.select_set(True); bpy.context.view_layer.objects.active = door; bpy.ops.object.join()
door = bpy.context.view_layer.objects.active; door.name = 'door'; door.data.name = 'door'
for o in list(bpy.context.scene.objects):
    if o not in (body, door): bpy.data.objects.remove(o, do_unlink=True)
for m in list(bpy.data.materials):
    if m.users == 0: bpy.data.materials.remove(m)
for i in list(bpy.data.images): bpy.data.images.remove(i)
for o in (body, door):
    for f in o.data.polygons: f.use_smooth = True
    o.data.set_sharp_from_angle(angle=math.radians(40))
    wn = o.modifiers.new('wn', 'WEIGHTED_NORMAL'); wn.keep_sharp = True; wn.weight = 100   # big flat faces stay flat
bpy.ops.export_scene.gltf(filepath=os.path.join(OUT, 'fridge.glb'), export_format='GLB', export_yup=True, export_apply=True, export_normals=True)
print('WROTE fridge.glb', os.path.getsize(os.path.join(OUT, 'fridge.glb')))
