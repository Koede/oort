# Style test: one woman in three body styles. Run: python3 style_test.py outdir
import bpy, bmesh, sys, math
from mathutils import Vector
out = sys.argv[1] if len(sys.argv)>1 else '.'

def clear():
    bpy.ops.wm.read_factory_settings(use_empty=True)

def skin_body(name, H, P, sub, flat, skin_col, hair_col, dress_col, head_r, hair_style):
    """P: dict joint -> (x,y,z, radius_x, radius_y) in units of H. Builds body via Skin modifier."""
    me = bpy.data.meshes.new(name); ob = bpy.data.objects.new(name, me)
    bpy.context.scene.collection.objects.link(ob)
    bm = bmesh.new()
    V = {}
    for k,(x,y,z,rx,ry) in P.items():
        V[k] = bm.verts.new((x*H, y*H, z*H))
    edges = [('hips','spine'),('spine','chest'),('chest','neck'),('neck','head'),
             ('chest','shL'),('shL','elL'),('elL','wrL'),('wrL','haL'),
             ('chest','shR'),('shR','elR'),('elR','wrR'),('wrR','haR'),
             ('hips','hipL'),('hipL','knL'),('knL','anL'),('anL','toL'),
             ('hips','hipR'),('hipR','knR'),('knR','anR'),('anR','toR')]
    for a,b in edges: bm.edges.new((V[a],V[b]))
    bm.to_mesh(me); bm.free()
    ob.modifiers.new('skin','SKIN')
    sk = ob.data.skin_vertices[0].data
    for i,k in enumerate(P):
        x,y,z,rx,ry = P[k]
        sk[i].radius = (rx*H, ry*H)
    bpy.context.view_layer.objects.active = ob
    ob.modifiers['skin'].use_smooth_shade = True
    s = ob.modifiers.new('sub','SUBSURF'); s.levels = sub; s.render_levels = sub
    # head
    bpy.ops.mesh.primitive_uv_sphere_add(segments=24 if not flat else 8, ring_count=16 if not flat else 6,
        radius=head_r*H, location=(0,0.01*H,P['head'][2]*H+0.01*H))
    head = bpy.context.object; head.scale=(0.88,1.0,1.08)
    # hair
    bpy.ops.mesh.primitive_uv_sphere_add(segments=24 if not flat else 8, ring_count=16 if not flat else 6,
        radius=head_r*H*1.08, location=(0,0.03*H,P['head'][2]*H+0.03*H))
    hair = bpy.context.object; hair.scale=(0.92,1.0,1.0)
    parts=[ob,head,hair]
    if hair_style=='long':
        bpy.ops.mesh.primitive_cone_add(vertices=24 if not flat else 8, radius1=head_r*H*1.0, radius2=head_r*H*0.55,
            depth=0.22*H, location=(0,0.05*H,P['head'][2]*H-0.1*H)); parts.append(bpy.context.object)
    # dress: skirt cone
    bpy.ops.mesh.primitive_cone_add(vertices=32 if not flat else 8, radius1=0.17*H, radius2=0.085*H,
        depth=0.30*H, location=(0,0,P['hips'][2]*H-0.12*H)); skirt=bpy.context.object; parts.append(skirt)
    bpy.ops.mesh.primitive_cylinder_add(vertices=32 if not flat else 8, radius=P['chest'][3]*H*1.25, depth=0.20*H, location=(0,0,P['chest'][2]*H-0.01*H)); top=bpy.context.object; top.scale=(1,0.7,1); parts.append(top)
    eyes=[]
    for sx in (-1,1):
        bpy.ops.mesh.primitive_uv_sphere_add(segments=10,ring_count=8,radius=0.011*H,location=(sx*0.026*H,-head_r*H*0.86,P['head'][2]*H+0.012*H)); e=bpy.context.object; e.scale=(1,0.5,1.3); eyes.append(e)
    parts+=eyes
    def mat(n,c,rough=0.6):
        m=bpy.data.materials.new(n); m.use_nodes=True
        b=m.node_tree.nodes['Principled BSDF']; b.inputs['Base Color'].default_value=c; b.inputs['Roughness'].default_value=rough
        return m
    ob.data.materials.append(mat('skin',skin_col)); head.data.materials.append(mat('skin2',skin_col))
    hair.data.materials.append(mat('hair',hair_col,0.4)); skirt.data.materials.append(mat('dress',dress_col,0.8))
    if len(parts)>4: parts[3].data.materials.append(mat('hair2',hair_col,0.4))
    top.data.materials.append(mat('top',(dress_col[0]*0.6,dress_col[1]*0.6,dress_col[2]*0.6,1),0.8))
    for e in eyes: e.data.materials.append(mat('eye',(0.05,0.05,0.08,1),0.2))
    for p in parts:
        p.select_set(True)
    for p in (ob,head,hair,skirt,top):
        if flat:
            bpy.context.view_layer.objects.active=p
            for poly in p.data.polygons: poly.use_smooth=False
    return parts

def pose(style):
    # y = up is Z in blender; use x,y,z with z up, y depth
    if style=='anime':   # 7.5 heads, slim, long legs, small hands
        H=1.62
        P={'hips':(0,0,.50,.062,.040),'spine':(0,0,.58,.050,.034),'chest':(0,0,.69,.058,.036),'neck':(0,0,.80,.020,.020),'head':(0,0,.86,.010,.010),
           'shL':(.085,0,.775,.026,.026),'elL':(.115,0,.60,.020,.020),'wrL':(.130,0,.47,.014,.014),'haL':(.135,0,.43,.016,.010),
           'shR':(-.085,0,.775,.026,.026),'elR':(-.115,0,.60,.020,.020),'wrR':(-.130,0,.47,.014,.014),'haR':(-.135,0,.43,.016,.010),
           'hipL':(.050,0,.49,.050,.050),'knL':(.052,0,.27,.032,.032),'anL':(.050,0,.05,.022,.022),'toL':(.052,-.07,.012,.022,.012),
           'hipR':(-.050,0,.49,.050,.050),'knR':(-.052,0,.27,.032,.032),'anR':(-.050,0,.05,.022,.022),'toR':(-.052,-.07,.012,.022,.012)}
        return H,P,2,False,(0.93,0.75,0.66,1),(0.15,0.1,0.35,1),(0.22,0.28,0.62,1),0.062,'long'
    if style=='chunky':  # 6.5 heads, thick limbs, faceted
        H=1.50
        P={'hips':(0,0,.47,.085,.060),'spine':(0,0,.57,.075,.055),'chest':(0,0,.69,.085,.060),'neck':(0,0,.79,.035,.035),'head':(0,0,.84,.010,.010),
           'shL':(.115,0,.76,.045,.045),'elL':(.150,0,.58,.040,.040),'wrL':(.160,0,.44,.034,.034),'haL':(.165,0,.40,.040,.030),
           'shR':(-.115,0,.76,.045,.045),'elR':(-.150,0,.58,.040,.040),'wrR':(-.160,0,.44,.034,.034),'haR':(-.165,0,.40,.040,.030),
           'hipL':(.065,0,.45,.065,.065),'knL':(.068,0,.25,.050,.050),'anL':(.066,0,.05,.045,.045),'toL':(.068,-.08,.02,.045,.025),
           'hipR':(-.065,0,.45,.065,.065),'knR':(-.068,0,.25,.050,.050),'anR':(-.066,0,.05,.045,.045),'toR':(-.068,-.08,.02,.045,.025)}
        return H,P,1,True,(0.9,0.7,0.55,1),(0.35,0.2,0.1,1),(0.7,0.25,0.2,1),0.085,'long'
    # painterly: realistic 7.5 heads with softer, fuller forms
    H=1.65
    P={'hips':(0,0,.52,.075,.050),'spine':(0,0,.60,.058,.042),'chest':(0,0,.70,.066,.044),'neck':(0,0,.81,.024,.024),'head':(0,0,.87,.010,.010),
       'shL':(.095,0,.78,.032,.032),'elL':(.120,0,.61,.025,.025),'wrL':(.135,0,.48,.018,.018),'haL':(.140,0,.43,.022,.012),
       'shR':(-.095,0,.78,.032,.032),'elR':(-.120,0,.61,.025,.025),'wrR':(-.135,0,.48,.018,.018),'haR':(-.140,0,.43,.022,.012),
       'hipL':(.058,0,.50,.060,.060),'knL':(.058,0,.28,.038,.038),'anL':(.054,0,.05,.027,.027),'toL':(.056,-.08,.012,.027,.014),
       'hipR':(-.058,0,.50,.060,.060),'knR':(-.058,0,.28,.038,.038),'anR':(-.054,0,.05,.027,.027),'toR':(-.056,-.08,.012,.027,.014)}
    return H,P,2,False,(0.85,0.62,0.5,1),(0.3,0.17,0.08,1),(0.35,0.4,0.3,1),0.058,'long'

def render(style, idx):
    clear()
    H,P,sub,flat,sk,hr,dr,hrad,hs = pose(style)
    parts = skin_body(style,H,P,sub,flat,sk,hr,dr,hrad,hs)
    sc=bpy.context.scene
    bpy.ops.object.light_add(type='SUN',location=(2,-3,4)); l=bpy.context.object; l.data.energy=1.6; l.rotation_euler=(math.radians(55),0,math.radians(30))
    bpy.ops.object.light_add(type='AREA',location=(-2,-2,2)); a=bpy.context.object; a.data.energy=30
    bpy.ops.mesh.primitive_plane_add(size=6,location=(0,0,0)); g=bpy.context.object
    gm=bpy.data.materials.new('g'); gm.use_nodes=True; gm.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value=(0.85,0.82,0.76,1); g.data.materials.append(gm)
    bpy.ops.object.camera_add(location=(0,-3.4,H*0.52)); cam=bpy.context.object; cam.rotation_euler=(math.radians(90),0,0); cam.data.lens=50
    sc.camera=cam; sc.view_settings.view_transform='Standard'; sc.render.engine='CYCLES'; sc.cycles.samples=24; sc.cycles.device='CPU'
    sc.render.resolution_x=600; sc.render.resolution_y=900
    w=bpy.data.worlds.new('w'); w.use_nodes=True; w.node_tree.nodes['Background'].inputs[0].default_value=(0.62,0.72,0.85,1); sc.world=w
    tris=0
    dg=bpy.context.evaluated_depsgraph_get()
    for p in parts:
        if p.type=='MESH':
            e=p.evaluated_get(dg); m=e.to_mesh(); tris+=sum(len(pl.vertices)-2 for pl in m.polygons)
    print(style,'tris incl. head/hair/skirt',tris)
    sc.render.filepath=f'{out}/woman_{style}.png'; bpy.ops.render.render(write_still=True)
for i,s in enumerate(['anime','chunky','painterly']): render(s,i)
