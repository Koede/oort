import {createRng} from '/mnt/project-files/oort-engine/src/core/rng.js';
import {createHooks} from '/mnt/project-files/oort-engine/src/core/hooks.js';
import fs from 'fs';
const src=fs.readFileSync('/mnt/project-files/oort-game/modules/foundational.js','utf8');
function run(seed){const H=createHooks();let dawn;const OORT={rng:createRng(seed),...H,on:(p,n,f)=>{dawn=f},emit(){},save:null};
 const lots=[];lots.seeded=1;const agents=[];const gaps=[];let since=0;
 H.filter('foundational.eligible','t',l=>l.concat([{id:'a',need:1},{id:'b',need:2}]));
 H.handle('foundational.start','t',id=>{gaps.push(since);since=0;return true});
 const f=new Function('OORT','lots','agents','window',src+';return fdDawn');const fd=f(OORT,lots,agents,undefined);
 const R=createRng(seed+1)('x');for(let d=0;d<3000;d++){const n=R()<.5?1:0;for(let i=0;i<n;i++){lots.push({});since++}fd()}
 return gaps}
let all=[];const firsts=[];for(const s of [1,2,3,4,5,6,7,8]){const g=run(s);all=all.concat(g);firsts.push(g.slice(0,6).join(','))}
const mean=all.reduce((a,b)=>a+b,0)/all.length;console.log('n',all.length,'mean gap',mean.toFixed(2),'max',Math.max(...all));console.log(firsts.join(' | '));
