"""Validator, mod merger and packer for the Oort data format. Standard library only."""
import os,re,json,glob,copy,time,sys
from oortdata import ROOT,TYPES,FORMAT,jload,jsave
SING={'schedules'}
PREFIXES='dlg bark ixn quest omen item bld ui tut name ach cal atmo lit place rumour creat lore codex look x'.split()
KEYRE=re.compile(r'^(%s)\.[a-z0-9_\-]+(\.[a-z0-9_\-]+)*$'%'|'.join(PREFIXES))
SCHEMA={'items':'item','shops':'shop','buildings':'building','npcs':'npc','quests':'quest','omens':'omen','events':'event','names':'name'}
LIMITS=[(r'^omen\..*\.title$',24,32),(r'^omen\..*\.verse$',70,100),(r'^omen\..*\.meaning$',110,150),(r'^ixn\..*\.tip$',48,72),(r'^ixn\..*\.label$',16,22),
 (r'^quest\..*\.title$',40,56),(r'^ui\..*\.label$',12,16),(r'^(dlg|bark)\.',120,180),(r'^atmo\.loading',60,80),(r'^ach\..*\.desc$',90,120)]
ALLOWED_PH={'name','count','item','flow','building','day','good','price','time','npc','amount','key','house_name'}
# ---------- mini JSON Schema (type, properties, required, items, enum, pattern, min/max, minItems/maxItems, minLength, additionalProperties:false) ----------
def vs(v,s,path,err):
    t=s.get('type')
    if t:
        ts=t if isinstance(t,list) else [t];ok=False
        for x in ts:
            if x=='string' and isinstance(v,str) or x=='integer' and isinstance(v,int) and not isinstance(v,bool) or x=='number' and isinstance(v,(int,float)) and not isinstance(v,bool) \
               or x=='boolean' and isinstance(v,bool) or x=='object' and isinstance(v,dict) or x=='array' and isinstance(v,list) or x=='null' and v is None: ok=True
        if not ok: return err(path,f'expected {t}, got {type(v).__name__}')
    if 'enum' in s and v not in s['enum']: err(path,f'{v!r} not in {s["enum"]}')
    if isinstance(v,str):
        if 'pattern' in s and not re.search(s['pattern'],v): err(path,f'{v!r} does not match {s["pattern"]}')
        if len(v)<s.get('minLength',0): err(path,'too short')
    if isinstance(v,(int,float)) and not isinstance(v,bool):
        if 'minimum' in s and v<s['minimum']: err(path,f'{v} < minimum {s["minimum"]}')
        if 'maximum' in s and v>s['maximum']: err(path,f'{v} > maximum {s["maximum"]}')
    if isinstance(v,list):
        if len(v)<s.get('minItems',0): err(path,f'needs at least {s["minItems"]} items')
        if len(v)>s.get('maxItems',10**9): err(path,f'at most {s["maxItems"]} items')
        if 'items' in s:
            for i,x in enumerate(v): vs(x,s['items'],f'{path}[{i}]',err)
    if isinstance(v,dict):
        for r in s.get('required',[]):
            if r not in v: err(path,f'missing required field "{r}"')
        P=s.get('properties',{})
        for k,x in v.items():
            if k in P: vs(x,P[k],f'{path}.{k}',err)
            elif s.get('additionalProperties') is False: err(path,f'unknown field "{k}"')
def schema(name): return jload(os.path.join(ROOT,'schemas',name+'.schema.json'))
# ---------- loading ----------
def load_core():
    D={};S={}
    for p in sorted(glob.glob(ROOT+'/core/*.json')): D[os.path.basename(p)[:-5]]=jload(p)
    for p in sorted(glob.glob(ROOT+'/strings/*.json')): S[os.path.basename(p)[:-5]]=jload(p)
    return D,S
def merge_patch(t,p):
    if not isinstance(p,dict): return copy.deepcopy(p)
    t=dict(t) if isinstance(t,dict) else {}
    for k,v in p.items():
        if v is None: t.pop(k,None)
        else: t[k]=merge_patch(t.get(k),v)
    return t
def mod_dirs():
    out=[]
    for d in sorted(glob.glob(ROOT+'/mods/*/mod.json')):
        m=jload(d);m['_dir']=os.path.dirname(d);out.append(m)
    return out
def order(mods,err):
    ids={m['id']:m for m in mods};done=[];seen=set()
    def visit(m,stack):
        if m['id'] in seen: return
        if m['id'] in stack: err(m['id'],'load_after cycle');return
        for a in m.get('load_after',[]):
            if a in ids: visit(ids[a],stack+[m['id']])
        for r in m.get('requires',[]):
            if r not in ids: err(m['id'],f'requires mod "{r}" which is not installed')
        seen.add(m['id']);done.append(m)
    for m in sorted(mods,key=lambda m:m['id']): visit(m,[])
    return done
def apply_mods(D,S,err,info):
    """Returns merged (D,S). Record ops in mod files: default add; "$op":"patch" (RFC 7386 merge patch), "replace", "remove"."""
    D=copy.deepcopy(D);S=copy.deepcopy(S);ms=order(mods:=mod_dirs(),lambda w,m:err(f'mod {w}',m))
    for m in mods:
        for e in schema_errors(m,schema('mod'),'mod '+m.get('id','?')): err(*e)
    for m in ms:
        mid=m['id'];base=m['_dir']
        for p in sorted(glob.glob(base+'/data/*.json')):
            typ=os.path.basename(p)[:-5];where=f'mod {mid}/data/{typ}.json'
            if typ not in D: err(where,f'unknown data type "{typ}"');continue
            f=jload(p)
            if typ in SING:
                if 'patch' in f: D[typ]=merge_patch(D[typ],f['patch'])
                else: err(where,'singleton types take {"patch": {...}}')
                continue
            recs=D[typ];idx={r['id']:i for i,r in enumerate(recs)}
            for r in f.get('records',[]):
                op=r.get('$op','add');rid=r.get('id');body={k:v for k,v in r.items() if k!='$op'}
                if not rid: err(where,'record without id');continue
                if op=='add':
                    if rid in idx: err(where,f'"{rid}" already exists; use "$op":"patch" or "replace"');continue
                    if not rid.startswith(mid+':'): err(where,f'new id "{rid}" must start with "{mid}:"');continue
                    recs.append(body);idx[rid]=len(recs)-1
                elif rid not in idx: err(where,f'"{rid}" not found for op {op}')
                elif op=='patch': recs[idx[rid]]=merge_patch(recs[idx[rid]],body);info.append(f'{mid} patched {typ}:{rid}')
                elif op=='replace': recs[idx[rid]]=body;info.append(f'{mid} replaced {typ}:{rid}')
                elif op=='remove': recs[idx[rid]]=None;info.append(f'{mid} removed {typ}:{rid}')
                else: err(where,f'unknown op {op}')
            D[typ]=[r for r in recs if r is not None]
        for p in sorted(glob.glob(base+'/strings/*.json')):
            lang=os.path.basename(p)[:-5];where=f'mod {mid}/strings/{lang}.json';S.setdefault(lang,{})
            for k,v in jload(p).items():
                if k.startswith(f'x.{mid}.'): S[lang][k]=v
                elif k in S.get('en',{}) or k in S[lang]: S[lang][k]=v;info.append(f'{mid} overrides string {k} ({lang})')
                else: err(where,f'new string key "{k}" must start with "x.{mid}."')
    return D,S,ms
def schema_errors(rec,sch,where):
    out=[];vs(rec,sch,'',lambda p,m:out.append((where+p,m)));return out
# ---------- checks ----------
def walk_keys(o,out):
    if isinstance(o,str):
        if KEYRE.match(o): out.add(o)
    elif isinstance(o,list):
        for x in o: walk_keys(x,out)
    elif isinstance(o,dict):
        for k,x in o.items():
            if k not in ('id','trigger','goto','next','start'): walk_keys(x,out)
def check(D,S,err,warn):
    en=S.get('en',{})
    for t,sn in SCHEMA.items():
        sc=schema(sn);ids=set()
        for r in D.get(t,[]):
            for e in schema_errors(r,sc,f'{t}:{r.get("id","?")}'): err(*e)
            if r.get('id') in ids: err(f'{t}:{r.get("id")}','duplicate id')
            ids.add(r.get('id'))
    for e in schema_errors(D.get('schedules',{}),schema('schedules'),'schedules'): err(*e)
    I={r['id'] for r in D.get('items',[])};N={r['id'] for r in D.get('npcs',[])}
    SC=D.get('schedules',{});TR={t['id'] for t in SC.get('traits',[])};CL={c['id'] for c in SC.get('classes',[])};LOC=set(SC.get('locations',[]));ACT={a['id'] for a in SC.get('activities',[])}
    for sh in D.get('shops',[]):
        if 'keeper' in sh and sh['keeper'] not in N: err('shops:'+sh['id'],f'keeper "{sh["keeper"]}" is not an npc id')
        for s in sh.get('stock',[]):
            if s['item'] not in I: err('shops:'+sh['id'],f'stock item "{s["item"]}" not in items')
    for q in D.get('quests',[]):
        if 'giver' in q and q['giver'] not in N: err('quests:'+q['id'],f'giver "{q["giver"]}" not an npc id')
        for it in q.get('reward',{}).get('items',[]):
            if it['item'] not in I: err('quests:'+q['id'],f'reward item "{it["item"]}" not in items')
    for n in D.get('npcs',[]):
        if 'class' in n and n['class'] not in CL: err('npcs:'+n['id'],f'unknown class "{n["class"]}"')
        for t in n.get('traits',[]):
            if t not in TR: err('npcs:'+n['id'],f'unknown trait "{t}"')
        for g in n.get('graphs',[]):
            for nid,nd in g['nodes'].items():
                for o in nd.get('options',[]):
                    if o['goto'] is not None and o['goto'] not in g['nodes']: err(f'npcs:{n["id"]}/{g["id"]}',f'node {nid} goes to missing node {o["goto"]}')
            if g['start'] not in g['nodes']: err(f'npcs:{n["id"]}/{g["id"]}','start node missing')
    for c,ts in SC.get('templates',{}).items():
        if c not in CL: err('schedules','template for unknown class '+c)
        for t,rs in ts.items():
            hrs=[h for r in rs for h in range(r['from'],r['to']+1)]
            if hrs!=list(range(24)): err(f'schedules:{c}/{t}','runs must cover hours 0 to 23 once, in order')
            for r in rs:
                if r['at'] not in LOC: err(f'schedules:{c}/{t}',f'location "{r["at"]}" unknown')
                if r['activity'] not in ACT: err(f'schedules:{c}/{t}',f'activity "{r["activity"]}" not in activities')
    # strings
    used=set()
    for k,v in D.items(): walk_keys(v,used)
    for lang,tbl in S.items():
        if lang=='en': continue
        for k in tbl:
            if k not in en and not k.startswith('x.'): warn('strings/'+lang,f'translation of unknown key {k}')
    for k in sorted(used):
        if k not in en: err('strings/en',f'key "{k}" is used by data but missing')
    for k,v in en.items():
        if not KEYRE.match(k): err('strings/en',f'bad key shape "{k}" (see Localisation Plan section 2)')
        for ph in re.findall(r'\{(\w+)(?:,[^}]*)?\}',v):
            if ph.isdigit(): err('strings/en',f'{k}: positional placeholder {{{ph}}}')
            elif ph not in ALLOWED_PH: warn('strings/en',f'{k}: placeholder {{{ph}}} not in the glossary list')
        if v.count('{')!=v.count('}'): err('strings/en',f'{k}: unbalanced braces')
        for pat,soft,hard in LIMITS:
            if re.search(pat,k):
                if len(v)>hard: warn('limit',f'{k} is {len(v)} chars (hard {hard})')
                break
    for lang,tbl in S.items():
        if lang=='en': continue
        for k,v in tbl.items():
            if k in en:
                a=set(re.findall(r'\{(\w+)',en[k]));b=set(re.findall(r'\{(\w+)',v))
                if a!=b: err(f'strings/{lang}',f'{k}: placeholders {sorted(b)} differ from English {sorted(a)}')
    unpriced=[i['id'] for i in D.get('items',[]) if i.get('price_td') is None]
    if unpriced: warn('items',f'{len(unpriced)} of {len(D["items"])} items have no price yet (needs the 10A.5 cost rule): '+', '.join(unpriced[:6])+' ...')
    return len(used)
def validate_all(verbose=True,strict=False):
    E=[];W=[];info=[]
    err=lambda w,m:E.append(f'{w}: {m}');warn=lambda w,m:W.append(f'{w}: {m}')
    D,S=load_core();check(D,S,err,warn)
    ce,cw=len(E),len(W)
    D2,S2,ms=apply_mods(D,S,err,info)
    if ms:
        # re-run the content checks on the merged data; only report what the mods added
        before=set(E)|set(W);E2=[];W2=[]
        check(D2,S2,lambda w,m:E2.append(f'{w}: {m}'),lambda w,m:W2.append(f'{w}: {m}'))
        E+=[e for e in E2 if e not in before];W+=[w for w in W2 if w not in before]
    if verbose:
        print(f'core: {sum(len(v) if isinstance(v,list) else 1 for v in D.values())} records, {len(S.get("en",{}))} strings; mods: {[m["id"] for m in ms]}')
        for i in info: print('  info:',i)
        by={}
        for w in W: by.setdefault(w.split(':')[0],[]).append(w)
        for k,v in by.items():
            print(f'  warn [{k}] x{len(v)}'+('' if len(v)>3 else '')+':');[print('     ',x) for x in v[:3]]
        for e in E[:60]: print('  ERROR',e)
        print('FAILED' if E or (strict and W) else 'OK',f'({len(E)} errors, {len(W)} warnings)')
    return 1 if E or (strict and W) else 0
def pack():
    if validate_all(): return 1
    E=[];D,S=load_core();D,S,ms=apply_mods(D,S,lambda w,m:E.append((w,m)),[])
    out={'format':FORMAT,'built':time.strftime('%Y-%m-%dT%H:%M:%SZ',time.gmtime()),'mods':[{'id':m['id'],'version':m['version']} for m in ms],'languages':sorted(S),'data':D,'strings':S}
    p=os.path.join(ROOT,'dist','oort-data.json');os.makedirs(os.path.dirname(p),exist_ok=True)
    s=json.dumps(out,ensure_ascii=False,separators=(',',':'));open(p,'w',encoding='utf8').write(s)
    open(os.path.join(ROOT,'dist','oort-data.js'),'w',encoding='utf8').write('window.OORT_DATA='+s+';\n')
    print(f'packed {len(s)//1024} KB -> dist/oort-data.json and dist/oort-data.js');return 0
def new_mod(mid):
    assert re.match(r'^[a-z][a-z0-9_]{2,30}$',mid),'mod id: lowercase letters, digits, underscore, 3 to 31 chars'
    d=os.path.join(ROOT,'mods',mid);os.makedirs(d+'/data');os.makedirs(d+'/strings')
    jsave(d+'/mod.json',{'id':mid,'name':mid.replace('_',' ').title(),'version':'0.1.0','format':FORMAT,'author':'','description':'','load_after':[],'requires':[],'languages':['en']})
    jsave(d+'/data/items.json',{'records':[]});jsave(d+'/strings/en.json',{});print('created',d)
