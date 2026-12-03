# Signed-distance sculpt of an adult woman (Blender axes: +X = her left, -Y = forward, +Z up).
# Joints follow oort skeleton contract bucket adult_f in A40 bind. Writes meshes as npz per style.
import numpy as np, json, sys, math
from skimage.measure import marching_cubes

def nrm(v): v=np.asarray(v,float); return v/np.linalg.norm(v)
def J(p): return np.array([p[0],-p[2],p[1]],float)   # contract (x,y,z) -> blender

C=json.load(open('/mnt/project-files/oort-design/skeleton/skeleton-contract.json'))
JT={k:np.array(v) for k,v in C['buckets']['adult_f']['jointsTpose'].items()}
A40=math.radians(40)
JOINTS={}
for k,v in JT.items():
    p=v.copy()
    if any(t in k for t in ['UpperArm','LowerArm','Hand','Thumb','Index','Fingers']):
        side=1 if p[0]>0 else -1
        s=JT['L_UpperArm'].copy(); s[0]*=side
        d=p-s; c,sn=math.cos(A40),math.sin(A40)
        # arm points along +side*x; rotate down: x' = x c + side*y*... (y up in contract)
        # exact: for left arm (side=1) rotate vector by -40deg about z(contract forward): (x,y)->(x c + y s, -x s + y c)
        ang=-A40*side
        ca,sa=math.cos(ang),math.sin(ang)
        rx=d[0]*ca - d[1]*sa; ry=d[0]*sa + d[1]*ca
        p=s+np.array([rx,ry,d[2]])
    JOINTS[k]=J(p)

# ---------------- primitives ----------------
class Prim:
    def __init__(s,lo,hi,fn,k=0.0,op='u',tag=None): s.lo=np.array(lo);s.hi=np.array(hi);s.fn=fn;s.k=k;s.op=op;s.tag=tag
def ellip(c,r,axes=None,k=0.02,op='u',tag=None):
    c=np.array(c,float); r=np.array(r,float)
    R=np.eye(3) if axes is None else np.array(axes,float).T  # columns=local axes
    m=r.max()
    def fn(X,Y,Z):
        px,py,pz=X-c[0],Y-c[1],Z-c[2]
        lx=px*R[0,0]+py*R[1,0]+pz*R[2,0]; ly=px*R[0,1]+py*R[1,1]+pz*R[2,1]; lz=px*R[0,2]+py*R[1,2]+pz*R[2,2]
        k0=np.sqrt((lx/r[0])**2+(ly/r[1])**2+(lz/r[2])**2); k1=np.sqrt((lx/r[0]**2)**2+(ly/r[1]**2)**2+(lz/r[2]**2)**2)+1e-9
        return k0*(k0-1)/k1
    return Prim(c-m-k-.01,c+m+k+.01,fn,k,op,tag)
def frame(axis,up=(0,0,1)):
    a=nrm(axis); u=np.array(up,float)
    if abs(np.dot(a,u))>.95: u=np.array([0,1.,0])
    b=nrm(np.cross(a,u)); c=np.cross(b,a); return [b,a,c]   # x=side, y=along, z=up-ish
def ellipAlong(c,axis,r_across,r_along,r_across2=None,k=0.02,op='u',tag=None,up=(0,0,1)):
    ax=frame(axis,up); return ellip(c,(r_across,r_along,r_across2 or r_across),ax,k,op,tag)
def rcone(a,b,r1,r2,k=0.02,op='u',tag=None):
    a=np.array(a,float); b=np.array(b,float)
    ba=b-a; l2=ba@ba; rr=r1-r2; a2=l2-rr*rr; il2=1/l2
    def fn(X,Y,Z):
        pax,pay,paz=X-a[0],Y-a[1],Z-a[2]
        y=pax*ba[0]+pay*ba[1]+paz*ba[2]; z=y-l2
        qx=pax*l2-ba[0]*y; qy=pay*l2-ba[1]*y; qz=paz*l2-ba[2]*y
        x2=qx*qx+qy*qy+qz*qz; y2=y*y*l2; z2=z*z*l2
        kk=np.sign(rr)*rr*rr*x2
        d3=(np.sqrt(np.maximum(x2*a2*il2,0))+y*rr)*il2-r1
        d1=np.sqrt(x2+z2)*il2-r2; d2=np.sqrt(x2+y2)*il2-r1
        return np.where(np.sign(z)*a2*z2>kk,d1,np.where(np.sign(y)*a2*y2<kk,d2,d3))
    m=max(r1,r2)+k+.01
    return Prim(np.minimum(a,b)-m,np.maximum(a,b)+m,fn,k,op,tag)
def rbox(c,half,axes,rad,k=0.02,op='u',tag=None):
    c=np.array(c,float); h=np.array(half,float); R=np.array(axes,float).T
    def fn(X,Y,Z):
        px,py,pz=X-c[0],Y-c[1],Z-c[2]
        q=[np.abs(px*R[0,i]+py*R[1,i]+pz*R[2,i])-h[i]+rad for i in range(3)]
        out=np.sqrt(sum(np.maximum(qi,0)**2 for qi in q)); ins=np.minimum(np.maximum(np.maximum(q[0],q[1]),q[2]),0)
        return out+ins-rad
    m=np.linalg.norm(h)+k+.01
    return Prim(c-m,c+m,fn,k,op,tag)
def halfspace(fn,lo,hi,k=0.0): return Prim(lo,hi,fn,k,'i')   # intersect (keep where fn<0)

def mirror(p):
    """mirror a primitive across x=0 (returns new Prim)"""
    f=p.fn
    return Prim([-p.hi[0],p.lo[1],p.lo[2]],[-p.lo[0],p.hi[1],p.hi[2]],lambda X,Y,Z:f(-X,Y,Z),p.k,p.op,p.tag)

def smin(a,b,k):
    if k<=0: return np.minimum(a,b)
    h=np.clip(.5+.5*(b-a)/k,0,1); return b*(1-h)+a*h-k*h*(1-h)
def smax(a,b,k): return -smin(-a,-b,k)

class Grid:
    def __init__(s,lo,hi,h):
        s.lo=np.array(lo,float); s.h=h; s.n=np.ceil((np.array(hi)-s.lo)/h).astype(int)+1
        s.F=np.full(s.n,0.5,np.float32)
        s.ax=[s.lo[i]+np.arange(s.n[i])*h for i in range(3)]
    def sl(s,lo,hi):
        a=np.clip(np.floor((lo-s.lo)/s.h).astype(int),0,s.n-1); b=np.clip(np.ceil((hi-s.lo)/s.h).astype(int)+1,0,s.n)
        return tuple(slice(a[i],b[i]) for i in range(3))
    def apply(s,p,whole=False):
        ss=tuple(slice(0,n) for n in s.n) if (whole or p.op=='i') else s.sl(p.lo,p.hi)
        if any(x.stop-x.start<=0 for x in ss): return
        X,Y,Z=np.meshgrid(s.ax[0][ss[0]],s.ax[1][ss[1]],s.ax[2][ss[2]],indexing='ij')
        d=p.fn(X,Y,Z).astype(np.float32)
        if p.op=='u': s.F[ss]=smin(s.F[ss],d,p.k)
        elif p.op=='s': s.F[ss]=smax(s.F[ss],-d,p.k)
        elif p.op=='i': s.F[ss]=smax(s.F[ss],d,p.k)
    def field(s,fn):  # add arbitrary full-grid modifier fn(X,Y,Z,F)->F
        X,Y,Z=np.meshgrid(*s.ax,indexing='ij'); s.F=fn(X,Y,Z,s.F).astype(np.float32)
    def mesh(s):
        v,f,n,_=marching_cubes(s.F,0.0,spacing=(s.h,)*3)
        v=v+s.lo
        return v.astype(np.float32),f[:,::-1].astype(np.int32)   # outward winding
    def sample(s,P):
        from scipy.ndimage import map_coordinates
        idx=((P-s.lo)/s.h).T
        return map_coordinates(s.F,idx,order=1,mode='nearest')

def build(prims,lo,hi,h,post=None):
    g=Grid(lo,hi,h)
    for p in prims: g.apply(p)
    if post: g.field(post)
    return g
