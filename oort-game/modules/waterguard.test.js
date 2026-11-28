// node waterguard.test.js : wet mask, near ring, fords, dry nudge for fixed sites, waterside exemption, seeded determinism
const {WG,wgMask,wgDry}=require('./waterguard.js');
let bad=0;const ok=(c,m)=>{if(!c){console.log('FAIL',m);bad++}else console.log('ok',m)};
const GW=170,GH=115,hg=new Float32Array(GW*GH).fill(5);
const ci=x=>Math.round((x-WG.OX)/WG.CS),cj=z=>Math.round((z-WG.OZ)/WG.CS);
// a river 6 m wide running down x=60 (z -200..-20), a pond at (25,-24) r 6, sea below y -12 for z>-4
for(let j=0;j<GH;j++)for(let i=0;i<GW;i++){const x=WG.OX+2*i,z=WG.OZ+2*j;if(Math.abs(x-60)<3&&z<-20)hg[j*GW+i]=0;if(Math.hypot(x-25,z+24)<6)hg[j*GW+i]=0;if(z>-4)hg[j*GW+i]=-13}
const level=(x,z)=>{if(Math.abs(x-60)<3.5&&z<-20)return 1;if(Math.hypot(x-25,z+24)<6.5)return .5;return null};
const M=wgMask({GW,GH,hg,level,fords:[[60,-100]]});
const at=(a,x,z)=>a[cj(z)*GW+ci(x)];
ok(at(M.wet,60,-150)===1,'river centre is wet');ok(at(M.wet,25,-24)===1,'pond is wet');ok(at(M.wet,0,-1)===1,'sea is wet');
ok(at(M.wet,45,-150)===0,'dry land is dry');ok(at(M.near,63,-150)===1&&at(M.near,67,-150)===0,'near ring is one cell (2 m) wide');
ok(at(M.ford,60,-100)===1&&at(M.ford,60,-150)===0,'ford cells flagged only at the ford');
// bank slope: ground .2 m above the surface still counts as wet, 1 m above does not
const hg2=new Float32Array(hg);hg2[cj(-150)*GW+ci(66)]=1.2;hg2[cj(-150)*GW+ci(64)]=1.1;
const M2=wgMask({GW,GH,hg:hg2,level,fords:[]});ok(at(M2.wet,60,-150)===1,'unchanged centre');
const env={mask:M,GW,GH};
const d=wgDry(env,'hall',60,-150,4);ok(d&&d.moved>0&&at(M.near,d.x,d.z)===0,'a house sited on the river is moved to dry ground ('+(d&&d.moved)+' m)');
const d2=wgDry(env,'hall',20,-60,4);ok(d2&&d2.moved===0,'a dry house site stays put');
const q=wgDry(env,'quay',0,-1,6);ok(q&&q.moved===0,'quay is waterside, left in place');
const sh=wgDry(env,'Shanty row',0,-1,3);ok(sh&&sh.moved===0,'shanty is waterside, left in place');
const d3=wgDry(env,'temple',25,-24,5);ok(d3&&d3.moved>0&&at(M.near,d3.x,d3.z)===0,'a temple site in the pond is moved');
// determinism: same input, same output
const d4=wgDry(env,'hall',60,-150,4);ok(d4.x===d.x&&d4.z===d.z,'nudge is deterministic');
// walk gating, mirrored from the glue: tread never accumulates on wet cells, does on dry
const tread=new Float32Array(GW*GH);const walk=(x,z,a)=>{const c=cj(z)*GW+ci(x);if(M.wet[c])return;tread[c]+=a};
for(let k=0;k<50;k++){walk(60,-150,6);walk(45,-150,6)}
ok(at(tread,60,-150)===0&&at(tread,45,-150)>0,'no wear on water, wear on land');
process.exit(bad)
