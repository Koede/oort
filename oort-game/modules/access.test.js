// node modules/access.test.js : unit checks for access.js (matrices, sound classifier, captions, read-aloud filtering, persistence)
let fails=0;const ok=(c,m)=>{if(!c){fails++;console.log('FAIL',m)}else console.log('ok  ',m)};
const store={};global.localStorage={getItem:k=>k in store?store[k]:null,setItem:(k,v)=>{store[k]=String(v)}};
const A=require('./access.js'),{AX}=A;
const near=(a,b)=>Math.abs(a-b)<1e-6;
// matrices
ok(A.axMatrix('off',100)===null,'off gives no matrix');
for(const m of['prot','deut','trit','grey']){const M=A.axMatrix(m,100);ok(M&&M.length===3&&M.every(r=>r.length===3&&r.every(Number.isFinite)),m+' matrix is a finite 3x3')}
const I0=A.axMatrix('prot',0);ok(I0.every((r,i)=>r.every((v,j)=>near(v,i===j?1:0))),'strength 0 is identity');
const G=A.axMatrix('grey',100);ok(near(G[0][0]+G[0][1]+G[0][2],1)&&near(G[1][1],.7152),'greyscale rows sum to 1 and use luminance');
const P=A.axMatrix('prot',100);ok(near(P[0][0],1)&&near(P[0][1],0)&&near(P[0][2],0),'protan keeps the red channel');
const Pm=A.axMatrix('prot',100),sum=Pm[0].reduce((a,b)=>a+b,0);ok(near(sum,1),'neutral grey stays neutral on red row');
ok(Pm.map(r=>r.reduce((a,b)=>a+b,0)).every(s=>Math.abs(s-1)<.01),'protan rows keep greys grey (within 1%)');
ok(A.axMatrix('deut',100).map(r=>r.reduce((a,b)=>a+b,0)).every(s=>Math.abs(s-1)<.01),'deutan keeps greys grey');
ok(A.axMatrix('trit',100).map(r=>r.reduce((a,b)=>a+b,0)).every(s=>Math.abs(s-1)<.01),'tritan keeps greys grey');
ok(/^[-\d. ]+$/.test(A.axMatrixAttr(Pm))&&A.axMatrixAttr(Pm).split(' ').length===20,'feColorMatrix attribute has 20 numbers');
// sound classifier
const C=A.axClassify;
ok(/river changes voice/.test(C([{f:620,d:2.2},{f:1240,d:1.2},{f:930,d:1.6}])),'river bell');
ok(/new/i.test(C([{f:587,d:.5},{f:784,d:.7},{f:587,d:.5}])),'foundational chime');
ok(/News/.test(C([{f:523,d:.5},{f:659,d:.5}])),'grain news');
ok(/Coin/.test(C([{f:988,d:.25}])),'coin');
ok(/thud/i.test(C([{f:196,d:.18}]))&&/thud/i.test(C([{f:147,d:.3},{f:98,d:.5}])),'demolish thuds');
ok(/hoist bell/.test(C([{f:880,d:1.1},{f:1320,d:.8}])),'hoist bell');
ok(/clank/.test(C([{f:110,d:.35},{f:165,d:.2}])),'hoist clank');
ok(/Tapping/.test(C([{f:1800,d:.07}]))&&/Tapping/.test(C([{f:520,d:.09},{f:1350,d:.05}])),'tool taps');
ok(/Soft chime/.test(C([{f:400,d:1}]))&&/Bright chime/.test(C([{f:2000,d:1}])),'fallback chimes');
ok(C([])==='','empty group is silent');
// captions
AX.o.subs=1;let t=1000;
ok(A.axCaption('[Coin clink] A purchase',t)===true,'caption shown');
ok(A.axCaption('[Coin clink] A purchase',t+500)===false,'same caption within 1.5 s is dropped');
ok(A.axCaption('[Coin clink] A purchase',t+2000)===true,'same caption later is shown again');
ok(A.axCaption('[Tapping] Builders at work nearby',t)===true&&A.axCaption('[Tapping] Builders at work nearby',t+10000)===false,'tapping is limited to once per 20 s');
for(let i=0;i<5;i++)A.axCaption('x'+i,t+3000+i*10);
ok(AX.caps.length<=3,'at most three captions at once');
A.axExpire(t+60000);ok(AX.caps.length===0,'captions expire');
// subtitles off means axTone is inert
AX.o.subs=0;A.axTone(988,.25,.08);ok(AX.pend===null,'axTone does nothing with subtitles off');
// read-aloud text
ok(A.axPlain('<b>NASIR</b> Good&nbsp;stone &amp; fair <i>price</i>.')==='NASIR Good stone & fair price.','html stripped to plain speech');
AX.o.read='off';ok(A.axRead('hello','talk')===false,'read off says nothing');
let said=[];global.SpeechSynthesisUtterance=function(t){this.text=t};global.speechSynthesis={speak:u=>said.push(u.text),cancel(){},getVoices:()=>[],speaking:false,pending:false};
AX.o.read='talk';ok(A.axRead('<b>A</b> Hello there','talk')===true&&said[0]==='A Hello there','talk mode speaks dialogue');
ok(A.axRead('Hello again','log')===false,'talk mode ignores the log');
AX.o.read='all';ok(A.axRead('Day 3: the bakery opens','log')===true,'all mode speaks the log');
const n=said.length;AX.lastAt=Date.now();AX.last='Day 3: the bakery opens';ok(A.axRead('Day 3: the bakery opens','log')===false&&said.length===n,'immediate repeat is dropped');
// persistence
AX.o.cb='deut';AX.o.cbs=70;AX.o.subs=1;A.axSave();ok(/deut/.test(store['oort.access1']),'saved without settings.js');
AX.o.cb='off';AX.o.subs=0;A.axLoad();ok(AX.o.cb==='deut'&&AX.o.cbs===70&&AX.o.subs===1,'loaded back');
store['oort.access1']=JSON.stringify({cb:'bogus',cbs:13,rate:'fast'});A.axLoad();ok(AX.o.cb==='off'&&AX.o.cbs===100&&AX.o.rate===100,'bad stored values fall back');
console.log(fails?fails+' FAILED':'all passed');process.exit(fails?1:0);
