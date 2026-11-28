const I=require('./interiors.js'),fs=require('fs');
let bad=0;const ok=(c,m)=>{if(!c){bad++;console.log('FAIL',m)}};
const cc0=new Set(JSON.parse(fs.readFileSync(__dirname+'/../../oort-assets/cc0/index.json')).assets.map(a=>a.id));
for(const k in I.catalogue){const id=I.catalogue[k].cc0[0];ok(id.startsWith('proc.')||cc0.has(id),'cc0 id missing: '+id)}
let rooms=0,minReach=1,worst=0;
for(const kind of I.kinds)for(const side of['N','S','E','W'])for(const[w,d]of[[4,4],[6.6,7],[8,5],[5,9],[10,10]])for(let s=1;s<=6;s++)for(const priv of[false,true]){
 const room={kind,x0:0,x1:w,z0:0,z1:d,y:0,seed:s,door:{side,c:side==='N'||side==='S'?w/2:d/2,w:1.4}};
 const r=I.furnish(room,{private:priv});rooms++;
 if(r.tooSmall)continue;
 minReach=Math.min(minReach,r.reach);
 ok(r.reach>=.9,`${kind} ${side} ${w}x${d} s${s} reach ${r.reach.toFixed(2)}`);
 for(const b of r.blocks)ok(b.x0>=-.001&&b.x1<=w+.001&&b.z0>=-.001&&b.z1<=d+.001,'block outside room');
 for(const b of r.blocks)ok(!(b.x0<r.apron.x1&&b.x1>r.apron.x0&&b.z0<r.apron.z1&&b.z1>r.apron.z0),'block in door apron');
 if(!priv)for(const i of r.items)ok(i.src!=='pack'&&!/^(@|decor\.|prop\.(chest|bed|armor))/.test(i.id),'licensed id in shareable layout: '+i.id);
 if(r.items.length>worst)worst=r.items.length;
 const r2=I.furnish(room,{private:priv});ok(JSON.stringify(r)===JSON.stringify(r2),'not deterministic');
}
console.log(`${rooms} rooms, min reach ${minReach.toFixed(2)}, max items ${worst}, ${bad?bad+' FAILED':'all pass'}`);process.exit(bad?1:0);
