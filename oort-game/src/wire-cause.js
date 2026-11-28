// ---------- wire-cause.js: the cause log (Forest 27 Nov: the ledger lists cause chains, townsfolk gossip about them) ----------
// Systems write: OORT.cause.log({sys,kind,text,mag,ref,n}) or OORT.cause.log(text,{sys,tag}). Readers: OORT.cause.recent(n,filter), OORT.cause.chain(ref).
(function(){
const CL={list:[],cap:240,seq:0};
function norm(a,b){let e;if(a&&typeof a==='object')e=Object.assign({},a);else e=Object.assign({},b||{},{text:String(a==null?'':a)});
 if(!e.text)return null;e.sys=e.sys||'misc';e.kind=e.kind||e.tag||'';e.text=String(e.text).slice(0,200);e.id=++CL.seq;e.day=typeof day==='number'?day:0;e.h=OORT.clock&&OORT.clock.hour!=null?Math.round(OORT.clock.hour*10)/10:0;return e}
OORT.cause={
 log(a,b){const e=norm(a,b);if(!e)return null;CL.list.push(e);if(CL.list.length>CL.cap)CL.list.splice(0,CL.list.length-CL.cap);try{OORT.emit('cause.logged',e)}catch(x){}return e},
 recent(n,f){let l=CL.list;if(f)l=l.filter(typeof f==='function'?f:e=>e.sys===f||e.kind===f);return l.slice(-(n||10))},
 chain(ref){return CL.list.filter(e=>e.ref===ref||e.id===ref)},
 all:()=>CL.list};
OORT.save.register('cause',{version:1,order:97,save:()=>({v:1,seq:CL.seq,list:CL.list.slice(-120)}),load:d=>{if(!d||!Array.isArray(d.list))return;CL.list=d.list.filter(e=>e&&e.text).slice(-CL.cap);CL.seq=d.seq||CL.list.length},migrate:{0:d=>({v:1,seq:0,list:Array.isArray(d)?d:[]})}});
window.__CAUSE=OORT.cause;
})();
