# paints the face textures: colour against the skin tone, bumps and shine, and masks for lips, liner, eyeshadow and hair roots
from rings import *
from export import sdfgrid,lin,browline
from PIL import Image
from scipy.ndimage import map_coordinates,gaussian_filter,distance_transform_edt
import os
import uv as U
S=int(os.environ.get('SZ',2048))
def raster(uvq,Fq,A,S):
    """attributes A (n x k) at every pixel covered by the uv triangles"""
    O=np.zeros((S,S,A.shape[1]),'f4');M=np.zeros((S,S),bool);t=mh.tris(Fq);p=uvq*S-.5
    for a,b,c in t:
        q=p[[a,b,c]];x0,y0=np.floor(q.min(0)).astype(int);x1,y1=np.ceil(q.max(0)).astype(int);x0,y0=max(x0,0),max(y0,0);x1,y1=min(x1,S-1),min(y1,S-1)
        if x1<x0 or y1<y0:continue
        X,Y=np.meshgrid(np.arange(x0,x1+1),np.arange(y0,y1+1));d=(q[1,0]-q[0,0])*(q[2,1]-q[0,1])-(q[2,0]-q[0,0])*(q[1,1]-q[0,1])
        if abs(d)<1e-12:continue
        u=((X-q[0,0])*(q[2,1]-q[0,1])-(q[2,0]-q[0,0])*(Y-q[0,1]))/d;v=((q[1,0]-q[0,0])*(Y-q[0,1])-(X-q[0,0])*(q[1,1]-q[0,1]))/d;m=(u>=-.02)&(v>=-.02)&(u+v<=1.02)
        if m.any():O[Y[m],X[m]]=(1-u[m]-v[m])[:,None]*A[a]+u[m][:,None]*A[b]+v[m][:,None]*A[c];M[Y[m],X[m]]=True
    return O,M
def hsh(i,j,k,s):
    n=(i*374761393+j*668265263+k*2147483647%4294967296+s*1274126177)&0xffffffff;n=((n^(n>>13))*1274126177)&0xffffffff;return ((n^(n>>16))&0xffff)/65535.
def noise(p,s=0):
    i=np.floor(p).astype(np.int64);f=p-i;f=f*f*(3-2*f);o=0
    for a in(0,1):
        for b in(0,1):
            for c in(0,1):o=o+hsh(i[:,0]+a,i[:,1]+b,i[:,2]+c,s)*(f[:,0] if a else 1-f[:,0])*(f[:,1] if b else 1-f[:,1])*(f[:,2] if c else 1-f[:,2])
    return o
def cells(p,s=0):
    """distance to the nearest of scattered points: pores"""
    i=np.floor(p).astype(np.int64);f=p-i;d=np.full(len(p),9.)
    for a in(-1,0,1):
        for b in(-1,0,1):
            for c in(-1,0,1):
                q=np.stack([a+.5+.8*(hsh(i[:,0]+a,i[:,1]+b,i[:,2]+c,s+k)-.5) for k in(1,2,3)],1)+np.array([0,b-a if 0 else 0,0]);q=np.stack([a+.5+.8*(hsh(i[:,0]+a,i[:,1]+b,i[:,2]+c,s+1)-.5),b+.5+.8*(hsh(i[:,0]+a,i[:,1]+b,i[:,2]+c,s+2)-.5),c+.5+.8*(hsh(i[:,0]+a,i[:,1]+b,i[:,2]+c,s+3)-.5)],1);d=np.minimum(d,((q-f)**2).sum(1))
    return np.sqrt(d)
g1=lambda x,c,w:np.exp(-((x-c)/w)**2)
def bake(who):
    f=who=='f';d,hd,slots,R=rings(who);body=d['body'];VB=d['VB'];F2=d['F2'];hi=d['hd']
    lip=np.minimum(R['mouth'],13.);ey=np.minimum(np.minimum(R['eyeL'],R['eyeR']),13.)
    inn=np.zeros(len(V0));inn[np.unique(F[hd[slots['mouth']]])]=1;rimm=R['mouth']==0;inn[rimm]=.0
    sock=np.zeros(len(V0));sock[np.unique(F[hd[slots['eyeL']|slots['eyeR']]])]=1;sock[(R['eyeL']==0)|(R['eyeR']==0)]=0
    A0=np.c_[body,lip,ey,inn,sock];A1,f1=mh.catmull(A0,F[np.where(G=='body')[0]]);uvc,_=U.layout(hd);uv1=lin(uvc);fh=f1[np.repeat(np.isin(np.arange((G=='body').sum()),hi),4)]
    A2,f2=mh.catmull(A1,fh);uv2=lin(uv1);N2=mh.normals(A2[:,:3],f2)
    flat=np.arange(f2.size).reshape(-1,4);att=np.c_[A2,N2][f2.ravel()];O,M=raster(uv2.reshape(-1,2),flat,att,S)
    print('covered',M.mean())
    # grow the edges so nothing bleeds in at the seams
    idx=distance_transform_edt(~M,return_distances=False,return_indices=True);O=O[idx[0],idx[1]]
    use=distance_transform_edt(~M)<14
    Q=O[use];p=Q[:,:3];lp,er,inn,sock=Q[:,3],Q[:,4],Q[:,5],Q[:,6];n=Q[:,7:10];n/=np.maximum(np.linalg.norm(n,axis=1,keepdims=True),1e-9)
    x,y,z=np.abs(p[:,0]),p[:,1],p[:,2];e=np.array(d['eyes'][0]);ex=(x-e[0])/e[3];eyy=(y-e[1])/e[3];mm=1000.
    # landmarks
    Lp=body[R['mouth']==0];my=Lp[:,1].mean();mz=Lp[:,2].max();nose=body[(np.abs(body[:,0])<.02)&(body[:,1]>my)&(body[:,1]<e[1])];tip=nose[np.argmax(nose[:,2])];print('mouth y',my,'nose tip',tip,'eye',e)
    face=sm((z-.0)/.05)*sm((y-1.585)/.02)
    # soft shade in hollows, from the distance to the skin along the way out
    ax,gr=sdfgrid(VB,F2[np.repeat(np.isin(np.arange((G=='body').sum()),np.where(body[F[np.where(G=='body')[0]]].mean(1)[:,1]>1.50)[0]),4)],[0,1.53,-.12],[.1,1.82,.125],.0022)
    def sd(q):return map_coordinates(gr,[(np.abs(q[:,0])-0)/.0022,(q[:,1]-1.53)/.0022,(q[:,2]+.12)/.0022],order=1,mode='nearest')
    ao=np.ones(len(p))
    for dd,w in((.003,.16),(.006,.22),(.012,.24),(.024,.16)):ao-=w*np.clip(1-sd(p+n*dd)/dd,0,1)
    ao=np.clip(ao+.03,0,1);ao=np.where(inn>.3,.5,ao)
    # ---- colour, as a ratio to the plain skin tone
    c=np.ones((len(p),3));mul=lambda m,k:np.multiply(c,1+(np.array(k)-1)*m[:,None],out=c)
    b1=noise(p*70,1)*.5+noise(p*160,2)*.3+noise(p*420,3)*.2
    mul((b1-.5)*2*.5+.5,[1.02,.985,.975]);
    ck=np.exp(-((x-.040)/.017)**2-((y-(tip[1]+.006))/.014)**2)*sm((z-.02)/.03);mul(ck*(.75 if f else .6),[1.10,.86,.84])
    nz=np.exp(-((p-tip)**2*[1/.011**2,1/.010**2,1/.016**2]).sum(1));mul(nz*(.55 if f else .8),[1.10,.86,.83])
    mul(np.exp(-(x/.013)**2-((y-(my-.026))/.010)**2)*face*.5,[1.06,.90,.88]) # chin
    mul(sm((x-.0655)/.006)*(y>1.63)*(y<1.735)*(z<.035)*.65,[1.16,.80,.76]) # ears
    mul(g1(y,1.765,.026)*sm((z-.02)/.05)*.5,[1.02,1.01,.95])
    und=np.exp(-((ex-.05)/.95)**2-((eyy+.98)/.34)**2)*face;mul(und*(.22 if f else .5),[.96,.88,.95]) # under the eyes
    lid=sm((6.5-er)/3.5)*(1-sock);mul(lid*.30,[1.0,.92,.90]);mul(sm((3.0-er)/1.0)*.45,[1.03,.74,.71])
    mul(np.exp(-((ex+1.12)/.22)**2-((eyy+.05)/.25)**2)*(.5 if f else .9),[1.02,.70,.68]) # inner corner
    fw=np.exp(-((x-.011)/.005)**2-((y-(tip[1]-.002))/.007)**2);mul(fw*.35,[1.05,.80,.78])
    lm=sm((7.15-lp)/.75)*(1-sm((inn-.05)/.3));up=(y>my).astype(float)
    lines=noise(np.c_[p[:,0]*1500,y*170,z*200],9)*.6+noise(np.c_[p[:,0]*2900,y*260,z*400],10)*.4
    base=np.array([.92,.50,.49] if f else [.90,.66,.63]);lc=base*np.where(up[:,None]>0,.86,1.03)*(.88+.24*lines[:,None]);c=c*(1-lm[:,None])+lc*lm[:,None]*(.96+.08*b1[:,None])
    edge=g1(lp,7.3,.55)*(1-sm((inn-.05)/.3));mul(edge*(.5 if f else .25)*(1-up*.0),[.93,.80,.78]);mul(g1(lp,8.3,.6)*up*.35,[1.07,1.06,1.05]) # soft outline, and the light ridge over the lip
    mul(sm((1.6-lp)/1.6)*lm*.75,[.50,.34,.34]) # where the lips meet
    c=np.where((inn>.3)[:,None],np.array([.34,.085,.085])*(.8+.4*b1[:,None]),c)
    c=np.where((sock>.3)[:,None],np.array([.62,.36,.34]),c)
    fr=cells(p*210,30);mo=cells(p*[95,95,95],50);mul((1-sm((fr-.10)/.10))*(.20 if f else .28)*(noise(p*40,77)>.52),[.80,.66,.60])
    c*=(1-(1-ao)*((.62-.30*np.exp(-((ex-.0)/1.5)**2-((eyy-.3)/1.2)**2)*face) if f else .70))[:,None]**np.array([.90,1.0,1.03])
    # ---- hair roots: brows, scalp and his stubble
    t=np.clip((x-.0125)/.038,0,1);bx,by,th=browline(f,d['eyes'],t);hr=noise(np.c_[(x-(y-by)*.55)*1700,y*260,z*100],20);bm=sm((th*.56-np.abs(y-by)+(hr-.5)*.0016)/.0016)*sm((x-.0115)/.003)*sm((.0535-x)/.004)*face;hair=bm*(.0 if f else .72)*(.55+.45*hr)
    an=np.arctan2(x,z+.012);HL=[[0,1.765],[0.35,1.766],[0.62,1.763],[0.9,1.744],[1.12,1.718],[1.3,1.69],[1.42,1.676],[1.52,1.7],[1.66,1.716],[1.86,1.714],[1.96,1.674],[2.2,1.648],[2.5,1.634],[3.15,1.627]];hl=np.interp(an,*zip(*HL));sc=sm((y-hl+(noise(p*320,21)-.5)*.010)/.016);hair=np.maximum(hair,sc*.85)
    if not f:
        BL=[[0,1.6605],[.18,1.6595],[.34,1.652],[.55,1.643],[.85,1.646],[1.15,1.664],[1.32,1.688],[1.45,1.7],[1.55,1.6],[1.7,1.4],[3.15,1.4]];bl=np.interp(an,*zip(*BL));st=sm((bl-y+(noise(p*160,22)-.5)*.010)/.010)*sm((y-(1.573+.057*sm((an-.45)/.95)))/.012)*(1-lm);tt=np.clip(x/.0303,0,1.02);mus=sm((y-np.interp(tt,[0,.2,.45,.75,1],[1.6497,1.6505,1.6482,1.6415,1.6290])+.0006)/.0015)*sm((np.interp(tt,[0,.2,.45,.75,1],[1.6535,1.6560,1.6548,1.6490,1.6400])+.0006-y)/.0015)*sm((x-.0008)/.0012)*(tt<1.01)*face*.80;st=np.maximum(st,mus*.9)
        dots=1-sm((cells(p*900,60)-.18)/.22);hair=np.maximum(hair,st*(.30+.45*dots))
        hair=hair*(1-sm((inn-.02)/.15)) # nothing grows inside the mouth
    # ---- bumps, in metres
    po=1-sm((cells(p*760,40)-.12)/.30);ar=(.35+.65*np.exp(-((x-.020)/.022)**2-((y-tip[1]-.002)/.022)**2)+.25*g1(y,1.755,.02))*face+.15;h=-po*ar*(.000030 if f else .000055)+(noise(p*1250,41)-.5)*(.000026 if f else .000040)+(noise(p*480,42)-.5)*(.000028 if f else .000035)+(noise(p*190,43)-.5)*(.00004 if f else .00005)
    h=h*(1-lm)*(1-.6*sm((5-er)/2))+lm*((lines-.5)*(.00016 if f else .00013)+(noise(p*1500,44)-.5)*.00002)
    cr=noise(np.c_[x*600,y*3000,z*600],45);h+=sm((7-er)/2)*sm((er-3)/1)*(cr-.5)*.00005
    if not f:
        for yy,a in((1.748,.5),(1.757,.7),(1.766,.45)):h-=.00014*a*g1(y,yy+.02*x+.0012*np.sin(x*160),.0008)*sm((.034-x)/.012)*face
        h-=.00012*g1(y-(e[1]-.002),0,.0009)*sm((ex-1.25)/.15)*sm((1.9-ex)/.3)
        h-=po*0
    nl=np.abs(x-(.0165+(tip[1]-.004-y)*.55));h-=(.00005 if f else .00022)*np.exp(-(nl/.0022)**2)*sm((y-my-.001)/.006)*sm((tip[1]-.003-y)/.006)*face
    # ---- shine: lower is glossier
    ro=.52+.10*b1;ro-=.14*np.exp(-(x/.012)**2)*sm((y-tip[1]+.01)/.01)*face+.10*nz+.06*ck+.08*lid;ro-=.16*lm;ro+=.10*po*ar;ro=np.clip(ro,.02,.98)
    k=sm((y-1.5735-U.rise(x))/.026);c=1+(c-1)*k[:,None];h=h*k;ro=.476+(ro-.476)*k;hair=hair*k # the neck runs into the body without a trace
    # masks
    lin_=sm((4.6-er)/1.0)*(1-sm((sock-.1)/.4))*np.where(eyy>-.15-.1*ex,1,.55*sm((ex+.6)/1.0));wing=np.exp(-((eyy-(ex-1.02)*.55-.10)/.075)**2)*sm((ex-.95)/.08)*(1-sm((ex-1.30)/.16))*face;lin_=np.maximum(lin_,wing)
    shd=sm((11.5-er)/5)*np.where(eyy>0,1,.22)*(1-sock);shd=np.maximum(shd,np.exp(-((ex-.15)/1.05)**2-((eyy-.95)/.50)**2)*.85*(eyy>.0)*face)
    up_=y>e[1]-.022;red=np.where(up_,lin_,lm)
    def img(vals,bg):
        I=np.zeros((S,S,vals.shape[1]),'f4')+np.array(bg,'f4');I[use]=vals;return I
    H=img(h[:,None],[0])[...,0];Pm=np.zeros((S,S,3),'f4');Pm[use]=p
    du=lambda a:(np.roll(a,-1,1)-np.roll(a,1,1))*S/2;dv=lambda a:(np.roll(a,-1,0)-np.roll(a,1,0))*S/2
    Pu,Pv=du(Pm),dv(Pm);E,Fm,Gg=(Pu*Pu).sum(2),(Pu*Pv).sum(2),(Pv*Pv).sum(2);D=np.maximum(E*Gg-Fm*Fm,1e-14);k=np.sqrt(np.maximum(E,Gg)/D);k=np.minimum(k,60)
    core=distance_transform_edt(M)>1.5;nx=np.where(core,-du(H)*k,0);ny=np.where(core,-dv(H)*k,0);l=np.maximum(1,np.hypot(nx,ny)/.7);nx/=l;ny/=l
    t0=np.sqrt(np.clip(img(c,[1,1,1])/2,0,1));t1=np.stack([nx*.5+.5,ny*.5+.5,img(ro[:,None],[.5])[...,0]],2);t2=img(np.c_[red,shd,hair],[0,0,0])
    out=[]
    for i,(im,q) in enumerate(((t0,92),(t1,93),(t2,88))):
        a=Image.fromarray((np.clip(im,0,1)*255+.5).astype('u1'));a.save(f'/tmp/bake_{who}{i}.webp',quality=q,method=6);out.append(f'/tmp/bake_{who}{i}.webp')
    return out
if __name__=='__main__':
    import base64,json,os
    R={w:['data:image/webp;base64,'+base64.b64encode(open(p,'rb').read()).decode() for p in bake(w)] for w in(sys.argv[1:] or 'fm')}
    pj='/tmp/faces.json';old=json.load(open(pj)) if os.path.exists(pj) else {};old.update(R);json.dump(old,open(pj,'w'))
    s="'use strict';\n// painted skin for both faces, made by tools/model/bake.py\nconst FACEPIX="+json.dumps(old,separators=(',',':'))+';\n';open('/home/claude/cinch-rumble/app/src/main/assets/js/faces.js','w').write(s);print('faces.js MB',len(s)/1e6)
