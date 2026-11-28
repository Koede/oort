// ---------- wire-steward.js: the Steward's in-character tips (modules/steward.js) ----------
const ST_=STEW.create({seed:()=>WORLD_SEED,keys:{key_ledger:'L',key_log:'J',key_speed:'T',key_pin:'P'}});
const stCard=document.createElement('div');stCard.style.cssText='position:fixed;left:14px;bottom:70px;z-index:4;max-width:330px;background:linear-gradient(180deg,#efe3c2,#e2d2a8);color:#3a2a18;border:1px solid #a98a52;border-left:4px solid #8a5a2b;border-radius:4px;padding:8px 12px;font:15px/1.35 Georgia,serif;box-shadow:0 3px 12px rgba(0,0,0,.4);pointer-events:none;display:none';document.body.appendChild(stCard);
let stHide=0;
const stNear=()=>{const a=agents.find(a=>a.name==='Halvard Oake');return !!a&&Math.hypot(a.x-PL.x,a.z-PL.z)<6};
const stSnap=()=>{const sy=document.getElementById('say');let o={};try{const op=typeof OP!=='undefined'&&OP.S&&OP.S.stage;o.openingActive=!!op&&op!=='free'&&op!=='close'}catch(e){}
 o.inDialogue=!!(sy&&!sy.hidden);o.paused=!!(window.OORT&&OORT.paused);o.stewardNear=stNear();
 try{o.houses=lots.filter(l=>l.done&&l.kind==='hall').length;o.sites=lots.filter(l=>l.active&&!l.done).length;o.people=agents.length;o.torrent=!!(OORT.weather&&OORT.weather.torrent)}catch(e){}
 try{if(typeof __OV!=='undefined'){o.beds=__OV.townBeds();o.cove=agents.filter(a=>a.shanty).length}}catch(e){}return o};
OORT.on('frame','steward',dt=>{if(!started)return;if(stHide>0){stHide-=dt;if(stHide<=0)stCard.style.display='none'}
 for(const a of ST_.tick(dt,stSnap())||[]){
  if(a.k==='say'||a.type==='say'||a.say){say('Halvard Oake',a.text||'',a.ms?a.ms/1000:14)}
  else if(a.k==='note'||a.type==='note'||a.note){stCard.innerHTML='<b style="font-family:var(--display);letter-spacing:.08em;font-size:13px;color:#7a4a1c">'+(a.title||'The Steward')+'</b><br>'+(a.text||'');stCard.style.display='block';stHide=(a.ms||14000)/1000}
  else if(a.k==='hide'||a.type==='hide'){stCard.style.display='none'}}});
OORT.save.register('steward',{version:1,order:96,save:()=>ST_.state(),load:v=>{try{ST_.load(v)}catch(e){}}});
window.__STEW=ST_;
