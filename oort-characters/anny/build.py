import base64,sys
src=open('viewer.src.html').read();app=open('app.js').read()
glb=base64.b64encode(open('out/selvari-body.glb','rb').read()).decode()
out=src.replace('__GLB__',glb).replace('__APP__',app)
open(sys.argv[1] if len(sys.argv)>1 else 'out/selvari-anny.html','w').write(out);print(len(out))
