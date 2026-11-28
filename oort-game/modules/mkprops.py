# mkprops.py: writes cc0/props/<name>.glb.json ({"b64":...}) for the artifact host, which rejects .glb. Run: python3 mkprops.py <outdir>
# Both builds ship these (CC0). Reads the file list straight from props.js (PR_FILES).
import re,sys,base64,json,os
src=open('/mnt/project-files/oort-game/modules/props.js',encoding='utf8').read()
names=sorted(set(re.findall(r"\['((?:prop|rest|city|fence|kenney)\.[a-z_A-Z-]+)',\d+\]",src)))
out=sys.argv[1] if len(sys.argv)>1 else 'cc0/props'
os.makedirs(out,exist_ok=True)
for n in names:
    b=open('/mnt/project-files/oort-assets/cc0/props/'+n+'.glb','rb').read()
    json.dump({'b64':base64.b64encode(b).decode()},open(f'{out}/{n}.glb.json','w'))
print(len(names),'files',sum(os.path.getsize(f'{out}/{n}.glb.json') for n in names)//1024,'KB')
