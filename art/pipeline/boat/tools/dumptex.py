import bpy, sys
a = sys.argv[sys.argv.index('--')+1:]
bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.import_scene.gltf(filepath=a[0])
for m in bpy.data.materials:
    if not m.node_tree: continue
    for n in m.node_tree.nodes:
        if n.type == 'TEX_IMAGE':
            l = [ln.to_socket.name for ln in n.outputs[0].links]; print(m.name, n.image.name, n.image.size[:], l)
            n.image.filepath_raw = a[1] + '/' + n.image.name + '.png'; n.image.file_format = 'PNG'; n.image.save()
        if n.type == 'BSDF_PRINCIPLED': print('rough', n.inputs['Roughness'].default_value, 'metal', n.inputs['Metallic'].default_value)
