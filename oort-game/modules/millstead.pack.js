// millstead.pack.js: private-pack dressing for the windmill (inlined by millstead.py after millstead.js).
// Sets MS.skin. When the private pack is loaded (window.__pk), the twelve flour-store sacks are swapped for pack sacks
// (prop.merchant.set: Sack1 and Sack2, alternating). With no pack, nothing changes and the procedural sacks stay.
(function(){
  const MS=window.__MS;   // millstead.js is an IIFE and exposes its MS as window.__MS
  if(!MS)return;
  MS.skin=function(g,M){
    if(!M||!M.yard||!M.stack||!M.stack.length)return;
    // the pack index loads asynchronously, after the mill is built: wait for it (up to about a minute), then swap
    let tries=0;
    const go=()=>{
      const pk=typeof window!=='undefined'&&window.__pk;
      if(!pk||!pk.PK||!pk.PK.ok){if(++tries<120)setTimeout(go,500);return}
      swap(pk,M);
    };
    go();
  };
  async function swap(pk,M){
    try{
      const a=await pk.pkPart('prop.merchant.set','Sack1'),b=await pk.pkPart('prop.merchant.set','Sack2');
      if(!a||!b)return;
      pk.pkSize(a,.5,'max');pk.pkSize(b,.5,'max');
      const src=[a,b];
      for(let k=0;k<M.stack.length;k++){
        const box=M.stack[k];if(!box||!box.parent)continue;
        const s=src[k%2].clone(true);
        // flour is pale: tint the cloned materials (not the shared pack ones) toward cream
        // the pack's texture is brown and rust, so drop the map and use a flour cream on the cloned materials (the shared pack ones stay untouched)
        s.traverse(o=>{if(o.isMesh&&o.material){o.material=o.material.clone();o.material.map=null;if(o.material.color)o.material.color.set(0xefe6cf);o.material.needsUpdate=true}});
        s.position.set(box.position.x,box.position.y-.17,box.position.z);
        s.rotation.copy(box.rotation);
        M.yard.remove(box);M.yard.add(s);M.stack[k]=s;
      }
    }catch(e){}
  }
})();
