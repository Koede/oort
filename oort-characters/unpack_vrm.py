# Writes the images inside A.vrm, B.vrm and C.vrm (a .vrm is a glb) to texA/, texB/ and texC/, where pack.py reads them.
import json, os, re, struct
for k in 'ABC':
    b = open(k + '.vrm', 'rb').read()
    n = struct.unpack('<I', b[12:16])[0]
    j = json.loads(b[20:20 + n])
    o = 28 + n
    os.makedirs('tex' + k, exist_ok=True)
    for im in j['images']:
        v = j['bufferViews'][im['bufferView']]
        s = o + v.get('byteOffset', 0)
        with open(f"tex{k}/{re.sub(r'[^A-Za-z0-9_. -]', '_', im['name'])}.png", 'wb') as f:
            f.write(b[s:s + v['byteLength']])
