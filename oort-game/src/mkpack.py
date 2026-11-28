# builds pack/ for the private build: index.json (only shipped assets) + raw .glb (for tests) + .glb.json base64 (for the artifact host)
import json,shutil,os,base64
P='/mnt/project-files/oort-assets/private-pack/'
idx=json.load(open(P+'index.json'));extra=json.load(open(P+'index.d/animals-rigged.json'))+[json.load(open(P+'index.d/interior.furniture.json'))]
want=['interior.furniture','nature.seasonal.trees','prop.barrel','prop.swords','nature.cozy.kit','nature.mushrooms.kit','nature.flower.blue_tulips','nature.lowpoly.kit','quarry.ore','prop.bed','quarry.rocks','char.guard.female','char.hero.male','char.hero.female','char.selvari','animal.rat','sky.birds','prop.chest.basic','prop.coin.drip','prop.coin.shell','prop.coin.ring','prop.coin.heap','prop.purse.pile','prop.merchant.set','prop.mining.kit','prop.armor_rack','prop.weapons.pack','decor.props','animal.horse.rigged','animal.chicken.rigged','animal.dog.rigged','animal.cat.rigged','animal.deer.rigged','animal.fish']
mega=json.load(open(P+'index.d/mega.json'))['pieces'];KITH=['mega.house.%s'%n for n in ('000','001','085','086','090','153','226','297')];want+=KITH
A=[a for a in idx['assets']+extra+mega if a['id'] in want and not a.get('superseded')]
# the quarry rocks entry may be split; keep any asset whose children are quarry pieces
# Town Hall furniture cut from the slavic props by the Town Hall thread (house/pack/)
HF=json.load(open('/mnt/project-files/house/pack/house.furniture.json'));A.append(HF)
A+= [a for a in idx['assets'] if a['id'].startswith('quarry.') and a not in A and not a.get('superseded')]
missing=set(want)-{a['id'] for a in A};print('missing',missing)
os.makedirs('pack',exist_ok=True);tot=0
for a in A:
    src=a.get('src') or P+a['file'];dst='pack/'+a['file'];os.makedirs(os.path.dirname(dst),exist_ok=True)
    shutil.copy(src,dst);
    if not os.path.exists(dst+'.json') or os.path.getmtime(dst+'.json')<os.path.getmtime(src):
        json.dump({'b64':base64.b64encode(open(src,'rb').read()).decode()},open(dst+'.json','w'))
    tot+=os.path.getsize(dst+'.json')
json.dump({'assets':A},open('pack/index.json','w'))
print(len(A),'assets',round(tot/1e6,1),'MB b64')
