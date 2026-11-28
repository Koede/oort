// ---------- crafting.data.js: item, weight, shelf-life, recipe, node and workshop tables for modules/crafting.js ----------
// Source: Notion "Content: Craft Recipes and Chains" (CR-001..060) and "Content: Item Price Tables" v1.2 (cost-plus buy prices, dr). Raw goods use the
// estimated unit costs from the price page. Weights (kg) and shelf lives (days) are new tuning guesses. All numbers are guesses.
// Item row: id|name|price dr|kg|shelf days (0 = does not spoil)|category|tier
const CRD={ITEMS:`
ST-001|Rough stone|.6|3|0|stone|1
ST-002|Cut stone|2|3|0|stone|2
ST-003|Pale limestone|.9|3|0|stone|2
ST-004|Dark basalt|2.2|4|0|stone|3
ST-005|Celestial stone|16.9|2|0|stone|4
ST-006|River pebble|.1|.2|0|stone|1
ST-007|Gravel|.2|.5|0|stone|1
ST-008|Lantern stone|8|1|0|stone|4
BR-001|Common brick|.3|1.8|0|brick|1
BR-002|Pale brick|.4|1.8|0|brick|2
BR-003|Blue brick|.7|1.8|0|brick|3
BR-004|Hollow brick|.3|1.2|0|brick|2
BR-005|Keystone|4.4|4|0|stone|3
BR-006|Lime mortar|1.2|1|0|brick|1
TM-001|Cypress plank|4|3|0|timber|2
TM-002|Cypress beam|5.1|6|0|timber|2
TM-003|Cypress shingle|.3|.3|0|timber|1
TM-004|Timber lintel|13.4|5|0|timber|3
TM-005|Ironwood post|8.6|6|0|timber|3
TI-001|Clay roof tile|.3|.8|0|tile|1
TI-002|Slate tile|1.1|1.2|0|tile|2
TI-003|Glazed roof tile|.8|.9|0|tile|3
TI-004|Gilded ridge tile|9.8|1|0|tile|5
TL-001|Trowel|3.8|.6|0|tool|1
TL-002|Hod|5.2|2|0|tool|1
TL-003|Plumb line|2|.3|0|tool|1
TL-005|Chisel|3.9|.5|0|tool|1
TL-006|Ladder|11.3|8|0|tool|1
TL-007|Plank scaffold kit|26|14|0|tool|2
TL-008|Crane jib|42.8|18|0|tool|3
TL-012|Porter's yoke|7.4|2|0|tool|1
FD-001|Daily loaf|1|.4|3|food|1
FD-002|White loaf|1.2|.4|3|food|2
FD-008|Small ale|.6|.8|8|food|1
BG-001|Brass pin|.5|.1|0|brass|1
BG-002|Brass fish charm|2.7|.2|0|brass|2
BG-003|Brass lamp|10.7|1.5|0|light|3
BG-004|Handbell|9.7|1.5|0|brass|2
BG-005|Gauge needle|2.8|.1|0|brass|3
BG-006|River glass pane|3.2|1.5|0|glass|2
BG-007|Glass bead|.6|.05|0|glass|2
BG-008|Ground lens|22.3|.4|0|glass|4
BG-009|Blue glass bottle|1.7|.6|0|glass|2
BG-010|Tallow candle|.6|.2|60|light|1
BG-011|Wax candle|1.3|.2|0|light|3
CL-001|Undyed linen|1.9|.8|0|cloth|1
CL-002|Wool cloth|2.1|1|0|cloth|1
CL-003|Silver thread|8|.05|0|cloth|4
CL-004|Blue linen|3.3|.8|0|cloth|2
CL-005|Grey cloak|7.4|1.5|0|cloth|2
CL-006|Still-blue robe|15.1|1.5|0|cloth|3
CL-008|Torrent-red cape|12|1.5|0|cloth|3
CL-009|Work apron|6.2|.5|0|cloth|1
CL-011|Seer's veil|9.3|.2|0|cloth|4
CL-012|Court mantle|41|2|0|cloth|5
DT-001|Scrying bowl|4.4|3|0|div|1
DT-003|Divining coin|1.2|.05|0|div|2
DT-007|Bronze tongue|7.1|2|0|div|3
DT-009|Star glass|20.4|.8|0|div|4
DT-010|Cave lamp|7.4|1.5|0|light|2
OF-005|Prayer beads|4.2|.2|0|off|2
rope|Rope|.8|1.2|0|tool|1
flour|Flour|.5|1|40|food|1
clay|River clay|.1|2|0|raw|1
pale_clay|Pale clay|.15|2|0|raw|1
trunk|Cypress trunk|2.3|14|0|raw|1
offcuts|Cypress offcuts|.1|.6|0|raw|1
ironwood|Ironwood log|5|14|0|raw|1
sawdust|Sawdust|.05|.3|0|raw|1
blue_dye|Blue dye|.6|.3|0|raw|1
red_madder|Red madder|.5|.3|0|raw|1
cave_sand|Cave sand|.1|2|0|raw|1
brass_ore|Brass ore|1|3|0|raw|1
fuel|Fuel wood|.1|1|0|raw|1
tin|Tin|2|2|0|raw|2
silver|Imported silver|6|.5|0|raw|3
flax|Terrace flax|.6|.8|0|raw|1
wool|Terrace wool|.8|.6|0|raw|1
hemp|Terrace hemp|.4|.8|0|raw|1
wheat|Wheat|.3|1|0|raw|1
water|Water|.02|1|0|raw|1
tallow|Tallow|.3|.5|30|raw|1
wax|Beeswax|.8|.4|0|raw|1
wick|Wick|.1|.05|0|raw|1
fish|Fresh fish|.6|.8|2|food|1`};
// Recipe row: id|name|workshop|tool item (or -)|inputs (id*n,...)|outputs|hours|crew|min skill (0 Apprentice, 1 Journeyman, 2 Master)
CRD.RECIPES=`
CR-001|Dress cut stone|yard|TL-005|ST-001*2|ST-002*1|2|1|0
CR-002|Cut pale limestone|yard|TL-005|ST-003*2|ST-002*2|1.5|1|0
CR-003|Cut basalt footing|yard|TL-003|ST-004*2|ST-002*2|4|2|2
CR-004|Dress keystone|yard|TL-005|ST-002*1|BR-005*1|3|1|2
CR-005|Crush gravel|yard|TL-002|ST-001*2|ST-007*3|1|2|0
CR-006|Gather river pebbles|gravel|TL-002|-|ST-006*4|1|2|0
CR-007|Set cave lamp|lantern|-|ST-008*1,BG-001*2,BG-010*1|DT-010*1|3|1|1
CR-008|Shape scrying bowl|yard|TL-005|ST-005*1,ST-002*1|DT-001*1|5|1|2
CR-009|Fire common brick|kiln|-|clay*6,offcuts*2|BR-001*20|6|2|0
CR-010|Fire pale brick|kiln|-|pale_clay*6,offcuts*2|BR-002*20|7|2|1
CR-011|Glaze blue brick|kiln|-|BR-001*10,blue_dye*1|BR-003*10|8|2|1
CR-012|Fire hollow brick|kiln|-|clay*3,sawdust*2|BR-004*20|6|2|1
CR-013|Burn lime, small kiln|kiln|-|ST-001*2,offcuts*1|BR-006*6|8|2|0
CR-014|Burn lime, bulk kiln|kiln|-|ST-001*6,offcuts*3|BR-006*20|12|3|1
CR-015|Rip cypress log|sawpit|-|trunk*1|TM-001*4,offcuts*2,sawdust*2|3|2|0
CR-016|Square cypress beam|sawpit|-|trunk*1|TM-002*2,offcuts*2|4|2|1
CR-017|Split shingle|sawpit|-|offcuts*2|TM-003*6|1|1|0
CR-018|Carve timber lintel|sawpit|TL-005|TM-001*1|TM-004*1|4|1|2
CR-019|Build ladder|sawpit|-|TM-001*2|TL-006*1|2|1|1
CR-020|Lash plank scaffold kit|sawpit|-|TM-001*4,rope*2|TL-007*1|3|2|1
CR-021|Turn ironwood post|sawpit|-|ironwood*1|TM-005*2|4|2|2
CR-022|Raise crane jib|sawpit|TL-003|TM-002*1,BG-001*2|TL-008*1|6|2|2
CR-023|Fire clay roof tile|kiln|-|clay*4|TI-001*8|6|2|0
CR-024|Split slate tile|yard|TL-005|ST-002*1|TI-002*4|2|1|1
CR-025|Glaze roof tile|kiln|-|TI-001*4,blue_dye*1|TI-003*4|8|2|2
CR-026|Gild ridge tile|glass|-|TI-003*2,BG-001*3|TI-004*1|10|2|2
CR-027|Melt river glass pane|glass|-|cave_sand*4,offcuts*2|BG-006*2|6|2|1
CR-028|Draw glass bead|glass|-|BG-006*1|BG-007*4|2|1|0
CR-029|Blow blue bottle|glass|-|blue_dye*1,BG-006*2|BG-009*2|3|1|1
CR-030|Grind ground lens|glass|-|BG-006*2,BG-001*1|BG-008*1|8|1|2
CR-031|Set star glass|glass|-|BG-008*1,ST-005*1|DT-009*1|12|1|2
CR-032|String prayer beads|rope|-|BG-007*5,rope*1|OF-005*1|1|1|0
CR-033|Smelt brass pin|brass|-|brass_ore*2,fuel*2|BG-001*10|4|2|0
CR-034|Cast brass fish charm|brass|TL-001|BG-001*2|BG-002*1|2|1|1
CR-035|Cast handbell|brass|-|BG-001*4|BG-004*1|5|2|2
CR-036|Strike divining coin|brass|TL-001|BG-001*1|DT-003*2|1|1|1
CR-037|Cut gauge needle|brass|-|BG-001*2|BG-005*1|3|1|2
CR-038|Cast bronze tongue|brass|-|BG-001*3,tin*1|DT-007*1|6|2|2
CR-039|Pierce brass lamp|brass|TL-001|BG-001*2,BG-006*1|BG-003*1|4|1|1
CR-040|Ret and weave linen|weave|-|flax*4|CL-001*2|8|2|0
CR-041|Spin and weave wool|weave|-|wool*4|CL-002*1|6|2|0
CR-042|Dye blue linen|dye|-|CL-001*2,blue_dye*1|CL-004*2|4|2|1
CR-043|Sew grey cloak|tailor|-|CL-002*2,CL-001*1|CL-005*1|4|1|1
CR-044|Sew work apron|tailor|-|CL-001*2|CL-009*1|1|1|0
CR-045|Draw silver thread|weave|-|silver*1|CL-003*3|3|1|2
CR-046|Sew still-blue robe|tailor|-|CL-004*3|CL-006*1|6|1|2
CR-047|Dye torrent-red cape|dye|-|CL-002*2,red_madder*1|CL-008*1|5|1|1
CR-048|Weave seer's veil|weave|-|CL-003*2,CL-001*2|CL-011*1|8|1|2
CR-049|Embroider court mantle|tailor|-|CL-003*4,CL-004*2|CL-012*1|20|3|2
CR-050|Walk rope|rope|-|hemp*3|rope*2|2|2|0
CR-051|Forge trowel|yard|-|BG-001*1,TM-001*1|TL-001*1|1|1|0
CR-052|Hang plumb line|yard|-|ST-001*1,rope*1|TL-003*1|.5|1|0
CR-053|Set chisel|yard|-|ST-004*1,BG-001*1|TL-005*1|1|1|1
CR-054|Frame hod|sawpit|-|TM-001*2,rope*1|TL-002*1|2|1|0
CR-055|Mill wheat to flour|mill|-|wheat*4|flour*2|2|2|0
CR-056|Bake daily loaf|bakery|-|flour*2,water*1|FD-001*10|3|1|0
CR-057|Bake white loaf|bakery|-|flour*1,water*1|FD-002*5|3|1|1
CR-058|Brew small ale|brew|-|wheat*3,water*2|FD-008*4|6|2|0
CR-059|Dip tallow candle|chandler|-|tallow*2,wick*1|BG-010*4|2|1|0
CR-060|Pour wax candle|chandler|-|wax*3,wick*1|BG-011*2|3|1|1
CR-061|Make porter's yoke|sawpit|-|TM-001*2,rope*1|TL-012*1|2|1|0`;
// Workshops: name|skill line|till key in EC.till (or '' = Crown Hearth)|trade jobs that staff it|town size gate (people) when no one of that trade lives here yet|rent dr per batch hour
CRD.WORKSHOPS=`
yard|Mason's Yard|masonry|yard|mason,quarrier|0|.5
kiln|Mason's Kiln|masonry|yard|mason|60|.6
gravel|Gravel bank|masonry||porter|0|0
sawpit|The Sawpit|carpentry|sawpit|sawyer,cutter|0|.5
lantern|Lanternkeeper's bench|light||warden|90|.4
glass|Glassworks|glass||glassblower|120|.9
brass|Brassfoundry|brass||smith|100|.8
weave|Weaving Shed|cloth||weaver|70|.4
tailor|Tailor's Loft|cloth||tailor|80|.4
dye|Dyeworks|cloth||dyer|90|.4
rope|Ropewalk|cloth||ropewright|60|.3
chandler|Chandlery|light||chandler|70|.3
brew|Brewhouse|food||brewer|80|.4
mill|Windmill|food|bakery|farmer,miller|60|.3
bakery|The Daily Loaf|food|bakery|baker|0|.3`;
// Gathering nodes: kind|name|raw id|yield per gather|gather hours|regrow game hours|months in season (0-11, '' = all)|zone x0,x1,z0,z1 (guess; the game checks land and water)|water-side (1 needs water within 7 m)|count
CRD.NODES=`
clay|River clay bank|clay|4|1|48||-60,60,-40,5|1|3
pale_clay|Pale clay face|pale_clay|4|1|60||-70,70,-120,-70|0|2
trunk|Cypress grove|trunk|1|1.5|72||-90,-30,-90,-40|0|4
offcuts|Windfall brush|offcuts|4|.5|36||-90,30,-90,0|0|4
ironwood|Ironwood stand|ironwood|1|2|120||60,110,-140,-90|0|2
cave_sand|Cave sand drift|cave_sand|4|1|60||-50,50,-30,8|1|2
brass_ore|Brass vein|brass_ore|3|2|96||60,110,-200,-150|0|2
flax|Terrace flax|flax|4|1|72|4,5,6,7|-20,60,-120,-60|0|3
wool|Terrace sheep|wool|3|1|72|3,4,5,8|-60,20,-120,-60|0|3
hemp|Terrace hemp|hemp|4|1|72|5,6,7,8|-20,60,-120,-60|0|3
wheat|Terrace wheat|wheat|6|1|72|6,7,8|-60,60,-150,-80|0|3
tallow|Tallow pot|tallow|2|.5|60||-20,40,-40,0|0|1
wax|Hives|wax|2|1|72|3,4,5,6,7,8|-60,20,-130,-80|0|2
red_madder|Madder patch|red_madder|3|1|60|4,5,6,7,8|-40,50,-100,-50|0|2
blue_dye|Woad bed|blue_dye|3|1|60|4,5,6,7,8|-40,50,-100,-50|0|2
sawdust|Sawpit sweepings|sawdust|4|.5|24||-90,-30,-60,-40|0|1
fuel|Fuel stack|fuel|4|.5|24||-90,30,-90,0|0|2
wick|Hemp wicks|wick|4|.5|48||-20,40,-40,0|0|1
water|Well|water|4|.2|0||-10,30,-40,0|0|1`;
if(typeof module!=='undefined'&&module.exports)module.exports=CRD;
