from f2 import *
from sculpt import _bv
def body(who,show=True):
    f=who=='f';v,p,gr,h=run(who)
    hd=side_mask(v,['head','jaw','eye','oculi','orbic','oris','risor','special','temporal','levator','tongue','neck03']);ha=side_mask(v,['wrist','metacarpal','finger']);ft=side_mask(v,['foot','toe'])
    wt=np.ones(len(v));wt=np.where(hd>.5,-1,np.where((ha>.45)|(ft>.45),-1,1-np.maximum(hd,np.maximum(ha,ft))*1.6));wt=np.where((wt>=0),np.maximum(wt,.02),wt)
    x,y,z=np.abs(p[:,0]),p[:,1],p[:,2]
    ins=np.full(len(v),.003);b=np.exp(-(((np.c_[x,y,z]-[.06,1.315,.06])/[.075,.085,.09])**2).sum(1))
    if f:
        ins+=.016*b;ins+=.010*np.exp(-((y-1.0)/.06)**2)*(x<.25);ins+=.006*np.exp(-((y-.90)/.07)**2)*(z<0)*(x<.22)
        ins+=.006*np.exp(-((y-1.44)/.05)**2)*(x<.2)
    else:
        ins+=.001;c=sm((y-1.14)/.10)*(1-sm((y-1.46)/.05))*(x<.25);wt=np.where(wt>0,wt*(1-.997*c),wt);ins+=.010*c
    if f:
        # she keeps the natural figure. Only the front of the chest is fitted, because every top is cut to that shape
        br=tmask('breast/female-young-averagemuscle-averageweight-maxcup-averagefirmness');ch=sm((br-.16)/.30)*(z>-.02)
        free=(br>.02)&(z>-.02)&(y<1.47);wt=np.where(wt<0,-1,np.where(free,np.maximum(ch*.6,.004),-1))
    u=register(p,gr,wt,[60,20] if f else [60,12,3],inside=ins,hip=False)
    nm=sm(tmask('breast/nipple-size-incr')*8);c=np.array([(np.abs(u[nm>.5])*nm[nm>.5,None]).sum(0)/nm[nm>.5].sum()]);a=np.linalg.norm(np.c_[np.abs(u[:,0]),u[:,1:]]-c,axis=1)
    # the front of the chest is one smooth curve, like a shop mannequin: a ball fitted to the skin around it
    k=.040 if f else .030;rg=(a>k*.85)&(a<k*1.25)&(u[:,0]>0)&np.isin(np.arange(len(u)),_bv);P=u[rg];X=np.linalg.lstsq(np.c_[2*P,np.ones(len(P))],(P**2).sum(1),rcond=None)[0];cc=X[:3];R=np.sqrt(X[3]+cc@cc);w=1-sm((a-k*.55)/(k*.45))
    q=np.c_[np.abs(u[:,0]),u[:,1:]]-cc;q=cc+q/np.linalg.norm(q,axis=1,keepdims=True)*R;q[:,0]*=np.where(u[:,0]<0,-1,1);u=u+(q-u)*w[:,None] if f else flow((a<.021)&np.isin(np.arange(len(u)),_bv),u)
    if not f:u=relax(u,sm((u[:,1]-1.0)/.06)*(1-sm((u[:,1]-1.44)/.04))*(np.abs(u[:,0])<.2)*np.isin(np.arange(len(u)),_bv),6,.5)
    return v,u,gr,h,wt
if __name__=='__main__':
    import os
    import subprocess
    for who in(sys.argv[1:] or'fm'):
        v,u,gr,h,wt=body(who);pickle.dump((v,u,h,wt),open(f'/tmp/fit_{who}.pkl','wb'));q=warp_in(u,who=='f');d=gr.d(q)[_bv][wt[_bv]>.5];print(who,'mm off surface pct',np.percentile(d*1000,[0,2,10,50,90,98,100]).round(1))
        t=[0,.9,0];vs=[[0,0,t,2.0],[.7,0,t,2.0],[1.57,0,t,2.0],[3.14,0,t,2.0]]
        V2,F2=mh.catmull(u,BODY);clay.shot([(V2,F2,[.75,.55,.45])],vs,f'/tmp/a_{who}.jpg',W=450,H=800)
