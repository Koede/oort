from PIL import Image, ImageDraw, ImageFont
import json
R='/tmp/claude-0/w/render'
rows=[('anime','1  Anime smooth, toon shaded'),('chunky','2  Chunky low-poly faceted'),('paint','3  Painterly semi-real')]
cols=['front','three','side','face','pose']; heads=['Front','Three-quarter','Side','Face','Rig check (posed)']
W,H=600,900; LW=300; TH=120
def font(sz):
    for p in ['/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf','/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf']:
        try: return ImageFont.truetype(p,sz)
        except: pass
    return ImageFont.load_default()
F1,F2,F3=font(40),font(26),font(22)
sheet=Image.new('RGB',(LW+W*len(cols),TH+H*len(rows)+70),(245,243,240)); d=ImageDraw.Draw(sheet)
d.text((24,22),'Oort body style test v2: one adult woman (Selvari colours), 6.5 heads, same skeleton',font=F1,fill=(40,35,45))
for i,h in enumerate(heads): d.text((LW+W*i+20,TH-34),h,font=F2,fill=(80,70,90))
for r,(st,label) in enumerate(rows):
    y=TH+H*r
    for i,c in enumerate(cols): sheet.paste(Image.open(f'{R}/{st}_{c}.png').convert('RGB'),(LW+W*i,y))
    t=json.load(open(f'{R}/{st}_tris.json'))
    d.text((20,y+30),label.split('  ')[0],font=font(90),fill=(60,50,70))
    words=label.split('  ')[1]
    yy=y+150
    for line in words.split(', '):
        d.text((20,yy),line,font=F2,fill=(40,35,45)); yy+=36
    yy+=20
    for k,lab in [('body_with_hands','body + hands'),('Head','head'),('Hair','hair'),('Dress','dress'),('Boots','boots'),('all','total')]:
        d.text((20,yy),f'{lab}: {t[k]:,} tris',font=F3,fill=(90,80,100)); yy+=30
d.text((24,TH+H*len(rows)+18),'Original sculpts (distance-field sculpt, quad remesh, Blender headless). Rigged to skeleton contract bone names, A40 bind, 11 sockets. Rig check = one test pose on the same weights.',font=F3,fill=(90,80,100))
sheet.save('/tmp/claude-0/w/style-compare-v2.png'); print(sheet.size)
