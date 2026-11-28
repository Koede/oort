# Merge dlg/b4/*.json into a copy of dialogue.json -> dialogue.b4.json (never edits dialogue.json in place).
# usage: python3 dlg/merge_b4.py [--write]   validates wiring; --write replaces dialogue.json after backup.
import json,sys,os,shutil
R=os.path.dirname(os.path.abspath(__file__));G=os.path.dirname(R);B=os.path.join(R,'b4')
d=json.load(open(os.path.join(G,'dialogue.json')));npcs={n['id']:n for n in d['npcs']};errs=[];added=0
for f in ('farmers','merchants','seers','court'):
    p=os.path.join(B,f+'.json')
    if not os.path.exists(p): errs.append('missing '+p);continue
    for g in json.load(open(p))['graphs']:
        gid=g.get('id','?');n=npcs.get(g.get('npc'))
        if not n: errs.append(f'{gid}: unknown npc {g.get("npc")}');continue
        N=g['nodes']
        if g.get('start') not in N: errs.append(f'{gid}: bad start')
        reach={g.get('start')};st=[g.get('start')]
        while st:
            x=N.get(st.pop(),{});t=[o[1] for o in x.get('o',[])]+([x['n']] if x.get('n') else [])
            for k in t:
                if k not in N: errs.append(f'{gid}: dead link {k}')
                elif k not in reach: reach.add(k);st.append(k)
        for k in N:
            if k not in reach: errs.append(f'{gid}: orphan {k}')
            if not N[k].get('s') and not N[k].get('o'): errs.append(f'{gid}: empty node {k}')
            if len(N[k].get('s',''))>260: errs.append(f'{gid}:{k} line too long')
            if '—' in N[k].get('s',''): errs.append(f'{gid}:{k} em-dash')
        if any(x['id']==gid for x in n.get('graphs',[])): errs.append(f'{gid}: duplicate id');continue
        n.setdefault('graphs',[]).append(g);added+=1
hp=os.path.join(B,'haggle.json')
if os.path.exists(hp):
    H=json.load(open(hp))['shops']
    for s in d['shops']:
        if s['id'] in H: s['haggle2']=H[s['id']]
        else: errs.append('no haggle2 for '+s['id'])
else: errs.append('missing haggle.json')
print('graphs added',added,'errors',len(errs));[print(' ',e) for e in errs]
if not errs:
    out=os.path.join(G,'dialogue.b4.json');json.dump(d,open(out,'w'),ensure_ascii=False,separators=(',',':'))
    if '--write' in sys.argv:
        shutil.copy(os.path.join(G,'dialogue.json'),os.path.join(G,'dialogue.pre-b4.json'));shutil.copy(out,os.path.join(G,'dialogue.json'));print('dialogue.json updated')
sys.exit(1 if errs else 0)
