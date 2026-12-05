# finish.py olive|nib|pickle : Meshy painted GLB -> Blender clean up -> out/<name>.glb (feet at 0, 1 unit tall, +Z front in glTF)
# nib: lower body squashed so he is a stubby end piece, round top sliced flat and capped with a cut-salami face, red graded darker + fat flecks.
import bpy,bmesh,sys,os,math,numpy as np,colorsys,random
from mathutils import Vector
from PIL import Image,ImageDraw,ImageFilter
here=os.path.dirname(os.path.abspath(__file__)); name=sys.argv[-1]
SRC={'olive':'oliveBr','olive2':'oliveBr','nib':'nibAr','pickle':'pickleCr'}[name]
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
extra=[]; LID=float(os.environ.get('LID','0.32')); EYEIN=float(os.environ.get('EYEIN','0.8')); BROW=0.76; BROW_IT=int(os.environ.get('BROW_IT','18'))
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
    # Luke: lose the heavy brow -> melt the sculpted brow ridge down to a soft one
    bmesh.ops.remove_doubles(bm,verts=bm.verts,dist=1e-5)
    # Luke: the old sculpted brow must be truly gone -> the forehead is rebuilt as a clean olive dome:
    # front points above the eye line are moved onto the ellipse the smooth back of the head makes at that height
    zb0=min(v.co.z for v in bm.verts); zb1=max(v.co.z for v in bm.verts); zfr=lambda v:(v.co.z-zb0)/(zb1-zb0)
    bins=np.linspace(BROW-0.08,1.0,36); rx=[]; ry=[]
    for i in range(len(bins)-1):
        vs=[v for v in bm.verts if bins[i]<=zfr(v)<bins[i+1]+0.01 and v.co.y>0]
        rx.append(max(abs(v.co.x) for v in vs)); ry.append(max(v.co.y for v in vs))
    bc=(bins[:-1]+bins[1:])/2
    for v in bm.verts:
        f=zfr(v)
        if v.co.y<0 and f>BROW-0.045:
            w=min(1,max(0,(f-(BROW-0.045))/0.03)); w=w*w*(3-2*w); a_=float(np.interp(f,bc,rx)); b_=float(np.interp(f,bc,ry)); th=math.atan2(v.co.y/b_,v.co.x/a_)
            v.co.x+= (a_*math.cos(th)-v.co.x)*w; v.co.y+=(b_*math.sin(th)-v.co.y)*w
    fv=[v for v in bm.verts if v.co.y<0.05 and BROW-0.06<zfr(v)<0.99]
    fv=[v for v in fv if zfr(v)>BROW-0.02]
    for _ in range(12): bmesh.ops.smooth_vert(bm,verts=fv,factor=0.5,use_axis_x=True,use_axis_y=True,use_axis_z=True)
    cv=[v for v in bm.verts if v.is_valid and abs(v.co.z-top)<1e-4]; cen=sum((v.co for v in cv),Vector())/len(cv); R=max((v.co-cen).length for v in cv)
    bm.to_mesh(me); bm.free()
    bpy.ops.mesh.customdata_custom_splitnormals_clear(); bpy.ops.object.shade_smooth()   # the imported normals no longer fit the new forehead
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
def posmap(N=1024):
    # where on the model each texture pixel sits (Blender x, y, z; front is -y); nan where the texture is unused
    pm=np.full((N,N,3),np.nan,np.float32); uvl=me.uv_layers.active.data
    for poly in me.polygons:
        if poly.material_index!=0 or len(poly.loop_indices)!=3: continue
        uv=np.array([[uvl[i].uv[0]*N,(1-uvl[i].uv[1])*N] for i in poly.loop_indices]); P3=np.array([me.vertices[me.loops[i].vertex_index].co[:] for i in poly.loop_indices])
        x0,y0=np.floor(uv.min(0)-1).astype(int).clip(0,N-1); x1,y1=np.ceil(uv.max(0)+1).astype(int).clip(0,N-1)
        xs,ys=np.meshgrid(np.arange(x0,x1+1)+0.5,np.arange(y0,y1+1)+0.5); T=np.array([uv[1]-uv[0],uv[2]-uv[0]]).T; det=np.linalg.det(T)
        if abs(det)<1e-9: continue
        q=np.linalg.solve(T,np.stack([xs.ravel()-uv[0,0],ys.ravel()-uv[0,1]])); b,c=q; a=1-b-c; ok=(a>=-0.6/ max(1,abs(det))**0.5-0.02)&(b>=-0.05)&(c>=-0.05)&(a>=-0.05)
        pts=np.outer(a,P3[0])+np.outer(b,P3[1])+np.outer(c,P3[2]); yy=ys.ravel().astype(int)[ok]; xx=xs.ravel().astype(int)[ok]; pm[yy,xx]=pts[ok]
    return pm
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
    h0,s0,v0=h.copy(),s.copy(),v.copy()
    red=(s>0.5)&((h<0.05)|(h>0.94))
    body=red|((h>0.07)&(h<0.45)&(s>0.18)&(v>0.18))   # belly patch, old cap and skin all become one olive green
    pm=posmap(); zs_=[v_.co.z for v_ in me.vertices]; zmn=min(zs_); zH=max(zs_)-zmn; zf=(pm[...,2]-zmn)/zH; front=pm[...,1]<-0.05; X=pm[...,0]; Z=pm[...,2]
    white=(s0<0.22)&(v0>0.7)&front&(zf>0.5)
    cs=[]; 
    for sgn in (-1,1):
        m_=white&(X*sgn>0.02); cx,cz=np.median(X[m_]),np.median(Z[m_]); Re=np.percentile(np.hypot(X[m_]-cx,Z[m_]-cz),90); cs.append((cx,cz,Re))
    Re=min(c[2] for c in cs); d=np.minimum(*[np.hypot(X-c[0],Z-c[1]) for c in cs]); ezf=(np.mean([c[1] for c in cs])-zmn)/zH
    ineye=front&(white|((d<Re*0.7)&((v0<0.5)|(h0>0.2)))&(d<Re*1.3))
    # one colour everywhere; a little of the painted shading kept on the face only
    keep=np.clip((zf-0.5)/0.12,0,1)*0.45; keep=np.nan_to_num(keep)
    h=np.where(body,hg,h); s=np.where(body,sg,s); v=np.where(body,vg+(np.where(red,vg,v0)-vg)*keep,v)
    brow=(v0<0.5)&front&(zf>ezf-0.04)&~ineye          # the black brow and lashes become plain skin
    h=np.where(brow,hg,h); s=np.where(brow,sg,s); v=np.where(brow,vg,v)
    # the painted eyes go (skin colour); real toy eyeballs are set into the sockets below
    eyeall=front&(d<Re*2.2)&(zf>ezf-0.07)
    wz=np.nan_to_num(np.clip((zf-(ezf-0.16))/0.1,0,1))*(front&(d<Re*2.6)); h=np.where(eyeall,hg,h); s=np.where(eyeall,sg,s); v=np.where(body|eyeall,v*(1-wz)+vg*wz,v)
    EY=[(c[0],float(np.nanmedian(pm[...,1][white&(np.hypot(X-c[0],Z-c[1])<Re)])),c[1]) for c in cs]; ER=Re
    # texture gutters (pixels no triangle covers) take their neighbour's colour so no dark seams show
    ok=~np.isnan(pm[...,0])
    for _ in range(6):
        for dy,dx in ((0,1),(0,-1),(1,0),(-1,0)):
            src=np.roll(ok,(dy,dx),(0,1))&~ok
            for arr in (h,s,v): arr[src]=np.roll(arr,(dy,dx),(0,1))[src]
            ok=ok|src
if name in('olive','olive2'):
    m=(s>0.3)&(h>0.2)&(h<0.42); h=np.where(m,h-0.035,h); s=np.where(m,s*0.92,s)
out=Image.fromarray((np.stack([h,s,v],-1)*255).clip(0,255).astype(np.uint8),'HSV').convert('RGB'); out.save('/tmp/tex2_%s.png'%name)
ni=bpy.data.images.load('/tmp/tex2_%s.png'%name); ni.pack()
mat=ob.material_slots[0].material
for n in mat.node_tree.nodes:
    if n.type=='TEX_IMAGE': n.image=ni
    if n.type=='BSDF_PRINCIPLED': n.inputs['Roughness'].default_value=0.28; n.inputs['Metallic'].default_value=0.0
if name=='olive2':
    wh=plain('eyewhite',(250,250,246),0.15); iri=plain('iris',(96,58,24),0.2); blk=plain('pupil',(8,8,8),0.1)
    # eyes pulled in toward the nose and set on the new forehead surface, looking straight ahead
    EY2=[]
    for (ex,ey,ez) in EY:
        ex2=ex*EYEIN; near=min((v_ for v_ in me.vertices if v_.co.y<0),key=lambda v_:(v_.co.x-ex2)**2+(v_.co.z-ez)**2); EY2.append((ex2,near.co.y,ez))
    EY=EY2
    for (ex,ey,ez) in EY:
        r_=ER*1.0; cy=ey+r_*0.3; sg_=1 if ex>0 else -1; ix=ex-sg_*r_*0.06; iz=ez-r_*0.14
        o=prim(bpy.ops.mesh.primitive_uv_sphere_add,wh,radius=r_,location=(ex,cy,ez),segments=24,ring_count=14); o.scale=(1,0.6,1.05); bpy.ops.object.shade_smooth()
        o=prim(bpy.ops.mesh.primitive_uv_sphere_add,iri,radius=r_*0.56,location=(ix,cy-r_*0.4,iz),segments=18,ring_count=10); o.scale=(1,0.45,1); bpy.ops.object.shade_smooth()
        o=prim(bpy.ops.mesh.primitive_uv_sphere_add,blk,radius=r_*0.32,location=(ix,cy-r_*0.55,iz),segments=14,ring_count=8); o.scale=(1,0.4,1); bpy.ops.object.shade_smooth()
        o=prim(bpy.ops.mesh.primitive_uv_sphere_add,wh,radius=r_*0.11,location=(ix-r_*0.2,cy-r_*0.63,iz+r_*0.2),segments=10,ring_count=6); o.scale=(1,0.4,1); bpy.ops.object.shade_smooth()
if name=='olive2':
    # no eyebrows: heavy half-closed lids give the snooty look
    lidc=tuple(int(c*255) for c in colorsys.hsv_to_rgb(0.215,0.736,float(vg)*0.93)); lid=plain('lid',lidc,0.28)
    for (ex,ey,ez) in EY:
        r_=ER*1.0; sg_=1 if ex>0 else -1
        o=prim(bpy.ops.mesh.primitive_uv_sphere_add,lid,radius=r_*1.1,location=(ex,ey+r_*0.3,ez),segments=24,ring_count=14); o.scale=(1,0.66,1.05); bpy.ops.object.shade_smooth()
        bm=bmesh.new(); bm.from_mesh(o.data); bmesh.ops.bisect_plane(bm,geom=list(bm.verts)+list(bm.edges)+list(bm.faces),plane_co=(0,0,r_*LID),plane_no=(-sg_*0.12,0.25,1),clear_inner=True); bm.to_mesh(o.data); bm.free()
for o in extra: o.select_set(True)
bpy.context.view_layer.objects.active=ob; ob.select_set(True)
if extra: bpy.ops.object.join(); bpy.ops.object.transform_apply(location=True,rotation=True,scale=True); me=ob.data
# feet at 0, 1 tall
zs=[v.co.z for v in me.vertices]; zz0,zz1=min(zs),max(zs); k=1/(zz1-zz0)
for v in me.vertices: v.co=Vector((v.co.x*k,v.co.y*k,(v.co.z-zz0)*k))
bpy.ops.export_scene.gltf(filepath=os.path.join(here,'..','out',name+'.glb'),export_format='GLB',export_image_format='JPEG',export_jpeg_quality=88,export_yup=True)
print('WROTE',name,len(me.polygons))
