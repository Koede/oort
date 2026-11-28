# Dialogue pages (markdown exports of the Notion Game Bible) -> one dialogue.json for the game.
# usage: python3 conv.py <dir with .md> <out.json>      Tolerant of the different table shapes each page uses.
import re,sys,json,glob,os
SKIP={'house-interactions','interactions-prompts-and-quests','shops'}      # not spoken by townsfolk (house module / HUD / no shops yet)
HEADNPC={'elders','visitors','queen-and-court'}                             # pages where "## 1. Name, role" headings introduce a character
LOOSE={'farmers-and-bakers','children','selvari'}                           # unknown triggers there are safe as idle chatter
def clean(s):
    s=s.replace('\\_','_').replace('\\|','¦').replace('\\[','[').replace('\\]',']').replace('\\{','{').replace('\\}','}')
    s=re.sub(r'\[([^\]]+)\]\(http[^)]*\)',r'\1',s);s=re.sub(r'<br ?/?>','\n',s);return re.sub(r'</?(code|b|i|mention[^>]*)>','',s)
def unq(s):
    s=s.strip();s=re.sub(r'\s*\bEND\b\.?\s*$','',s).strip()
    if len(s)>1 and s[0] in '"“' and s[-1] in '"”' and s.count('"')<=2: s=s[1:-1]
    return s.replace('[PLAYER_NAME]','traveller').strip()
def norm(t,file):
    t=t.lower().strip();bark=t.startswith('bark')
    if re.search(r'reply|branch|exchange|^after |seconds|farewell|return|scene|prompt|rare|variant|^player (reach|pass|stop|come|silent)',t): return None
    if 'greet' in t or 'first_approach' in t or 'first approach' in t or 'first_meeting' in t: return 'greet'
    k=None
    for f in('still','steady','swift','torrent'):
        if f in t: k='flow:'+f
    if not k:
        if 'short' in t or 'mishap' in t:
            k='shortage:stone' if 'stone' in t else 'shortage:timber' if 'timber' in t else 'hungry' if 'bread' in t else None
            if not k: return 'bark:mishap' if 'mishap' in t else None
        elif re.search(r'hung',t): k='hungry'
        elif re.search(r'complete|finish|celebrat',t): k='house_complete'
        else:
            for a,b in(('dawn','dawn'),('noon','day'),('dusk','dusk'),('night','night'),('rain','rain'),('fog','fog'),('mist','fog'),('wind','wind'),('clear','clear')):
                if re.search(r'\b'+a,t.replace('_',' ').replace('.',' ').replace(':',' ')): k=('weather:' if b in('rain','fog','wind','clear') else 'time:')+b;break
            if not k and re.search(r'(^|[ ._:,])day\b',t): k='time:day'
    if not k:
        if bark:
            m=re.match(r'^bark[:.]([a-z]+)$',t);return 'bark:'+m.group(1) if m else 'bark'
        if re.search(r'idle|talk',t): k='idle'
        elif file in LOOSE: k='idle'
        else: return None
    return 'bark:'+k if bark and k!='idle' else 'bark' if bark else k
out={'npcs':[],'barks':[],'react':[]}
for f in sorted(glob.glob(os.path.join(sys.argv[1],'*.md'))):
    key=os.path.basename(f)[:-3]
    if key in SKIP: continue
    L=clean(open(f,encoding='utf8').read().replace('\\n','\n')).split('\n')
    npcs={};reg={};cur=None;curLv=9;sec='';hdr=None;ex=None;wex={}
    def mk(i,name,trade=''):
        i=i.strip();n=npcs.get(i)
        if not n: n=npcs[i]={'id':i,'file':key,'name':name.strip(),'trade':trade.strip(),'lines':[],'ex':[],'barks':[],'ask':[]}
        if name and not n['name']: n['name']=name.strip()
        if trade and not n['trade']: n['trade']=trade.strip()
        reg[i.lower()]=n
        for w in [n['name'].lower()]+[x for x in re.split(r'[\s,]+',n['name'].lower()) if len(x)>3 and x not in('captain','warden','sergeant','seer','high','queen','steward','herald','chancellor','brother','the','veiled')][:1]: reg.setdefault(w,n)
        return n
    def find(s):
        s=(s or '').strip().lower()
        if not s: return None
        if s in reg: return reg[s]
        c=[k for k in reg if len(k)>2 and (s.startswith(k) or (len(s)>3 and s in k.split()))]
        return reg[max(c,key=len)] if c else None
    def byid(i):
        i=i.lower();c=[k for k in reg if re.match(re.escape(k)+r'([._\-]|$)',i) or re.search(r'(^|[._\-])'+re.escape(k)+r'([._\-]|$)',i)]
        return reg[max(c,key=len)] if c else None
    def add(n,trig,line,isbark=False):
        line=unq(line)
        if not line or len(line)<3: return
        k=norm(trig,key)
        if k is None: return
        if n is None:
            (out['barks'] if k.startswith('bark') else out['react']).append([key,k,line]);return
        if k=='greet':
            if not n.get('greet'): n['greet']=line
        elif k.startswith('bark') or isbark: n['barks'].append(line)
        else: n['lines'].append([k,line])
    for ln in L:
        ln=ln.rstrip()
        m=re.match(r'^(#{2,4})\s+(.*)$',ln)
        if m:
            lv=len(m.group(1));sec=m.group(2);hdr=None;ex=None
            if cur is not None and lv<=curLv: cur=None;curLv=9
            t=re.sub(r'^[\d.]+\s*','',sec).strip();m2=re.match(r'^(.*?)\s*\(([A-Za-z0-9_]+)\)\s*$',t)
            n=None
            if m2 and not re.match(r'^(Exchange|Branch)',t): n=mk(m2.group(2),re.sub(r'^(Steward|Herald|Chancellor)\s+',r'\1 ',m2.group(1)))
            elif find(t) and not re.search(r'[:(]',t): n=find(t)
            elif key in HEADNPC and lv==2 and re.match(r'^\d',sec) and not re.search(r'court figures|change log|how ',t.lower()):
                p=t.split(',',1);n=mk(re.sub(r'\W+','_',p[0].lower()),p[0],p[1] if len(p)>1 else '')
            if n is not None: cur=n;curLv=lv
            continue
        if ln.lstrip().startswith('|'):
            cells=[c.strip() for c in ln.strip().strip('|').split('|')]
            if all(re.match(r'^:?-+:?$',c) for c in cells): continue
            if hdr is None: hdr=[c.lower() for c in cells];continue
            row=dict(zip(hdr,cells));g=lambda *ks: next((row[k] for k in ks if row.get(k)),'')
            rid=g('id','line id','npc_id','id prefix')
            # roster rows
            if ('name' in row or 'elder' in row) and not g('line','text') and 'trigger' not in row:
                nm=g('name','elder')
                if nm and not re.match(r'^[\d#]+$',nm): mk(g('id','npc_id','id prefix') or re.sub(r'\W+','_',nm.lower()),nm,g('trade','role','post','place','keeps'))
                continue
            # reaction matrix: Trigger | Name | Name ...
            if hdr[0]=='trigger' and len(hdr)>2 and all(find(h) for h in hdr[1:]):
                for h,c in zip(hdr[1:],cells[1:]): add(find(h),cells[0],c)
                continue
            # scholars: one opening and option columns
            if 'scholar says' in row:
                n=find(g('scholar'));e={'open':unq(row['scholar says']),'opts':[]}
                for h in hdr:
                    if h.startswith('option'):
                        mm=re.match(r'^\s*["“](.+?)["”]\s*(.+)$',row.get(h,''))
                        if mm: e['opts'].append([mm.group(1),unq(mm.group(2))])
                if n and e['opts']: n['ex'].append(e)
                continue
            if 'player says' in row:
                if cur is not None: cur['ask'].append([unq(row['player says']),unq(g('elder replies','reply'))])
                continue
            trig=g('trigger','when');line=g('line','text','bark')
            if 'node' in row and g('speaker').lower().startswith('ysmeine') and cur is not None and not cur.get('greet'): cur['greet']=unq(line)
            if not line or 'node' in row or 'step' in row or 'exchange_id' in row: continue
            nm=g('scholar')
            if nm and not find(nm): mk(re.sub(r'\W+','_',nm.lower()),nm,'Scholar')
            sp=g('speaker').lower()
            n=find(g('npc_id','scholar','name','elder')) or (find(sp) if sp not in('','warden','player') else None) or byid(rid) or cur
            # wardens: branch rows
            if re.match(r'^(reply to )?branch',trig.lower()):
                if n is None: continue
                bid=re.sub(r'\.(npc|[a-z](\.reply)?)$','',rid.lower());e=wex.get(bid)
                if sp=='player' and e: e['opts'].append([unq(line),''])
                elif trig.lower().startswith('reply') and e:
                    i=ord(rid.lower().split('.')[-2])-97
                    if 0<=i<len(e['opts']): e['opts'][i][1]=unq(line)
                elif sp!='player': e=wex[bid]={'open':unq(line),'opts':[]};n['ex'].append(e)
                continue
            if not trig:
                s=sec.lower();trig='greet' if 'greet' in s else 'bark' if ('bark' in s or 'chatter' in s or 'stage' in s or key=='construction-chatter') else 'idle' if re.search(r'talk|idle|companion',s) else ''
            if key=='ambient-barks':
                t=trig.lower();k=norm(trig,key) or ('amb:child' if 'child' in t else 'amb:elder' if 'elder' in t else 'amb:player' if 'passing' in t else 'amb:site' if 'site' in t else None)
                if k: out['barks'].append([key,k if k.startswith('amb') else 'amb:'+k.replace('bark:',''),unq(line)])
                continue
            if key=='construction-chatter':
                k=norm(trig,key);out['barks'].append([key,(k if k.startswith('bark') else 'bark:'+k) if k and k!='bark' else 'bark:work',unq(line)]);continue
            if key=='selvari' and not re.search(r'companion',sec.lower()): continue
            if key=='selvari': n=mk('selvari','Selvari')
            add(n,trig,line,isbark='bark' in sec.lower())
            continue
        hdr=None
        m=re.match(r'^Greeting[^:"]*:\s*(.+)$',ln)
        if m and cur is not None:
            if not cur.get('greet'): cur['greet']=unq(m.group(1))
            continue
        # seers: "- id.key ¦ trigger: x ¦ "line""  and roster "- id: Name, description"
        m=re.match(r'^- ([a-z0-9_]+)\.([a-z0-9_]+)\s*¦\s*trigger:\s*([^¦]+)¦\s*(.+)$',ln)
        if m:
            n=find(m.group(1)) or cur;add(n,m.group(3),m.group(4));continue
        m=re.match(r'^- ([a-z0-9_]+):\s*([^,.]+)[,.]',ln)
        if m and 'roster' in sec.lower(): mk(m.group(1),re.sub(r'^(High Seer|Seer)\s+','',m.group(2)),'Seer');continue
        # visitors: numbered idle lines under the character's heading
        m=re.match(r'^\d+\.\s+(["“].+)$',ln)
        if m and cur is not None and key in HEADNPC: cur['lines'].append(['idle',unq(m.group(1))]);continue
        # workers / children: "- ex_id (trigger)" then "  - NPC: line" then "  - player → reply"
        m=re.match(r'^- ([a-z0-9_]+)\s*(?:\((.*)\))?\s*$',ln)
        if m and cur is not None: ex={'open':'','opts':[]};cur['ex'].append(ex);continue
        m=re.match(r'^\s+- (?:NPC|[A-Z][a-z]+):\s*(.+)$',ln)
        if m and ex is not None and not ex['open']: ex['open']=unq(m.group(1));continue
        m=re.match(r'^\s+- (.+?)\s*(?:→|->)\s*(.+?)\s*$',ln)
        if m and ex is not None: ex['opts'].append([unq(m.group(1)),unq(re.sub(r'\s*\bend\b\s*$','',m.group(2)))]);continue

    # ---- node-graph conversations (queen/court, farmers, merchants, seers) ----
    gs=[];cg=None;gnpc=None;sec2=''
    def G(gid,npc):
        g={'id':gid,'npc':npc['id'] if npc else None,'start':None,'nodes':{}};gs.append(g);return g
    def node(g,i,t,o=None,n=None):
        g['nodes'][i]={'s':unq(t)} if t else {}
        if o: g['nodes'][i]['o']=o
        if n: g['nodes'][i]['n']=n
        if g['start'] is None: g['start']=i
    def nxt(v):
        v=(v or '').strip();m=re.match(r'^([A-Za-z0-9_.]+)',v)
        if not v or re.match(r'^(end|END|Flag|sets flag)',v) or re.search(r'\bEND\b',v): return None
        return m.group(1) if m else None
    hdr=None
    for ln in L:
        ln=ln.rstrip()
        m=re.match(r'^(#{2,4})\s+(.*)$',ln)
        if m:
            sec2=m.group(2);hdr=None;cg=None
            mm=re.search(r'\(([^)]+)\)\s*$',sec2)
            gnpc=find(mm.group(1)) if mm else None
            if key=='seers' and sec2.startswith('Exchange'): cg=G(key+':'+sec2,gnpc)
            continue
        if key=='seers' and cg is not None:
            m=re.match(r'^- ([a-z_]+\.n[0-9a-z]+):\s*(.+)$',ln)
            if m: node(cg,m.group(1),m.group(2));cur_n=m.group(1);continue
            m=re.match(r'^\s+- Reply [A-Z]:\s*["“](.+?)["”]\s*goes to\s*([a-z_]+\.n[0-9a-z]+)',ln)
            if m and cg['nodes']: cg['nodes'][cur_n].setdefault('o',[]).append([m.group(1),m.group(2)]);continue
            continue
        if not ln.lstrip().startswith('|'): hdr=None;continue
        cells=[c.strip() for c in ln.strip().strip('|').split('|')]
        if all(re.match(r'^:?-+:?$',c) for c in cells): continue
        if hdr is None: hdr=[c.lower() for c in cells];continue
        row=dict(zip(hdr,cells))
        if 'exchange_id' in row and 'step' in row:            # farmers
            gid=row['exchange_id'];g=next((x for x in gs if x['id']==gid),None) or G(gid,find(row.get('speaker','')))
            st=row['step'];m=re.match(r'^(\d+[a-z]?)\s*(?:\(choice:\s*["“](.+?)["”]\))?',st)
            if not m: continue
            nid=m.group(1);node(g,nid,row['text'],n=nxt(row['next']))
            if m.group(2): g.setdefault('_ch',[]).append((nid,m.group(2)))
        elif 'node' in row and 'speaker line' in row:           # merchants
            gid=key+':'+sec2;g=next((x for x in gs if x['id']==gid),None) or G(gid,gnpc)
            nid=row['node']
            if nid not in g['nodes']: node(g,nid,row['speaker line'])
            if row.get('player option'): g['nodes'][nid].setdefault('o',[]).append([unq(row['player option']),nxt(row.get('next'))])
        elif 'node' in row and 'speaker' in row and 'line' in row:   # queen / court
            ex=row.get('exchange');nid=row['node']
            gid=ex if ex else re.match(r'^([A-Z]+\d*)',nid).group(1)
            npc=find('queen ysmeine') if gid.startswith('Q') else find(ex[:3]) if ex else None
            g=next((x for x in gs if x['id']==gid),None) or G(gid,npc)
            nv=row.get('next or flag') or row.get('next') or ''
            if row['speaker'].lower()=='player':
                opts=[[mm.group(2),mm.group(1)] for mm in re.finditer(r'\b([A-D])(?: \([^)]*\))?:\s*["“](.+?)["”]',row['line']) if not re.search(re.escape(mm.group(1))+r' \(only',row['line'])]
                tm=dict(re.findall(r'\b([A-D]) to ([A-Za-z0-9_]+)',nv))
                node(g,nid,'',o=[[t,tm.get(l,'@'+l)] for t,l in opts])
            else: node(g,nid,row['line'],n=nxt(nv))
    for g in gs:
        N=g['nodes']
        for nid,txt in g.pop('_ch',[]):
            par=next((k for k,v in N.items() if v.get('n')==re.sub(r'[a-z]$','',nid)),None)
            if par: N[par].setdefault('o',[]).append([txt,nid])
        for v in N.values():
            if 'o' in v and v.get('n') and v['n'] not in N: del v['n']
            for o in v.get('o',[]):
                t=o[1]
                if t and t not in N:
                    if t.startswith('@'): t=next((k for k in N if re.search(r'\d'+t[1]+'$',k)),None)
                    else: t=next((k for k in N if k.endswith('_'+t) or k.endswith(t)),None)
                o[1]=t
            if v.get('n') and v['n'] not in N: v['n']=next((k for k in N if k.endswith('_'+v['n'])),None)
        # merge player-choice nodes (no text) into the node before them
        for k,v in list(N.items()):
            if v.get('n') and v['n'] in N and not N[v['n']].get('s') and N[v['n']].get('o'): v['o']=N[v['n']]['o'];del v['n']
        if g['npc'] and len(N)>1:
            p=next(n for n in npcs.values() if n['id']==g['npc']);p.setdefault('graphs',[]).append({'id':g['id'],'start':g['start'],'nodes':N})
    cnt=[0,0,0,0]
    for n in npcs.values():
        n['ex']=[e for e in n['ex'] if e['open'] and e['opts'] and all(o[1] for o in e['opts'])]
        for i in range(0,len(n['ask']),3): n['ex'].append({'open':'Ask, then. I have the time.','opts':n['ask'][i:i+3]})
        del n['ask']
        if not n['trade']: del n['trade']
        if n['lines'] or n.get('greet') or n['ex']:
            out['npcs'].append(n);cnt[0]+=1;cnt[1]+=len(n['lines']);cnt[2]+=len(n['ex']);cnt[3]+=len(n['barks'])
    print('%-26s people %2d  lines %3d  exchanges %2d  own barks %2d  greetings %2d  graphs %2d'%(key,cnt[0],cnt[1],cnt[2],cnt[3],sum(1 for n in npcs.values() if n.get('greet')),sum(len(n.get('graphs',[])) for n in npcs.values())))

# Selvari's staged opening and tour script, keyed by line id
sv={}
for ln in clean(open(os.path.join(sys.argv[1],'selvari.md'),encoding='utf8').read()).split('\n'):
    m=re.match(r'^\|\s*((?:OPEN|TOUR)-[A-Z0-9-]+)\s*\|[^|]*\|\s*(.+?)\s*\|\s*$',ln)
    if m: q=re.match(r'^["“](.+?)["”]',m.group(2));sv[m.group(1)]=q.group(1) if q and re.search(r'-R\d$',m.group(1)) else unq(m.group(2))
out['selvari']=sv

# Shops: roster, greetings, haggling, stock lines, price comments, closing lines
sh={};prc={}
hdr=None
for ln in clean(open(os.path.join(sys.argv[1],'shops.md'),encoding='utf8').read()).split('\n'):
    if not ln.startswith('|'): hdr=None;continue
    c=[x.strip() for x in ln.strip().strip('|').split('|')]
    if all(re.match(r'^:?-+:?$',x) for x in c): continue
    if hdr is None: hdr=[x.lower() for x in c];continue
    r=dict(zip(hdr,c));i=r.get('id','')
    m=re.match(r'^(SHP-\d+)',i);S=sh.setdefault(m.group(1),{'id':m.group(1),'stock':[],'haggle':{}}) if m else None
    if 'keeper' in r: S.update(name=r['shop'],trade=r['trade'],keeper=re.sub(r'\s*\(new\)','',r['keeper']),where=r['where'],closes=r['closes'])
    elif 'greeting 1' in r: S.update(greet=[unq(r['greeting 1']),unq(r['greeting 2'])],bye=[unq(r['farewell 1']),unq(r['farewell 2'])])
    elif 'shopkeeper line' in r: S['haggle'][r['outcome']]=unq(r['shopkeeper line'])
    elif 'stock line' in r: S['stock'].append([re.sub(r'\s*\(new\)','',r['good']),unq(r['stock line'])])
    elif 'closed' in r and S: S.update(warn=unq([v for k,v in r.items() if k.startswith('warning')][0]),closed=unq(r['closed']))
    elif 'type' in r and r.get('line'): prc.setdefault(r['type'],[]).append(unq(r['line']))
out['shops']=list(sh.values());out['prices']=prc

# Quests q01..q12 and HUD strings
qs=[];hudS={}
for ln in clean(open(os.path.join(sys.argv[1],'interactions-prompts-and-quests.md'),encoding='utf8').read()).split('\n'):
    m=re.match(r'^### (q\d+)\.\s*(.+)$',ln)
    if m: qs.append({'id':m.group(1),'title':m.group(2).strip()});continue
    m=re.match(r'^- (Giver|Pitch|Steps|Reward|Completion):\s*(.+)$',ln)
    if m and qs: qs[-1][m.group(1).lower()]=unq(m.group(2)) if m.group(1) in('Pitch','Completion') else m.group(2).strip()
    m=re.match(r'^\|\s*(hud\.[a-z_]+)\s*\|\s*(.+?)\s*\|$',ln)
    if m: hudS[m.group(1)]=m.group(2)
out['quests']=qs;out['hud']=hudS
json.dump(out,open(sys.argv[2],'w',encoding='utf8'),ensure_ascii=False,separators=(',',':'));print('shared barks',len(out['barks']),'shared reactions',len(out['react']),os.path.getsize(sys.argv[2])//1024,'K')
