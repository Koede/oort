// node qa/slope/build-viewer.js [out.html]  inlines modules/walkers.js and mountain.js into one self-contained page
const fs=require('fs'),path=require('path');
const w=fs.readFileSync(path.join(__dirname,'../../modules/walkers.js'),'utf8'),m=fs.readFileSync(path.join(__dirname,'mountain.js'),'utf8');
let h=fs.readFileSync(path.join(__dirname,'viewer.template.html'),'utf8');
h=h.replace('/*WALKERS*/',()=>w).replace('/*MOUNTAIN*/',()=>m);
fs.writeFileSync(process.argv[2]||path.join(__dirname,'viewer.html'),h);
