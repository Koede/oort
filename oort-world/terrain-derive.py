# Derives slope/class, splat weights, water flow, navgrid and chunk/LOD plan from the baked heightfield.
# Reads oort-design/layout/heights.npy (201x161... actually 161 rows z, 201 cols x, 2 m cells). Test sketches only.
import numpy as np, json, heapq
import matplotlib; matplotlib.use('Agg')
import matplotlib.pyplot as plt
from matplotlib.colors import LightSource, ListedColormap
from scipy.ndimage import gaussian_filter, label, zoom, distance_transform_edt, binary_dilation
SRC='/mnt/project-files/oort-design/layout/heights.npy'; OUT='/mnt/project-files/oort-world/'
H=np.load(SRC).astype(float); NZ,NX=H.shape; C=2.0
X0,Z0=-200,-300; ext=[-200,200,-300,20]
xs=X0+C*np.arange(NX); zs=Z0+C*np.arange(NZ); X,Z=np.meshgrid(xs,zs)
sm=lambda t:t*t*(3-2*t); cl=lambda a,lo=0,hi=1:np.clip(a,lo,hi)
gz,gx=np.gradient(H,C); S=np.hypot(gx,gz)               # slope as rise/run
land=H>-5
RIVER=np.array([(84,-222),(88,-185),(90,-150),(86,-118),(78,-92),(66,-66),(50,-46),(34,-32),(22,-24)],float)
def dpoly(px,pz,pts):
    best=np.full(px.shape,1e9)
    for (ax,az),(bx,bz) in zip(pts[:-1],pts[1:]):
        dx,dz=bx-ax,bz-az;L2=dx*dx+dz*dz;t=cl(((px-ax)*dx+(pz-az)*dz)/L2)
        best=np.minimum(best,np.hypot(px-(ax+t*dx),pz-(az+t*dz)))
    return best
dR=dpoly(X,Z,RIVER)
# curvature (laplacian, + = concave/hollow)
lap=(np.roll(H,1,0)+np.roll(H,-1,0)+np.roll(H,1,1)+np.roll(H,-1,1)-4*H)/(C*C)
rng=np.random.default_rng(5); N=gaussian_filter(rng.standard_normal(H.shape),3); N=N/N.std()

# ---------- 1. slope classes ----------
cls=np.zeros(H.shape,np.uint8)            # 0 flat 1 gentle 2 steep 3 cliff
cls[S>=.08]=1; cls[S>=.25]=2; cls[S>=.45]=3
pct=lambda m:round(100*float(m.sum())/float(land.sum()),1)
# ---------- 2. splat weights (grass, rock, dirt/scree, sand+shore, mud/bank, meadow) ----------
sh=1-sm(cl((H-1.0)/3.0))*(Z<-1)*0       # unused
rock=sm(cl((S-.30)/.25))                                   # steepness drives rock
rock=cl(rock+0.25*np.maximum(N,0)*sm(cl((S-.18)/.2)))      # noisy breakup mid slope
dirt=sm(cl((S-.12)/.2))*(1-rock)*0.8+0.3*sm(cl(lap*8))*(1-rock)  # scree + hollows
shore=sm(cl((1.5-np.abs(H-0.0)*0+0)))*0
dcoast=np.abs(Z-(8+3*np.sin(X/23)+2*np.sin(X/7)))
sand=(1-sm(cl(dcoast/7)))*(1-rock)*(H>-5)                  # coastal strip
bank=(1-sm(cl((dR-2.0)/5.0)))*(1-rock)                     # river bank mud
meadow=sm(cl((X-88)/12))*sm(cl((-10-Z)/8))*sm(cl((Z+62)/8))*(S<.1)*(1-rock) # East meadow tint
grass=cl(1-rock-dirt-sand-bank-meadow,0,1)*land
W=np.stack([grass,rock,dirt,sand,bank,meadow],0)
W=W/np.maximum(W.sum(0),1e-6)
# ---------- 3. water: priority-flood fill + D8 accumulation ----------
def flood(h):
    n,m=h.shape; f=h.copy(); seen=np.zeros(h.shape,bool); pq=[]
    for i in range(n):
        for j in (0,m-1): heapq.heappush(pq,(f[i,j],i,j)); seen[i,j]=True
    for j in range(m):
        for i in (0,n-1):
            if not seen[i,j]: heapq.heappush(pq,(f[i,j],i,j)); seen[i,j]=True
    while pq:
        v,i,j=heapq.heappop(pq)
        for di in(-1,0,1):
            for dj in(-1,0,1):
                a,b=i+di,j+dj
                if 0<=a<n and 0<=b<m and not seen[a,b]:
                    seen[a,b]=True; f[a,b]=max(f[a,b],v+1e-4); heapq.heappush(pq,(f[a,b],a,b))
    return f
F=flood(H); order=np.argsort(-F,axis=None); acc=np.ones(H.shape)
for k in order:
    i,j=divmod(int(k),NX); best=0;bi=bj=-1
    for di in(-1,0,1):
        for dj in(-1,0,1):
            if di==0 and dj==0: continue
            a,b=i+di,j+dj
            if 0<=a<NZ and 0<=b<NX:
                d=(F[i,j]-F[a,b])/(C*(1.414 if di and dj else 1))
                if d>best: best,bi,bj=d,a,b
    if bi>=0: acc[bi,bj]+=acc[i,j]
rain=acc*C*C                                              # contributing area m^2
gully=(rain>2500)&land&(dR>6)                              # runoff gullies away from main river
pits=int(((F-H)>0.25).sum())
# ---------- 4. navigation grid (4 m nav cells) ----------
nav2=(S<.45)&(H>-5)&~((dR<2.2)&(Z<-60)&False)
cost=1+6*np.maximum(0,S-.12)**2
water_deep=(dR<2.0)&(H<-0.5)&(Z>-130)                      # open water cells need bridge/ford
walk=nav2&~water_deep
lab,nl=label(walk,structure=np.ones((3,3)))
def lab_at(x,z): return lab[int((z-Z0)/C),int((x-X0)/C)]
keys={'house':(10,-16),'plaza':(0,-66),'crown tower':(0,-185),'quarry':(-128,-150),'sawpit':(-112,-58),'mill':(112,-82),'windmill plateau':(122,-95),'seer terrace':(66,-112),'scholar plateau':(-70,-135),'meadow':(120,-35),'lantern niche ledge':(86,-130)}
reach={k:int(lab_at(*v)) for k,v in keys.items()}
main=lab_at(10,-16)
# ---------- 5. chunks and LOD ----------
CH=16  # cells (32 m)
ncx,ncz=-(-NX//CH),-(-NZ//CH)
roughness=np.zeros((ncz,ncx))
for a in range(ncz):
    for b in range(ncx):
        blk=H[a*CH:(a+1)*CH+1,b*CH:(b+1)*CH+1]; roughness[a,b]=blk.max()-blk.min()
chunk_land=np.array([[land[a*CH:(a+1)*CH+1,b*CH:(b+1)*CH+1].any() for b in range(ncx)] for a in range(ncz)])
nch=int(chunk_land.sum())
def lod_tris(cx,cz,cam):
    c=np.array([X0+(cx+.5)*CH*C,Z0+(cz+.5)*CH*C]); d=np.hypot(*(c-cam))
    return (CH*CH*2 if d<110 else (CH//2)**2*2 if d<220 else (CH//4)**2*2), (0 if d<110 else 1 if d<220 else 2)
tri={}
for name,cam in {'plaza':(0,-66),'house':(10,-16),'crown':(0,-185),'gorge':(88,-150)}.items():
    t=0;lv=[0,0,0]
    for a in range(ncz):
        for b in range(ncx):
            if chunk_land[a,b]: n,l=lod_tris(b,a,np.array(cam,float)); t+=n; lv[l]+=1
    tri[name]={'terrain_tris':t,'chunks_lod0_1_2':lv}
full=nch*CH*CH*2
M={'grid':[NX,NZ],'verts':int(H.size),'land_chunks':nch,'chunks_total':int(ncx*ncz),'full_res_tris':full,'lod_by_camera':tri,
 'slope_pct_of_land':{'flat<8':pct(land&(cls==0)),'gentle':pct(land&(cls==1)),'steep':pct(land&(cls==2)),'cliff>45':pct(land&(cls==3))},
 'gully_cells':int(gully.sum()),'sink_cells_after_fill>0.25m':pits,'max_rain_area_m2':float(rain[land].max()),
 'nav_components':int(nl),'nav_main_cells':int((lab==main).sum()),'nav_walkable_pct':pct(walk),
 'key_places_in_main_component':{k:(v==main) for k,v in reach.items()},
 'splat_mean':{n:round(float(W[i][land].mean()),3) for i,n in enumerate(['grass','rock','dirt','sand','bank','meadow'])}}
json.dump(M,open(OUT+'terrain-metrics.json','w'),indent=1,default=bool); print(json.dumps(M,indent=1,default=bool))
# ---------- sketches ----------
ls=LightSource(315,38)
def base(ax,t):
    ax.imshow(ls.hillshade(H,vert_exag=2.6,dx=C,dy=C),cmap='gray',extent=ext,origin='lower');ax.set_title(t,fontsize=10);ax.set_aspect('equal');ax.tick_params(labelsize=6)
fig,ax=plt.subplots(figsize=(10,8));base(ax,'1. Slope classes (green flat <8%, yellow gentle, orange steep, red cliff >45%)')
rgba=np.zeros(H.shape+(4,));cols=[(.2,.7,.3),(.9,.85,.2),(1,.55,.1),(.85,.1,.1)]
for k in range(4): m=(cls==k)&land; rgba[m]=(*cols[k],.55)
ax.imshow(rgba,extent=ext,origin='lower');ax.plot(RIVER[:,0],RIVER[:,1],'c-',lw=1.5);fig.savefig(OUT+'01-slope-classes.png',dpi=110,bbox_inches='tight')
fig,axs=plt.subplots(2,3,figsize=(14,9))
for i,(n,ax) in enumerate(zip(['grass','rock','dirt/scree','sand+shore','river bank','meadow'],axs.flat)):
    ax.imshow(W[i],extent=ext,origin='lower',cmap='magma',vmin=0,vmax=1);ax.set_title('splat: '+n,fontsize=9);ax.set_aspect('equal');ax.tick_params(labelsize=5)
fig.suptitle('2. Rule-based splat weights from slope, curvature, river distance and coast (computed at load, not shipped)');fig.savefig(OUT+'02-splat-weights.png',dpi=100,bbox_inches='tight')
fig,ax=plt.subplots(figsize=(10,8));base(ax,'3. Water: Murmur river (blue), rain runoff gullies (cyan) where contributing area > 2,500 m2')
a=np.ma.masked_where(~gully,np.log10(rain));ax.imshow(a,extent=ext,origin='lower',cmap='cool',alpha=.9);ax.plot(RIVER[:,0],RIVER[:,1],'-',color='#1e6fff',lw=2.4);ax.plot(22,-24,'kv');fig.savefig(OUT+'03-water-flow.png',dpi=110,bbox_inches='tight')
fig,ax=plt.subplots(figsize=(10,8));base(ax,'4. NPC navigation grid: walkable (green) vs blocked cliff/water (red); stars = key places')
rgba=np.zeros(H.shape+(4,));rgba[(lab==main)]=(.2,.8,.3,.45);rgba[land&~walk]=(.9,.1,.1,.5);ax.imshow(rgba,extent=ext,origin='lower')
for k,(x,z) in keys.items(): ax.plot(x,z,'y*',ms=9,mec='k',mew=.4);ax.text(x+3,z+2,k,fontsize=6,color='w',bbox=dict(fc='k',alpha=.5,pad=.3,lw=0))
fig.savefig(OUT+'04-navgrid.png',dpi=110,bbox_inches='tight')
fig,ax=plt.subplots(figsize=(10,8));base(ax,'5. Chunks (32 m) and LOD rings from a camera at the Bazaar: LOD0 <110 m, LOD1 <220 m, LOD2 beyond')
for a_ in range(ncz+1): ax.axhline(Z0+a_*CH*C,color='w',lw=.25,alpha=.5)
for b_ in range(ncx+1): ax.axvline(X0+b_*CH*C,color='w',lw=.25,alpha=.5)
for r,c in [(110,'#33ff99'),(220,'#ffcc33')]: ax.add_patch(plt.Circle((0,-66),r,fill=False,ec=c,lw=2))
ax.plot(0,-66,'r*');ax.set_xlim(-200,200);ax.set_ylim(-300,20);fig.savefig(OUT+'05-chunks-lod.png',dpi=110,bbox_inches='tight')
# cross sections: shelf-to-crown along x=0, and the gorge across z=-120
fig,axs=plt.subplots(2,1,figsize=(11,7))
j=NX//2;axs[0].fill_between(zs,H[:,j],-20,color='#8f8576');axs[0].set_title('6a. Section along x = 0 (south, sea, left to north, Crown, right): shelf, Bowl, Crown shelf at 40 m');axs[0].invert_xaxis() if False else None
i=int((-120-Z0)/C);axs[1].fill_between(xs,H[i,:],-20,color='#8f8576');axs[1].set_title('6b. Section across z = -120 (west to east): West Spur, Bowl, East Spur, gorge');
for ax in axs: ax.set_ylim(-16,70);ax.grid(alpha=.3)
fig.tight_layout();fig.savefig(OUT+'06-sections.png',dpi=110)
