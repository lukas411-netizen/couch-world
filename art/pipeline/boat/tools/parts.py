import bpy, bmesh, sys
a = sys.argv[sys.argv.index('--')+1:]
bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.import_scene.gltf(filepath=a[0])
o = bpy.data.objects['hull']; bm = bmesh.new(); bm.from_mesh(o.data); bm.verts.ensure_lookup_table()
seen = set(); comps = []
for v in bm.verts:
    if v.index in seen: continue
    st = [v]; seen.add(v.index); c = []
    while st:
        x = st.pop(); c.append(x)
        for e in x.link_edges:
            y = e.other_vert(x)
            if y.index not in seen: seen.add(y.index); st.append(y)
    comps.append(c)
print('components', len(comps))
for c in sorted(comps, key=len, reverse=True)[:40]:
    xs = [v.co.x for v in c]; ys = [v.co.y for v in c]; zs = [v.co.z for v in c]
    print(len(c), 'x', round(min(xs),2), round(max(xs),2), 'y', round(min(ys),2), round(max(ys),2), 'z', round(min(zs),2), round(max(zs),2))
# vertices high at the stern centre
hv = [v for v in bm.verts if v.co.y < -0.85 and v.co.z > 0.36]
print('stern high verts', len(hv), [ (round(v.co.x,2), round(v.co.y,2), round(v.co.z,2)) for v in hv[:12]])
