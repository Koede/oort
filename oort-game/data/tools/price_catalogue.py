#!/usr/bin/env python3
"""Prices the Item Catalogue by Sim Core Spec 10A.5: price = (labour + inputs) x 1.18 (cost-plus, first listing).
Reads src/notion/item-catalogue.base.md, writes src/notion/item-catalogue.md (adds the pricing columns) and
src/notion/legacy-item-prices.md (prices for the 72 unpriced shop-stock items that predate the catalogue ids).
Run: python3 tools/price_catalogue.py   (then: python3 tools/oortdata.py export; validate)
All numbers are tuning guesses (TG) built on the anchors below. Money v1.2: drip (dr), shell 10 dr, ring 100 dr; price_td = tenth-drips."""
import os,re,sys
ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
MARKUP=1.18; DAY_H=8.0
# wage bands, dr a day (10A.4 bands 6 to 20; builder and mason 9, porter 6, smith about 12 are quoted in the design pages; the rest take the closest trade)
WAGE={'Mason':9,'Carpenter':9,'Hodman':6,'Porter':6,'Sawyer':8,'Quarrier':7,'Baker':8,'Brewer':8,'Spicer':8,'Miller':7,'Weaver':8,
 'Dyer':8,'Tailor':8,'Ropewright':7,'Brassfounder':12,'Glassblower':12,'Chandler':7,'Lanternkeeper':7,'Scrivener':9,'Seer':10,
 'Cobbler':8,'Potter':8,'Farmer':6,'Beekeeper':6}
# anchors: prices the design pages state for 10A.5 (dr). Used as given, with the cost check shown.
ANCHOR={'ST-001':.6,'BR-001':.3,'TM-001':4.0,'FD-001':1.0,'lamp_oil':3.0,'iron_bar':3.0,'charcoal':.5,'log':2.3,'bread':1.0}
# raw inputs with no catalogue item (dr per unit). F = flagged: estimated, not in any spec page.
RAW={'iron_bar':(3.0,'spec: blacksmith page'),'charcoal':(.5,'spec: blacksmith page'),'log':(2.3,'spec: 10A.5'),
 'brass':(3.0,'nearest comparable: iron bar (same smelt, 3 ore + 2 charcoal, blacksmith page)'),
 'wood_scrap':(.1,'F'),'sand':(.1,'F'),'clay':(.1,'F'),'pale_clay':(.15,'F'),'hemp':(.4,'F'),'wicker':(1.0,'F'),'tallow':(.3,'F'),
 'beeswax':(.8,'F'),'goose_quill':(.1,'F'),'parchment':(1.0,'F'),'leather':(3.0,'F'),'wool_fleece':(.8,'F'),'flax':(.6,'F'),
 'milk':(3.0,'F'),'fish':(.6,'F'),'eel':(1.0,'F'),'mushrooms':(.5,'F'),'cave_soot':(.2,'F'),'woad':(.3,'F'),'ochre':(.3,'F'),
 'red_madder':(.5,'F'),'indigo':(.8,'F'),'silver':(6.0,'F, imported'),'saffron_corm':(6.0,'F, imported'),'pepper_raw':(3.0,'F, imported'),
 'ironwood_log':(5.0,'F'),'cedar_log':(9.0,'F, imported'),'rare_flecks':(8.0,'F, rare seam, no comparable'),'glow_stone':(5.0,'F, rare, no comparable'),
 'court_grapes':(30.0,'F, no comparable: Court cellars are not traded'),'gilt':(3.0,'F'),'fuel':(.1,'F, sawpit offcut per firing'),
 'salt_raw':(.2,'F'),'vinegar_mother':(.1,'F'),'seed_spice':(.3,'F'),'malt':(.2,'F'),'hive_comb':(.4,'F')}
# SPEC: id -> (maker class, hours, inputs "ref:qty,...") or "=other_id" (price copied, nearest comparable) or ("anchor",)
S={}
def add(i,c,h,inp=''): S[i]=(c,h,inp)
# tools
add('TL-001','Mason',2,'brass:.3,wood_scrap:1');add('TL-002','Hodman',3,'TM-001:.5,rope:.2');add('TL-003','Mason',1,'ST-001:.5,rope:.3')
add('TL-004','Carpenter',2,'TM-001:.5');add('TL-005','Mason',2,'brass:.3,charcoal:.3');add('TL-006','Carpenter',3,'TM-001:1.5,rope:.3')
add('TL-007','Carpenter',4,'TM-001:4,rope:2');add('TL-008','Carpenter',12,'TM-002:3,brass:2,rope:2');add('TL-009','Lanternkeeper',1,'brass:.3')
add('TL-010','Scrivener',2,'goose_quill:3,BG-009:.5,cave_soot:.2');add('TL-011','Seer',3,'TM-001:.5,brass:.3');add('TL-012','Porter',2,'TM-001:.5,rope:1,wicker:2')
# stone
add('ST-002','Mason',1,'ST-001:1');add('ST-003','Quarrier',.2,'ST-001:1');add('ST-004','Quarrier',.8,'ST-001:2');add('ST-005','Mason',4,'ST-001:3,rare_flecks:1')
add('ST-006','Porter',.1,'');add('ST-007','Porter',.1,'ST-001:.2');add('ST-008','Lanternkeeper',2,'glow_stone:1')
# brick, timber, tile
add('BR-002','Mason',.1,'pale_clay:1,fuel:.5');add('BR-003','Dyer',.15,'BR-001:1,blue_dye:.2');add('BR-004','Mason',.1,'clay:1,fuel:.5')
add('BR-005','Mason',1.5,'ST-002:1');add('BR-006','Mason',.2,'ST-001:.5,charcoal:1')
add('TM-002','Sawyer',2,'log:1');add('TM-003','Carpenter',.1,'wood_scrap:1');add('TM-004','Carpenter',3,'TM-001:2');add('TM-005','Carpenter',2,'ironwood_log:1')
add('TM-006','Carpenter',4,'cedar_log:1')
add('TI-001','Mason',.1,'clay:1,fuel:.5');add('TI-002','Mason',.3,'ST-002:.3');add('TI-003','Dyer',.2,'TI-001:1,blue_dye:.3');add('TI-004','Glassblower',2,'TI-003:1,brass:.5,gilt:1')
# food and drink
add('FD-002','Baker',.2,'fine_flour:1,fuel:1');add('FD-003','Baker',.1,'wheat:1');add('FD-004','Baker',.08,'flour:.6,fuel:.5')
add('FD-005','Spicer',1,'milk:1');add('FD-006','Spicer',.3,'fish:1,salt:1');add('FD-007','Baker',.3,'FD-001:1,salt:.3,seed_spice:1')
add('FD-008','Brewer',.1,'wheat:1,fuel:.5');add('FD-009','Brewer',.15,'wheat:2,malt:1');add('FD-010','Spicer',.02,'dried_herbs:.5')
add('FD-011','Baker',.4,'flour:1,honey:1');add('FD-012','Spicer',.2,'mushrooms:1');add('FD-013','Spicer',.5,'eel:1,fuel:1')
add('FD-014','Porter',.1,'FD-004:1,FD-005:.2,salt:.3');add('FD-015','Brewer',2,'court_grapes:1');add('FD-016','Spicer',.2,'FD-008:1,dried_herbs:1')
# cloth
add('CL-001','Weaver',1,'flax:1');add('CL-002','Weaver',1,'wool_fleece:1');add('CL-003','Weaver',.5,'silver:1,brass:.1')
add('CL-004','Dyer',.3,'CL-001:1,blue_dye:1');add('CL-005','Tailor',2,'CL-002:2');add('CL-006','Tailor',3,'CL-004:3')
add('CL-007','Tailor',1,'CL-001:1,blue_dye:.5');add('CL-008','Dyer',3,'CL-002:3,madder_red:1');add('CL-009','Tailor',1.5,'CL-001:2')
add('CL-010','Ropewright',1,'rope:1');add('CL-011','Tailor',2,'CL-003:.5,CL-001:1');add('CL-012','Tailor',8,'CL-003:2,CL-004:3,madder_red:1')
# brass and glass
add('BG-001','Brassfounder',.1,'brass:.1');add('BG-002','Brassfounder',.5,'brass:.5');add('BG-003','Brassfounder',2,'brass:1.5,BG-006:.5')
add('BG-004','Brassfounder',1.5,'brass:2');add('BG-005','Brassfounder',1,'brass:.3');add('BG-006','Glassblower',1,'sand:2,charcoal:2')
add('BG-007','Glassblower',.2,'sand:.5,charcoal:.3');add('BG-008','Glassblower',8,'BG-006:2,BG-001:1');add('BG-009','Glassblower',.5,'sand:1,charcoal:1,blue_dye:.2')
add('BG-010','Chandler',.1,'tallow:1,wick:1');add('BG-011','Chandler',.2,'beeswax:1,wick:1');add('BG-012','Lanternkeeper',3,'brass:2,BG-006:1,BG-010:1')
# divining
add('DT-001','Seer',2,'ST-001:2');add('DT-002','Seer',.1,'ST-006:1');add('DT-003','Seer',.3,'brass:.2');add('DT-004','Scrivener',.5,'clay:1,charcoal:.2')
add('DT-005','Seer',1,'TM-001:.5,brass:.3');add('DT-006','Seer',.5,'CL-001:1');add('DT-007','Brassfounder',2,'brass:1')
add('DT-008','Scrivener',.5,'cave_soot:1,tallow:1,BG-009:.5');add('DT-009','Glassblower',6,'ST-005:.3,BG-006:1');add('DT-010','Lanternkeeper',2,'brass:1,lamp_oil:.5')
add('DT-011','Scrivener',6,'parchment:2,DT-008:.5');add('DT-012','Scrivener',2,'parchment:1,blue_dye:.3')
# offerings
add('OF-001','Baker',.02,'FD-001:1');add('OF-002','Chandler',.05,'lamp_oil:.5');add('OF-003','Chandler',.02,'BG-010:1');add('OF-004','Brassfounder',.3,'brass:.3,silver:.2')
add('OF-005','Glassblower',.3,'BG-007:5,rope:.2');add('OF-006','Spicer',.02,'salt:1');add('OF-007','Miller',.1,'wheat:1');add('OF-008','Dyer',.05,'CL-004:.2')
add('OF-009','Scrivener',.1,'DT-008:.3');add('OF-010','Mason',.1,'ST-003:.2');add('OF-011','Ropewright',.1,'rope:.2');add('OF-012','Brewer',.1,'FD-015:.3')
# legacy shop-stock items that gained no catalogue id (ids as in core/items.json). Aliases copy a catalogue price.
add('wheat','Farmer',.3,'seed_spice:.2');add('flour','Miller',.1,'wheat:1');add('fine_flour','Miller',.2,'wheat:1.2')
add('rope','Ropewright',.3,'hemp:1');add('wick','Chandler',.02,'hemp:.2');add('blue_dye','Dyer',.2,'woad:1')
add('ochre_dye','Dyer',.2,'ochre:1');add('madder_red','Dyer',.2,'red_madder:1');add('salt','Spicer',.1,'salt_raw:1')
add('dried_herbs','Farmer',.2,'');add('honey','Beekeeper',.8,'hive_comb:1');add('vinegar','Brewer',.1,'FD-008:1,vinegar_mother:1')
add('pickled_fish','Spicer',.3,'fish:1,vinegar:.3,salt:.3');add('saffron','Spicer',.2,'saffron_corm:1');add('pepper','Spicer',.1,'pepper_raw:1')
add('oat_cake','Baker',.1,'flour:.3,fuel:.5');add('hard_biscuit','Baker',.1,'flour:.4,fuel:1');add('sweet_bun','Baker',.2,'flour:.3,honey:.3,fuel:.5')
add('grain_sack','Porter',.2,'wheat:10,wicker:.5');add('bread_knife','Brassfounder',1,'iron_bar:.3,wood_scrap:1')
add('wax_taper','Chandler',.1,'beeswax:.3,wick:1');add('beeswax_block','Chandler',.2,'beeswax:3');add('snuffer','Brassfounder',.5,'brass:.2')
add('candle_box','Carpenter',.5,'TM-003:2');add('hand_lantern','Lanternkeeper',2,'brass:1,BG-006:.5');add('teal_cloth','Dyer',.3,'CL-001:1,blue_dye:1')
add('cream_wool','Weaver',.5,'wool_fleece:1');add('indigo_cloth','Dyer',.3,'CL-001:1,indigo:1');add('scroll_ink','Scrivener',.3,'cave_soot:1,BG-009:.3')
add('work_tunic','Tailor',2,'CL-001:2');add('leather_apron','Cobbler',1.5,'leather:1');add('satchel','Cobbler',2,'leather:1.3');add('hard_cap','Cobbler',1.5,'leather:.7,CL-002:.3')
add('embroidery_sampler','Tailor',3,'CL-001:1,CL-003:.1');add('water_glyph_ribbon','Weaver',.4,'CL-004:.3,CL-003:.1')
add('boots','Cobbler',4,'leather:2');add('leather_harness','Cobbler',2,'leather:1,brass:.3');add('wooden_clog','Carpenter',1,'TM-001:.5')
add('pulley_block','Carpenter',1.5,'TM-001:.8,brass:.3,rope:.5');add('knot_book','Scrivener',3,'parchment:2');add('brass_notch_plate','Brassfounder',1,'brass:.6')
add('bell_clapper','Brassfounder',1.5,'iron_bar:.5,brass:.3');add('brass_ring','Brassfounder',.3,'brass:.3');add('pocket_gauge','Brassfounder',3,'brass:1,BG-006:.2')
add('toll_stamp','Brassfounder',1,'brass:.6,wood_scrap:1');add('flask','Glassblower',.4,'sand:1,charcoal:.8');add('lantern_glass','Glassblower',.3,'sand:1,charcoal:.5')
add('glass_rod','Glassblower',.2,'sand:.5,charcoal:.3');add('pale_glass_bowl','Glassblower',.8,'sand:2,charcoal:1.5')
add('clay_jar','Potter',.4,'clay:1,charcoal:.5');add('water_jug','Potter',.5,'clay:1.2,charcoal:.5');add('lidded_pot','Potter',.6,'clay:1.2,charcoal:.6')
add('drinking_cup','Potter',.2,'clay:.5,charcoal:.3');add('serving_bowl','Potter',.3,'clay:.7,charcoal:.4');add('oil_jar','Potter',.8,'clay:2,charcoal:.8')
add('cooking_pot','Potter',.8,'clay:1.5,charcoal:.8');add('paper_lantern','Lanternkeeper',.5,'parchment:.5,TM-003:1')
add('cloth_shade','Tailor',.4,'CL-001:.5');add('lamp_post_cap','Brassfounder',2,'brass:1.5')
ALIAS={'tallow_candle':'BG-010','silver_thread':'CL-003','river_glass':'BG-006','hod':'TL-002','trowel':'TL-001','chisel':'TL-005','lamp_hook':'TL-009',
 'divining_coin':'DT-003','glass_bead':'BG-007','glass_lens':'BG-008','bottle':'BG-009','roof_tile':'TI-001','cloak':'CL-005','dyers_apron':'CL-009'}
LEGACY_PRICED={'cypress_plank','cut_stone','rough_stone','bread','lamp_oil'}   # already priced from econ.js BASEP; left alone
P={};D={};FLAG=set()
def price(k):
    if k in P: return P[k]
    if k in RAW and k not in S and k not in ANCHOR_USED: 
        v,src=RAW[k];P[k]=v;D[k]=f'raw input {v} dr ({src})'
        if src.startswith('F'): FLAG.add(k)
        return v
    if k in ANCHOR and k not in ('iron_bar','charcoal','log'):
        c,h,inp=S[k] if k in S else (None,0,'')
        cost=None
        if k in S:
            lab=WAGE[c]*h/DAY_H;ins=sum(price(r)*float(q) for r,q in (x.split(':') for x in inp.split(',') if x))
            cost=(lab+ins)*MARKUP
        P[k]=ANCHOR[k];D[k]=f'anchor {ANCHOR[k]} dr (10A.5 spec price)'+(f'; cost rule gives {cost:.2f}' if cost is not None else '')
        return P[k]
    if k in ANCHOR: P[k]=ANCHOR[k];D[k]=f'spec {ANCHOR[k]} dr';return P[k]
    if k in ALIAS: P[k]=price(ALIAS[k]);D[k]=f'nearest comparable {ALIAS[k]}, same price';return P[k]
    c,h,inp=S[k];lab=WAGE[c]*h/DAY_H;parts=[]
    ins=0.0
    for x in inp.split(','):
        if not x: continue
        r,q=x.split(':');q=float(q);pr=price(r);ins+=pr*q;parts.append(f'{r} {q:g}x{pr:g}')
        if r in FLAG or any(f.startswith(r+'<-') for f in FLAG): FLAG.add(k+'<-'+r)
    tot=(lab+ins)*MARKUP;P[k]=tot
    D[k]=f'{c} {h:g}h x {WAGE[c]}/8 = {lab:.2f}; inputs '+('+'.join(parts) if parts else 'none')+f' = {ins:.2f}; x1.18 = {tot:.2f}'
    return tot
ANCHOR_USED=set()
def td(k): return max(1,int(round(price(k)*10)))
def main():
    base=open(os.path.join(ROOT,'src/notion/item-catalogue.base.md'),encoding='utf8').read().split('\n');out=[];n=0
    for ln in base:
        if ln.startswith('| ID |'): out.append(ln+' Price (td) | Price source |');continue
        if re.match(r'\| (TL|ST|BR|TM|TI|FD|CL|BG|DT|OF)-\d+ \|',ln):
            i=ln.split('|')[1].strip();t=td(i);n+=1
            src='10A.5 anchor' if i in ANCHOR else '10A.5 cost-plus'
            if any(f.startswith(i+'<-') for f in FLAG): src+='; input estimated (flag)'
            out.append(ln+f' {t} | {src}: {D[i]} |');continue
        if ln.startswith('| --- |'): out.append(ln+' --- | --- |');continue
        out.append(ln)
    open(os.path.join(ROOT,'src/notion/item-catalogue.md'),'w',encoding='utf8').write('\n'.join(out))
    L=['# Legacy item prices (27 Nov 2026)','','Prices for the shop-stock items that were exported from shops.md before the catalogue ids existed. Generated by `tools/price_catalogue.py` with the same 10A.5 rule. An alias row copies the price of its nearest catalogue comparable.','','## Legacy items','','| ID | Price (td) | Price source |','| --- | --- | --- |']
    m=0
    for k in list(S)+list(ALIAS):
        if re.match(r'^[A-Z]{2}-\d',k) or k in LEGACY_PRICED: continue
        if k=='fine_flour': continue   # helper input, not a shop item
        if k in RAW and k not in S: continue
        t=td(k);m+=1
        fl='; input estimated (flag)' if any(f.startswith(k+'<-') for f in FLAG) else ''
        L.append(f'| {k} | {t} | 10A.5 cost-plus{fl}: {D[k]} |')
    open(os.path.join(ROOT,'src/notion/legacy-item-prices.md'),'w',encoding='utf8').write('\n'.join(L)+'\n')
    fl=sorted({f.split('<-')[1] for f in FLAG if '<-' in f})
    print('catalogue priced',n,'legacy priced',m,'flagged raw inputs',len(fl),fl)
if __name__=='__main__': main()
