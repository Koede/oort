import json,sys,numpy as np,matplotlib;matplotlib.use('Agg')
import matplotlib.pyplot as plt
from matplotlib.patches import Rectangle
fig,ax=plt.subplots(1,2,figsize=(15,7.2),dpi=100)
for a,(f,title) in zip(ax,[(sys.argv[1],'Before: no slide-down'),(sys.argv[2],'After: slide-down on steep slopes')]):
    d=json.load(open(f));W,H=d['W'],d['H'];h=np.array(d['height']).reshape(H,W);w=np.array(d['wear']).reshape(H,W)
    a.imshow(h,cmap='Greys',alpha=.35,origin='upper',extent=(0,W,H,0))
    a.contour(np.arange(W)+.5,np.arange(H)+.5,h,levels=np.arange(0,11,1.0),colors='#7a6a50',linewidths=.5)
    m=np.ma.masked_less(w,6);a.imshow(np.log1p(m),cmap='YlOrRd',origin='upper',extent=(0,W,H,0),vmin=1.5,vmax=5.5,alpha=.9)
    for b in d['buildings']:a.add_patch(Rectangle((b['i'],b['j']),b['w'],b['h'],fc={'house':'#3b6ea8','shop':'#2e8b57','depot':'#8b2e2e'}[b['k']],ec='k',lw=.6))
    s=d['summary'];a.set_title(f"{title}\nslips {s['slips']}, trodden cells {s['worn']}, footpath cells {s['foot']}");a.set_xlim(0,W);a.set_ylim(H,0);a.set_aspect('equal');a.set_xticks([]);a.set_yticks([])
fig.subplots_adjust(top=.86);fig.suptitle('Top-down, north (mountain top) up. Contours every 1 m; red = worn ground; blue/green/dark red = houses/shops/depot',fontsize=10)
plt.tight_layout(rect=(0,0,1,.95));plt.savefig(sys.argv[3])
