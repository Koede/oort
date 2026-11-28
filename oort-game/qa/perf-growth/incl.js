const fs=require('fs');const prof=JSON.parse(fs.readFileSync(process.argv[2]));
const byId={};for(const n of prof.nodes)byId[n.id]=n;const self={};for(let i=0;i<prof.samples.length;i++){self[prof.samples[i]]=(self[prof.samples[i]]||0)+prof.timeDeltas[i]/1000}
const incl={};function go(n){let t=self[n.id]||0;for(const c of n.children||[])t+=go(byId[c]);incl[n.id]=t;return t}
const root=prof.nodes[0];go(root);const agg={};for(const n of prof.nodes){const cf=n.callFrame;const k=(cf.functionName||'(anon)')+':'+cf.lineNumber;agg[k]=(agg[k]||0)+incl[n.id]}
// avoid double count for recursion: fine
const total=incl[root.id];console.log('total',total.toFixed(0));
for(const [k,v] of Object.entries(agg).sort((a,b)=>b[1]-a[1]).slice(0,+process.argv[3]||40))console.log(v.toFixed(0).padStart(7),k)
