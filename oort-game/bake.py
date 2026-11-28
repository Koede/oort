# bake the layout prototype heightfield onto the game's grid (x -170..170, z -230..0, 2 m), with flat pads for the works
import numpy as np,base64,json
h=np.load('/mnt/project-files/oort-design/layout/heights.npy')   # z -300..20, x -200..200
g=h[35:151,15:186].astype(np.float64)                            # 116 x 171
xs=-170+2*np.arange(171);zs=-230+2*np.arange(116);X,Z=np.meshgrid(xs,zs)
sm=lambda t:np.clip(t,0,1)**2*(3-2*np.clip(t,0,1))
def pad(cx,cz,r,blend,y=None,rect=None):
    global g
    if rect: dx=np.maximum(0,np.abs(X-cx)-rect[0]);dz=np.maximum(0,np.abs(Z-cz)-rect[1]);d=np.hypot(dx,dz)
    else: d=np.maximum(0,np.hypot(X-cx,Z-cz)-r)
    if y is None: y=float(np.median(g[np.hypot(X-cx,Z-cz)<max(r,4)]))
    w=sm(d/blend);g=g*w+y*(1-w);return y
pad(111.5,-37,0,10,0.0,rect=(28,14))      # East Meadow wheat fields
pad(30,-42,9,8,0.0)                          # bakery
pad(10,-16,16,8,0.0)                         # player's house and garden
pad(-46,-30,10,8,0.0)                        # mason's yard
pad(-59,-31,6,6,0.0)                         # forge
pad(73,-4.5,8,6,0.0)                         # gate
pad(0,-66,30,10,0.0)                         # plaza and bazaar ring
ys={}
ys['SP']=pad(-112,-58,9,10)
ys['ML']=pad(112,-82,7,10)
ys['QW']=pad(-125,-150,9,8)
g[Z>-30]=np.minimum(np.maximum(g[Z>-30],-1.3),0.6) # shelf stays near 0 (river cut allowed)
q=np.round(g*100).astype('<i2')
open('hgt.json','w').write(json.dumps({'w':171,'h':116,'d':base64.b64encode(q.tobytes()).decode()}))
print({k:round(v,2) for k,v in ys.items()},g.min(),g.max(),len(open('hgt.json').read()))
