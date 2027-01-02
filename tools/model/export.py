# packs both wrestlers for the game: js/models.js
from hands import *
import uv as U,base64,sys,hashlib
U_='expression/units/caucasian/'
CH={'jaw':{U_+'mouth-open':.85},'blink':{U_+'eye-left-closure':1,U_+'eye-right-closure':1},'squint':{U_+'eye-left-slit':.75,U_+'eye-right-slit':.75},
 'smile':{U_+'mouth-corner-puller':.85},'wide':{U_+'mouth-retraction':.55,U_+'mouth-upward-retraction':.35,U_+'mouth-parling':.75,U_+'mouth-depression-retraction':.25},
 'binner':{U_+'eyebrows-left-inner-up':1,U_+'eyebrows-right-inner-up':1},'bdown':{U_+'eyebrows-left-down':.9,U_+'eyebrows-right-down':.9,U_+'nose-compression':.45},'bup':{U_+'eyebrows-left-up':.8,U_+'eyebrows-right-up':.8}}
from uv import ishead,rise
# face sliders: what each end of a slider does to the sculpt (strength at the very end of the track)
N_='nose/nose-';E_='eyes/@-eye-'
FS={'lip':{'mouth/mouth-upperlip-volume':.95,'mouth/mouth-lowerlip-volume':1.05,'mouth/mouth-upperlip-height':.75,'mouth/mouth-lowerlip-height':.75},'mwd':{'mouth/mouth-scale-horiz':.85},'cup':{'mouth/mouth-cupidsbow':.9,'mouth/mouth-angles':.35},
 'nwd':{N_+'scale-horiz':.55,N_+'width3':.5,N_+'width2':.3,N_+'nostrils-width':.4,N_+'flaring':.3},'nln':{N_+'scale-vert':.60,N_+'scale-depth':.35},'nbr':{N_+'hump':.75,N_+'curve~':.0},'ntp':{N_+'base':.75,N_+'point~':.0},
 'til':{E_+'corner2':1.,E_+'corner1':-.35},'opn':{E_+'height2':.8,E_+'height1':.3,E_+'height3':.3},'esz':{E_+'scale':.85},'esp':{E_+'trans-x':.55},
 'chk':{'cheek/@-cheek-volume':.95,'cheek/@-cheek-inner':.45,'head/head-fat':.35},'cbn':{'cheek/@-cheek-bones':.9},'jaw':{'chin/chin-width':.9,'chin/chin-bones':.55,'head/head-fat':.25},'chn':{'chin/chin-height':.65,'chin/chin-prominent':.5}}
def lin(UVc):
    """linear subdivision of per-corner values, in the face order catmull uses"""
    c=UVc.mean(1,keepdims=True)[:,0];e=(UVc+np.roll(UVc,-1,1))/2
    return np.stack([np.stack([UVc[:,i],e[:,i],c,e[:,i-1]],1) for i in range(4)],1).reshape(-1,4,UVc.shape[2])
BLOB=bytearray()
def b64(a):
    while len(BLOB)%8:BLOB.append(0)
    o=len(BLOB);BLOB.extend(a.tobytes());return[o,len(BLOB)-o]
# skin pieces share one fine grid, so that the points where two of them meet land on exactly the same spot
SKIN=(np.array([-1.,-.1,-.3]),np.array([1.,1.9,.3]))
def q16(P,box=None):
    lo,hi=box or (P.min(0),P.max(0));return dict(lo=[round(float(x),6) for x in lo],s=[float(x)/65535 for x in np.maximum(hi-lo,1e-9)],d=b64(np.round((P-lo)/np.maximum(hi-lo,1e-9)*65535).astype('<u2')))
def n8(N):return b64(np.round(np.clip(N,-1,1)*32767).astype('<i2'))
def compact(F,*A):
    i,inv=np.unique(F,return_inverse=True);return inv.reshape(F.shape),[a[i] for a in A],i
def part(F,P,N):
    f,(p,n),i=compact(F,P,N);t=mh.tris(f);return dict(n=len(p),p=q16(p,SKIN),nr=n8(n),i=b64(t.astype('<u4'))),i
def adj_nearest(P,Q):
    from scipy.spatial import cKDTree;return cKDTree(P).query(Q)
def sdfgrid(P,F,lo,hi,s):
    """signed distance to a closed-ish mesh on a grid (x >= 0 half)"""
    from scipy.spatial import cKDTree
    t=mh.tris(F);a,b,c=P[t[:,0]],P[t[:,1]],P[t[:,2]];S=[];NS=[];n=np.cross(b-a,c-a);ar=np.linalg.norm(n,axis=1);n/=np.maximum(ar,1e-12)[:,None];rng=np.random.default_rng(1)
    k=np.maximum(1,(ar/2/(.0011**2)).astype(int));r=np.repeat(np.arange(len(t)),k);u_=rng.random((len(r),2));u_=np.where(u_.sum(1,keepdims=True)>1,1-u_,u_);S=a[r]+(b-a)[r]*u_[:,:1]+(c-a)[r]*u_[:,1:];T_=cKDTree(S);vn=mh.normals(P,F)
    ax=[np.arange(l,h+s/2,s) for l,h in zip(lo,hi)];g=np.stack(np.meshgrid(*ax,indexing='ij'),-1).reshape(-1,3);d,i=T_.query(g,k=6);m=n[r[i]];sg=(((g[:,None]-S[i])*m).sum(2)).mean(1);return ax,np.where(sg<0,-d[:,0],d[:,0]).reshape(len(ax[0]),len(ax[1]),len(ax[2]))
def strand(roots,dirs,L,W,seg,side,curve,col):
    """flat tapering hairs. returns vertices (n*(seg+1)*2), faces"""
    V=[];Fc=[]
    for r,d,l,w,s,c in zip(roots,dirs,L,W,side,curve):
        b=len(V)
        for j in range(seg+1):
            t=j/seg;p=r+d*l*t+c*l*t*t;ww=w*(1-t)**.75*.5+.00002;V+= [p-s*ww,p+s*ww]
        for j in range(seg):k=b+j*2;Fc.append([k,k+1,k+3,k+2])
    return np.array(V),np.array(Fc)
def build(who):
    f=who=='f';v,u,h,wt=pickle.load(open(f'/tmp/fit_{who}.pkl','rb'));X=pickle.load(open(f'/tmp/ext_{who}.pkl','rb'));hs,ho=h;gr=Grid('kovac' if f else 'voss')
    bf=np.where(G=='body')[0];cb=u[F[bf]].mean(1);J=gr.J;S=J[B['uaL']];at=(np.abs(cb[:,0])-S[0])*ARMD[0]+(cb[:,1]-S[1])*ARMD[1]
    isH=ishead(cb);co=X['open'][F[bf]].mean(1);at=(np.abs(co[:,0])-S[0])*ARMD[0]+(co[:,1]-S[1])*ARMD[1];isHa=(np.abs(co[:,0])>.25)&(co[:,1]>.8)&(at>.495);isF=cb[:,1]<.21;isB=~(isH|isHa|isF)
    body=X['open'].copy();feet={k:X[k] for k in X if k in('flat','arch')}
    out={}
    from anatomy import anatomy
    V0,F0=mh.catmull(body,F[bf]);AD=anatomy(V0,mh.normals(V0,F0),f)
    def sub(P):V2,F2=mh.catmull(P,F[bf]);return V2+AD,F2
    def whole(P):V2,F2=sub(P);return V2,F2,mh.normals(V2,F2)
    fx=lambda m:np.repeat(m,4)
    VB,F2,NB=whole(body);VB=VB;out['body'],_=part(F2[fx(isB)],VB,NB);out['handO'],_=part(F2[fx(isHa)],VB,NB)
    Vf,_,Nf=whole(X['fist']);out['handF'],_=part(F2[fx(isHa)],Vf,Nf)
    for k in feet:
        P=feet[k].copy();q_=sm((body[:,1]-.128)/.024)[:,None];P=P*(1-q_)+body*q_;V3,_,N3=whole(P);e=part(F2[fx(isF)],V3,N3);out['foot'+k[0].upper()]=e[0]
        if f: # distance to the bare leg and foot, so shoes and straps are built around the skin itself
            lg=(cb[:,0]>0)&(cb[:,1]<.88)&(cb[:,0]<.30)&~isHa;lo_=[.02,-.072,-.124];_,g=sdfgrid(V3,F2[fx(lg)],lo_,[.204,.80,.172],.004);out['leg'+k[0].upper()]=dict(lo=lo_,s=.004,n=list(g.shape),d=b64(np.round(np.clip(g,-.06,.06)/.06*32767).astype('<i2')))
    # head, with texture coordinates and expressions
    hd=np.where(isH)[0];uvc,_=U.layout(bf[hd]);uv2=lin(uvc);Fh=F2[fx(isH)];cor=np.c_[Fh.reshape(-1),np.round(uv2.reshape(-1,2)*65535).astype(int)];uq,inv=np.unique(cor,axis=0,return_inverse=True);Fq=inv.reshape(-1,4);vi=uq[:,0]
    P=VB[vi];N=NB[vi];t=mh.tris(Fq)
    import s1
    base=dict(s1.MILA if f else s1.DANE);fn=sculpt_mila if f else sculpt_dane;nm,W=weights(len(v));neck=side_mask(v,['neck01','neck02','spine','shoulder','clavicle']);hw_=np.clip(1-neck*1.0,0,1)*sm((body[:,1]-1.572-rise(body[:,0]))/.014)
    M=[];MN=[];v0=fn(base,False);NB0=mh.normals(VB,F2);full={}
    for c,T_ in CH.items():
        q=dict(base)
        for a,w in T_.items():q['='+a]=q.get('='+a,0)+w
        D=(fn(q,False)-v0)*hs*hw_[:,None]
        if c=='blink':
            # the lids close all the way over the ball
            pass
        full[c]=D;V4,_=sub(body+D);N4=mh.normals(V4,F2);still=np.isin(vi,np.unique(F2[fx(isB)]))[:,None];M.append(np.where(still,0,(V4-VB)[vi]));MN.append(np.where(still,0,(N4-NB)[vi]))
    out['head']=dict(n=len(vi),p=q16(P,SKIN),nr=n8(N),i=b64(t.astype('<u4')),uv=b64((uq[:,1:]).astype('<u2')))
    eyes=[]
    for s in'lr':c,r=eye(v,s);eyes.append([*(c*hs+ho).tolist(),float(r*hs)])
    out['eyes']=eyes
    aux=dict(v=v,hs=hs,ho=ho,body=body,VB=VB,F2=F2,NB=NB,full=full,sub=sub,hd=hd,isH=isH,vi=vi,Fq=Fq,uq=uq,P=P,N=N,eyes=eyes,f=f)
    # the same, for the face sliders, kept apart from the expressions
    v1=fn(base,True);FD=[];FN=[]
    ET=[]
    for c,t_ in FS.items():
        for s_ in(1,-1):
            q=dict(base)
            for a,w in t_.items():
                if a.endswith('~') or not w:continue
                if a.endswith('trans-x'):q['='+a[:-1]+('out' if s_>0 else 'in')]=w
                else:q[a]=q.get(a,0)+w*s_
            vq=fn(q,True);D=(vq-v1)*hs*hw_[:,None];c1,r1=eye(vq,'l');c0,r0=eye(v1,'l');ET.append([float(x) for x in (*((c1-c0)*hs),(r1-r0)*hs)]);full['~'+c+('+' if s_>0 else '-')]=D;V4,_=sub(body+D);N4=mh.normals(V4,F2);still=np.isin(vi,np.unique(F2[fx(isB)]))[:,None];FD.append(np.where(still,0,(V4-VB)[vi]));FN.append(np.where(still,0,(N4-NB)[vi]))
    nx=len(M);hairs(out,aux,M+FD,MN+FN)
    mo=out['morph'];D_=mo.pop('_D');N_=mo.pop('_N');sc=np.abs(D_[nx:]).max((1,2));out['face']=dict(eye=ET,k=list(FS),n=D_.shape[1],h=len(vi),s=[float(x) for x in sc],d=b64(np.round(D_[nx:]/sc[:,None,None]*127).astype('i1')),dn=b64(np.round(np.clip(N_[nx:,:len(vi)]/2,-1,1)*127).astype('i1')));print('face sliders mm',(sc*1000).round(1))
    if f: # distance to her whole figure, so skirts, loose tops and hair hang off the body that is really there
        lo_=[0,.40,-.204];cm=(cb[:,1]>.36)&(cb[:,1]<1.62)&(np.abs(cb[:,0])<.36);_,g=sdfgrid(VB,F2[fx(cm)],lo_,[.30,1.576,.204],.006);out['figure']=dict(lo=lo_,s=.006,n=list(g.shape),d=b64(np.round(np.clip(g,-.06,.06)/.06*32767).astype('<i2')))
    ax,g=sdfgrid(VB,F2[fx((cb[:,1]>1.45)&(np.abs(cb[:,0])<.14))],[0,1.515,-.132],[.108,1.843,.132],.004);out['sdf']=dict(lo=[0,1.515,-.132],s=.004,n=list(g.shape),d=b64(np.round(np.clip(g,-.06,.06)/.06*32767).astype('<i2')))
    pickle.dump({k:aux[k] for k in('v','hs','ho','VB','F2','NB','vi','Fq','uq','P','N','eyes','hd','body')},open(f'/tmp/head_{who}.pkl','wb'))
    return out
def hairs(out,a,M,MN):
    """teeth, lashes and brow hairs, each tied to the skin under it so they follow every expression"""
    f=a['f'];VB,F2,NB,full,v,hs,ho=a['VB'],a['F2'],a['NB'],a['full'],a['v'],a['hs'],a['ho'];rng=np.random.default_rng(5);sub=a['sub'];body_=a['body']
    ch=list(CH)+[k for k in full if k[0]=='~'];parts=[(a['P'],a['N'],np.stack(M),np.stack(MN))]
    # one table for all: morph rows cover head vertices first, then lashes, brows, teeth
    from scipy.spatial import cKDTree
    front=np.where((a['P'][:,2]>.02)&(a['P'][:,1]>1.58))[0];kd=cKDTree(a['P'][front]);rows=[len(a['P'])]
    def add(name,V,Fc,N,D,DN):
        t=mh.tris(Fc);out[name]=dict(n=len(V),p=q16(V),nr=n8(N),i=b64(t.astype('<u4')))
        if name[:4] in('brow','stac'): # each hair goes with the skin it grows from: one row of the table for the whole hair
            w=8;root=(V.reshape(-1,w,3)[:,:2].mean(1));_,q=kd.query(root);out[name]['row']=b64(np.repeat(front[q],w).astype('<u4'))
        else:out[name]['at']=rows[0];rows[0]+=len(V);parts.append((V,N,D,DN))
    a['V4']={c:sub(body_+full[c])[0] for c in ch};a['N4']={c:mh.normals(a['V4'][c],F2) for c in ch}
    teeth(add,a,ch)
    for i,st in enumerate(LASH[f]):lash(add,a,np.random.default_rng(5+i),ch,'lash'+(str(i) if i else ''),st)
    for i,st in enumerate(BROWS[f]):BROW[f]=st;brow(add,a,np.random.default_rng(15+i),ch,'brow'+(str(i) if i else ''))
    if not f:stache(add,a,rng,ch)
    D=np.concatenate([p[2] for p in parts],1);DN=np.concatenate([p[3] for p in parts],1);nx=len(CH);m_=np.abs(D[:nx]).max();out['morph']=dict(n=D.shape[1],c=nx,s=float(m_),d=b64(np.round(D[:nx]/m_*32767).astype('<i2')),dn=b64(np.round(np.clip(DN[:nx]/2,-1,1)*32767).astype('<i2')),_D=D,_N=DN)
    print('morph points',D.shape,'max move mm',np.abs(D).max()*1000)
def lidline(a,s,up):
    """the edge of a lid on the finished skin, inner corner to outer: points on the ball-side rim"""
    c=np.array(a['eyes'][0 if s>0 else 1][:3]);r=a['eyes'][0][3];return c,r
# lash styles: how many above and below, length (base, extra toward the outer corner), width, curl, how far they fan out, clumps
LASH={True:[dict(n=(170,70),l=(.0042,.0052),lo=.85,w=.00036,cv=1.0,fan=.95,g=26),dict(n=(230,90),l=(.0026,.0030),lo=.55,w=.00024,cv=.9,fan=.80,g=40),dict(n=(130,50),l=(.0036,.0060),lo=.7,w=.00030,cv=.8,fan=1.25,g=15),dict(n=(300,120),l=(.0056,.0064),lo=1.15,w=.00044,cv=1.25,fan=1.05,g=22)],
 False:[dict(n=(110,60),l=None,lo=.8,w=.00034,cv=.5,fan=.95,g=26)]}
def lash(add,a,rng,ch,name='lash',S=None):
    f=a['f'];VB,F2,NB,sub,body,full=a['VB'],a['F2'],a['NB'],a['sub'],a['body'],a['full']
    # rim: seam between the face island and the eye-socket island of the texture layout
    bf=np.where(G=='body')[0];hdf=bf[a['hd']];uvc,sl_=U.layout(hdf);V=[];Fa=[];N=[];Dd=[];base=0
    for side,key in((1,'eyeR'),(-1,'eyeL')):
        m=sl_[key];c=np.array(a['eyes'][0 if side>0 else 1][:3]);r=a['eyes'][0][3]
        A=set(np.unique(F[hdf[m]]));Bb=set(np.unique(F[hdf[~m]]));ring=A&Bb;seen=set(ring);fo=F[hdf[~m]]
        for _ in range(3):nx=set(np.unique(fo[np.isin(fo,list(ring)).any(1)]))-seen;seen|=nx;ring=nx
        rim=np.array(sorted(ring));P=body[rim];
        an=np.arctan2(P[:,1]-c[1],(P[:,0]-c[0])*side);o=np.argsort(an);rim=rim[o];P=P[o];n=len(rim)
        # corners: farthest in and out
        xs=(P[:,0]-c[0])*side;io=np.argmax(xs);ii=np.argmin(xs);L=np.roll(np.arange(n),-io);k=np.where(L==ii)[0][0];up=L[:k+1];dn=np.r_[L[k:],L[0]]
        mid=lambda I:P[I][:,1].mean();
        if mid(up)<mid(dn):up,dn=dn[::-1],up[::-1]
        if (P[up[0],0]-c[0])*side>(P[up[-1],0]-c[0])*side:up=up[::-1] # inner -> outer
        if (P[dn[0],0]-c[0])*side>(P[dn[-1],0]-c[0])*side:dn=dn[::-1]
        def curve_(I,Q):
            q=Q[rim[I]];s_=np.r_[0,np.cumsum(np.linalg.norm(np.diff(q,axis=0),axis=1))];return lambda t:np.stack([np.interp(t*s_[-1],s_,q[:,i]) for i in range(3)],1)
        for I,cnt,isup in((up,S['n'][0],True),(dn,S['n'][1],False)):
            t=np.sort(rng.random(cnt))**(.85 if isup else 1);t=.04+.95*t;cl=rng.normal(0,.006,cnt)
            # clumped in little groups, as real lashes are
            gn=S['g'] if isup else 18;g=np.round(t*gn)/gn;t2=np.clip(t+(g-t)*.35,0,1)
            def frames(Q):
                q=curve_(I,Q)(t2);e=1e-2;tan=curve_(I,Q)(np.clip(t2+e,0,1))-curve_(I,Q)(np.clip(t2-e,0,1));tan/=np.linalg.norm(tan,axis=1,keepdims=True);o_=q-c;o_/=np.linalg.norm(o_,axis=1,keepdims=True);o_-=tan*(o_*tan).sum(1,keepdims=True);o_/=np.linalg.norm(o_,axis=1,keepdims=True);nn=np.cross(tan,o_)*side;nn*=np.sign(nn[:,1:2].mean())*(1 if isup else -1);return q,tan,o_,nn
            q,tan,o_,nn=frames(body);tip=np.clip(g+(.0),0,1)
            l=(S['l'][0]+S['l'][1]*np.sin(np.clip(t,0,1)**1.5*np.pi*.80)) if (f and isup) else (.0030+.0018*np.sin(t*np.pi)) if isup else (.0020+.0018*np.sin(t**1.3*np.pi*.9))*S['lo']
            l=l*(.72+.4*rng.random(cnt));w=S['w']*(1 if isup else .5)*np.ones(cnt);fan=(t-.42)*(S['fan'] if isup else .6)+rng.normal(0,.05,cnt)+(g-t)*3.5;lift=(.30 if isup else .35)+rng.normal(0,.05,cnt);cv=S['cv'] if isup else .25
            def shape(fr):
                q,tan,o_,nn=fr;d=o_+tan*fan[:,None]+nn*(lift-(.35 if isup else 0))[:,None];d/=np.linalg.norm(d,axis=1,keepdims=True);sd=np.cross(d,nn);sd/=np.linalg.norm(sd,axis=1,keepdims=True);return strand(q-o_*.0004,d,l,w,5,sd,nn*cv*.75,None)
            Vs,Fs=shape((q,tan,o_,nn));V.append(Vs);Fa.append(Fs+base);base+=len(Vs);N.append(np.repeat(nn*.5+o_,12,0))
            Dd.append([ (shape(frames(body+full[cn]))[0]-Vs) for cn in ch])
    V=np.concatenate(V);N=np.concatenate(N);N/=np.linalg.norm(N,axis=1,keepdims=True);D=np.stack([np.concatenate([d[i] for d in Dd]) for i in range(len(ch))]);add(name,V,np.concatenate(Fa),N,D,np.zeros_like(D));print('lash points',len(V))
# brow styles: the first is hers
BROWS={True:[dict(x0=.0120,x1=.0462,y=.0168,arch=.0056,at=.64,tail=.0004,th=.0040,n=820,l=.0058,w=.00028),dict(x0=.0120,x1=.0448,y=.0158,arch=.0040,at=.62,tail=.0006,th=.0044,n=820,l=.0052,w=.00019),dict(x0=.0118,x1=.0462,y=.0160,arch=.0018,at=.60,tail=.0000,th=.0046,n=820,l=.0054,w=.00026),dict(x0=.0112,x1=.0468,y=.0162,arch=.0052,at=.66,tail=.0010,th=.0066,n=1100,l=.0064,w=.00032),dict(x0=.0126,x1=.0458,y=.0178,arch=.0066,at=.62,tail=-.0006,th=.0026,n=520,l=.0046,w=.00022)],
 False:[dict(x0=.0115,x1=.0520,y=.0068,arch=.0070,at=.80,tail=.0036,th=.0070,n=900,l=.0074,w=.00038)]}
BROW={k:v[0] for k,v in BROWS.items()}
def browline(f,eyes,t):
    b=BROW[f];c=eyes[0];x=b['x0']+(b['x1']-b['x0'])*t;k=b['at'];y=np.where(t<k,np.sin(np.clip(t/k,0,1)*np.pi/2)*b['arch'],b['arch']+(b['tail']-b['arch'])*np.clip((t-k)/(1-k),0,1)**1.6);return x,c[1]+b['y']+y,b['th']*np.minimum(1,.55+t*2.2)*np.where(t<.45,1,1-.80*np.clip((t-.45)/.55,0,1)**1.2)
def brow(add,a,rng,ch,name='brow'):
    from scipy.spatial import cKDTree
    f=a['f'];VB,F2,NB,sub,body,full=a['VB'],a['F2'],a['NB'],a['sub'],a['body'],a['full'];b=BROW[f];n=b['n'];fm=(VB[:,2]>.03)&(VB[:,1]>1.66)&(VB[:,1]<1.76);I=np.where(fm)[0]
    V=[];Fa=[];N=[];Dd=[];base=0;t3=mh.tris(F2);cen=VB[t3].mean(1);ok=(cen[:,2]>.035)&(cen[:,1]>1.69)&(cen[:,1]<1.745);t3=t3[ok]
    for side in(1,-1):
        t=rng.random(n)**.92;x,y,th=browline(f,a['eyes'],t);s=(rng.random(n)-.5);P0=np.c_[x*side,y+s*th,np.full(n,.2)]
        # shoot back onto the skin
        A,Bq,C=VB[t3[:,0]],VB[t3[:,1]],VB[t3[:,2]];hit=np.full(n,-1);bc=np.zeros((n,3))
        for i in range(n):
            d1=Bq[:,:2]-A[:,:2];d2=C[:,:2]-A[:,:2];e=P0[i,:2]-A[:,:2];det=d1[:,0]*d2[:,1]-d1[:,1]*d2[:,0];det=np.where(np.abs(det)<1e-14,1e-14,det);u_=(e[:,0]*d2[:,1]-e[:,1]*d2[:,0])/det;w_=(d1[:,0]*e[:,1]-d1[:,1]*e[:,0])/det;m=(u_>=-1e-6)&(w_>=-1e-6)&(u_+w_<=1+1e-6);k=np.where(m)[0]
            if len(k):z=(1-u_[k]-w_[k])*A[k,2]+u_[k]*Bq[k,2]+w_[k]*C[k,2];j=k[np.argmax(z)];hit[i]=j;bc[i]=[1-u_[j]-w_[j],u_[j],w_[j]]
        g=hit>=0;T3=t3[hit[g]];bc=bc[g];tt=t[g];ss=s[g];m_=g.sum();r1=rng.normal(0,1,(m_,3))
        # inner hairs stand up, outer ones lie along the brow
        a_=np.interp(tt,[0,.15,.35,1],[1.25,.85,.42,-.10])+r1[:,0]*.10-ss*.55*np.interp(tt,[0,.3],[.4,1]);L=b['l']*(.7+.35*rng.random(m_))*np.interp(tt,[0,.2,1],[.95,1,.62]);Wd=np.full(m_,b['w'])*(.8+.4*rng.random(m_))
        def shape(VV,NN):
            q=(VV[T3]*bc[:,:,None]).sum(1);nn=(NN[T3]*bc[:,:,None]).sum(1);nn/=np.linalg.norm(nn,axis=1,keepdims=True);d=np.c_[np.cos(a_)*side,np.sin(a_),np.zeros(m_)];d-=nn*(d*nn).sum(1,keepdims=True);d/=np.linalg.norm(d,axis=1,keepdims=True);sd=np.cross(d,nn);d2=d+nn*(.20+.25*tt)[:,None];return strand(q-nn*.0002,d2,L,Wd,3,sd,-nn*.16+np.array([0,-.10,0])*np.interp(tt,[0,.5],[0,1])[:,None],None),nn
        (Vs,Fs),nn=shape(VB,NB);V.append(Vs);Fa.append(Fs+base);base+=len(Vs);N.append(np.repeat(nn,8,0));dd=[]
        for cn in ch:dd.append(shape(a['V4'][cn],a['N4'][cn])[0][0]-Vs)
        Dd.append(dd)
    V=np.concatenate(V);D=np.stack([np.concatenate([d[i] for d in Dd]) for i in range(len(ch))]);add(name,V,np.concatenate(Fa),np.concatenate(N),D,np.zeros_like(D));print('brow points',len(V))
def grown(a,ch,T3,bc,ang,L,Wd,side,lift,droop,seg=3):
    """short hairs growing out of given spots on the skin. ang = direction across the face, droop = how much each bends down"""
    VB,F2,NB,sub,body,full=a['VB'],a['F2'],a['NB'],a['sub'],a['body'],a['full']
    def shape(VV,NN):
        q=(VV[T3]*bc[:,:,None]).sum(1);nn=(NN[T3]*bc[:,:,None]).sum(1);nn/=np.linalg.norm(nn,axis=1,keepdims=True);d=np.c_[np.cos(ang)*side,np.sin(ang),np.zeros(len(ang))];d-=nn*(d*nn).sum(1,keepdims=True);d/=np.linalg.norm(d,axis=1,keepdims=True);sd=np.cross(d,nn);d2=d+nn*lift
        return strand(q-nn*.0002,d2,L,Wd,seg,sd,-nn*lift*.8+np.array([0,-1.,0])*droop[:,None],None),nn
    (Vs,Fs),nn=shape(VB,NB);dd=[]
    for cn in ch:dd.append(shape(a['V4'][cn],a['N4'][cn])[0][0]-Vs)
    return Vs,Fs,np.repeat(nn,(seg+1)*2,0),dd
def onface(a,x,y,lo,hi):
    """the spot on the front of the face at (x,y): which triangle, and where in it"""
    VB=a['VB'];t3=mh.tris(a['F2']);cen=VB[t3].mean(1);t3=t3[(cen[:,2]>.035)&(cen[:,1]>lo)&(cen[:,1]<hi)];A,Bq,C=VB[t3[:,0]],VB[t3[:,1]],VB[t3[:,2]];n=len(x);hit=np.full(n,-1);bc=np.zeros((n,3))
    d1=Bq[:,:2]-A[:,:2];d2=C[:,:2]-A[:,:2];det=d1[:,0]*d2[:,1]-d1[:,1]*d2[:,0];det=np.where(np.abs(det)<1e-14,1e-14,det)
    for i in range(n):
        e=np.array([x[i],y[i]])-A[:,:2];u_=(e[:,0]*d2[:,1]-e[:,1]*d2[:,0])/det;w_=(d1[:,0]*e[:,1]-d1[:,1]*e[:,0])/det;k=np.where((u_>=-1e-6)&(w_>=-1e-6)&(u_+w_<=1+1e-6))[0]
        if len(k):z=(1-u_[k]-w_[k])*A[k,2]+u_[k]*Bq[k,2]+w_[k]*C[k,2];j=k[np.argmax(z)];hit[i]=j;bc[i]=[1-u_[j]-w_[j],u_[j],w_[j]]
    g=hit>=0;return t3[hit[g]],bc[g],g
def stache(add,a,rng,ch):
    V=[];Fa=[];N=[];Dd=[];base=0
    for side in(1,-1):
        n=950;t=rng.random(n)**.85;s=rng.random(n);x=.0006+.0300*t;top=np.interp(t,[0,.2,.45,.75,1],[1.6535,1.6560,1.6548,1.6490,1.6400]);bot=np.interp(t,[0,.2,.45,.75,1],[1.6497,1.6505,1.6482,1.6415,1.6290]);y=bot+(top-bot)*s
        T3,bc,g=onface(a,x*side,y,1.60,1.68);tt=t[g];m=g.sum();ang=np.interp(tt,[0,.2,.6,1],[-1.30,-1.02,-.80,-1.25])+rng.normal(0,.13,m);L=np.interp(tt,[0,.3,1],[.0050,.0068,.0072])*(.7+.5*rng.random(m));W=.00050*(.8+.4*rng.random(m))
        Vs,Fs,nn,dd=grown(a,ch,T3,bc,ang,L,W,side,.30,.0+.0004*np.ones(m)*0+.10*rng.random(m));V.append(Vs);Fa.append(Fs+base);base+=len(Vs);N.append(nn);Dd.append(dd)
    V=np.concatenate(V);D=np.stack([np.concatenate([d[i] for d in Dd]) for i in range(len(ch))]);add('stache',V,np.concatenate(Fa),np.concatenate(N),D,np.zeros_like(D));print('moustache points',len(V))
def teeth(add,a,ch):
    f=a['f'];v,hs,ho=a['v'],a['hs'],a['ho'];V=[];Fa=[];D=[];base=0
    for g,low in(('helper-upper-teeth',0),('helper-lower-teeth',1)):
        Fg=F[G==g];fl,(p,),i=compact(Fg,v*hs+ho);p2,f2=mh.catmull(p,fl);V.append(p2);Fa.append(f2+base);base+=len(p2);d=[]
        for cn in ch:d.append(mh.catmull(a['full'][cn][i],fl)[0])
        D.append(d)
    V=np.concatenate(V);Fc=np.concatenate(Fa);D=np.stack([np.concatenate([d[i] for d in D]) for i in range(len(ch))]);N=mh.normals(V,Fc);add('teeth',V,Fc,N,D,np.zeros_like(D))
if __name__=='__main__':
    R={}
    for who in'fm':R[who]=build(who);print(who,{k:R[who][k]['n'] for k in R[who] if isinstance(R[who][k],dict) and 'n' in R[who][k]})
    SH=pickle.load(open('/tmp/bodyshapes.pkl','rb'))
    for v in SH.values():
        for x in v:x['d']=b64(np.frombuffer(base64.b64decode(x['d']),'<i2'))
    R['f']['shapes']=dict(h=.0125,c=SH)
    import gzip
    head=json.dumps(R,separators=(',',':')).encode();head+=b' '*(-(len(head)+8)%8);raw=len(head).to_bytes(8,'little')+head+bytes(BLOB);z=gzip.compress(raw,9)
    open('/home/claude/cinch-rumble/app/src/main/assets/js/models.js','w').write("'use strict';\n// The wrestlers' skin: shaped from the MakeHuman base mesh (CC0), fitted to this game's own skeleton. Made by tools/model, squeezed, and opened by Skin.load\nlet MODELZ='"+base64.b64encode(z).decode()+"';\nlet MODEL=null;\n");print('models.js MB',len(z)*4/3e6,'raw',len(raw)/1e6)
