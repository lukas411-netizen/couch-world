# The 70s couch (Luke 2026-11-30: "make it look old like 70's but cool ... it is a lid to the underworld"). Built by script,
# no AI: puffy rounded blocks in corduroy, a walnut plinth and walnut arm caps, a channel-tufted back (six fat tubes), three
# loose seat cushions. The middle one is the 'lid' (node of its own, same place as the AI couch's lid: hinge at three z 0,
# y 0.43, x 0), a touch narrower so a crack shows down both sides, with two brass hinges at the back and a brass ring pull
# on its front, like a trapdoor. Same size as before: W 2.5, D 1.0, seat top 0.6, arms ~0.75, back 0.99.
# Materials: 'fabric' (pale grey corduroy texture: the game tints it with the chosen fabric), 'wood' (walnut), 'brass'.
# Run: python3 build_couch70.py   -> ../out/couch70.glb (+ couch70.json)
import bpy, bmesh, os, math, json
import numpy as np
from PIL import Image, ImageFilter
HERE = os.path.dirname(os.path.abspath(__file__)); OUT = os.path.join(HERE, '..', 'out'); os.makedirs(OUT, exist_ok=True)
rng = np.random.default_rng(7)

# ---------- textures ----------
def corduroy(path, n=512):
    # soft vertical wales (ribs), a faint weave and a little light/dark drift so big faces are not flat
    x = np.arange(n)[None, :].repeat(n, 0).astype(float); y = x.T
    wale = 0.5 + 0.5 * np.cos(2 * np.pi * x / (n / 32))           # 32 ribs a tile
    weave = rng.normal(0, 1, (n, n)); weave = np.array(Image.fromarray(((weave * 20) + 128).clip(0, 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(0.7))) / 255 - 0.5
    drift = np.array(Image.fromarray((rng.normal(128, 40, (16, 16))).clip(0, 255).astype(np.uint8)).resize((n, n), Image.BICUBIC)) / 255 - 0.5
    v = 0.80 + 0.10 * wale + 0.10 * weave + 0.04 * drift
    Image.fromarray((v.clip(0, 1) * 255).astype(np.uint8)).convert('RGB').save(path)
def walnut(path, n=512):
    x = np.arange(n)[None, :].repeat(n, 0).astype(float); y = x.T
    warp = np.array(Image.fromarray((rng.normal(128, 60, (32, 4))).clip(0, 255).astype(np.uint8)).resize((n, n), Image.BICUBIC)) / 255 - 0.5
    g = np.sin((x / n * 16 + warp * 0.8) * 2 * np.pi) * 0.5 + 0.5
    fine = np.array(Image.fromarray((rng.normal(128, 50, (24, n))).clip(0, 255).astype(np.uint8)).resize((n, n), Image.BICUBIC)) / 255 - 0.5
    t = (0.45 * g ** 4 + 0.35 * fine + 0.45).clip(0, 1)
    dark, light = np.array([64, 36, 22]), np.array([118, 72, 42])
    img = dark[None, None, :] * (1 - t[..., None]) + light[None, None, :] * t[..., None]
    Image.fromarray(img.clip(0, 255).astype(np.uint8)).save(path)
TEX = {'fabric': os.path.join(OUT, 'c70_fabric.png'), 'wood': os.path.join(OUT, 'c70_wood.png')}
corduroy(TEX['fabric']); walnut(TEX['wood'])

# ---------- shapes (three.js coordinates: x across, y up, z toward the room) ----------
def rblock(x0, x1, y0, y1, z0, z1, r, puff=(0, 0, 0), n=(14, 8, 10), tilt=None, uvs=1.0):
    """a rounded box with faces that bulge: puff = (bulge of the x faces, y faces, z faces). Returns verts, faces, uvs"""
    c = np.array([(x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2]); h = np.array([(x1 - x0) / 2, (y1 - y0) / 2, (z1 - z0) / 2])
    r = min(r, *(h * 0.98)); core = h - r
    bm = bmesh.new(); bmesh.ops.create_cube(bm, size=2.0)
    bmesh.ops.subdivide_edges(bm, edges=bm.edges[:], cuts=min(max(n), 7), use_grid_fill=True)
    V = np.array([v.co[:] for v in bm.verts])
    # spread the grid so the rounded corners get more lines: push points out toward the edge of each face
    S = np.sign(V) * np.abs(V) ** 0.8
    P = S * h
    q = np.clip(P, -core, core); d = P - q; L = np.linalg.norm(d, axis=1, keepdims=True); L[L == 0] = 1
    # where a point lies on a flat face it stays; near corners it is rounded onto a sphere of radius r round the core
    P = q + d / L * r
    # bulge: each face pushed out most at its middle
    u = np.clip(S, -1, 1)
    for ax in range(3):
        o = [a for a in range(3) if a != ax]
        P[:, ax] += np.sign(S[:, ax]) * puff[ax] * (1 - u[:, o[0]] ** 2) * (1 - u[:, o[1]] ** 2) * (np.abs(S[:, ax]) > 0.999)
    P += c
    if tilt:   # (angle about x, pivot y, pivot z): lean it back
        a, py, pz = tilt; yy, zz = P[:, 1] - py, P[:, 2] - pz
        P[:, 1] = py + yy * math.cos(a) - zz * math.sin(a); P[:, 2] = pz + yy * math.sin(a) + zz * math.cos(a)
    for v, p in zip(bm.verts, P): v.co = p
    bm.normal_update()
    out_v = P.tolist(); out_f = []; out_uv = []
    for f in bm.faces:
        nrm = np.abs(np.array(f.normal[:])); ax = int(np.argmax(nrm))
        idx = [v.index for v in f.verts]; out_f.append(idx)
        # box projection: ribs run up the back and front, front to back across seats
        uvl = []
        for i in idx:
            p = P[i]
            if ax == 0: uv = (p[2], p[1])
            elif ax == 1: uv = (p[0], p[2])
            else: uv = (p[0], p[1])
            uvl.append((uv[0] * 2 * uvs, uv[1] * 2 * uvs))
        out_uv.append(uvl)
    bm.free()
    return out_v, out_f, out_uv

PARTS = {'body': [], 'lid': []}
def add(node, mat, geo): PARTS[node].append((mat, geo))
# walnut plinth, a little in from the fabric all round
add('body', 'wood', rblock(-1.22, 1.22, 0.0, 0.12, -0.47, 0.455, 0.015, n=(16, 3, 8)))
# arms: fat upholstered blocks with walnut caps
for s in (-1, 1):
    xa, xb = sorted((s * 1.25, s * 1.0))
    add('body', 'fabric', rblock(xa, xb, 0.1, 0.725, -0.5, 0.49, 0.07, puff=(0.012, 0, 0.01), n=(6, 12, 12)))
    add('body', 'wood', rblock(xa - 0.008, xb + 0.008, 0.715, 0.765, -0.51, 0.505, 0.016, n=(4, 3, 12)))
# back frame, lower now, so the cushions read as cushions
add('body', 'fabric', rblock(-1.0, 1.0, 0.1, 0.70, -0.5, -0.34, 0.05, n=(16, 8, 4)))
# round 2 (Luke 2026-11-30: "the back rest is strange"): three plump square back cushions, one over each seat cushion, leaning back
for s in (-1, 0, 1):
    cx = s * 0.673
    add('body', 'fabric', rblock(cx - 0.322, cx + 0.322, 0.44, 0.94, -0.37, -0.12, 0.085, puff=(0.006, 0.01, 0.028), n=(12, 12, 8), tilt=(-0.17, 0.44, -0.25)))
# seat deck, with a hole under the lid (x -0.31..0.31, z 0.03..0.45)
add('body', 'fabric', rblock(-1.0, -0.31, 0.1, 0.435, -0.36, 0.49, 0.03, n=(8, 6, 8)))
add('body', 'fabric', rblock(0.31, 1.0, 0.1, 0.435, -0.36, 0.49, 0.03, n=(8, 6, 8)))
add('body', 'fabric', rblock(-0.315, 0.315, 0.1, 0.435, -0.36, 0.03, 0.02, n=(6, 6, 4)))
add('body', 'fabric', rblock(-0.315, 0.315, 0.1, 0.435, 0.45, 0.49, 0.015, n=(6, 6, 2)))
# the two side seat cushions (top 0.6 where she sits)
for s in (-1, 1):
    cx = s * 0.673
    add('body', 'fabric', rblock(cx - 0.328, cx + 0.328, 0.43, 0.585, 0.0, 0.505, 0.055, puff=(0.006, 0.016, 0.01), n=(12, 6, 10)))
# THE LID: the middle cushion, 2.5 cm narrower each side so the crack shows
add('lid', 'fabric', rblock(-0.318, 0.318, 0.43, 0.585, 0.0, 0.505, 0.055, puff=(0.004, 0.016, 0.01), n=(12, 6, 10)))
# brass: two hinges on its back edge, a ring pull hanging on its front
for hx in (-0.2, 0.2):
    add('lid', 'brass', rblock(hx - 0.045, hx + 0.045, 0.425, 0.445, -0.03, 0.03, 0.004, n=(3, 2, 3)))
    add('lid', 'brass', rblock(hx - 0.045, hx + 0.045, 0.425, 0.455, -0.012, 0.012, 0.011, n=(4, 3, 3)))   # the knuckle
add('lid', 'brass', rblock(-0.04, 0.04, 0.505, 0.555, 0.505, 0.513, 0.006, n=(3, 3, 2)))     # back plate on the cushion's front
def ring(cx, cy, cz, R=0.03, t=0.0065, nu=28, nv=10):
    V, F = [], []
    for i in range(nu):
        a = 2 * math.pi * i / nu
        for j in range(nv):
            b = 2 * math.pi * j / nv
            V.append((cx + (R + t * math.cos(b)) * math.cos(a), cy + (R + t * math.cos(b)) * math.sin(a), cz + t * math.sin(b)))
    for i in range(nu):
        for j in range(nv):
            a, b = i * nv + j, ((i + 1) % nu) * nv + j
            F.append([a, b, ((i + 1) % nu) * nv + (j + 1) % nv, i * nv + (j + 1) % nv])
    return V, F, [[(0, 0)] * 4 for _ in F]
add('lid', 'brass', ring(0, 0.5, 0.523))
add('lid', 'brass', rblock(-0.008, 0.008, 0.52, 0.54, 0.51, 0.524, 0.004, n=(2, 2, 2)))   # the little loop it hangs from

# ---------- into Blender ----------
bpy.ops.wm.read_factory_settings(use_empty=True)
def material(name):
    m = bpy.data.materials.new(name); m.use_nodes = True; b = m.node_tree.nodes['Principled BSDF']
    if name in TEX:
        t = m.node_tree.nodes.new('ShaderNodeTexImage'); t.image = bpy.data.images.load(TEX[name]); m.node_tree.links.new(t.outputs['Color'], b.inputs['Base Color'])
    else: b.inputs['Base Color'].default_value = (0.78, 0.55, 0.2, 1)
    b.inputs['Roughness'].default_value = {'fabric': 0.95, 'wood': 0.45, 'brass': 0.3}[name]
    b.inputs['Metallic'].default_value = 0.0
    return m
MATS = {k: material(k) for k in ('fabric', 'wood', 'brass')}
info = {}
for node, parts in PARTS.items():
    V, F, UV, MI = [], [], [], []
    order = list(MATS)
    for mat, (v, f, uv) in parts:
        o = len(V); V += [(p[0], -p[2], p[1]) for p in v]   # three (x, y, z) -> blender (x, -z, y)
        F += [[i + o for i in ff] for ff in f]; UV += uv; MI += [order.index(mat)] * len(f)
    me = bpy.data.meshes.new(node); me.from_pydata(V, [], F); me.update()
    uvl = me.uv_layers.new(name='UVMap')
    k = 0
    for poly, uvs in zip(me.polygons, UV):
        for li, uv in zip(poly.loop_indices, uvs): uvl.data[li].uv = uv
    used = sorted(set(MI))
    for i in used: me.materials.append(MATS[order[i]])
    for poly, mi in zip(me.polygons, MI): poly.material_index = used.index(mi); poly.use_smooth = True
    bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-6); bm.to_mesh(me); bm.free()
    me.set_sharp_from_angle(angle=math.radians(50))
    ob = bpy.data.objects.new(node, me); bpy.context.scene.collection.objects.link(ob)
    info[node] = dict(verts=len(me.vertices), faces=len(me.polygons))
bpy.ops.export_scene.gltf(filepath=os.path.join(OUT, 'couch70b.glb'), export_format='GLB', export_image_format='JPEG', export_jpeg_quality=88, export_apply=True)
json.dump(info, open(os.path.join(OUT, 'couch70b.json'), 'w'), indent=1); print('COUCH70', info)
