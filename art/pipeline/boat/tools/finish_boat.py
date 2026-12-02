# finish_boat.py: Meshy rowboat -> the game's boat GLB.
#  bow to three.js -z, scaled so the thwarts sit 24 cm above the floorboards (the kids' feet reach the floor),
#  origin on the waterline in the middle with the floorboards just above it, texture graded to the palette and shrunk,
#  plus Grandpa's oars (one oar, pivot at its rowlock, shaft along +x, handle inboard at -0.275 m).
import bpy, bmesh, sys, json, math, mathutils
from mathutils.bvhtree import BVHTree
a = sys.argv[sys.argv.index('--')+1:]; SRC, TEX, OUT, ANCH = a
S, SZ = 1.08, 1.08 * 1.17
bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.import_scene.gltf(filepath=SRC)
hull = [o for o in bpy.context.scene.objects if o.type == 'MESH'][0]; hull.name = 'hull'; hull.data.name = 'hull'
for o in list(bpy.context.scene.objects):
    if o is not hull and o.type != 'MESH': pass
bpy.context.view_layer.objects.active = hull; hull.select_set(True)
hull.parent = None
M = mathutils.Matrix.Rotation(-math.pi / 2, 4, 'Z')
hull.data.transform(mathutils.Matrix.Diagonal((S, S, SZ, 1)) @ M @ hull.matrix_world); hull.matrix_world = mathutils.Matrix()
for o in list(bpy.context.scene.objects):
    if o is not hull: bpy.data.objects.remove(o, do_unlink=True)
dg = bpy.context.evaluated_depsgraph_get(); bvh = BVHTree.FromObject(hull, dg)
def down(x, y, z0=2.0):
    hits = []; p = mathutils.Vector((x, y, z0)); d = mathutils.Vector((0, 0, -1))
    while True:
        h = bvh.ray_cast(p, d)
        if h[0] is None: return hits
        hits.append(h[0].z); p = h[0] + d * 0.002
floor = down(0.0, 0.05)[0]
# the AI put a tall red block on the middle of the transom (like a chair back behind the kid in the stern): press it down
# to the height of the transom rim, so the stern reads as a plain square end
bm = bmesh.new(); bm.from_mesh(hull.data)
zs = sorted(v.co.z for v in bm.verts if v.co.y < -0.84 * S / 1.08 and abs(v.co.x) > 0.2 * S / 1.08)
rimz = zs[-1] if zs else 0
for v in bm.verts:
    if v.co.y < -0.80 and abs(v.co.x) < 0.18 and v.co.z > rimz: v.co.z = rimz
print('TRANSOM rim z', round(rimz, 3))
bm.to_mesh(hull.data); bm.free()   # (blender y is along the boat, +y the bow)
dz = 0.012 - floor
hull.data.transform(mathutils.Matrix.Translation((0, 0, dz)))
bvh = BVHTree.FromObject(hull, bpy.context.evaluated_depsgraph_get())
vs = [v.co for v in hull.data.vertices]
ymin, ymax = min(v.y for v in vs), max(v.y for v in vs); zmin, zmax = min(v.z for v in vs), max(v.z for v in vs)
def width(y): xs = [v.x for v in vs if abs(v.y - y) < 0.02]; return (min(xs), max(xs)) if xs else (0, 0)
# thwarts: scan along the centre line for a top surface well above the floor
prof = []
for i in range(-100, 101):
    y = i / 100 * (ymax - 0.02); h = down(0.0, y); prof.append((y, h[0] if h else None))
seats = []; run = []
for y, z in prof:
    if z is not None and z > 0.15: run.append((y, z))
    elif run: seats.append(run); run = []
if run: seats.append(run)
seats = [(sum(p[0] for p in r) / len(r), max(p[1] for p in r), r[0][0], r[-1][0]) for r in seats]
print('SEATS (y centre, top z, y from, y to):', [[round(v, 3) for v in s] for s in seats])
# rim height along each side
def rim(y): x0, x1 = width(y); h = down(x1 - 0.015, y); return (x1, h[0] if h else None)
print('RIM', [(round(y, 2), [round(v, 3) for v in rim(y) if v is not None]) for y in [-0.8, -0.5, -0.3, -0.15, 0, 0.2, 0.4, 0.7]])
print('SIZE len', round(ymax - ymin, 3), 'wid', [round(v, 3) for v in width(0)], 'z', round(zmin, 3), round(zmax, 3))
# the texture: graded copy, jpeg in the glb
mat = hull.data.materials[0]; mat.name = 'boat'
img = bpy.data.images.load(TEX); 
for n in mat.node_tree.nodes:
    if n.type == 'TEX_IMAGE': old = n.image; n.image = img
    if n.type == 'BSDF_PRINCIPLED': n.inputs['Roughness'].default_value = 0.78; n.inputs['Metallic'].default_value = 0.0
# ---- the oar: handle grip, loom, leather collar, blade. Built along +x from the rowlock pivot at 0.
def lathe(name, pts, segs=10, mat=None):
    me = bpy.data.meshes.new(name); bm = bmesh.new(); rings = []
    for x, r in pts: rings.append([bm.verts.new((x, r * math.cos(t * 2 * math.pi / segs), r * math.sin(t * 2 * math.pi / segs))) for t in range(segs)])
    for A, B in zip(rings, rings[1:]):
        for k in range(segs): bm.faces.new((A[k], A[(k + 1) % segs], B[(k + 1) % segs], B[k]))
    bm.faces.new(list(reversed(rings[0]))); bm.faces.new(rings[-1])
    bm.to_mesh(me); bm.free(); o = bpy.data.objects.new(name, me); bpy.context.scene.collection.objects.link(o)
    if mat: me.materials.append(mat)
    for f in me.polygons: f.use_smooth = True
    return o
def pmat(name, hexc, rough=0.7, metal=0.0):
    m = bpy.data.materials.new(name); m.use_nodes = True; b = m.node_tree.nodes['Principled BSDF']
    c = [int(hexc[i:i + 2], 16) / 255 for i in (0, 2, 4)]; b.inputs['Base Color'].default_value = [x ** 2.2 for x in c] + [1]
    b.inputs['Roughness'].default_value = rough; b.inputs['Metallic'].default_value = metal; return m
ash, grip, leather, tipred = pmat('oarWood', 'c8a670', 0.65), pmat('oarGrip', '8a6440', 0.8), pmat('oarLeather', '5a3a2a', 0.9), pmat('oarTip', '9b3a2c', 0.7)
G = 0.275   # handle end, inboard from the rowlock
parts = [lathe('oarGrip', [(-G, 0.0), (-G, 0.017), (-G + 0.01, 0.019), (-G + 0.12, 0.018), (-G + 0.13, 0.014)], 10, grip),
         lathe('oarLoom', [(-G + 0.125, 0.015), (-G + 0.14, 0.021), (0.15, 0.021), (0.75, 0.016), (0.92, 0.012)], 10, ash),
         lathe('oarCollar', [(-0.06, 0.0225), (-0.055, 0.025), (0.055, 0.025), (0.06, 0.0225)], 10, leather)]
# blade: a flat spoon, widening then rounded at the tip
me = bpy.data.meshes.new('oarBlade'); bm = bmesh.new(); prof2 = [(0.80, 0.012), (0.90, 0.035), (1.0, 0.05), (1.12, 0.055), (1.2, 0.05), (1.24, 0.03), (1.255, 0.0)]
top, bot = [], []
for x, w in prof2:
    top.append((bm.verts.new((x, -w, 0.006)), bm.verts.new((x, w, 0.006)))); bot.append((bm.verts.new((x, -w, -0.006)), bm.verts.new((x, w, -0.006))))
for (a0, a1), (b0, b1) in zip(top, top[1:]): bm.faces.new((a0, a1, b1, b0))
for (a0, a1), (b0, b1) in zip(bot, bot[1:]): bm.faces.new((b0, b1, a1, a0))
for i in range(len(prof2) - 1):
    for s in (0, 1):
        f = (top[i][s], top[i + 1][s], bot[i + 1][s], bot[i][s]); bm.faces.new(f if s else f[::-1])
bm.faces.new((top[0][0], bot[0][0], bot[0][1], top[0][1]))
bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(me); bm.free()
bl = bpy.data.objects.new('oarBlade', me); bpy.context.scene.collection.objects.link(bl); me.materials.append(ash); me.materials.append(tipred)
for f in me.polygons:
    if f.center.x > 1.13: f.material_index = 1
parts.append(bl)
for o in bpy.context.scene.objects: o.select_set(o in parts)
bpy.context.view_layer.objects.active = parts[0]; bpy.ops.object.join(); oar = bpy.context.view_layer.objects.active; oar.name = 'oar'; oar.data.name = 'oar'
oar.location = (0, 0, 0)
# blender z-up -> glTF y-up: the exporter turns (x, y, z) into (x, z, -y), so blender +y (the bow) becomes three.js -z
anch = {'floorTop': 0.012, 'seats': [{'z': -s[0], 'top': s[1], 'zFrom': -s[3], 'zTo': -s[2]} for s in seats],
        'len': ymax - ymin, 'bowZ': -ymax, 'sternZ': -ymin, 'keel': zmin, 'rimTop': zmax, 'grip': G,
        'rim': {str(round(-y, 2)): rim(y) for y in [i / 20 for i in range(-18, 19)]}}
json.dump(anch, open(ANCH, 'w'), indent=1)
bpy.ops.export_scene.gltf(filepath=OUT, export_format='GLB', export_image_format='JPEG', export_jpeg_quality=86, export_yup=True, export_apply=True, export_texcoords=True, export_normals=True)
print('WROTE', OUT)
