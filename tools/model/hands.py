from f2 import *
from sculpt import _bv
S2=np.sqrt(.5);ARMD=np.array([.72,-.69,0]);ARMD/=np.linalg.norm(ARMD)
def chain(q,pts,tgt,r,M0):
    """moves for the bones of one chain: list of functions, one per bone"""
    o=[]
    for j in range(len(tgt)-1):
        a,b,A,Bb=pts[j],pts[j+1],tgt[j],tgt[j+1];R=rot(M0@(b-a),Bb-A)@M0;d=norm(b-a);l=np.linalg.norm(Bb-A)/np.linalg.norm(b-a);rr=r[j] if hasattr(r,'__len__') else r
        def f(p,a=a,A=A,R=R,d=d,l=l,rr=rr):x=p-a;t=x@d;return A+((x-t[:,None]*d)*rr+t[:,None]*d*l)@R.T
        o.append(f)
    return o
SP=[.20,.05,-.09,-.26];LE=[.074,.083,.077,.060];RR=[1,1.03,1,.88]
def hand(v,u,gr,side,pose,hsz):
    """v: sculpted figure, u: fitted body. Returns world positions for every vertex of one hand in a pose"""
    sg=1 if side=='L' else -1;J=gr.J;w=J[B['ha'+side]];ax=np.array([ARMD[0]*sg,ARMD[1],0]);ay=np.array([0,0,1.]);az=np.array([ARMD[1]*sg,-ARMD[0],0])
    jb=lambda f,j,e='head':bone(v,f'finger{f}-{j}.{side}',e);wr=bone(v,f'wrist.{side}')
    X=norm(jb(3,1)-wr);Y=jb(2,1)-jb(5,1);Y=norm(Y-X*(Y@X));Z=np.cross(X,Y)*(1 if side=='L' else -1)
    # palm side: the finger tips curl towards it
    tip=jb(3,3,'tail')-jb(3,1);Z=Z if (np.cross(X,Y)@tip)*0+1 else Z
    c=(jb(3,3,'tail')-jb(3,1));Z=norm(np.cross(X,Y));Z=Z if Z@c>0 else -Z
    M0=np.stack([X,Y,Z]) # to hand space: x along the arm, y to the thumb, z out of the palm
    k=.0885/np.linalg.norm(jb(3,1)-wr) # wrist to knuckle
    names,W=weights(len(v));P=np.zeros_like(v);tot=np.zeros(len(v));org=np.array([0,0,.000])
    def add(n,f):
        nonlocal P,tot
        if n in names:
            ww=W[:,names.index(n)];P+=ww[:,None]*f(v);tot+=ww
    kn=[]
    for i in range(4):
        f=i+2;y=.029-.0195*i;L=LE[i];x0=.0765-(.004 if i==3 else 0)-(.001 if i==0 else 0);base=np.array([x0,y,-.0015])
        if pose=='open':
            d=np.array([1,SP[i],0]);T=[base,base+d*L*.47+[0,0,.001],base+d*L*.76+[0,0,.003],base+d*(L+.004)+[0,0,.0065]]
        else:
            l=[.037,.042,.039,.031][i]*1.0;T=[base,base+[l*.76,-y*.03,l*.62],base+[l*.56,-y*.05,l*1.25],base+[l*.06,-y*.05,l*1.50]]
        pts=[jb(f,1),jb(f,2),jb(f,3),jb(f,3,'tail')];r0=k*([1.20,1.16,1.12] if pose=='fist' else [1.12,1.10,1.06]) if 0 else [k*q for q in([1.24,1.20,1.14] if pose=='fist' else [1.13,1.11,1.07])];F=chain(v,pts,T,r0,M0)
        for j in range(3):add(f'finger{f}-{j+1}.{side}',F[j])
        m=chain(v,[wr,jb(f,1)],[org,base],k,M0)[0];add(f'metacarpal{i+1}.{side}',m);kn.append(m)
    if pose=='open':T=[[.014,.021,.004],[.044,.0505,.008],[.061,.0655,.0085],[.080,.0785,.0085]]
    else:T=[[.014,.021,.005],[.0455,.0455,.022],[.064,.0475,.0345],[.083,.0415,.0455]]
    F=chain(v,[jb(1,1),jb(1,2),jb(1,3),jb(1,3,'tail')],np.array(T),k*1.08,M0)
    for j in range(3):add(f'finger1-{j+1}.{side}',F[j])
    add(f'wrist.{side}',lambda p:((p-wr)*k)@M0.T)
    mw=tot>1e-4;loc=P[mw]/tot[mw,None]-[0,0,.0035]
    wld=w+((loc-[.012,0,0])@np.stack([ax,ay,az]))*hsz;wld=wld+ax*.012*hsz
    o=u.copy();t=tot[mw,None];o[mw]=wld*t+u[mw]*(1-t)
    e=np.linalg.norm(o-w,axis=1);o=relax(o,(1-sm((e-.018)/.026))*(np.sign(o[:,0])==sg)*np.isin(np.arange(len(o)),_bv),14,.6)
    return o,mw,tot
def foot(v,u,gr,side,pose):
    sg=1 if side=='L' else -1;an=gr.J[B['ft'+side]];X=.112;names,W=weights(len(v));P=np.zeros_like(v);tot=np.zeros(len(v))
    jb=lambda n,e='head':bone(v,f'{n}.{side}',e);a=jb('foot');M0=np.diag([sg,1.,1.])
    def add(n,f):
        nonlocal P,tot
        ww=W[:,names.index(f'{n}.{side}')] if f'{n}.{side}' in names else None
        if ww is not None:P+=ww[:,None]*f(v);tot+=ww
    fl=pose=='flat';ky,kz=(.0125,.098) if fl else (-.0445,.100);X0=X-.001 if fl else X+.004
    A=np.array([X,.085,-.012]);k=.098
    bj=jb('toe2-1');ball=np.array([X0-.0045*0+.004,ky+.008,kz-.012])
    R=rot((bj-a)*[0,1,1],(ball-A)*[0,1,1]) if not fl else np.eye(3);l=np.linalg.norm(ball-A)/np.linalg.norm(bj-a);d=norm(M0@(bj-a))
    def ff(p):
        if fl:
            fy=v[_bv][:,1].min()+.02;h=(p[:,1]-fy)*k;x=((p-a)@M0)*k;x[:,2]*=1.03;return np.c_[A[0]+x[:,0],h+(.085-(a[1]-fy)*k)*sm((h-.016)/.050),A[2]+x[:,2]]
        x=((p-a)@M0)@R.T;return A+x*k+((x@norm(ball-A))*(l-k))[:,None]*norm(ball-A)*sm((x@norm(ball-A))/.6)[:,None]
    add('foot',ff)
    # the toes keep their own natural shape: with the foot when it stands flat, level on the floor when the heel is up
    b2=jb('toe2-1');fy=v[_bv][:,1].min();tz=side_mask(v,['toe'])>.5
    def ft(p):
        if fl:return ff(p)
        x=((p-b2)@M0)*k;return np.c_[X0-.0045+x[:,0],(p[:,1]-fy)*k-.0550,kz-.002+x[:,2]]
    for i in range(5):
        for j in range(2 if i==0 else 3):add(f'toe{i+1}-{j+1}',ft)
    m=tot>1e-4;q=P[m]/tot[m,None];q=q*[sg,1,1];o=u.copy();t=tot[m,None];o[m]=q*t+u[m]*(1-t)
    lo=.0008 if fl else -.0552;s=.0035;y=o[m,1];o[m,1]=np.where(y<lo+.03,lo+s*np.log1p(np.exp((y-lo)/s)),y) if 1 else y
    return o,m,tot
def foot_fit(o,v,g,arch=0):
    tw=side_mask(v,['toe']);y=o[:,1];near=(y<.17)&np.isin(np.arange(len(o)),_bv);wt=np.where(near,np.where(tw>.35,-1,np.maximum(1-tw*2.5,.02)*(1-sm((y-.12)/.04))),-1.);e=near&(o[:,2]>.06)&(np.abs(tw-.5)<.49);o=register(o,g,wt,[300,120] if arch else [60,25],it=8,inside=.0035);return relax(o,e*1.,3,.5)
if __name__=='__main__':
    for who in(sys.argv[1] if len(sys.argv)>1 else 'fm'):
        v,u,h,wt=pickle.load(open(f'/tmp/fit_{who}.pkl','rb'));gr=Grid('kovac' if who=='f' else 'voss');hz=.92 if who=='f' else 1.06;O={}
        for pose in('open','fist'):
            a,m,t=hand(v,u,gr,'L',pose,hz);b,m2,t2=hand(v,a,gr,'R',pose,hz);O[pose]=b
        for pose in('flat','arch') if who=='f' else('flat',):
            a,m,t=foot(v,u,gr,'L',pose);b,m2,t2=foot(v,a,gr,'R',pose);O[pose]=relax(b,np.exp(-((b[:,1]-.105)/.035)**2)*np.isin(np.arange(len(b)),_bv)*(b[:,2]<.06),6,.5) if who=='f' else b
        pickle.dump(O,open(f'/tmp/ext_{who}.pkl','wb'))
        c=gr.J[B['haL']]+np.array([.06,-.055,0]);t=[c[0],c[1],0]
        for pose in('open','fist'):
            V2,F2=mh.catmull(O[pose],BODY);clay.shot([(V2,F2,[.75,.55,.45])],[[0,0,t,.24],[1.57,0,t,.24],[2.4,.6,t,.24],[-.9,-.7,t,.24]],f'/tmp/h_{who}_{pose}.jpg',W=500,H=400)
        for pose in('flat','arch') if who=='f' else('flat',):
            V2,F2=mh.catmull(O[pose],BODY);t=[.112,.045 if pose=='flat' else .02,.02];clay.shot([(V2,F2,[.75,.55,.45])],[[0,.2,t,.26],[.8,.3,t,.26],[1.57,0,t,.26],[2.6,0,t,.26]],f'/tmp/h_{who}_{pose}.jpg',W=500,H=400)
