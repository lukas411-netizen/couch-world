# finish.py piece : one Meshy furniture model -> the game's GLB (art pipeline asset 2, the big furniture).
#   python finish.py -- <piece>      (sources in ../meshy, results in ../out; recipe in ../README.md)
# Every piece is: turned to face three.js +z, fitted to the size the game's code already uses (so seats, blockers, taps and
# sitting heights stay true), floor at 0, centred, texture graded onto the house palette (grade2.py) and shrunk, one JPEG in
# the GLB. Heights that people sit on are pinned with a vertical remap (seat probe -> the game's seat height).
# Special cuts: the couch's middle cushion becomes its own node 'lid' (it lifts: the way Down), the fridge's front becomes
# 'door' (it swings), each with the cut faces capped. Measurements (seat tops, shelf heights, cut planes) go to out/<piece>.json.
import bpy, bmesh, sys, os, json, math, mathutils
from mathutils.bvhtree import BVHTree
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
import numpy as np
from PIL import Image, ImageDraw
import grade2
MESHY, OUT = os.path.join(HERE, '..', 'meshy'), os.path.join(HERE, '..', 'out')
piece = sys.argv[sys.argv.index('--') + 1]

# W, H, D: the game's size (x across, up, depth); None = follow the others. probe: (three x, three z) points whose top
# surface is pinned to a height ('pin'); 'top' pins the highest point too. All in three.js units, metres.
CFG = {
  'couch':    dict(src='couchr', W=2.5, D=1.0, pin=[((-0.673, 0.12), 0.6)], top=0.99, rough=0.92, grade=['couch'], special='couch'),
  'armchair': dict(src='armchairr', W=0.9, D=0.88, pin=[((0, 0.2), 0.56)], top=0.98, rough=0.9, grade=['armchairG', 'armchairR'], names=['armchair', 'armchairRust']),
  'fridge':   dict(src='fridger', W=0.86, H=1.95, rough=0.4, grade=['fridge'], special='fridge',
                   # smooth enamel everywhere but the chrome handle (proud of the door) and the grille (low on the front); the AI's
                   # streaks down the sides and its made-up maker's name go under the paint
                   paint=[(lambda c, n: not (c[2] > 0.455) and not (c[1] < 0.3 and c[2] > 0.3), 'a9c7c0', 0.12)]),
  'piano':    dict(src='pianor', W=1.26, D=0.6, pin=[((0, 0.25), 0.78)], top=1.22, rough=0.38, grade=['piano'], special='piano'),   # keys at 0.78 (she plays it sitting on the bench, 0.6)
  'bench':    dict(src='benchr', W=0.72, D=0.34, top=0.6, rough=0.6, grade=['bench'],
                   paint=[(lambda c, n: c[1] < 0.52, '4b2b1e')]),   # everything under the cushion is wood (the AI ran red down the sides)
  'ktable':   dict(src='ktabler', W=1.1, top=0.775, rough=0.55, grade=['ktable']),
  'stool':    dict(src='stoolr', W=0.4, top=0.525, rough=0.55, grade=['stool']),
  'dentable': dict(src='dentabler', W=0.66, top=0.33, rough=0.45, grade=['dentable']),
  'bedK':     dict(src='bedKr', W=1.04, D=2.0, H=0.93, rough=0.85, grade=['bedK']),
  'bedM':     dict(src='bedMr', W=1.04, D=2.0, H=0.93, rough=0.85, grade=['bedM']),
  'bookshelf':dict(src='bookshelfr', W=0.8, H=2.3, D=0.36, rough=0.7, grade=['bookshelf'], special='pair'),
}[piece]
B = lambda x, z: (x, -z)            # three (x, z) on the floor -> blender (x, y)

bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.import_scene.gltf(filepath=os.path.join(MESHY, CFG['src'] + '.glb'))
ob = [o for o in bpy.context.scene.objects if o.type == 'MESH'][0]
ob.data.transform(ob.matrix_world); ob.parent = None; ob.matrix_world = mathutils.Matrix()
for o in list(bpy.context.scene.objects):
    if o is not ob: bpy.data.objects.remove(o, do_unlink=True)
me = ob.data
# glTF splits vertices along UV seams; weld them (UVs live on the face corners, so nothing is lost) so a cut makes one clean loop
_bm = bmesh.new(); _bm.from_mesh(me); _n = len(_bm.verts); bmesh.ops.remove_doubles(_bm, verts=_bm.verts, dist=1e-5); print('WELD', _n, '->', len(_bm.verts)); _bm.to_mesh(me); _bm.free()
def bounds():
    vs = np.array([v.co[:] for v in me.vertices]); return vs.min(0), vs.max(0)
mn, mx = bounds(); size = mx - mn
# fit: each axis given is scaled to it; a missing one takes the mean of the given ones (so it keeps its proportion)
want = {0: CFG.get('W'), 1: CFG.get('D'), 2: CFG.get('H')}
k = {i: (want[i] / size[i]) for i in want if want[i]}
mean = sum(k.values()) / len(k)
S = [k.get(i, mean) for i in range(3)]
me.transform(mathutils.Matrix.Translation((-(mn[0] + mx[0]) / 2, -(mn[1] + mx[1]) / 2, -mn[2])))
me.transform(mathutils.Matrix.Diagonal((S[0], S[1], S[2], 1)))
print('SCALE', [round(s, 3) for s in S], 'from', [round(float(s), 3) for s in size])

def bvh(): return BVHTree.FromObject(ob, bpy.context.evaluated_depsgraph_get())
def down(t, x, y, z0=3.0):
    hits = []; p = mathutils.Vector((x, y, z0)); d = mathutils.Vector((0, 0, -1))
    while True:
        h = t.ray_cast(p, d)
        if h[0] is None: return hits
        hits.append(round(h[0].z, 4)); p = h[0] + d * 0.002
def remap(pairs):
    """piecewise-linear vertical remap through (from z, to z) pairs, plus (0, 0)"""
    pairs = sorted([(0.0, 0.0)] + pairs)
    zs = np.array([p[0] for p in pairs]); ts = np.array([p[1] for p in pairs])
    for v in me.vertices:
        z = v.co.z
        if z >= zs[-1]: v.co.z = ts[-1] + (z - zs[-1]) * (ts[-1] - ts[-2]) / max(zs[-1] - zs[-2], 1e-6)
        else: v.co.z = float(np.interp(z, zs, ts))
info = {'piece': piece, 'scale': S}
pairs = []
t = bvh()
for (px, pz), h in CFG.get('pin', []):
    hz = down(t, *B(px, pz)); pairs.append((hz[0], h)); print('PIN', (px, pz), 'top', hz[0], '->', h)
if CFG.get('top'):
    mn, mx = bounds(); pairs.append((float(mx[2]), CFG['top']))
if pairs: remap(pairs)

# ---------------- special pieces ----------------
key = lambda e: tuple(sorted((tuple(round(c, 5) for c in e.verts[0].co), tuple(round(c, 5) for c in e.verts[1].co))))
def cap_holes(bm, keys):
    """fill only the open loops made by the cut (edges in keys): the AI shell has small cracks of its own, left alone"""
    edges = [e for e in bm.edges if e.is_boundary and key(e) in keys]
    r = bmesh.ops.holes_fill(bm, edges=edges, sides=0)
    return r['faces']
def split_off(sel_face, name, cap_body=True):
    """move the faces sel_face(f) picks into a new object; cap the cut on both (the body only if cap_body)"""
    bm = bmesh.new(); bm.from_mesh(me)
    pick = [f for f in bm.faces if sel_face(f)]
    ps = set(pick); keys = {key(e) for f in pick for e in f.edges if any(g not in ps for g in e.link_faces)}
    dup = bmesh.ops.duplicate(bm, geom=pick)
    new_faces = [g for g in dup['geom'] if isinstance(g, bmesh.types.BMFace)]
    bmesh.ops.delete(bm, geom=pick, context='FACES')
    # the new part: copy into its own mesh
    bm2 = bmesh.new(); vmap = {}
    uv = bm.loops.layers.uv.active; uv2 = bm2.loops.layers.uv.new('UVMap')
    for f in new_faces:
        vs = []
        for v in f.verts:
            if v not in vmap: vmap[v] = bm2.verts.new(v.co)
            vs.append(vmap[v])
        try: nf = bm2.faces.new(vs)
        except ValueError: continue
        for l, l0 in zip(nf.loops, f.loops): l[uv2].uv = l0[uv].uv
    bmesh.ops.delete(bm, geom=new_faces, context='FACES')
    bmesh.ops.remove_doubles(bm2, verts=bm2.verts, dist=1e-5)
    capA = cap_holes(bm, keys) if cap_body else []; capB = cap_holes(bm2, keys)
    for f in capA + capB: f.material_index = 1
    bm.to_mesh(me); bm.free()
    m2 = bpy.data.meshes.new(name); bm2.to_mesh(m2); bm2.free()
    o2 = bpy.data.objects.new(name, m2); bpy.context.scene.collection.objects.link(o2)
    print('SPLIT', name, 'faces', len(m2.polygons), 'caps', len(capA), len(capB))
    return o2

extra = []
if CFG.get('special') == 'couch':
    t = bvh()
    # the seams between the seat cushions: dips in the seat top along the line where she sits
    xs = np.linspace(-1.0, 1.0, 201); prof = []
    for x in xs:
        h = down(t, x, B(0, 0.12)[1]); prof.append(h[0] if h else 0)
    prof = np.array(prof)
    def dip(lo, hi):
        sel = (xs > lo) & (xs < hi); i = np.argmin(np.where(sel, prof, 9)); return float(xs[i])
    sL, sR = dip(-0.55, -0.15), dip(0.15, 0.55)
    # where the back cushions start: going back along x=0 the top jumps up off the seat
    zs = np.linspace(0.45, -0.45, 91); seatTop = down(t, 0, B(0, 0.12)[1])[0]; back = None
    for z in zs:
        h = down(t, 0, B(0, z)[1])
        if h and h[0] > seatTop + 0.06: back = float(z); break
    zcut = 0.43
    print('COUCH seams', round(sL, 3), round(sR, 3), 'back cushions from three z', back, 'seat top', seatTop)
    info.update(seams=[sL, sR], backZ=back, seatTop=seatTop, prof=[round(float(p), 3) for p in prof[::10]])
    def lidface(f):
        c = f.calc_center_median(); tz = -c.y
        return sL < c.x < sR and c.z > zcut and tz > back + 0.02 and c.z < seatTop + 0.05
    # cut clean edges first
    # (only the faces round the middle seat cushion are cut: a cut running down the skirt left hairline cracks there)
    bm = bmesh.new(); bm.from_mesh(me)
    near = lambda f: all(v.co.z > zcut - 0.06 and -v.co.y > back - 0.04 and sL - 0.12 < v.co.x < sR + 0.12 for v in f.verts)
    for co, no in [((sL, 0, 0), (1, 0, 0)), ((sR, 0, 0), (1, 0, 0)), ((0, 0, zcut), (0, 0, 1)), ((0, -(back + 0.02), 0), (0, 1, 0))]:
        fs = [f for f in bm.faces if near(f)]; es = list({e for f in fs for e in f.edges}); vs = list({v for f in fs for v in f.verts})
        bmesh.ops.bisect_plane(bm, geom=vs + es + fs, plane_co=co, plane_no=no)
    bm.to_mesh(me); bm.free()
    lid = split_off(lidface, 'lid', cap_body=False); extra.append(lid)   # the body's hole stays open: the portal shines up out of it
    # the pivot the game hinges it on (room.ts buildCouch): x middle, y 0.43, three z -D/2 + 0.24
    info['lidPivot'] = [0, zcut, back + 0.02]
if CFG.get('special') == 'fridge':
    t = bvh()
    # the front face: first hit looking from the front at the middle of the door
    mn, mx = bounds()
    h = t.ray_cast(mathutils.Vector((0.15, -3, 1.2)), mathutils.Vector((0, 1, 0)))
    front = -h[0].y   # three z of the door front
    back = -mx[1]
    # move it so the door front is at three z = 0.44 (the old door's front: magnets and notes sit on it)
    me.transform(mathutils.Matrix.Translation((0, -(0.44 - front), 0))); back += 0.44 - front; front = 0.44
    cut = front - 0.075
    info.update(front=front, back=back, cut=cut)
    print('FRIDGE front', front, 'back', back, 'cut', cut)
    bm = bmesh.new(); bm.from_mesh(me)
    bmesh.ops.bisect_plane(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:], plane_co=(0, -cut, 0), plane_no=(0, 1, 0))
    bm.to_mesh(me); bm.free()
    door = split_off(lambda f: -f.calc_center_median().y > cut, 'door'); extra.append(door)
if CFG.get('special') == 'piano':
    t = bvh(); mn, mx = bounds()
    # profile front to back down the middle: the keys are the lowest wide flat top in front of the case
    prof = []
    for i in range(60):
        tz = mx[1] - 0.005 - i * (mx[1] - mn[1]) / 60    # blender y from back to front... (three z = -y)
        h = down(t, 0.0, tz); prof.append((round(-tz, 3), h[:3]))
    info['prof'] = prof; print('PIANO profile (three z, tops):'); [print('  ', p) for p in prof]
if CFG.get('special') == 'pair':
    mn, mx = bounds()
    # two bookcases side by side, the second turned round on its upright so the books differ
    me.transform(mathutils.Matrix.Translation((-(mx[0] - mn[0]) / 2, 0, 0)))
    m2 = me.copy(); m2.transform(mathutils.Matrix.Diagonal((-1, 1, 1, 1)))
    bm = bmesh.new(); bm.from_mesh(m2); bmesh.ops.reverse_faces(bm, faces=bm.faces); bm.to_mesh(m2); bm.free()
    o2 = bpy.data.objects.new('shelfB', m2); bpy.context.scene.collection.objects.link(o2)
    bpy.ops.object.select_all(action='DESELECT'); o2.select_set(True); ob.select_set(True); bpy.context.view_layer.objects.active = ob
    bpy.ops.object.join(); me = ob.data
    t = bvh(); shelves = sorted(set(down(t, -0.4, B(0, 0.1)[1])))
    info['shelfTops'] = shelves; print('SHELF tops at x -0.4:', shelves)

# ---------------- measure ----------------
t = bvh(); mn, mx = bounds()
info['bounds'] = [[round(float(v), 4) for v in mn], [round(float(v), 4) for v in mx]]
print('BOUNDS three: x', round(float(mn[0]), 3), round(float(mx[0]), 3), 'y', round(float(mn[2]), 3), round(float(mx[2]), 3), 'z', round(float(-mx[1]), 3), round(float(-mn[1]), 3))
grid = {}
for px in np.linspace(mn[0] + 0.03, mx[0] - 0.03, 7):
    for pz in np.linspace(-mx[1] + 0.03, -mn[1] - 0.03, 7):
        h = down(t, float(px), float(-pz)); grid[f'{px:.2f},{pz:.2f}'] = h[0] if h else None
info['tops'] = grid

# ---------------- texture ----------------
src_img = None
for m in me.materials:
    for n in m.node_tree.nodes:
        if n.type == 'TEX_IMAGE': src_img = n.image
tmp = os.path.join(OUT, f'{piece}-src.png'); src_img.filepath_raw = tmp; src_img.file_format = 'PNG'; src_img.save()
outs = []
names = CFG.get('names', [piece])
def uvmask(objs, pred, size=1024):
    """paint the UV triangles of the faces pred(centre, normal) picks (three.js coordinates) into a 0..1 mask"""
    im = Image.new('L', (size, size), 0); d = ImageDraw.Draw(im)
    for o in objs:
        m = o.data; uv = m.uv_layers.active.data
        for f in m.polygons:
            c, n = f.center, f.normal
            if f.material_index != 0: continue          # the caps over the cuts have no texture of their own
            if not pred((c.x, c.z, -c.y), (n.x, n.z, -n.y)): continue
            d.polygon([(uv[li].uv[0] * size, (1 - uv[li].uv[1]) * size) for li in f.loop_indices], fill=255)
    return np.asarray(im).astype(np.float32) / 255
force = [(uvmask([ob] + extra, r[0]), r[1], r[2] if len(r) > 2 else 0.8) for r in CFG.get('paint', [])]
for i, f in enumerate(force): Image.fromarray((f[0] * 255).astype(np.uint8)).save(os.path.join(OUT, f'{piece}-paint{i}.png'))
for gname, oname in zip(CFG['grade'], names):
    gp = os.path.join(OUT, f'{oname}-texture.png'); grade2.grade(gname, tmp, gp, 1024, force); outs.append((oname, gp))
mat = me.materials[0]; mat.name = piece
inner = bpy.data.materials.new(piece + 'Inside'); inner.use_nodes = True
ib = inner.node_tree.nodes['Principled BSDF']
ib.inputs['Base Color'].default_value = {'couch': (0.012, 0.007, 0.012, 1), 'fridge': (0.82, 0.86, 0.85, 1)}.get(CFG.get('special'), (0.1, 0.1, 0.1, 1)); ib.inputs['Roughness'].default_value = 0.9
for o in [ob] + extra:
    if len(o.data.materials) == 0: o.data.materials.append(mat)
    while len(o.data.materials) < 2: o.data.materials.append(inner)
    for f in o.data.polygons: f.use_smooth = True
    o.data.set_sharp_from_angle(angle=math.radians(CFG.get('sharp', 35)))   # hard edges stay hard (welding dropped the AI's own normals)
ob.name = 'body'; ob.data.name = 'body'
for oname, gp in outs:
    img = bpy.data.images.load(gp)
    for n in mat.node_tree.nodes:
        if n.type == 'TEX_IMAGE': n.image = img
        if n.type == 'BSDF_PRINCIPLED': n.inputs['Roughness'].default_value = CFG['rough']; n.inputs['Metallic'].default_value = 0.0
    path = os.path.join(OUT, oname + '.glb')
    bpy.ops.export_scene.gltf(filepath=path, export_format='GLB', export_image_format='JPEG', export_jpeg_quality=85, export_yup=True, export_apply=True, export_texcoords=True, export_normals=True)
    print('WROTE', path, os.path.getsize(path))
json.dump(info, open(os.path.join(OUT, piece + '.json'), 'w'), indent=1)
