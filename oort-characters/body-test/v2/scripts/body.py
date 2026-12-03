import numpy as np, math, json, sys, os
sys.path.insert(0,os.path.dirname(__file__))
from sdf import *

STY=dict(
 anime=dict(limb=0.92,hand=0.92,foot=0.9,hip=1.0,chest=0.95,waist=0.95,neck=0.85,head='anime',k=1.0,hair_ridge=0.0035,cheek=1),
 chunky=dict(limb=1.12,hand=1.1,foot=1.1,hip=1.02,chest=1.0,waist=1.08,neck=1.1,head='chunky',k=1.4,hair_ridge=0.0,cheek=1),
 paint=dict(limb=1.0,hand=1.0,foot=1.0,hip=1.03,chest=1.0,waist=1.0,neck=1.0,head='real',k=1.0,hair_ridge=0.002,cheek=1),
)
JN=JOINTS
S_=JN['L_UpperArm']; E_=JN['L_LowerArm']; W_=JN['L_Hand']
H_=JN['L_UpperLeg']; K_=JN['L_LowerLeg']; A_=JN['L_Foot']
ARM=nrm(E_-S_)

def sym(lst):
    out=[]
    for p in lst:
        out.append(p)
        if p.tag!='c': out.append(mirror(p))
    return out

def torso(st,off=0.0):
    L=st['limb']; hp=st['hip']; ch=st['chest']; w=st['waist']; kk=st['k']
    o=off
    P=[]
    P.append(ellip((0,0.012,0.905),(0.158*hp+o,0.105+o,0.105+o),k=0.0,tag='c'))
    P.append(ellip((0,-0.018,0.975),(0.125*w+o,0.088+o,0.085+o),k=0.05*kk,tag='c'))
    P.append(ellip((0,0.004,1.045),(0.112*w+o,0.078+o,0.08+o),k=0.05*kk,tag='c'))
    P.append(ellip((0,0.006,1.165),(0.128*ch+o,0.092+o,0.12+o),k=0.05*kk,tag='c'))
    P.append(ellip((0,0.014,1.268),(0.138*ch+o,0.082+o,0.072+o),k=0.04*kk,tag='c'))
    # breasts
    P.append(ellip((0.052,-0.068,1.205),(0.056*ch+o,0.05*ch+o,0.05*ch+o),frame((0.25,-1,-0.15),(0,0,1)),k=0.03*kk))
    # buttocks + outer hip
    P.append(ellip((0.062,0.05,0.865),(0.075*hp+o,0.068+o,0.085+o),k=0.035*kk))
    P.append(ellip((0.115*hp,0.0,0.86),(0.06+o,0.075+o,0.1+o),k=0.04*kk))
    # trapezius / shoulder line
    P.append(rcone((0,0.022,1.33),(0.125,0.018,1.338),0.048*st['neck']+o,0.042+o,k=0.04*kk))
    # collarbone hint
    if st['head']=='real': P.append(rcone((0.02,-0.055,1.312),(0.12,-0.035,1.33),0.011+o,0.012+o,k=0.03))
    # deltoid (cap sleeve region)
    P.append(ellip(S_+np.array([0.005,0,-0.012]),(0.052*L+o,0.05*L+o,0.058*L+o),frame(ARM),k=0.035*kk))
    return sym(P)

def limbs(st):
    L=st['limb']; kk=st['k']; P=[]
    # neck (body side, head mesh overlaps it)
    P.append(rcone((0,0.016,1.29),(0,0.008,1.42),0.043*st['neck'],0.036*st['neck'],k=0.03*kk,tag='c'))
    # upper arm
    P.append(rcone(S_,E_,0.043*L,0.032*L,k=0.03*kk))
    P.append(ellipAlong(S_+ARM*0.12+np.array([0,-0.01,0.004]),ARM,0.031*L,0.075,k=0.02*kk))   # biceps
    P.append(ellipAlong(S_+ARM*0.11+np.array([0,0.012,0]),ARM,0.031*L,0.08,k=0.02*kk))       # triceps
    # elbow + forearm
    P.append(rcone(E_,W_+ARM*0.012,0.033*L,0.022*L,k=0.02*kk))
    P.append(ellipAlong(E_+ARM*0.06,ARM,0.036*L,0.075,0.031*L,k=0.025*kk))
    # leg
    P.append(rcone(H_+np.array([0,0,-0.02]),K_,0.083*L,0.047*L,k=0.05*kk))
    P.append(ellipAlong((H_+K_)/2+np.array([0.012,-0.012,0.04]),K_-H_,0.058*L,0.15,k=0.04*kk))  # quads
    P.append(ellipAlong((H_+K_)/2+np.array([-0.025,0.0,0.06]),K_-H_,0.045*L,0.13,k=0.04*kk))   # inner thigh
    P.append(ellip(K_+np.array([0,-0.028,0.01]),(0.028*L,0.018,0.032),k=0.02*kk))               # kneecap
    P.append(rcone(K_,A_,0.044*L,0.026*L,k=0.03*kk))
    P.append(ellipAlong(K_+np.array([0.004,0.02,-0.12]),A_-K_,0.044*L,0.11,0.042*L,k=0.04*kk))  # calf
    # foot
    F=st['foot']
    P.append(ellip(A_+np.array([0,0.025,-0.035]),(0.03*F,0.04*F,0.035*F),k=0.03*kk))           # heel
    P.append(ellip(A_+np.array([-0.004,-0.06*F,-0.042]),(0.042*F,0.1*F,0.03*F),k=0.03*kk))      # foot body
    P.append(ellip(A_+np.array([-0.006,-0.135*F,-0.05]),(0.04*F,0.04*F,0.022*F),k=0.02*kk))     # toes
    P.append(ellip(A_,(0.03*F,0.03*F,0.03*F),k=0.03*kk))                                        # ankle
    return sym(P)

def floorcut(): return Prim([-1,-1,-1],[1,1,1],lambda X,Y,Z:-Z,0,'i')

def body_grid(st,h):
    P=torso(st)+limbs(st)
    P.sort(key=lambda p:0)  # keep order
    P.append(floorcut())
    return build(P,(-0.56,-0.2,-0.005),(0.56,0.2,1.47),h)

# ---------------- hand (left; right is mirrored in Blender) ----------------
def hand_prims(st):
    s=st['hand']; kk=min(st['k'],1.2)
    a=ARM; n=nrm(np.array([-math.sin(A40),0,-math.cos(A40)]))  # palm normal (down/in)
    f=np.array([0,-1.,0])                                          # thumb side (forward)
    W=W_; P=[]
    def rot(v,axis,deg):
        axis=nrm(axis); t=math.radians(deg); v=np.array(v)
        return v*math.cos(t)+np.cross(axis,v)*math.sin(t)+axis*np.dot(axis,v)*(1-math.cos(t))
    b=np.cross(a,f)  # axis for curling toward palm
    P.append(rcone(W-a*0.04,W+a*0.01,0.023*s,0.022*s,k=0.0))
    P.append(ellipAlong(W-a*0.01,a,0.026*s,0.03,0.017*s,k=0.012,up=-n))
    P.append(rbox(W+a*0.046*s-n*0.001,(0.036*s,0.037*s,0.011*s),[a,f,n],0.009,k=0.012))
    P.append(ellip(W+a*0.03*s+f*0.022*s+n*0.009,(0.03*s,0.017*s,0.013*s),[a,f,n],k=0.01))        # thenar
    P.append(ellip(W+a*0.035*s-f*0.024*s+n*0.007,(0.03*s,0.014*s,0.01*s),[a,f,n],k=0.01))         # heel of palm
    offs=[0.025,0.0085,-0.0085,-0.024]; lens=[0.072,0.08,0.075,0.06]; spread=[7,2,-3,-9]
    rad=[0.0082,0.0085,0.008,0.0068]
    for i in range(4):
        base=W+a*0.083*s+f*offs[i]*s-n*0.001
        d=rot(a,n,spread[i]*(-1)); segs=[0.45,0.3,0.25]; p=base; r=rad[i]*s
        curl=[6,12,10]
        P.append(ellip(base-a*0.004,(0.011*s,0.009*s,0.0095*s),[a,f,n],k=0.006))     # knuckle
        for j in range(3):
            d=rot(d,b,curl[j]); q=p+d*lens[i]*segs[j]*s
            r2=r*(0.9 if j<2 else 0.8)
            P.append(rcone(p,q,r,r2,k=0.004)); p=q; r=r2
    # thumb
    tb=W+a*0.022*s+f*0.03*s+n*0.004
    d=nrm(a*0.55+f*0.75+n*0.35); p=tb; r=0.0125*s
    for j,(ln,rr) in enumerate([(0.036,0.0105),(0.03,0.0092),(0.026,0.0078)]):
        q=p+d*ln*s; P.append(rcone(p,q,r,rr*s,k=0.006 if j else 0.012)); p=q; r=rr*s
        d=nrm(d+a*0.25+n*0.12)
    return P

def hand_grid(st,h):
    P=hand_prims(st); c=W_+ARM*0.06
    return build(P,c-0.16,c+0.16,h)

# ---------------- head ----------------
EYE=dict(anime=dict(x=0.031,z=1.497),real=dict(x=0.031,z=1.512),chunky=dict(x=0.032,z=1.505))
def head_prims(st):
    kind=st['head']; P=[]
    if kind=='anime':
        P.append(ellip((0,0.012,1.535),(0.079,0.094,0.105),k=0,tag='c'))
        P.append(ellip((0,-0.022,1.46),(0.06,0.068,0.072),k=0.04,tag='c'))
        P.append(ellip((0,-0.05,1.408),(0.017,0.018,0.02),k=0.035,tag='c'))   # pointed chin
        P.append(ellip((0.036,-0.048,1.468),(0.03,0.03,0.032),k=0.03))           # soft cheeks
        P.append(rcone((0,-0.075,1.5),(0,-0.084,1.474),0.003,0.0045,k=0.008,tag='c'))  # tiny nose
    elif kind=='real':
        P.append(ellip((0,0.014,1.54),(0.074,0.094,0.1),k=0,tag='c'))
        P.append(ellip((0,-0.028,1.458),(0.046,0.066,0.075),k=0.03,tag='c'))
        P.append(ellip((0,-0.062,1.405),(0.021,0.019,0.017),k=0.025,tag='c'))
        P.append(ellip((0.038,-0.058,1.492),(0.016,0.014,0.012),k=0.015))
        P.append(ellip((0,-0.071,1.537),(0.052,0.016,0.013),k=0.02,tag='c'))     # brow
        P.append(rcone((0,-0.08,1.523),(0,-0.094,1.474),0.0065,0.0105,k=0.012,tag='c'))
        P.append(ellip((0.009,-0.086,1.47),(0.0085,0.008,0.0065),k=0.008))      # nostril wings
        P.append(ellip((0,-0.081,1.44),(0.02,0.009,0.0062),k=0.006,tag='c'))     # upper lip
        P.append(ellip((0,-0.078,1.428),(0.017,0.0095,0.0068),k=0.006,tag='c'))  # lower lip
        P.append(ellip((0,-0.09,1.434),(0.019,0.012,0.0012),k=0.002,op='s',tag='c'))  # mouth slit
        e=EYE['real']
        P.append(ellip((e['x'],-0.083,e['z']),(0.017,0.012,0.012),k=0.012,op='s'))    # socket
        P.append(ellip((e['x'],-0.069,e['z']+0.0135),(0.0155,0.009,0.0045),k=0.004))     # upper lid
    else: # chunky
        P.append(ellip((0,0.012,1.54),(0.079,0.095,0.1),k=0,tag='c'))
        P.append(ellip((0,-0.024,1.455),(0.063,0.07,0.075),k=0.05,tag='c'))
        P.append(ellip((0,-0.062,1.405),(0.024,0.02,0.02),k=0.03,tag='c'))
        P.append(rcone((0,-0.08,1.51),(0,-0.096,1.478),0.008,0.012,k=0.012,tag='c'))
    # neck (owned by head kit from C_Neck up)
    P.append(rcone((0,0.016,1.29),(0,0.008,1.42),0.043*st['neck'],0.036*st['neck'],k=0.03,tag='c'))
    # pointed elf ears
    B=np.array([0.066,0.012,1.492]); dr=nrm((0.065,0.03,0.07)); fr=frame(dr,(1,-0.35,0)); es=1.15 if kind=='chunky' else 1.0; et=2.2 if kind=='chunky' else 1.0
    P.append(ellip(B+dr*0.02,(0.015*es,0.03*es,0.006*et),fr,k=0.008))
    P.append(ellip(B+dr*0.052,(0.009*es,0.028*es,0.0045*et),fr,k=0.012))
    P.append(ellip(B+dr*0.078,(0.004*es,0.016*es,0.003*et),fr,k=0.01))
    return sym(P)

def head_grid(st,h):
    P=head_prims(st)
    P.append(Prim([-1,-1,-1],[1,1,1],lambda X,Y,Z:1.315-Z,0,'i'))
    return build(P,(-0.13,-0.13,1.29),(0.13,0.13,1.66),h)

def eye_surface(g,x,z):
    # march from the front (y=-0.2) along +y to find the face surface
    ys=np.linspace(-0.13,0,400); P=np.stack([np.full_like(ys,x),ys,np.full_like(ys,z)],1)
    v=g.sample(P); i=np.argmax(v<0); return float(ys[i])

# ---------------- hair ----------------
def hair_prims(st):
    kind=st['head']; P=[]
    cr=(0.079,0.094,0.105) if kind=='anime' else ((0.079,0.095,0.1) if kind=='chunky' else (0.074,0.094,0.1))
    cz=1.535 if kind=='anime' else 1.54
    th=0.013
    P.append(ellip((0,0.016,cz+0.006),(cr[0]+th,cr[1]+th,cr[2]+th),k=0,tag='c'))
    # face opening
    P.append(ellip((0,-0.115,1.44),(0.066,0.1,0.122),k=0.012,op='s',tag='c'))
    # long back hair
    P.append(ellip((0,0.05,1.43),(0.094,0.075,0.13),k=0.04,tag='c'))
    P.append(ellip((0,0.085,1.28),(0.088,0.04,0.13),k=0.05,tag='c'))
    P.append(ellip((0,0.1,1.16),(0.075,0.03,0.08),k=0.04,tag='c'))
    # bangs
    for i,x in enumerate([0.0,0.02,0.04,0.058]):
        root=np.array([x*0.6,-0.035,1.628]); mid=np.array([x*0.92,-0.077+abs(x)*0.25,1.59]); tip=np.array([x*1.05+0.004*(i%2),-0.091+abs(x)*0.42,1.534-abs(x)*0.25+0.006*(i%2)])
        tg='c' if x==0 else None
        P.append(rcone(root,mid,0.012,0.0105,k=0.01,tag=tg)); P.append(rcone(mid,tip,0.0105,0.0025,k=0.006,tag=tg))
    # side locks framing the face
    P.append(rcone((0.068,-0.035,1.56),(0.074,-0.05,1.40),0.02,0.009,k=0.015))
    P.append(rcone((0.08,-0.01,1.52),(0.09,0.0,1.30),0.022,0.011,k=0.02))
    return sym(P)

def hair_grid(st,h):
    P=hair_prims(st); r=st['hair_ridge']
    def post(X,Y,Z,F):
        if r>0:
            ang=np.arctan2(X,Y+0.02)
            F=F+r*np.sin(ang*22)*np.clip((1.6-Z)/0.1,0,1)
        return F
    return build(P,(-0.15,-0.13,1.0),(0.15,0.17,1.69),h,post)

# ---------------- dress ----------------
def dress_grid(st,h):
    hem=0.40
    P=torso(st,off=0.011 if st['head']!='chunky' else 0.013)
    # skirt
    def skirt(X,Y,Z):
        t=np.clip((0.95-Z)/(0.95-hem),0,1)
        rx=0.168*st['hip']+0.006+t*0.23; ry=0.125+t*0.17; Y=Y-0.01
        th=np.arctan2(Y,X)
        fold=1+0.04*np.sin(th*11+0.6)*t**1.2
        d=(((np.abs(X)/rx)**2.6+(np.abs(Y)/ry)**2.6)**(1/2.6)/fold-1)*np.minimum(rx,ry)
        return np.maximum(np.maximum(d,hem-Z),Z-0.95)
    P.append(Prim((-0.45,-0.45,hem-0.01),(0.45,0.45,0.98),skirt,0.04))
    # neckline (scoop front) and armholes
    def neck(X,Y,Z):
        top=1.405-np.where(Y<0.02,0.088,0.045)*np.exp(-(X/0.072)**2)
        return Z-top
    P.append(Prim([-1,-1,-1],[1,1,1],neck,0.006,'i'))
    P.append(Prim([-1,-1,-1],[1,1,1],lambda X,Y,Z:np.minimum(np.minimum((np.abs(X)-S_[0])*ARM[0]+(Z-S_[2])*ARM[2]-0.03,np.abs(X)-0.13),Z-1.2),0.004,'i'))
    return build(P,(-0.5,-0.5,hem-0.01),(0.5,0.5,1.45),h)

def boot_grid(st,h):
    F=st['foot']; P=[]
    for p in limbs(st)[-10:]:
        pass
    a=A_; o=0.01
    P.append(ellip(a+np.array([0,0.025,-0.035]),(0.03*F+o,0.04*F+o,0.035*F+o),k=0.03))
    P.append(ellip(a+np.array([-0.004,-0.06*F,-0.042]),(0.042*F+o,0.1*F+o,0.03*F+o),k=0.03))
    P.append(ellip(a+np.array([-0.006,-0.135*F,-0.05]),(0.04*F+o,0.042*F+o,0.022*F+o),k=0.02))
    P.append(rcone(a+np.array([0,0,-0.02]),K_+np.array([0,0,-0.24]),0.034*F*st['limb'],0.038*st['limb'],k=0.03))
    P=sym(P)
    P.append(Prim([-1,-1,-1],[1,1,1],lambda X,Y,Z:-Z,0,'i'))
    P.append(Prim([-1,-1,-1],[1,1,1],lambda X,Y,Z:Z-0.2,0,'i'))
    return build(P,(-0.2,-0.22,-0.005),(0.2,0.1,0.22),h)

if __name__=='__main__':
    style=sys.argv[1]; out=sys.argv[2]; q=float(sys.argv[3]) if len(sys.argv)>3 else 1.0
    st=STY[style]; os.makedirs(out,exist_ok=True); meta={}
    import time
    for name,fn,h in [('body',body_grid,0.003),('hand',hand_grid,0.0012),('head',head_grid,0.0014),('hair',hair_grid,0.002),('dress',dress_grid,0.003),('boots',boot_grid,0.0025)]:
        t=time.time(); g=fn(st,h*q); v,f=g.mesh()
        np.savez(f'{out}/{name}.npz',v=v,f=f); print(style,name,len(f),'tris',round(time.time()-t,1),'s',flush=True)
        if name=='head':
            e=EYE[st['head']]; meta['eye']=dict(x=e['x'],z=e['z'],y=eye_surface(g,e['x'],e['z']))
            meta['mouth_y']=eye_surface(g,0.0,1.43 if st['head']!='real' else 1.434)
            meta['brow_y']=eye_surface(g,e['x'],e['z']+0.03)
    meta['joints']={k:v.tolist() for k,v in JOINTS.items()}
    json.dump(meta,open(f'{out}/meta.json','w'),indent=1)
