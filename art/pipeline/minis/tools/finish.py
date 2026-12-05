# finish.py olive|nib|pickle : Meshy painted GLB -> Blender clean up -> out/<name>.glb (feet at 0, 1 unit tall, +Z front in glTF)
# nib: lower body squashed so he is a stubby end piece, round top sliced flat and capped with a cut-salami face, red graded darker + fat flecks.
import bpy,bmesh,sys,os,numpy as np,colorsys,random
from mathutils import Vector
from PIL import Image,ImageDraw,ImageFilter
here=os.path.dirname(os.path.abspath(__file__)); name=sys.argv[-1]
SRC={'onion':'onionCr','don':'donIr','ball':'ballBr','chad':'chadBr','olive':'oliveBr','olive2':'oliveBr','nib':'nibAr','pickle':'pickleCr'}[name]
bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.import_scene.gltf(filepath=os.path.join(here,'..','meshy',SRC+'.glb'))
ob=[o for o in bpy.data.objects if o.type=='MESH'][0]; bpy.context.view_layer.objects.active=ob; ob.select_set(True)
bpy.ops.object.transform_apply(location=True,rotation=True,scale=True)
me=ob.data; z0=min(v.co.z for v in me.vertices); z1=max(v.co.z for v in me.vertices); H=z1-z0; fz=lambda f:z0+H*f
capmat=None
if name=='nib':
    a,b,k=fz(0.22),fz(0.55),0.2
    for v in me.vertices:
        z=v.co.z
        if z>b: v.co.z=a+(b-a)*k+(z-b)
        elif z>a: v.co.z=a+(z-a)*k
    cut=fz(0.885)-(b-a)*(1-k)
    bm=bmesh.new(); bm.from_mesh(me)
    geom=[f for f in bm.faces if abs(f.calc_center_median().x)<0.38 and f.calc_center_median().z>cut-0.25]
    geom+=list({e for f in geom for e in f.edges})+list({v for f in geom for v in f.verts})
    r=bmesh.ops.bisect_plane(bm,geom=geom,plane_co=(0,0,cut),plane_no=(0,-0.26,0.966),clear_outer=True,dist=1e-5)
    ce=[e for e in r['geom_cut'] if isinstance(e,bmesh.types.BMEdge)]
    cv={v for e in ce for v in e.verts}; cen=sum((v.co for v in cv),Vector())/len(cv)
    # a small raised rim then the flat cut face
    uv=bm.loops.layers.uv.active; c=bm.verts.new(cen+Vector((0,0,0.0))); R=max((v.co-cen).length for v in cv)
    for e in ce:
        v1,v2=[bm.verts.new(v.co) for v in e.verts]  # own rim so the cut face shades flat
        f=bm.faces.new((c,v1,v2)); f.material_index=1
        for l in f.loops: l[uv].uv=(0.5+(l.vert.co.x-cen.x)/(2*R)*0.96,0.5+(l.vert.co.y-cen.y)/(2*R)*0.96)
    bmesh.ops.recalc_face_normals(bm,faces=[f for f in bm.faces if f.material_index==1])
    for f in bm.faces:
        if f.material_index==1 and f.normal.z<0: f.normal_flip()
    bm.to_mesh(me); bm.free()
    # the cut face texture: marbled red meat with white fat
    random.seed(7); S=512; im=Image.new('RGB',(S,S),(150,30,22)); d=ImageDraw.Draw(im)
    for i in range(260):
        x,y=random.uniform(0,S),random.uniform(0,S); r_=random.uniform(4,16); col=random.choice([(196,48,36),(170,36,28),(120,20,16)]); d.ellipse((x-r_,y-r_*random.uniform(.6,1),x+r_,y+r_),fill=col)
    for i in range(150):
        x,y=random.uniform(0,S),random.uniform(0,S); r_=random.uniform(4,13); d.ellipse((x-r_,y-r_*random.uniform(.5,1),x+r_,y+r_*random.uniform(.5,1)),fill=(250,232,220))
    im=im.filter(ImageFilter.GaussianBlur(1.2)); d=ImageDraw.Draw(im); d.ellipse((6,6,S-6,S-6),outline=(96,16,12),width=14)
    im.save('/tmp/cap.png'); ci=bpy.data.images.load('/tmp/cap.png'); ci.pack()
    capmat=bpy.data.materials.new('cut'); capmat.use_nodes=True; n=capmat.node_tree; bs=n.nodes['Principled BSDF']; t=n.nodes.new('ShaderNodeTexImage'); t.image=ci; n.links.new(t.outputs[0],bs.inputs['Base Color']); bs.inputs['Roughness'].default_value=0.3
    me.materials.append(capmat)
extra=[]
def plain(nm,col,rough=0.3):
    m=bpy.data.materials.new(nm); m.use_nodes=True; b=m.node_tree.nodes['Principled BSDF']; b.inputs['Base Color'].default_value=(*[((c/255)**2.2) for c in col],1); b.inputs['Roughness'].default_value=rough; return m
def prim(op,mat,**kw):
    op(**kw); o=bpy.context.active_object; o.data.materials.append(mat); extra.append(o); return o
if name=='olive2':
    # in-between olive: plain fat olive, short legs, Meshy's knob and pick cut off, a proper pimento in a ring and a party pick through him
    a,b,k=fz(0.08),fz(0.22),0.45; top=fz(0.765)
    for v in me.vertices:
        z=v.co.z
        if z>b: v.co.z=a+(b-a)*k+(z-b); v.co.x*=1.2; v.co.y*=1.12
        elif z>a: v.co.z=a+(z-a)*k
    top-=(b-a)*(1-k)
    bm=bmesh.new(); bm.from_mesh(me)
    geom=list(bm.faces)+list(bm.edges)+list(bm.verts)
    r=bmesh.ops.bisect_plane(bm,geom=geom,plane_co=(0,0,top),plane_no=(0,0,1),clear_outer=True,dist=1e-5)
    cv=[v for v in r['geom_cut'] if isinstance(v,bmesh.types.BMVert)]; cen=sum((v.co for v in cv),Vector())/len(cv); R=max((v.co-cen).length for v in cv)
    bm.to_mesh(me); bm.free()
    red=plain('pimento',(226,44,38),0.22); ring=plain('ring',(84,108,30)); wood=plain('wood',(226,196,140),0.6)
    o=prim(bpy.ops.mesh.primitive_uv_sphere_add,red,radius=R*0.92,location=(cen.x,cen.y,top+0.01),segments=24,ring_count=12); o.scale=(1,1,0.62); bpy.ops.object.shade_smooth()
    o=prim(bpy.ops.mesh.primitive_torus_add,ring,major_radius=R*0.98,minor_radius=0.035,location=(cen.x,cen.y,top),major_segments=28,minor_segments=8); bpy.ops.object.shade_smooth()
    import math
    mid=Vector((0.0,0.02,fz(0.5)-(b-a)*(1-k))); ang=math.radians(-52); L=1.75; d=Vector((math.sin(-ang),0,math.cos(ang)))
    o=prim(bpy.ops.mesh.primitive_cylinder_add,wood,radius=0.018,depth=L,location=mid,vertices=8); o.rotation_euler=(0,-ang,0)
    o=prim(bpy.ops.mesh.primitive_cone_add,wood,radius1=0.018,radius2=0,depth=0.09,location=mid-d*(L/2+0.045),vertices=8); o.rotation_euler=(0,-ang+math.pi,0)
    for i,col in enumerate([(245,200,40),(40,120,220),(230,60,50),(245,200,40),(40,120,220)]):
        o=prim(bpy.ops.mesh.primitive_cone_add,plain('frill%d'%i,col,0.5),radius1=0.0,radius2=0.05,depth=0.2,location=mid+d*(L/2-0.02),vertices=6); o.rotation_euler=(math.radians(-40+i*20)*0.8,-ang+math.radians(-36+i*18),0); o.scale=(1,0.25,1)
# texture grade
img=bpy.data.images['Image_0']; img.file_format='PNG'; img.filepath_raw='/tmp/tex_%s.png'%name; img.save()
im=Image.open('/tmp/tex_%s.png'%name).convert('RGB').resize((1024,1024),Image.LANCZOS); hsv=np.array(im.convert('HSV')).astype(np.float32)/255.
h,s,v=hsv[...,0],hsv[...,1],hsv[...,2]
if name=='nib':
    m=(s>0.45)&((h<0.06)|(h>0.93))
    rnd=np.random.default_rng(3); fl=Image.new('L',(1024,1024),0); d=ImageDraw.Draw(fl)
    for i in range(900):
        x,y=rnd.uniform(0,1024,2); r_=rnd.uniform(1.2,3.2); d.ellipse((x-r_,y-r_*0.7,x+r_,y+r_*0.7),fill=255)
    fl=np.array(fl.filter(ImageFilter.GaussianBlur(0.7)))/255.
    v2=np.where(m,v*0.66,v); h2=np.where(m,0.012,h); s2=np.where(m,np.minimum(1,s*1.05),s)
    f=fl*m; s2=s2*(1-f*0.75); v2=v2*(1-f)+f*0.95; h2=np.where(f>0.3,0.06,h2); h,s,v=h2,s2,v2
if name=='olive2':
    g=(s>0.35)&(h>0.2)&(h<0.4); hg,sg,vg=0.25,0.8,np.median(v[g])
    red=(s>0.5)&((h<0.05)|(h>0.94)); v=np.where(red,v*0.8*min(1,vg/max(1e-3,np.median(v[red]))),v)
    body=red|((h>0.07)&(h<0.45)&(s>0.18)&(v>0.18))   # belly patch, old cap and skin all become one olive green
    h=np.where(body,hg,h); s=np.where(body,sg,s)
if name in('olive','olive2'):
    m=(s>0.3)&(h>0.2)&(h<0.42); h=np.where(m,h-0.035,h); s=np.where(m,s*0.92,s)
out=Image.fromarray((np.stack([h,s,v],-1)*255).clip(0,255).astype(np.uint8),'HSV').convert('RGB'); out.save('/tmp/tex2_%s.png'%name)
ni=bpy.data.images.load('/tmp/tex2_%s.png'%name); ni.pack()
mat=ob.material_slots[0].material
for n in mat.node_tree.nodes:
    if n.type=='TEX_IMAGE': n.image=ni
    if n.type=='BSDF_PRINCIPLED': n.inputs['Roughness'].default_value=0.28; n.inputs['Metallic'].default_value=0.0
for o in extra: o.select_set(True)
bpy.context.view_layer.objects.active=ob; ob.select_set(True)
if extra: bpy.ops.object.join(); bpy.ops.object.transform_apply(location=True,rotation=True,scale=True); me=ob.data
# feet at 0, 1 tall
zs=[v.co.z for v in me.vertices]; zz0,zz1=min(zs),max(zs); k=1/(zz1-zz0)
for v in me.vertices: v.co=Vector((v.co.x*k,v.co.y*k,(v.co.z-zz0)*k))
# optimise for phones: thin to about TRIS triangles (Luke 2026-12-05: Blender is for optimising, not reshaping)
TRIS=int(os.environ.get('TRIS','6000')); n0=sum(len(p_.vertices)-2 for p_ in ob.data.polygons)
if n0>TRIS:
    md=ob.modifiers.new('thin','DECIMATE'); md.ratio=TRIS/n0; bpy.context.view_layer.objects.active=ob; bpy.ops.object.modifier_apply(modifier='thin'); bpy.ops.mesh.customdata_custom_splitnormals_clear(); bpy.ops.object.shade_smooth()
print('TRIS',n0,'->',sum(len(p_.vertices)-2 for p_ in ob.data.polygons))
bpy.ops.export_scene.gltf(filepath=os.path.join(here,'..','out',name+'.glb'),export_format='GLB',export_image_format='JPEG',export_jpeg_quality=88,export_yup=True)
print('WROTE',name,len(me.polygons))
