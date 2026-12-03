// Structural checks for the look and ground group (issues #16, #37). node qa/look-ground.test.js [built.html]
const fs=require('fs'),path=require('path');
const f=process.argv[2]||path.join(__dirname,'../kingdom-of-oort.html');const H=fs.readFileSync(f,'utf8');let fail=0;
const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)fail++};
// #16 Tidewrack plank texture: the canvas texture is built and the deck material uses it
ok(/function twT\(\)\{if\(twMat\)return;[\s\S]*?createElement\('canvas'\)/.test(H),'#16 twT builds the plank canvas');
ok(/twMat=new THREE\.MeshLambertMaterial\(\{vertexColors:true,map:twTex\|\|null\}\)/.test(H),'#16 twMat carries the plank map');
// #37 props ship inside the page
ok(/window\.__PRB64=\{/.test(H),'#37 CC0 prop GLBs are inline (window.__PRB64)');
ok(/if\(window\.__PRB64&&window\.__PRB64\[name\]\)/.test(H),'#37 prBytes reads the inline copy first');
console.log(fail?'FAILED':'all look-ground checks passed');process.exit(fail?1:0);
