"""Bones and tendons under the skin that the fitting step smooths away: collarbones, the hollow of the throat, the two neck tendons,
the groove of the spine, shoulder blades and the lines of the belly. Small moves along the surface, the same points for every pose."""
import numpy as np
sm=lambda t:(lambda q:q*q*(3-2*q))(np.clip(t,0,1))
ga=lambda a,b,s:np.exp(-((a-b)/s)**2)
def anatomy(P,N,f):
    x,y,z=np.abs(P[:,0]),P[:,1],P[:,2];nz=N[:,2];d=np.zeros(len(P));fr=sm((nz+.05)/.35);bk=sm((-nz+.05)/.35);W=1. if f else 1.24
    X=x/W
    # collarbone: a shallow S from the breastbone to the point of the shoulder
    c=np.interp(X,[0,.014,.035,.06,.085,.11,.135,.155],[1.432,1.434,1.4375,1.4425,1.4495,1.4575,1.4640,1.4670])+(0 if f else .004);e=y-c
    on=sm((X-.006)/.010)*(1-sm((X-.128)/.030))*sm((N[:,2]+.35)/.4)*(z>-.03)
    t=np.interp(X,[0,.02,.06,.10,.15],[1.25,1.15,.95,.85,.55])
    d+=on*t*((.0046 if f else .0040)*ga(e,0,.0068)-.0048*ga(e,.0185,.0105)*sm((X-.022)/.02)*(1-sm((X-.095)/.03))-.0022*ga(e,-.0170,.010)*sm((X-.03)/.03))
    d-=.0060*np.exp(-(x/.0125)**2-((y-(1.447 if f else 1.452))/.0125)**2)*(z>0) # hollow of the throat
    # neck tendons, breastbone to behind the ear
    ax=-.030 if f else -.030;th=np.arctan2(x,z-ax);r=np.hypot(x,z-ax);tt=np.interp(y,[1.440,1.47,1.51,1.55,1.60],[.20,.40,.78,1.22,1.80]);s=(th-tt)*r;nk=sm((y-1.436)/.02)*(1-sm((y-(1.570 if f else 1.562))/.03))
    d+=nk*((.0034 if f else .0042)*ga(s,0,.0085)-(.0024 if f else .0028)*ga(s,-.017,.009)*sm((x-.004)/.01)-.0016*ga(s,.019,.010))
    if f:d+=.0008*np.exp(-(x/.010)**2-((y-1.520)/.014)**2)*(z>0)
    else:d+=.0052*np.exp(-(x/.0095)**2-((y-1.518)/.0115)**2)*(z>0)-.0016*np.exp(-(x/.014)**2-((y-1.495)/.008)**2)*(z>0)
    # belly: the centre line and the two soft edges beside it
    v=sm((y-1.075)/.03)*(1-sm((y-1.215)/.05))*fr
    if f:d+=v*(-.0017*ga(x,0,.0085)-.0011*ga(x,.060+(y-1.14)*.10,.012))
    else:
        # his stomach: four pairs of blocks with grooves between, the edge beside them, ribs under the arm, and the lower edge of the chest
        on=sm((y-1.045)/.03)*(1-sm((y-1.262)/.02))*fr;hx=.060+.08*(y-1.14);rows=sum(ga(y,c,.0100) for c in(1.088,1.142,1.196))
        d+=on*(.0062*np.exp(-((x-.031)/.026)**4)-.0050*ga(x,0,.0085)-.0088*rows*np.exp(-((x-.031)/.029)**4)-.0046*ga(x,hx,.0115))
        v2=sm((y-1.17)/.03)*(1-sm((y-1.30)/.03))*sm((x-.088)/.02)*sm((N[:,2]+.5)/.5)*(1-sm((z-.075)/.02));d+=v2*.0017*np.sin((y+x*.55-.01)*2*np.pi/.040)
        c2=1.302-.10*np.maximum(0,.055-x)**1.5-.35*np.maximum(0,x-.085);d+=fr*sm((x-.012)/.02)*(1-sm((x-.140)/.02))*(-.0060*ga(y,c2-.004,.0120)+.0030*ga(y,c2+.022,.018));d+=fr*.0125*np.exp(-np.abs((x-.078)/.060)**3-np.abs((y-1.352)/.048)**3);d-=.0028*ga(x,0,.0095)*sm((y-1.29)/.03)*(1-sm((y-1.41)/.03))*fr
        # the V of the hips
        d-=fr*.0026*np.exp(-((x-(.062+(y-.985)*.95))/.010)**2)*sm((y-.985)/.02)*(1-sm((y-1.050)/.02))
    # back: spine groove, edges of the shoulder blades, dimples
    v=sm((y-.99)/.06)*(1-sm((y-1.40)/.06))*bk;d-=v*(.0030 if f else .0026)*ga(x,0,.0125)*(1+.5*ga(y,1.08,.07))
    if 1:
        e=(x/(1 if f else 1.22)-(.060+(1.40-y)*.20));v=bk*sm((y-1.255)/.03)*(1-sm((y-1.405)/.03));d+=v*(1 if f else 1.3)*(.0028*ga(e,0,.011)-.0022*ga(e,-.020,.012));d-=bk*.0022*np.exp(-((x-.040)/.010)**2-((y-1.000)/.010)**2)
    # kneecap: a soft shield with a shallow dip either side of it and the tendon running down to the shin
    lx=x-(.108 if f else .113);k=fr*(y>.38)*(y<.62)
    d+=k*((.0009 if f else .0024)*np.exp(-(lx/.021)**4-((y-.512)/.026)**4)-(.0007 if f else .0022)*np.exp(-((np.abs(lx)-.030)/.009)**2-((y-.492)/.022)**2)+.0010*np.exp(-(lx/.010)**2-((y-.462)/.018)**2)-.0009*np.exp(-((y-.548)/.010)**2-(lx/.026)**2))
    d=np.where(y>1.40,d*(.42 if f else .80),d*(.55 if f else 1.))
    return N*d[:,None]
