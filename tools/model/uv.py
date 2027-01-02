# the head's own texture layout: every MakeHuman island repacked into one square, with the eyes and the mouth magnified
from fit import *
from sculpt import _bv
import pickle
def rise(x):
    # the border between head and body sits higher at the sides, clear of the slope of the shoulders
    return np.minimum(.026,1.1*np.maximum(0,np.abs(x)-.040))
def ishead(c):return c[:,1]>1.56+rise(c[:,0])
def islands(hd):
    ft=FT[hd];par=np.arange(len(T))
    def fd(a):
        while par[a]!=a:par[a]=par[par[a]];a=par[a]
        return a
    for f in ft:
        for a in f[1:]:par[fd(a)]=fd(f[0])
    r=np.array([fd(f[0]) for f in ft]);return r
if __name__=='__main__':
    v,u,h,wt=pickle.load(open('/tmp/fit_f.pkl','rb'))
    bf=np.where(G=='body')[0];hd=bf[ishead(u[F[bf]].mean(1))];r=islands(hd)
    for k in np.unique(r):
        f=hd[r==k];t=T[FT[f]].reshape(-1,2);p=u[F[f]].reshape(-1,3);print(len(f),'uv',t.min(0).round(3),t.max(0).round(3),'pos',p.min(0).round(3),p.max(0).round(3))
CF=None
def layout(hd):
    """corner uvs (faces x 4 x 2) for the head faces"""
    r=islands(hd);o=np.zeros((len(hd),4,2));slots={}
    for k in np.unique(r):
        m=r==k;t=T[FT[hd[m]]];lo=t.reshape(-1,2).min(0);hi=t.reshape(-1,2).max(0)
        if m.sum()>1000:
            q=t.reshape(-1,2).copy()
            for c,a,s in(((.8375,.5180),1.5,.033),((.8375,.4490),1.5,.033),((.895,.4835),1.5,.046)):
                d=t.reshape(-1,2)-c;q+=d*(a*np.exp(-(d**2).sum(1)/s**2))[:,None]
            q=np.c_[q[:,1],q[:,0]];lo=q.min(0);hi=q.max(0);q=(q-lo)/(hi[0]-lo[0]);h=q[:,1].max();q=q*.992+[.004,.996-h*.992];q[:,0]=1-q[:,0];global CF;CF=h;o[m]=q.reshape(-1,4,2)
        else:
            key='eyeL' if lo[0]<.05 else 'eyeR' if lo[0]<.2 else 'neck' if lo[1]>.9 else 'mouth'
            x0,y0,w,hh={'eyeL':(.01,.01,.17,.30),'eyeR':(.19,.01,.17,.30),'neck':(.38,.01,.60,.16),'mouth':(.38,.19,.34,.24)}[key]
            s=min(w/(hi-lo)[0],hh/(hi-lo)[1]);o[m]=((t.reshape(-1,2)-lo)*s+[x0,y0]).reshape(-1,4,2);slots[key]=m
    return o,slots
if __name__=='__main__':
    o,sl_=layout(hd);print('face height',CF,{k:m.sum() for k,m in sl_.items()})
    a=o;ar=np.zeros(len(a))
    for i in range(4):p,q=a[:,i],a[:,(i+1)%4];ar+=(p[:,0]*q[:,1]-q[:,0]*p[:,1])/2
    print('flipped',(np.sign(ar)!=np.sign(np.median(ar))).sum(),'of',len(ar))
    from PIL import Image,ImageDraw
    im=Image.new('RGB',(1000,1000));d=ImageDraw.Draw(im)
    for f in o:d.polygon([(x*1000,1000-y*1000) for x,y in f],outline=(255,160,60))
    im.save('/tmp/uv.png')
