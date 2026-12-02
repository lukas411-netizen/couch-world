# finish_small.py <piece> : one Meshy model -> the game's GLB(s) for a small house thing (art pipeline asset 3).
#   python finish_small.py <piece>        (sources ../meshy/<src>.glb, results ../out/<name>.glb; recipe ../README.md)
# Each thing is turned (rot, degrees, Blender axes: x, y, z; the front the game sees is Blender -y = three.js +z), thinned
# to a small triangle count, fitted to the size the code-built one had (../old-sizes.json: its box in the make() frame),
# centred where it stood, floor where it sat. Texture graded onto the house palette (grade2.py families) and shrunk to a
# JPEG. Variants (sneakerP / sneakerB, tar / paint, fish / bigFish) are the same shape with another grade.
# Lamps: everything above `cut` (a share of the height) becomes node 'shade' with material 'shade' (it glows, small.ts).
import bpy, bmesh, sys, os, json, math, mathutils
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE); sys.path.insert(0, os.path.join(HERE, '..', '..', 'furniture', 'tools'))
import numpy as np
import grade2
from grade2 import hue_near, ramp
MESHY, OUT = os.path.join(HERE, '..', 'meshy'), os.path.join(HERE, '..', 'out'); os.makedirs(OUT, exist_ok=True)
OLD = json.load(open(os.path.join(HERE, '..', 'old-sizes.json')))
# boxes for the lamps (they are not bag things): min, max in the frame of their group in room.ts
OLD['floorLamp'] = {'min': [-0.3, 0, -0.3], 'max': [0.3, 1.86, 0.3]}
OLD['tableLamp'] = {'min': [-0.15, 0, -0.15], 'max': [0.15, 0.355, 0.15]}
ALL = lambda h, s, v: np.ones_like(h)
piece = sys.argv[-1]
# fit: 'max' = uniform, largest side to the old largest side; 'xz' = uniform to the old footprint; 'xyz' = each axis
CFG = {
  'sneaker':   dict(rot=[0, 0, 90], out={'sneakerP': [('pink', lambda h, s, v: ramp(s, 0.2, 0.35), 'e8426f')],
                         'sneakerB': [('blue', lambda h, s, v: ramp(s, 0.2, 0.35), '3f6b8a')]}, ref='sneakerP', fit='xyz', rough=0.7),
  'slipper':   dict(rot=[0, 0, 90], out={'slipper': [('fur', lambda h, s, v: hue_near(h, 0.78, 0.15) * ramp(s, 0.08, 0.18), 'c9a8dc')]}, fit='xyz', rough=0.95),
  'pillow':    dict(out={'pillow': [('cloth', ALL, 'c8743a')]}, fit='xyz', rough=0.92),
  'dogBed':    dict(squash=(0.34, 0.26, 0.1, 0.215), out={'dogBed': [('velvet', lambda h, s, v: hue_near(h, 0.6, 0.12) * ramp(s, 0.2, 0.35), '1f3550')]}, fit='xyz', rough=0.8),
  'backpack':  dict(out={'backpack': [('purple', lambda h, s, v: hue_near(h, 0.75, 0.12) * ramp(s, 0.15, 0.3), '6a4fa3')]}, fit='xyz', rough=0.85),
  'sock6':     dict(out={'sock6': [('red', lambda h, s, v: ramp(s, 0.2, 0.35), 'c0392b')]}, fit='max', rough=0.95),
  'sock':      dict(rot=[90, 0, 30], out={'sock': []}, fit='max', rough=0.95),
  'jam':       dict(out={'jam': []}, fit='max', rough=0.35),
  'oldBottle': dict(out={'oldBottle': []}, fit='max', rough=0.3),
  'oddRoot':   dict(out={'oddRoot': [('shoot', lambda h, s, v: hue_near(h, 0.22, 0.12) * ramp(s, 0.2, 0.35), '7fa24a'), ('skin', ALL, '9a7650')]}, fit='max', rough=0.8),
  'bunTin':    dict(bend=35, out={'bunTin': []}, fit='max', rough=0.5),
  'loaf13':    dict(out={'loaf13': []}, fit='max', rough=0.85),
  'loafLast':  dict(out={'loafLast': []}, fit='max', rough=0.9),
  'picnicTin': dict(out={'picnicTin': []}, fit='max', rough=0.5),
  'flashlight':dict(out={'flashlight': []}, fit='max', rough=0.45),
  'feather':   dict(out={'feather': []}, fit='max', rough=0.9),
  'fish':      dict(rot=[0, 90, 90], out={'fish': [], 'bigFish': [('neutral', ALL, 0.32)]}, fit='max', rough=0.4),
  'tin':       dict(out={'tar': [], 'paint': []}, ref='tar', fit='xz', rough=0.5, paint={
                   'tar': [(lambda z, n: n.z > 0.6 and z > 0.6, '1d1b1a')],
                   'paint': [(lambda z, n: n.z > 0.6 and z > 0.6, '9b3a2c')]}),
  'squeak':    dict(out={'squeak': []}, fit='max', rough=0.35),
  'crumbs':    dict(fit='max', out={'crumbs': []}, rough=0.9),
  'floorLamp': dict(out={'floorLamp': []}, fit='max', rough=0.5, cut=0.8, tris=9000),
  'tableLamp': dict(out={'tableLamp': [('glaze', lambda h, s, v: hue_near(h, 0.45, 0.15) * ramp(s, 0.15, 0.3), '2f5a52')]}, fit='max', rough=0.4, cut=0.5, tris=9000, shadeCol='f1e4c4'),
}[piece]
CFG.update(json.loads(os.environ.get('CFG', '{}')))
rot = CFG.get('rot', [0, 0, 0])
src = CFG.get('src', piece + 'r')

bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.import_scene.gltf(filepath=os.path.join(MESHY, src + '.glb'))
meshes = [o for o in bpy.context.scene.objects if o.type == 'MESH']
for o in meshes: o.data.transform(o.matrix_world); o.parent = None; o.matrix_world = mathutils.Matrix()
for o in list(bpy.context.scene.objects):
    if o.type != 'MESH': bpy.data.objects.remove(o, do_unlink=True)
if len(meshes) > 1:
    bpy.context.view_layer.objects.active = meshes[0]
    for o in meshes: o.select_set(True)
    bpy.ops.object.join()
ob = bpy.context.scene.objects[0]; me = ob.data
bm = bmesh.new(); bm.from_mesh(me); n0 = len(bm.verts); bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-5); bm.to_mesh(me); bm.free()
me.transform(mathutils.Euler([math.radians(a) for a in rot], 'XYZ').to_matrix().to_4x4())
if CFG.get('bend'):   # bent (the bun tin, 'bent nearly in half'): Blender's simple deform about the depth axis
    md = ob.modifiers.new('b', 'SIMPLE_DEFORM'); md.deform_method = 'BEND'; md.angle = math.radians(CFG['bend']); md.deform_axis = 'Y'
    bpy.context.view_layer.objects.active = ob; bpy.ops.object.modifier_apply(modifier='b')
# thin it out
tris = CFG.get('tris', 2500)
if len(me.polygons) > tris:
    md = ob.modifiers.new('d', 'DECIMATE'); md.ratio = tris / len(me.polygons)
    bpy.context.view_layer.objects.active = ob; bpy.ops.object.modifier_apply(modifier='d')
print('TRIS', len(me.polygons))
vs = np.array([v.co[:] for v in me.vertices]); mn, mx = vs.min(0), vs.max(0); size = mx - mn
ref = OLD[CFG.get('ref', list(CFG['out'])[0])]
omn, omx = np.array(ref['min']), np.array(ref['max'])
# three (x, y up, z) -> blender (x, -z, y)
osz = np.array([omx[0] - omn[0], omx[2] - omn[2], omx[1] - omn[1]])
octr = np.array([(omn[0] + omx[0]) / 2, -(omn[2] + omx[2]) / 2]); ofloor = omn[1]
if CFG['fit'] == 'xyz': S = osz / size
elif CFG['fit'] == 'xz': S = np.repeat(max(osz[0], osz[1]) / max(size[0], size[1]), 3)
else: S = np.repeat(osz.max() / size.max(), 3)
me.transform(mathutils.Matrix.Translation((-(mn[0] + mx[0]) / 2, -(mn[1] + mx[1]) / 2, -mn[2])))
me.transform(mathutils.Matrix.Diagonal((S[0], S[1], S[2], 1)))
me.transform(mathutils.Matrix.Translation((octr[0], octr[1], ofloor)))
if CFG.get('squash'):   # pressed flat inside a box: (half x, half y, from z, to top z), around the centre (George's cushion)
    hx, hy, z0q, ztop = CFG['squash']; zs = [v.co.z for v in me.vertices if abs(v.co.x - octr[0]) < hx and abs(v.co.y - octr[1]) < hy and v.co.z > z0q]
    k = (ztop - z0q) / max(1e-6, max(zs) - z0q)
    for v in me.vertices:
        if abs(v.co.x - octr[0]) < hx and abs(v.co.y - octr[1]) < hy and v.co.z > z0q: v.co.z = z0q + (v.co.z - z0q) * k
    print('SQUASH', round(k, 3))
vs = np.array([v.co[:] for v in me.vertices]); print('SIZE now', np.round(vs.max(0) - vs.min(0), 3), 'old', np.round(osz, 3))
for f in me.polygons: f.use_smooth = True
me.set_sharp_from_angle(angle=math.radians(CFG.get('sharp', 40)))
mat = me.materials[0]; mat.name = piece
for n in mat.node_tree.nodes:
    if n.type == 'BSDF_PRINCIPLED': n.inputs['Roughness'].default_value = CFG['rough']; n.inputs['Metallic'].default_value = 0.0
src_img = next(n.image for n in mat.node_tree.nodes if n.type == 'TEX_IMAGE')
tmp = os.path.join(OUT, piece + '-raw.png'); src_img.filepath_raw = tmp; src_img.file_format = 'PNG'; src_img.save()
shade = None
if CFG.get('cut'):
    # the shade: every face above the cut height, as its own object and material
    zc = vs.min(0)[2] + (vs.max(0)[2] - vs.min(0)[2]) * CFG['cut']
    bpy.context.view_layer.objects.active = ob; bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='DESELECT'); bpy.ops.object.mode_set(mode='OBJECT')
    zc = float(zc)
    for f in me.polygons: f.select = bool(f.center.z > zc)
    bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.separate(type='SELECTED'); bpy.ops.object.mode_set(mode='OBJECT')
    cutoff = [o for o in bpy.context.scene.objects if o is not ob][0]
    # the AI's shade is a thin shell with torn edges: measure it, throw it away, and build a clean open drum in its place
    sv = np.array([cutoff.matrix_world @ v.co for v in cutoff.data.vertices]); cx, cy = sv[:, 0].mean(), sv[:, 1].mean()
    r = np.hypot(sv[:, 0] - cx, sv[:, 1] - cy); keep = r > r.max() * 0.45   # the pole or the neck poking up inside is not the shade
    sv, r = sv[keep], r[keep]; z0s, z1s = sv[:, 2].min(), sv[:, 2].max(); hz = z1s - z0s
    rb = float(np.percentile(r[sv[:, 2] < z0s + hz * 0.15], 95)); rt = float(np.percentile(r[sv[:, 2] > z1s - hz * 0.15], 95))
    bpy.data.objects.remove(cutoff, do_unlink=True)
    bpy.ops.mesh.primitive_cone_add(vertices=64, radius1=rb, radius2=rt, depth=hz * 0.97, end_fill_type='NOTHING', location=(cx, cy, z0s + hz * 0.5))
    shade = bpy.context.active_object; shade.name = 'shade'; shade.data.name = 'shade'
    sm = bpy.data.materials.new('shade'); sm.use_nodes = True; bs = sm.node_tree.nodes['Principled BSDF']
    c = CFG.get('shadeCol', 'efe2c2'); bs.inputs['Base Color'].default_value = tuple(((int(c[i:i + 2], 16) / 255) ** 2.2) for i in (0, 2, 4)) + (1,)
    bs.inputs['Roughness'].default_value = 0.9; sm.use_backface_culling = False; shade.data.materials.append(sm)
    for f in shade.data.polygons: f.use_smooth = True
    print('SHADE rebuilt r', round(rb, 3), round(rt, 3), 'h', round(hz, 3))
ob.name = piece; ob.data.name = piece
P = grade2.P
for oname, fams in CFG['out'].items():
    gp = os.path.join(OUT, oname + '-texture.png')
    P[oname] = fams
    paint = CFG.get('paint', {}).get(oname, [])
    if fams or paint:
        force = []
        for cond, hexc in paint:   # faces picked by where they are and which way they face, painted in UV space
            from PIL import Image as _I, ImageDraw as _D
            N = CFG.get('tex', 512); mk = _I.new('L', (N, N), 0); dr = _D.Draw(mk); uv = me.uv_layers.active.data
            zs = [v.co.z for v in me.vertices]; z0, z1 = min(zs), max(zs)
            for f in me.polygons:
                if cond((f.center.z - z0) / (z1 - z0), f.normal):
                    dr.polygon([(uv[li].uv[0] * N, (1 - uv[li].uv[1]) * N) for li in f.loop_indices], fill=255)
            force.append((np.asarray(mk).astype(np.float32) / 255, hexc, 0.6))
        grade2.grade(oname, tmp, gp, CFG.get('tex', 512), force)
    else:
        from PIL import Image; Image.open(tmp).convert('RGB').resize((CFG.get('tex', 512),) * 2, Image.LANCZOS).save(gp)
    img = bpy.data.images.load(gp)
    for m in [mat]:
        for n in m.node_tree.nodes:
            if n.type == 'TEX_IMAGE': n.image = img
    path = os.path.join(OUT, oname + '.glb')
    k = 1.0
    if oname != CFG.get('ref', list(CFG['out'])[0]) and oname in OLD:   # a bigger or smaller variant (bigFish): scaled about its centre
        b = OLD[oname]; k = max(np.array(b['max']) - np.array(b['min'])) / max(omx - omn)
    for o in [ob] + ([shade] if shade else []): o.data.transform(mathutils.Matrix.Translation((octr[0], octr[1], ofloor)) @ mathutils.Matrix.Scale(k, 4) @ mathutils.Matrix.Translation((-octr[0], -octr[1], -ofloor)))
    bpy.ops.export_scene.gltf(filepath=path, export_format='GLB', export_image_format='JPEG', export_jpeg_quality=85, export_yup=True, export_apply=True, export_texcoords=True, export_normals=True)
    for o in [ob] + ([shade] if shade else []): o.data.transform(mathutils.Matrix.Translation((octr[0], octr[1], ofloor)) @ mathutils.Matrix.Scale(1 / k, 4) @ mathutils.Matrix.Translation((-octr[0], -octr[1], -ofloor)))
    print('WROTE', path, os.path.getsize(path), 'scale', round(k, 3))
