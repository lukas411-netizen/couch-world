#!/usr/bin/env python3
"""Ship round 7: pack a studio model smaller without touching its shape.
Same points, same triangles, same bones, same moves. Only the way the numbers are stored changes:
  normals   32-bit floats -> 16-bit   (1/32767 steps)
  colours   32-bit floats -> 16-bit   (1/65535 steps)
  weights   32-bit floats -> 8-bit    (four per point, made to add up to exactly 1)
  joints    16-bit        -> 8-bit    (when the model has fewer than 256 bones)
The games widen these back to floats as they load (src/unpack.ts), so nothing downstream sees a difference.
usage: slim.py in.glb out.glb"""
import sys, json, struct
import numpy as np
NC = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4, 'MAT4': 16}
DT = {5120: np.int8, 5121: np.uint8, 5122: np.int16, 5123: np.uint16, 5125: np.uint32, 5126: np.float32}
def load(p):
    d = open(p, 'rb').read(); assert d[:4] == b'glTF'
    o = 12; ch = []
    while o < len(d):
        n, t = struct.unpack('<II', d[o:o + 8]); ch.append(d[o + 8:o + 8 + n]); o += 8 + n
    return json.loads(ch[0]), ch[1]
def read(j, b, i):
    a = j['accessors'][i]; v = j['bufferViews'][a['bufferView']]; assert 'sparse' not in a
    nc = NC[a['type']]; dt = np.dtype(DT[a['componentType']]); off = v.get('byteOffset', 0) + a.get('byteOffset', 0)
    st = v.get('byteStride', 0)
    if st and st != nc * dt.itemsize:
        raw = np.frombuffer(b, np.uint8, st * (a['count'] - 1) + nc * dt.itemsize, off)
        idx = (np.arange(a['count'])[:, None] * st + np.arange(nc * dt.itemsize)[None, :]).ravel()
        return np.frombuffer(raw[idx].tobytes(), dt).reshape(a['count'], nc).copy()
    return np.frombuffer(b, dt, a['count'] * nc, off).reshape(a['count'], nc).copy()
def main(src, dst):
    j, b = load(src)
    role = {}
    for m in j['meshes']:
        for pr in m['primitives']:
            assert not pr.get('targets'), 'morph targets not handled'
            for k, v in pr['attributes'].items(): role[v] = k
            if 'indices' in pr: role[pr['indices']] = 'INDEX'
    for a in j.get('animations', []):
        for s in a['samplers']: role.setdefault(s['input'], 'TIME')
    nb = bytearray(); views = []
    for i, a in enumerate(j['accessors']):
        x = read(j, b, i); r = role.get(i, ''); ov = j['bufferViews'][a['bufferView']]
        norm = a.get('normalized', False)
        if r == 'NORMAL' and x.dtype == np.float32:
            n = np.linalg.norm(x, axis=1, keepdims=True); n[n == 0] = 1
            x = np.round(x / n * 32767).astype(np.int16); norm = True
        elif r == 'COLOR_0' and x.dtype == np.float32:
            x = np.round(np.clip(x, 0, 1) * 65535).astype(np.uint16); norm = True
        elif r == 'WEIGHTS_0' and x.dtype == np.float32:
            w = np.clip(x, 0, None); s = w.sum(axis=1, keepdims=True); s[s == 0] = 1; w = w / s * 255
            q = np.floor(w).astype(np.int32); rest = 255 - q.sum(axis=1)
            order = np.argsort(-(w - q), axis=1)                     # hand the left-over steps to the biggest remainders
            for k in range(4): q[np.arange(len(q)), order[:, k]] += (rest > k).astype(np.int32)
            assert (q.sum(axis=1) == 255).all(); x = q.astype(np.uint8); norm = True
        elif r == 'JOINTS_0' and x.dtype == np.uint16 and x.max() < 256:
            x = x.astype(np.uint8)
        nc = x.shape[1]; el = nc * x.dtype.itemsize; stride = (el + 3) & ~3 if r not in ('INDEX', 'TIME', '') else el
        vert = r not in ('INDEX', 'TIME', '')
        while len(nb) % 4: nb.append(0)
        off = len(nb)
        if vert and stride != el:
            pad = np.zeros((len(x), stride), np.uint8); pad[:, :el] = np.frombuffer(x.tobytes(), np.uint8).reshape(len(x), el); nb += pad.tobytes()
        else: nb += x.tobytes()
        v = {'buffer': 0, 'byteOffset': off, 'byteLength': len(nb) - off}
        if vert and stride != el: v['byteStride'] = stride
        if 'target' in ov: v['target'] = ov['target']
        views.append(v)
        a['bufferView'] = i; a.pop('byteOffset', None); a['componentType'] = [k for k, t in DT.items() if np.dtype(t) == x.dtype][0]
        if norm: a['normalized'] = True
        else: a.pop('normalized', None)
        if r not in ('POSITION', 'TIME'): a.pop('min', None); a.pop('max', None)
    assert not j.get('images'), 'pictures inside the model not handled'
    j['bufferViews'] = views; j['buffers'] = [{'byteLength': len(nb)}]
    for key in ('extensionsUsed', 'extensionsRequired'):
        e = j.setdefault(key, []);
        if 'KHR_mesh_quantization' not in e: e.append('KHR_mesh_quantization')
    js = json.dumps(j, separators=(',', ':')).encode()
    while len(js) % 4: js += b' '
    while len(nb) % 4: nb.append(0)
    out = struct.pack('<4sII', b'glTF', 2, 12 + 8 + len(js) + 8 + len(nb)) + struct.pack('<II', len(js), 0x4E4F534A) + js + struct.pack('<II', len(nb), 0x004E4942) + bytes(nb)
    open(dst, 'wb').write(out)
    print('%-28s %8d -> %8d  (%d%%)' % (src.split('/')[-1], len(open(src, 'rb').read()), len(out), round(100 * len(out) / len(open(src, 'rb').read()))))
main(sys.argv[1], sys.argv[2])
