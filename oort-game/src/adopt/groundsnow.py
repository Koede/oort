# groundsnow.py (adopt group "groundsnow"): snow lies on the valley ground in winter, patchy by slope and noise.
# Forest chose snow on the ground (5 Dec 2026). Default is patchy: flat ground takes snow first, slopes keep their colour,
# and a low-frequency noise breaks the cover into patches. Retune in the GLSL below (gsF, gsC) after a look.
# Uses only rep(a,b) on the built page text. Every top-level name is prefixed gs. Reads SZ.u.snow (seasons.js) once per frame.
rep("FSmesh=new THREE.Mesh(g,tm);scene.add(FSmesh);FSvmap(g)}", r"""const _gsO=tm.onBeforeCompile;window.__GSU={value:0};
tm.onBeforeCompile=sh=>{_gsO(sh);sh.uniforms.gsK=window.__GSU;
 sh.vertexShader=sh.vertexShader.replace('void main() {','varying vec3 vGsP;\nvarying vec3 vGsN;\nvoid main() {').replace('#include <begin_vertex>','#include <begin_vertex>\n vGsP=position;vGsN=normal;');
 sh.fragmentShader=sh.fragmentShader.replace('void main() {','uniform float gsK;\nvarying vec3 vGsP;\nvarying vec3 vGsN;\nvoid main() {').replace('#include <lights_fragment_begin>',`
 float gsN=fract(sin(dot(floor(vGsP.xz*.09),vec2(12.9,78.2)))*43758.5);
 float gsV=0.5+0.5*sin(vGsP.x*.047+sin(vGsP.z*.031)*2.1)*cos(vGsP.z*.053+vGsP.x*.019);
 float gsF=smoothstep(.82,.97,vGsN.y);
 float gsC=gsK*smoothstep(.45,.85,gsF*.75+gsV*.35+gsN*.12);
 diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.93,.95,.98),gsC*.92);
#include <lights_fragment_begin>`)};
(function gsLoop(){try{if(SZ.u)window.__GSU.value=SZ.u.snow||0}catch(e){}requestAnimationFrame(gsLoop)})();
FSmesh=new THREE.Mesh(g,tm);scene.add(FSmesh);FSvmap(g)}""")
