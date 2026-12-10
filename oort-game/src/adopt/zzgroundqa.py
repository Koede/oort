# adopt group: groundqa. QA-only hook: window.__GND(x,z,y,up) is the real walk surface (ground()) and window.__BLK(x,z) the collider test, so
# qa/dockconn.js can flood-fill the walkable cells of the docks. No game behaviour changes. Sorts last so it sees every other group's ground chain.
rep("OORT.init({THREE,renderer:R,scene,camera:cam,worldSeed:WORLD_SEED});","window.__GND=function(x,z,y,up){return ground(x,z,y,up)};window.__BLK=function(x,z){try{return blocked(x,z)}catch(e){return false}};\nOORT.init({THREE,renderer:R,scene,camera:cam,worldSeed:WORLD_SEED});")
