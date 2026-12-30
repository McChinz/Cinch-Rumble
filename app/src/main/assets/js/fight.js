'use strict';
/* Dane's answer to a hold, on top of the keys, set per stage next to Struggle in k.sg:
   fa = the arm that takes hold ('' none, 'la', 'ra' or 'B' for both), fl = which of Mila's limbs it goes for, ft = how hard it pulls (0 = it only holds on),
   fs = {la, ra}: a spot the player tapped, as {L limb, n upper or lower half, u how far along, d which side, in the bone's own directions}
   fd = fading: the higher, the looser the whole body gets. Head and back sag, free arms and legs go slack, eyes close, struggling and pulling get weak.
   Like the rest of the live layer nothing is written back into the keys. */
const FARM=[['','Off'],['la','Left'],['ra','Right'],['B','Both']],FLIMB=[['la','Left arm'],['ra','Right arm'],['ll','Left leg'],['rl','Right leg']];
const Fight={
 // hands only go on arms and legs: the forearm and the arm near the elbow, the shin and the lower part of the thigh
 lo:(L,n)=>n?.12:L[1]==='l'?.45:.35,hi:(L,n)=>n?.88:1,
 spot(s){return!!s&&PINL.includes(s.L)&&(s.n===0||s.n===1)&&Number.isFinite(s.u)&&Array.isArray(s.d)&&s.d.length===3&&s.d.every(Number.isFinite)?{L:s.L,n:s.n,u:clamp(+s.u,this.lo(s.L,s.n),this.hi(s.L,s.n)),d:V.norm(s.d).map(v=>+v.toFixed(3))}:null},
 fix(g,v){const o={};if(['la','ra','B'].includes(g.fa))o.fa=g.fa;if(g.ft)o.ft=v(g.ft);if(g.fd)o.fd=v(g.fd);if(PINL.includes(g.fl))o.fl=g.fl;if(g.fs&&typeof g.fs==='object'){const s={};for(const a of['la','ra']){const q=this.spot(g.fs[a]);if(q)s[a]=q}if(Object.keys(s).length)o.fs=s}return o},
 arms:g=>!g||!g.fa?[]:g.fa==='B'?['la','ra']:[g.fa],
 // the spot on Mila under a finger: [limb spot, distance off the line]. Anywhere else goes to the nearest allowed place
 tap(r,from,dir){let b=null;const far=V.mad(from,dir,9);for(const c of Solid.caps(r)){if(!c.l||c.n>1)continue;const[s,t,d]=Solid.seg(c.p,c.q,from,far),a=lerp(c.a,c.b,s),l=V.len(d),e=Math.max(0,l-a),z=t*9;if(!b||e+z*.02+(e>0?.05:0)<b.k){const u=clamp(s,this.lo(c.l,c.n),this.hi(c.l,c.n)),A=V.lerp(c.p,c.q,s),h=Math.sqrt(Math.max(0,a*a-l*l)),P=l<a?V.mad(V.mad(from,dir,t*9),dir,-h):V.sub(A,V.mul(d,a/l)),ax=V.norm(V.sub(c.q,c.p));let q=V.sub(P,A);q=V.norm(V.mad(q,ax,-V.dot(q,ax)));b={k:e+z*.02+(e>0?.05:0),off:e,s:{L:c.l,n:c.n,u,d:Q.rot(Q.conj(r.q[LIMB[c.l][c.n]]),q)}}}}return b},
 // where a spot is right now
 at(r,s,C){const c=(C||Solid.caps(r)).find(c=>c.l===s.L&&c.n===s.n),d=Q.rot(r.q[LIMB[s.L][s.n]],s.d);return V.mad(V.lerp(c.p,c.q,s.u),d,lerp(c.a,c.b,s.u))},
 // hand that points its fingers along F with the palm facing N
 hq(L,F,N){const x=L==='la'?1:-1;return Q.mul(colsQ(F,N),Q.conj(colsQ([ARMD[0]*x,ARMD[1],0],[ARMD[1]*x,-ARMD[0],0])))},
 /* Looks for the best way to take hold: many places round the limb, both ways round, and the wrist a little turned. Whatever is in reach, bends naturally and does not go
    through anybody wins. The result is kept in the directions of the limb, so the hand travels with it */
 pick(R,L,T,spot,other){const r=R[1],o=R[0],s=r.s,E=Solid.caps(o),own=Solid.caps(r),[a,b,c]=LIMB[L],H=r.w[a],R0=r.rest[L],F0=(R0.l1+R0.l2)*s,cur=r.w[c],all=[],hz=1.06*s;
  const seg=(n,us,ds)=>{const C=E.find(x=>x.l===T&&x.n===n),A=V.norm(V.sub(C.q,C.p)),bn=LIMB[T][n];let e1=V.cross(A,Math.abs(A[1])<.8?[0,1,0]:[1,0,0]);e1=V.norm(e1);const e2=V.cross(A,e1);
   for(const u of us)for(const D of ds||Array.from({length:14},(_,i)=>V.add(V.mul(e1,Math.cos(i/7*Math.PI)),V.mul(e2,Math.sin(i/7*Math.PI))))){const N=V.mul(D,-1),rad=lerp(C.a,C.b,u)*.90,P=V.lerp(C.p,C.q,u),B=V.norm(V.cross(A,N));
    for(const g of[1,-1])for(const t of[-35,0,35]){const F=Q.rot(Q.axis(N,t*D2R),V.mul(B,g)),w=V.mad(V.mad(P,D,rad+.016*hz),F,-.050*hz),v=V.sub(w,H),d=V.len(v),fd=V.mul(v,1/(d||1));let e=Math.max(0,d/F0-.97)*26+Math.max(0,.34-d/F0)*7+(1-V.dot(F,fd))*.9+V.dist(w,cur)*.7+Math.abs(t)*.004+(n?0:.12);const tip=V.mad(w,F,.09*hz);if(w[1]<.05*s)e+=(.05*s-w[1])*50;if(tip[1]<.02*s)e+=(.02*s-tip[1])*40;
     for(const x of E)if(!(x.l===T&&Math.abs(x.n-n)<2)){const z=.030*s-Solid.gap({p:w,q:V.mad(w,F,.05*hz),a:0,b:0},x);if(z>0)e+=z*30}for(const x of own)if(x.l!==L){const z=.022*s-Solid.gap({p:w,q:V.mad(w,F,.05*hz),a:0,b:0},x);if(z>0)e+=z*26}if(other)e+=Math.max(0,.11*s-V.dist(P,other))*30;all.push({e,w,F,N,D,u,n,bn,rad,d,q:this.hq(L,F,N),P})}}};
  if(spot)seg(spot.n,[spot.u],[Q.rot(o.q[LIMB[T][spot.n]],spot.d)]);else{seg(1,[.2,.35,.5,.65,.8]);seg(0,T[1]==='l'?[.62,.8,.95]:[.6,.85])}
  all.sort((x,y)=>x.e-y.e);const S=FK.grab(r),keep=r.op;let best=null;
  for(const x of all.slice(0,spot?6:12)){if(best&&x.e>best.k)break;FK.put(r,S);Human.ik(r,L,x.w,x.q);const h=Human.read(a,Q.mul(Q.conj(r.q[2]),r.q[a])),m=Q.mul(Q.conj(r.q[b]),r.q[c]),wr=2*Math.acos(Math.min(1,Math.abs(m[3])))/D2R;let k=x.e+Math.max(0,h.k-1)*3+Math.max(0,Math.abs(h.t)-85)*.03+Math.max(0,wr-50)*.045+V.dist(r.w[c],x.w)*14;const M=Solid.caps(r).filter(c=>c.l===L&&c.n<2);let pn=0;for(const y of M){for(const z of E){if(y.n===1&&z.l===T&&z.n===x.n)continue;const g=-Solid.gap(y,z)-.012;if(g>0)pn+=g}for(const z of own)if(z.l!==L&&(y.n===1||z.k!=='r'&&z.k!=='n')){const g=-Solid.gap(y,z)-.015;if(g>0)pn+=g*.7}}k+=pn*24;if(!best||k<best.k)best={k,x,el:[...r.w[b]],far:V.dist(r.w[c],x.w)}}
  FK.put(r,S);r.op=keep;const x=best.x,qb=Q.conj(o.q[x.bn]),H1=r.w[2],q2=Q.conj(r.q[2]);
  return{T,n:x.n,u:x.u,b:x.bn,p:V.mul(Q.rot(qb,V.sub(x.w,o.w[x.bn])),1/o.s),q:Q.mul(qb,x.q),N:Q.rot(qb,x.N),el:Q.rot(q2,V.sub(best.el,H1)),K:clamp((1/(x.rad+.010*s))/24,.35,1)}},
 // settings on their way to the current ones. Fading comes on slowly, like it does for a person
 ease(st,g,dt){const u=clamp(dt*3.2,0,1),w=clamp(dt*1.3,0,1);if(st.fw===undefined){st.ft=0;st.fd=0;st.fw={la:0,ra:0};st.fg={};st.fc={};st.fp3=5}st.ft=lerp(st.ft,g&&g.fa?(g.ft||0)/25:0,u);st.fd=lerp(st.fd,g?(g.fd||0)/25:0,w);if(st.fd<.002&&!(g&&g.fd))st.fd=0;const A=this.arms(g);
  // almost out cold: the hand slides off
  const out=g&&g.fd>=24&&st.fd>.86;for(const L of['la','ra']){const want=A.includes(L)&&!out?1:0,f=st.fg[L],k=want?(f&&f.id!==this.id(g,L)?.24:1):0,v=k>st.fw[L]?1.9:3.0;st.fw[L]+=clamp(k-st.fw[L],-v*dt,v*dt);if(st.fw[L]<.004&&!want){st.fw[L]=0;delete st.fg[L]}}},
 id(g,L){return JSON.stringify([g.fs&&g.fs[L]||g.fl||'ll'])},
 busy:st=>!!st.fw&&(st.fw.la+st.fw.ra+st.fd>.004),
 /* The whole body goes slack. Head and back sink the way gravity takes them, a little behind every movement. Runs on the pose before anything else is added */
 slack(R,st,S,dt,b,tie){const r=R[1],k=st.fd;if(k<.004)return;const s=r.s,E=Solid.caps(R[0]),own=Solid.caps(r),near=f=>{let m=9;for(const x of own)if(f(x))for(const y of E)m=Math.min(m,Solid.gap(x,y));return smooth(clamp(1-m/.05,0,1))},trap=near(x=>x.k==='h'||x.k==='n'),hug=near(x=>x.k==='r'||x.k==='w');
  const T=st.fr||(st.fr={});const sag=(i,deg,f)=>{const q=r.q[i],up=Q.rot(q,[0,1,0]),h=Math.hypot(up[0],up[2]);let to=h>.12?[up[0]/h*.6,-1,up[2]/h*.6]:V.add(V.mul(Q.rot(q,[0,0,1]),.7),[0,-1,0]);to=V.norm(to);const ax=V.cross(up,to),l=V.len(ax);const a=l<.02?0:Math.min(deg,Math.acos(clamp(V.dot(up,to),-1,1))/D2R*.75)*f,g=l<.02?[0,0,0]:V.mul(ax,a/l),p=T[i];/* heavy and late: the lean follows with a lag */T[i]=p?V.lerp(p,g,clamp(dt*4.5,0,1)):g;const n=V.len(T[i]);return n<1e-3?[0,0,0,1]:Q.axis(V.mul(T[i],1/n),n*D2R)};
  const w=smooth(k);S.p=V.add(S.p,[0,-.045*w*s*smooth((b.w[0][1]-.50)/.2),0]);FK.put(r,S);const turn=(i,q)=>{const p=r.q[FKP[i]];S.r[i]=Q.mul(Q.conj(p),Q.mul(q,Q.mul(p,S.r[i])))},t=st.T,n=(f,p)=>this.n(t,f,p);
  turn(1,sag(1,9,w*(1-.75*hug)));turn(2,sag(2,11,w*(1-.75*hug)));turn(3,sag(3,20,w*(1-.55*trap)));turn(4,sag(4,32,w*(1-.55*trap)));
  S.r[4]=Q.mul(S.r[4],Q.mul(Q.axis([0,0,1],(5*n(.9,3)+7)*w*(1-.6*trap)*D2R),Q.axis([0,1,0],9*n(.6,5)*w*(1-.6*trap)*D2R)));
  Human.clamp(r,S,Human.base(r,b.S));
  Live.keep(r,S,b,tie,L=>b.w[LIMB[L][2]])},
 n:(t,f,p)=>Math.sin(t*f+p)*.62+Math.sin(t*f*1.73+p*2.3)*.38,
 /* On the way out his own hands let go one after the other and planted feet slide away. What Mila holds, she keeps holding, and legs he stands on stay under him */
 letGo(R,st,tie,dt){const k=st.fd,r=R[1],E=Solid.caps(R[0]).filter(c=>c.l&&c.l[1]==='a'&&c.n>0),own=Solid.caps(r),up=1-smooth((r.w[0][1]-.42)/.2);st.kp=st.kp||{};for(const L of PINL){const y=tie[1][L],h=PINL.some(q=>tie[0][q].gw>.5&&LIMB[L].includes(tie[0][q].gb))||y.gw<.5&&own.some(c=>c.l===L&&c.n>0&&E.some(e=>Solid.gap(c,e)<.004));y.kp=st.kp[L]=st.kp[L]===undefined?(h?1:0):lerp(st.kp[L],h?1:0,clamp(dt*3,0,1));const a={la:.62,ra:.40,ll:.46,rl:.34}[L],f=smooth((k-a)/.28)*(1-y.kp)*(L[1]==='l'?up:1);y.pw*=1-f;y.gw*=1-f;y.fr=1-Math.max(y.pw,y.gw);y.sw=y.fr*(1-y.lw)*(1-y.kp*.9)}},
 // arms and legs that nothing holds hang and swing on their own weight. Legs he is standing or kneeling on only give a little
 loose(R,st,tie,B,dt){const k=smooth(st.fd);if(k<.004){st.lp.F={};return}const r=R[1],up=1-.85*smooth((B[1].w[0][1]-.42)/.22);for(const L of PINL){const y=tie[1][L],M=st.lp.F||(st.lp.F={}),w=k*y.sw*(L[1]==='l'?up:1)*(1-(st.fw[L]||0));if(w<.004||y.lie){delete M[L];continue}const J=LIMB[L],q0=J.map(i=>r.q[i]),keep=r.op;Limp.swing(r,R[0],L,M,dt);const q1=J.map(i=>r.q[i]),P=r.q[FKP[J[0]]];/* from the pose he had to where the weight takes it */let p=P,p0=P,p1=P;J.forEach((i,n)=>{const a=Q.mul(Q.conj(p0),q0[n]),b=Q.mul(Q.conj(p1),q1[n]),m=QN(Q.mul(p,Q.slerp(a,b,w)));p0=q0[n];p1=q1[n];if(n)r.w[i]=V.add(r.w[J[n-1]],Q.rot(p,V.mul(V.sub(r.J[i],r.J[J[n-1]]),r.s)));r.q[i]=m;p=m});r.op=keep;FK.hands(r)}},
 // the limb he pulls at gives a little
 tug(R,st,tie,g,dt){st.fp3+=dt*lerp(.7,2.2,((g&&g.sp!==undefined?g.sp:12))/25)*(1-.5*st.fd);const a=st.ft*(1-.8*smooth(st.fd));for(const L of['la','ra']){const f=st.fg[L],w=st.fw[L];st.fc[L]=st.fc[L]||0;if(!f)continue;const ph=st.fp3+(L==='la'?0:1.7),z=Math.pow(Math.max(0,this.n(ph,2.1,.4)),1.2)*(.55+.45*this.n(ph,.63,2));f.z=a*Math.max(0,z);const y=tie[0][f.T],r=R[0],c=LIMB[f.T][2],k=f.z*w*y.sw;if(k<.004)continue;const h=R[1].w[LIMB[L][2]],to=V.norm(V.sub(R[1].w[LIMB[L][0]],h));f.to=to;Live.ik(r,f.T,V.mad(r.w[c],to,.030*k*r.s),null)}},
 // puts the hand on. Runs near the end, when everybody is where they will be
 hand(R,st,tie,g,B,dt,first){const r=R[1],o=R[0],s=r.s,a=st.ft*(1-.8*smooth(st.fd));for(const L of['la','ra']){let w=st.fw[L];if(w<.004)continue;const[A,E,c]=LIMB[L],R0=r.rest[L],F0=(R0.l1+R0.l2)*s;
   // his own arm is in her grip: it can pull, but not leave
   const held=first?st['h'+L]=lerp(st['h'+L]||0,PINL.some(q=>tie[0][q].gw>.5&&LIMB[L].slice(1).includes(tie[0][q].gb))?1:0,clamp(dt*8,0,1)):st['h'+L]||0;
   let f=st.fg[L];if(first&&g&&Fight.arms(g).includes(L)&&(!f||f.id!==this.id(g,L)&&w<.3)){const sp=g.fs&&g.fs[L],q=L==='la'?'ra':'la',x=st.fg[q],ot=x&&x.P;f=st.fg[L]=Object.assign(this.pick(R,L,sp?sp.L:g.fl||'ll',sp,ot),{id:this.id(g,L),z:0,sl:0,nx:2.5+Math.random()*3,bad:0})}if(!f)continue;
   const qb=o.q[f.b];let p=V.add(o.w[f.b],Q.rot(qb,V.mul(f.p,o.s)));const q=Q.mul(qb,f.q),N=Q.rot(qb,f.N),H=r.w[A];f.P=p;
   if(first){const D=V.dist(p,H)/F0,wr=f.wr||0;f.D=D;if(w>.97&&f.D0===undefined){f.D0=D;f.w0=wr}/* a hold that became impossible is taken again somewhere better */if(f.D0!==undefined&&(D>Math.max(1.06,f.D0+.08)||wr>Math.max(105,f.w0+30)))f.bad+=dt;else f.bad=Math.max(0,f.bad-dt);if(f.bad>.5){f.bad=-2;if(!(g&&g.fs&&g.fs[L]))f.id='x'}
    // while he fights, the hand slips now and then and grabs again. Holding on only, it stays put
    if(a>.12){f.nx-=dt*(.35+a*.9);if(f.nx<=0&&!f.sl){f.sl=1e-6;f.nx=3+Math.random()*4}}if(f.sl){f.sl+=dt/.85;if(f.sl>=1)f.sl=0}}
   const sl=f.sl?Math.sin(Math.PI*smooth(f.sl)):0,ww=smooth(w)*(1-.9*held);p=V.mad(p,N,-(.075*(1-smooth(w))+.045*sl)*s);p=V.mad(p,Q.rot(qb,[0,1,0]),.022*sl*s);if(f.to&&a>.01){p=V.mad(p,f.to,.006*f.z*s);const t=st.T;p=V.add(p,V.mul([Math.sin(t*61+1),Math.sin(t*67+3),Math.sin(t*57+5)],.0011*f.z*s))}
   const e=V.lerp(r.w[c],p,ww);e[1]=Math.max(e[1],.035*s);/* the elbow stays where it was comfortable when he took hold, and works as he pulls */const el=V.add(r.w[2],Q.rot(r.q[2],f.el)),d=V.norm(V.sub(e,H)),x=V.sub(el,H),pole=V.mad(x,d,-V.dot(x,d)),base=r.w[E],x0=V.sub(base,H),p0=V.mad(x0,d,-V.dot(x0,d));let pl=V.lerp(p0,pole,ww);pl=V.add(pl,V.mul([this.n(st.fp3,1.6,1),this.n(st.fp3,1.9,4)+.4*f.z,this.n(st.fp3,1.4,7)],.05*a*w*s));{/* near the mat the elbow stays up */const ey=Math.min(el[1],base[1]);if(ey<.10*s)pl=V.add(pl,[0,(.10*s-ey)*1.6*ww,0])}if(V.len(pl)<.01)pl=V.add(p0,[0,-.02,0]);
   const q0=r.q[c];FK.ik(r,L,e,null,pl);r.q[c]=Q.slerp(q0,q,ww);{const m=Q.mul(Q.conj(r.q[E]),r.q[c]);f.wr=2*Math.acos(Math.min(1,Math.abs(m[3])))/D2R}const short=V.dist(r.w[c],p)/s,cl=smooth(clamp((w-.45)/.5,0,1))*(1-.65*sl)*(1-.45*smooth(st.fd))*(short>.06?.45:1)*(1-held);const i=L==='la'?0:1;r.op=[...r.op];r.op[i]=Math.max(smooth(w*2.2)*(1-held),held>.5?0:1e-3);if(r.op[i]>.98)r.op[i]=1+cl*f.K;FK.hands(r)}}
};
