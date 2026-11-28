# adopt group: wardens (the Wardens' Hall on the gate street). One new building: procedural body (always built) plus private-pack dressing.
# Body: instanced boxes on the static pool B. Dressing: pkGet/pkPart/pkAt from pack.js (only when the private pack is present).
# Top-level names are WH_* only. Anchors: pkLife (pack path) and the OORT.init line (procedural path).
rep("async function pkLife(){PKL.ready=1;","async function pkLife(){PKL.ready=1;WH_pack();")
rep("OORT.init({THREE,renderer:R,scene,camera:cam,worldSeed:WORLD_SEED});","""
// ---------- adopt group: wardens (Wardens' Hall, procedural body + private-pack dressing) ----------
const WH_AT={x:-24,z:-47};
function WH_build(){const x=WH_AT.x,z=WH_AT.z,y0=hAt(x,z);
 const P=(u,v,y,w,h,d,c,ry=0,rx=0,rz=0)=>put(B,x+u,y0+y,z+v,w,h,d,c,ry,rx,rz,0);
 P(0,0,.35,15.4,.7,10.4,SLATE[0]);                       // plinth
 P(0,0,3.2,14,6,9,LIME[1]);                              // hall body
 P(0,0,6.5,14.4,.3,9.4,LIME[3]);                         // eave band
 P(0,0,7.4,14.4,.25,9.4,TIMBER);
 for(const s of[-1,1])P(0,s*4.9,4.2,13.2,.5,.4,TIMBER);  // timber rails on the front and back walls
 P(-3.7,0,7.9,8.2,.4,10,VERD[0],0,0,.55);P(3.7,0,7.9,8.2,.4,10,VERD[0],0,0,-.55); // slate roof, two pitches
 P(0,0,8.6,.5,.3,10,SLATE[0]);                           // ridge
 P(-4.6,-5.6,4.4,3.6,9,3.6,LIME[1]);                     // watch tower (west corner)
 P(-4.6,-5.6,9.7,4.2,.4,4.2,SLATE[0]);
 P(-4.6,-5.6,11.0,3.4,1.4,3.4,SLATE[1]);
 for(const[u,v]of[[-6.2,-7.3],[-3.0,-7.3],[-6.2,-3.9],[-3.0,-3.9]])P(u,v,11.9,.6,.9,.6,SLATE[2]);
 P(0,4.9,1.9,2.4,3.4,.2,INDIGO);                         // door, indigo
 P(0,5.0,3.9,2.8,.4,.4,TIMBER);                          // door head
 for(const u of[-4.7,-1.5,1.5,4.7])P(u,4.9,4.6,1.1,1.6,.2,BRASS); // windows
 P(0,5.1,6.2,2.0,.4,.2,AMBER);                           // lamp over the door
 banner(x,y0+6.6,z+5.1,1.9,0);                           // wardens' banner
 for(const s of[-1,1])P(s*7.4,5.2,6.0,.2,.2,.2,BRASS);   // finials
}
WH_build();
async function WH_pack(){if(!PK.ok)return;const x=WH_AT.x,z=WH_AT.z;
 const rk=await pkPart('prop.weapons.pack','Spears');if(rk)pkAt(pkSize(rk,2.1,'max'),x-2.8,z+5.9,0);
 const ar=await pkGet('prop.armor_rack');if(ar)pkAt(pkSize(ar,1.8),x+3.2,z+5.9,0);
 const ch=await pkGet('prop.chest.basic');if(ch){pkSize(ch,.8,'max');pkAt(ch,x-5.4,z+5.4,0)}
 for(const bx of[5.4,6.3]){const b=await pkGet('prop.barrel');if(b)pkAt(pkSize(b,1.0),x+bx,z+6.4,0)}
 const sw=await pkPart('prop.swords','prop.sword.1');if(sw)pkAt(pkSize(sw,.9,'max'),x+1.4,z+6.7,.3);
 window.__WH={x,z,pack:1};
}
window.__WH={x:WH_AT.x,z:WH_AT.z,pack:0};
OORT.init({THREE,renderer:R,scene,camera:cam,worldSeed:WORLD_SEED});""")
