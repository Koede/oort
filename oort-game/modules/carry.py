# carry.py: adopts modules/carry.js (real trip limits and visible loads, Forest 26 Nov 2026 "Realistic plus handcarts").
# exec() in build.py AFTER every module is inlined (it patches grain.js and ore.js text too), e.g. right after hud.py:
#   exec(open('/mnt/project-files/oort-game/modules/carry.py',encoding='utf8').read())  # visible loads, trip limits
# Every rep asserts a single match, so a drifted anchor fails the build loudly instead of silently.
def rall(a,b,n):
    global s
    assert s.count(a)==n,(a[:60],s.count(a),n); s=s.replace(a,b)
# the module, before OORT.init (it only touches THREE/scene at its first tick)
_A="OORT.init({THREE,renderer:R,scene,camera:cam,worldSeed:WORLD_SEED});"
rep(_A,open('/mnt/project-files/oort-game/modules/carry.js',encoding='utf8').read()+"\n"+_A)
rep("OORT.frame(dt);","OORT.frame(dt);CY.tick(dt);")
rep("else a.ra.rotation.z=a.la.rotation.z=0}hiPose(a,dt)}","else a.ra.rotation.z=a.la.rotation.z=0}CY.pose(a);hiPose(a,dt)}")  # before the skinned figure reads the arm angles
# carry(a,colour[,kind,n,cartLoad]) draws the load
rep("carry=(a,c)=>{a.carry.material=lam(c);a.carry.visible=true}","carry=(a,c,k,n,sub)=>{a.carry.material=lam(c);a.carry.visible=true;CY.hold(a,k||c,n||a.n||1,c,sub)}")
# builders: bag from the site pile (hod of 12 bricks, 8 band stones, 2 scaffold poles, 2 window or lantern pieces), drawn as what it is
rep("ph===2?20:L.ps[L.n].ph===4?12:L.ps[L.n].sc||L.ps[L.n].ph===5?4:1","ph===2?CY.cap('brick'):L.ps[L.n].ph===4?CY.cap('brickBand'):L.ps[L.n].sc?CY.cap('scafBeam'):L.ps[L.n].ph===5?2:1")
rep("a.carry.scale.set(.5,.12+.03*a.bag.length,.3);a.st='carry';","a.carry.scale.set(.5,.12+.03*a.bag.length,.3);CY.hold(a,p.sc?'beam':p.ph===2||p.ph===4?'brick':'stone',a.bag.length,p.c===0xffffff?INDIGO:p.c);a.st='carry';")
# builders fetching from the yard themselves walk with a hod or two beams
rep("Math.min(k==='ashlar'?96:12,ST[k]|0,L[q]);ST[k]-=n;L[q]-=n;a.n=n;if(n>0){carry(a,k==='ashlar'?LIME[0]:TIMBER);",
    "Math.min(k==='ashlar'?CY.cap('brick'):CY.cap('beam'),ST[k]|0,L[q]);ST[k]-=n;L[q]-=n;a.n=n;if(n>0){carry(a,k==='ashlar'?LIME[0]:TIMBER,k==='ashlar'?'brick':'beam',n);")
# porters push a handcart: 60 bricks or 8 beams
rep("Math.min(k==='ashlar'?240:24,ST[k]|0,L[q]);if(n<1||L.done){a.st='idle';a.t=4;return}ST[k]-=n;L[q]-=n;a.n=n;carry(a,k==='ashlar'?LIME[0]:TIMBER);",
    "Math.min(k==='ashlar'?CY.cap('cartBrick'):CY.cap('cartBeam'),ST[k]|0,L[q]);if(n<1||L.done){a.st='idle';a.t=4;return}ST[k]-=n;L[q]-=n;a.n=n;carry(a,k==='ashlar'?LIME[0]:TIMBER,'cart',n,k==='ashlar'?'brick':'beam');")
# quarriers cut fewer blocks per trip (cut time scales with the load) and barrow them: 4 rough blocks a trip
rall("a.st='cut';a.t=12","a.st='cut';a.t=12*CY.cap('cartRough')/8",2)
rall("carry(a,SLATE[0])","carry(a,SLATE[0],'cart',CY.cap('cartRough'),'stone')",2)
rall("ST.rough+=8;ST.mined=(ST.mined||0)+8;","ST.rough+=CY.cap('cartRough');ST.mined=(ST.mined||0)+CY.cap('cartRough');",2)
rall("ecMade('rough',8)","ecMade('rough',CY.cap('cartRough'))",2)
# farmers and millers shoulder two wheat sacks (3 wheat each, so a plot's 6 wheat is still one trip); bakers two flour sacks (15 flour each, 30 a trip as before)
rall("carry(a,0xd9b25a)","carry(a,0xd9b25a,'sack',2)",3)
rall("carry(a,0xf4efe4)","carry(a,0xf4efe4,'sack',2)",2)
# masons wheel dressed stone to the yard a barrow at a time (48 bricks, one rough block's worth)
rep("if(a.bank>=144){carry(a,LIME[0]);","if(a.bank>=CY.cap('masonBrick')){carry(a,LIME[0],'cart',a.bank,'brick');")
# miners carry the ore basket in both hands
rep("carry(a,orCol[v.m])","carry(a,orCol[v.m],'ore',1)")
rep("a hod of twenty bricks at a time","a hod of twelve bricks at a time")
