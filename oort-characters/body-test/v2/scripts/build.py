# Blender (bpy) build: remesh sculpts, add face decals, rig to the Oort skeleton contract, shade, render, export.
import bpy, bmesh, numpy as np, json, math, sys, os, time
from mathutils import Vector, Matrix
STYLE=sys.argv[-2]; MODE=sys.argv[-1]          # MODE: full | quick
SRC=f'/tmp/claude-0/w/out/{STYLE}'; TEX='/tmp/claude-0/w/tex'
OUT='/tmp/claude-0/w/render'; os.makedirs(OUT,exist_ok=True)
GLB='/tmp/claude-0/w/glb'; os.makedirs(GLB,exist_ok=True)
meta=json.load(open(f'{SRC}/meta.json'))
bpy.ops.wm.read_factory_settings(use_empty=True)
sc=bpy.context.scene; col=sc.collection
CHUNKY=STYLE=='chunky'; ANIME=STYLE=='anime'; PAINT=STYLE=='paint'

def activate(ob):
    for o in bpy.context.view_layer.objects: o.select_set(False)
    bpy.context.view_layer.objects.active=ob; ob.select_set(True)
def load(n,mirror=False,name=None):
    z=np.load(f'{SRC}/{n}.npz'); v=z['v'].astype(float).copy(); f=z['f'].copy()
    if mirror: v[:,0]*=-1; f=f[:,::-1]
    me=bpy.data.meshes.new(name or n); me.from_pydata(v.tolist(),[],f.tolist())
    bm=bmesh.new(); bm.from_mesh(me); bmesh.ops.remove_doubles(bm,verts=bm.verts,dist=1e-5)
    bmesh.ops.recalc_face_normals(bm,faces=bm.faces); bm.to_mesh(me); bm.free()
    ob=bpy.data.objects.new(name or n,me); col.objects.link(ob); return ob
def decimate(ob,tris):
    activate(ob); n=sum(len(p.vertices)-2 for p in ob.data.polygons)
    if n>tris:
        m=ob.modifiers.new('d','DECIMATE'); m.ratio=tris/n; bpy.ops.object.modifier_apply(modifier='d')
def keep_largest(ob):
    bm=bmesh.new(); bm.from_mesh(ob.data); bm.verts.ensure_lookup_table(); seen=set(); comps=[]
    for v in bm.verts:
        if v.index in seen: continue
        st=[v]; comp=[]; seen.add(v.index)
        while st:
            x=st.pop(); comp.append(x)
            for e in x.link_edges:
                o=e.other_vert(x)
                if o.index not in seen: seen.add(o.index); st.append(o)
        comps.append(comp)
    comps.sort(key=len,reverse=True)
    if len(comps)>1:
        print('components',ob.name,[len(c) for c in comps[:5]])
        bmesh.ops.delete(bm,geom=[v for c in comps[1:] if len(c)<0.05*len(comps[0]) for v in c],context='VERTS')
    bm.to_mesh(ob.data); bm.free()
def quad(ob,faces,sym=True,vox=0.002):
    activate(ob); ob.data.remesh_voxel_size=vox; ob.data.use_remesh_fix_poles=True; bpy.ops.object.voxel_remesh()
    keep_largest(ob); print('voxel',ob.name,len(ob.data.polygons)); activate(ob)
    r=bpy.ops.object.quadriflow_remesh(target_faces=faces,use_mesh_symmetry=sym,use_preserve_sharp=False,use_preserve_boundary=False,smooth_normals=False,seed=3)
    if 'FINISHED' not in r:
        print('QUADRIFLOW FAILED, coarse voxel quads + shrinkwrap',ob.name)
        dense=ob.copy(); dense.data=ob.data.copy(); col.objects.link(dense)
        area=sum(p.area for p in ob.data.polygons); activate(ob)
        ob.data.remesh_voxel_size=math.sqrt(area/faces); bpy.ops.object.voxel_remesh()
        m=ob.modifiers.new('sw','SHRINKWRAP'); m.target=dense; m.wrap_method='NEAREST_SURFACEPOINT'
        bpy.ops.object.modifier_apply(modifier='sw'); bpy.data.objects.remove(dense)
        print(' ->',len(ob.data.polygons))
def smooth(ob,on=True):
    for p in ob.data.polygons: p.use_smooth=on
def tris(ob): return sum(len(p.vertices)-2 for p in ob.data.polygons)

t0=time.time()
# ---------------- meshes ----------------
body=load('body','Body') if False else load('body',name='Body')
handL=load('hand',name='HandL'); handR=load('hand',True,name='HandR')
head=load('head',name='Head'); hair=load('hair',name='Hair'); dress=load('dress',name='Dress'); boots=load('boots',name='Boots')
if CHUNKY:
    quad(body,1500,sym=False); decimate(body,1700); quad(head,420,vox=0.0015); quad(dress,450,vox=0.0035); quad(hair,260); quad(boots,140,False)
    quad(handL,110,False,vox=0.0012); quad(handR,110,False,vox=0.0012)
    for o in [body,head,dress,hair,boots,handL,handR]:
        activate(o); bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.mesh.quads_convert_to_tris(); bpy.ops.object.mode_set(mode='OBJECT')
    for o in [body,head,dress,hair,boots,handL,handR]: smooth(o,False)
else:
    quad(body,3000,vox=0.003); quad(head,1500,vox=0.0015); quad(dress,1600,vox=0.0035); quad(hair,900,vox=0.0022); quad(boots,260,False)
    for h in (handL,handR):
        quad(h,380,False,vox=0.0009)
    for o in [body,head,dress,hair,boots,handL,handR]: smooth(o,True)
print('remesh done',round(time.time()-t0),'s')

# ---------------- face decals (projected onto the head) ----------------
def decal(name,cx,cz,w,h,img,yaw=0,off=0.0006,res=24,flip=False):
    bm=bmesh.new(); uvl=bm.loops.layers.uv.new()
    vs=[[bm.verts.new((cx+(i/res-0.5)*w, -0.2, cz+(j/res-0.5)*h)) for j in range(res+1)] for i in range(res+1)]
    for i in range(res):
        for j in range(res):
            f=bm.faces.new((vs[i][j],vs[i+1][j],vs[i+1][j+1],vs[i][j+1]))
            for l,(a,b) in zip(f.loops,[(i,j),(i+1,j),(i+1,j+1),(i,j+1)]):
                u=a/res; l[uvl].uv=((1-u) if flip else u, b/res)
    me=bpy.data.meshes.new(name); bm.normal_update(); bm.to_mesh(me); bm.free()
    for p in me.polygons: p.flip()
    ob=bpy.data.objects.new(name,me); col.objects.link(ob)
    if yaw:  # rotate around a vertical axis through the decal centre before projecting
        ob.data.transform(Matrix.Translation((cx,-0.2,cz))@Matrix.Rotation(math.radians(yaw),4,'Z')@Matrix.Translation((-cx,0.2,-cz)))
    m=ob.modifiers.new('sw','SHRINKWRAP'); m.target=head; m.wrap_method='PROJECT'; m.use_project_y=True
    m.use_negative_direction=False; m.use_positive_direction=True; m.cull_face='OFF'; m.offset=off; m.wrap_mode='OUTSIDE_SURFACE'
    activate(ob); bpy.ops.object.modifier_apply(modifier='sw'); smooth(ob)
    ob['img']=img; return ob
E=meta['eye']; decals=[]
if ANIME:
    for s in (1,-1):
        decals.append(decal(f'Eye{"L" if s>0 else "R"}',s*0.0315,E['z'],0.033,0.038,'eye_anime',yaw=-s*8,flip=(s>0)))
        decals.append(decal(f'Brow{"L" if s>0 else "R"}',s*0.033,E['z']+0.032,0.03,0.0065,'brow_anime',yaw=-s*8,flip=(s>0)))
    decals.append(decal('Mouth',0,1.432,0.012,0.0035,'mouth_anime'))
elif CHUNKY:
    for s in (1,-1):
        decals.append(decal(f'Eye{"L" if s>0 else "R"}',s*0.033,E['z'],0.017,0.022,'eye_chunky',res=6,flip=(s>0)))
        decals.append(decal(f'Brow{"L" if s>0 else "R"}',s*0.034,E['z']+0.027,0.022,0.006,'brow_chunky',res=4,flip=(s>0)))
    decals.append(decal('Mouth',0,1.43,0.016,0.004,'mouth_chunky',res=4))
else:
    for s in (1,-1):
        bpy.ops.mesh.primitive_uv_sphere_add(segments=20,ring_count=12,radius=0.0118,location=(s*E['x'],-0.0625,E['z']))
        eb=bpy.context.object; eb.name=f'Eye{"L" if s>0 else "R"}'; eb.location.y=E['y']+0.0085; smooth(eb); eb['img']='eye_paint'
        me=eb.data; uvl=me.uv_layers.new()
        for l in me.loops:
            co=me.vertices[l.vertex_index].co; uvl.data[l.index].uv=(co.x/0.0118*0.5+0.5,co.z/0.0118*0.5+0.5)
        decals.append(eb)
        decals.append(decal(f'Brow{"L" if s>0 else "R"}',s*0.034,E['z']+0.026,0.032,0.006,'brow_paint',yaw=-s*10,flip=(s>0)))
        decals.append(decal(f'Lash{"L" if s>0 else "R"}',s*0.031,E['z']+0.004,0.028,0.012,'lash_paint',yaw=-s*8,off=0.0004,flip=(s>0)))

# ---------------- armature (skeleton contract names, A40 bind) ----------------
C=json.load(open('/mnt/project-files/oort-design/skeleton/skeleton-contract.json'))
J={k:Vector(v) for k,v in meta['joints'].items()}
arm=bpy.data.armatures.new('oort'); rig=bpy.data.objects.new('Armature',arm); col.objects.link(rig)
activate(rig); bpy.ops.object.mode_set(mode='EDIT')
kids={}
for b in C['bones']:
    if b['parent']: kids.setdefault(b['parent'],[]).append(b['name'])
pref={'C_Hips':'C_Spine','C_Spine':'C_Chest','C_Chest':'C_UpperChest','C_UpperChest':'C_Neck','C_Neck':'C_Head',
      'L_Shoulder':'L_UpperArm','L_UpperArm':'L_LowerArm','L_LowerArm':'L_Hand','L_Hand':'L_Fingers1','L_UpperLeg':'L_LowerLeg','L_LowerLeg':'L_Foot','L_Foot':'L_ToeBase',
      'L_Thumb1':'L_Thumb2','L_Index1':'L_Index2','L_Fingers1':'L_Fingers2'}
for k in list(pref):
    if k.startswith('L_'): pref['R_'+k[2:]]='R_'+pref[k][2:]
eb={}
ARMD=(J['L_LowerArm']-J['L_UpperArm']).normalized()
for b in C['bones']:
    n=b['name']; e=arm.edit_bones.new(n); h=J[n]; e.head=h
    if n in pref: e.tail=J[pref[n]]
    elif n=='root': e.tail=h+Vector((0,-0.2,0))
    elif n=='C_Head': e.tail=h+Vector((0,0,0.17))
    elif n=='C_Jaw': e.tail=h+Vector((0,-0.07,-0.04))
    elif 'Eye' in n: e.tail=h+Vector((0,-0.03,0))
    elif 'ToeBase' in n: e.tail=h+Vector((0,-0.07,0))
    else:
        side=1 if h.x>0 else -1; d=Vector((ARMD.x*side,0,ARMD.z))
        e.tail=h+d*(0.03 if '2' in n else 0.035)
    if (e.tail-e.head).length<0.005: e.tail=e.head+Vector((0,0,0.02))
    e.use_deform=True; eb[n]=e
for b in C['bones']:
    if b['parent']: eb[b['name']].parent=eb[b['parent']]
for n,e in eb.items():
    e.align_roll(Vector((0,-1,0)))
eb['root'].use_deform=False
# eye bones at our eyes (look-at only)
for s,n in ((1,'L_Eye'),(-1,'R_Eye')):
    p=Vector((s*E['x'],-0.065,E['z'])); eb[n].head=p; eb[n].tail=p+Vector((0,-0.03,0))
# sockets (non-deform), placed on this body
hs=1.64/1.70
PALM=Vector((-math.sin(math.radians(40)),0,-math.cos(math.radians(40))))
sock={'S_Head':('C_Head',Vector((0,0.01,1.648))),'S_Face':('C_Head',Vector((0,-0.088,E['z']+0.005))),
      'S_Chest':('C_UpperChest',Vector((0,-0.1,1.27))),'S_Back':('C_UpperChest',Vector((0,0.11,1.25))),
      'S_Hip_L':('C_Hips',Vector((0.15,0,0.9))),'S_Hip_R':('C_Hips',Vector((-0.15,0,0.9))),'S_Belt_Back':('C_Hips',Vector((0,0.115,0.92))),
      'S_Shoulder_L':('L_Shoulder',J['L_UpperArm']+Vector((0.01,0,0.045))),'S_Shoulder_R':('R_Shoulder',J['R_UpperArm']+Vector((-0.01,0,0.045))),
      'S_Hand_L':('L_Hand',J['L_Hand']+ARMD*0.055+PALM*0.025),
      'S_Hand_R':('R_Hand',J['R_Hand']+Vector((-ARMD.x,0,ARMD.z))*0.055+Vector((-PALM.x,0,PALM.z))*0.025)}
for n,(par,p) in sock.items():
    e=arm.edit_bones.new(n); e.head=p; e.tail=p+Vector((0,0,0.05)); e.parent=eb[par]; e.use_deform=False
bpy.ops.object.mode_set(mode='OBJECT')
DEF=[b['name'] for b in C['bones'] if b['name']!='root']

def skin_auto(ob,drop=('L_Eye','R_Eye','C_Jaw')):
    activate(ob); rig.select_set(True); bpy.context.view_layer.objects.active=rig
    bpy.ops.object.parent_set(type='ARMATURE_AUTO')
    for g in list(ob.vertex_groups):
        if g.name in drop or g.name.startswith('S_') or g.name=='root': ob.vertex_groups.remove(g)
    activate(ob); bpy.ops.object.vertex_group_limit_total(limit=4); bpy.ops.object.vertex_group_normalize_all(lock_active=False)
def skin_manual(ob,fn):
    ob.parent=rig; m=ob.modifiers.new('Armature','ARMATURE'); m.object=rig
    groups={}
    for v in ob.data.vertices:
        for g,w in fn(ob.matrix_world@v.co).items():
            if w<=0: continue
            if g not in groups: groups[g]=ob.vertex_groups.new(name=g)
            groups[g].add([v.index],w,'REPLACE')
def lerp01(a,b,x): return min(1,max(0,(x-a)/(b-a)))
def head_w(p):
    t=lerp01(1.36,1.42,p.z); return {'C_Head':t,'C_Neck':1-t}
def dress_w(p):
    if p.z>0.97: return None
    t=lerp01(0.95,0.5,p.z)*0.7; leg='L_UpperLeg' if p.x>0 else 'R_UpperLeg'; return {'C_Hips':1-t,leg:t}
t1=time.time()
for o in [body,handL,handR,boots]: skin_auto(o)
skin_auto(dress)
for v in dress.data.vertices:      # skirt: hips to legs by height (contract 6.2 rule 8)
    w=dress_w(v.co)
    if w:
        for g in dress.vertex_groups: g.remove([v.index])
        for gn,ww in w.items():
            g=dress.vertex_groups.get(gn) or dress.vertex_groups.new(name=gn); g.add([v.index],ww,'REPLACE')
skin_manual(head,head_w); skin_manual(hair,lambda p:{'C_Head':1.0})
for d in decals: skin_manual(d,lambda p:{'C_Head':1.0})
print('skin done',round(time.time()-t1),'s')

# ---------------- vertex paint (painterly + region colours) ----------------
def vpaint(ob,fn):
    me=ob.data; a=me.color_attributes.new('Col','FLOAT_COLOR','POINT')
    for i,v in enumerate(me.vertices): a.data[i].color=(*fn(ob.matrix_world@v.co),1)
SK={'anime':(1.0,0.86,0.8),'chunky':(0.96,0.76,0.62),'paint':(0.93,0.74,0.64)}[STYLE]
def skin_col(p):
    c=np.array(SK)
    if PAINT or ANIME:
        blush=[((0.04,-0.07,1.47),0.022,0.5 if ANIME else 0.35),((-0.04,-0.07,1.47),0.022,0.5 if ANIME else 0.35),((0,-0.095,1.475),0.012,0.3),
               ((0.1,0.02,1.53),0.03,0.25),((-0.1,0.02,1.53),0.03,0.25)]
        if PAINT: blush+= [((J['L_LowerLeg'].x,-0.03,J['L_LowerLeg'].z),0.04,0.25),((-J['L_LowerLeg'].x,-0.03,J['L_LowerLeg'].z),0.04,0.25),
                           ((J['L_LowerArm'].x,0.02,J['L_LowerArm'].z),0.035,0.2),((-J['L_LowerArm'].x,0.02,J['L_LowerArm'].z),0.035,0.2)]
        for cpos,r,s in blush:
            d=(p-Vector(cpos)).length; k=math.exp(-(d/r)**2)*s
            c=c*(1-k)+np.array((0.95,0.5,0.5))*k
        if PAINT:
            lip=math.exp(-((p.x/0.02)**2+((p.z-1.434)/0.008)**2))*(1 if p.y<-0.07 else 0)
            c=c*(1-lip*0.7)+np.array((0.72,0.35,0.38))*lip*0.7
            # cool tone down the limbs, warm in the face (painterly temperature shift)
            c=c*(1-0.08*lerp01(1.2,0.3,p.z))+np.array((0.7,0.68,0.8))*0.08*lerp01(1.2,0.3,p.z)
    return tuple(c)
for o in [body,head,handL,handR]: vpaint(o,skin_col)
HAIR={'anime':(1.0,0.55,0.75),'chunky':(0.95,0.5,0.68),'paint':(0.9,0.5,0.66)}[STYLE]
def hair_col(p):
    c=np.array(HAIR)
    t=lerp01(1.62,1.15,p.z); c=c*(1-0.25*t)+np.array((0.75,0.3,0.55))*0.25*t   # deeper toward the ends
    return tuple(c)
vpaint(hair,hair_col)
DR=np.array((0.06,0.055,0.07)); TRIM=np.array((0.62,0.42,0.78))
def dress_col(p):
    trim=False
    if not CHUNKY:
        nl=1.405-(0.088 if p.y<0.02 else 0.045)*math.exp(-(p.x/0.072)**2)
        if p.z>nl-0.012 and p.z>1.25: trim=True
    return tuple(TRIM if trim else DR)
vpaint(dress,dress_col)
vpaint(boots,lambda p:(0.16,0.1,0.08) if p.z>0.012 else (0.08,0.05,0.04))

# ---------------- materials ----------------
LDIR=Vector((-0.45,-0.6,0.66)).normalized()
def nodes_mat(name):
    m=bpy.data.materials.new(name); m.use_nodes=True; nt=m.node_tree; nt.nodes.clear()
    out=nt.nodes.new('ShaderNodeOutputMaterial'); return m,nt,out
def toon_mat(name,shadow_mul=(0.72,0.6,0.7),rim=0.25,spec=False,img=None):
    m,nt,out=nodes_mat(name); N=nt.nodes; L=nt.links
    if img:
        tx=N.new('ShaderNodeTexImage'); tx.image=bpy.data.images.load(f'{TEX}/{img}.png'); tx.interpolation='Cubic'
        em=N.new('ShaderNodeEmission'); L.new(tx.outputs['Color'],em.inputs['Color'])
        tr=N.new('ShaderNodeBsdfTransparent'); mx=N.new('ShaderNodeMixShader')
        L.new(tx.outputs['Alpha'],mx.inputs[0]); L.new(tr.outputs[0],mx.inputs[1]); L.new(em.outputs[0],mx.inputs[2]); L.new(mx.outputs[0],out.inputs[0])
        return m
    vc=N.new('ShaderNodeVertexColor'); vc.layer_name='Col'
    geo=N.new('ShaderNodeNewGeometry'); dot=N.new('ShaderNodeVectorMath'); dot.operation='DOT_PRODUCT'
    dot.inputs[1].default_value=LDIR; L.new(geo.outputs['Normal'],dot.inputs[0])
    ramp=N.new('ShaderNodeValToRGB'); cr=ramp.color_ramp; cr.interpolation='CONSTANT'
    cr.elements[0].position=0.0; cr.elements[0].color=(*shadow_mul,1)
    cr.elements[1].position=0.47; cr.elements[1].color=(1,1,1,1)
    e=cr.elements.new(0.40); e.color=(0.86,0.8,0.86,1)
    mp=N.new('ShaderNodeMapRange'); mp.inputs[1].default_value=-1; mp.inputs[2].default_value=1
    L.new(dot.outputs['Value'],mp.inputs[0]); L.new(mp.outputs[0],ramp.inputs[0])
    mul=N.new('ShaderNodeMix'); mul.data_type='RGBA'; mul.blend_type='MULTIPLY'; mul.inputs[0].default_value=1
    L.new(vc.outputs['Color'],mul.inputs[6]); L.new(ramp.outputs['Color'],mul.inputs[7])
    last=mul.outputs[2]
    # rim light
    lw=N.new('ShaderNodeLayerWeight'); lw.inputs[0].default_value=0.35
    rr=N.new('ShaderNodeValToRGB'); rr.color_ramp.interpolation='CONSTANT'; rr.color_ramp.elements[0].color=(0,0,0,1)
    rr.color_ramp.elements[1].position=0.62; rr.color_ramp.elements[1].color=(rim,rim*0.95,rim,1)
    L.new(lw.outputs['Facing'],rr.inputs[0])
    gate=N.new('ShaderNodeMath'); gate.operation='GREATER_THAN'; gate.inputs[1].default_value=0.5; L.new(mp.outputs[0],gate.inputs[0])
    gm=N.new('ShaderNodeMath'); gm.operation='MULTIPLY'; L.new(gate.outputs[0],gm.inputs[0]); gm.inputs[1].default_value=1
    add=N.new('ShaderNodeMix'); add.data_type='RGBA'; add.blend_type='ADD'; L.new(gm.outputs[0],add.inputs[0])
    L.new(last,add.inputs[6]); L.new(rr.outputs['Color'],add.inputs[7]); last=add.outputs[2]
    if spec:  # hair shine band
        d2=N.new('ShaderNodeVectorMath'); d2.operation='DOT_PRODUCT'; d2.inputs[1].default_value=Vector((-0.2,-0.75,0.63)).normalized()
        L.new(geo.outputs['Normal'],d2.inputs[0])
        sr=N.new('ShaderNodeValToRGB'); sr.color_ramp.interpolation='CONSTANT'; sr.color_ramp.elements[0].color=(0,0,0,1)
        sr.color_ramp.elements[1].position=0.93; sr.color_ramp.elements[1].color=(0.22,0.2,0.22,1)
        L.new(d2.outputs['Value'],sr.inputs[0])
        a2=N.new('ShaderNodeMix'); a2.data_type='RGBA'; a2.blend_type='ADD'; a2.inputs[0].default_value=1
        L.new(last,a2.inputs[6]); L.new(sr.outputs['Color'],a2.inputs[7]); last=a2.outputs[2]
    em=N.new('ShaderNodeEmission'); L.new(last,em.inputs['Color']); L.new(em.outputs[0],out.inputs[0])
    return m
def outline_mat():
    m,nt,out=nodes_mat('Outline'); N=nt.nodes; L=nt.links
    g=N.new('ShaderNodeNewGeometry'); em=N.new('ShaderNodeEmission'); em.inputs['Color'].default_value=(0.12,0.06,0.1,1)
    tr=N.new('ShaderNodeBsdfTransparent'); mx=N.new('ShaderNodeMixShader')
    L.new(g.outputs['Backfacing'],mx.inputs[0]); L.new(em.outputs[0],mx.inputs[1]); L.new(tr.outputs[0],mx.inputs[2]); L.new(mx.outputs[0],out.inputs[0])
    return m
def pbr_mat(name,rough=0.6,sss=0.0,sheen=0.0,img=None,paint=False,ao=False,flat=False,spec=0.5,stripes=False):
    m,nt,out=nodes_mat(name); N=nt.nodes; L=nt.links
    bs=N.new('ShaderNodeBsdfPrincipled'); bs.inputs['Roughness'].default_value=rough
    bs.inputs['Specular IOR Level'].default_value=spec
    if img:
        tx=N.new('ShaderNodeTexImage'); tx.image=bpy.data.images.load(f'{TEX}/{img}.png'); tx.interpolation='Cubic'
        L.new(tx.outputs['Color'],bs.inputs['Base Color']); L.new(tx.outputs['Alpha'],bs.inputs['Alpha'])
        bs.inputs['Roughness'].default_value=0.25 if 'eye' in img else 0.7
        L.new(bs.outputs[0],out.inputs[0]); return m
    vc=N.new('ShaderNodeVertexColor'); vc.layer_name='Col'; c=vc.outputs['Color']
    if paint:   # brushy colour variation
        nz=N.new('ShaderNodeTexNoise'); nz.inputs['Scale'].default_value=55; nz.inputs['Detail'].default_value=3
        mr=N.new('ShaderNodeMapRange'); mr.inputs[1].default_value=0.35; mr.inputs[2].default_value=0.65; mr.inputs[3].default_value=0.96; mr.inputs[4].default_value=1.03
        L.new(nz.outputs['Fac'],mr.inputs[0])
        mx=N.new('ShaderNodeMix'); mx.data_type='RGBA'; mx.blend_type='MULTIPLY'; mx.inputs[0].default_value=1
        L.new(c,mx.inputs[6]); L.new(mr.outputs[0],mx.inputs[7]); c=mx.outputs[2]
    if stripes:
        wv=N.new('ShaderNodeTexWave'); wv.wave_type='BANDS'; wv.bands_direction='X'; wv.inputs['Scale'].default_value=35; wv.inputs['Distortion'].default_value=9
        tc=N.new('ShaderNodeTexCoord'); L.new(tc.outputs['Object'],wv.inputs['Vector'])
        mr=N.new('ShaderNodeMapRange'); mr.inputs[3].default_value=0.9; mr.inputs[4].default_value=1.05; L.new(wv.outputs['Fac'],mr.inputs[0])
        mx=N.new('ShaderNodeMix'); mx.data_type='RGBA'; mx.blend_type='MULTIPLY'; mx.inputs[0].default_value=1
        L.new(c,mx.inputs[6]); L.new(mr.outputs[0],mx.inputs[7]); c=mx.outputs[2]
    if ao:
        a=N.new('ShaderNodeAmbientOcclusion'); a.inputs['Distance'].default_value=0.06
        mr=N.new('ShaderNodeMapRange'); mr.inputs[3].default_value=0.55; mr.inputs[4].default_value=1.0; L.new(a.outputs['AO'],mr.inputs[0])
        tint=N.new('ShaderNodeMix'); tint.data_type='RGBA'; tint.inputs[6].default_value=(0.55,0.32,0.4,1); tint.inputs[7].default_value=(1,1,1,1)
        L.new(mr.outputs[0],tint.inputs[0])
        mx=N.new('ShaderNodeMix'); mx.data_type='RGBA'; mx.blend_type='MULTIPLY'; mx.inputs[0].default_value=1
        L.new(c,mx.inputs[6]); L.new(tint.outputs[2],mx.inputs[7]); c=mx.outputs[2]
    L.new(c,bs.inputs['Base Color'])
    if sss: bs.inputs['Subsurface Weight'].default_value=sss; bs.inputs['Subsurface Radius'].default_value=(0.012,0.004,0.003); bs.inputs['Subsurface Scale'].default_value=0.4
    if sheen: bs.inputs['Sheen Weight'].default_value=sheen; bs.inputs['Sheen Tint'].default_value=(0.6,0.5,0.75,1)
    L.new(bs.outputs[0],out.inputs[0]); return m

def add_trim(m,trim=(0.62,0.42,0.78)):
    nt=m.node_tree; N=nt.nodes; L=nt.links
    vc=[n for n in N if n.type=='VERTEX_COLOR'][0]
    tc=N.new('ShaderNodeTexCoord'); sx=N.new('ShaderNodeSeparateXYZ'); L.new(tc.outputs['Object'],sx.inputs[0])
    a=N.new('ShaderNodeMath'); a.operation='SUBTRACT'; a.inputs[1].default_value=0.955; L.new(sx.outputs['Z'],a.inputs[0])
    b=N.new('ShaderNodeMath'); b.operation='ABSOLUTE'; L.new(a.outputs[0],b.inputs[0])
    c=N.new('ShaderNodeMath'); c.operation='LESS_THAN'; c.inputs[1].default_value=0.013; L.new(b.outputs[0],c.inputs[0])
    d=N.new('ShaderNodeMath'); d.operation='LESS_THAN'; d.inputs[1].default_value=0.43; L.new(sx.outputs['Z'],d.inputs[0])
    e=N.new('ShaderNodeMath'); e.operation='MAXIMUM'; L.new(c.outputs[0],e.inputs[0]); L.new(d.outputs[0],e.inputs[1])
    targets=[l.to_socket for l in list(nt.links) if l.from_node==vc and l.from_socket.name=='Color']
    for l in [l for l in list(nt.links) if l.from_node==vc]: nt.links.remove(l)
    mx=N.new('ShaderNodeMix'); mx.data_type='RGBA'; L.new(e.outputs[0],mx.inputs[0]); L.new(vc.outputs['Color'],mx.inputs[6]); mx.inputs[7].default_value=(*trim,1)
    for to in targets: L.new(mx.outputs[2],to)
def give(ob,m): ob.data.materials.clear(); ob.data.materials.append(m)
skinparts=[body,head,handL,handR]
if ANIME:
    ms=toon_mat('Skin',(0.88,0.68,0.7),0.12); mh=toon_mat('Hair',(0.7,0.55,0.75),0.15,spec=True)
    md=toon_mat('Dress',(0.55,0.5,0.6),0.18); mb=toon_mat('Boots',(0.6,0.5,0.55),0.1)
    for o in skinparts: give(o,ms)
    add_trim(md); give(hair,mh); give(dress,md); give(boots,mb)
    for d in decals: give(d,toon_mat('dec_'+d.name,img=d['img']))
    ol=outline_mat()
    for o,t in [(body,0.0022),(head,0.0018),(handL,0.0012),(handR,0.0012),(hair,0.0024),(dress,0.0026),(boots,0.002)]:
        o.data.materials.append(ol)
        s=o.modifiers.new('outline','SOLIDIFY'); s.thickness=t; s.offset=1; s.use_flip_normals=True; s.material_offset=1; s.use_rim=False
elif CHUNKY:
    ms=pbr_mat('Skin',0.85,spec=0.25); mh=pbr_mat('Hair',0.8,spec=0.25); md=pbr_mat('Dress',0.9,spec=0.2); mb=pbr_mat('Boots',0.85,spec=0.2)
    for o in skinparts: give(o,ms)
    add_trim(md); give(hair,mh); give(dress,md); give(boots,mb)
    for d in decals: give(d,pbr_mat('dec_'+d.name,img=d['img']))
else:
    ms=pbr_mat('Skin',0.55,sss=0.25,paint=True,ao=True,spec=0.35); mh=pbr_mat('Hair',0.4,ao=True)
    md=pbr_mat('Dress',0.75,sheen=0.6,paint=True,ao=True,spec=0.3); mb=pbr_mat('Boots',0.5,paint=True,ao=True)
    for o in skinparts: give(o,ms)
    add_trim(md); give(hair,mh); give(dress,md); give(boots,mb)
    for d in decals: give(d,pbr_mat('dec_'+d.name,img=d['img']))

# ---------------- counts + export ----------------
counts={o.name:tris(o) for o in [body,handL,handR,head,hair,dress,boots]}
counts['body_with_hands']=counts['Body']+counts['HandL']+counts['HandR']
counts['decals']=sum(tris(d) for d in decals)
counts['all']=sum(tris(o) for o in sc.objects if o.type=='MESH')
print('TRIS',json.dumps(counts))
json.dump(counts,open(f'{OUT}/{STYLE}_tris.json','w'))
if MODE=='full':
    for o in sc.objects:
        o.hide_set(False)
    # outline modifiers are render-only helpers; drop them from the export
    for o in sc.objects:
        o.select_set(o.type in ('MESH','ARMATURE'))
    bpy.ops.export_scene.gltf(filepath=f'{GLB}/woman_{STYLE}.glb',export_format='GLB',use_selection=True,export_def_bones=False,
                              export_animations=False,export_apply=False,export_attributes=True)
    bpy.ops.wm.save_as_mainfile(filepath=f'{GLB}/woman_{STYLE}.blend')

# ---------------- stage + render ----------------
BG={'anime':(0.78,0.84,0.95),'chunky':(0.78,0.86,0.8),'paint':(0.86,0.8,0.74)}[STYLE]
w=bpy.data.worlds.new('w'); w.use_nodes=True; w.node_tree.nodes['Background'].inputs[0].default_value=(*BG,1)
w.node_tree.nodes['Background'].inputs[1].default_value={'anime':0.6,'chunky':0.9,'paint':0.45}[STYLE]; sc.world=w
bpy.ops.mesh.primitive_circle_add(vertices=64,radius=1.6,fill_type='NGON',location=(0,0,0)); g=bpy.context.object
gm=pbr_mat('Ground',0.9); gm.node_tree.nodes.remove(gm.node_tree.nodes['Color Attribute']) if 'Color Attribute' in gm.node_tree.nodes else None
gb=[n for n in gm.node_tree.nodes if n.type=='BSDF_PRINCIPLED'][0]; gb.inputs['Base Color'].default_value=(*[c*0.92 for c in BG],1)
give(g,gm)
def light(kind,loc,rot,energy,color=(1,1,1),size=1.0):
    d=bpy.data.lights.new(kind,kind); d.energy=energy; d.color=color
    if kind=='AREA': d.size=size
    if kind=='SUN': d.angle=math.radians(size)
    o=bpy.data.objects.new(kind,d); col.objects.link(o); o.location=loc; o.rotation_euler=[math.radians(a) for a in rot]; return o
if ANIME:
    light('SUN',(0,0,5),(35,0,-35),2.2,(1,0.98,0.95),3)
elif CHUNKY:
    light('SUN',(0,0,5),(48,0,-38),3.2,(1,0.95,0.86),6)
else:
    light('AREA',(-1.6,-2.2,2.6),(55,0,-38),150,(1,0.9,0.78),2.2)
    light('AREA',(2.2,-1.2,1.4),(70,0,58),45,(0.7,0.78,1.0),2.5)
    light('AREA',(0.8,2.4,2.4),(-60,0,160),110,(1,0.85,0.9),1.0)
cam=bpy.data.objects.new('cam',bpy.data.cameras.new('cam')); col.objects.link(cam); sc.camera=cam
cam.data.sensor_fit='VERTICAL'; cam.data.sensor_height=24
sc.render.engine='CYCLES'; sc.cycles.device='CPU'
sc.cycles.samples={'anime':24,'chunky':48,'paint':96}[STYLE] if MODE=='full' else 8
sc.cycles.use_denoising=MODE=='full'
sc.cycles.transparent_max_bounces=16; sc.cycles.max_bounces=6
sc.view_settings.view_transform='Standard' if ANIME else 'AgX'
if not ANIME: sc.view_settings.look='AgX - Medium High Contrast' if CHUNKY else 'AgX - Base Contrast'
sc.render.resolution_x=600; sc.render.resolution_y=900; sc.render.film_transparent=False
def shoot(tag,yaw,target,height,lens=85,res=(600,900),elev=0):
    cam.data.lens=lens; sc.render.resolution_x,sc.render.resolution_y=res
    fov=2*math.atan(12/lens); dist=(height/2)/math.tan(fov/2)
    a=math.radians(yaw); e=math.radians(elev)
    cam.location=(target[0]+dist*math.sin(a)*math.cos(e),target[1]-dist*math.cos(a)*math.cos(e),target[2]+dist*math.sin(e))
    cam.rotation_euler=(math.radians(90)-e,0,a)
    sc.render.filepath=f'{OUT}/{STYLE}_{tag}.png'; t=time.time(); bpy.ops.render.render(write_still=True); print('render',tag,round(time.time()-t),'s',flush=True)
shoot('front',0,(0,0,0.86),1.9)
shoot('three',-35,(0,0,0.86),1.9)
shoot('side',-90,(0,0,0.86),1.9)
shoot('face',-28,(0,-0.02,1.5),0.36,res=(600,900))
# rig check: pose and render
pb=rig.pose.bones
def rot(n,x=0,y=0,z=0):
    b=pb[n]; b.rotation_mode='XYZ'; b.rotation_euler=(math.radians(x),math.radians(y),math.radians(z))
rot('L_UpperArm',z=0,x=-55); rot('L_LowerArm',x=60); rot('R_UpperArm',x=30); rot('R_LowerArm',x=35)
rot('L_UpperLeg',x=-35); rot('L_LowerLeg',x=55); rot('C_Neck',y=12,x=-5); rot('C_Head',y=10)
for n in ['R_Fingers1','R_Fingers2','R_Index1','R_Index2']: rot(n,x=55)
rot('C_Spine',y=-6)
bpy.context.view_layer.update()
shoot('pose',-25,(0,0,0.86),1.9,res=(600,900))
print('TOTAL',round(time.time()-t0),'s')
