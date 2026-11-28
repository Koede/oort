// node adopt/piers.test.js <built html>: checks the four piers wirings landed once in the build
const fs=require('fs'),h=fs.readFileSync(process.argv[2]||'kingdom-of-oort.html','utf8');let bad=0;
const chk=(n,a)=>{const c=h.split(a).length-1;console.log((c===1?'PASS ':'FAIL ')+n+' ('+c+')');if(c!==1)bad++};
chk('pierhomes module inlined','adopt group: piers (pierhomes.js)');
chk('overflow door point','Object.assign(__PH.doorPoint(k),{id:k.id,pier:1})');
chk('homeFor no jitter','return a.shk.pier?{k:-2,x:a.shk.x,z:a.shk.z}');
chk('routine pier path','__PH.pathTo(a,SHANTY.shacks.find(q=>q.id===a.shk.id))');
process.exit(bad?1:0)
