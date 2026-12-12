import bpy, sys, json, mathutils
blend, joints_json, out = sys.argv[sys.argv.index('--')+1:]
bpy.ops.wm.open_mainfile(filepath=blend)
J=json.load(open(joints_json))   # name -> gltf world [x,y,z] (y up)
B=lambda p: mathutils.Vector((p[0], -p[2], p[1]))   # gltf -> blender
kids={'Hips':'Spine','Spine':'Chest','Chest':'Neck','Neck':'Head'}
for s in 'LR': kids.update({'UpperArm_'+s:'LowerArm_'+s,'LowerArm_'+s:'Hand_'+s,'UpperLeg_'+s:'LowerLeg_'+s,'LowerLeg_'+s:'Foot_'+s})
par={'Hips':'Root','Spine':'Hips','Chest':'Spine','Neck':'Chest','Head':'Neck','Eye_L':'Head','Eye_R':'Head'}
for s in 'LR': par.update({'UpperArm_'+s:'Chest','LowerArm_'+s:'UpperArm_'+s,'Hand_'+s:'LowerArm_'+s,'UpperLeg_'+s:'Hips','LowerLeg_'+s:'UpperLeg_'+s,'Foot_'+s:'LowerLeg_'+s})
arm=bpy.data.armatures.new('rig'); ao=bpy.data.objects.new('rig',arm); bpy.context.scene.collection.objects.link(ao)
bpy.context.view_layer.objects.active=ao; bpy.ops.object.mode_set(mode='EDIT')
eb={}
for n,p in J.items():
    b=arm.edit_bones.new(n); b.head=B(p)
    if n in kids: b.tail=B(J[kids[n]])
    elif n=='Head': b.tail=B([p[0],1.93,p[2]])
    elif n.startswith('Hand'): b.tail=B([p[0]*1.02,0.70,p[2]])
    elif n.startswith('Foot'): b.tail=B([p[0],0.04,p[2]+0.13])
    elif n=='Root': b.tail=B([0,0.3,0])
    else: b.tail=b.head+mathutils.Vector((0,-0.02,0))
    eb[n]=b
for n,b in eb.items():
    if n in par: b.parent=eb[par[n]]
for n in ('Root','Eye_L','Eye_R'): eb[n].use_deform=False
bpy.ops.object.mode_set(mode='OBJECT')
me=bpy.data.objects['DadPic']
bpy.ops.object.select_all(action='DESELECT'); me.select_set(True); ao.select_set(True); bpy.context.view_layer.objects.active=ao
bpy.ops.object.parent_set(type='ARMATURE_AUTO')
vg=[g.name for g in me.vertex_groups]; empty=sum(1 for v in me.data.vertices if len(v.groups)==0)
print('groups',vg,'unweighted verts',empty,'of',len(me.data.vertices))
import os
if os.environ.get('POS'):   # weights were solved on the plain shape; tuck.py's moved shape goes in as a shape key (morph target) named 'tuck'
    import numpy as np; Q = np.load(os.environ['POS']); assert len(Q) == len(me.data.vertices)
    if not me.data.shape_keys: me.shape_key_add(name='Basis', from_mix=False)
    k = me.shape_key_add(name='tuck', from_mix=False)
    for d, q in zip(k.data, Q): d.co = q
    print('shape key tuck from', os.environ['POS'])
bpy.ops.wm.save_as_mainfile(filepath=out+'.blend')
bpy.ops.object.select_all(action='SELECT')
bpy.ops.export_scene.gltf(filepath=out+'.glb',export_format='GLB',export_animations=False,export_image_format='JPEG',export_jpeg_quality=88)
print('WROTE')
