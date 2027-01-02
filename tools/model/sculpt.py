import mh,clay,numpy as np,sys
V0,T,F,FT,G=mh.load();M='macrodetails/';BODY=F[G=='body']
def eye(v,side):
    I=np.unique(F[G==f'helper-{side}-eye']);p=v[I];c=(p.min(0)+p.max(0))/2;A=np.c_[2*p,np.ones(len(p))];x=np.linalg.lstsq(A,(p**2).sum(1),rcond=None)[0];c=x[:3];return c,np.sqrt(x[3]+(c**2).sum())
def ball(c,r,a0=0,a1=np.pi,n=40,m=24):
    V=[];Fc=[]
    for j in range(m+1):
        a=a0+(a1-a0)*j/m
        for i in range(n):
            b=i/n*2*np.pi;V.append([c[0]+r*np.sin(a)*np.cos(b),c[1]+r*np.sin(a)*np.sin(b),c[2]+r*np.cos(a)])
    for j in range(m):
        for i in range(n):k=j*n;Fc.append([k+i,k+n+i,k+n+(i+1)%n,k+(i+1)%n])
    return np.array(V),np.array(Fc)
def morph(t,extra=()):
    d={}
    for k,w in t.items():
        if k.startswith(M) or '/' in k and not k.split('/')[1].count('~'):
            pass
        if k.startswith('='):d[k[1:]]=d.get(k[1:],0)+w
        else:
            for a,b in mh.s(k,w).items():d[a]=d.get(a,0)+b
    return mh.apply(V0,mh.both(d))
def parts(v,iris=(.10,.22,.32),skin=(.78,.55,.45)):
    v2,f2=mh.catmull(v,BODY);P=[(v2,f2,list(skin))]
    for s in'lr':
        c,r=eye(v,s);r*=.985
        P.append((*ball(c,r),[.9,.88,.86]));ia=IR;P.append((*ball(c,r*1.004,0,ia),list(iris)));P.append((*ball(c,r*1.008,0,ia*.45),[.01,.01,.01]))
    return P
IR=.60

def ffd(v,c,rad,f,sym=True):
    """gaussian-weighted edit. f(d) gives the offset for d = v-c. Mirrored to the other side"""
    o=v.copy()
    for sg in((1,-1) if sym else (1,)):
        cc=np.array(c)*[sg,1,1];d=(v-cc)*[sg,1,1];w=np.exp(-((d/np.array(rad))**2).sum(1));o+=f(d)*w[:,None]*[sg,1,1]
    return o
sm=lambda t:(lambda u:u*u*(3-2*u))(np.clip(t,0,1))
import scipy.sparse as sp, scipy.sparse.linalg as sl
_bv=np.unique(BODY);_E=np.unique(np.sort(np.stack([BODY,np.roll(BODY,-1,1)],2).reshape(-1,2),1),axis=0);_E=_E[_E[:,0]!=_E[:,1]]
_A=sp.coo_matrix((np.ones(len(_E)*2),(np.r_[_E[:,0],_E[:,1]],np.r_[_E[:,1],_E[:,0]])),shape=(len(V0),)*2).tocsr()
_L=sp.diags(1/np.maximum(np.asarray(_A.sum(1)).ravel(),1))@_A-sp.eye(len(V0));_L2=(_L.T@_L).tocsr()
def flow(free,disp):
    """smoothest displacement over the vertices in free (bool), given the displacement of all others (n x 3)"""
    f=np.where(free)[0];k=np.where(~free)[0];A=_L2[f][:,f].tocsc();B=-_L2[f][:,k]@disp[k];o=disp.copy();lu=sl.splu(A)
    for i in range(3):o[f,i]=lu.solve(B[:,i])
    return o
def relax(v,mask,n=10,k=.5):
    for _ in range(n):v=v+mask[:,None]*(_L@v)*k
    return v
def bigeye(v,k,dz=0,dx=0,dy=0,ky=1,reach=3.1):
    """grow each eye about its own centre, lids and ball together, and let the face around flow into the new shape"""
    D=np.zeros_like(v);fix=np.ones(len(v),bool);fix[_bv]=False;near=np.full(len(v),9.)
    for s,sg in(('l',1),('r',-1)):
        c,r=eye(v,s);d=v-c;L=np.linalg.norm(d*[1,1.1,1],axis=1)/r;side=sg*v[:,0]>.0
        z=(L<1.28)&side;D[z]=(d[z]*[k-1,k*ky-1,k-1])+np.array([sg*dx,dy,dz-(k-1)*r*.75]);fix|=z;near=np.where(side,np.minimum(near,L),near)
    for s in'lr':
        I=np.unique(F[G==f'helper-{s}-eye']);c,r=eye(v,s);sg=1 if s=='l' else -1;D[I]=(v[I]-c)*(k-1)+np.array([sg*dx,dy,dz-(k-1)*r*.75]);fix[I]=True
    out=(near>reach)|(np.abs(v[:,0])<.045);D[out&~fix]=0;fix|=out
    return v+flow(~fix,D)
def tmask(*ps):
    m=np.zeros(len(V0))
    for p in ps:
        I,d=mh.target(p);q=np.linalg.norm(d,axis=1);m[I]=np.maximum(m[I],q/q.max())
    return m
LIPS=tmask('mouth/mouth-upperlip-volume-incr','mouth/mouth-lowerlip-volume-incr')
def eyedist(v):
    n=np.full(len(v),9.)
    for s in'lr':c,r=eye(v,s);n=np.minimum(n,np.linalg.norm(v-c,axis=1)/r)
    return n
def soften(v,n,k=.5,nose=.25):
    """ease small harsh folds out of the cheeks, under the eyes and beside the nose; leave lids, lips, nostrils and ears sharp"""
    c,r=eye(v,'l');ed=eyedist(v);m=sm((ed-1.22)/.5)*(v[:,2]>.55)*(v[:,1]>c[1]-1.15)*(np.abs(v[:,0])<.66)*(1-sm(LIPS*6))
    nz=np.linalg.norm((v-[0,c[1]-.38,1.55])/[.20,.16,.35],axis=1);m*=nose+(1-nose)*sm((nz-.75)/.5);m[~np.isin(np.arange(len(v)),_bv)]=0
    return relax(v,m,n,k)
from functools import lru_cache
@lru_cache(None)
def _mouth():
    import uv as U
    return None
_mf=(T[FT][:,:,0].min(1)>.75)&(T[FT][:,:,0].max(1)<.93)&(T[FT][:,:,1].max(1)<.14)&(G=='body')
_mf&=np.abs(V0[F][:,:,0]).max(1)<1
LR=np.array(sorted(set(np.unique(F[_mf]))&set(np.unique(F[(G=='body')&~_mf]))))
_q=V0[LR];_a,_b=np.argmin(_q[:,0]),np.argmax(_q[:,0]);UPR=_q[:,1]>=_q[_a,1]+(_q[_b,1]-_q[_a,1])*(_q[:,0]-_q[_a,0])/(_q[_b,0]-_q[_a,0])
def shut(v,w=1.,n=3):
    """brings the lips together along their whole length, corner to corner"""
    o=v.copy();P=v[LR];x=P[:,0];up=np.zeros(len(LR),bool)
    # the contact loop, split into an upper and a lower half at the corners
    i0,i1=np.argmin(x),np.argmax(x);t=(x-x[i0])/(x[i1]-x[i0]);line=P[i0,1:]+(P[i1,1:]-P[i0,1:])*t[:,None]
    U_=UPR;xs=np.linspace(x.min(),x.max(),41);f=lambda m,k:np.interp(xs,np.sort(x[m]),P[m][np.argsort(x[m]),k]);a,b=f(U_,1),f(~U_,1);az,bz=f(U_,2),f(~U_,2);mid=(a*.45+b*.55);mz=(az+bz)/2
    D=np.zeros_like(v);ty=np.interp(x,xs,mid);tz=np.interp(x,xs,mz);D[LR,1]=(ty-P[:,1]);D[LR,2]=(tz-P[:,2])*.5
    c=P.mean(0);free=np.zeros(len(v),bool);d=np.linalg.norm((v-c)/[.42,.20,.45],axis=1);free[_bv]=d[_bv]<1;free[LR]=False;D[~free&~np.isin(np.arange(len(v)),LR)]=0
    return v+flow(free,D)*w
G_eye=np.zeros(len(V0));G_eye[np.unique(F[np.isin(G,['helper-l-eye','helper-r-eye'])])]=0
def undereye(v,n=30):
    """one smooth plane from the lower lid to the cheek"""
    m=np.zeros(len(v))
    for s_,sg in(('l',1),('r',-1)):
        c,r=eye(v,s_);x=(v[:,0]-c[0])/r*sg;y=(v[:,1]-c[1])/r;L=np.linalg.norm((v-c)*[1,1,1],axis=1)/r
        m=np.maximum(m,sm((x+1.5)/.4)*(1-sm((x-1.5)/.6))*sm((-.45-y)/.35)*(1-sm((-y-1.45)/.55))*sm((L-1.07)/.10)*(v[:,2]>.7)*sm((v[:,0]*sg-.13)/.06))
    m[~np.isin(np.arange(len(v)),_bv)]=0;return relax(v,m,n,.5)
def slim(v,T_):
    """T_: [height from the eyes, half width] of the face seen from the front"""
    c,r=eye(v,'l');H,Wd=np.array(T_).T;bd=np.isin(np.arange(len(v)),_bv);hh=np.linspace(H[0]-.05,H[-1]+.05,60);y=v[:,1]-c[1];x=np.abs(v[:,0]);ear=(tmask('ears/l-ear-scale-incr','ears/r-ear-scale-incr')>0.02)
    w=np.array([max(.2,x[bd&~ear&(np.abs(y-h)<.05)&(v[:,2]>.15)].max()) for h in hh]);w=np.convolve(np.pad(w,4,'edge'),np.ones(9)/9,'valid');k=np.interp(y,hh[hh<=.30],(np.interp(hh,H,Wd)/w)[hh<=.30]);cur=np.interp(y,hh,w);k=np.minimum(k,1.03)
    lowz=sm((-.50-y)/.35);fade=sm((y+1.45)/.45)*(1-lowz+lowz*sm((v[:,2]-.25)/.55));q=sm((x/cur-.25)/.55);keep=sm((eyedist(v)-1.25)/.9);f=1+(k-1)*q*fade*np.where(x>c[0]+.02,keep,np.minimum(keep+.0,1));o=v.copy();o[bd,0]*=f[bd];return o
def sculpt_mila(t,close=True):
    """a natural head, nudged. Small moves only: every big one makes her look like a doll"""
    v=morph(t);v=bigeye(v,1.13,dz=.004,dy=-.004,ky=1.0,reach=3.0);v=undereye(soften(v,6,.5,.35),18);c,r=eye(v,'l')
    # the upper lid runs out to a slightly lifted corner
    v=ffd(v,[c[0]+r*.98,c[1]+.005,c[2]+r*.35],[.085,.075,.14],lambda d:np.tile([.010,.010,-.004],(len(d),1)))
    v=slim(v,[[-1.05,.283],[-.94,.348],[-.80,.413],[-.62,.481],[-.44,.545],[-.25,.601],[-.05,.635],[.30,.655]])
    v=ffd(v,[.33,c[1]-.33,1.08],[.20,.17,.25],lambda d:np.tile([.0,.0,.012],(len(d),1)))
    # a touch less fullness low in the cheek, and a cleaner edge under the jaw
    v=ffd(v,[.30,c[1]-.70,1.12],[.15,.17,.22],lambda d:np.tile([-.010,.004,-.010],(len(d),1)))
    v=ffd(v,[.26,c[1]-1.14,.72],[.22,.10,.34],lambda d:np.tile([-.010,.026,-.012],(len(d),1)))
    return shut(v) if close else v
def sculpt_dane(t,close=True):
    v=morph(t);v=bigeye(v,1.07,dz=.002,dx=.002,dy=.002,ky=1.0);c,r=eye(v,'l');v=soften(v,4,.45,.25)
    # lids: open and level, with a hard upper line that drops toward the nose
    v=ffd(v,[c[0]+.02,c[1]+r*.66,c[2]+r*.8],[.20,.075,.16],lambda d:np.tile([0,.026,.004],(len(d),1)))
    v=ffd(v,[c[0]+r*.95,c[1],c[2]+r*.3],[.09,.08,.14],lambda d:np.tile([.012,.016,-.006],(len(d),1)))
    v=undereye(v,16)
    # brow bone low and straight over the eyes
    v=ffd(v,[.20,c[1]+.26,1.36],[.22,.10,.22],lambda d:np.tile([0,-.040,.020],(len(d),1)))
    # nose: straight, narrower, a planed tip
    v=ffd(v,[0,c[1]-.42,1.70],[.20,.20,.30],lambda d:np.c_[-.24*d[:,0],0*d[:,0]+.040,-.16*np.clip(d[:,2]+.14,0,1)],sym=False)
    v=ffd(v,[0,c[1]-.68,1.5],[.30,.14,.25],lambda d:np.c_[-.06*d[:,0],0*d[:,0]+.030,0*d[:,0]],sym=False)
    # cheeks planed in under the bone, jaw corner kept wide, strong chin
    v=ffd(v,[.40,c[1]-.52,1.00],[.20,.22,.30],lambda d:np.tile([-.035,0,-.010],(len(d),1)))
    v=ffd(v,[0,c[1]-1.10,1.45],[.22,.16,.25],lambda d:np.c_[.04*d[:,0],0*d[:,0],0*d[:,0]+.022],sym=False)
    return shut(v) if close else v
