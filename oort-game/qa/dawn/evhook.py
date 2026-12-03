# makes an eval-enabled copy of a built page: python3 evhook.py in.html out.html
import sys
s=open(sys.argv[1]).read();a="window.__oort={"
assert s.count(a)==1,s.count(a)
open(sys.argv[2],'w').write(s.replace(a,a+"EV:(c)=>eval(c),",1));print('ok')
