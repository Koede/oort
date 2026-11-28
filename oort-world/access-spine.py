# Finds least-cost "access spine" routes from the plaza to places the prototype heightfield leaves unreachable.
import numpy as np, heapq, json
exec(open('/mnt/project-files/oort-world/terrain-derive.py').read().split('# ---------- sketches')[0].replace("print(json.dumps(M,indent=1,default=bool))",""))
def dijk(src,dst,cost):
    n,m=cost.shape;D=np.full((n,m),1e18);P={};D[src]=0;pq=[(0,src)]
    while pq:
        d,(i,j)=heapq.heappop(pq)
        if (i,j)==dst:break
        if d>D[i,j]:continue
        for di in(-1,0,1):
            for dj in(-1,0,1):
                if di==0 and dj==0:continue
                a,b=i+di,j+dj
                if 0<=a<n and 0<=b<m:
                    nd=d+C*(1.414 if di and dj else 1)*cost[a,b]
                    if nd<D[a,b]:D[a,b]=nd;P[(a,b)]=(i,j);heapq.heappush(pq,(nd,(a,b)))
    path=[dst]
    while path[-1]!=src:path.append(P[path[-1]])
    return path[::-1]
cst=1+6*np.maximum(0,S-.12)**2+np.where(S>=.45,60,0)+np.where(water_deep,80,0)+np.where(H<-5,1e4,0)
ix=lambda x,z:(int((z-Z0)/C),int((x-X0)/C))
res={}
for k in ['crown tower','quarry','seer terrace','scholar plateau','lantern niche ledge']:
    p=dijk(ix(0,-66),ix(*keys[k]),cst);hs=np.array([H[a,b] for a,b in p]);ss=np.array([S[a,b] for a,b in p])
    L=C*len(p);rise=float(hs.max()-hs.min());cliff=int((ss>=.45).sum())
    sl=np.abs(np.diff(hs))/C
    res[k]=dict(length_m=round(L),rise_m=round(rise,1),cliff_cells_crossed=cliff,mean_grade_pct=round(float(100*rise/L),1),
      cells_over_25pct=int((sl>.25).sum()),switchback_ratio=round(L/np.hypot(*(np.array(keys[k])-np.array([0,-66]))),2))
print(json.dumps(res,indent=1));json.dump(res,open('/mnt/project-files/oort-world/access-spine-metrics.json','w'),indent=1)
