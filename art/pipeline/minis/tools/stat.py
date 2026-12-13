import bpy,sys,numpy as np
for f in sys.argv[1:]:
    bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.import_scene.gltf(filepath=f)
    for o in bpy.data.objects:
        if o.type!='MESH': continue
        m=o.data; v=np.array([o.matrix_world@x.co for x in m.vertices]); print(f.split('/')[-1],o.name,len(m.vertices),len(m.polygons),'min',v.min(0).round(3),'max',v.max(0).round(3),'mats',[ (s.material.name) for s in o.material_slots],[ (i.name,i.size[:]) for i in bpy.data.images])
        z0,z1=v[:,2].min(),v[:,2].max()
        for k in range(20):
            a=z0+(z1-z0)*k/20; b=z0+(z1-z0)*(k+1)/20; s=v[(v[:,2]>=a)&(v[:,2]<b)]
            if len(s): print('  z%.2f x[%.2f %.2f] y[%.2f %.2f] n%d'%(k/20,s[:,0].min(),s[:,0].max(),s[:,1].min(),s[:,1].max(),len(s)))
