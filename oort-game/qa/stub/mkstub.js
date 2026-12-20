// Stand-in for the licensed character pack, so the game boots and the QA scripts run without it.
//   node qa/stub/mkstub.js <out-dir>     writes <out-dir>/pack.json and <out-dir>/npc-atlas.json
// pack.json has the same shape as the real one (keys A, B, C: skinned mesh, 55-ish bones, material groups, morphs),
// but the mesh is a few plain boxes. People look like blocks; every code path that reads the models still runs.
const fs=require('fs'),path=require('path');
const out=process.argv[2]||'.';
// bone: [name, parent index, local offset]; world y of the hips is ~0.95 (metres), arms hang along x
const SP=[['C_Hips',-1,[0,.95,0]],['C_Spine',0,[0,.1,0]],['C_Chest',1,[0,.15,0]],['C_UpperChest',2,[0,.12,0]],['C_Neck',3,[0,.15,0]],['C_Head',4,[0,.07,0]],['C_Eyes',5,[0,.07,.06]]];
const bones=SP.map(([n,p,t])=>({n,p,t}));
const add=(n,p,t)=>{bones.push({n,p,t});return bones.length-1};
const ix=n=>bones.findIndex(b=>b.n===n);
for(const [s,k] of [['L',1],['R',-1]]){
  const sh=add(s+'_Shoulder',ix('C_UpperChest'),[k*.05,.08,0]),ua=add(s+'_UpperArm',sh,[k*.09,0,0]),la=add(s+'_LowerArm',ua,[k*.27,0,0]),h=add(s+'_Hand',la,[k*.25,0,0]);
  for(const f of['Index','Middle','Ring','Little'])for(let i=1;i<4;i++)add(s+'_'+f+i,i==1?h:ix(s+'_'+f+(i-1)),[k*.03,0,0]);
  const ul=add(s+'_UpperLeg',ix('C_Hips'),[k*.08,-.05,0]),ll=add(s+'_LowerLeg',ul,[0,-.42,0]),ft=add(s+'_Foot',ll,[0,-.42,0]);add(s+'_Toes',ft,[0,-.03,.1]);
  add(s+'_FaceEye',ix('C_Head'),[k*.03,.07,.08]);
}
// geometry: boxes [bone, cx,cy,cz (world), hx,hy,hz, material index]
function wld(i){const b=bones[i],q=b.p>=0?wld(b.p):[0,0,0];return[q[0]+b.t[0],q[1]+b.t[1],q[2]+b.t[2]]}
const WW=bones.map((_,i)=>wld(i));
const M=['Body','Face','Hair'];                 // material 0 plain skin, 1 textured face, 2 textured hair
const boxes=[['C_Chest',0,1.3,0,.15,.2,.09,0],['C_Hips',0,.95,0,.14,.1,.09,0],['C_Head',0,1.62,0,.085,.1,.09,1],['C_Head',0,1.66,-.01,.09,.095,.09,2],['C_Neck',0,1.5,0,.04,.04,.04,0]];
for(const [s,k] of [['L',1],['R',-1]]){
  boxes.push([s+'_UpperArm',k*.27,1.43,0,.14,.04,.04,0],[s+'_LowerArm',k*.53,1.43,0,.13,.035,.035,0],[s+'_UpperLeg',k*.08,.75,0,.05,.2,.05,0],[s+'_LowerLeg',k*.08,.33,0,.045,.2,.045,0],[s+'_Foot',k*.08,.05,.04,.045,.04,.1,0]);
}
const P=[],N=[],U=[],J=[],Wt=[],I=[],groups=[];
const F=[[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]];
for(let m=0;m<M.length;m++){const s=I.length;
  for(const [bn,cx,cy,cz,hx,hy,hz,mi] of boxes){if(mi!==m)continue;const bi=ix(bn);
    for(const n of F){const a=n[0]?1:n[1]?2:0,u=(a+1)%3,v=(a+2)%3,base=P.length/3;
      for(const [du,dv] of[[-1,-1],[1,-1],[1,1],[-1,1]]){const p=[cx,cy,cz],h=[hx,hy,hz];p[a]+=n[a]*h[a];p[u]+=du*h[u];p[v]+=dv*h[v];
        P.push(Math.round(p[0]*16000),Math.round(p[1]*16000),Math.round(p[2]*16000));N.push(n[0]*127,n[1]*127,n[2]*127);U.push(du>0?65535:0,dv>0?65535:0);J.push(bi,0,0,0);Wt.push(255,0,0,0)}
      I.push(base,base+1,base+2,base,base+2,base+3)}}
  groups.push({s,c:I.length-s,m})}
// one morph per face shape the game drives: blink, talk, smile, Elf (index order matters: blink 0, talk 1, smile 2)
const morphNames=['Blink','Talk','Smile','Elf'],morph={};
// binary layout: Int16 p, Int8 n, Uint16 u, Uint8 j, Uint8 w, Uint16 i, then per morph Uint16 indices and Int16 deltas
const parts=[['p',Buffer.from(Int16Array.from(P).buffer)],['n',Buffer.from(Int8Array.from(N).buffer)],['u',Buffer.from(Uint16Array.from(U).buffer)],['j',Buffer.from(Uint8Array.from(J))],['w',Buffer.from(Uint8Array.from(Wt))],['i',Buffer.from(Uint16Array.from(I).buffer)]];
const hd=[...Array(boxes.length)].map((_,i)=>i);const headVerts=[];
for(let v=0;v<P.length/3;v++)if(J[v*4]===ix('C_Head'))headVerts.push(v);
for(const nm of morphNames){morph[nm]=1;parts.push(['mi_'+nm,Buffer.from(Uint16Array.from(headVerts.slice(0,4)).buffer)],['md_'+nm,Buffer.from(Int16Array.from(headVerts.slice(0,4).flatMap(()=>[0,200,0])).buffer)])}
const o={};let off=0,chunks=[];for(const [n,b] of parts){if(off%4){const pad=4-off%4;chunks.push(Buffer.alloc(pad));off+=pad}
  const el=n[0]==='p'||n==='u'||n==='i'||n.startsWith('mi_')||n.startsWith('md_')?2:1;o[n]=[off,b.length/el];chunks.push(b);off+=b.length}
const bin=Buffer.concat(chunks).toString('base64');
const px='data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==';
const mk=name=>({meta:{name,skin:[232,190,160],bones,mats:M.map((n,i)=>i?{n:i===1?'Face':'Hair1',t:'t'}:{n}),groups,morph,o},bin,tex:{t:px}});
const pack={A:mk('A'),B:mk('B'),C:mk('C')};
fs.mkdirSync(out,{recursive:true});fs.writeFileSync(path.join(out,'pack.json'),JSON.stringify(pack));
fs.writeFileSync(path.join(out,'npc-atlas.json'),JSON.stringify({w:1,h:1,t:{},p:{},pat:{},img:px}));
console.log('stub pack:',Math.round(JSON.stringify(pack).length/1024)+'K,',bones.length,'bones');
