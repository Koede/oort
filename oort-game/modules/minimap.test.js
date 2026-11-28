// Node checks for modules/minimap.js (pure core). Run: node oort-game/modules/minimap.test.js
const M=require('./minimap.js');
let n=0,bad=0;
function ok(c,msg){n++;if(!c){bad++;console.log('FAIL',msg)}}
const C={size:168,range:160};

// hidden by default; M toggles
ok(M.S.on===false,'the minimap starts hidden');
ok(M.toggle()===true&&M.S.on===true,'M shows it');
ok(M.toggle()===false&&M.S.on===false,'M hides it again');
ok(M.show(true)===true&&M.show(true)===true,'show(true) is idempotent');
M.show(false);

// north up: the centre is the player; north (-z) is up (smaller y), east (+x) is right
const c={x:100,z:100};
const north=M.project({x:100,z:50},c,C), east=M.project({x:150,z:100},c,C);
ok(north.y<84&&Math.abs(north.x-84)<1e-9,'a point due north is above the centre');
ok(east.x>84&&Math.abs(east.y-84)<1e-9,'a point due east is right of the centre');
ok(Math.abs(M.project(c,c,C).x-84)<1e-9&&Math.abs(M.project(c,c,C).y-84)<1e-9,'the centre maps to the middle');

// scale: the range is the distance from centre to edge
const edge=M.project({x:100+160,z:100},c,C);
ok(Math.abs(edge.x-168)<1e-9,'range metres from the centre reach the edge of the map');

// the map does not turn: projection is the same for any player heading (heading is not an input)
ok(JSON.stringify(M.project({x:110,z:90},c,C))===JSON.stringify(M.project({x:110,z:90},c,C)),'projection depends only on positions');

// dots: clipped to the round map, kinds kept, junk dropped
const pts=[{x:100,z:90,kind:'house'},{x:100,z:400,kind:'person'},{x:101,z:101},{x:NaN,z:0},null,{x:110,z:100,kind:'road'}];
const d=M.dots(pts,c,C);
ok(d.length===3,'far points and junk are dropped (got '+d.length+')');
ok(d.some(x=>x.kind==='house')&&d.some(x=>x.kind==='road'),'kinds are kept');
ok(d.find(x=>x.kind==='dot')!==undefined,'a point with no kind is a dot');
ok(M.dots(null,c,C).length===0,'no points gives no dots');

// the corners of the square are outside the circle: a point at the corner is dropped
const corner=M.dots([{x:100+150,z:100+150}],c,C);
ok(corner.length===0,'a point in the square corner is outside the round map');

// self is always in the middle
const s=M.self();ok(s.x===84&&s.y===84&&s.kind==='self','the player dot is centred');

// determinism
ok(JSON.stringify(M.dots(pts,c,C))===JSON.stringify(M.dots(pts,c,C)),'dots is deterministic');

console.log(`minimap.test.js: ${n-bad}/${n} checks pass`);
if(bad)process.exitCode=1;
