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
    cnt=[0,0,0,0]
    for n in npcs.values():
        n['ex']=[e for e in n['ex'] if e['open'] and e['opts'] and all(o[1] for o in e['opts'])]
        for i in range(0,len(n['ask']),3): n['ex'].append({'open':'Ask, then. I have the time.','opts':n['ask'][i:i+3]})
        del n['ask']
        if not n['trade']: del n['trade']
        if n['lines'] or n.get('greet') or n['ex']:
            out['npcs'].append(n);cnt[0]+=1;cnt[1]+=len(n['lines']);cnt[2]+=len(n['ex']);cnt[3]+=len(n['barks'])
    print('%-26s people %2d  lines %3d  exchanges %2d  own barks %2d  greetings %2d'%(key,cnt[0],cnt[1],cnt[2],cnt[3],sum(1 for n in npcs.values() if n.get('greet'))))
json.dump(out,open(sys.argv[2],'w',encoding='utf8'),ensure_ascii=False,separators=(',',':'));print('shared barks',len(out['barks']),'shared reactions',len(out['react']),os.path.getsize(sys.argv[2])//1024,'K')
