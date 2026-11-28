// covestair.js: the Cove Stair (terrain spec v1.2 section 6.4): 36 steps, 11 m down the sea cliff from the Promenade to the Fishers' Cove landing.
// Three flights hug the face: A runs west, B runs back east, C runs south to the landing at z 17 (y -11). Names: cs*. Walk surface: csGround(x,z,y,t).
// It replaces the old cliff stair stub at the Diviners' Gate (x 66..76), which led off the cliff into nothing.
const CS={R:11/36,run:.75,w:2.4};
const CS_Y1=-12*CS.R,CS_Y2=-24*CS.R,CS_Y3=-36*CS.R;                 // landing heights
function csH(x,z){
 if(x>=-2&&x<=2&&z>=-1.4&&z<3.8)return 0;                           // top landing (joins the Promenade)
 if(z>=1.2&&z<=3.6&&x<-2&&x>=-11){const i=Math.floor((-2-x)/CS.run);return -CS.R*(i+1)}          // flight A
 if(x>=-14&&x<-11&&z>=1.2&&z<=7.4)return CS_Y1;                     // landing 1
 if(z>=4.9&&z<=7.3&&x>=-11&&x<-2.4){const i=Math.floor((x+11)/CS.run);return CS_Y1-CS.R*(i+1)}   // flight B
 if(x>=-2.4&&x<=.6&&z>=4.8&&z<=8.2)return CS_Y2;                    // landing 2
 if(x>=-2.1&&x<=.3&&z>8.2&&z<=17.2){const i=Math.floor((z-8.2)/CS.run);return CS_Y2-CS.R*(i+1)} // flight C
 if(x>=-3.5&&x<=3.5&&z>17.2&&z<=21)return CS_Y3;                    // cove landing
 return null}
function csGround(x,z,y,t){if(x<-15||x>4||z<-1.5||z>22)return;const h=csH(x,z);if(h!==null)t(h)}
function csInit(){
 const ST=0xcfc6b2,SL=0x7d766c,rail=(x0,y0,z0,x1,y1,z1)=>{const L=Math.hypot(x1-x0,y1-y0,z1-z0),dx=x1-x0,dy=y1-y0,dz=z1-z0;
  if(Math.abs(dz)>Math.abs(dx))box((x0+x1)/2,(y0+y1)/2+1.05,z0,.09,.09,L,BRASS,0,Math.atan2(-dy,Math.abs(dz))*Math.sign(dz||1)*-1*-1,0);
  else box((x0+x1)/2,(y0+y1)/2+1.05,z0,L,.09,.09,BRASS,0,0,Math.atan2(dy,dx))};
 const slab=(x0,x1,z0,z1,y)=>{box((x0+x1)/2,y-.3,(z0+z1)/2,x1-x0,.6,z1-z0,ST,0,0,0,.02);box((x0+x1)/2,y-.65,(z0+z1)/2,x1-x0+.2,.12,z1-z0+.2,BRASS,0,0,0,0)};
 const pier=(x,z,y)=>box(x,(y-.6-14)/2,z,.9,y-.6+14,.9,SL,0,0,0,.05);
 const post=(x,y,z,lit)=>{box(x,y+.55,z,.16,1.1,.16,BRASS,0,0,0,0);if(lit){put(G,x,y+1.35,z,.28,.4,.28,AMBER,0,0,0,0);halo(HN,x,y+1.35,z,AMBER)}};
 slab(-2,2,-1.4,3.8,0);
 // flight A (west) and B (east): one slab per step, a stringer under each
 for(let i=0;i<12;i++){const y=-CS.R*(i+1),x=-2-CS.run*(i+.5);box(x,y-.3,2.4,CS.run+.01,.6,CS.w,ST,0,0,0,.02)}
 for(let i=0;i<12;i++){const y=CS_Y1-CS.R*(i+1),x=-11+CS.run*(i+.5);box(x,y-.3,6.1,CS.run+.01,.6,CS.w,ST,0,0,0,.02)}
 for(let i=0;i<12;i++){const y=CS_Y2-CS.R*(i+1),z=8.2+CS.run*(i+.5);box(-.9,y-.3,z,CS.w,.6,CS.run+.01,ST,0,0,0,.02)}
 slab(-14,-11,1.2,7.4,CS_Y1);slab(-2.4,.6,4.8,8.2,CS_Y2);slab(-3.5,3.5,17.2,21,CS_Y3+.05);
 pier(-13,2,CS_Y1);pier(-13,6.8,CS_Y1);pier(-.6,5.5,CS_Y2);pier(-.6,8,CS_Y2);pier(-3,19.5,CS_Y3);pier(3,19.5,CS_Y3);pier(-5,2.5,-1.5);pier(-7,6,-4.5);pier(-1,13,-8);
 // rails: outer edge of every flight and landing, a lantern post every 4 steps
 for(const [x0,y0,z0,x1,y1,z1] of [[-2,0,3.7,-11,CS_Y1,3.7],[-11,CS_Y1,7.2,-2.4,CS_Y2,7.2],[-2.1,CS_Y2,8.2,-2.1,CS_Y3,17.2]]){
  const n=12;for(let k=0;k<=n;k+=3){const u=k/n;post(x0+(x1-x0)*u,y0+(y1-y0)*u,z0+(z1-z0)*u,k%6===0)}rail(x0,y0,z0,x1,y1,z1)}
 for(const x of[-13.9,-11.1])post(x,CS_Y1,x<-12?1.3:7.3,1);post(.55,CS_Y2,8.1,0);post(-3.4,CS_Y3,20.9,1);post(3.4,CS_Y3,20.9,1);post(3.4,CS_Y3,17.4,0);post(-3.4,CS_Y3,17.4,0);
 post(-2,0,-1.3,1);post(2,0,-1.3,1);
 console.log('[cove stair] built, '+36+' steps, top (0,0,1), landing y '+CS_Y3.toFixed(2));
}
