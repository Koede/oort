import bpy, json, sys, math
from mathutils import Vector, Matrix
C=json.load(open(sys.argv[1])); bucket=sys.argv[2]; out=sys.argv[3]
bpy.ops.wm.read_factory_settings(use_empty=True)
J=C["buckets"][bucket]["jointsTpose"]
arm=bpy.data.armatures.new("oort"); ob=bpy.data.objects.new("Armature",arm); bpy.context.scene.collection.objects.link(ob)
bpy.context.view_layer.objects.active=ob; bpy.ops.object.mode_set(mode='EDIT')
# json is Y-up +Z forward; Blender is Z-up -Y forward: (x,y,z)->(x,-z,y)
cv=lambda p:Vector((p[0],-p[2],p[1]))
ref={b["name"]:b for b in C["bones"]}
eb={}
for b in C["bones"]:
    e=arm.edit_bones.new(b["name"]); h=Vector(J[b["name"]])
    t=Vector(b["tail"])-Vector(b["head"]); # tail offset from reference, scale roughly by child/parent ratio skipped
    kids=[c for c in C["bones"] if c["parent"]==b["name"]]
    e.head=cv(h); e.tail=cv([J[b["name"]][i]+t[i] for i in range(3)]) if t.length>1e-4 else cv([h[0],h[1]+.05,h[2]])
    eb[b["name"]]=e
for b in C["bones"]:
    if b["parent"]: eb[b["name"]].parent=eb[b["parent"]]
for s in C["sockets"]:
    e=arm.edit_bones.new(s["name"]); e.head=cv(s["head"]); e.tail=cv([s["head"][0],s["head"][1]+.05,s["head"][2]]); e.parent=eb[s["parent"]]; e.use_deform=False
bpy.ops.object.mode_set(mode='POSE')
for side,s in(("L",1),("R",-1)):
    pb=ob.pose.bones[side+"_UpperArm"]; pb.rotation_mode='XYZ'
bpy.ops.object.mode_set(mode='OBJECT')
# tiny skinned test mesh so the exporter writes a skin
bpy.ops.mesh.primitive_cube_add(size=.2,location=(0,0,1.1)); m=bpy.context.object
m.parent=ob; mod=m.modifiers.new("arm","ARMATURE"); mod.object=ob
vg=m.vertex_groups.new(name="C_Spine"); vg.add(list(range(8)),1.0,'REPLACE')
bpy.ops.export_scene.gltf(filepath=out,export_format='GLB',export_def_bones=False,export_animations=False)
print("exported",out)
