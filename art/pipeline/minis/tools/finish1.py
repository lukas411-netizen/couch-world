# finish1.py <src> <name> : level 1 minis. Optimise only (Luke's rule): Meshy painted GLB -> feet at 0, 1 unit tall,
# thinned to TRIS (6000) triangles, 1024 JPEG texture, soft roughness 0.4 -> ../out/<name>.glb
import bpy,sys,os
from mathutils import Vector
here=os.path.dirname(os.path.abspath(__file__)); src,name=sys.argv[-2],sys.argv[-1]
bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.import_scene.gltf(filepath=os.path.join(here,'..','meshy',src+'.glb'))
ob=[o for o in bpy.data.objects if o.type=='MESH'][0]; bpy.context.view_layer.objects.active=ob; ob.select_set(True)
bpy.ops.object.transform_apply(location=True,rotation=True,scale=True); me=ob.data
xs=[v.co.x for v in me.vertices]; ys=[v.co.y for v in me.vertices]; zs=[v.co.z for v in me.vertices]
cx,cy,z0=(min(xs)+max(xs))/2,(min(ys)+max(ys))/2,min(zs); k=1/(max(zs)-z0)
for v in me.vertices: v.co=Vector(((v.co.x-cx)*k,(v.co.y-cy)*k,(v.co.z-z0)*k))
TRIS=int(os.environ.get('TRIS','6000')); n0=sum(len(p.vertices)-2 for p in me.polygons)
if n0>TRIS:
    md=ob.modifiers.new('thin','DECIMATE'); md.ratio=TRIS/n0; bpy.ops.object.modifier_apply(modifier='thin'); bpy.ops.object.shade_smooth()
# a grade toward Meshy's own picture: its raw texture is pale and washes out under the game's bright light
from PIL import Image,ImageEnhance
for m in bpy.data.materials:
    if not m.use_nodes: continue
    for n in m.node_tree.nodes:
        if n.type!='TEX_IMAGE' or not n.image: continue
        img=n.image; f='/tmp/g_%s_%s.png'%(name,img.name.replace('/','_')); img.file_format='PNG'; img.filepath_raw=f; img.save()
        im=Image.open(f).convert('RGB').resize((1024,1024),Image.LANCZOS)
        im=ImageEnhance.Color(im).enhance(float(os.environ.get('SAT','1.4'))); im=ImageEnhance.Contrast(im).enhance(1.15); im=ImageEnhance.Brightness(im).enhance(float(os.environ.get('BRI','0.8')))
        f2=f.replace('.png','_g.png'); im.save(f2); ni=bpy.data.images.load(f2); ni.pack(); n.image=ni
for m in bpy.data.materials:
    if m.use_nodes:
        for n in m.node_tree.nodes:
            if n.type=='BSDF_PRINCIPLED': n.inputs['Roughness'].default_value=0.4; n.inputs['Metallic'].default_value=0.0
os.makedirs(os.path.join(here,'..','out'),exist_ok=True)
bpy.ops.export_scene.gltf(filepath=os.path.join(here,'..','out',name+'.glb'),export_format='GLB',export_image_format='JPEG',export_jpeg_quality=88,export_yup=True)
print('WROTE',name,n0,'->',sum(len(p.vertices)-2 for p in me.polygons))
