# Civic buildings: one file per building

Each file calls `CIVICS.def({...})` once. `washhouse.js` shows the layout of a file.
Check a file with `node qa/civics-preview.js <id>`: it renders outside, room from above and room from the door, and checks the rules below.

```js
CIVICS.def({ id:'bakehouse',            // same as the file name
  name:'Bakehouse', pop:30, cost:80,    // town size that wants it, Crown Chest cost in dr
  hw:4, hd:3,                           // half width (x) and half depth (z) of the outside, metres (2.5 to 5.5 x 2.5 to 4)
  line:'One sentence shown when the player walks in.',
  paint:{wall:0xd9cfb8, floor:0x7a5c3c, beam:0x4a3a28, trim:0x9a948c},   // room shell colours (optional)
  exterior(K){ ... },
  interior(R){ ... } });                 // optional: leave it out and the building is outside only
```

Both kits are low-poly, vertex-positioned boxes and cylinders. Colours are 0xRRGGBB, or a texture name:
'plaster', 'stone', 'tilesTeal', 'tilesClay', 'planks', 'timber', 'cobble'. Sizes are full sizes, positions are centres.
No Math.random (use `rnd(i,j,k)`, seeded, returns 0..1). No external models or images.

## Shared by both (K and R)
`THREE, g` (the group), `box(w,h,d,x,y,z,col,{rx,ry,rz,tint})`, `cyl(rTop,rBottom,h,x,y,z,col,segments,rx,rz)`,
`glow(w,h,d,x,y,z,col)` (self-lit: fire, lantern), `barrel(x,z,y)`, `tm(texture,tint)` (material for your own mesh),
`mat(colour)`, `rnd`, `PI`, `DK` (dark timber), `WOOD`.

## K: outside
Origin at the middle of the footprint, at floor level. Front (the door) faces +z. Keep within |x|<=hw+1.2, |z|<=hd+1.2
(a washing line may stick out a little further to the side). Put the door on the front face at z=hd: that is where the player walks in.
`hw, hd`, `base(w,d)` (stone plinth, call it first), `win(x,y,z,w,h,ry)` (glows at night), `door(x,z,w,h)` (use x=0 where you can),
`gable(w,d,y,rise,tile,endTexture,z0)`, `hip(w,d,y,rise,tile)`, `lantern(x,y,z,col)`.
The game's walk-in point is the middle of the front face (x=0, z=hd), so put the door or the open entrance there.

## R: the walk-in room
The game draws walls, floor, ceiling beams, the door and three windows (back wall at x=±0.22W, both side walls at z=0; y 1.1 to 1.9).
Origin at the middle of the floor, y up (ceiling about 2.8). Floor: x in [-R.W/2, R.W/2], z in [-R.D/2, R.D/2].
The room is about 2*hw wide (5 to 10) and 2*hd deep (5 to 9); read R.W and R.D and place things relative to them.
The player enters through the +z wall at x=0 looking towards -z, so the best thing to look at goes on the back wall.

Rules: keep |x|<0.9, z>D/2-1.6 free of colliders; 85% of the free floor must be walkable from the door; nothing solid outside the floor.

Helpers (each adds its own collider): `table(x,z,w,d,h,col)`, `bench(x,z,len,ry)`, `stool(x,z)`,
`shelf(x,z,len,ry,[colours])` (against a wall; x,z is the shelf centre, so 0.18 in from the wall; ry 0 back wall, PI/2 left, -PI/2 right),
`barrelAt(x,z)`, `crate(x,z,size,col)`, `sack(x,z,col)`, `hearth(x,z,ry)` (0.75 deep, so centre 0.38 in from the wall).
No collider: `rug(x,z,w,d,col,edge)`, `lamp(x,y,z,col)` (hangs from the ceiling), and anything you draw with box/cyl.
`solid(x,z,w,d)` adds a collider for your own furniture.

## Every building needs a use
Add a row to `PLACES` in `modules/civiclife.js` (who works there, who visits and when) and any effect in `effects()`.
`node modules/civiclife.test.js` fails if a building file has no row.
