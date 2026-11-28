// ---------- shopui: parchment shop and haggle screens (Forest, 27 Nov 2026: parchment-styled panels) ----------
// The shop talk (menu, goods, one good, buying, prices, haggling) already runs through the dialogue panel #say, which wire-hud.js made parchment but
// whose options are still a plain numbered list. This module dresses SHP-* graphs only: a ledger header (keeper, shop, purse), the menu as tiles, the goods as
// a price list with dotted leaders, Buy as a real button, and the haggle as three bid buttons with a patience meter and a wax seal when you win a discount.
// It changes NO game logic: options, keys 1 to 9, clicks (.dopt with data-i) and the seeded haggle roll all stay as they are. It watches #say with a
// MutationObserver, so it works whatever order dlg.js, dlg-b4.js and bazaar.js wrap gShow in. Other dialogue is untouched.
// Pure builders (kind, goods, stakes, pips, build) are node-testable: require('./shopui.js'). The wiring block is skipped under node.
const SHOPUI=(()=>{
const esc=s=>String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
const QUIET=/^(Back|Back to the goods|Goodbye|Leave it)$/;
const C={showStake:true,maxFail:3,bids:[['Lowball',.30],['Fair',.15],['Small ask',.05]]};
// what kind of shop node is this? ids come from shopG and b4Haggle: m menu, g goods, s0.. one good, y0.. bought, p prices, h haggle, b00..b22 bids, c0.. compliment, w walk away, b goodbye
function kind(id){id=String(id);if(id==='m')return'menu';if(id==='g')return'goods';if(/^s\d+$/.test(id))return'good';if(/^y\d+$/.test(id))return'bought';if(id==='p')return'prices';
 if(id==='h'||id==='w'||/^b\d\d$/.test(id)||/^c\d$/.test(id))return'haggle';if(id==='b')return'bye';return'other'}
// "Name · 3 shells" (price is whatever fmtC printed after the last ' · ')
function splitGood(t){const i=String(t).lastIndexOf(' · ');return i<0?[String(t),'']:[t.slice(0,i),t.slice(i+3)]}
// patience pips: B4.maxFail minus fails today; a win or a lock empties the meter's urgency
function pips(h,max=C.maxFail){const f=h&&typeof h.fails==='number'?h.fails:0;const left=Math.max(0,max-f);return{left,max,won:!!(h&&h.won),lock:!!(h&&h.lock)}}
function stake(label){const b=C.bids.find(x=>x[0]===label);return b?Math.round(b[1]*100):null}
// build the option block. opts = [[text,node]...] exactly as exO.o. returns html
function buildOpts(k,opts){
 const row=(t,i,cls,inner)=>`<div class="dopt ${cls}" data-i="${i}" role="button" tabindex="0"><b>${i+1}</b>${inner}</div>`;
 const prim=[],quiet=[];opts.forEach((o,i)=>{(QUIET.test(o[0])?quiet:prim).push([o,i])});
 let h='';
 if(k==='menu'){h+='<div class="shop-opts shop-menu">'+prim.map(([o,i])=>row(o[0],i,'shop-tile','<span>'+esc(o[0])+'</span>')).join('')+'</div>'}
 else if(k==='goods'){h+='<div class="shop-opts shop-list">'+prim.map(([o,i])=>{const[n,p]=splitGood(o[0]);return row(o[0],i,'shop-row','<span class="gn">'+esc(n)+'</span><span class="lead"></span><span class="pr">'+esc(p)+'</span>')}).join('')+'</div>'}
 else if(k==='good'||k==='bought'){h+='<div class="shop-opts shop-acts">'+prim.map(([o,i])=>row(o[0],i,'shop-buy','<span>'+esc(o[0])+'</span>')).join('')+'</div>'}
 else if(k==='haggle'){h+='<div class="shop-opts shop-bids">'+prim.map(([o,i])=>{const s=C.showStake?stake(o[0]):null;return row(o[0],i,'shop-bid','<span>'+esc(o[0])+'</span>'+(s?'<small>up to '+s+'% off</small>':''))}).join('')+'</div>'}
 else h+='<div class="shop-opts shop-acts">'+prim.map(([o,i])=>row(o[0],i,'shop-buy','<span>'+esc(o[0])+'</span>')).join('')+'</div>';
 if(quiet.length)h+='<div class="shop-foot">'+quiet.map(([o,i])=>row(o[0],i,'shop-link','<span>'+esc(o[0])+'</span>')).join('')+'</div>';
 return h}
function buildHead(keeper,shop,purse){return'<div class="shop-head"><span class="shop-keeper">'+esc(keeper)+'</span>'+(shop?'<span class="shop-name">'+esc(shop)+'</span>':'')+(purse?'<span class="shop-purse" title="Your purse">'+esc(purse)+'</span>':'')+'</div>'}
function buildMeter(p,dsc){
 if(p.won)return'<div class="shop-meter won"><span class="seal">'+(dsc?Math.round(dsc*100)+'%':'&#10003;')+'</span><span>A bargain struck for today.</span></div>';
 if(p.lock)return'<div class="shop-meter lock"><span class="seal">&times;</span><span>No more bargaining today.</span></div>';
 let d='';for(let i=0;i<p.max;i++)d+='<i class="pip'+(i<p.left?' on':'')+'"></i>';
 return'<div class="shop-meter"><span class="lbl">Their patience</span><span class="pips" aria-label="'+p.left+' of '+p.max+' left">'+d+'</span></div>'}
const CSS=`
#say.shop{--pc:var(--parch,#efe3c2);--pc2:var(--parch2,#e2d2a8);--ink:var(--ink,#3a2a18);--dim:var(--inkdim,#6b5436);max-width:700px;max-height:58vh;overflow-y:auto;overscroll-behavior:contain;
 background:url("data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='160' height='160'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='.8' numOctaves='2' seed='4'/><feColorMatrix values='0 0 0 0 .35  0 0 0 0 .25  0 0 0 0 .1  0 0 0 .09 0'/></filter><rect width='160' height='160' filter='url(%23n)'/></svg>"),linear-gradient(180deg,var(--pc),var(--pc2));
 border:1px solid #a98a52;border-left:4px solid #8a5a2b;border-radius:4px;padding:10px 16px 12px}
#say.shop>b:first-child{display:none}
#say .shop-head{display:flex;align-items:baseline;gap:10px;flex-wrap:wrap;border-bottom:2px double rgba(120,80,30,.45);padding-bottom:4px;margin-bottom:8px}
#say .shop-keeper{font-family:var(--display,Georgia,serif);font-size:13px;letter-spacing:.14em;text-transform:uppercase;color:#7a4a1c;font-weight:700}
#say .shop-name{font-style:italic;color:var(--dim);font-size:.9em}
#say .shop-purse{margin-left:auto;font-size:.82em;color:#5a3a12;border:1px solid #a98a52;border-radius:999px;padding:1px 10px;background:rgba(255,248,225,.55);box-shadow:inset 0 0 6px rgba(120,80,30,.15)}
#say .shop-purse:before{content:"";display:inline-block;width:.7em;height:.7em;border-radius:50%;margin-right:.45em;vertical-align:-.05em;background:radial-gradient(circle at 35% 30%,#f3d58a,#b98a2d 70%);box-shadow:0 0 0 1px #8a6a1c}
#say .shop-opts{margin-top:10px;font-size:15px;display:grid;gap:6px}
#say .shop-menu{grid-template-columns:repeat(auto-fit,minmax(190px,1fr))}
#say .shop-bids{grid-template-columns:repeat(auto-fit,minmax(150px,1fr))}
#say .shop-acts{grid-template-columns:repeat(auto-fit,minmax(170px,max-content))}
#say .dopt{cursor:pointer;pointer-events:auto}
#say .dopt>b{display:inline-flex;align-items:center;justify-content:center;min-width:1.35em;height:1.35em;margin-right:.55em;border-radius:3px;border:1px solid rgba(138,90,43,.55);background:rgba(255,248,225,.6);color:#7a3f12;font:700 .78em/1 var(--display,Georgia,serif);letter-spacing:0;padding:0}
#say.shop{color:#3a2a18}#say.shop>*:not(.shop-head):not(.shop-opts):not(.shop-meter){color:var(--ink)}#say.shop i{font-style:italic;color:#4a3414}
#say .shop-tile,#say .shop-bid,#say .shop-buy{display:flex;align-items:center;flex-wrap:wrap;padding:9px 12px;border:1px solid #a98a52;border-radius:4px;background:linear-gradient(180deg,rgba(255,250,232,.8),rgba(226,208,160,.7));color:#3a2a18;box-shadow:0 1px 0 rgba(255,255,255,.5) inset,0 1px 2px rgba(60,35,10,.25);min-height:40px}
#say .shop-buy{background:linear-gradient(180deg,#f0d48a,#d0a24c);border-color:#8a6a1c;font-weight:700}
#say .shop-bid{flex-direction:row}#say .shop-bid small{flex-basis:100%;margin:2px 0 0 1.9em;font-size:.78em;color:var(--dim);font-style:italic}
#say .shop-tile:hover,#say .shop-bid:hover,#say .shop-buy:hover,#say .shop-tile:focus-visible,#say .shop-bid:focus-visible,#say .shop-buy:focus-visible{background:linear-gradient(180deg,#fff6d4,#ecd69a);outline:2px solid #8a5a2b;outline-offset:1px}
#say .shop-list{gap:0;border-top:1px solid rgba(120,80,30,.3)}
#say .shop-row{display:flex;align-items:baseline;padding:6px 6px;border-bottom:1px solid rgba(120,80,30,.3);min-height:36px;align-items:center}
#say .shop-row .gn{font-weight:600}#say .shop-row .lead{flex:1;border-bottom:2px dotted rgba(90,60,25,.5);margin:0 .6em;transform:translateY(-.25em);min-width:20px}
#say .shop-row .pr{color:#6a3d0e;font-variant-numeric:tabular-nums;font-weight:700;white-space:nowrap}
#say .shop-row:hover,#say .shop-row:focus-visible{background:rgba(120,80,30,.14);outline:none;box-shadow:inset 3px 0 0 #8a5a2b}
#say .shop-foot{display:flex;gap:18px;margin-top:8px;padding-top:6px;border-top:1px dashed rgba(120,80,30,.35)}
#say .shop-link{color:var(--dim);font-size:.92em;padding:3px 2px;text-decoration:underline dotted;text-underline-offset:3px}
#say .shop-link:hover,#say .shop-link:focus-visible{color:#7a3f12;outline:none}
#say .shop-link>b{background:transparent;border-color:rgba(138,90,43,.35)}
#say .shop-meter{display:flex;align-items:center;gap:10px;margin:8px 0 0;font-size:.88em;color:var(--dim)}
#say .shop-meter .pips{display:inline-flex;gap:5px}
#say .shop-meter .pip{width:11px;height:11px;border-radius:50%;border:1.5px solid #8a5a2b;background:transparent}#say .shop-meter .pip.on{background:#b98a2d;box-shadow:0 0 0 1px #8a6a1c inset}
#say .shop-meter .seal{display:inline-flex;align-items:center;justify-content:center;width:2.3em;height:2.3em;border-radius:50%;background:radial-gradient(circle at 35% 30%,#b3402f,#7a2218);color:#fbe9d0;font:700 .8em Georgia,serif;box-shadow:0 1px 3px rgba(0,0,0,.4),inset 0 0 0 2px rgba(255,255,255,.18)}
#say .shop-meter.lock .seal{background:radial-gradient(circle at 35% 30%,#7a7468,#4a463e)}
html.stg-hc #say.shop{background:#fffbea;border:2px solid #000}html.stg-hc #say.shop *{color:#000!important}html.stg-hc #say .shop-tile,html.stg-hc #say .shop-bid,html.stg-hc #say .shop-buy{border:2px solid #000;background:#fff}
@media (pointer:coarse){#say .shop-tile,#say .shop-bid,#say .shop-buy{min-height:46px}#say .shop-row{min-height:44px}}
@media (max-width:560px){#say.shop{max-height:62vh;padding:8px 10px}#say .shop-menu,#say .shop-bids{grid-template-columns:1fr 1fr}}
`;
const API={C,CSS,esc,kind,splitGood,pips,stake,buildOpts,buildHead,buildMeter,QUIET};
if(typeof module!=='undefined')module.exports=API;
return API})();
// ---- game wiring (browser only, inlined in the game closure; order does not matter) ----
if(typeof OORT!=='undefined'&&typeof document!=='undefined'&&document.getElementById('say')&&typeof exO!=='undefined'){
 const st=document.createElement('style');st.id='shopui-css';st.textContent=SHOPUI.CSS;document.head.appendChild(st);
 if(typeof B4!=='undefined'&&B4.bid){SHOPUI.C.bids=B4.bid.map(b=>[b[0],b[1]]);SHOPUI.C.maxFail=B4.maxFail||3}
 const say_=document.getElementById('say');let busy=false;
 const purse=()=>{try{return typeof EC!=='undefined'&&EC&&EC.player?fmtC(EC.player.v):''}catch(e){return''}};
 const dress=()=>{if(busy)return;busy=true;try{
  const g=exO&&exO.g,shop=g&&/^SHP/.test(g.id||'');
  if(!shop||say_.hidden||!exO.o){say_.classList.remove('shop');return}
  if(say_.querySelector('.shop-mark'))return;
  const S=(typeof DLG!=='undefined'&&DLG.shops||[]).find(x=>x.id===g.id)||{},k=SHOPUI.kind(exO.id),opts=exO.o;
  const first=say_.firstElementChild,keeper=first&&first.tagName==='B'?first.textContent:(S.keeper||'');
  const cont=[].slice.call(say_.children).reverse().find(c=>c.querySelector&&c.querySelector('.dopt'));if(!cont)return;
  let meter='';if(k==='haggle'){const h=S.h2&&S.h2.day===(typeof day!=='undefined'?day:-1)?S.h2:null;meter=SHOPUI.buildMeter(SHOPUI.pips(h,SHOPUI.C.maxFail),S.dsc)}
  cont.outerHTML=meter+SHOPUI.buildOpts(k,opts)+'<i class="shop-mark" hidden></i>';
  if(first&&first.tagName==='B')first.outerHTML=SHOPUI.buildHead(keeper,S.name,purse());else say_.insertAdjacentHTML('afterbegin',SHOPUI.buildHead(keeper,S.name,purse()));
  say_.classList.add('shop');say_.scrollTop=0;
 }finally{busy=false}};
 new MutationObserver(dress).observe(say_,{childList:true});
 say_.addEventListener('keydown',e=>{if((e.key==='Enter'||e.key===' ')&&e.target.classList&&e.target.classList.contains('dopt')){e.preventDefault();e.target.click()}});
 window.SHOPUI=SHOPUI;OORT.shopui=SHOPUI;
}
