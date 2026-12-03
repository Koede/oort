# skygrade.py (adopt group "skygrade": sky, fog and light graded against the Figma paintings; issue #38, task 3 of NEEDS-OPUS-FABLE).
# Runs after look-ground.py (sorted order) and replaces its flat two-colour lgSkyAt sky with a three-band sky (zenith, middle, horizon),
# a sun glow and disc, a sun key colour, season tints and a later star fade. See skygrade.ADOPT.md.
# Uses only rep(a,b) on the built page text. Every top-level name is prefixed skg.

# 1. sky dome uniforms and shader: zenith, middle band, horizon, plus sun direction, colour and strength
rep("const skyU={top:{value:new THREE.Color},hor:{value:new THREE.Color}};",
    "const skyU={top:{value:new THREE.Color},mid:{value:new THREE.Color},hor:{value:new THREE.Color},sc:{value:new THREE.Color(0xfee27e)},sd:{value:new THREE.Vector3(-1,.1,0)},si:{value:0}};")
rep("fragmentShader:'uniform vec3 top,hor;varying vec3 p;void main(){float h=normalize(p).y;vec3 c=mix(hor,top,pow(clamp(h,0.,1.),.5));c=mix(c,hor*.5,clamp(-h*4.,0.,1.));gl_FragColor=vec4(c,1.);}'",
    "fragmentShader:'uniform vec3 top,mid,hor,sc,sd;uniform float si;varying vec3 p;void main(){vec3 n=normalize(p);float h=n.y,a=clamp(h,0.,1.);"
    "vec3 c=mix(hor,mid,smoothstep(0.,.3,a));c=mix(c,top,smoothstep(.1,.9,a));c=mix(c,hor*.5,clamp(-h*4.,0.,1.));"
    "float d=max(dot(n,normalize(sd)),0.);c+=sc*si*(pow(d,5.)*.13+pow(d,40.)*.3+smoothstep(.99935,.9997,d));gl_FragColor=vec4(c,1.);}'")

# 2. the grade: hour table [hour, zenith, middle, horizon, sun key]. Painting rows are sampled from the Figma board
#    (18:12 Cliff promenade, 18:55 Scale of the cliff, 19:30 Cliffside kingdom). Dawn, day and night come from Comet Blue and Night Indigo.
_SKG = r"""const SKGT=[[0,0x0a0e30,0x161c4c,0x232a64,0x5c7cc0],[4.8,0x101648,0x24286a,0x3a3a78,0x6a80c4],[5.8,0x2a3a7c,0x7a5e94,0xd88a86,0xe8a888],[6.5,0x4668a8,0xe0968a,0xfbc48a,0xffc890],[7.6,0x5a88cc,0xb4c4de,0xf2dcc0,0xffe6c4],[9.5,0x5f94d6,0xa6c6e6,0xdbe8f0,0xfff2dc],[12.5,0x6a9fd8,0xaecbe8,0xdfe9f0,0xfff6e6],[15.5,0x5f90d0,0xb0c6e0,0xe6e0d0,0xffeed0],[17.2,0x5a82c4,0xd8b898,0xf4dcae,0xffe0aa],[18.2,0x5a5992,0xdf966d,0xfecb5e,0xfee27e],[18.9,0x1c3870,0x5d517f,0xe7997a,0xf0a070],[19.5,0x15235c,0x947296,0x9675a5,0xb09ad4],[20.4,0x101a4c,0x3c3a7c,0x5a4e8c,0x7a8ad0],[21.5,0x1a2468,0x2a3074,0x38387c,0x6a8ad0],[24,0x0a0e30,0x161c4c,0x232a64,0x5c7cc0]];
// season by month centre (0 = the winter_snow month of seasons.js): colour mixed into the middle and horizon, amount, zenith pull, saturation
const SKGM=[[0xcdd8e6,.34,0x7a8aa8,.24,.38],[0xcdd8e6,.3,0x7a8aa8,.2,.45],[0xd4e4ea,.12,0,0,.8],[0xcfe6e8,.08,0x5a9ad8,.05,1.05],[0xd8ecde,.07,0x5a9ad8,.06,1.12],[0xf6e4b0,.08,0x2e62c0,.12,1.2],[0xf6dca0,.14,0x2e62c0,.2,1.28],[0xf6d494,.18,0x2e62c0,.16,1.15],[0xe8b46c,.28,0,0,1.0],[0xe8a860,.34,0x8a6a58,.1,.9],[0xd8bca8,.26,0x7a8aa8,.14,.65],[0xcdd8e6,.34,0x7a8aa8,.24,.42]];
const skgA=new THREE.Color,skgB=new THREE.Color,skgC=new THREE.Color,skgR={top:new THREE.Color,mid:new THREE.Color,hor:new THREE.Color,key:new THREE.Color,gold:0,seas:0};
function skgSeasonT(){const o=window.OORT_SKY;if(o&&o.season!=null)return o.season;try{return typeof SZ!=='undefined'&&SZ.u?SZ.u.seasonT:.3}catch(e){return .3}}
function skgSat(c,s){const l=c.r*.3+c.g*.59+c.b*.11;c.r=l+(c.r-l)*s;c.g=l+(c.g-l)*s;c.b=l+(c.b-l)*s}
function skgAt(h,st,night){h=((h%24)+24)%24;let i=0;while(i<SKGT.length-2&&h>=SKGT[i+1][0])i++;const a=SKGT[i],b=SKGT[i+1],t=(h-a[0])/(b[0]-a[0]),k=t*t*(3-2*t);
 skgR.top.set(a[1]).lerp(skgA.set(b[1]),k);skgR.mid.set(a[2]).lerp(skgA.set(b[2]),k);skgR.hor.set(a[3]).lerp(skgA.set(b[3]),k);skgR.key.set(a[4]).lerp(skgA.set(b[4]),k);
 skgR.gold=Math.max(0,1-Math.abs(h-18.2)/1.3,1-Math.abs(h-6.5)/1.1);
 // season blend between month centres
 const mp=((st*12-.5)%12+12)%12,m0=Math.floor(mp)%12,m1=(m0+1)%12,f=mp-Math.floor(mp),A=SKGM[m0],B=SKGM[m1],L=(x,y)=>x+(y-x)*f,day=1-night*.85;
 const ta=L(A[1],B[1])*day,za=L(A[3],B[3])*day,sat=1+(L(A[4],B[4])-1)*day;
 skgA.set(A[0]).lerp(skgB.set(B[0]),f);skgR.mid.lerp(skgA,ta);skgR.hor.lerp(skgA,ta);
 skgC.set(A[2]||B[2]||0x7a8aa8).lerp(skgB.set(B[2]||A[2]||0x7a8aa8),f);skgR.top.lerp(skgC,za);
 skgSat(skgR.top,sat);skgSat(skgR.mid,sat);skgSat(skgR.hor,sat);
 return skgR}
"""
rep("function frame(now){requestAnimationFrame(frame);", _SKG + "function frame(now){requestAnimationFrame(frame);")

# 3. frame hook: sky, fog (colour only; weather.js owns density), mist, sun glow
rep("const lgS=lgSkyAt(dayF*24);skyU.top.value.copy(lgS.top);tmp.copy(lgS.hor);skyU.hor.value.copy(tmp);scene.fog.color.copy(tmp);",
    "const skgS=skgAt(dayF*24,skgSeasonT(),night);skyU.top.value.copy(skgS.top);skyU.mid.value.copy(skgS.mid);tmp.copy(skgS.hor);skyU.hor.value.copy(tmp);scene.fog.color.copy(tmp);")

# 4. sun: key colour from the table (warm at golden hour), glow and disc in the sky shader, warm bounce into the hemisphere light
rep("sun.color.copy(cSun).lerp(cWarm,w*.6);",
    "sun.color.copy(skgS.key);skyU.sd.value.copy(sun.position);skyU.sc.value.copy(skgS.key);skyU.si.value=clamp(sh*7+.35,0,1)*(.55+.45*skgS.gold);")
rep("}else{sun.position.set(-ch*300,-sh*300+60,-140);sun.color.copy(cMoon);sun.bI=.4}",
    "}else{sun.position.set(-ch*300,-sh*300+60,-140);sun.color.copy(cMoon);sun.bI=.4;skyU.si.value=0}")
rep("hemi.color.copy(skyU.top.value).lerp(WHITE,.35);",
    "hemi.color.copy(skyU.top.value).lerp(WHITE,.35);hemi.groundColor.set(0x40382c).lerp(skgS.key,.28*skgS.gold);")

# 5. stars: the paintings at golden hour have none, so they fade in once the sun is well down (night is the old factor, 0.4 at sunset)
rep("stars.material.opacity=night;", "stars.material.opacity=clamp((night-.55)/.45,0,1);")

# 6. golden hour needs light on the ground too: the old sun and hemisphere intensities fall to a third by 18:12, so the town went dark
#    under a gold sky. Add a warm lift that peaks at the golden hours.
rep("sun.bI=.2+.95*clamp(sh*3+.2,0,1)}", "sun.bI=.2+.95*clamp(sh*3+.2,0,1)+.6*skgS.gold}")
rep("hemi.bI=.34+.5*(1-night);", "hemi.bI=.34+.5*(1-night)+.3*skgS.gold;")

# 7. the moon waits for real dusk (it showed as a pale disc at 18:12, which the paintings do not have)
rep("moon.visible=night>.2;", "moon.visible=night>.6;")
