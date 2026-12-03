import json, math
# adult reference layout, T-pose, metres, Y up, character faces +Z, character's left = +X
B = [ # name, parent, (x,y,z) head position, tail (child or end offset), group
 ("root",None,(0,0,0),"core"),
 ("C_Hips","root",(0,0.95,0),"spine"),
 ("C_Spine","C_Hips",(0,1.04,0),"spine"),
 ("C_Chest","C_Spine",(0,1.16,0),"spine"),
 ("C_UpperChest","C_Chest",(0,1.28,0),"spine"),
 ("C_Neck","C_UpperChest",(0,1.43,-0.01),"head"),
 ("C_Head","C_Neck",(0,1.52,0),"head"),
 ("C_Jaw","C_Head",(0,1.555,0.02),"head"),
 ("L_Eye","C_Head",(0.032,1.60,0.075),"head"),
 ("L_Shoulder","C_UpperChest",(0.025,1.39,0),"arm"),
 ("L_UpperArm","L_Shoulder",(0.165,1.39,-0.01),"arm"),
 ("L_LowerArm","L_UpperArm",(0.435,1.39,-0.01),"arm"),
 ("L_Hand","L_LowerArm",(0.67,1.39,-0.01),"arm"),
 ("L_Thumb1","L_Hand",(0.695,1.38,0.015),"finger"),
 ("L_Thumb2","L_Thumb1",(0.725,1.375,0.04),"finger"),
 ("L_Index1","L_Hand",(0.76,1.39,0.012),"finger"),
 ("L_Index2","L_Index1",(0.80,1.39,0.012),"finger"),
 ("L_Fingers1","L_Hand",(0.76,1.39,-0.025),"finger"),
 ("L_Fingers2","L_Fingers1",(0.80,1.39,-0.025),"finger"),
 ("L_UpperLeg","C_Hips",(0.09,0.91,0),"leg"),
 ("L_LowerLeg","L_UpperLeg",(0.09,0.49,0.005),"leg"),
 ("L_Foot","L_LowerLeg",(0.09,0.075,-0.01),"leg"),
 ("L_ToeBase","L_Foot",(0.09,0.02,0.12),"leg"),
]
ENDS={"C_Head":(0,0.18,0),"C_Jaw":(0,-0.04,0.07),"L_Eye":(0,0,0.02),"L_Thumb2":(0.025,0,0.02),"L_Index2":(0.04,0,0),"L_Fingers2":(0.04,0,0),"L_ToeBase":(0,0,0.07),"root":(0,0,0.2)}
def mirror(n): return "R_"+n[2:] if n.startswith("L_") else n
bones=[]
for n,p,h,g in B:
    bones.append(dict(name=n,parent=p,head=list(h),group=g))
    if n.startswith("L_"):
        bones.append(dict(name=mirror(n),parent=mirror(p),head=[-h[0],h[1],h[2]],group=g))
idx={b["name"]:b for b in bones}
for b in bones:
    kids=[c for c in bones if c["parent"]==b["name"] and c["group"]!="finger" or (c["parent"]==b["name"] and b["name"].endswith(("1",)) )]
    base=b["name"] if not b["name"].startswith("R_") else "L_"+b["name"][2:]
    if base in ENDS:
        e=ENDS[base]; s=-1 if b["name"].startswith("R_") else 1
        b["tail"]=[round(b["head"][0]+s*e[0],4),round(b["head"][1]+e[1],4),round(b["head"][2]+e[2],4)]
    else:
        main={"C_Hips":"C_Spine","C_UpperChest":"C_Neck","L_Hand":"L_Index1","R_Hand":"R_Index1"}.get(b["name"])
        k=idx[main] if main else next(c for c in bones if c["parent"]==b["name"])
        b["tail"]=k["head"]
# sockets: non-deforming bones, prefix S_, frame: +Y up/out along item, +Z forward
S=[("S_Hand_L","L_Hand",(0.72,1.37,0.0),"grip centre of a closed fist; held items: origin at grip, shaft along socket +Y (thumb side)"),
   ("S_Hand_R","R_Hand",(-0.72,1.37,0.0),"same, right hand (main tool hand)"),
   ("S_Shoulder_L","L_Shoulder",(0.17,1.47,-0.01),"top of the shoulder pad surface; beams, sacks, hod rest here"),
   ("S_Shoulder_R","R_Shoulder",(-0.17,1.47,-0.01),"same, right"),
   ("S_Back","C_UpperChest",(0,1.30,-0.13),"between shoulder blades on the skin; packs, creels, quivers, slung tools"),
   ("S_Head","C_Head",(0,1.70,0.0),"top of skull on the scalp; hats and helmets, origin at crown"),
   ("S_Face","C_Head",(0,1.60,0.10),"bridge of the nose on the skin; spectacles, masks, veils"),
   ("S_Hip_L","C_Hips",(0.15,0.93,0.0),"left belt line on the skin; pouches, scroll cases, sheathed knives"),
   ("S_Hip_R","C_Hips",(-0.15,0.93,0.0),"right belt line; hammer loop, keys"),
   ("S_Belt_Back","C_Hips",(0,0.95,-0.12),"small of the back; tool rolls"),
   ("S_Chest","C_UpperChest",(0,1.30,0.12),"sternum on the skin; brooches, badges, the diviner pendant"),]
sockets=[dict(name=n,parent=p,head=list(h),note=t) for n,p,h,t in S]
# proportion buckets: per-group multipliers on joint offsets relative to the parent joint
BUCKETS={
 "adult_m":dict(age="adult",height=1.70,headsTall=6.5,legs=1.0,torso=1.0,arms=1.0,head=1.0,shoulderW=1.0,hipW=1.0,feet=1.0),
 "adult_f":dict(age="adult",height=1.64,headsTall=6.4,legs=0.97,torso=0.95,arms=0.95,head=0.97,shoulderW=0.90,hipW=1.08,feet=0.92),
 "youth":dict(age="youth",height=1.53,headsTall=6.0,blend=["child","adult_m",0.65],note="sex-neutral at bake; adult_f blend for girls"),
 "child":dict(age="child",height=1.26,headsTall=5.2,legs=0.70,torso=0.75,arms=0.70,head=0.92,shoulderW=0.74,hipW=0.80,feet=0.72),
 "elder_m":dict(age="elder",height=1.67,headsTall=6.4,legs=0.98,torso=0.97,arms=1.0,head=1.0,shoulderW=0.96,hipW=1.02,feet=1.0,stance="stance_elder"),
 "elder_f":dict(age="elder",height=1.60,headsTall=6.3,legs=0.95,torso=0.92,arms=0.95,head=0.97,shoulderW=0.87,hipW=1.08,feet=0.92,stance="stance_elder"),
}
def scaled(bk):
    if "blend" in bk: return None
    out={}
    def grp(name):
        g=idx[name]["group"]; return g
    for b in bones:
        n=b["name"]
        if b["parent"] is None: out[n]=[0,0,0]; continue
        P=idx[b["parent"]]; ph=out[b["parent"]]; d=[b["head"][i]-P["head"][i] for i in range(3)]
        g=b["group"]
        if n in("C_Hips",): f=(1,bk["legs"],1)
        elif n.endswith("_UpperLeg"): f=(bk["hipW"],bk["legs"],1)
        elif g=="leg": f=(1,bk["legs"],bk["feet"] if n.endswith("ToeBase") else 1)
        elif g=="spine": f=(1,bk["torso"],bk["torso"])
        elif n.endswith("_Shoulder") or n.endswith("_UpperArm"): f=(bk["shoulderW"],bk["torso"],bk["torso"])
        elif g in("arm","finger"): f=(bk["arms"],bk["arms"],bk["arms"])
        elif n=="C_Neck": f=(1,bk["torso"],bk["torso"])
        elif g=="head": f=(bk["head"],)*3
        else: f=(1,1,1)
        out[n]=[round(ph[i]+d[i]*f[i],4) for i in range(3)]
    return out
res={k:scaled(v) for k,v in BUCKETS.items()}
def lerp(a,b,t): return {k:[round(a[k][i]+(b[k][i]-a[k][i])*t,4) for i in range(3)] for k in a}
res["youth"]=lerp(res["child"],res["adult_m"],0.65)
for k,v in res.items():
    top=v["C_Head"][1]+0.18*(BUCKETS[k].get("head",0.96))
    BUCKETS[k]["checkTopOfHead"]=round(top,3)
    BUCKETS[k]["jointsTpose"]=v
doc=dict(contract="oort-skeleton",version="1.0",units="metres",up="+Y",forward="+Z",characterLeft="+X",
  bindPose="A40: the reference T layout with L/R_UpperArm rotated 40 deg down about the character's Z axis (palms down) and fingers straight; legs straight, feet 0.18 m apart, toes forward",
  boneAxes="Blender convention: local +Y runs from head to tail; roll set so local +X is the main hinge axis (elbow, knee, finger flex) and a positive X rotation flexes",
  bones=bones,sockets=sockets,buckets=BUCKETS)
json.dump(doc,open("skeleton-contract.json","w"),indent=1)
print(len(bones),"bones",len(sockets),"sockets")
for k,v in BUCKETS.items(): print(k,v["checkTopOfHead"],v["jointsTpose"]["C_Hips"][1],v["jointsTpose"]["L_Hand"])
