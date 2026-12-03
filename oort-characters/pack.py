import json,base64,io,glob,os
from PIL import Image
import numpy as np
SZ={'Face':(512,512),'Mouth':(256,256),'EyeWhite':(256,128),'Iris':(256,128),'Eyeline':(512,128),'Eyelash':(256,64),'Brow':(512,128),'Highlight':(256,128),'Hair':(192,384)}
out={}
for N in 'ABC':
    meta=json.load(open(N+'2.json'));tex={};tk={}
    for m in meta['mats']:
        t=m.pop('tex')
        if not t: continue
        kind=next(k for k in SZ if m['n'].startswith(k))
        if t not in tk:
            im=Image.open(f'tex{N}/{t}.png').convert('RGBA').resize(SZ[kind],Image.LANCZOS)
            a=np.asarray(im).astype(np.float32)
            if kind in('Hair','Brow','Iris'):
                L=a[...,0]*.3+a[...,1]*.59+a[...,2]*.11;msk=a[...,3]>40
                p=np.percentile(L[msk],92) if msk.any() else 255
                L=np.clip(L*(238/max(p,1)),0,255);a[...,0]=a[...,1]=a[...,2]=L
                im=Image.fromarray(a.astype(np.uint8),'RGBA')
            if kind=='Face':
                px=a[int(SZ[kind][1]*.62),int(SZ[kind][0]*.3)];meta['skin']=[int(px[0]),int(px[1]),int(px[2])]
            b=io.BytesIO();opaque=a[...,3].min()>250
            (im.convert('RGB') if opaque else im).save(b,'WEBP',quality=82,method=6)
            key=kind+str(len([1 for k in tk.values() if k.startswith(kind)])+1) if kind=='Hair' else kind
            tk[t]=key;tex[key]='data:image/webp;base64,'+base64.b64encode(b.getvalue()).decode()
        m['t']=tk[t]
    out[N]={'meta':meta,'bin':base64.b64encode(open(N+'2.bin','rb').read()).decode(),'tex':tex}
    print(N,meta['skin'],{k:len(v)//1024 for k,v in tex.items()},'bin',len(out[N]['bin'])//1024,'K')
s=json.dumps(out,separators=(',',':'));open('pack.json','w').write(s);print('total',len(s)//1024,'K')
