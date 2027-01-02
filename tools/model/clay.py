# clay renders of meshes: a list of (V,F,colour). views: (yaw,pitch,target,height)
import os, numpy as np, json, base64, subprocess, mh
def shot(parts,views,out,W=520,H=640,cols=4,line=False):
    P=[]
    for V,F,c in parts:
        N=mh.normals(V,F);P.append(dict(p=base64.b64encode(V.astype('<f4').tobytes()).decode(),n=base64.b64encode(N.astype('<f4').tobytes()).decode(),i=base64.b64encode(mh.tris(F).astype('<u4').tobytes()).decode(),c=c))
    json.dump(dict(P=P,views=views,W=W,H=H,line=line),open(f'/tmp/clay{os.getpid()}.json','w'))
    subprocess.run(['node',os.path.join(os.path.dirname(os.path.abspath(__file__)),'clay.js'),str(os.getpid())],check=True)
    from PIL import Image
    n=len(views);im=Image.new('RGB',(W*min(cols,n),H*((n+cols-1)//cols)))
    for i in range(n):im.paste(Image.open(f'/tmp/clay{os.getpid()}_{i}.png').convert('RGB'),(i%cols*W,i//cols*H))
    if im.width>2000:im=im.resize((2000,im.height*2000//im.width))
    im.save(out,quality=90)
