# what each body slider does: a whole natural figure sculpted for each end, and the difference from her own
from f3 import *
import s1,f2
from sculpt import _bv
L='armslegs/@-'
BS={'thigh':({L+'upperleg-fat':1.0,L+'upperleg-scale-horiz':.55,L+'upperleg-scale-depth':.55,'measure/measure-thigh-circ':.6},{L+'upperleg-fat':-1.0,L+'upperleg-scale-horiz':-.45,L+'upperleg-scale-depth':-.45,'measure/measure-thigh-circ':-.6}),
 'thw':({L+'upperleg-scale-horiz':1.0},{L+'upperleg-scale-horiz':-.9}),'thd':({L+'upperleg-scale-depth':1.0},{L+'upperleg-scale-depth':-.9}),
 'calf':({L+'lowerleg-fat':1.0,L+'lowerleg-muscle':.45,L+'lowerleg-scale-horiz':.5,L+'lowerleg-scale-depth':.5},{L+'lowerleg-fat':-.9,L+'lowerleg-scale-horiz':-.5,L+'lowerleg-scale-depth':-.5}),
 'caw':({L+'lowerleg-scale-horiz':1.0},{L+'lowerleg-scale-horiz':-.9}),'cad':({L+'lowerleg-scale-depth':1.0},{L+'lowerleg-scale-depth':-.9}),
 'hip':({'hip/hip-scale-horiz':.9,'measure/measure-hips-circ':.55},{'hip/hip-scale-horiz':-.9,'measure/measure-hips-circ':-.5}),
 'rear':({'buttocks/buttocks-volume':1.25,'hip/hip-scale-depth':.35},{'buttocks/buttocks-volume':-1.0,'hip/hip-scale-depth':-.25}),
 'waist':({'measure/measure-waist-circ':1.5,'stomach/stomach-tone':-.5,'torso/torso-scale-horiz':.15},{'measure/measure-waist-circ':-1.0,'torso/torso-scale-horiz':-.15}),
 'tmu':({L+'upperleg-muscle':1.3,L+'upperleg-fat':-.35},{L+'upperleg-muscle':-.8}),'cmu':({L+'lowerleg-muscle':1.4,L+'lowerleg-fat':-.3},{L+'lowerleg-muscle':-.8}),
 'amu':({L+'upperarm-muscle':1.2,L+'lowerarm-muscle':1.0,L+'upperarm-shoulder-muscle':.9,L+'upperarm-fat':-.3},{L+'upperarm-muscle':-.8,L+'upperarm-shoulder-muscle':-.6}),
 'shl':({'torso/torso-vshape':.9,L+'upperarm-shoulder-muscle':.55,'torso/torso-muscle-dorsi':.6},{'torso/torso-vshape':-.7,L+'upperarm-shoulder-muscle':-.5}),
 'wht':({'hip/hip-waist':1.0},{'hip/hip-waist':-1.0}),'tum':({'stomach/stomach-tone':1.1},{'stomach/stomach-tone':-1.0}),
 'arm':({L+'upperarm-fat':1.,L+'lowerarm-fat':.8,L+'upperarm-scale-horiz':.4,L+'upperarm-scale-depth':.4},{L+'upperarm-fat':-1.,L+'lowerarm-fat':-.8,L+'upperarm-scale-horiz':-.35,L+'upperarm-scale-depth':-.35})}
# the realistic shapes: one end only
ME='measure/measure-'
REAL={'rth':{L+'upperleg-fat':.22,L+'upperleg-muscle':.55,ME+'thigh-circ':.35,ME+'knee-circ':.18},
 'rca':{L+'lowerleg-muscle':.42,L+'lowerleg-fat':.10,ME+'calf-circ':.14,ME+'knee-circ':.38,ME+'ankle-circ':.85},
 'rri':{ME+'underbust-circ':.55,'torso/torso-scale-depth':.20,'torso/torso-muscle-dorsi':.25},
 'rar':{L+'upperarm-muscle':.45,L+'lowerarm-muscle':.45,ME+'upperarm-circ':.25,ME+'wrist-circ':.55}}
def figure(add):
    q=dict(s1.MILA)
    for a,w in add.items():
        if a=='hip/hip-waist':q['=hip/hip-waist-'+('up' if w>0 else 'down')]=abs(w)
        else:q[a]=q.get(a,0)+w
    o=s1.MILA;s1.MILA=q;f2.s1.MILA=q
    try:return body('f')[1]
    finally:s1.MILA=o;f2.s1.MILA=o
def own(b):
    """the parts no ready-made shape covers: how high the rear and the bust sit, how far apart, and where the bust is fullest"""
    x,y,z=np.abs(b[:,0]),b[:,1],b[:,2];sg=np.sign(b[:,0]);Z=np.zeros(len(b));bd=np.isin(np.arange(len(b)),_bv)
    re=np.exp(-(((x-.075)/.095)**2+((y-.915)/.105)**2)**1.4)*sm((.005-z)/.06)*bd;br=sm((tmask('breast/female-young-averagemuscle-averageweight-maxcup-averagefirmness')-.05)/.40)*(z>0)*bd
    R={};R['rht']=(np.c_[Z,re*.030,-re*sm((y-.90)/.06)*.010],np.c_[Z,-re*.028,-re*sm((.92-y)/.06)*.010]);R['rwd']=(np.c_[sg*re*sm(x/.06)*.022,Z,Z],np.c_[-sg*re*sm(x/.06)*.018,Z,Z])
    R['bht']=(np.c_[Z,br*.026,br*.003],np.c_[Z,-br*.030,-br*.004]);R['bgp']=(np.c_[sg*br*.016,Z,-br*.002],np.c_[-sg*br*sm((x-.018)/.03)*.010,Z,br*.002])
    R['bfl']=(np.c_[Z,br*sm((y-1.30)/.05)*.006,br*sm((y-1.29)/.06)*.020],np.c_[Z,-br*sm((1.34-y)/.05)*.008,br*sm((1.33-y)/.05)*.012-br*sm((y-1.33)/.05)*.010]);return R
def classic(P,F):
    """the legs from build 102, as a change from hers: every point is carried onto the old leg, then the change is smoothed so none of the old flat spots come along"""
    from scipy.spatial import cKDTree;import scipy.sparse as sp
    o=np.load('leg102.npz');q,qn=o['p'].astype(float),o['n'].astype(float);T=cKDTree(q);s=np.where(P[:,0]<0,-1.,1.);p=P*np.c_[s,s*0+1,s*0+1];u=(p[:,1]>.13)&(p[:,1]<.97)&(p[:,0]<.24);I=np.where(u)[0];x=p[I].copy();N=mh.normals(P,F)*np.c_[s,s*0+1,s*0+1];N=N[I]
    for _ in range(4):
        d,j=T.query(x,k=24);w=np.exp(-(d/.007)**2)*(np.einsum('ij,ikj->ik',N,qn[j])>.25)+1e-9;w/=w.sum(1,keepdims=True);nn=(qn[j]*w[...,None]).sum(1);nn/=np.linalg.norm(nn,axis=1,keepdims=True)+1e-9;h=(np.einsum('ikj,ij->ik',q[j]-x[:,None],nn)*w).sum(1);x+=nn*np.clip(h,-.03,.03)[:,None]
    D=np.zeros_like(P);D[I]=x-p[I];e=np.r_[F[:,[0,1]],F[:,[1,2]],F[:,[2,3]],F[:,[3,0]]] if F.shape[1]==4 else np.r_[F[:,[0,1]],F[:,[1,2]],F[:,[2,0]]];A=sp.coo_matrix((np.ones(len(e)*2),(np.r_[e[:,0],e[:,1]],np.r_[e[:,1],e[:,0]])),(len(P),)*2).tocsr();A.data[:]=1;A=sp.diags(1/np.maximum(np.asarray(A.sum(1)).ravel(),1))@A
    y=P[:,1];D*=(sm((.965-y)/.05)*sm((y-.14)/.03))[:,None]
    for _ in range(30):D=.5*D+.5*(A@D)
    D[:,0]*=s;up=sm((y-.455)/.10);top=sm((.930-y)/.115);front=sm((P[:,2]+.01)/.05);top=top*front+(1-front)*sm((.860-y)/.10);low=sm((y-.165)/.085)
    return{'oth':D*(up*top)[:,None],'ocf':D*((1-up)*low)[:,None]}
H=.0125
def grid(P,D):
    """the change as a box of numbers in the space round her, so clothes and skin move by the same amounts"""
    from scipy.spatial import cKDTree;from scipy.ndimage import gaussian_filter
    m=P[:,0]>-.004;P=P[m];D=D[m];a=np.linalg.norm(D,axis=1);k=a>.0002;lo=np.floor((P[k].min(0)-.05)/H)*H;hi=P[k].max(0)+.05;lo[0]=0;n=np.ceil((hi-lo)/H).astype(int)+1
    g=np.stack(np.meshgrid(*[lo[i]+np.arange(n[i])*H for i in range(3)],indexing='ij'),-1).reshape(-1,3);d,i=cKDTree(P).query(g,k=8);w=1/(d+.004)**3;w/=w.sum(1,keepdims=True);v=(D[i]*w[:,:,None]).sum(1);v[:,0]=np.where(g[:,0]<.001,0,v[:,0]);v=v.reshape(*n,3)
    v=np.stack([gaussian_filter(v[...,j],.55,mode='nearest') for j in range(3)],-1);return lo,n,v
if __name__=='__main__':
    import io,contextlib,base64
    with contextlib.redirect_stdout(io.StringIO()):
        b=figure({});R={k:(figure(p)-b,figure(n)-b) for k,(p,n) in BS.items()};RE={k:figure(v)-b for k,v in REAL.items()}
    R.update(own(b));P,_=mh.catmull(b,BODY);out={};ub=np.unique(_);OLD=classic(P,_);OLD.update({k:mh.catmull(b+d,BODY)[0]-P for k,d in RE.items()})
    for k,v in R.items():
        o=[]
        for d in v:
            D=mh.catmull(b+d,BODY)[0]-P;lo,n,g=grid(P[ub],D[ub]);s=float(np.abs(g).max());o.append(dict(lo=[round(float(x),4) for x in lo],n=[int(x) for x in n],s=s,d=base64.b64encode(np.round(g/s*32767).astype('<i2').tobytes()).decode()))
        out[k]=o
    for k,D in OLD.items():
        lo,n,g=grid(P[ub],D[ub]);s=float(np.abs(g).max());e=dict(lo=[round(float(x),4) for x in lo],n=[int(x) for x in n],s=s,d=base64.b64encode(np.round(g/s*32767).astype('<i2').tobytes()).decode());out[k]=[e,dict(lo=[0,0,0],n=[2,2,2],s=0.,d=base64.b64encode(np.zeros(24,'<i2').tobytes()).decode())]
    pickle.dump(out,open('/tmp/bodyshapes.pkl','wb'));pickle.dump((list(R),b,R),open('/tmp/shapes_f.pkl','wb'));print({k:[round(x['s']*100,1) for x in v] for k,v in out.items()},'MB',sum(len(x['d']) for v in out.values() for x in v)/1e6)
