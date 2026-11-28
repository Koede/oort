// ---------- look.js: the soft storybook look (visual-bible.md sections 3, 9, 10; Forest chose "soft": bands and glow, no ink lines) ----------
// Two parts, both look-only (no sim state, no saves, no colliders):
//  1. lkPatch(): rewrites THREE's Lambert light chunk ONCE so every MeshLambertMaterial (terrain, the 30,000-brick pool,
//     baked buildings, props, pack models) is shaded in three soft paint bands with indigo-leaning shadow, a faint comet-blue
//     rim and a low-frequency painted value drift. Runs at load, before the first program compiles.
//  2. lkInit(): a small post stack (half-res bloom, grade, vignette) wrapped around R.render. Three tiers, auto step-down only.
// The sky, its hour cycle and the fog are NOT touched (Forest, 26 Nov: skip the sky).
// Inlined in the game closure. Reads: THREE, R, scene, cam, night (0..1), QO (settings). Safe for the shareable build.
const LK={tier:2,auto:1,slow:0,str:1,on:1,rt:null,u:null,dbg:{}};
function lkPatch(){
 const C=THREE.ShaderChunk,k='lights_lambert_vertex',src=C[k];if(!src||src.indexOf('lkBand')>=0)return false;
 const a=src.indexOf('#if NUM_DIR_LIGHTS > 0'),b=src.indexOf('#if NUM_HEMI_LIGHTS > 0');if(a<0||b<a){console.warn('LOOK: Lambert chunk not as expected, bands skipped');return false}
 let dir=src.slice(a,b);
 // half-Lambert cut into three bands (thresholds .49 and .75, softness .06); the dark band leans Night Indigo instead of grey
 dir=dir.replace('vLightFront += saturate( dotNL ) * directLightColor_Diffuse;',
  'float lkH = dotNL * .5 + .5;\n\t\tfloat lkBand = .40 * smoothstep( .43, .55, lkH ) + .34 * smoothstep( .69, .81, lkH );\n\t\tvLightFront += lkBand * lkDrift * directLightColor_Diffuse;\n\t\tvIndirectFront += ( 1. - lkBand ) * vec3( .105, .133, .314 ) * .3 * dot( directLight.color, vec3( .333 ) ) * PI;\n\t\tvIndirectFront += lkRim * ( .35 + .65 * lkBand ) * vec3( .56, .72, .91 ) * .16 * dot( directLight.color, vec3( .333 ) ) * PI;')
  .replace('vLightBack += saturate( -dotNL ) * directLightColor_Diffuse;',
  'float lkHb = -dotNL * .5 + .5;\n\t\t\tfloat lkBb = .40 * smoothstep( .43, .55, lkHb ) + .34 * smoothstep( .69, .81, lkHb );\n\t\t\tvLightBack += lkBb * lkDrift * directLightColor_Diffuse;\n\t\t\tvIndirectBack += ( 1. - lkBb ) * vec3( .105, .133, .314 ) * .3 * dot( directLight.color, vec3( .333 ) ) * PI;');
 if(dir.indexOf('lkBand')<0){console.warn('LOOK: directional loop not as expected, bands skipped');return false}
 // world-space painted drift (about plus or minus 7 percent, 15 to 40 m patches) and a view-space rim term, computed once per vertex
 const pre='vec4 lkW = vec4( transformed, 1. );\n#ifdef USE_INSTANCING\n\tlkW = instanceMatrix * lkW;\n#endif\nlkW = modelMatrix * lkW;\nfloat lkDrift = 1. + .07 * sin( lkW.x * .11 + sin( lkW.z * .07 ) * 1.7 ) * sin( lkW.z * .13 + lkW.y * .21 + 1.3 );\nfloat lkRim = pow( 1. - saturate( dot( geometry.normal, geometry.viewDir ) ), 3. );\n';
 C[k]=src.slice(0,a)+pre+dir+src.slice(b);return true}
LK.patched=lkPatch();

function lkTargets(){const s=R.getDrawingBufferSize(new THREE.Vector2),w=Math.max(2,s.x|0),h=Math.max(2,s.y|0);if(LK.w===w&&LK.h===h&&LK.rt)return;LK.w=w;LK.h=h;
 [LK.rt,LK.b0,LK.b1].forEach(t=>t&&t.dispose());
 const o={minFilter:THREE.LinearFilter,magFilter:THREE.LinearFilter,format:THREE.RGBAFormat,depthBuffer:true,stencilBuffer:false};
 LK.rt=R.capabilities.isWebGL2&&THREE.WebGLMultisampleRenderTarget?new THREE.WebGLMultisampleRenderTarget(w,h,o):new THREE.WebGLRenderTarget(w,h,o);if(LK.rt.samples!==undefined)LK.rt.samples=4;
 const q={minFilter:THREE.LinearFilter,magFilter:THREE.LinearFilter,format:THREE.RGBAFormat,depthBuffer:false,stencilBuffer:false},bw=Math.max(2,w>>2),bh=Math.max(2,h>>2);
 LK.b0=new THREE.WebGLRenderTarget(bw,bh,q);LK.b1=new THREE.WebGLRenderTarget(bw,bh,q);LK.px=new THREE.Vector2(1/bw,1/bh)}
function lkInit(){
 if(typeof QO!=='undefined'&&QO.low){LK.tier=0}
 const V='varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}';
 const mk=(f,u)=>new THREE.ShaderMaterial({vertexShader:V,fragmentShader:f,uniforms:u,depthTest:false,depthWrite:false});
 // bright pass with a soft knee, weighted by saturation: amber lamps and windows and cyan water glow, pale walls in sun barely do
 LK.mB=mk('uniform sampler2D t;uniform float th;varying vec2 vUv;void main(){vec3 c=texture2D(t,vUv).rgb;float l=dot(c,vec3(.299,.587,.114));float mx=max(c.r,max(c.g,c.b)),sa=(mx-min(c.r,min(c.g,c.b)))/max(mx,.001);gl_FragColor=vec4(c*smoothstep(th,th+.22,l)*mix(.18,1.,smoothstep(.08,.4,sa)),1.);}',{t:{value:null},th:{value:.8}});
 LK.mG=mk('uniform sampler2D t;uniform vec2 d;varying vec2 vUv;void main(){vec3 c=texture2D(t,vUv).rgb*.227;c+=(texture2D(t,vUv+d*1.385).rgb+texture2D(t,vUv-d*1.385).rgb)*.316;c+=(texture2D(t,vUv+d*3.231).rgb+texture2D(t,vUv-d*3.231).rgb)*.0703;gl_FragColor=vec4(c,1.);}',{t:{value:null},d:{value:new THREE.Vector2}});
 // composite: add bloom, lean shadows to indigo and highlights warm, lift saturation about 8 percent, soft shoulder, light vignette
 LK.mC=mk('uniform sampler2D t;uniform sampler2D b;uniform float bs;uniform float ng;uniform float st;varying vec2 vUv;void main(){vec3 c=texture2D(t,vUv).rgb;c+=texture2D(b,vUv).rgb*bs;float l=dot(c,vec3(.299,.587,.114));vec3 g=mix(vec3(l),c,1.+.08*st);g=mix(g,g*vec3(.94,.96,1.08),(1.-smoothstep(0.,.45,l))*.5*st);g=mix(g,g*vec3(1.04,1.01,.95),smoothstep(.55,1.,l)*.6*st*(1.-ng));g=mix(g,1.-(1.-g)*(1.-g)*1.6,smoothstep(.8,1.2,l)*.0);vec2 q=vUv-.5;g*=1.-dot(q,q)*.42*st;gl_FragColor=vec4(g,1.);}',{t:{value:null},b:{value:null},bs:{value:.38},ng:{value:0},st:{value:1}});
 LK.sc=new THREE.Scene;LK.cm=new THREE.OrthographicCamera(-1,1,1,-1,0,1);LK.qd=new THREE.Mesh(new THREE.PlaneGeometry(2,2),LK.mC);LK.qd.frustumCulled=false;LK.sc.add(LK.qd);
 const r0=R.render;LK.r0=r0;
 const pass=(m,to)=>{LK.qd.material=m;R.setRenderTarget(to);r0.call(R,LK.sc,LK.cm)};
 R.render=function(s,c){
  if(!LK.on||LK.tier<1||s!==scene||R.getRenderTarget())return r0.call(R,s,c);
  lkTargets();const ng=typeof night==='number'?night:0;
  R.setRenderTarget(LK.rt);r0.call(R,s,c);
  LK.mB.uniforms.t.value=LK.rt.texture;LK.mB.uniforms.th.value=.86-.05*ng;pass(LK.mB,LK.b0);
  for(let i=0;i<(LK.tier>1?2:1);i++){LK.mG.uniforms.t.value=LK.b0.texture;LK.mG.uniforms.d.value.set(LK.px.x*(1+i),0);pass(LK.mG,LK.b1);LK.mG.uniforms.t.value=LK.b1.texture;LK.mG.uniforms.d.value.set(0,LK.px.y*(1+i));pass(LK.mG,LK.b0)}
  const u=LK.mC.uniforms;u.t.value=LK.rt.texture;u.b.value=LK.b0.texture;u.bs.value=(.2+.45*ng)*LK.str;u.ng.value=ng;u.st.value=LK.str;pass(LK.mC,null)};
 return LK.tier}
// call once per frame with the real frame time. Auto only ever steps down (bible section 10): 2.5 s above 36 ms drops one tier.
function lkTick(dt){if(!LK.auto||LK.tier<1)return;if(dt>.036){LK.slow+=dt;if(LK.slow>2.5){LK.slow=0;LK.tier--;console.log('LOOK: stepped down to tier',LK.tier)}}else LK.slow=Math.max(0,LK.slow-dt*.5)}
// settings hook: 0 off (direct render, bands stay), 1 medium (one blur round), 2 high. Choosing a tier by hand turns auto off.
function lkSet(tier,strength){if(tier!=null){LK.tier=tier;LK.auto=0}if(strength!=null)LK.str=strength}
window.__look={LK,set:lkSet};
