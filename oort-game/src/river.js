// ---------- the Murmur on the surface (layout design section 5): spring, gorge, Bend ford, the Swallow ----------
// The water level follows the flow step (Still .3, Steady .6, Swift 1, Torrent 1.6 m above the bed), and never tops its banks.
// River cells are solid to walkers except at the fords, so paths cross where the water is crossable.
const RIV=[[84,-222],[88,-185],[90,-150],[86,-118],[78,-92],[66,-66],[50,-46],[34,-32],[22,-24]],FORDS=[[66,-66],[34,-32],[86,-118]];
let RV=null;
function riverInit(){const P=[];for(let i=0;i<RIV.length-1;i++){const[a,b]=[RIV[i],RIV[i+1]],L=Math.hypot(b[0]-a[0],b[1]-a[1]),n=Math.ceil(L/2);for(let k=0;k<n;k++)P.push([a[0]+(b[0]-a[0])*k/n,a[1]+(b[1]-a[1])*k/n])}P.push(RIV[RIV.length-1]);
 const pts=P.filter(p=>p[1]>-229&&p[1]<0),N=pts.length,pos=new Float32Array(N*2*3),col=new Float32Array(N*2*3),idx=[],info=[];
 for(let k=0;k<N;k++){const[x,z]=pts[k],q=pts[Math.min(N-1,k+1)],o=pts[Math.max(0,k-1)];let dx=q[0]-o[0],dz=q[1]-o[1];const l=Math.hypot(dx,dz)||1;dx/=l;dz/=l;
  const t=k/(N-1),w=(2.2+2.2*Math.min(1,t/.4))*(t>.92?.7:1);let bed=1e9;for(let s=-1;s<=1;s+=.5)bed=Math.min(bed,hT(x-dz*s,z+dx*s));const bank=Math.min(hT(x-dz*(w+2),z+dx*(w+2)),hT(x+dz*(w+2),z-dx*(w+2)));
  info.push({bed,room:Math.max(.05,bank-bed-.2)});for(let s=0;s<2;s++){const sg=s?1:-1,i=(k*2+s)*3;pos[i]=x-dz*w*sg;pos[i+1]=bed;pos[i+2]=z+dx*w*sg;const c=new THREE.Color(0x5aa2c4).lerp(WHITE,s*.08+(k%3)*.02);col[i]=c.r;col[i+1]=c.g;col[i+2]=c.b}
  if(k<N-1)idx.push(k*2,k*2+1,k*2+2,k*2+1,k*2+3,k*2+2);
  // walkers cannot wade the river except at the fords
  const ford=FORDS.some(f=>Math.hypot(f[0]-x,f[1]-z)<4);if(!ford)for(let s=-w*.6;s<=w*.6;s+=1.5){const c=CJ(z+dx*s)*GW+CI(x-dz*s);solid[c]|=1}}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(pos,3));g.setAttribute('color',new THREE.BufferAttribute(col,3));g.setIndex(idx);g.computeVertexNormals();
 const m=new THREE.Mesh(g,new THREE.MeshBasicMaterial({vertexColors:true,transparent:true,opacity:.82,side:THREE.DoubleSide,depthWrite:false}));m.renderOrder=2;scene.add(m);
 const sw=new THREE.Mesh(new THREE.CircleGeometry(3.2,20),new THREE.MeshBasicMaterial({color:0x0d1a2a}));sw.rotation.x=-PI/2;sw.position.set(22,hT(22,-24)+.05,-24);scene.add(sw);
 RV={m,g,info,N,lvl:-1}}
function riverTick(){if(!RV)return;const L=[.3,.6,1,1.6][step(omen.f)];if(L===RV.lvl)return;if(L===1.6&&QL&&!QL.torrent&&started){QL.torrent=1;qlDrop('torrent','the first Torrent of the year')}RV.lvl=L;const p=RV.g.attributes.position.array;
 for(let k=0;k<RV.N;k++){const I=RV.info[k],y=I.bed+Math.min(L,I.room);p[k*6+1]=p[k*6+4]=y}RV.g.attributes.position.needsUpdate=true}
