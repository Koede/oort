# adopt group: dawnidx (GitHub issue #26, dawn lag at 600 people; 3 Dec 2026). Runs inside build.py via exec (rep, s available).
# Writes only this file. The rep anchor must match exactly once in the built page; build.py asserts that.
#
# blocked(x,z) tested every collider in the blk list on every query. At dawn each walker asks it several times per step
# (wnOK in the wander aim and avoid, settle, the clear walk check), so one step at 600 people made a very large number of
# comparisons. Profile (qa/dawn/contprobe.js, 150 buildings and 600 people, first game day): blocked() and the walker code it is
# inlined into took most of the sim time. This replaces the scan with a 4 m grid of colliders, rebuilt only when the list changes
# (push/splice or a length change). The answer is the same boolean as before: the grid only chooses which colliders to test,
# and the test itself is unchanged, so the off flag and the level check (lv) are still read at query time.
rep("const blk=[];function blocked(x,z){for(const b of blk)if(!b.off&&(b.lv==null||b.lv===HLV)&&x>b.x0-.35&&x<b.x1+.35&&z>b.z0-.35&&z<b.z1+.35)return true;return false}",
"""const blk=[];const bkxM=new Map();let bkxDirty=1,bkxN=-1;const bkxAP=Array.prototype.push,bkxAS=Array.prototype.splice;
blk.push=function(){bkxDirty=1;return bkxAP.apply(this,arguments)};blk.splice=function(){bkxDirty=1;return bkxAS.apply(this,arguments)};
function bkxKey(i,j){return(i+8192)*16384+(j+8192)}
function bkxBuild(){bkxM.clear();for(let k=0;k<blk.length;k++){const b=blk[k];if(!b)continue;const x0=b.x0-.35,x1=b.x1+.35,z0=b.z0-.35,z1=b.z1+.35;
 for(let i=Math.floor(x0/4);i<=Math.floor(x1/4);i++)for(let j=Math.floor(z0/4);j<=Math.floor(z1/4);j++){const key=bkxKey(i,j);let c=bkxM.get(key);if(!c)bkxM.set(key,c=[]);c.push(b)}}
 bkxN=blk.length;bkxDirty=0}
function blocked(x,z){if(bkxDirty||bkxN!==blk.length)bkxBuild();const c=bkxM.get(bkxKey(Math.floor(x/4),Math.floor(z/4)));if(!c)return false;
 for(const b of c)if(!b.off&&(b.lv==null||b.lv===HLV)&&x>b.x0-.35&&x<b.x1+.35&&z>b.z0-.35&&z<b.z1+.35)return true;return false}""")
