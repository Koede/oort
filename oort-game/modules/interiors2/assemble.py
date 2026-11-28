# assemble.py: inlines catalogue.gen.js into interiors2.src.js -> ../interiors2.js (the file the game inlines)
import os
d=os.path.dirname(os.path.abspath(__file__))
src=open(d+'/interiors2.src.js').read();cat=open(d+'/catalogue.gen.js').read()
open(d+'/../interiors2.js','w').write(src.replace('/*@@CAT@@*/',cat.strip()))
print('wrote',d+'/../interiors2.js',len(src)+len(cat))
