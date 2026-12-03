import numpy as np, json, sys
import matplotlib; matplotlib.use('Agg')
import matplotlib.pyplot as plt
from matplotlib.colors import LightSource
from matplotlib.patches import Polygon, Circle, Wedge
from scipy.ndimage import gaussian_filter, map_coordinates

OUT='/mnt/project-files/oort-design/layout/'
X0,X1,Z0,Z1=-200,200,-300,20      # world box (m); north (hill) is -z
CELL=2
xs=np.arange(X0,X1+1,CELL); zs=np.arange(Z0,Z1+1,CELL)
X,Z=np.meshgrid(xs,zs)
rng=np.random.default_rng(7)
sm=lambda t:t*t*(3-2*t)
cl=lambda a,lo=0,hi=1:np.clip(a,lo,hi)

def dist_poly(px,pz,pts):
    pts=np.array(pts,float);best=np.full(px.shape,1e9);along=np.zeros(px.shape);acc=0
    for (ax,az),(bx,bz) in zip(pts[:-1],pts[1:]):
        dx,dz=bx-ax,bz-az;L2=dx*dx+dz*dz;L=np.sqrt(L2)
        t=cl(((px-ax)*dx+(pz-az)*dz)/L2);qx,qz=ax+t*dx,az+t*dz
        d=np.hypot(px-qx,pz-qz);m=d<best;best=np.where(m,d,best);along=np.where(m,acc+t*L,along);acc+=L
    return best,along

def noise(scale,amp,seed):
    r=np.random.default_rng(seed).standard_normal(X.shape)
    return gaussian_filter(r,scale/CELL)*amp*scale/CELL*0.9

# ---- landforms ----
H=np.zeros_like(X)
WX=X+noise(40,16,11);WZ=Z+noise(40,16,12)
def blob(cx,cz,rx,rz,amp,p=2):
    return amp*np.exp(-(((WX-cx)/rx)**2+((WZ-cz)/rz)**2)**(p/2)*1.0)
def ridge(pts,w,h0,h1):
    d,a=dist_poly(WX,WZ,pts);L=a.max() if a.max()>0 else 1
    L=sum(np.hypot(pts[i+1][0]-pts[i][0],pts[i+1][1]-pts[i][1]) for i in range(len(pts)-1))
    h=h0+(h1-h0)*cl(a/L)
    return h*np.exp(-(d/w)**2)
# backdrop massif and crown
H=np.maximum(H,sm(cl((-Z-95)/220))*34)                   # general ramp to the north
H=np.maximum(H,blob(0,-190,70,55,46,2.6)*0.9+ridge([(0,-190),(-30,-250),(-20,-300)],40,40,60)*0.5)                   # Crown massif
H=np.maximum(H,sm(cl((-Z-240)/60))*66)                  # North Ridge wall (wild, unbuildable)
H=np.maximum(H,ridge([(-35,-190),(-72,-135),(-100,-85),(-108,-42)],24,38,5))   # West Spur
H=np.maximum(H,ridge([(42,-195),(56,-145),(64,-100),(60,-58)],20,34,4))        # East Spur
H=np.maximum(H,ridge([(-205,-110),(-160,-160),(-135,-215),(-110,-290)],34,40,48))                # Quarry hills
H=np.maximum(H,np.minimum(blob(122,-95,46,40,16),13.5)+0*X) # Windmill plateau (clamped)
H=np.maximum(H,ridge([(120,-295),(140,-215),(175,-160),(210,-130)],38,44,24))                 # NE shoulder
# crown shelf: flatten top to 40 within r=24 of (0,-185)
dc=np.hypot(X-0,(Z+185)*1.0)
H=np.where(dc<26,40+0*H,np.where(dc<42,40+(H-40)*sm((dc-26)/16)+0,H))
H=np.minimum(H,np.where(dc<42,np.maximum(H,40) if False else 1e9,1e9))
# bowl: dish between the spurs, floor stays near 0
b=np.exp(-(((X-0)/70)**2+((Z+78)/46)**2)**1.5)
H=H*(1-0.97*b)
# scholars' plateau on the west spur top (y 22), seer terrace on east spur flank (y 12)
for (cx,cz,rx,rz,yy) in [(-70,-135,22,16,22),(66,-112,14,18,12),(-120,-100,18,16,9)]:
    e=np.exp(-(((WX-cx)/rx)**6+((WZ-cz)/rz)**6))
    H=H*(1-e)+yy*e
# partial terracing: ledges on the flanks, only where a noise mask says so
mask=sm(cl((gaussian_filter(rng.standard_normal(X.shape),12)*30)-0.15))
step=6.0;t=H/step;ter=(np.floor(t)+sm(cl((t-np.floor(t)-.35)/.3)))*step
H=H*(1-mask*0.6)+ter*mask*0.6
# low-town rolling
H=H+noise(12,0.9,1)*sm(cl((-Z+10)/40))+noise(5,0.25,2)
H=H+noise(30,1.6,3)*sm(cl((-Z-60)/60))
# gorge (Murmur): spring -> south-west bend -> Swallow (sinkhole)
RIVER=[(84,-222),(88,-185),(90,-150),(86,-118),(78,-92),(66,-66),(50,-46),(34,-32),(22,-24)]
d,a=dist_poly(X,Z,RIVER);Lr=sum(np.hypot(RIVER[i+1][0]-RIVER[i][0],RIVER[i+1][1]-RIVER[i][1]) for i in range(len(RIVER)-1))
depth=np.where(a<0.45*Lr,12,12*(1-sm(cl((a-0.45*Lr)/(0.5*Lr)))*0.88))*sm(cl(a/50))
w=5+4*sm(cl(a/(0.4*Lr)))
H=H-depth*np.exp(-(d/w)**3)
H=np.where(d<2.2,np.minimum(H,np.where(a>0.5*Lr,-1.3,H)),H)
# shelf: flat sea terrace and cliff
shelf=sm(cl((-Z+8)/14))              # 0 on shelf (z>=8 .. -6)
H=H*sm(cl((-Z-34)/46))*0+np.where(Z>-34,H*sm(cl((-Z-34+0)/46)),H)
cliff=1-sm(cl((Z-(8+3*np.sin(X/23)+2*np.sin(X/7)))/2.5))
H=H*cliff+(-14)*(1-cliff)
H=np.maximum(H,np.where(Z<6,-1.3*(d<2.2)*(a>0.5*Lr)+0,H)) if False else H
# plaza dish: flat at 0 inside r 27 around (0,-66)
dp=np.hypot(X,Z+66);H=np.where((dp<30)&(Z>-110),H*sm(cl((dp-24)/14)),H)
H=np.where((dp<24)&(Z>-110),-0.0,H)
np.save(OUT+'heights.npy',H.astype(np.float32))

# ---- stats ----
gy,gx=np.gradient(H,CELL);slope=np.hypot(gx,gy)  # rise/run
land=(H>-5)
def pct(m):return 100*m.sum()/land.sum()
stats={'cells':list(H.shape),'verts':int(H.size),'max_h':float(H.max()),
 'flat_lt8':pct(land&(slope<.08)),'gentle_8_25':pct(land&(slope>=.08)&(slope<.25)),
 'steep_25_45':pct(land&(slope>=.25)&(slope<.45)),'cliff_gt45':pct(land&(slope>=.45))}
print(json.dumps(stats,indent=1))
json.dump(stats,open(OUT+'stats.json','w'))

# ---- districts (polygons in world coords) ----
D={
 'Bazaar Ring':([( -62,-100),(62,-100),(62,-30),(-62,-30)],'#e0a54a'),
 'Shelf Row':([(-170,-30),(170,-30),(170,4),(-170,4)],'#6fb7c9'),
 'West Spur: Scholars':([(-100,-168),(-48,-168),(-60,-110),(-104,-100)],'#9a82d8'),
 'East Spur: Seers':([(40,-190),(76,-190),(74,-96),(48,-100)],'#58c2a4'),
 'Crown Court':([(-34,-220),(34,-220),(34,-160),(-34,-160)],'#e7d27a'),
 'Hillside Homes (stacked)':([(-56,-160),(-34,-160),(-30,-100),(-60,-104)],'#d98a6a'),
 'Hillside Homes E':([(34,-160),(46,-160),(50,-100),(34,-100)],'#d98a6a'),
 'Gorge Rim':([(70,-190),(104,-190),(98,-70),(66,-70)],'#6f8fe0'),
 'Cypress Hollow (timber)':([(-135,-100),(-85,-100),(-90,-30),(-140,-40)],'#5c9a5a'),
 'Quarry':([(-170,-200),(-110,-200),(-108,-120),(-170,-120)],'#8d8aa0'),
 'East Meadow (farms)':([(88,-62),(170,-62),(170,-10),(88,-10)],'#b7c75a'),
 'Windmill Plateau':([(100,-120),(150,-120),(150,-70),(100,-70)],'#cfc08f'),
}
def hill(ax,title,overlay=True,paths=True,fs=7):
    ls=LightSource(azdeg=315,altdeg=38)
    from matplotlib.colors import LinearSegmentedColormap as LC
    cm=LC.from_list('o',[(0,'#2d5f8a'),(.128,'#3f78a8'),(.1285,'#a9b98a'),(.2,'#8fae6e'),(.45,'#b9b58a'),(.7,'#8f8576'),(1,'#d9d6d0')])
    v=(np.clip(H,-14,70)+14)/84.0
    rgb=ls.shade(np.clip(H,-14,70),cmap=cm,blend_mode='soft',vert_exag=2.6,dx=CELL,dy=CELL,vmin=-14,vmax=70)
    ax.imshow(rgb,extent=[X0,X1,Z0,Z1],origin='lower',interpolation='bilinear')
    ax.contour(X,Z,H,levels=np.arange(6,70,6),colors='k',linewidths=.3,alpha=.35)
    ax.set_aspect('equal');ax.set_xlim(X0,X1);ax.set_ylim(Z0,Z1)
    ax.set_title(title,fontsize=11);ax.set_xticks(range(-200,201,50));ax.set_yticks(range(-300,21,50));ax.tick_params(labelsize=6)
    ax.text(0,14,'SEA  (south)',ha='center',color='w',fontsize=7)
    return ax
RIVER_PTS=np.array(RIVER)
def draw_common(ax,names=True):
    ax.plot(RIVER_PTS[:,0],RIVER_PTS[:,1],color='#3aa7ff',lw=2.2)
    ax.plot(*RIVER_PTS[0],'o',color='#3aa7ff');ax.text(84,-232,'Murmur spring',fontsize=6,color='w',ha='center')
    ax.plot(22,-24,'v',color='k');ax.text(22,-17,'the Swallow',fontsize=6,color='k',ha='center')
    ax.add_patch(Circle((0,-66),26,fc='#c9bfa8',ec='#1b2250',lw=1.5,alpha=.9));ax.text(0,-66,'Bazaar',fontsize=6,ha='center',va='center')
    for nm,(x,z) in {'House':(9,-12),'Quarry':(-128,-150),"Mason's yard":(-46,-30),'Sawpit':(-112,-58),'Mill':(112,-82),'Bakery':(30,-42),'Crown tower':(0,-185)}.items():
        ax.plot(x,z,'s',color='#222',ms=3);ax.text(x+3,z+2,nm,fontsize=5.5,color='k',bbox=dict(fc='w',alpha=.6,pad=.4,lw=0))
    for nm,(x,z) in {'Deep Roar cave':(-88,-7),'Murmur cave':(2,-7),'Hollow of Echoes':(-92,-95),'Lantern Niche':(90,-130),'Starfall Grotto':(12,-168)}.items():
        ax.plot(x,z,'*',color='#ffd84a',ms=7,mec='k',mew=.4);ax.text(x+3,z-6,nm,fontsize=5.5,color='w',bbox=dict(fc='k',alpha=.45,pad=.4,lw=0))

# ---- fig 1: terrain + landforms ----
fig,ax=plt.subplots(figsize=(11,8.6));hill(ax,'1. Proposed terrain: landforms, river, caves (north is up the hill, sea at the bottom)')
draw_common(ax)
for nm,(x,z) in {'CROWN':(0,-215),'North Ridge (wild)':(-60,-270),'West Spur':(-90,-150),'East Spur':(55,-150),'Murmur Gorge':(112,-160),'Quarry hills':(-150,-185),'Great Bowl':(0,-95),'Sea Terrace (shelf)':(-100,-8),'Windmill Plateau':(128,-100),'Cypress Hollow':(-118,-72),'East Meadow':(135,-30)}.items():
    ax.text(x,z,nm,fontsize=8,ha='center',color='w',weight='bold',path_effects=[__import__('matplotlib.patheffects',fromlist=['x']).withStroke(linewidth=2,foreground='k')])
plt.tight_layout();plt.savefig(OUT+'01-terrain.png',dpi=130);plt.close()

# ---- fig 2: districts + growth ----
fig,ax=plt.subplots(figsize=(11,8.6));hill(ax,'2. Districts: what clusters where')
for nm,(pts,c) in D.items():
    ax.add_patch(Polygon(pts,fc=c,ec='k',lw=.8,alpha=.45));cx=np.mean([p[0] for p in pts]);cz=np.mean([p[1] for p in pts])
    ax.text(cx,cz,nm,fontsize=6.5,ha='center',va='center',weight='bold')
draw_common(ax)
# seed footpaths
P={'Axis stair':[(0,-30),(0,-92),(0,-160)],'Spur road W':[(-26,-66),(-70,-80),(-84,-110),(-66,-140)],'Spur road E':[(26,-66),(48,-80),(56,-110),(48,-150)],
 'Promenade':[(-165,-6),(0,-6),(165,-6)],'Quarry road':[(-46,-30),(-100,-60),(-125,-110),(-128,-150)],'Field road':[(30,-6),(88,-30),(112,-40)],'Switchback':[(-34,-160),(-52,-140),(-36,-125),(-56,-112)]}
for k,p in P.items():
    p=np.array(p);ax.plot(p[:,0],p[:,1],'--',color='w',lw=1,alpha=.9)
# bridges
for (x,z) in [(78,-92),(88,-140),(50,-46)]:
    ax.plot([x-9,x+9],[z,z],color='#5a3b1e',lw=3);
ax.text(95,-92,'bridges',fontsize=6,color='w')
plt.tight_layout();plt.savefig(OUT+'02-districts.png',dpi=130);plt.close()

# ---- fig 3: view corridors ----
fig,ax=plt.subplots(figsize=(11,8.6));hill(ax,'3. View corridors (soft height caps) and skyline rules')
draw_common(ax)
def cone(x,z,ang,spread,r,c,lab):
    ax.add_patch(Wedge((x,z),r,ang-spread,ang+spread,fc=c,alpha=.28,ec=c));ax.text(x+r*.6*np.cos(np.radians(ang)),z+r*.6*np.sin(np.radians(ang)),lab,fontsize=6.5,ha='center',color='k',bbox=dict(fc='w',alpha=.7,pad=.5,lw=0))
cone(0,8,90,7,230,'#ffe066','V1 Sea approach to Crown tower')       # looking north (+z up in plot is +z)
cone(0,-66,90,10,150,'#ff9ecb','V2 Bazaar to Crown')
cone(20,-18,64,9,130,'#8be9ff','V3 Gorge vista from the Swallow bridge')
cone(-70,-135,-20,18,150,'#c3a6ff','V4 Scholars west to sunset sea')
cone(66,-112,200,14,120,'#9effa0','V5 Seers look down the gorge')
ax.set_title('3. View corridors (north is +up; wedges are sight lines)')
plt.tight_layout();plt.savefig(OUT+'03-views.png',dpi=130);plt.close()

# ---- fig 4: sections ----
def section(ax,pts_x,pts_z,title,xlab):
    xx=np.array(pts_x,float);zz=np.array(pts_z,float)
    h=map_coordinates(H,[(zz-Z0)/CELL,(xx-X0)/CELL],order=1)
    s=np.concatenate([[0],np.cumsum(np.hypot(np.diff(xx),np.diff(zz)))])
    ax.fill_between(s,-20,h,color='#8b8a78');ax.plot(s,h,'k',lw=.8);ax.set_title(title,fontsize=9);ax.set_xlabel(xlab,fontsize=7);ax.set_ylabel('height (m)',fontsize=7);ax.tick_params(labelsize=6)
    return s,h
fig,axs=plt.subplots(3,1,figsize=(11,9))
s,h=section(axs[0],[0]*161,list(np.linspace(14,-300,161)),'A. North-south along the axis (x=0): sea cliff, shelf, bazaar, Great Bowl, Crown, North Ridge','metres from sea edge')
axs[0].annotate('Crown tower',(s[np.argmin(abs(zz:=np.linspace(14,-300,161)+185))],41),(215,60),fontsize=7,arrowprops=dict(arrowstyle='->'));axs[0].axvspan(14+0,14+46,color='#c9bfa8',alpha=.6);axs[0].text(20,5,'plaza',fontsize=6)
s,h=section(axs[1],list(np.linspace(-200,200,201)),[-100]*201,'B. West-east at z=-100: Quarry hills, West Spur, Bowl, East Spur, Murmur Gorge, Windmill Plateau','metres from west edge')
s,h=section(axs[2],list(np.linspace(-200,200,201)),[-150]*201,'C. West-east at z=-150: spurs shoulder the valley; gorge cut 10 to 12 m deep','metres from west edge')
plt.tight_layout();plt.savefig(OUT+'04-sections.png',dpi=130);plt.close()

# ---- fig 5: old vs new (slope classes) ----
fig,ax=plt.subplots(figsize=(11,8.6));hill(ax,'5. Buildability: green < 8 % slope, yellow 8 to 25 % (terraced pad), orange 25 to 45 % (cut and fill), red > 45 % (cliff)')
cls=np.zeros(H.shape);cls[slope>=.08]=1;cls[slope>=.25]=2;cls[slope>=.45]=3
rgba=np.zeros(H.shape+(4,));cols=[(.2,.8,.3,.55),(.95,.9,.2,.55),(.95,.55,.1,.6),(.85,.1,.1,.6)]
for k in range(4):rgba[cls==k]=cols[k]
rgba[H<-3]=0
ax.imshow(rgba,extent=[X0,X1,Z0,Z1],origin='lower',interpolation='nearest')
plt.tight_layout();plt.savefig(OUT+'05-buildability.png',dpi=130);plt.close()

# ---- fig 6: aqueduct network top-down ----
fig,ax=plt.subplots(figsize=(11,8.6));hill(ax,'6. Second layer: aqueduct trunks and arched walkways (long-term growth, stage 3 to 5)')
draw_common(ax)
trunk=[(88,-150),(70,-132),(40,-112),(10,-100),(-14,-98),(-40,-96)]       # Trunk A: gorge intake, along the base of the East Spur into the Bowl
arms={'Arm to Bazaar':[(10,-100),(8,-90),(5,-80)],'Arm to Shelf Row':[(40,-112),(52,-80),(50,-48),(40,-26),(30,-8)],
 'Arm to Scholars (W Spur)':[(-40,-96),(-62,-110),(-72,-128)],'Trunk B from Starfall spring (high water, flows DOWN to Crown)':[(-14,-98),(-14,-130),(-6,-158)],
 'Arm to Cypress Hollow':[(-40,-96),(-70,-84),(-100,-70)]}
def line(p,c,lw,ls='-'):p=np.array(p);ax.plot(p[:,0],p[:,1],ls,color=c,lw=lw,solid_capstyle='round')
line(trunk,'#f5f0e0',5);line(trunk,'#6a4a2a',2.5)
for k,p in arms.items():
    line(p,'#f5f0e0',3.5);line(p,'#8a6a3a',1.8)
    ax.text(p[-1][0]+2,p[-1][1],k,fontsize=6,bbox=dict(fc='w',alpha=.75,pad=.5,lw=0))
ax.text(40,-118,'Trunk A (Murmur weir, level run, arches grow taller toward town)',fontsize=7,weight='bold',bbox=dict(fc='w',alpha=.8,pad=.8,lw=0))
# arch rows as dots along trunk
for p in [trunk]+list(arms.values()):
    p=np.array(p,float);L=np.hypot(*(p[1:]-p[:-1]).T).cumsum();pts=np.linspace(0,L[-1],int(L[-1]//9))
    for t in pts:
        i=np.searchsorted(L,t);i=min(i,len(p)-2);a=p[i];b=p[i+1];f=(t-(L[i-1] if i>0 else 0))/np.hypot(*(b-a));q=a+(b-a)*min(f,1);ax.plot(*q,'s',color='#4a3320',ms=2.2)
# walkway ring
th=np.linspace(0,2*np.pi,100);ax.plot(32*np.cos(th),-66+32*np.sin(th),color='#c79a4b',lw=2,ls=':');ax.text(0,-101+0,'raised Ring Walk (stage 4)',fontsize=6,ha='center',bbox=dict(fc='w',alpha=.7,pad=.4,lw=0))
plt.tight_layout();plt.savefig(OUT+'06-aqueducts.png',dpi=130);plt.close()

# ---- fig 7: stages (schematic side views) ----
fig,axs=plt.subplots(5,1,figsize=(11,11),sharex=True)
xs_=np.linspace(0,200,400);ground=np.where(xs_<80,0,np.where(xs_<130,(xs_-80)*0.35,17.5+(xs_-130)*0.12))
titles=['Stage 0: footpaths and houses on the ground (day 1 to about 60)','Stage 1: first aqueduct, a single low arcade carrying water to the Bazaar (about day 60 to 120)','Stage 2: branch arms, bridges and cisterns; arches double as covered walks (about day 120 to 200)','Stage 3: second deck: market galleries and stair towers on the arches (about day 200 to 320)','Stage 4: scaffolding city: stacked decks, homes on spans, lifts and rope bridges (day 320 onward)']
for i,a in enumerate(axs):
    a.fill_between(xs_,-4,ground,color='#8f8576');a.set_ylim(-4,60);a.set_xlim(0,200);a.set_title(titles[i],fontsize=8,loc='left');a.set_yticks([]);a.tick_params(labelsize=6)
    # ground buildings
    for x in range(8,78,9):
        h=6+(x*7)%6;a.add_patch(plt.Rectangle((x,0),6,h,fc='#cfc6b0',ec='k',lw=.4))
    for x in range(88,128,10):
        y=(x-80)*0.35;a.add_patch(plt.Rectangle((x,y),6,7,fc='#d9b99a',ec='k',lw=.4))
    a.add_patch(plt.Circle((180,38),9,fc='none',ec='#c79a4b'))
def arcade(a,x0,x1,y,h,w=8,c='#6a4a2a',deck=True):
    for x in np.arange(x0,x1,w):
        t=np.linspace(0,np.pi,20);a.plot(x+w/2+(w/2)*np.cos(t)*0.9,y+h*0.6*np.sin(t)+0.0,color=c,lw=1);a.plot([x,x],[y,y+h*.2],color=c,lw=1.2)
    if deck:a.add_patch(plt.Rectangle((x0,y+h*.75),x1-x0,h*.25,fc=c,ec='k',lw=.3))
for i in range(1,5):
    arcade(axs[i],10,128,0,9 if i<3 else 9)         # base arcade
    axs[i].plot([10,128],[11,11],color='#3aa7ff',lw=2)   # water channel
for i in range(2,5):
    for x in [30,60,100]:axs[i].add_patch(plt.Rectangle((x,9),4,7+(x%5),fc='#e8d9a0',ec='k',lw=.4))   # cisterns/stair towers
for i in range(3,5):
    arcade(axs[i],14,124,12,9)   # second tier
    for x in range(16,120,12):axs[i].add_patch(plt.Rectangle((x,20),9,6,fc='#e0a54a',ec='k',lw=.4))  # market galleries
axs[3].text(70,28,'market galleries',fontsize=6,ha='center')
for x in range(12,124,17):axs[4].add_patch(plt.Rectangle((x,27),7,9+(x%4),fc='#d98a6a',ec='k',lw=.4))  # homes on decks
arcade(axs[4],20,110,32,9);axs[4].plot([128,182],[34,38],color='#5a3b1e',lw=1.5,ls='--');axs[4].text(155,42,'rope bridge to the crown',fontsize=6,ha='center')
for x in (36,92):axs[4].plot([x,x],[0,42],color='#4a3320',lw=3);axs[4].text(x+2,44,'stair/lift tower',fontsize=6)
axs[4].set_xlabel('schematic, not to scale; the same few streets keep their sunlit gaps (see light rules)',fontsize=7)
plt.tight_layout();plt.savefig(OUT+'07-second-layer-stages.png',dpi=130);plt.close()
