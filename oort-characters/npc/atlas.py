# Builds the shared NPC atlas: every base texture + face detail overlays + iris/brow variants + garment pattern masks.
# Output: npc-atlas.json {w,h,img (webp data url), t:{name:[x,y,w,h]}}  Deterministic (seeded).
import numpy as np, json, base64, io, math, random
from PIL import Image, ImageDraw, ImageFilter
R=random.Random(20261126)
TEX='tex/'
tiles={}  # name -> RGBA uint8 array
def load(k,n): return np.asarray(Image.open(f'{TEX}{k}_{n}.png').convert('RGBA')).copy()
# ---- faces: hair region recoloured to grey, alpha = skin (1) vs painted hair (0)
FACE_LM={}
for k in 'ABC':
    a=load(k,'Face').astype(np.float32)/255;rgb=a[...,:3]
    L=rgb[...,0]*.3+rgb[...,1]*.59+rgb[...,2]*.11;H,W=L.shape;yy,xx=np.mgrid[0:H,0:W]/np.array([H,W])[:,None,None]
    skinL=np.median(L[int(H*.7):int(H*.8),int(W*.4):int(W*.6)])
    m=np.clip((skinL*.72-L)/(skinL*.25),0,1)
    if k=='B': m=np.maximum(m,np.clip((rgb[...,2]-rgb[...,0]+.02)/.08,0,1))
    corner=(yy<.2)&((xx<.24)|(xx>.76))
    gate=(yy<.66)&~((yy>.38)&(xx>.2)&(xx<.8))
    m=np.where(corner,np.clip((skinL*.42-L)/(skinL*.12),0,1),m)
    m=np.asarray(Image.fromarray((m*gate*255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(1.2))).astype(np.float32)/255
    hp=L[m>.5];p=np.median(hp)/.84 if hp.size else 1
    g=np.clip(L*(.93/max(p,1e-3)),0,1)
    # under the hair, fill in clean skin so a bald or light-haired head does not show dark paint
    sk=np.median(rgb[int(H*.7):int(H*.8),int(W*.4):int(W*.6)],axis=(0,1))
    out=rgb*(1-m[...,None])+ (g[...,None]*np.ones(3))*m[...,None]
    A=np.zeros((H,W,4),np.float32);A[...,:3]=out;A[...,3]=1-m
    tiles[f'Face{k}']=(A*255+.5).astype(np.uint8)
    FACE_LM[k]=dict(skin=list((sk*255).astype(int)))
# ---- face detail overlay (256): R wrinkles, G freckles+blush, B stubble, A 255-scar ; drawn on the shared VRoid face template
def detail():
    S=1024;img=Image.new('RGBA',(S,S),(0,0,0,255));d=ImageDraw.Draw(img)
    P=lambda u,v:(u*S,v*S)
    def stroke(ch,pts,w,val=255):
        col=[0,0,0,255];col[ch]=val
        lay=Image.new('L',(S,S),0);dl=ImageDraw.Draw(lay);dl.line([P(*q) for q in pts],fill=val,width=int(w*S),joint='curve')
        return lay
    R_=Image.new('L',(S,S),0);G_=Image.new('L',(S,S),0);B_=Image.new('L',(S,S),0);A_=Image.new('L',(S,S),0)
    dr=ImageDraw.Draw(R_);dg=ImageDraw.Draw(G_);db=ImageDraw.Draw(B_);da=ImageDraw.Draw(A_)
    ey=.565;ex=(.345,.655);my=.752;ny=.672
    for s in(-1,1):
        cx=.5+s*.155
        # crow's feet
        for i,a in enumerate((-.35,0,.35)):
            x0=cx+s*.1;dr.line([P(x0,ey+a*.02),P(x0+s*.05,ey+a*.06)],fill=200,width=5)
        # under-eye bags
        dr.arc([P(cx-.07,ey-.02),P(cx+.07,ey+.07)],20,160,fill=170,width=5)
        # nasolabial folds
        dr.line([P(.5+s*.06,ny-.01),P(.5+s*.085,ny+.04),P(.5+s*.075,my+.01)],fill=230,width=7,joint='curve')
        # marionette lines
        dr.line([P(.5+s*.07,my+.02),P(.5+s*.08,my+.075)],fill=150,width=5)
        # freckles over cheeks and nose
        for i in range(55):
            u=.5+s*(.03+R.random()*.17);v=ny-.06+R.random()*.08+abs(u-.5)*.1
            r=2+R.random()*3.5;dg.ellipse([u*S-r,v*S-r,u*S+r,v*S+r],fill=int(160+R.random()*95))
    # forehead lines (often under fringe, still shows on bald and swept heads)
    for i in range(3):dr.arc([P(.36,.36+i*.03),P(.64,.46+i*.03)],200,340,fill=150,width=4)
    # brow furrow
    for s in(-1,1):dr.line([P(.5+s*.025,ey-.075),P(.5+s*.03,ey-.04)],fill=170,width=4)
    # stubble: jaw, chin, upper lip; soft edge, speckled
    st=Image.new('L',(S,S),0);ds=ImageDraw.Draw(st)
    ds.ellipse([P(.18,.55),P(.82,.98)],fill=255)
    ds.ellipse([P(.27,.4),P(.73,.735)],fill=0)  # keep cheeks clean
    ds.ellipse([P(.44,.735),P(.56,.775)],fill=0) # lips
    st=st.filter(ImageFilter.GaussianBlur(22))
    n=np.asarray(st).astype(np.float32)/255
    noise=np.random.RandomState(7).rand(S,S)
    n=n*(.55+.45*(noise>.45))
    B_=Image.fromarray((np.clip(n,0,1)*255).astype(np.uint8))
    # scars: a cheek slash and a brow nick (A channel)
    da.line([P(.66,.6),P(.74,.69)],fill=255,width=6);da.line([P(.33,.49),P(.35,.53)],fill=255,width=5)
    R_=R_.filter(ImageFilter.GaussianBlur(3));G_=G_.filter(ImageFilter.GaussianBlur(1.2));A_=A_.filter(ImageFilter.GaussianBlur(1.5))
    out=Image.merge('RGBA',(R_,G_,B_,Image.eval(A_,lambda v:255-v))).resize((256,256),Image.LANCZOS)
    return np.asarray(out).copy()
tiles['Detail']=detail()
# ---- copy base tiles
for k in 'ABC':
    for n in ['Mouth','EyeWhite','Iris','Eyeline','Brow','Eyelash','Highlight']: tiles[f'{n}{k}']=load(k,n)
for k,ns in (('A',[1,2,3,4]),('B',[1,2,3,5]),('C',[1])):
    for i in ns: tiles[f'Hair{i}{k}']=load(k,f'Hair{i}')
# ---- extra iris styles on the shared template (two irises at u .1-.4 and .6-.9, v .17-.81)
def iris(style):
    S=4;W,H=256*S,128*S;img=Image.new('RGBA',(W,H),(0,0,0,0));d=ImageDraw.Draw(img)
    for cu in(.25,.75):
        cx,cy,rx,ry=cu*W,.49*H,.15*W,.32*H
        steps=40
        for i in range(steps):
            t=i/steps;g=int(60+150*t**1.4) if style!='cloud' else int(170+70*t)
            d.ellipse([cx-rx*(1-t*.5),cy-ry*(1-t*.5)+ry*.15*t,cx+rx*(1-t*.5),cy+ry*(1-t*.5)+ry*.15*t],fill=(g,g,g,255))
        d.ellipse([cx-rx,cy-ry,cx+rx,cy+ry],outline=(30,30,30,255),width=3*S)
        if style=='ring':
            for a in range(0,360,12):
                r=math.radians(a);d.line([cx+math.cos(r)*rx*.35,cy+math.sin(r)*ry*.35,cx+math.cos(r)*rx*.8,cy+math.sin(r)*ry*.8],fill=(235,235,235,255),width=S)
            d.ellipse([cx-rx*.32,cy-ry*.32,cx+rx*.32,cy+ry*.32],fill=(25,25,25,255))
        elif style=='slit':
            d.ellipse([cx-rx*.12,cy-ry*.7,cx+rx*.12,cy+ry*.7],fill=(20,20,20,255))
        elif style=='cloud':
            d.ellipse([cx-rx*.2,cy-ry*.2,cx+rx*.2,cy+ry*.2],fill=(205,205,205,255))
        else:
            d.ellipse([cx-rx*.36,cy-ry*.3,cx+rx*.36,cy+ry*.3],fill=(28,28,28,255))
        d.ellipse([cx-rx*.62,cy-ry*.72,cx-rx*.18,cy-ry*.28],fill=(255,255,255,255))
        d.ellipse([cx+rx*.2,cy+ry*.3,cx+rx*.42,cy+ry*.52],fill=(255,255,255,230))
    return np.asarray(img.resize((256,128),Image.LANCZOS)).copy()
for s in('soft','ring','slit','cloud'): tiles[f'Iris_{s}']=iris(s)
# ---- extra brows on the brow template (A's brows sit at u~.08-.42 and .58-.92, v~.55-.75 of 512x128)
def brow(kind):
    src=load('C','Brow') if kind in('thick','bushy') else load('A','Brow')
    a=src.astype(np.float32)
    if kind=='bushy':
        img=Image.fromarray(src);al=img.split()[3].filter(ImageFilter.MaxFilter(5)).filter(ImageFilter.GaussianBlur(1))
        img.putalpha(al);a=np.asarray(img).astype(np.float32)
        nz=np.random.RandomState(3).rand(*a.shape[:2]);a[...,3]*=(.7+.3*nz)
    if kind=='thick':
        img=Image.fromarray(src);al=img.split()[3].filter(ImageFilter.MaxFilter(3));img.putalpha(al);a=np.asarray(img).astype(np.float32)
    a[...,:3]=np.maximum(a[...,:3],0);return np.clip(a,0,255).astype(np.uint8)
tiles['Brow_thick']=brow('thick');tiles['Brow_bushy']=brow('bushy')
# ---- garment pattern masks (256): R = accent 1, G = accent 2 (trim, glyphs, brass), B = cloth shading (128 neutral)
PS=192;SS=4
def pat(draw_r=None,draw_g=None,weave=1.):
    W=PS*SS;r=Image.new('L',(W,W),0);g=Image.new('L',(W,W),0)
    if draw_r:draw_r(ImageDraw.Draw(r),W)
    if draw_g:draw_g(ImageDraw.Draw(g),W)
    r=np.asarray(r.resize((PS,PS),Image.LANCZOS)).astype(np.float32);g=np.asarray(g.resize((PS,PS),Image.LANCZOS)).astype(np.float32)
    rs=np.random.RandomState(len(tiles))
    yy,xx=np.mgrid[0:PS,0:PS]
    weave_=(np.sin(xx*1.9)*np.sin(yy*1.9))*6+rs.randn(PS,PS)*5
    folds=np.zeros((PS,PS))
    for i in range(9):
        u=rs.rand();w=.02+rs.rand()*.04;folds+=np.exp(-((xx/PS-u+.5)%1-.5)**2/(w*w))*(yy/PS)**1.2*rs.uniform(-22,22)
    b=128+weave*weave_+folds
    out=np.zeros((PS,PS,4),np.uint8);out[...,0]=np.clip(r,0,255);out[...,1]=np.clip(g,0,255);out[...,2]=np.clip(b,0,255);out[...,3]=255
    return out
def _bz(p0,p1,p2,p3,n=16):
    return [tuple((1-t)**3*p0[i]+3*(1-t)**2*t*p1[i]+3*(1-t)*t*t*p2[i]+t**3*p3[i] for i in (0,1)) for t in np.linspace(0,1,n)]
def _qz(p0,p1,p2,n=12):
    return [tuple((1-t)**2*p0[i]+2*(1-t)*t*p1[i]+t*t*p2[i] for i in (0,1)) for t in np.linspace(0,1,n)]
def glyphs(d,W,v,h,n,lw):
    # the river motif of Oort (same shape as the in-game PT.glyph): paired curls with a drop between
    y=v*W;s=h*W
    for i in range(n):
        x=(i+.5)/n*W;dd=W/n*.36
        for k in(-1,1):
            pts=_bz((x+k*dd,y+s*.5),(x+k*dd,y-s*.35),(x+k*dd*.15,y-s*.3),(x+k*dd*.3,y+s*.12))+_bz((x+k*dd*.3,y+s*.12),(x+k*dd*.4,y+s*.4),(x+k*dd*.75,y+s*.3),(x+k*dd*.62,y+s*.02))
            d.line(pts,fill=255,width=lw,joint='curve')
        d.polygon(_qz((x,y-s*.5),(x+dd*.28,y+s*.1),(x,y+s*.2))+_qz((x,y+s*.2),(x-dd*.28,y+s*.1),(x,y-s*.5)),fill=255)
def hband(d,W,v0,v1):d.rectangle([0,v0*W,W,v1*W],fill=255)
def vstrip(d,W,u0,u1,v0=0,v1=1):
    for o in(-1,0,1):d.rectangle([(u0+o)*W,v0*W,(u1+o)*W,v1*W],fill=255)
def wedge(d,W,u,v0,v1,w0,w1):
    for o in(-1,0,1):d.polygon([((u+o-w0)*W,v0*W),((u+o+w0)*W,v0*W),((u+o+w1)*W,v1*W),((u+o-w1)*W,v1*W)],fill=255)
def wline(d,W,u,v0,v1,w0,w1,lw):
    for o in(-1,0,1):
        for k in(-1,1):d.line([((u+o+k*w0)*W,v0*W),((u+o+k*w1)*W,v1*W)],fill=255,width=lw)
L=SS*3
tiles['P_solid']=pat(weave=.5)
tiles['P_hem']=pat(lambda d,W:hband(d,W,.9,1),lambda d,W:(hband(d,W,.885,.9),hband(d,W,.975,1)))
tiles['P_hemGlyph']=pat(lambda d,W:hband(d,W,.8,1),lambda d,W:(hband(d,W,.79,.805),glyphs(d,W,.9,.09,10,L),hband(d,W,.98,1)))
tiles['P_robeFront']=pat(lambda d,W:(wedge(d,W,0,.12,1,.03,.075),hband(d,W,.93,1)),lambda d,W:(wline(d,W,0,.12,1,.03,.075,L),hband(d,W,.92,.935),glyphs(d,W,.965,.05,14,SS*2)))
tiles['P_robeOpen']=pat(lambda d,W:glyphs(d,W,.86,.1,8,L),lambda d,W:(vstrip(d,W,-.035,.035),hband(d,W,.95,1),hband(d,W,0,.02)))
tiles['P_cuff']=pat(lambda d,W:hband(d,W,.72,1),lambda d,W:(hband(d,W,.72,.75),hband(d,W,.96,1),glyphs(d,W,.86,.12,6,L)))
tiles['P_band']=pat(None,lambda d,W:(hband(d,W,0,.12),hband(d,W,.88,1)))
tiles['P_glyphBand']=pat(lambda d,W:glyphs(d,W,.5,.55,8,SS*4),lambda d,W:(hband(d,W,0,.1),hband(d,W,.9,1)))
def pocket(d,W):
    d.rectangle([W*.4,W*.45,W*.6,W*.62],fill=255);d.rectangle([-W*.1,W*.96,W*1.1,W],fill=255)
def stitches(d,W):
    for x0,y0,x1,y1 in [(.4,.45,.6,.62)]:
        for t in np.arange(0,1,.06):d.line([((x0+(x1-x0)*t)*W,y0*W-4*SS),((x0+(x1-x0)*(t+.03))*W,y0*W-4*SS)],fill=255,width=SS*2)
    hband(d,W,0,.03)
tiles['P_apron']=pat(pocket,stitches)
def patches(d,W):
    rr=random.Random(11)
    for i in range(9):
        x,y=rr.random(),.15+rr.random()*.75;w,h=.06+rr.random()*.08,.06+rr.random()*.1
        d.rectangle([x*W,y*W,(x+w)*W,(y+h)*W],fill=255)
def patchst(d,W):
    rr=random.Random(11)
    for i in range(9):
        x,y=rr.random(),.15+rr.random()*.75;w,h=.06+rr.random()*.08,.06+rr.random()*.1
        for t in np.arange(0,1,.12):
            d.line([((x+w*t)*W,y*W),((x+w*(t+.06))*W,y*W)],fill=255,width=SS*2);d.line([((x+w*t)*W,(y+h)*W),((x+w*(t+.06))*W,(y+h)*W)],fill=255,width=SS*2)
    hband(d,W,.97,1)
tiles['P_patches']=pat(patches,patchst)
def stripes(d,W):
    for i in range(14):d.rectangle([(i/14)*W,0,(i/14+.022)*W,W],fill=255)
tiles['P_stripes']=pat(stripes,lambda d,W:hband(d,W,.95,1))
def checks(d,W):
    for i in range(12):
        d.rectangle([(i/12)*W,0,(i/12+.03)*W,W],fill=200);d.rectangle([0,(i/12)*W,W,(i/12+.03)*W],fill=200)
tiles['P_checks']=pat(checks,lambda d,W:hband(d,W,.96,1))
def emblem(d,W):
    cx,cy=.5*W,.3*W;d.ellipse([cx-.12*W,cy-.07*W,cx+.12*W,cy+.07*W],outline=255,width=SS*5)
    d.ellipse([cx-.035*W,cy-.035*W,cx+.035*W,cy+.035*W],fill=255);d.arc([cx-.19*W,cy-.12*W,cx+.19*W,cy+.12*W],0,360,fill=255,width=SS*2)
    d.line([(cx+.04*W,cy-.03*W),(cx+.16*W,cy-.12*W)],fill=255,width=SS*4);hband(d,W,.95,1);hband(d,W,0,.025)
tiles['P_cloak']=pat(lambda d,W:hband(d,W,.88,.95),emblem)
def buttons(d,W):
    for i in range(7):
        y=(.12+i*.1)*W
        for o in(0,1):d.ellipse([(o-.012)*W,y-.012*W,(o+.012)*W,y+.012*W],fill=255)
    vstrip(d,W,-.006,.006);hband(d,W,.96,1);hband(d,W,0,.04)
tiles['P_coat']=pat(lambda d,W:(wedge(d,W,0,0,.3,.11,.02)),buttons)
tiles['P_hood']=pat(None,lambda d,W:(hband(d,W,0,.06),glyphs(d,W,.12,.06,10,SS*2)))
def rivets(d,W):
    for i in range(16):
        x=(i/16+.03)*W;d.ellipse([x-.01*W,.5*W-.025*W,x+.01*W,.5*W+.025*W],fill=255)
    d.rectangle([-.05*W,.1*W,.05*W,.9*W],fill=255);d.rectangle([.95*W,.1*W,1.05*W,.9*W],fill=255)
tiles['P_belt']=pat(None,rivets,weave=.4)
# leather/wood/metal grain tiles for props
def grain():
    out=pat(weave=0);rs=np.random.RandomState(5);yy,xx=np.mgrid[0:PS,0:PS]
    out[...,2]=np.clip(128+np.sin(xx*.25+np.sin(yy*.05)*3)*18+rs.randn(PS,PS)*6,0,255);return out
tiles['P_grain']=grain()
# ---- pack (shelf), 4 px padding with edge extrusion
# garment patterns sit in a fixed grid so the shader can repeat them around a garment
pats=[n for n in tiles if n.startswith('P_')];others=[n for n in tiles if not n.startswith('P_')]
AW=2048;PAD=4;PITCH=PS+2*PAD;PC=AW//PITCH;rects={};patidx={}
for i,n in enumerate(pats):
    cx,cy=i%PC,i//PC;rects[n]=(cx*PITCH+PAD,cy*PITCH+PAD,PS,PS);patidx[n]=i
prow=(len(pats)+PC-1)//PC
sky=[prow*PITCH if x<PC*PITCH else (prow-1)*PITCH if len(pats)%PC==0 else 0 for x in range(AW)]
for x in range(AW):
    col=x//PITCH
    sky[x]=(prow if col<len(pats)-(prow-1)*PC else prow-1)*PITCH if col<PC else 0
order=sorted(others,key=lambda n:-(tiles[n].shape[0]*tiles[n].shape[1]))
for n in order:
    t=tiles[n];h,w=t.shape[:2];W_=w+2*PAD;H_=h+2*PAD;best=None
    for x in range(0,AW-W_+1,4):
        y=max(sky[x:x+W_])
        if best is None or y<best[1]:best=(x,y)
    x,y=best;rects[n]=(int(x+PAD),int(y+PAD),int(w),int(h))
    for i in range(x,x+W_):sky[i]=y+H_
y=max(sky);rowh=0
AH=y+rowh;AH=1<<math.ceil(math.log2(AH))
print('atlas',AW,AH,'used',y+rowh)
atlas=np.zeros((AH,AW,4),np.uint8)
for n,t in tiles.items():
    X,Y,w,h=rects[n];p=np.pad(t,((PAD,PAD),(PAD,PAD),(0,0)),mode='edge');atlas[Y-PAD:Y+h+PAD,X-PAD:X+w+PAD]=p
im=Image.fromarray(atlas,'RGBA');im.save('atlas.png')
b=io.BytesIO();im.save(b,'WEBP',quality=88,method=6,alpha_quality=90)
print('webp',len(b.getvalue())//1024,'K')
json.dump({'w':AW,'h':AH,'t':rects,'pat':{'ps':PS,'pad':PAD,'pitch':PITCH,'cols':PC,'idx':patidx},'face':{k:{'skin':[int(c) for c in v['skin']]} for k,v in FACE_LM.items()},'img':'data:image/webp;base64,'+base64.b64encode(b.getvalue()).decode()},open('npc-atlas.json','w'),separators=(',',':'))
