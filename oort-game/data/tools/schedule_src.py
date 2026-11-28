# Transcribed from Notion "Content: NPC Schedules and Traits" v1.0 (26 Nov 2026). Source of truth stays in Notion;
# when the page is exported to src/notion/npc-schedules.md, replace this file with a parser. Runs are "hour[-hour] activity@location".
TA="18 prayer@temple;19 supper@home;20 social@tavern;21 walk_home@path;22 rest@home;23 sleep@home"
TD="15-16 visit_temple@temple;17 walk_home@path;18 prayer@temple;19 supper@home;20 festival_social@plaza;21 walk_home@path;22 rest@home;23 sleep@home"
DM="12 lunch@tavern;13-14 market@market;"+TD       # shared tail of most rest days

SCHED={
'scholars':{
 'A':"0-5 sleep@home;6 wake_wash@home;7 breakfast@home;8 walk_library@path;9 teach_class@lecture;10 copy_readings@library;11 archive@library;12 lunch@tavern;13 archive@library;14-15 record_readings@tower;16 lecture_steps@lecture;17 archive@library;"+TA,
 'B':"0-4 sleep@home;5 wake_wash@home;6 breakfast@home;7 walk_library@path;8 copy_readings@library;9 archive@library;10-11 teach_class@lecture;12 lunch@tavern;13 archive@library;14-15 record_readings@tower;16 archive@library;17 walk_home@path;18 prayer@temple;19 supper@home;20 social@tavern;21 walk_home@path;22 write_desk@home;23 sleep@home",
 'C':"0-7 sleep@home;8 wake_breakfast@home;9 walk_library@path;10 teach_class@lecture;11 archive@library;12 lunch@tavern;13-14 rest@home;15 walk_library@path;16-17 archive@library;18 prayer@temple;19 supper@home;20 social@tavern;21 walk_home@path;22 write_desk@home;23 sleep@home",
 'D':"0-7 sleep@home;8 wake_breakfast@home;9 walk_plaza@path;10-11 talk_browse@plaza;"+DM},
'builders':{
 'A':"0-5 sleep@home;6 wake_wash@home;7 breakfast@home;8 walk_site@path;9-11 lay_brick@site;12 lunch@tavern;13-15 lay_brick@site;16 hod_runs@yard;17 walk_home@path;"+TA.replace("22 rest","22 rest"),
 'B':"0-4 sleep@home;5 wake_wash@home;6 breakfast@home;7 walk_site@path;8-11 lay_brick@site;12 lunch@site;13-15 lay_brick@site;16 hod_runs@yard;17 prayer@temple;18 supper@home;19-20 social@tavern;21 walk_home@path;22 rest@home;23 sleep@home",
 'C':"0-7 sleep@home;8 wake_breakfast@home;9 walk_site@path;10-11 lay_brick@site;12 lunch@tavern;13-14 rest@home;15 walk_site@path;16-18 lay_brick@site;19 supper@home;20 social@tavern;21 walk_home@path;22 rest@home;23 sleep@home",
 'D':"0-7 sleep@home;8 wake_breakfast@home;9 walk_plaza@path;10-11 talk_browse@plaza;12 lunch@tavern;13-14 market@market;15-16 visit_temple@temple;17 walk_home@path;18-19 supper@home;20 festival_social@plaza;21 walk_home@path;22 rest@home;23 sleep@home"},
'quarriers_sawyers':{
 'A':"0-5 sleep@home;6 wake_breakfast@home;7 walk_quarry@path;8-9 cut_stone@yard;10-11 haul_stone@path;12 lunch@tavern;13-15 sawpit_pairs@yard;16 stack_planks@yard;17 walk_home@path;"+TA,
 'B':"0-4 sleep@home;5 wake_wash@home;6 walk_quarry@path;7-9 cut_stone@yard;10-11 haul_stone@path;12 lunch@yard;13-15 sawpit_pairs@yard;16 stack_planks@yard;17 walk_home@path;"+TA,
 'C':"0-6 sleep@home;7 wake_breakfast@home;8 walk_sawpit@path;9-11 saw_cypress@yard;12 lunch@tavern;13-14 rest@home;15-16 haul_planks@path;17 stack_planks@yard;"+TA,
 'D':"0-6 sleep@home;7 wake_breakfast@home;8 walk_plaza@path;9-10 talk_browse@plaza;11 market@market;"+DM},
'farmers_millers':{
 'A':"0-5 sleep@home;6 wake_breakfast@home;7 walk_field@path;8-9 tend_wheat@field;10-11 carry_sacks@path;12 lunch@field;13-14 grind_grain@mill;15 sack_flour@mill;16 carry_flour@path;17 walk_home@path;"+TA,
 'B':"0-4 sleep@home;5 wake_wash@home;6 walk_field@path;7-9 tend_wheat@field;10-11 carry_sacks@path;12 lunch@field;13-14 grind_grain@mill;15 sack_flour@mill;16 carry_flour@path;17 walk_home@path;"+TA,
 'C':"0-6 sleep@home;7 wake_breakfast@home;8 walk_field@path;9-11 tend_wheat@field;12 lunch@tavern;13-14 rest@home;15-16 grind_grain@mill;17 sack_flour@mill;"+TA,
 'D':"0-6 sleep@home;7 wake_breakfast@home;8 walk_plaza@path;9-10 talk_browse@plaza;11 market@market;"+DM},
'bakers':{
 'A':"0-2 sleep@home;3 wake_wash@home;4 walk_bakery@path;5 fire_oven@bakery;6 mix_shape_dough@bakery;7 open_counter@bakery;8-9 sell_bread@bakery;10 breakfast@home;11 rest@home;12 lunch@home;13-23 sleep@home",
 'B':"0-3 sleep@home;4 wake_wash@home;5 walk_bakery@path;6 fire_oven@bakery;7 mix_shape_dough@bakery;8-9 sell_bread@bakery;10 breakfast@home;11 rest@home;12 lunch@home;13-17 sleep@home;18 prayer@temple;19 supper@home;20 rest@home;21-23 sleep@home",
 'C':"0-5 sleep@home;6 wake_breakfast@home;7 walk_bakery@path;8-9 bake@bakery;10-11 sell_bread@bakery;12 lunch@tavern;13-14 rest@home;15 walk_bakery@path;16-17 mix_dough@bakery;18 prayer@temple;19 supper@home;20 social@tavern;21 walk_home@path;22-23 sleep@home",
 'D':"0-5 sleep@home;6 wake_breakfast@home;7 walk_plaza@path;8-9 talk_browse@plaza;10-11 market@market;12 lunch@tavern;13 rest@home;14 market@market;"+TD},
'seers':{
 'A':"0-5 sleep@home;6 wake_wash@home;7-8 cave_reading@cave;9-10 write_notes@tower;11 teach_apprentices@tower;12 lunch@tower;13-14 court_audience@court;15 walk_cave@path;16 cave_reading@cave;17 climb_write_notes@tower;18 prayer@temple;19 supper@home;20 social@tavern;21 walk_home@path;22 write_desk@home;23 sleep@home",
 'B':"0-4 sleep@home;5 wake_wash@home;6 walk_cave@path;7 cave_reading@cave;8 climb_write_notes@tower;9 write_notes@tower;10-11 teach_apprentices@tower;12 lunch@tower;13-14 rest@home;15 walk_cave@path;16 teach_apprentices@tower;17 write_notes@tower;"+TA,
 'C':"0-6 sleep@home;7 wake_breakfast@home;8 walk_cave@path;9 cave_reading@cave;10 climb_write_notes@tower;11 write_notes@tower;12 lunch@tavern;13-14 rest@home;15 walk_cave@path;16 cave_reading@cave;17 write_notes@tower;18 prayer@temple;19 supper@home;20 social@tavern;21 walk_home@path;22 write_desk@home;23 sleep@home",
 'D':"0-6 sleep@home;7 wake_breakfast@home;8 walk_plaza@path;9-10 talk_browse@plaza;11 market@market;"+DM},
'court':{
 'A':"0-5 sleep@home;6 wake_wash@home;7 breakfast@home;8 walk_court@path;9-10 court_duty@court;11 audience@court;12 lunch@court;13-14 rest@home;15-16 audience@court;17 walk_home@path;18 prayer@temple;19 supper@court;20 social@court;21 walk_home@path;22 rest@home;23 sleep@home",
 'B':"0-5 sleep@home;6 wake_wash@home;7 breakfast@home;8 walk_tower@path;9-11 crown_watch@tower;12 lunch@tower;13-14 rest@home;15-16 court_duty@court;17 walk_home@path;18 prayer@temple;19 supper@home;20 social@court;21 walk_home@path;22 rest@home;23 sleep@home",
 'C':"0-6 sleep@home;7 wake_breakfast@home;8 walk_court@path;9-10 court_duty@court;11 audience@court;12 lunch@court;13-14 rest@home;15 court_duty@court;16 audience@court;17 walk_home@path;18 prayer@temple;19 supper@court;20 social@court;21 walk_home@path;22 rest@home;23 sleep@home",
 'D':"0-6 sleep@home;7 wake_breakfast@home;8 walk_plaza@path;9-10 talk_browse@plaza;11 market@market;12 lunch@tavern;13-14 market@market;15-16 visit_temple@temple;17 walk_home@path;18 prayer@temple;19 supper@court;20 festival_social@plaza;21 walk_home@path;22 rest@home;23 sleep@home"},
'wardens':{
 'A':"0-5 sleep@home;6 wake_wash@home;7 breakfast@home;8 walk_gate@path;9 gate_duty@gate;10-11 patrol@path;12 lunch@gate;13-14 cave_duty@cave;15-16 patrol@path;17 gate_duty@gate;18 prayer@temple;19 supper@post;20 social@tavern;21 walk_home@path;22-23 sleep@home",
 'B':"0-5 patrol@path;6-7 gate_duty@gate;8-9 cave_duty@cave;10-11 patrol@path;12 lunch@gate;13-14 rest@home;15 patrol@path;16-17 gate_duty@gate;18 prayer@temple;19 supper@post;20 rest@home;21-23 sleep@home",
 'C':"0-6 sleep@home;7 wake_breakfast@home;8 walk_gate@path;9 gate_duty@gate;10-11 patrol@path;12 lunch@gate;13-14 rest@home;15 walk_gate@path;16-17 gate_duty@gate;18 prayer@temple;19 supper@post;20 social@tavern;21 walk_home@path;22-23 sleep@home",
 'D':"0-6 sleep@home;7 wake_breakfast@home;8 walk_plaza@path;9-10 talk_browse@plaza;11 market@market;12 lunch@tavern;13-14 market@market;15-16 visit_temple@temple;17 walk_home@path;18 prayer@temple;19 supper@home;20 festival_social@plaza;21 walk_home@path;22 rest@home;23 sleep@home"},
'merchants_artisans':{
 'A':"0-6 sleep@home;7 wake_breakfast@home;8 open_stall@market;9-11 sell@market;12 lunch@tavern;13-16 sell@market;17 close_stall@market;18 prayer@temple;19 supper@home;20 social@tavern;21 walk_home@path;22 count_coin@home;23 sleep@home",
 'B':"0-5 sleep@home;6 wake_wash@home;7 breakfast@home;8 open_stall@market;9 sell@market;10-11 work@workshop;12 lunch@workshop;13-14 work@workshop;15-16 sell@market;17 close_stall@market;18 prayer@temple;19 supper@home;20 social@tavern;21 walk_home@path;22 rest@home;23 sleep@home",
 'C':"0-7 sleep@home;8 wake_breakfast@home;9 walk_workshop@path;10-11 work@workshop;12 lunch@tavern;13-14 rest@home;15-17 work@workshop;18 prayer@temple;19 supper@home;20 social@tavern;21 walk_home@path;22 rest@home;23 sleep@home",
 'D':"0-7 sleep@home;8 wake_breakfast@home;9 walk_plaza@path;10-11 talk_browse@plaza;"+DM}}
LOCS="home path site yard mill bakery market plaza temple library lecture tower court cave gate tavern field workshop post".split()
# class: (station, wage band dr/day, payer, dialogue page)
CLASSES={'scholars':(3,10,'crown_chest','scholars'),'builders':(2,9,'site_client','workers'),'quarriers_sawyers':(1,7,'workplace_till','workers'),
 'farmers_millers':(1,6,'workplace_till','farmers-and-bakers'),'bakers':(2,8,'workplace_till','farmers-and-bakers'),'seers':(4,14,'crown_chest','seers'),
 'court':(5,20,'court_purse','queen-and-court'),'wardens':(3,8,'crown_chest','wardens'),'merchants_artisans':(3,12,'own_till','merchants-and-artisans')}
MOODS=[('torrent_warning',1,'All classes. Outdoor work stops; seers skip cave duty; wardens go to the gorge rail; merchants close; everyone else prays at 18:00'),
 ('hunger',2,'No meal for 6 game hours or bread short. Skip Social, go to Bakery or Tavern first; work speed -20 percent after 2 hours'),
 ('rain',3,'Rain or fog. Exposed sites pause; NPCs go to Tavern or Market; stalls shut after 2 hours'),
 ('festival',4,'Festival day or Torrent bounty day. Follow template D; Plaza at 20:00')]
TRAITS="""shy|Shy|Avoids crowds; social slot moves to the Still Pool or a quiet bench
boastful|Boastful|Seeks Plaza and Market; talks up their trade
superstitious|Superstitious|Checks the gauge pillar before work; will not build on Torrent days
early_riser|Early riser|Wakes 1 hour earlier (excludes night_owl)
night_owl|Night owl|Sleeps 1 hour later (excludes early_riser)
greedy|Greedy|Prefers Market; haggles; shop margin 15 percent
generous|Generous|Shares food with hungry neighbours
curious|Curious|Walks to cave mouths on free time
gossipy|Gossipy|Visits Tavern and Market at every chance
pious|Pious|Adds 20 minutes to prayer
cynical|Cynical|Doubts omens; ignores warnings without proof
cheerful|Cheerful|Whistles on paths; greets first
grumpy|Grumpy|Complains about work and weather
proud|Proud|Refuses small help; insists on trade titles
forgetful|Forgetful|Misses one task a week
nervous|Nervous|Shelters early in rain and Swift; hates ladders
brave|Brave|Takes the highest scaffold; works Torrent under cover
stubborn|Stubborn|Refuses to change route once set
kind|Kind|Checks on the sick and hungry
lazy|Lazy|Starts late; longer breaks
hard_worker|Hard worker|Adds 2 hours of work; skips Social
romantic|Romantic|Walks lantern paths at dusk
jealous|Jealous|Watches rival builds
honest|Honest|Tells the truth about readings and stock; shop margin 0
sly|Sly|Lies about stock and prices; shop margin 8 percent (default)
glutton|Glutton|Eats an extra meal; hunger hits after 4 hours
melancholic|Melancholic|Sits by the river at dusk
musical|Musical|Sings at work; leads festival songs
loyal|Loyal|Stays with their trade boss; follows the steward
sceptical_of_authority|Sceptical of authority|Ignores court duty; grumbles at orders""".split("\n")
