# MakeHuman CC0 base mesh: load, morph, subdivide
import numpy as np, os, json, functools
D='/home/claude/makehumancommunity/makehuman/makehuman/data/'
def load():
    V=[];T=[];F=[];FT=[];G=[];cur=''
    for l in open('/home/claude/model/base.obj'):
        if l.startswith('v '):V.append([float(x) for x in l.split()[1:4]])
        elif l.startswith('vt '):T.append([float(x) for x in l.split()[1:3]])
        elif l.startswith('g '):cur=l.split()[1]
        elif l.startswith('f '):
            a=[x.split('/') for x in l.split()[1:]]
            if len(a)==3:a=a+[a[2]]
            F.append([int(x[0])-1 for x in a]);FT.append([int(x[1])-1 for x in a]);G.append(cur)
    return np.array(V),np.array(T),np.array(F),np.array(FT),np.array(G)
@functools.lru_cache(None)
def target(p):
    I=[];d=[]
    for l in open(D+'targets/'+p+'.target'):
        if l.startswith('#') or not l.strip():continue
        a=l.split();I.append(int(a[0]));d.append([float(x) for x in a[1:4]])
    return np.array(I,int),np.array(d).reshape(-1,3)
def apply(V,T):
    V=V.copy()
    for p,w in T.items():
        if not w:continue
        I,d=target(p);V[I]+=d*w
    return V
def both(T):  # 'eyes/@-eye-x' means left and right
    o={}
    for k,v in T.items():
        if '@' in k:o[k.replace('@','l')]=v;o[k.replace('@','r')]=v
        else:o[k]=v
    return o
def s(k,w):  # signed slider: ('nose/nose-scale-horiz',-.5) -> -decr .5
    o=('incr','decr')
    for a,b in(('incr','decr'),('up','down'),('out','in'),('forward','backward'),('convex','concave'),('uncompress','compress')):
        n=k+'-'+(a if w>=0 else b)
        if os.path.exists(D+'targets/'+n.replace('@','l')+'.target'):return {n:abs(w)}
    raise Exception(k)
def sl(**k):
    raise NotImplementedError
def catmull(V,F,UV=None):
    """one Catmull-Clark step on quads. V: n x k attributes, F: m x 4. Returns V2,F2"""
    n=len(V);m=len(F);fp=V[F].mean(1)
    E=np.stack([F,np.roll(F,-1,1)],2).reshape(-1,2);deg=E[:,0]==E[:,1]
    Es=np.sort(E,1);key=Es[:,0]*(n+1)+Es[:,1];u,inv,cnt=np.unique(key,return_inverse=True,return_counts=True)
    ev=np.stack([u//(n+1),u%(n+1)],1);ne=len(u);fi=np.repeat(np.arange(m),4)
    fs=np.zeros((ne,V.shape[1]));np.add.at(fs,inv,fp[fi]);mid=V[ev].mean(1)
    bd=cnt==1;ep=np.where(bd[:,None],mid,(V[ev].sum(1)+fs)/4)
    # vertices
    val=np.zeros(n);np.add.at(val,F.ravel(),1);Q=np.zeros_like(V);np.add.at(Q,F.ravel(),np.repeat(fp,4,0));Q/=np.maximum(val,1)[:,None]
    ec=np.zeros(n);R=np.zeros_like(V)
    for j in(0,1):np.add.at(ec,ev[:,j],1);np.add.at(R,ev[:,j],mid)
    R/=np.maximum(ec,1)[:,None];N=np.maximum(ec,1)[:,None];vp=(Q+2*R+(N-3)*V)/N
    isb=np.zeros(n,bool);isb[ev[bd].ravel()]=True;B=np.zeros_like(V);bc=np.zeros(n)
    for j in(0,1):np.add.at(B,ev[bd][:,j],mid[bd]);np.add.at(bc,ev[bd][:,j],1)
    vp=np.where(isb[:,None],(B/np.maximum(bc,1)[:,None]+V)/2,vp);un=val==0;vp[un]=V[un]
    V2=np.concatenate([vp,ep,fp]);ei=(inv+n).reshape(m,4);f=np.arange(m)+n+ne
    F2=np.stack([np.stack([F[:,i],ei[:,i],f,ei[:,i-1]],1) for i in range(4)],1).reshape(-1,4)
    return V2,F2
def tris(F):
    t=np.concatenate([F[:,[0,1,2]],F[:,[0,2,3]]]);return t[(t[:,0]!=t[:,1])&(t[:,1]!=t[:,2])&(t[:,0]!=t[:,2])]
def normals(V,F):
    t=tris(F);a,b,c=V[t[:,0]],V[t[:,1]],V[t[:,2]];n=np.cross(b-a,c-a);N=np.zeros_like(V)
    for i in range(3):np.add.at(N,t[:,i],n)
    return N/np.maximum(np.linalg.norm(N,axis=1,keepdims=True),1e-12)
