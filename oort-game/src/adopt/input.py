# adopt group: input (#56 gamepad and touch) and travel (#11 teleport targets). Thread "Fix travel and input", 3 Dec 2026.
# Runs inside build.py via exec (rep and s available). Only rep() edits here; names are prefixed tpc/TPLOOK to avoid clashes.
# 1. test hook (#11 probe): window.__tpCheck(x,z) reports ground, height, blocked and solid at a spot (used by qa/input-travel.js).
rep("function interact(){if(cur&&cur.fn)","window.__tpCheck=(x,z)=>({g:ground(x,z,hAt(x,z),.35),h:hAt(x,z),b:blocked(x,z),s:solid[CJ(z)*GW+CI(x)]&1});\nfunction interact(){if(cur&&cur.fn)")
# 2. travel (#11):  a landing spot must be clear of blocks and solid cells with 1.4 m of room, sit on the ground (not a roof, wall top or slab edge), and be level (under 0.6 m of relief within 1.5 m). Search outward in 16 directions. Then face the point of interest.
rep(r"""function tp(i){tpI=i;const t=TP[i];let x=t[0],z=t[2];if(t[1]>-2){out:for(let r=0;r<24;r+=1.5)for(let k=0;k<8;k++){const qx=t[0]+Math.sin(k*.785)*r,qz=t[2]+Math.cos(k*.785)*r;if(!blocked(qx,qz)&&!(solid[CJ(qz)*GW+CI(qx)]&1)){x=qx;z=qz;break out}}}PL.x=x;PL.y=t[1]>-2?hAt(x,z):t[1];PL.z=z;PL.vy=0;""",
r"""const TPLOOK={0:[8,-52],1:[5,-180],2:[8,-52],3:[-9,-8],4:[8,-52],5:[-46,-30],6:[8,-52]};
function tpcClear(qx,qz){if(blocked(qx,qz)||(solid[CJ(qz)*GW+CI(qx)]&1))return false;for(let k=0;k<8;k++)if(blocked(qx+Math.sin(k*.785)*1.4,qz+Math.cos(k*.785)*1.4))return false;const h=hAt(qx,qz),g=ground(qx,qz,h,.35);if(g===null||Math.abs(g-h)>.3)return false;let lo=h,hi=h;for(let k=0;k<8;k++){const e=hAt(qx+Math.sin(k*.785)*1.5,qz+Math.cos(k*.785)*1.5);if(e<lo)lo=e;if(e>hi)hi=e}return hi-lo<=.6}
function tp(i){tpI=i;const t=TP[i];let x=t[0],z=t[2];if(t[1]>-2&&!tpcClear(x,z)){out:for(let r=1.5;r<=30;r+=1.5)for(let k=0;k<16;k++){const qx=t[0]+Math.sin(k*.3927)*r,qz=t[2]+Math.cos(k*.3927)*r;if(tpcClear(qx,qz)){x=qx;z=qz;break out}}}
 if(t[1]>-2&&TPLOOK[i]){const lp=TPLOOK[i];yaw=Math.atan2(-(lp[0]-x),-(lp[1]-z))}
 PL.x=x;PL.y=t[1]>-2?hAt(x,z):t[1];PL.z=z;PL.vy=0;""")
# 3. input (#56): nothing ever called MMAP.toggle(), so the minimap could not be opened from the keyboard (M), a pad (Select) or the touch Map button. Bind M once, outside text fields, ignoring key repeat.
rep("function interact(){if(cur&&cur.fn)","addEventListener('keydown',e=>{if(e.code==='KeyM'&&!e.repeat&&started&&typeof MMAP!=='undefined'&&!(e.target&&/INPUT|TEXTAREA/.test(e.target.tagName))){e.preventDefault();MMAP.toggle()}});\nfunction interact(){if(cur&&cur.fn)")
# 4. remappable (audit fix): the M binding above was hard-wired and not in Settings. Add it to the remap list (canonical KeyM) so it can be moved, shows in the key page, and the pad/touch KeyM events and other actions cannot collide with it silently.
rep("['quest','Quest trail',['KeyJ']],['hud','Full chronicle and keys',['KeyH']]];","['quest','Quest trail',['KeyJ']],['hud','Full chronicle and keys',['KeyH']],['map','Minimap',['KeyM']]];")
