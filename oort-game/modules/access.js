// ---------- access.js: accessibility extras (colour-blind modes, sound subtitles, read-aloud) added to the Settings page (O) ----------
// Text size, high contrast, easy-read font, reduced motion and key remapping already live in settings.js. This module adds the
// rest of Forest's "core plus extras" list as one more Settings section: colour-blind assist (protan, deutan, tritan, greyscale,
// strength), subtitles for sounds (captions for chimes, bells, thuds, coins and tool tapping), and read-aloud of what people say and
// what the town log says (browser speech, rate, voice, a repeat key). Saved inside settings.js's own storage (STG.o.ax, i.e.
// localStorage 'oort.settings2'); never touches the seed, the save file or the layout. Inline AFTER settings.js, before
// "// ---------- seed the city ----------". See access.ADOPT.md. Declares only AX* names.
// Reads (all optional, guarded): STG, stgSave, QO (text size), tone, $, OORT.on, speechSynthesis.
var AX={o:{cb:'off',cbs:100,subs:0,read:'off',rate:100,voice:''},caps:[],pend:null,last:'',lastAt:0,ready:0,spoke:'',voices:[]};
const AX_K='oort.access1';
const AX_CB=[['off','Off'],['prot','Red-weak (protan)'],['deut','Green-weak (deutan)'],['trit','Blue-weak (tritan)'],['grey','Greyscale']];
const AX_READ=[['off','Off'],['talk','Conversations and cards'],['all','Conversations, cards and town log']];
// Machado 2009 simulation matrices (severity 1.0). Daltonize: out = rgb + k * Shift * (rgb - simulated), which pushes the lost
// colour difference into channels the viewer can still tell apart.
const AX_SIM={prot:[[.152286,1.052583,-.204868],[.114503,.786281,.099216],[-.003882,-.048116,1.051998]],
 deut:[[.367322,.860646,-.227968],[.280085,.672501,.047413],[-.011820,.042940,.968881]],
 trit:[[1.255528,-.076749,-.178779],[-.078411,.930809,.147602],[.004733,.691367,.303900]]};
const AX_SHIFT={prot:[[0,0,0],[.7,1,0],[.7,0,1]],deut:[[0,0,0],[.7,1,0],[.7,0,1]],trit:[[1,.7,0],[0,1,.7],[0,0,0]]}; // shifts error into G,B (red/green) or R,G (blue/yellow)
function axMul(a,b){const r=[[0,0,0],[0,0,0],[0,0,0]];for(let i=0;i<3;i++)for(let j=0;j<3;j++)for(let k=0;k<3;k++)r[i][j]+=a[i][k]*b[k][j];return r}
// 3x3 colour matrix for a mode; null when off. strength is 0..100.
function axMatrix(mode,strength){
 const k=Math.max(0,Math.min(1,(strength==null?100:strength)/100));
 if(mode==='grey'){const l=[.2126,.7152,.0722],I=[[1,0,0],[0,1,0],[0,0,1]],g=[l,l,l];return I.map((row,i)=>row.map((v,j)=>v*(1-k)+g[i][j]*k))}
 const S=AX_SIM[mode],M=AX_SHIFT[mode];if(!S)return null;
 const err=[[1,0,0],[0,1,0],[0,0,1]].map((row,i)=>row.map((v,j)=>v-S[i][j])),add=axMul(M,err);
 return[[1,0,0],[0,1,0],[0,0,1]].map((row,i)=>row.map((v,j)=>v+k*add[i][j]))}
function axMatrixAttr(m){return m.map(r=>r.map(v=>+v.toFixed(5)).join(' ')+' 0 0').join(' ')+' 0 0 0 1 0'} // 4x5 for feColorMatrix
// ---------- sound captions: tone(f,d,v,t0) calls arriving together form one sound; classify the group ----------
const AX_SND=[ // [test(first,all), caption]; first match wins
 [(t,a)=>t.d>=2&&t.f>=600&&t.f<=640,'[Low bell] The river changes voice'],
 [(t,a)=>a.some(x=>x.f===784)&&a.some(x=>x.f===587),'[Rising chime] Someone new joins the town'],
 [(t,a)=>t.f===523&&a.some(x=>x.f===659),'[Soft two-note chime] News in town'],
 [(t,a)=>t.f>=860&&t.f<=900&&t.d>=.8,'[Bright bell] The hoist bell rings'],
 [(t,a)=>t.f>=85&&t.f<=170&&t.d>=.15&&t.d<.5&&a.length>=2&&a[1].f>t.f,'[Low clank] The hoist moves'],
 [(t,a)=>t.f<=210&&t.d>=.15,'[Dull thud] Stone falls'],
 [(t,a)=>t.f>=980&&t.f<=1000&&t.d<=.3,'[Coin clink] A purchase'],
 [(t,a)=>t.f>=1500&&t.d<=.5&&t.d>.12,'[High ping] A pattern is paid for'],
 [(t,a)=>t.d<=.12,'[Tapping] Builders at work nearby'],
 [(t,a)=>t.f<260,'[Low tone]'],[(t,a)=>t.f<760,'[Soft chime]'],[(t,a)=>true,'[Bright chime]']];
function axClassify(tones){if(!tones||!tones.length)return'';const t=tones[0];for(const r of AX_SND)if(r[0](t,tones))return r[1];return''}
const AX_RATE={'[Tapping] Builders at work nearby':20000}; // ms between repeats; everything else uses 1500
function axCaption(text,now){ // returns true when shown (rate limited by text)
 if(!text)return false;now=now==null?Date.now():now;
 const gap=AX_RATE[text]||1500,prev=AX.caps.find(c=>c.text===text);
 if(prev&&now-prev.at<gap)return false;
 if(prev){prev.at=now;prev.until=now+5500}else AX.caps.push({text,at:now,until:now+5500});
 while(AX.caps.length>3)AX.caps.shift();axDrawCaps();return true}
function axTone(f,d,v,t0){ // called from the wrapped tone(); groups calls made within ~90 ms
 if(!AX.o.subs)return;
 if(!AX.pend){AX.pend=[];setTimeout(()=>{const g=AX.pend;AX.pend=null;if(AX.o.subs)axCaption(axClassify(g))},90)}
 AX.pend.push({f:Math.round(f),d:d==null?1.6:d,v:v,t0:t0||0})}
function axDrawCaps(){if(typeof document==='undefined')return;let e=document.getElementById('axcap');
 if(!e){e=document.createElement('div');e.id='axcap';e.setAttribute('role','log');e.setAttribute('aria-live','polite');e.setAttribute('aria-label','Sound captions');document.body.appendChild(e)}
 e.hidden=!AX.o.subs||!AX.caps.length;e.innerHTML=AX.caps.map(c=>`<div>${String(c.text).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;')}</div>`).join('')}
function axExpire(now){const n=AX.caps.length;AX.caps=AX.caps.filter(c=>c.until>(now==null?Date.now():now));if(AX.caps.length!==n)axDrawCaps()}
// ---------- read-aloud ----------
function axPlain(s){return String(s==null?'':s).replace(/<\/b>/gi,' ').replace(/<(i|em|strong|span|b)(\s[^>]*)?>|<\/(i|em|strong|span)>/gi,'').replace(/<[^>]*>/g,' ').replace(/&nbsp;/g,' ').replace(/&amp;/g,'&').replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/\s+/g,' ').replace(/ ([.,;:!?])/g,'$1').trim()}
function axSpeak(text,interrupt){
 const t=axPlain(text);if(!t||typeof speechSynthesis==='undefined')return false;
 AX.spoke=t;
 try{if(interrupt!==false)speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(t);u.rate=Math.max(.5,Math.min(2,AX.o.rate/100));
  if(AX.o.voice){const v=axVoices().find(x=>x.name===AX.o.voice);if(v)u.voice=v}speechSynthesis.speak(u);return true}catch(e){return false}}
function axVoices(){try{const v=speechSynthesis.getVoices();if(v&&v.length)AX.voices=v}catch(e){}return AX.voices||[]}
function axRead(text,kind){ // kind 'talk' (say box) or 'log'; honours the read mode and drops repeats
 if(AX.o.read==='off')return false;if(kind==='log'&&AX.o.read!=='all')return false;
 const t=axPlain(text),now=Date.now();if(!t)return false;
 if(t===AX.last&&now-AX.lastAt<1500)return false;AX.last=t;AX.lastAt=now;
 if(kind==='log'){try{if(speechSynthesis.speaking||speechSynthesis.pending)return false}catch(e){}return axSpeak(t,false)}
 return axSpeak(t,true)}
// ---------- applying the options ----------
function axApply(){
 if(typeof document==='undefined')return;
 const h=document.documentElement;let svg=document.getElementById('axsvg');
 const m=AX.o.cb!=='off'?axMatrix(AX.o.cb,AX.o.cbs):null;
 if(m){if(!svg){svg=document.createElementNS('http://www.w3.org/2000/svg','svg');svg.id='axsvg';svg.setAttribute('width','0');svg.setAttribute('height','0');svg.setAttribute('aria-hidden','true');svg.style.cssText='position:absolute;width:0;height:0';
  svg.innerHTML='<filter id="axcb" color-interpolation-filters="sRGB"><feColorMatrix id="axcbm" type="matrix" values="1 0 0 0 0 0 1 0 0 0 0 0 1 0 0 0 0 0 1 0"/></filter>';document.body.appendChild(svg)}
  const f=document.getElementById('axcbm');if(f)f.setAttribute('values',axMatrixAttr(m));h.style.filter='url(#axcb)'}
 else if(/axcb/.test(h.style.filter))h.style.filter='';
 axDrawCaps();AX.ready=1}
function axStyle(){if(typeof document==='undefined'||document.getElementById('axcss'))return;const s=document.createElement('style');s.id='axcss';s.textContent=`
#axcap{position:fixed;left:50%;bottom:12%;transform:translateX(-50%);z-index:11;max-width:min(92vw,36em);pointer-events:none;text-align:center;font-size:calc(16px*var(--axts,1))}
#axcap[hidden]{display:none}
#axcap div{display:inline-block;margin:2px 0;padding:3px 10px;background:rgba(0,0,0,.82);color:#fff;border-radius:4px;line-height:1.35}
#axsec .r{display:flex;flex-wrap:wrap;align-items:center;gap:4px 6px;margin:3px 0}#axsec .r>b{min-width:150px;font-weight:600}
#axsec button[aria-pressed=true]{outline:2px solid var(--brass,#c79a4b);background:rgba(199,154,75,.22)}
#axsec button{margin:1px;padding:5px 10px;min-height:34px}#axsec label{display:block;margin:3px 0}
html.stg-hc #axsec button{border:2px solid #fff!important}`;document.head.appendChild(s)}
// ---------- settings dialog section ----------
function axBtn(k,v,label,cur){return`<button type="button" data-ax-k="${k}" data-ax-v="${v}" aria-pressed="${String(cur)===String(v)}">${label}</button>`}
function axHtml(){const O=AX.o,vs=axVoices(),can=typeof speechSynthesis!=='undefined';
 const vi=vs.findIndex(v=>v.name===O.voice),vn=vi>=0?vs[vi].name:'Browser default';
 return`<h3>Colour, sound and speech</h3>
<div class="r" role="group" aria-label="Colour-blind assist"><b>Colour-blind assist</b>${AX_CB.map(c=>axBtn('cb',c[0],c[1],O.cb)).join('')}</div>
${O.cb!=='off'?`<div class="r" role="group" aria-label="Assist strength"><b>Assist strength</b>${[40,70,100].map(v=>axBtn('cbs',v,v+'%',O.cbs)).join('')}</div>`:''}
<p class="n">Re-colours the whole screen so reds and greens, or blues and yellows, stay apart. It does not change the world or the save.</p>
<label><input type="checkbox" data-ax-t="subs" ${O.subs?'checked':''}> Subtitles for sounds (describes chimes, bells, thuds, coins and tool tapping)</label>
<div class="r" role="group" aria-label="Read aloud"><b>Read aloud</b>${can?AX_READ.map(c=>axBtn('read',c[0],c[1],O.read)).join(''):'Not supported by this browser.'}</div>
${can&&O.read!=='off'?`<div class="r" role="group" aria-label="Speech rate"><b>Speech rate</b>${[75,100,125,150].map(v=>axBtn('rate',v,v+'%',O.rate)).join('')}</div>
<div class="r"><b>Voice</b><span>${vn}</span><button type="button" data-ax-a="voice">Next voice</button><button type="button" data-ax-a="test">Test voice</button></div>
<p class="n">Press R in the game to hear the last message again.</p>`:''}
<div class="r"><button type="button" data-ax-a="reset">Reset this section</button></div>`}
function axSection(){let p=document.getElementById('stg');if(!p||document.getElementById('axsec'))return;
 const keys=[...p.querySelectorAll('h3')].find(h=>/^keys$/i.test(h.textContent.trim())),d=document.createElement('div');d.id='axsec';d.innerHTML=axHtml();
 if(keys)keys.parentNode.insertBefore(d,keys);else p.appendChild(d)}
function axRedraw(){const d=document.getElementById('axsec');if(!d)return;const a=document.activeElement,id=a&&d.contains(a)?[a.dataset.axK,a.dataset.axV,a.dataset.axA,a.dataset.axT]:null;
 d.innerHTML=axHtml();if(id){const sel=[id[0]&&`[data-ax-k="${id[0]}"][data-ax-v="${id[1]}"]`,id[2]&&`[data-ax-a="${id[2]}"]`,id[3]&&`[data-ax-t="${id[3]}"]`].filter(Boolean)[0];const n=sel&&d.querySelector(sel);if(n)n.focus()}}
function axSave(){try{if(typeof STG!=='undefined'&&typeof stgSave==='function'){STG.o.ax=Object.assign({},AX.o);stgSave()}else localStorage.setItem(AX_K,JSON.stringify(AX.o))}catch(e){}}
function axLoad(){try{const o=typeof STG!=='undefined'&&STG.o&&STG.o.ax?STG.o.ax:JSON.parse(localStorage.getItem(AX_K)||'null');if(o)for(const k in AX.o)if(k in o&&typeof o[k]===typeof AX.o[k])AX.o[k]=o[k]}catch(e){}
 if(!AX_CB.some(c=>c[0]===AX.o.cb))AX.o.cb='off';if(![40,70,100].includes(AX.o.cbs))AX.o.cbs=100}
function axClick(e){const b=e.target.closest&&e.target.closest('button');if(!b||b.dataset.axK==null&&b.dataset.axA==null)return;e.stopPropagation();
 const a=b.dataset.axA;
 if(a==='reset'){Object.assign(AX.o,{cb:'off',cbs:100,subs:0,read:'off',rate:100,voice:''});try{speechSynthesis.cancel()}catch(x){}}
 else if(a==='test')axSpeak('Welcome to Oort. The river is steady today.',true);
 else if(a==='voice'){const vs=axVoices();if(vs.length){const i=vs.findIndex(v=>v.name===AX.o.voice);AX.o.voice=vs[(i+1)%vs.length].name;axSpeak('This is the voice you chose.',true)}}
 else{const k=b.dataset.axK,v=b.dataset.axV;AX.o[k]=typeof AX.o[k]==='number'?+v:v;if(k==='read'&&v==='off'){try{speechSynthesis.cancel()}catch(x){}}}
 axSave();axApply();axRedraw()}
function axChange(e){const t=e.target;if(!t.dataset||t.dataset.axT==null)return;e.stopPropagation();AX.o[t.dataset.axT]=t.checked?1:0;if(!AX.o.subs){AX.caps=[];axDrawCaps()}axSave();axApply();axRedraw()}
function axWatchDialog(){ // settings.js builds #stg lazily and re-renders it with innerHTML, so re-add the section on each render
 const hook=p=>{if(p._ax)return;p._ax=1;p.addEventListener('click',axClick,true);p.addEventListener('change',axChange,true);new MutationObserver(()=>axSection()).observe(p,{childList:true});axSection()};
 const p=document.getElementById('stg');if(p){hook(p);return}
 const mo=new MutationObserver(()=>{const q=document.getElementById('stg');if(q){mo.disconnect();hook(q)}});mo.observe(document.body,{childList:true})}
function axWatchText(){ // dialogue and cards arrive in #say; the town log in #log
 const say=document.getElementById('say'),lg=document.getElementById('log');
 if(say)new MutationObserver(()=>{if(!say.hidden)axRead(say.innerHTML,'talk')}).observe(say,{childList:true,characterData:true,subtree:true,attributes:true,attributeFilter:['hidden']});
 if(lg)new MutationObserver(()=>{const f=lg.firstElementChild;if(f)axRead(f.innerHTML,'log')}).observe(lg,{childList:true})}
function axKey(e){if(e.code!=='KeyR'||e.repeat||e.ctrlKey||e.metaKey||e.altKey||AX.o.read==='off')return;
 const t=e.target;if(t&&/^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName))return;if(typeof STG!=='undefined'&&STG.open)return;
 if(AX.spoke||AX.last)axSpeak(AX.spoke||AX.last,true)}
function axFrame(dt){axExpire();if(typeof QO!=='undefined'&&QO&&QO.text)document.documentElement.style.setProperty('--axts',String(QO.text/100))}
function axWrapTone(){try{if(typeof tone!=='function'||tone._ax)return;const orig=tone;const w=function(f,d,v,t0){try{axTone(f,d,v,t0)}catch(e){}return orig.apply(this,arguments)};w._ax=1;tone=w}catch(e){}} // tone is a function declaration in the game closure; assignment is allowed in sloppy mode
function axInit(){axLoad();axStyle();axApply();axWatchDialog();axWatchText();axWrapTone();addEventListener('keydown',axKey);
 try{if(typeof speechSynthesis!=='undefined'&&speechSynthesis.addEventListener)speechSynthesis.addEventListener('voiceschanged',()=>{axVoices();axRedraw()})}catch(e){}
 if(typeof OORT!=='undefined'&&OORT.on)OORT.on('frame','access',axFrame);
 const api={get:()=>JSON.parse(JSON.stringify(AX.o)),set:(k,v)=>{if(k in AX.o){AX.o[k]=v;axSave();axApply();axRedraw()}},caption:axCaption,speak:axSpeak,matrix:axMatrix,classify:axClassify};
 if(typeof OORT!=='undefined')OORT.access=api;window.__access=AX}
if(typeof module!=='undefined'&&module.exports){module.exports={AX,axMatrix,axMatrixAttr,axClassify,axCaption,axTone,axPlain,axRead,axSpeak,axSave,axLoad,axExpire,AX_CB}}
else axInit();
