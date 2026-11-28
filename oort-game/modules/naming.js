// naming.js: the player names and renames townsfolk, streets and buildings. Names are stored per STABLE id (never an array index),
// length limited, cleaned, saved in one section with migration. Node-testable; the game wiring and rename panel are at the bottom.
// No random calls, no day numbers. Kinds: 'person' (key = stories key: a.sid or name), 'street' (key = street id from ctx.streetAt), 'building' (key = lot id).
const NAMING=(function(){
'use strict';
const LIM={person:24,street:28,building:28};
const cfg={on:1,maxPerKind:400,uniqueStreets:1,uniqueBuildings:1,cellSize:32,snap:3,reach:60,maxCells:6000};
const S={names:{person:new Map(),street:new Map(),building:new Map()},ctx:null,stat:{set:0,cleared:0,rejected:0}};
const KINDS=Object.keys(LIM);
// cleaning: drop control characters and markup, fold dashes to a plain hyphen, collapse spaces, trim, cap length at a word-safe cut
function clean(raw,kind){if(raw==null)return '';let s=String(raw).normalize('NFC');
 s=s.replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u2028-\u202e<>&"`{}\\]/g,'').replace(/[\u2012-\u2015\u2212]/g,'-').replace(/\s+/g,' ').trim();
 const n=LIM[kind]||24;if(s.length>n){s=s.slice(0,n);const i=s.lastIndexOf(' ');if(i>n-8)s=s.slice(0,i);s=s.trim()}
 return s}
const same=(a,b)=>a.toLowerCase()===b.toLowerCase();
function valid(s){return /[A-Za-z\u00c0-\u024f]/.test(s)}
// set a name; an empty name clears it (back to the default). Returns {ok,name,reason}
function set(kind,id,raw){if(!cfg.on||!S.names[kind]||id==null||id==='')return{ok:0,reason:'bad'};id=String(id);const M=S.names[kind],name=clean(raw,kind);
 if(!name){const had=M.delete(id);if(had)S.stat.cleared++;apply(kind,id,null);return{ok:1,name:'',cleared:had}}
 if(!valid(name)){S.stat.rejected++;return{ok:0,reason:'letters'}}
 if(M.size>=cfg.maxPerKind&&!M.has(id)){S.stat.rejected++;return{ok:0,reason:'full'}}
 if((kind==='street'&&cfg.uniqueStreets||kind==='building'&&cfg.uniqueBuildings)){for(const[k,v]of M)if(k!==id&&same(v,name)){S.stat.rejected++;return{ok:0,reason:'taken'}}}
 M.set(id,name);S.stat.set++;apply(kind,id,name);emit('name.set',{kind,id,name});return{ok:1,name}}
function get(kind,id){const M=S.names[kind];return M?M.get(String(id))||null:null}
// display name: the player's name when one is set, else the fallback
function display(kind,id,fallback){return get(kind,id)||fallback||''}
function clear(kind,id){return set(kind,id,'')}
function list(kind){const M=S.names[kind];return M?[...M].map(([id,name])=>({id,name})):[]}
function count(){const o={};for(const k of KINDS)o[k]=S.names[k].size;return o}
function emit(t,d){try{if(S.ctx&&S.ctx.emit)S.ctx.emit(t,d)}catch(e){}}
// push the name onto the live game object (person: a.name and persona; building: lot label; street: nothing to push)
function apply(kind,id,name){const c=S.ctx;if(!c)return;try{
 if(kind==='person'&&c.setPerson){const a=c.findPerson?c.findPerson(id):null;if(a)c.setPerson(a,name)}
 if(kind==='building'&&c.setBuilding)c.setBuilding(id,name)}catch(e){}}
// default (unnamed) display for the Steward ledger and tooltips
function labelFor(kind,id,fallback){const n=get(kind,id);return n?n+(fallback?' ('+fallback+')':''):fallback||''}
// rows for the Steward's ledger: [label,value,detail]
function rows(){const R=[],c=count(),t=c.person+c.street+c.building;R.push(['Names you gave',String(t),c.person+' people, '+c.street+' streets, '+c.building+' buildings']);
 for(const k of KINDS){const L=list(k).slice(0,12);for(const e of L)R.push([k[0].toUpperCase()+k.slice(1),e.name,(S.ctx&&S.ctx.describe?S.ctx.describe(k,e.id):'')||''])}
 return R}
// streets follow the path network. ctx.grid = {w,h,cell(x,z)->index,paved(index)->bool,x(index),z(index)} (the game's paved grid). A street is the connected run of paved
// cells around a point (8-neighbour flood, bounded to cfg.reach m and cfg.maxCells). Its stable id comes from a registry of anchors: the first time a run is named or
// asked about it gets an anchor cell and an id hash(seed, anchor); later any flood containing that anchor is that street (lowest creation order wins when two runs
// merge). Where no path exists within cfg.snap cells, the id falls back to the 32 m grid cell ('c<i>_<j>').
const REG=[];// {id,a:anchor cell,n:creation order}
const cellId=(x,z)=>{const q=cfg.cellSize;return 'c'+Math.floor(x/q)+'_'+Math.floor(z/q)};
function nearPaved(g,c0){const w=g.w,i0=c0%w,j0=c0/w|0,R=cfg.snap;let best=-1,bd=1e9;for(let dj=-R;dj<=R;dj++)for(let di=-R;di<=R;di++){const i=i0+di,j=j0+dj;if(i<0||j<0||i>=w||j>=g.h)continue;const c=j*w+i;if(!g.paved(c))continue;const d=di*di+dj*dj;if(d<bd){bd=d;best=c}}return best}
function flood(g,c0,x0,z0){const w=g.w,seen=new Set([c0]),q=[c0],R2=cfg.reach*cfg.reach;
 for(let h=0;h<q.length&&seen.size<cfg.maxCells;h++){const c=q[h],i=c%w,j=c/w|0;for(let dj=-1;dj<=1;dj++)for(let di=-1;di<=1;di++){if(!di&&!dj)continue;const ii=i+di,jj=j+dj;if(ii<0||jj<0||ii>=w||jj>=g.h)continue;const n=jj*w+ii;if(seen.has(n)||!g.paved(n))continue;
  const dx=g.x(n)-x0,dz=g.z(n)-z0;if(dx*dx+dz*dz>R2)continue;seen.add(n);q.push(n)}}return seen}
const hexH=n=>{let h=2166136261;h=Math.imul(h^n|0,16777619);h^=h>>>13;h=Math.imul(h,2246822519);h^=h>>>16;return(h>>>0).toString(36)};
function streetIdAt(x,z,create){const g=S.ctx&&S.ctx.grid;if(S.ctx&&S.ctx.streetAt){const r=S.ctx.streetAt(x,z);if(r!=null)return String(r)}
 if(!g)return cellId(x,z);const c=nearPaved(g,g.cell(x,z));if(c<0)return cellId(x,z);const set=flood(g,c,g.x(c),g.z(c));
 let hit=null;for(const r of REG)if(set.has(r.a)&&(!hit||r.n<hit.n))hit=r;if(hit)return hit.id;
 if(create===false)return cellId(x,z);let id='s'+hexH((S.ctx.seed?S.ctx.seed():20261126)^(c*2654435761|0));while(REG.some(r=>r.id===id))id+='x';REG.push({id,a:c,n:REG.length});return id}
// names given under grid cells before a path network existed: move each to the street now on that cell (run after load, once paths exist)
function migrateCells(){const M=S.names.street,g=S.ctx&&S.ctx.grid;if(!g)return 0;let n=0;const q=cfg.cellSize;
 for(const[id,nm]of [...M]){const m=/^c(-?\d+)_(-?\d+)$/.exec(id);if(!m)continue;const x=(+m[1]+.5)*q,z=(+m[2]+.5)*q,nid=streetIdAt(x,z,true);if(nid===id||/^c/.test(nid))continue;M.delete(id);if(!M.has(nid))M.set(nid,nm);n++}return n}
// ---------- save, migrate ----------
const VER=2;
function save(){const o={v:VER};for(const k of KINDS)o[k]=[...S.names[k]].slice(0,cfg.maxPerKind);o.reg=REG.slice(0,600).map(r=>[r.id,r.a]);return o}
// legacy shape v0: a flat {personKey:name} object (people only). Anything else loads empty.
const MIGRATE={1:d=>Object.assign({},d,{v:2,reg:[]}),0:d=>d&&Array.isArray(d.person)?Object.assign({v:2,reg:[],street:[],building:[]},d):({v:2,reg:[],person:d&&typeof d==='object'&&!Array.isArray(d)?Object.entries(d):[],street:[],building:[]})};
function load(d,ver){for(const k of KINDS)S.names[k].clear();REG.length=0;if(d==null||typeof d!=='object')return;if(Array.isArray(d))return;if(ver===0||d.v==null&&!Array.isArray(d.person))d=MIGRATE[0](d);else if(ver===1||d.v===1)d=MIGRATE[1](d);
 for(const e of Array.isArray(d.reg)?d.reg.slice(0,600):[])if(Array.isArray(e)&&typeof e[0]==='string'&&Number.isInteger(e[1])&&e[1]>=0)REG.push({id:e[0].slice(0,24),a:e[1],n:REG.length});
 for(const k of KINDS){for(const e of Array.isArray(d[k])?d[k].slice(0,cfg.maxPerKind):[]){if(!Array.isArray(e)||e.length<2)continue;const id=String(e[0]).slice(0,80),n=clean(e[1],k);if(id&&n&&valid(n))S.names[k].set(id,n)}}}
// re-apply every saved name to live objects (call once agents and lots exist; the game wiring does this on a short timer after load)
function applyAll(){let n=migrateCells();for(const k of KINDS)for(const[id,nm]of S.names[k]){apply(k,id,nm);n++}return n}
function install(ctx){S.ctx=ctx;return NAMING}
function reset(){REG.length=0;for(const k of KINDS)S.names[k].clear();S.stat={set:0,cleared:0,rejected:0}}
const NAMING={REG,migrateCells,cfg,S,LIM,KINDS,clean,set,get,display,clear,list,count,rows,labelFor,streetIdAt,save,load,migrate:MIGRATE,applyAll,install,reset,VER};
return NAMING})();
if(typeof module!=='undefined')module.exports=NAMING;
// ---- game wiring (inlined after stories.js; skipped under node) ----
if(typeof OORT!=='undefined'&&typeof agents!=='undefined'&&typeof document!=='undefined'){
 (function(){
  const key=a=>typeof STORY!=='undefined'&&STORY.S&&STORY.S.ctx?STORY.S.ctx.key(a):(a.sid||a.name);
  NAMING.install({seed:()=>typeof WORLD_SEED!=='undefined'?WORLD_SEED:20261126,grid:typeof paved!=='undefined'&&typeof GW!=='undefined'&&typeof CI==='function'?{w:GW,h:typeof GH!=='undefined'?GH:(paved.length/GW|0),cell:(x,z)=>CJ(z)*GW+CI(x),paved:c=>!!paved[c],x:c=>wx(c%GW),z:c=>wz(c/GW|0)}:null,emit:(t,d)=>OORT.emit&&OORT.emit(t,d),
   findPerson:id=>agents.find(a=>key(a)===id)||null,
   setPerson:(a,name)=>{if(!a.nameDefault)a.nameDefault=a.name;const k=key(a);
    if(typeof STORY!=='undefined'&&STORY.rename&&STORY.S.done.has(k))STORY.rename(k,name||a.nameDefault);else a.name=name||a.nameDefault;
    if(a.pn&&!a.pn.generated)a.pn.name=a.name},
   setBuilding:(id,name)=>{const l=typeof lots!=='undefined'?lots.find(x=>String(x.id!=null?x.id:lots.indexOf(x))===id):null;if(l)l.label=name||l.labelDefault||l.label},
   describe:(k,id)=>k==='person'?(((agents.find(a=>key(a)===id)||{}).job)||''):''});
  if(OORT.save&&OORT.save.register)OORT.save.register('naming',{version:NAMING.VER,order:78,save:()=>NAMING.save(),load:d=>{NAMING.load(d);setTimeout(()=>NAMING.applyAll(),1800)},migrate:{0:d=>NAMING.migrate[0](d)}});
  // rename panel: N near a person, building or street, or NAMING.prompt(kind,id,current)
  let box=null;
  function prompt(kind,id,cur,after){if(box)box.remove();box=document.createElement('div');box.setAttribute('role','dialog');box.setAttribute('aria-modal','true');box.setAttribute('aria-label','Name this '+kind);
   box.style.cssText='position:fixed;left:50%;top:30%;transform:translateX(-50%);z-index:60;background:#efe2c0;color:#3a2a14;border:2px solid #8a6a3a;padding:14px 18px;font:15px Georgia,serif;box-shadow:0 6px 24px #0008;min-width:260px';
   box.innerHTML='<div style="margin-bottom:8px">Name this '+kind+'</div><input maxlength="'+NAMING.LIM[kind]+'" style="width:100%;box-sizing:border-box;font:inherit;padding:4px"><div class="nmsg" style="min-height:1.3em;margin:6px 0;font-size:13px" aria-live="polite"></div><button class="ok">Save</button> <button class="no">Cancel</button> <button class="cl">Clear</button>';
   const inp=box.querySelector('input'),msg=box.querySelector('.nmsg');inp.value=cur||'';document.body.appendChild(box);inp.focus();inp.select();
   const close=()=>{if(box){box.remove();box=null}},go=txt=>{const r=NAMING.set(kind,id,txt);if(!r.ok){msg.textContent=r.reason==='taken'?'That name is already used.':r.reason==='letters'?'Use at least one letter.':'Could not save that name.';return}close();if(after)after(r)};
   box.querySelector('.ok').onclick=()=>go(inp.value);box.querySelector('.no').onclick=close;box.querySelector('.cl').onclick=()=>go('');
   inp.addEventListener('keydown',e=>{e.stopPropagation();if(e.key==='Enter')go(inp.value);else if(e.key==='Escape')close()});}
  NAMING.prompt=prompt;
  // N: the person you face (3.6 m), else the building within 15 m, else the street cell you stand in
  function target(){const fx=-Math.sin(yaw),fz=-Math.cos(yaw);let near=null,nd=3.6;
   for(const a of agents){if(typeof el!=='undefined'&&a===el)continue;const dx=a.x-PL.x,dz=a.z-PL.z,d=Math.hypot(dx,dz);if(d<nd&&Math.abs((a.y||0)-PL.y)<4&&(dx*fx+dz*fz)/Math.max(d,.01)>.8){nd=d;near=a}}
   if(near)return{kind:'person',id:key(near),cur:near.name,note:near};
   let L=null,ld=15;if(typeof lots!=='undefined')for(const l of lots)if(l.active&&l.done){const d=Math.hypot(l.x-PL.x,l.z-PL.z);if(d<ld){ld=d;L=l}}
   if(L){const id=String(L.id!=null?L.id:lots.indexOf(L));return{kind:'building',id,cur:NAMING.get('building',id)||L.label||''}}
   const id=NAMING.streetIdAt(PL.x,PL.z,true);return{kind:'street',id,cur:NAMING.get('street',id)||''}}
  addEventListener('keydown',e=>{if(e.code!=='KeyN'||e.ctrlKey||e.metaKey||e.altKey||box||typeof started==='undefined'||!started)return;const t=e.target&&e.target.tagName;if(t==='INPUT'||t==='TEXTAREA')return;
   const g=target();e.preventDefault();e.stopPropagation();prompt(g.kind,g.id,g.cur)},true);
  window.__NAMING=NAMING})()}
