# Unpacks the base textures from ../pack.json into ./tex/<base>_<name>.png, which atlas.py reads.
# Run from this folder:  python3 extract_tex.py && python3 atlas.py   (needs numpy and Pillow)
import json, base64, io, os
from PIL import Image
os.makedirs('tex', exist_ok=True)
pack = json.load(open('../pack.json'))
for k, v in pack.items():
    for name, url in v['tex'].items():
        Image.open(io.BytesIO(base64.b64decode(url.split(',', 1)[1]))).save(f'tex/{k}_{name}.png')
print('wrote', len(os.listdir('tex')), 'textures')
