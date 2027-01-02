# packs the pictures from thumbs.js into js/thumbs.js, one sheet for each list
import glob,os,io,base64,sys
from PIL import Image
S=200;D={}
for f in sorted(glob.glob('/tmp/th/*.png')):D.setdefault(os.path.basename(f).rsplit('_',1)[0],[]).append(f)
o=["'use strict';\n// small pictures for the customization menu, made by tools/thumbs.js and tools/thumbs.py\nconst THUMBS={\n"];tot=0
for k,L in D.items():
    c=min(8,len(L));r=-(-len(L)//c);im=Image.new('RGB',(c*S,r*S))
    for i,f in enumerate(L):im.paste(Image.open(f).convert('RGB').resize((S,S),Image.LANCZOS),(i%c*S,i//c*S))
    b=io.BytesIO();im.save(b,'WEBP',quality=84,method=6);tot+=len(b.getvalue());im.save('/tmp/th_%s.jpg'%k,quality=88)
    o.append("%s:{n:%d,c:%d,d:'%s'},\n"%(k,len(L),c,base64.b64encode(b.getvalue()).decode()))
open('/home/claude/cinch-rumble/app/src/main/assets/js/thumbs.js','w').write(''.join(o)+'};\n');print(len(D),tot)
