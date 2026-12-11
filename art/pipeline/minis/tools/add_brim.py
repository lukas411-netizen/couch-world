# add_brim.py <in.glb> <out.glb> [z0 rin len] : add a navy cap brim sticking out the back of a backwards cap (Blender, outside-only change)
import bpy,bmesh,math,sys
a=sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else sys.argv[1:]
src,dst=a[0],a[1]; z0=float(a[2]) if len(a)>2 else 0.79; rin=float(a[3]) if len(a)>3 else 0.14; L=float(a[4]) if len(a)>4 else 0.12
cy=float(a[5]) if len(a)>5 else 0.033
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=src)
me=bpy.data.meshes.new('brim'); ob=bpy.data.objects.new('brim',me); bpy.context.scene.collection.objects.link(ob)
bm=bmesh.new(); N=24; M=6; grid=[]
for i in range(N+1):
    ang=math.radians(-62+124*i/N); row=[]
    for j in range(M+1):
        t=j/M; r=rin+L*t*(math.cos(ang)**0.8)
        x=r*math.sin(ang); y=cy+r*math.cos(ang); z=z0-0.035*t*t-0.03*(1-math.cos(ang))*t
        row.append(bm.verts.new((x,y,z)))
    grid.append(row)
for i in range(N):
    for j in range(M): bm.faces.new((grid[i][j],grid[i+1][j],grid[i+1][j+1],grid[i][j+1]))
bm.to_mesh(me); bm.free()
mod=ob.modifiers.new('s','SOLIDIFY'); mod.thickness=0.012; mod.offset=0
bpy.context.view_layer.objects.active=ob; ob.select_set(True); bpy.ops.object.modifier_apply(modifier='s'); bpy.ops.object.shade_smooth()
mat=bpy.data.materials.new('brim'); mat.use_nodes=True; b=mat.node_tree.nodes['Principled BSDF']
b.inputs['Base Color'].default_value=(0.035,0.06,0.16,1); b.inputs['Roughness'].default_value=0.7
me.materials.append(mat)
bpy.ops.export_scene.gltf(filepath=dst,export_format='GLB')
print('WROTE',dst)
