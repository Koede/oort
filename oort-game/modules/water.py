# water.py: adopts modules/water.js (carved river beds, the Town Hall pond and its upgrades, underwater view).
# exec() it in build.py after shelf.js is inlined (any point after line 149 works; put it last, just before the final write).
_W=open('/mnt/project-files/oort-game/modules/water.js',encoding='utf8').read()
# part A: define everything and carve the bed right after the height grid is filled (the river polyline is copied in WT.riv)
rep("hV[j*171+i]=hT(-170+2*i,-230+2*j);\n","hV[j*171+i]=hT(-170+2*i,-230+2*j);\n"+_W+"\ntry{wtCarve()}catch(e){console.warn('[water] carve',e)}\n")
# paint silt and sand into the terrain canvas before it becomes a texture
rep("const terT=new THREE.CanvasTexture(pc);","try{wtPaint()}catch(e){console.warn('[water] paint',e)}\nconst terT=new THREE.CanvasTexture(pc);")
# part B: build the meshes after the old river, and tick every frame
rep("riverInit();","riverInit();try{wtInit()}catch(e){console.warn('[water] init',e)}")
rep("OORT.frame(dt);","OORT.frame(dt);wtTick(dt);")  # plain anchor: carry.py inserts CY.tick before qlFps
