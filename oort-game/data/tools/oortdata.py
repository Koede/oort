#!/usr/bin/env python3
"""Kingdom of Oort content pipeline. Python 3.9+, standard library only.
  oortdata.py export     Game Bible pages -> core/*.json + strings/en.json
  oortdata.py validate   schemas + cross references + localisation rules (core, and every mod)
  oortdata.py pack       core + mods -> dist/oort-data.json and dist/oort-data.js (runs validate first)
  oortdata.py new-mod ID make a mod skeleton in mods/ID
All numbers in exported data are tuning guesses from the design pages."""
import sys,os,re,json,glob,subprocess,copy
HERE=os.path.dirname(os.path.abspath(__file__));ROOT=os.path.dirname(HERE)
GAME=os.path.dirname(ROOT);PROJ=os.path.dirname(GAME)
DLG_MD=os.environ.get('OORT_DIALOGUE',os.path.join(PROJ,'oort-dialogue'))
DESIGN=os.environ.get('OORT_DESIGN',os.path.join(PROJ,'oort-design'))
sys.path.insert(0,HERE)
FORMAT=1
TYPES=['items','shops','buildings','npcs','quests','omens','events','names','schedules']   # one core/<type>.json each
SINGLE={'schedules'}   # files holding one object, not a record list
# ---------- helpers ----------
def slug(s):
    s=re.sub(r'\(.*?\)','',s.lower()).replace("'",'').replace('&','and')
    return re.sub(r'_+','_',re.sub(r'[^a-z0-9]+','_',s)).strip('_')
def jload(p): return json.load(open(p,encoding='utf8'))
def jsave(p,o):
    os.makedirs(os.path.dirname(p),exist_ok=True)
    open(p,'w',encoding='utf8').write(json.dumps(o,ensure_ascii=False,indent=1,sort_keys=False)+'\n')
def md_rows(path,first_col_re):
    out=[]
    for ln in open(path,encoding='utf8'):
        if ln.startswith('|') and re.match(r'\|\s*'+first_col_re,ln):
            c=[x.strip().replace('\\_','_').replace('\\{','{').replace('\\}','}') for x in re.split(r'(?<!\\)\|',ln.strip().strip('|'))]
            out.append(c)
    return out
class Strings(dict):
    def put(self,key,text):
        text=re.sub(r'<br ?/?>','\n',text).strip()
        text=re.sub(r'\{(good|price|time)\}',r'{\1}',text)
        assert key not in self or self[key]==text,'duplicate string key '+key
        self[key]=text;return key
# ---------- export ----------
def export():
    cj=os.path.join(GAME,'dialogue.json')
    srcs=glob.glob(DLG_MD+'/*.md')
    if not os.path.exists(cj) or any(os.path.getmtime(f)>os.path.getmtime(cj) for f in srcs):
        print('dialogue.json is stale, running dlg/conv.py');subprocess.check_call([sys.executable,os.path.join(GAME,'dlg','conv.py'),DLG_MD+'/',cj])
    D=jload(cj);S=Strings();core={t:[] for t in TYPES};core['schedules']={}
    import schedule_src as SS
    # -- npcs and dialogue
    cls_by_page={v[3]:k for k,v in SS.CLASSES.items()}
    npc_by_name={}
    for n in D['npcs']:
        f=n['file'].replace('-','_');base=f'dlg.{f}.{n["id"].lower()}'
        rec={'id':n['id'],'name':S.put(f'name.{f}.{n["id"].lower()}',n['name']),'page':n['file'],'trade':n.get('trade','')}
        if n['file'] in cls_by_page and len(set(v[3] for v in SS.CLASSES.values() if v[3]==n['file']))==1 and sum(1 for v in SS.CLASSES.values() if v[3]==n['file'])==1: rec['class']=cls_by_page[n['file']]
        lines=[];cnt={}
        for trig,txt in ([['greet',n['greet']]] if n.get('greet') else [])+n['lines']:
            t=slug(trig.replace(':','_'));cnt[t]=cnt.get(t,0)+1
            lines.append({'when':trig,'text':S.put(f'{base}.{t}.{cnt[t]:02d}',txt)})
        rec['lines']=lines
        rec['barks']=[S.put(f'{base}.bark.{i+1:02d}',b) for i,b in enumerate(n.get('barks',[]))]
        rec['exchanges']=[{'id':f'ex{i+1:02d}','open':S.put(f'{base}.ex.{i+1:02d}.open',e['open']),
            'options':[{'label':S.put(f'{base}.ex.{i+1:02d}.opt.{j+1:02d}.label',o[0]),'reply':S.put(f'{base}.ex.{i+1:02d}.opt.{j+1:02d}.reply',o[1])} for j,o in enumerate(e['opts'])]} for i,e in enumerate(n.get('ex',[]))]
        rec['graphs']=[]
        for g in n.get('graphs',[]):
            gk=slug(g['id']);gk=gk[len(f):].lstrip('_') if gk.startswith(f+'_') else gk;nodes={}
            for nid,nd in g['nodes'].items():
                nk=slug(nid);node={}
                if 's' in nd: node['say']=S.put(f'{base}.g_{gk}.{nk}.text',nd['s'])
                if 'n' in nd: node['next']=str(nd['n'])
                if nd.get('o'): node['options']=[{'label':S.put(f'{base}.g_{gk}.{nk}.opt.{j+1:02d}.label',o[0]),'goto':o[1]} for j,o in enumerate(nd['o'])]
                nodes[str(nid)]=node
            rec['graphs'].append({'id':g['id'],'start':str(g['start']),'nodes':nodes})
        core['npcs'].append(rec);npc_by_name[n['name'].lower()]=n['id']
    # ambient barks and reactions (not tied to one person)
    core['barks']=[{'id':f'bark_{i+1:03d}','page':b[0],'when':b[1],'text':S.put(f'bark.{slug(b[0])}.{i+1:03d}',b[2])} for i,b in enumerate(D['barks'])]
    core['reactions']=[{'id':f'react_{i+1:03d}','page':b[0],'when':b[1],'text':S.put(f'dlg.react.{slug(b[0])}.{i+1:03d}',b[2])} for i,b in enumerate(D['react'])]
    core['selvari']=[{'id':k,'text':S.put('dlg.selvari.'+slug(k),v)} for k,v in D['selvari'].items()]
    # -- ui strings, prompts, lore
    for k,v in D['hud'].items(): S.put('ui.'+k,v)
    ip=os.path.join(DLG_MD,'interactions-prompts-and-quests.md');prompts=[]
    for c in md_rows(ip,r'(?:\[)?[a-z]+(?:\]\()?[a-z]*\.?[a-z_]*'):
        if len(c)==4 and re.match(r'^\[?[a-z_]+\.[a-z_]+',c[0]) and not c[0].startswith('hud.') and not c[0].startswith('lore.'):
            pid=re.sub(r'^\[(.*?)\].*$',r'\1',c[0]);k=pid.replace('.','_')
            prompts.append({'id':pid,'trigger':c[1],'label':S.put(f'ixn.prompt.{k}.label',c[2]),'tip':S.put(f'ixn.prompt.{k}.tip',c[3])})
    core['prompts']=prompts
    for c in md_rows(ip,r'lore\.\d\d'):
        S.put('lore.journal.'+c[0].split('.')[1],c[1])
    # -- shops, items
    items={}
    def item(name,line=None):
        i=slug(name)
        if i not in items: items[i]={'id':i,'name':S.put(f'item.{i}.label',re.sub(r'\s*\(new\)','',name).strip()),'tags':[],'price_td':None}
        return i
    for g in ['Cypress plank','Cut stone','Rough stone','Wheat','Flour','Bread','Lamp oil','Tallow candle','Blue dye','Silver thread','River glass','Rope']: item(g)
    PRICE={'bread':10,'rough_stone':6,'lamp_oil':30,'cut_stone':3,'cypress_plank':5}   # econ.js BASEP: loaf 1, rough .6, oil 3, brick .3, beam .5 dr (tenth-drips here)
    for k,v in PRICE.items(): items[k]['price_td']=v;items[k]['price_source']='econ.js BASEP (tuning guess)'
    for sh in D['shops']:
        sid=sh['id'];b=f'dlg.shops.{sid.lower().replace("-","_")}'
        rec={'id':sid,'name':S.put(f'bld.{sid.lower().replace("-","_")}.label',sh['name']),'trade':sh['trade'],'keeper':npc_by_name.get(sh['keeper'].lower().replace(' (new)',''),None),
         'keeper_name':sh['keeper'].replace(' (new)',''),'where':S.put(f'place.shops.{sid.lower().replace("-","_")}.where',sh['where']),'closes':S.put(f'{b}.closes',sh['closes']),
         'greet':[S.put(f'{b}.greet.{i+1:02d}',x) for i,x in enumerate(sh['greet'])],'bye':[S.put(f'{b}.bye.{i+1:02d}',x) for i,x in enumerate(sh['bye'])],
         'warn':S.put(f'{b}.warn',sh['warn']),'closed_line':S.put(f'{b}.closed',sh['closed']),
         'haggle':{k.lower():S.put(f'{b}.haggle.{k.lower()}',v) for k,v in sh['haggle'].items()},'stock':[]}
        if not rec['keeper']: del rec['keeper']
        for g,line in sh['stock']:
            i=item(g);rec['stock'].append({'item':i,'price_mult':1.0,'line':S.put(f'{b}.stock.{i}',line)})
        core['shops'].append(rec)
    core['price_comments']=[{'kind':k.lower(),'texts':[S.put(f'dlg.shops.price_{k.lower()}.{i+1:02d}',t) for i,t in enumerate(v)]} for k,v in D['prices'].items()]
    core['items']=list(items.values())
    # -- quests
    for q in D['quests']:
        giver=re.sub(r'\s*\(.*\)$','',q['giver']);b=f'quest.hooks.{q["id"]}'
        steps=[s.strip() for s in re.split(r'\(\d+\)',q['steps']) if s.strip()]
        rw=q['reward'];coins=re.search(r'(\d+) divining coins',rw);stand=re.search(r'\+(\d+) standing with the ([\w\' ]+?)[.,]?$',rw)
        rec={'id':q['id'],'title':S.put(b+'.title',q['title']),'giver':npc_by_name.get(giver.lower()),'giver_name':giver,'pitch':S.put(b+'.pitch',q['pitch']),
         'steps':[{'text':S.put(f'{b}.step.{i+1:02d}',s)} for i,s in enumerate(steps)],'completion':S.put(b+'.completion',q['completion']),
         'reward':{'drips':int(coins.group(1)) if coins else 0,'text':S.put(b+'.reward',rw)}}
        if 'loaves' in rw: rec['reward']['items']=[{'item':'bread','count':int(re.match(r'(\d+) loaves',rw).group(1))}]
        if stand: rec['reward']['standing']={'with':slug(stand.group(2)),'amount':int(stand.group(1))}
        if not rec['giver']: del rec['giver']
        core['quests'].append(rec)
    # -- buildings
    bp=os.path.join(DESIGN,'buildings-and-bazaar.md')
    for c in md_rows(bp,r'[A-Z]{1,2}\d\d'):
        if len(c)<11: continue
        bid,name,fp,size,cost,mats,crew,jobs,feeds,pop,eff=c[:11];k=bid.lower()
        m=re.match(r'([\d.]+) x ([\d.]+)',fp);t=re.match(r'T(\d)(?:, ([\d,]+) pcs)?\.?\s*(.*)',size);cm=re.match(r'([\d,]+) \(([\d,]+) \+ ([\d,]+)\)',cost);cr=re.match(r'(\d+) x ([\d.]+) d',crew)
        rec={'id':bid,'group':bid[:-2],'name':S.put(f'bld.{k}.label',name),'footprint_note':S.put(f'bld.{k}.footprint',fp)}
        if m: rec['footprint_m']=[float(m.group(1)),float(m.group(2))]
        if t: rec['tier']=int(t.group(1));rec['pieces']=int(t.group(2).replace(',','')) if t.group(2) else None;rec['upgrades']=S.put(f'bld.{k}.upgrades',t.group(3)) if t.group(3) else None
        if cm: rec['cost_dr']={'total':int(cm.group(1).replace(',','')),'materials':int(cm.group(2).replace(',','')),'wages':int(cm.group(3).replace(',',''))}
        rec['material_tags']=[slug(x) for x in mats.split(',') if slug(x)]
        if cr: rec['crew']={'builders':int(cr.group(1)),'days':float(cr.group(2))}
        js=[]
        for j in re.findall(r'([A-Za-z\- ]+?) (\d+) \(([^)]*)\)',jobs):
            band=re.search(r'^(\d+)',j[2]);prof=re.search(r'p (\d+) to (\d+)',j[2]);st=re.search(r'S(\d)',j[2])
            e={'role':slug(j[0]),'count':int(j[1])}
            if prof: e['profit_dr']=[int(prof.group(1)),int(prof.group(2))]
            elif band: e['wage_dr']=int(band.group(1))
            if st: e['station']=int(st.group(1))
            js.append(e)
        rec['jobs']=js;rec['effect']=S.put(f'bld.{k}.effect',feeds);rec['unlock_pop']=int(pop.replace(',','')) if pop.replace(',','').isdigit() else 0;rec['effort']=eff
        core['buildings'].append(rec)
    # -- schedules, traits, moods
    SC=core['schedules'];SC['locations']=SS.LOCS
    SC['templates']={}
    acts=set()
    def runs(s):
        out=[]
        for tok in s.split(';'):
            h,rest=tok.split(' ');a,l=rest.split('@');lo,hi=(h.split('-')+[h])[:2] if '-' in h else (h,h)
            out.append({'from':int(lo),'to':int(hi),'activity':a,'at':l});acts.add(a)
        hrs=[x for r in out for x in range(r['from'],r['to']+1)]
        assert hrs==list(range(24)),('schedule does not cover 24 hours',s)
        return out
    for c,ts in SS.SCHED.items(): SC['templates'][c]={t:runs(s) for t,s in ts.items()}
    SC['classes']=[{'id':c,'station':v[0],'wage_dr':v[1],'payer':v[2],'dialogue_page':v[3],'name':S.put(f'ui.class.{c}.label',c.replace('_',' and ').capitalize())} for c,v in SS.CLASSES.items()]
    SC['activities']=[{'id':a,'label':S.put(f'ui.activity.{a}.label',a.replace('_',' ').capitalize())} for a in sorted(acts)]
    SC['traits']=[{'id':t.split('|')[0],'name':S.put(f'ui.trait.{t.split("|")[0]}.label',t.split('|')[1]),'rule':S.put(f'ui.trait.{t.split("|")[0]}.rule',t.split('|')[2])} for t in SS.TRAITS]
    SC['traits_exclusive']=[['early_riser','night_owl']]
    core['events']=[{'id':m[0],'kind':'mood','priority':m[1],'summary':S.put(f'ui.event.{m[0]}.summary',m[2])} for m in SS.MOODS]
    core['events'].append({'id':'flow_change','kind':'flow','states':['still','steady','swift','torrent'],'summary':S.put('ui.event.flow_change.summary','The river changes flow state.')})
    for st in ['still','steady','swift','torrent']: S.put(f'ui.flow.{st}.label',D['hud']['hud.flow_'+st])
    # -- names: personal names from the cast, grouped by page
    seen={};
    for n in D['npcs']:
        w=n['name'].split();first=w[0];last=' '.join(w[1:])
        seen.setdefault(n['file'],[]).append((first,last))
    core['names']=[{'id':f'cast_{slug(p)}','pool':slug(p),'policy':'keep','first':sorted({a for a,_ in v}),'last':sorted({b for _,b in v if b})} for p,v in seen.items()]
    # -- notion-only pages: drop exports in src/notion/ and map them in src/tables.json (see README)
    for t in ('omens','items'):
        pass
    for t in TYPES:
        if t=='schedules': continue
        jsave(os.path.join(ROOT,'core',t+'.json'),core[t])
    jsave(os.path.join(ROOT,'core','schedules.json'),core['schedules'])
    for t in ('barks','reactions','selvari','prompts','price_comments'): jsave(os.path.join(ROOT,'core','dialogue_'+t+'.json'),core[t])
    jsave(os.path.join(ROOT,'strings','en.json'),dict(sorted(S.items())))
    table_import()
    print('exported:',{k:(len(v) if not isinstance(v,dict) else len(v)) for k,v in core.items()},'strings',len(S))
def table_import():
    """src/tables.json maps Notion exports (markdown with pipe tables) into records, for pages that have no local copy yet
    (Omen Library, Item Catalogue, Calendar, Name Bank). Each entry: file, type, id_col, columns {Column:field},
    string_cols {Column:[prefix,part] or [prefix,part,field]}. Optional keys (added 27 Nov 2026):
      section        only read the table(s) under the heading that starts with this text
      id_prefix      prepended to the slugged id (months: month_1)
      const          {field:value} added to every record
      int_cols       {Column:field} numeric columns (float strings are rounded to int)
      derive         omen_id | festival_date | catalogue_id (group tag from the id prefix)
      merge          true: update existing records by id instead of replacing them (adds strings and fields)
      group          {key,prefix_map,first,last,tag,string}: collapse rows into one record per pool (Name Bank)"""
    p=os.path.join(ROOT,'src','tables.json')
    if not os.path.exists(p): return
    cfg=jload(p);S=jload(os.path.join(ROOT,'strings','en.json'))
    MONTHS=['Stillwane','Rimefall','Thawmere','Brightwater','Greenledge','Sunspill','Highsun','Lanternhaze','Reedfall','Cragharvest','Dimwater','Ashtide']
    CAT={'TL':'tool','ST':'stone','BR':'brick','TM':'timber','TI':'tile','FD':'food','CL':'cloth','BG':'brass_glass','DT':'divining','OF':'offering'}
    def rows_of(f,section):
        hdr=None;head='';out=[]
        for ln in open(f,encoding='utf8'):
            if ln.startswith('#'): head=ln.lstrip('#').strip();hdr=None;continue
            if section and not head.startswith(section): continue
            if not ln.startswith('|'): continue
            c=[x.strip().replace('\\_','_') for x in re.split(r'(?<!\\)\|',ln.strip().strip('|'))]
            if all(re.match(r'^:?-+:?$',x) for x in c): continue
            if hdr is None: hdr=c;continue
            out.append(dict(zip(hdr,c)))
        return out
    for e in cfg.get('imports',[]):
        f=os.path.join(ROOT,'src','notion',e['file'])
        if not os.path.exists(f): print('  skip (no export yet):',e['file']);continue
        recs=[];seen=set();grp={}
        for r in rows_of(f,e.get('section')):
            raw=r[e['id_col']]
            if raw=='' : continue
            if e.get('group'):
                g=e['group'];code=raw.split('-')[0];cls=g['prefix_map'][code];rid=slug(code+'_'+r[g['key']])
                rec=grp.get(rid)
                if rec is None:
                    rec=grp[rid]={'id':rid,'pool':slug(r[g['key']]),'class':cls,'policy':'keep','ids':[],'first':[],'last':[]};recs.append(rec)
                    k=f"{g['string'][0]}.{g['string'][1]}.{rid}.tag";S[k]=r[g['tag']];rec['tag']=k
                else: assert S[rec['tag']]==r[g['tag']],'tag differs inside pool '+rid
                rec['ids'].append(raw);rec['first'].append(r[g['first']]);rec['last'].append(r[g['last']])
                continue
            rid=e.get('id_prefix','')+slug(raw);rec={'id':rid}
            for k,v in e.get('const',{}).items(): rec[k]=v
            d=e.get('derive')
            if d=='omen_id':   # OM-ST-01 -> flow still, pattern 1
                parts=raw.split('-');rec['flow']={'ST':'still','SD':'steady','SW':'swift','TR':'torrent'}[parts[1]];rec['pattern']=int(parts[2])
            elif d=='festival_date':   # "Stillwane 1" -> month 1, dom 1, doy 0 (360-day year)
                mn,dm=r[e['date_col']].rsplit(' ',1);m=MONTHS.index(mn)+1;rec['month']=m;rec['dom']=int(dm);rec['doy']=(m-1)*30+int(dm)-1
            elif d=='catalogue_id': rec['tags']=[CAT[raw.split('-')[0]]]
            if rid in seen: raise SystemExit('duplicate id in '+e['file']+': '+raw)
            seen.add(rid)
            for col,fld in e.get('columns',{}).items(): rec[fld]=r.get(col,'')
            for col,fld in e.get('int_cols',{}).items(): rec[fld]=int(round(float(r[col])))
            for col,sc in e.get('string_cols',{}).items():
                if r.get(col,'')=='': continue
                pre,part=sc[0],sc[1];k=f'{pre}.{rid}.{part}';S[k]=r[col];rec[sc[2] if len(sc)>2 else part]=k
            recs.append(rec)
        tp=os.path.join(ROOT,'core',e['type']+'.json');cur=jload(tp) if os.path.exists(tp) else []
        ids={x['id'] for x in recs}
        if e.get('merge'):
            byid={x['id']:x for x in cur}
            for r in recs:
                if r['id'] not in byid: raise SystemExit('merge target missing: '+r['id']+' in '+e['file'])
                byid[r['id']].update(r)
            out=cur
        else: out=[x for x in cur if x['id'] not in ids]+recs
        jsave(tp,out);print('  imported',len(recs),e['type'],'from',e['file'],('('+e['section']+')') if e.get('section') else '')
    jsave(os.path.join(ROOT,'strings','en.json'),dict(sorted(S.items())))

if __name__=='__main__':
    import oortcheck
    cmd=sys.argv[1] if len(sys.argv)>1 else ''
    if cmd=='export': export()
    elif cmd=='validate': sys.exit(oortcheck.validate_all())
    elif cmd=='pack': sys.exit(oortcheck.pack())
    elif cmd=='new-mod': oortcheck.new_mod(sys.argv[2])
    else: print(__doc__)
