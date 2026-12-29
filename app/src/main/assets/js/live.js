'use strict';
/* Struggle and pressure: motion that is added on top of the keys while a hold is on. It is set per stage of a hold, in k.sg on the key that starts the stage:
   s = how hard, w = who struggles ('D', 'A' or 'B' for both), sp = how fast
   p = pressure, pw = who applies it, ps = how fast, pl = parts (la ra ll rl body), pm = kinds (shake, tight, move). Amounts run from 0 to 25.
   Nothing here is written back into the keys. Anchored limbs stay on their spot, attached ones keep their grip, and limp ones just fall and swing. */
const SG0={s:0,w:'D',sp:12,p:0,pw:'A',ps:12,pl:['la','ra','ll','rl'],pm:['shake','tight']};
const lieOf=(k,n,L)=>k.lie&&k.lie[n]&&k.lie[n][L];
/* A limp limb hangs from the hip or shoulder with no strength of its own. If there is nothing under it, it dangles. If the mat or a body is under it, it rests there and
   slides along when its owner moves. K and F are the knee and foot (or elbow and hand). The solver only pulls down, keeps the bones their length, and keeps both points
   out of the mat and out of bodies. vel = momentum, for limbs that swing while a move plays */
const Limp={
 rad:L=>L[1]==='l'?[.058,.050]:[.042,.034],
 // what a limb can lie on: the other wrestler, and for arms also its owner's own trunk. A limb that starts deeper than touching may stay that deep
 solids(r,o,L,P){const s=r.s,q=this.rad(L),C=(o?Solid.caps(o):[]).concat(L[1]==='a'?Solid.caps(r).filter(c=>!c.l&&c.k!=='h'&&c.k!=='n'):[]);return C.map(c=>({c,m:P.map((p,i)=>{const[d,rc]=this.out(c,p);return Math.min(rc*.94+(i===2?(q[0]+q[1])/2:q[i])*s,Math.max(d,.01))})}))},
 out(c,p){const u=V.sub(c.q,c.p),t=clamp(V.dot(V.sub(p,c.p),u)/(V.dot(u,u)||1e-9),0,1),v=V.sub(p,V.mad(c.p,u,t));return[V.len(v),lerp(c.a,c.b,t),v]},
 fit(r,L,H,K,F,S,n,g,wet){const R=r.rest[L],s=r.s,l1=R.l1*s,l2=R.l2*s,q=this.rad(L),yk=q[0]*s,yf=q[1]*s,mn=Math.abs(l1-l2)+.05,on=[false,false];
  for(let z=0;z<n;z++){if(g){K[1]-=g;F[1]-=g}
   for(const{c,m}of S){const M=[(K[0]+F[0])/2,(K[1]+F[1])/2,(K[2]+F[2])/2];for(const[p,k]of[[K,0],[F,1],[M,2]]){const[d,,v]=this.out(c,p);if(d>=m[k]||d<1e-5)continue;const e=(m[k]-d)/d;if(k<2){for(let i=0;i<3;i++)p[i]+=v[i]*e;on[k]=true}else for(let i=0;i<3;i++){K[i]+=v[i]*e*.8;F[i]+=v[i]*e*.8}}}
   {const d=V.sub(K,H),l=V.len(d)||1e-6,e=l1/l;for(let i=0;i<3;i++)K[i]=H[i]+d[i]*e}
   if(K[1]<yk){K[1]=yk;on[0]=true;const dy=H[1]-yk,h=Math.sqrt(Math.max(1e-6,l1*l1-dy*dy)),x=K[0]-H[0],w=K[2]-H[2],l=Math.hypot(x,w)||1e-6;if(dy<l1){K[0]=H[0]+x/l*h;K[2]=H[2]+w/l*h}}
   {const d=V.sub(F,K),l=V.len(d)||1e-6,e=l2/l;for(let i=0;i<3;i++)F[i]=K[i]+d[i]*e}
   if(F[1]<yf){F[1]=yf;on[1]=true;const dy=K[1]-yf,h=Math.sqrt(Math.max(1e-6,l2*l2-dy*dy)),x=F[0]-K[0],w=F[2]-K[2],l=Math.hypot(x,w)||1e-6;if(Math.abs(dy)<l2){F[0]=K[0]+x/l*h;F[2]=K[2]+w/l*h}}
   // a knee or elbow only folds so far
   {const d=V.sub(F,H),l=V.len(d);if(l<mn&&l>1e-5)for(let i=0;i<3;i++)F[i]=H[i]+d[i]*mn/l}}
  return on},
 // turns the solved points into joint rotations. A limb that hangs nearly straight keeps its knee or elbow pointing the way it already did
 set(r,L,K,F){const[a]=LIMB[L],H=r.w[a],n0=Q.rot(r.q[a],FK.hinge(r,L)),d=V.norm(V.sub(F,H)),P=V.sub(K,H),p=V.mad(P,d,-V.dot(P,d));FK.ik(r,L,F,null,V.add(p,V.mul(V.norm(V.cross(n0,d)),.022)))},
 // the resting place for a pose, always the same for the same pose. ref = {k, f, h}: knee, foot and hip when it was let go
 rest(r,o,L,ref,sc=1,n=26){const[a]=LIMB[L],H=r.w[a],m=v=>V.mul(v,sc),h0=m(ref.h),d=V.sub(H,h0),go=(p,y)=>{p=m(p);/* lying on the mat it is dragged behind the hip, in the air it goes along with it */const w=smooth((p[1]-y-.02)/.05),k=lerp(.72,1,w);return[p[0]+d[0]*k,p[1]+d[1]*w,p[2]+d[2]*k]},q=this.rad(L),K=go(ref.k,q[0]*r.s),F=go(ref.f,q[1]*r.s),M=V.lerp(K,F,.5);this.fit(r,L,H,K,F,this.solids(r,o,L,[K,F,M]),n,.012*r.s);this.set(r,L,K,F)},
 // swings on from the last frame
 swing(r,o,L,st,dt){const[a,b,c]=LIMB[L],H=r.w[a];let v=st[L];if(!v||V.dist(v.h,H)>.30||dt<=0){st[L]={h:[...H],K:[...r.w[b]],F:[...r.w[c]],vk:[0,0,0],vf:[0,0,0]};return}
  const n=clamp(Math.ceil(dt/.010),1,5),h=dt/n,S=this.solids(r,o,L,[v.K,v.F,V.lerp(v.K,v.F,.5)]);for(let z=1;z<=n;z++){const Hz=V.lerp(v.h,H,z/n),k0=v.K,f0=v.F,air=Math.exp(-2.6*h),K=V.mad(k0,v.vk,h),F=V.mad(f0,v.vf,h);K[1]-=9.8*h*h;F[1]-=9.8*h*h;const on=this.fit(r,L,Hz,K,F,S,3,0),lim=x=>clamp(x,-3.2,3.2);
   v.vk=V.mul(V.sub(K,k0),air/h).map(lim);v.vf=V.mul(V.sub(F,f0),air/h).map(lim);/* rubbing on the mat or on someone takes the speed out */if(on[0])v.vk=V.mul(v.vk,Math.exp(-16*h));if(on[1])v.vf=V.mul(v.vf,Math.exp(-16*h));v.K=K;v.F=F}
  v.h=[...H];this.set(r,L,v.K,v.F)}};
const layLimb=(r,o,L,ref,sc)=>Limp.rest(r,o,L,ref,sc);
const Live={
 on:g=>!!g&&(g.s>0||g.p>0),
 // slow wandering between -1 and 1 that never quite repeats
 n:(t,f,p)=>Math.sin(t*f+p)*.62+Math.sin(t*f*1.73+p*2.3)*.38,
 fresh:()=>({s:[0,0],p:[0,0],ph:3,pp:1,T:0,pl:{},pm:{},fp:null,fq:null,lp:{A:{},D:{}},wr:{},dr:{}}),
 // what a limb is tied to at this moment
 tie(c,n,L,t){const{a,b}=Clip.trk(c,n,LIMB[L],t+1e-6),one=a===b||t<=a.t+1e-4,q=f=>{const x=f(a),y=one?x:f(b);return x&&y?x:null};return{pin:q(k=>k.pin[n][L]),lie:q(k=>lieOf(k,n,L)),grab:a.grab[n][L]||!one&&b.grab[n][L]||null}},
 // limb solve with a steady bend: the knee or elbow keeps the side it is on, however straight the limb is, and can be pushed a little
 ik(r,L,e,qe,sh){const[a,,c]=LIMB[L],H=r.w[a],n0=Q.rot(r.q[a],FK.hinge(r,L)),od=V.norm(V.sub(r.w[c],H)),P=V.norm(V.cross(n0,od)),b=r.w[LIMB[L][1]],v=V.sub(b,H),k=Math.max(.09,V.len(V.mad(v,od,-V.dot(v,od))));FK.ik(r,L,e,qe,sh?V.add(V.mul(P,k),sh):V.mul(P,k))},
 // moves both rigs on from the pose they are in. st = memory between frames, g = the settings of this stage (or nothing: it fades out)
 step(c,t,R,st,g,dt){const u=clamp(dt*3.2,0,1),G={...SG0,...(g||{})},live=this.on(g),S0=live?G.s/25:0,P0=live?G.p/25:0;for(const j of[0,1]){const n='AD'[j];st.s[j]=lerp(st.s[j],G.w===n||G.w==='B'?S0:0,u);st.p[j]=lerp(st.p[j],G.pw===n||G.pw==='B'?P0:0,u)}
  const N=['A','D'],tie=N.map(n=>Object.fromEntries(PINL.map(L=>[L,this.tie(c,n,L,t)]))),B=R.map(r=>({w:r.w.slice(0,17).map(v=>[...v]),q:r.q.slice(0,17),S:FK.grab(r)})),
   turned=(j,b)=>Q.mul(R[j].q[b],Q.conj(B[j].q[b])),carry=(j,b,p)=>V.add(R[j].w[b],Q.rot(turned(j,b),V.sub(p,B[j].w[b])));
  if(st.s[0]+st.s[1]+st.p[0]+st.p[1]>=.006)this.move(R,st,G,dt,u,{B,tie,turned,carry});
  let any=false;for(const j of[0,1])for(const L of PINL){const M=st.lp[N[j]];if(tie[j][L].lie){any=true;Limp.swing(R[j],R[1-j],L,M,dt)}else delete M[L]}
  // grips last, on both sides, because what they hold may have moved
  if(any||st.s[0]+st.s[1]+st.p[0]+st.p[1]>=.006)for(let z=0;z<2;z++)for(const j of[0,1])for(const L of PINL){const y=tie[j][L];if(!y.grab)continue;const c1=LIMB[L][2],b=y.grab.b;this.ik(R[j],L,carry(1-j,b,B[j].w[c1]),Q.mul(turned(1-j,b),B[j].q[c1]))}
  // grips that come up short calm things down until arms and legs can reach again
  let er=0;for(const j of[0,1])for(const L of PINL){const y=tie[j][L];if(y.grab){const c1=LIMB[L][2];er=Math.max(er,V.dist(R[j].w[c1],carry(1-j,y.grab.b,B[j].w[c1])))}}st.lim=clamp((st.lim===undefined?1:st.lim)*(er>.014?Math.exp(-dt*5*Math.min(3,er/.014)):1)+(er<.009?dt*.22:0),.12,1);
  // and nobody ends up inside the mat
  if(R.some((r,j)=>r.w.slice(0,17).some((v,i)=>v[1]<Math.min(B[j].w[i][1],.03)-.004)))Solid.floor(R,B.map(b=>b.w.map(v=>v[1])))},
 move(R,st,G,dt,u,{B,tie,turned,carry}){for(const k of['la','ra','ll','rl','body'])st.pl[k]=lerp(st.pl[k]||0,G.pl.includes(k)?1:0,u);for(const k of['shake','tight','move'])st.pm[k]=lerp(st.pm[k]||0,G.pm.includes(k)?1:0,u);
  st.ph+=dt*lerp(.55,2.1,G.sp/25);st.pp+=dt*lerp(.5,2.0,G.ps/25);st.T+=dt;
  const C=R.map(r=>Solid.caps(r)),T=B.map(b=>({p:[...b.S.p],r:[...b.S.r],h:[...b.S.h]})),trunk=x=>!x.l,bone=x=>x.l?LIMB[x.l][x.n]:{p:0,w:1,r:2,n:3,h:4}[x.k],ax=(v,d)=>Q.axis(v,d*D2R);
  // closest parts of two bodies: [gap, the other body's bone]
  const near=(j,f,h)=>{let m=9,b=0;for(const x of C[j])if(f(x))for(const y of C[1-j])if(h(y)){const d=Solid.gap(x,y);if(d<m){m=d;b=bone(y)}}return[m,b]},touch=(d,w)=>smooth(clamp(1-d/w,0,1));
  const act=[0,1].filter(j=>st.s[j]>.004);
  // ---- the one who struggles: hips buck and roll, the back bends, the head turns
  for(const j of act){const r=R[j],s=r.s,b=B[j],o=j*7.7,ph=st.ph,n=(f,p)=>this.n(ph,f,p+o),burst=.42+.58*smooth(.5+.75*n(.71,.4)),a=Math.pow(st.s[j],.85)*burst*(st.lim===undefined?1:st.lim),q0=b.q[0],flat=v=>{const l=Math.hypot(v[0],v[2]);return l>.05?[v[0]/l,0,v[2]/l]:[0,0,0]},X=Q.rot(q0,[1,0,0]),Y=Q.rot(q0,[0,1,0]),Z=Q.rot(q0,[0,0,1]),low=1-smooth((b.w[0][1]-.42)/.25);
   const up=Math.pow(Math.max(0,n(2.3,.2)),1.25),d=V.mul(V.add([0,up*lerp(.020,.105,low)-.006*(1-up),0],V.add(V.mul(flat(X),.062*n(1.55,1.1)),V.mul(flat(Math.abs(Y[1])>.7?Z:Y),.030*n(1.13,2.6)))),a*s);
   // a trapped head, or shoulders on the mat, stay where they are: the rest of the body swings about them
   const[hg]=near(j,x=>x.k==='h'||x.k==='n',y=>!!y.l),trap=touch(hg,.05),pv=Math.max(trap*.95,(1-smooth((b.w[2][1]-.16)/.16))*.85),H=b.w[3],P1=V.add(b.w[0],d),sw=FK.between(V.sub(b.w[0],H),V.sub(P1,H)),tw=Q.mul(ax(Y,11*a*n(1.31,3.3)),Q.mul(ax(Z,8*a*n(1.05,.7)),ax(X,7*a*n(1.62,4.1))));
   const S=T[j];S.r[0]=Q.mul(tw,Q.mul(Q.slerp([0,0,0,1],sw,pv),S.r[0]));S.p=P1;
   for(const[i,k]of[[1,.9],[2,1.1]])S.r[i]=Q.mul(S.r[i],Q.mul(ax([1,0,0],8*a*k*n(1.47,i*2.2)),Q.mul(ax([0,1,0],-7*a*k*n(1.31,3.3+i*.35)),ax([0,0,1],8*a*k*n(1.19,i*1.7+.9)))));
   const hk=a*lerp(1,.5,trap);S.r[3]=Q.mul(S.r[3],Q.mul(ax([0,1,0],13*hk*n(1.9,.3)),ax([1,0,0],7*hk*n(2.2,2.8))));S.r[4]=Q.mul(S.r[4],Q.mul(ax([0,1,0],17*hk*n(1.9,.6)),Q.mul(ax([1,0,0],9*hk*n(2.4,1.2)),ax([0,0,1],9*hk*n(1.6,5)))));
   FK.put(r,S);const wander=V.mul([n(1.4,8),Math.max(0,n(1.7,9))*.6,n(1.2,10)],.014*a*s),e=V.sub(r.w[3],V.add(H,wander));S.p=V.mad(S.p,e,-pv);
   // limbs that are free kick and push a little
   for(const L of PINL){const y=tie[j][L];if(y.pin||y.lie||y.grab||b.w[LIMB[L][2]][1]<.13)continue;const[x1,x2]=LIMB[L],f=PINL.indexOf(L)*1.9,k=a*(L[1]==='a'?1.25:.8),[lg]=near(j,x=>x.l===L,()=>true),fr=lerp(1,.35,touch(lg,.04));S.r[x1]=Q.mul(S.r[x1],Q.mul(ax([1,0,0],9*k*fr*n(1.8,f)),ax([0,0,1],7*k*fr*n(1.5,f+2))));S.r[x2]=Q.mul(S.r[x2],ax(FK.hinge(r,L),-9*k*fr*Math.max(-.4,n(2.1,f+4))))}
   this.keep(r,S,b,tie[j],L=>b.w[LIMB[L][2]])}
  // ---- pressure through the body: it leans in, trembles and shifts
  const pulse=j=>{const v=.5-.5*Math.cos(st.pp*2.7+j);return v*v*(3-2*v)};
  for(const j of[0,1]){const k=st.p[j]*st.pl.body*(st.lim===undefined?1:st.lim);if(k<.004)continue;const r=R[j],S=T[j],q=(f,p)=>Math.sin(st.T*f+p),tr=k*st.pm.shake,tg=k*st.pm.tight*pulse(j),mv=k*st.pm.move;S.r[1]=Q.mul(S.r[1],ax([1,0,0],5*tg+.8*tr*q(63,1)+5*mv*this.n(st.pp,.9,1)));S.r[2]=Q.mul(S.r[2],Q.mul(ax([1,0,0],5*tg+1.1*tr*q(71,2)),Q.mul(ax([0,0,1],.8*tr*q(67,3)+6*mv*this.n(st.pp,.8,3)),ax([0,1,0],6*mv*this.n(st.pp,.7,5)))));S.r[4]=Q.mul(S.r[4],ax([1,0,0],-5*tg+1.4*tr*q(59,4)));S.p=V.add(S.p,V.mul(V.add([0,-.006*tg,0],V.mul(Q.rot(B[j].q[0],[1,0,0]),.030*mv*this.n(st.pp,.75,7)+.0012*tr*q(69,6))),r.s));this.keep(r,S,B[j],tie[j],L=>carry(1-j,tie[j][L].grab.b,B[j].w[LIMB[L][2]]))}
  // ---- the other one goes along with it: hips resting on a body that bucks are thrown and tilted, a little late, while head and chest try to stay level
  for(const j of act){const o=1-j;if(st.s[o]>.004&&j>o)continue;const r=R[o],b=B[o],[g1,b1]=near(o,x=>x.k==='p'||x.k==='w'||x.l&&x.l[1]==='l'&&x.n===0,y=>trunk(y)&&y.k!=='h'&&y.k!=='n'),[g2,b2]=near(o,x=>true,y=>y.k==='h'||y.k==='n'||y.k==='r'||!!y.l),top=b.w[0][1]>B[j].w[0][1]+.04?1:.55,k1=touch(g1,.07)*.92*top,k2=touch(g2,.05)*.30,use1=k1>=k2,k=use1?k1:k2,bn=use1?b1:b2;
   const goal=V.mul(V.sub(carry(j,bn,b.w[0]),b.w[0]),k),gq=Q.slerp([0,0,0,1],turned(j,bn),k*.62),w=clamp(dt*13,0,1);st.fp=st.fp?V.lerp(st.fp,goal,w):goal;st.fq=st.fq?Q.slerp(st.fq,gq,w):gq;
   const S=T[o],q0=Q.mul(st.fq,S.r[0]);let last=q0;S.p=V.add(S.p,st.fp);const wq=[S.r[0]];for(const i of[1,2,3,4])wq[i]=Q.mul(wq[FKP[i]],S.r[i]);S.r[0]=q0;for(const[i,f]of[[1,.62],[2,.38],[3,.25],[4,.12]]){const x=Q.mul(Q.slerp([0,0,0,1],st.fq,f),wq[i]);S.r[i]=Q.mul(Q.conj(last),x);last=x}
   this.keep(r,S,b,tie[o],L=>carry(j,tie[o][L].grab.b,b.w[LIMB[L][2]]));
   // arms and legs that are wrapped round the other one follow what they are wrapped round
   for(const L of PINL){const y=tie[o][L];if(y.pin||y.lie||y.grab)continue;const c1=LIMB[L][2],[g,bb]=near(o,x=>x.l===L,()=>true),f=touch(g,.06)*.85,id=o+L,off=V.sub(carry(j,bb,b.w[c1]),b.w[c1]),pv=st.wr[id];st.wr[id]=pv?V.lerp(pv,off,clamp(dt*11,0,1)):off;if(f>.02){const e=V.lerp(r.w[c1],V.add(b.w[c1],st.wr[id]),f);e[1]=Math.max(e[1],Math.min(b.w[c1][1],.05));this.ik(r,L,e,null)}}}
  // ---- pressure through the limbs
  for(const j of[0,1]){if(st.p[j]<.004)continue;const r=R[j],s=r.s;for(const L of PINL){const k=st.p[j]*st.pl[L];if(k<.004)continue;const[a,b,c1]=LIMB[L],y=tie[j][L],f=PINL.indexOf(L)*1.7+j,q=(w,p)=>Math.sin(st.T*w+p+f);let d=9,dir=null;const C2=Solid.caps(r).filter(x=>x.l===L);for(const x of C2)for(const z of C[1-j]){const e=Solid.gap(x,z);if(e<d){d=e;const v=V.sub(V.lerp(z.p,z.q,Solid.T),V.lerp(x.p,x.q,Solid.S)),l=V.len(v);dir=l>1e-4?V.mul(v,1/l):null}}
    {const id=j+L,g0=V.mul(dir||[0,0,0],touch(d,.12)),pv=st.dr[id];dir=st.dr[id]=pv?V.lerp(pv,g0,clamp(dt*7,0,1)):g0}
    const lm=st.lim===undefined?1:st.lim,tg=k*st.pm.tight*(.30+.95*pulse(j)),tr=k*st.pm.shake,mv=k*st.pm.move*lm,sh=V.mul([q(66,0)+.5*q(91,1),q(73,2)+.5*q(83,4),q(61,3)+.5*q(97,5)],.0042*tr*s),m=V.mul([this.n(st.pp,1.1,f),this.n(st.pp,1.3,f+2)*.7,this.n(st.pp,.95,f+4)],.052*mv*s),pull=dir?V.mul(dir,.034*tg*s):[0,0,0],knee=V.add(r.w[b],V.add(V.mul(sh,1.25),V.add(V.mul(m,.7),pull)));
    if(y.lie)continue;const hold=y.pin||y.grab,e=hold?[...r.w[c1]]:V.add(r.w[c1],V.add(sh,V.add(m,V.mul(pull,.9))));if(!hold)e[1]=Math.max(e[1],Math.min(B[j].w[c1][1],L[1]==='l'?.07:.035));this.ik(r,L,e,hold?r.q[c1]:null,V.sub(knee,r.w[b]))}}},
 // puts a changed body down properly: nothing through the mat, anchored limbs back on their spot, resting ones still resting
 keep(r,S,b,tie,tg){FK.put(r,S);let up=0;for(const i of[0,1,2,3,4,5,8,11,14])up=Math.max(up,Math.min(b.w[i][1],.115*r.s)-r.w[i][1]);if(up>0)S.p=V.add(S.p,[0,up,0]);
  for(let z=0;z<3;z++){FK.put(r,S);let far=false;for(const L of PINL){if(!tie[L].pin&&!(tg&&tie[L].grab))continue;const R=r.rest[L],[a,,c]=LIMB[L],d=V.sub(tie[L].pin?b.w[c]:tg(L),r.w[a]),D=V.len(d),m=(R.l1+R.l2)*r.s*.992;if(D>m){S.p=V.add(S.p,V.mul(d,(D-m)/D));far=true}}if(!far)break}
  FK.put(r,S);for(const L of PINL){const y=tie[L],c=LIMB[L][2];if(y.pin)this.ik(r,L,b.w[c],b.q[c]);else if(y.lie)continue;else if(!y.grab&&b.w[c][1]<.13){/* a hand or foot that happens to rest on the mat scrapes along a little */const t=V.lerp(b.w[c],r.w[c],.22);t[1]=Math.max(b.w[c][1],Math.min(r.w[c][1],b.w[c][1]+.02));this.ik(r,L,t,null)}}}
};
