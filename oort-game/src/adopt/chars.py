# adopt group: chars (rigged character base, issue #31). Runs inside build.py via exec (rep and s available).
# Adds two poses to the hi-detail figure that the walker never drove: hod carry (both hands on a load in front,
# breathing bob while walking) and ladder climb (alternating reach and knee-lift steps). Staff hold, arm swing and
# the far puppet model are unchanged. Every rep asserts exactly one match, so a drifted anchor fails the build loudly.
_CHR_HELPERS=("""// ----- adopt chars (#31): hod carry and ladder climb poses for the hi-detail figure -----
function chrHodArms(a,b,T){const t=T/1000,bob=a.mv>.05?Math.sin(t*6.2+a.ph)*.035:Math.sin(t*1.1)*.01;armPose(b.R_UpperArm,b.R_LowerArm,-.75+bob,-1.1,-1,-1);armPose(b.L_UpperArm,b.L_LowerArm,-.75+bob,1.1,-1,1)}
function chrClimbArms(a,b,T){const p=T/1000*3.1+a.ph,sr=Math.sin(p),sl=-sr;armPose(b.R_UpperArm,b.R_LowerArm,-1.9+.5*sr,-1,-.5-.5*Math.max(0,sr),-1);armPose(b.L_UpperArm,b.L_LowerArm,-1.9+.5*sl,1,-.5-.5*Math.max(0,sl),1)}
function chrClimbLegs(a,b,T){const p=T/1000*3.1+a.ph,sr=Math.sin(p),r=Math.max(0,sr),l=Math.max(0,-sr);b.R_UpperLeg.rotation.x=.6*r;b.R_LowerLeg.rotation.x=.9*r;b.L_UpperLeg.rotation.x=.6*l;b.L_LowerLeg.rotation.x=.9*l}
""")
rep("function hiPose(a,dt){",_CHR_HELPERS+"function hiPose(a,dt){")
rep("armPose(b.R_UpperArm,b.R_LowerArm,lsw,a.la.rotation.z,lfx,-1);armPose(b.L_UpperArm,b.L_LowerArm,a.ra.rotation.x,a.ra.rotation.z,lo(a.ra),1);",
    "if(a.climb)chrClimbArms(a,b,nowT);else if(a.carry&&a.carry.visible&&!C.hold)chrHodArms(a,b,nowT);else{armPose(b.R_UpperArm,b.R_LowerArm,lsw,a.la.rotation.z,lfx,-1);armPose(b.L_UpperArm,b.L_LowerArm,a.ra.rotation.x,a.ra.rotation.z,lo(a.ra),1)}")
rep("b.L_LowerLeg.rotation.x=Math.max(0,-c)*.8}","b.L_LowerLeg.rotation.x=Math.max(0,-c)*.8}if(a.climb)chrClimbLegs(a,b,nowT);")
