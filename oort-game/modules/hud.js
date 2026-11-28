// ---------- hud.js: a calmer screen (ui-style-guide.md direction; Forest: quiet and slow first hour) ----------
// The five-line chronicle panel becomes one thin brass bar (day and hour, people, buildings, purse, river flow) and nothing else
// (Forest, 26 Nov: almost nothing on screen; the omen is in the full panel, and the river chip shows today's flow). The full panel and the key list are still there: H shows and hides them. The key list also shows for the
// first 40 seconds of a visit and then fades. Nothing is removed from the DOM, so every other module that writes to
// #stat, #omen, #store, #purse or #log keeps working unchanged.
// Inlined in the game closure. Reads: $, day, TOD, agents, built, lots, omen, step, EC, fmtC, started. Shareable-build safe.
const HB={t:0,acc:1,full:0,keysT:40,last:''};
function hbInit(){
 const st=document.createElement('style');st.textContent=`
#hud.hbm{padding:6px 10px;max-width:min(680px,94vw)}
#hud.hbm>h1,#hud.hbm>#stat,#hud.hbm>#purse,#hud.hbm>#omen,#hud.hbm>#store,#hud.hbm>#log{display:none}
#hud:not(.hbm)>#hb{display:none}
#hb{display:flex;flex-direction:column;gap:3px;font-variant-numeric:tabular-nums}
#hbr{display:flex;flex-wrap:wrap;align-items:center;gap:4px 14px;font-size:14.5px;line-height:1.25}
#hbr span{white-space:nowrap}#hbr .k{color:var(--dim);font-size:12px;letter-spacing:.06em;text-transform:uppercase;margin-right:5px}
#hbr .d{font-family:var(--display);color:var(--brass);letter-spacing:.08em;font-size:13.5px}
#hbf i{display:inline-block;width:8px;height:8px;border-radius:50%;margin-right:5px;vertical-align:1px;box-shadow:0 0 6px currentColor;background:currentColor}
#hbo{display:none}
#hbw{color:var(--amber);font-size:13px}
#hbh{color:var(--dim);font-size:11.5px;opacity:.75;transition:opacity 1.6s}#hbh.hbq{opacity:0;height:0;overflow:hidden}
#keys{transition:opacity 1.6s}#keys.hbq{opacity:0;pointer-events:none}
@media(max-width:620px){#hbr{font-size:13px;gap:3px 10px}#hbh{display:none}}`;document.head.appendChild(st);
 const hud=$('hud'),b=document.createElement('div');b.id='hb';
 b.innerHTML='<div id="hbr"><span class="d" id="hbd"></span><span><span class="k">People</span><b id="hbp"></b></span><span><span class="k">Buildings</span><b id="hbb"></b></span><span><span class="k">Purse</span><b id="hbc"></b></span><span id="hbf"></span></div><div id="hbo"></div><div id="hbw" hidden></div><div id="hbh">H for the full chronicle and keys</div>';
 hud.insertBefore(b,hud.firstChild);hud.classList.add('hbm');
 addEventListener('keydown',e=>{if(e.code==='KeyH'&&!e.repeat&&!e.ctrlKey&&!e.metaKey&&!/INPUT|TEXTAREA|SELECT/.test((e.target&&e.target.tagName)||''))hbToggle()});
 b.addEventListener('click',()=>hbToggle());hud.addEventListener('dblclick',()=>hbToggle());
 return true}
function hbToggle(v){HB.full=v==null?!HB.full:!!v;$('hud').classList.toggle('hbm',!HB.full);$('keys').classList.toggle('hbq',!HB.full&&HB.keysT<=0);if(!HB.full)HB.acc=1}
const HB_FN=['Still','Steady','Swift','Torrent'],HB_FC=['#9FB8D8','#2FB5B0','#33C8E8','#EAFBFF'];
function hbTick(dt){
 if(typeof started!=='undefined'&&started&&HB.keysT>0){HB.keysT-=dt;if(HB.keysT<=0){$('hbh').classList.add('hbq');if(!HB.full)$('keys').classList.add('hbq')}}
 HB.acc+=dt;if(HB.acc<.5||HB.full)return;HB.acc=0;
 const rising=lots.filter(l=>l.active&&!l.done).length,s=step(omen.f);
 $('hbd').textContent='Day '+day+' · '+TOD();$('hbp').textContent=agents.length;$('hbb').textContent=built+(rising?' +'+rising+' rising':'');
 $('hbc').textContent=typeof EC!=='undefined'&&EC?fmtC(EC.player.v):'';
 const f=$('hbf'),fh='<span class="k">River</span><i style="color:'+HB_FC[s]+'"></i><b>'+HB_FN[s]+'</b>';if(f.innerHTML!==fh)f.innerHTML=fh;
 // the omen in one short line: today's reading and tomorrow's, lifted from the full omen text so the wording stays the seers' own
 const o=$('omen').textContent||'';if(o!==HB.last){HB.last=o;const tm=/Tomorrow the seers expect ([A-Za-z]+)/.exec(o),gr=/Next ground: ([^.]+)\./.exec(o);
  $('hbo').textContent=(HB_FN[s]+' water from '+(omen.n||'the river')+'.')+(gr?' The town leans '+gr[1]+'.':'')+(tm?' Tomorrow: '+tm[1]+'.':'')}
 // anything the game is waiting on (homes, food, coin) is the one thing worth a second line
 const w=($('stat').textContent||'').split('townsfolk')[1]||'',ww=w.replace(/^[\s·.]+/,'');const e=$('hbw');if(ww){e.textContent=ww;e.hidden=false}else e.hidden=true}
window.__hud={HB,toggle:hbToggle};
