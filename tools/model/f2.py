from fit import *
from sculpt import _bv
import s1,sys,pickle
from skimage.measure import marching_cubes
def ctr(v,t):
    I,d=mh.target(t);w=np.linalg.norm(d,axis=1);return (v[I]*w[:,None]).sum(0)/w.sum()
def run(who):
    f=who=='f';v=(sculpt_mila(s1.MILA) if f else sculpt_dane(s1.DANE));gr=Grid('kovac' if f else 'voss')
    # a smooth figure under the clothes: no anatomical detail on the chest or between the legs
    m=tmask('breast/nipple-size-incr','breast/nipple-point-incr');m=sm(m*8);ge=tmask('genitals/'+('penis-length-incr' if 0 else 'bulge-incr')) if 0 else 0
    c=(np.linalg.norm((v-[0,bone(v,'upperleg01.L')[1]-.45,.35])/[.62,.75,1.1],axis=1)<1)*1.;c[~np.isin(np.arange(len(v)),_bv)]=0;m[~np.isin(np.arange(len(v)),_bv)]=0
    v=relax(v,m,60,.6);v=relax(v,c,80,.6)
    if f: # one soft plane from the navel down, and no hard dents round the knees
        hy=bone(v,'upperleg01.L')[1];kn=bone(v,'lowerleg01.L');w=np.exp(-((v[:,0]/.95)**2+((v[:,1]-hy-.55)/.62)**2)**2)*sm((v[:,2]-.25)/.35);w+=.55*np.exp(-((np.abs(v[:,0])-kn[0])/.75)**4-((v[:,1]-kn[1])/.85)**2);w[~np.isin(np.arange(len(v)),_bv)]=0;v=relax(v,np.clip(w,0,1),26,.5)
    bb=v[_bv];ec,er=eye(v,'l');crown=bb[:,1].max();cq=bb[(np.abs(bb[:,0])<.05)&(bb[:,2]>1.0)&(bb[:,1]<ec[1]-.5)&(bb[:,1]>ec[1]-1.4)];ch=cq[:,1].min()
    hs=.2130/(crown-ch) if f else .2200/(crown-ch);ho=np.array([0,1.8065-crown*hs,(.0575 if f else .0590)-ec[2]*hs])
    hip,shl=bone(v,'upperleg01.L')[1],bone(v,'upperarm01.L')[1];bu=bone(v,'breast.L','tail')[1];nv=ctr(v,'stomach/stomach-navel-in')[1]
    print(who,'hs',hs,'bust',bu,'navel',nv,'hip',hip,'sh',shl)
    ys=([hip-1,hip,nv,bu,shl,shl+.9],[.84,.94,1.074,1.316,1.435,1.53]) if f else ([hip-1,hip,nv,bu,shl,shl+1.05],[.84,.94,1.074,1.335,1.435,1.53])
    p=place(v,gr,(hs,ho),sr=.098 if f else .1,ymap=ys,sx=.1 if f else .0985,sz=.098,z0=-.005,zc=.2)
    return v,p,gr,(hs,ho)
if __name__=='__main__':
    for who in(sys.argv[1:] or'fm'):
        v,p,gr,h=run(who);pickle.dump((v,p,h),open(f'/tmp/fit_{who}.pkl','wb'))
        G=gr.G;V,Fc,_,_=marching_cubes(G.transpose(2,1,0),0,spacing=(gr.h,)*3);V=V+gr.lo;M=V*[-1,1,1];q=np.concatenate([V,M]);Fq=np.concatenate([Fc,Fc[:,::-1]+len(V)]);Fq=np.c_[Fq,Fq[:,2]]
        t=[0,.9,0];vs=[[0,0,t,2.0],[.7,0,t,2.0],[1.57,0,t,2.0],[3.14,0,t,2.0]]
        clay.shot([(p,BODY,[.75,.55,.45])],vs,'/tmp/a1.jpg',W=450,H=800);clay.shot([(q,Fq,[.45,.55,.75])],vs,'/tmp/a2.jpg',W=450,H=800)
        import subprocess;subprocess.run(f'python3 /home/claude/test/grid.py /tmp/fit_{who}.jpg 1 /tmp/a1.jpg /tmp/a2.jpg',shell=True)
