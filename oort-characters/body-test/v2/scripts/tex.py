# procedural decal textures (RGBA), u = left-right, v = bottom-top, 512 px
import numpy as np
from PIL import Image, ImageFilter
N=512
u,v=np.meshgrid(np.linspace(-1,1,N),np.linspace(1,-1,N))  # image row 0 = top (v=+1)
def save(rgb,a,name,blur=1.2):
    img=np.dstack([np.clip(rgb,0,1),np.clip(a,0,1)[...,None]])
    im=Image.fromarray((img*255).astype(np.uint8),'RGBA')
    if blur: im=im.filter(ImageFilter.GaussianBlur(blur))
    im.save(f'/tmp/claude-0/w/tex/{name}.png')
def ell(cu,cv,ru,rv): return ((u-cu)/ru)**2+((v-cv)/rv)**2
def sm(e,w=0.06): return np.clip((1-e)/w,0,1)
def col(c): return np.array(c,float)[None,None,:]*np.ones((N,N,1))
import os; os.makedirs('/tmp/claude-0/w/tex',exist_ok=True)

# ---- anime eye (left eye as seen from the front: u=-1 is toward the nose) ----
shape=ell(0,0,0.97,0.97); top=v>(0.62+0.18*u*0.0-0.25*u**2)
A=sm(shape,0.04)
rgb=col((0.98,0.96,0.97))
iris=ell(0.03,-0.06,0.66,0.86)
grad=np.clip((0.75-v)/1.5,0,1)[...,None]
irc=col((0.22,0.08,0.32))*(1-grad)+col((0.86,0.48,0.92))*grad
ring=np.clip((iris-0.72)/0.28,0,1)[...,None]
irc=irc*(1-ring*0.55)
m=sm(iris,0.05)[...,None]; rgb=rgb*(1-m)+irc*m
pu=sm(ell(0.03,0.0,0.26,0.4),0.08)[...,None]; rgb=rgb*(1-pu)+col((0.12,0.03,0.16))*pu
# sparkle band in lower iris
sp=sm(ell(0.05,-0.55,0.45,0.14),0.3)[...,None]*m; rgb=rgb+col((0.35,0.25,0.35))*sp
h1=sm(ell(-0.32,0.36,0.2,0.2),0.15)[...,None]; h2=sm(ell(0.33,-0.38,0.09,0.09),0.2)[...,None]
rgb=rgb*(1-h1)+h1; rgb=rgb*(1-h2)+h2
# upper lash line: thick dark band hugging the top, flicking out at the outer corner (u>0)
lash=(v>0.58-0.12*u-0.25*u**2)&(shape<1.08)
lash|=(ell(0.85,0.55,0.25,0.12)<1)
L=lash.astype(float)
rgb=rgb*(1-L[...,None])+col((0.1,0.05,0.08))*L[...,None]
A=np.maximum(A,L*sm(ell(0.1,0.2,1.05,1.0),0.05))
A=np.maximum(A,(ell(0.85,0.55,0.25,0.12)<1).astype(float))
save(rgb,A,'eye_anime')

# ---- chunky eye: plain dark oval + one highlight ----
A=sm(ell(0,0,0.8,1.0),0.03); rgb=col((0.12,0.08,0.14))
h=sm(ell(-0.25,0.35,0.22,0.22),0.1)[...,None]; rgb=rgb*(1-h)+h
save(rgb,A,'eye_chunky',0.6)

# ---- painterly iris on the eyeball front (u,v over the front hemisphere) ----
r=np.sqrt(u**2+v**2); A=np.ones_like(u)
rgb=col((0.93,0.9,0.88))*(1-0.25*np.clip(r-0.5,0,1)[...,None])
ir=sm(((u/0.46)**2+(v/0.46)**2),0.06)[...,None]
ang=np.arctan2(v,u); fib=0.85+0.15*np.sin(ang*40)[...,None]*np.sin(ang*13)[...,None]
irc=(col((0.42,0.24,0.5))*(1-np.clip(r/0.46,0,1)[...,None])+col((0.2,0.1,0.28))*np.clip(r/0.46,0,1)[...,None])*fib
rgb=rgb*(1-ir)+irc*ir
pu=sm(((u/0.17)**2+(v/0.17)**2),0.1)[...,None]; rgb=rgb*(1-pu)+col((0.03,0.02,0.03))*pu
h=sm(ell(-0.15,0.18,0.08,0.08),0.2)[...,None]; rgb=rgb*(1-h)+h
save(rgb,A,'eye_paint',0.8)

# ---- brows ----
A=sm(ell(0,0,1,0.55),0.2)*np.clip((u+1.0)/0.3,0,1); A*=np.clip(1-((u+0.1)**2)*0.0,0,1)
save(col((0.5,0.22,0.35)),A*(0.95-0.4*np.clip(u,0,1)),'brow_anime')
save(col((0.36,0.18,0.24)),A*0.85,'brow_paint')
save(col((0.3,0.15,0.22)),(np.abs(u)<0.9)&(np.abs(v)<0.45),'brow_chunky',0.5)
# ---- mouths ----
A=sm(ell(0,0,1,0.4),0.2); save(col((0.55,0.2,0.25)),A*0.85,'mouth_anime')
A=sm(ell(0,0,1,0.5),0.2); save(col((0.35,0.15,0.18)),A,'mouth_chunky',0.5)
# ---- lash line for painterly (thin dark arc) ----
A=((np.abs(v-0.35*(1-u**2))<0.18)&(np.abs(u)<0.98)).astype(float)
save(col((0.12,0.06,0.08)),A,'lash_paint',1.5)
print('ok')
