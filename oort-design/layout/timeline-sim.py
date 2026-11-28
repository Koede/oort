"""Toy emergent-timeline model: milestones fire from state (needs, stock, people), not from fixed counts.
Shows how much the order and day of events vary between seeds. Design sketch, not game code."""
import numpy as np, json, sys
W={'hovel':8,'house':12,'workshop':14,'shop':14,'villa':22,'tower':30}
BEDS={'hovel':4,'house':3,'workshop':1,'shop':1,'villa':3,'tower':2}
STONE={'hovel':60,'house':100,'workshop':110,'shop':110,'villa':180,'tower':320}   # dressed stone units
BEAM={'hovel':10,'house':16,'workshop':20,'shop':16,'villa':30,'tower':40}
def run(seed,days=450):
    r=np.random.default_rng(seed)
    pop=11;beds=12;B=1;ev={};fin=0;done={'hovel':2,'house':1,'workshop':0,'shop':0,'villa':0,'tower':0}
    stone=150;beams=40;stone_rate=8.0;beam_rate=0.0;bread_cap=40;sites=[];press=0;flow=1.0;wait=[]
    saw=quarry=mill=baz=crown=False;last=0;pending=None;pend_t=0;fin_hist={}
    for day in range(1,days+1):
        flow=float(np.clip(flow+r.normal(0,.12)+(1-flow)*.2,.5,1.6)); speed=(0.7+0.8*(flow-.5)/1.1)*0.75
        # production
        stone+=stone_rate*(0.8+.4*r.random());beams+=beam_rate*(0.8+.4*r.random())
        if quarry: stone+=22
        # population: immigrants come when there are free beds and bread
        harvest=r.random()
        food_ok=bread_cap*(0.8+0.5*harvest)>pop
        if pop<beds and food_ok and r.random()<.30: pop+=1+int(r.random()<.3)
        # need -> choose a building when a site slot is free
        slots=1+B//2
        while len(sites)<slots:
            need={'hovel':max(0,pop-beds+3)*1.0,'house':max(0,pop-beds+4)*.7,'workshop':(pop>25)*.5+ (not saw)*(pop>14)*.4,
                  'shop':(baz or pop>120)*(.5+done['workshop']*.05),'villa':(done['shop']>=2)*(.4+done['shop']*.05),'tower':(pop>400 and done['villa']>=4)*.4}
            tot=sum(need.values())
            if tot<=0: need['house']=1;tot=1
            k=list(need);p=np.array([need[x] for x in k])/tot;n=r.choice(k,p=p)
            sites.append([W[n]*r.uniform(.85,1.25),n])
        # building needs materials: stall when short
        for s in list(sites):
            if stone<STONE[s[1]]*0.02 or beams<BEAM[s[1]]*0.02: continue
            last=day;s[0]-=B*speed/len(sites)*(1.0 if len(sites)<=B else B/len(sites))
            stone-=STONE[s[1]]/W[s[1]]*0.9;beams-=BEAM[s[1]]/W[s[1]]*0.9
            if s[0]<=0:
                done[s[1]]+=1;fin+=1;beds+=BEDS[s[1]];sites.remove(s);fin_hist[day]=fin
        # emergent unlocks, from state
        stalled=day-last>8
        if not saw and beams<10 and (fin>=2 or stalled): saw=True;beam_rate=9.0;ev['sawpit']=day
        if not quarry and stone<40 and (fin>=3 or stalled): quarry=True;ev['quarry']=day
        if not mill and pop>45 and pop>bread_cap*0.9: mill=True;bread_cap+=60;ev['second_field_and_mill']=day
        elif pop>bread_cap*0.9 and day%30==0: bread_cap+=15
        if not baz and done['shop']+done['workshop']>=4 and pop>=100 and mill: baz=True;ev['bazaar_circle']=day
        if not crown and done['villa']>=3 and baz: crown=True;ev['crown_road']=day
        # builder arrival: sustained pressure, a free bed, and food to spare
        press=press+1 if (len(sites)>=slots and pop<beds) else max(0,press-1)
        if pending is None and press>=6 and pop<beds+2 and food_ok and B<1+pop/7: pending=day+int(r.integers(5,16))
        if pending and day>=pending: B+=1;pending=None;press=0;ev[f'builder_{B}']=day
        if day in (100,200,300,400): ev[f'fin_d{day}']=fin;ev[f'pop_d{day}']=pop
    return ev
if __name__=='__main__':
    R=[run(s) for s in range(1,31)];keys=sorted({k for e in R for k in e})
    out={}
    for k in keys:
        v=[e[k] for e in R if k in e];out[k]=dict(median=float(np.median(v)),lo=int(min(v)),hi=int(max(v)),reached=f'{len(v)}/30')
    out['order_variants']=len({tuple(sorted([k for k in e if not k.startswith(('fin','pop'))],key=lambda x:e[x])) for e in R})
    print(json.dumps(out,indent=1));json.dump(out,open('/mnt/project-files/oort-design/layout/timeline-variation.json','w'),indent=1)
