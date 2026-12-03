# adopt group: walkpolish (improvements table thread B, 3 Dec 2026): travel-stop views (#164, #162, #175 cave arrival).
# Runs inside build.py via exec (rep and s available). Writes only this file. Anchors come from the text adopt/input.py leaves behind (input sorts before walkpolish).
# Before: TPLOOK was one entry out of step with TP (stop 1 faced the hill, stop 4 stood on the flat summit facing the plaza with a level eye, so the
# travel key showed bare grass, #164). Now every stop has its own look point and pitch, and the hill-crown stop stands on the south rim of the Crown shelf
# (SHELF cz -183, az 40 gives a rim near z -143, 40 m above the town) and looks down on the town.
rep("const TPLOOK={0:[8,-52],1:[5,-180],2:[8,-52],3:[-9,-8],4:[8,-52],5:[-46,-30],6:[8,-52]};",
    "const TPLOOK={0:[8,-52,-.03],1:[10,-25,-.02],2:[-30,-10,-.02],3:[-19.6,-30,-.05],4:[8,-40,-.22],5:[MY.x,MY.z,-.04],6:[111,-37,-.05]};")
rep("[5,hAt(5,-180),-180,'the crown of the hill']","[4,hAt(4,-146),-146,'the crown of the hill']")
# every stop, the cave too, now sets yaw and pitch (the old line skipped stops below ground and never touched pitch)
rep("if(t[1]>-2&&TPLOOK[i]){const lp=TPLOOK[i];yaw=Math.atan2(-(lp[0]-x),-(lp[1]-z))}",
    "if(TPLOOK[i]){const lp=TPLOOK[i];yaw=Math.atan2(-(lp[0]-x),-(lp[1]-z));pitch=lp[2]||0}")
# wheat fields: the old spot (104,-52) is at the fence of the nearest plot, so the camera sat inside the crop; stand 8 m further back to see the field.
rep("[104,0,-52,'the wheat fields']","[104,0,-60,'the wheat fields']")
