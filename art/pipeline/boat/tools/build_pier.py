# build_pier.py out.glb : Grandpa's pier on Lakeview Lane, built plank by plank in Blender, in the game's palette.
# Pier space (three.js): origin at the pier's centre line on the shore ground; x across (deck 0.95 wide), -z out over the
# water, y up. The walking surface follows main.ts laneSync exactly: ground (0) at z 0.0 rising to the deck (0.22) at z -0.9,
# then flat out to the end at z -3.1. The lamp stays in code (it carries a light).
import bpy, bmesh, sys, math, random
OUT = sys.argv[sys.argv.index('--') + 1]
random.seed(13)
bpy.ops.wm.read_factory_settings(use_empty=True)
def pmat(name, hexc, rough=0.88):
    m = bpy.data.materials.new(name); m.use_nodes = True; b = m.node_tree.nodes['Principled BSDF']
    c = [int(hexc[i:i + 2], 16) / 255 for i in (0, 2, 4)]; b.inputs['Base Color'].default_value = [x ** 2.2 for x in c] + [1]
    b.inputs['Roughness'].default_value = rough; b.inputs['Metallic'].default_value = 0; return m
PL = [pmat('plankA', '8f6e4a'), pmat('plankB', '836446'), pmat('plankC', '9a7852')]
DARK, ROPE, BEAM = pmat('post', '5a4030', 0.92), pmat('rope', 'c9b48a', 0.95), pmat('beam', '6b4e36', 0.9)
parts = []
# blender coordinates: x across, y = -z(three) (out over the water is +y), z up
def box(cx, cy, cz, sx, sy, sz, mat, rx=0.0, bev=0.006):
    bpy.ops.mesh.primitive_cube_add(size=1, location=(cx, cy, cz)); o = bpy.context.object; o.scale = (sx, sy, sz); o.rotation_euler = (rx, 0, random.uniform(-0.012, 0.012) if mat in PL else 0)
    bpy.ops.object.transform_apply(location=False, rotation=True, scale=True)
    if bev: m = o.modifiers.new('b', 'BEVEL'); m.width = bev; m.segments = 1; bpy.ops.object.modifier_apply(modifier='b')
    o.data.materials.append(mat); parts.append(o); return o
def post(x, y, ztop, zbot, r, mat, seg=8):
    bpy.ops.mesh.primitive_cylinder_add(vertices=seg, radius=r, depth=ztop - zbot, location=(x, y, (ztop + zbot) / 2)); o = bpy.context.object
    o.rotation_euler = (random.uniform(-0.02, 0.02), random.uniform(-0.02, 0.02), random.uniform(0, 1)); bpy.ops.object.transform_apply(rotation=True)
    m = o.modifiers.new('b', 'BEVEL'); m.width = 0.008; m.segments = 1; m.limit_method = 'ANGLE'; bpy.ops.object.modifier_apply(modifier='b')
    o.data.materials.append(mat); parts.append(o); return o
W, TOP, T = 0.95, 0.22, 0.04
Y_DECK0, Y_END = 0.9, 3.1          # deck from here (three z -0.9) out to the end (three z -3.1)
# deck planks across, a little gap between them, each a shade different and a hair out of line
y = Y_END - 0.065
while y > Y_DECK0 - 0.07:
    w = 0.12; box(random.uniform(-0.008, 0.008), y, TOP - T / 2 + random.uniform(-0.003, 0.002), W + random.uniform(-0.02, 0.02), w, T, random.choice(PL)); y -= w + 0.012
# the ramp: planks along the slope from the ground (three z 0.02) up to the deck
z0, z1, y0, y1 = 0.025, TOP, -0.02, Y_DECK0
L = math.hypot(y1 - y0, z1 - z0); ang = math.atan2(z1 - z0, y1 - y0); n = 7
for i in range(n):
    t = (i + 0.5) / n; cy, cz = y0 + (y1 - y0) * t, z0 + (z1 - z0) * t - T / 2
    box(random.uniform(-0.006, 0.006), cy, cz, W - 0.04 + random.uniform(-0.015, 0.015), L / n - 0.012, T, random.choice(PL), rx=ang)
# two stringers along the ramp and the deck, under the planks
for s in (-1, 1):
    box(s * 0.36, (Y_DECK0 + Y_END) / 2, TOP - T - 0.05, 0.07, Y_END - Y_DECK0, 0.1, BEAM)
    b = box(s * 0.36, (y0 + y1) / 2 + 0.03, (z0 + z1) / 2 - T - 0.04, 0.07, L - 0.08, 0.08, BEAM, rx=ang)
# posts down into the lake (the water is at -0.1 and you cannot see through it), with a cross beam on each pair
ys = [Y_DECK0 + 0.05, 1.65, 2.4, Y_END - 0.06]
for yy in ys:
    for s in (-1, 1): post(s * 0.44, yy, TOP - T - 0.005, -0.75, 0.055, DARK)
    box(0, yy, TOP - T - 0.07, W - 0.06, 0.07, 0.07, BEAM)
# rope rails: short posts along each side and a rope hanging between their tops
ry = [Y_DECK0 + 0.08 + i * (Y_END - 0.08 - Y_DECK0 - 0.08) / 4 for i in range(5)]
HP = 0.44
for s in (-1, 1):
    for yy in ry:
        post(s * 0.455, yy, TOP + HP, TOP - 0.1, 0.03, DARK, 8)
        bpy.ops.mesh.primitive_uv_sphere_add(segments=8, ring_count=5, radius=0.036, location=(s * 0.455, yy, TOP + HP)); c = bpy.context.object; c.scale.z = 0.6; c.data.materials.append(DARK); parts.append(c)
    for ya, yb in zip(ry, ry[1:]):
        cu = bpy.data.curves.new('rope', 'CURVE'); cu.dimensions = '3D'; cu.bevel_depth = 0.012; cu.bevel_resolution = 1; sp = cu.splines.new('POLY'); k = 10; sp.points.add(k)
        for i in range(k + 1):
            t = i / k; sp.points[i].co = (s * 0.455, ya + (yb - ya) * t, TOP + HP - 0.02 - 0.07 * 4 * t * (1 - t), 1)
        o = bpy.data.objects.new('rope', cu); bpy.context.scene.collection.objects.link(o); bpy.context.view_layer.objects.active = o; o.select_set(True)
        bpy.ops.object.convert(target='MESH'); o = bpy.context.object; o.data.materials.append(ROPE); parts.append(o)
# a mooring cleat on the deck by the end
box(-0.3, Y_END - 0.3, TOP + 0.02, 0.05, 0.16, 0.03, DARK)
for o in bpy.context.scene.objects: o.select_set(o in parts)
bpy.context.view_layer.objects.active = parts[0]; bpy.ops.object.join(); pier = bpy.context.object; pier.name = 'pier'; pier.data.name = 'pier'
for f in pier.data.polygons: f.use_smooth = False
print('TRIS', sum(len(p.vertices) - 2 for p in pier.data.polygons))
bpy.ops.export_scene.gltf(filepath=OUT, export_format='GLB', export_yup=True, export_apply=True)
print('WROTE', OUT)
