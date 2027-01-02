'use strict';
// Pose -> skeleton. A pose is torso placement plus four IK limb targets.
const LIMB={la:[B.uaL,B.faL,B.haL],ra:[B.uaR,B.faR,B.haR],ll:[B.thL,B.shL,B.ftL],rl:[B.thR,B.shR,B.ftR]};
const colsQ=(d,n)=>Q.fromCols(d,n,V.cross(d,n));
// The outline of each foot with whatever shoe is on it: the outermost points of the real mesh in 66 directions, from the ankle joint
const SOLE=new WeakMap();function solePts(b){if(!b.p||!b.b||!b.w)return null;let o=SOLE.get(b.p);if(o)return o;const D=[];for(let i=0;i<66;i++){const y=1-2*(i+.5)/66,a=i*2.39996,c=Math.sqrt(1-y*y);D.push([c*Math.cos(a),y,c*Math.sin(a)])}
 o=[13,16].map(j=>{const best=D.map(()=>[-9,-1]),J=b.J[j];for(let v=0,n=b.p.length/3;v<n;v++){let w=0;for(let k=0;k<4;k++)if(b.b[v*4+k]===j)w+=b.w[v*4+k];if(w<.75)continue;const x=b.p[v*3]-J[0],y=b.p[v*3+1]-J[1],z=b.p[v*3+2]-J[2];for(let d=0;d<66;d++){const e=x*D[d][0]+y*D[d][1]+z*D[d][2];if(e>best[d][0]){best[d][0]=e;best[d][1]=v}}}
  return[...new Set(best.map(e=>e[1]))].filter(v=>v>=0).map(v=>[b.p[v*3]-J[0],b.p[v*3+1]-J[1],b.p[v*3+2]-J[2]])});SOLE.set(b.p,o);return o}
class Rig{
 constructor(body,scale){this.hs=body.hs;this.heel=body.heel||0;this.point=body.flat?24:body.heel?12:35;this.nk=body.nk||0;this.J=body.J;this.sole=solePts(body);this.s=scale;this.q=[];this.w=[];for(let i=0;i<33;i++){this.q[i]=[0,0,0,1];this.w[i]=[...this.J[i]]}
  this.mat=new Float32Array(33*12);this.rest={};
  for(const k in LIMB){const[a,b,c]=LIMB[k],J=this.J,arm=k[1]==='a',d1=V.norm(V.sub(J[b],J[a])),d2=V.norm(V.sub(J[c],J[b])),pole=arm?[0,0,-1]:[0,0,1];
   const n=V.norm(V.cross(d1,pole)),n2=V.norm(V.cross(d2,pole)),o=x=>V.norm(V.cross(V.cross(x[0],x[1]),x[0]));
   this.rest[k]={l1:V.dist(J[a],J[b]),l2:V.dist(J[b],J[c]),q1:Q.conj(colsQ(d1,o([d1,n]))),q2:Q.conj(colsQ(d2,o([d2,n2])))}}}
 pt(i,off){return V.add(this.w[i],Q.rot(this.q[i],V.mul(off,this.s)))}
 torso(S){const{J,s,q,w}=this,ch=(p,c,r,cut=0)=>{q[c]=Q.mul(q[p],r);const o=V.sub(J[c],J[p]);o[1]-=cut;w[c]=V.add(w[p],Q.rot(q[p],V.mul(o,s)))};
  w[0]=S.p;q[0]=S.q;const e=(a,k)=>Q.mul(Q.mul(Q.axis([0,1,0],a[2]*D2R*k),Q.axis([0,0,1],a[1]*D2R*k)),Q.axis([1,0,0],a[0]*D2R*k));
  ch(0,1,e(S.s,.5));ch(1,2,e(S.s,.5));ch(2,3,e(S.h,.45),0);ch(3,4,e(S.h,.55),0);
  for(const k in LIMB){const[a]=LIMB[k],p=k[1]==='a'?2:0;w[a]=V.add(w[p],Q.rot(q[p],V.mul(V.sub(J[a],J[p]),s)))}}
 limb(k,t,pole,flat){const[a,b,c]=LIMB[k],{q,w,s}=this,R=this.rest[k],l1=R.l1*s,l2=R.l2*s;let d=V.sub(t,w[a]),L=V.len(d);d=V.norm(d);
  if(k[1]==='a'){const pull=clamp((L-(l1+l2)*.97),0,.06);w[a]=V.mad(w[a],d,pull);L-=pull}
  L=clamp(L,Math.abs(l1-l2)+.06,(l1+l2)*.995);let n=V.cross(d,pole);if(V.len(n)<.01)n=V.cross(d,[.3,.2,.9]);n=V.norm(n);
  let m=V.norm(V.cross(n,d));const ca=clamp((l1*l1+L*L-l2*l2)/(2*l1*L),-1,1),sa=Math.sqrt(1-ca*ca);
  // keep knees and elbows on top of the mat by swinging them around the limb axis
  const cy=w[a][1]+d[1]*l1*ca,rr=l1*sa,mn=(k[1]==='a'?.04:.062)*s;if(rr>1e-4&&cy+rr*m[1]<mn){const am=Math.hypot(m[1],n[1])||1e-6,p0=Math.atan2(n[1],m[1]),c=clamp((mn-cy)/(rr*am),-1,1),o=Math.acos(c),w1=x=>Math.atan2(Math.sin(x),Math.cos(x)),a1=w1(p0+o),a2=w1(p0-o),f=Math.abs(a1)<Math.abs(a2)?a1:a2,C=Math.cos(f),Z=Math.sin(f),m2=V.add(V.mul(m,C),V.mul(n,Z));n=V.add(V.mul(n,C),V.mul(m,-Z));m=m2}
  w[b]=V.add(w[a],V.add(V.mul(d,l1*ca),V.mul(m,l1*sa)));w[c]=V.mad(w[a],d,L);
  const d1=V.norm(V.sub(w[b],w[a])),d2=V.norm(V.sub(w[c],w[b]));q[a]=Q.mul(colsQ(d1,n),R.q1);q[b]=Q.mul(colsQ(d2,n),R.q2);
  if(k[1]==='a'){q[c]=q[b];const i=k[0]==='l'?0:1,e=(this.op=this.op||[0,0])[i]=smooth((Math.abs(flat)-.35)/.4);
   if(flat>0){const sx=i?-1:1,up=Q.rot(q[2],[0,1,0]),k=clamp(flat-1,0,1),F=V.norm([up[0]*(1-k)+d2[0]*(.35+k),0,up[2]*(1-k)+d2[2]*(.35+k)]);/* above 1: the forearm lies on the mat too, so the hand follows it */q[c]=Q.slerp(q[b],Q.mul(colsQ(F,[0,-1,0]),Q.conj(colsQ([ARMD[0]*sx,ARMD[1],0],[ARMD[1]*sx,-ARMD[0],0]))),Math.min(1,flat))}
   // negative: a relaxed open hand, palm up, straight on from the forearm
   else if(flat<0){const sx=i?-1:1,F=V.norm([d2[0],d2[1]*.5,d2[2]]),N=V.norm(V.mad([0,1,0],F,-F[1]));q[c]=Q.slerp(q[b],Q.mul(colsQ(F,N),Q.conj(colsQ([ARMD[0]*sx,ARMD[1],0],[ARMD[1]*sx,-ARMD[0],0]))),-flat)}
   q[25+i]=q[c];w[25+i]=w[c]}
  else{let r=Q.mul(q[b],Q.axis([1,0,0],this.point*D2R));if(flat>0){let f=Q.rot(q[b],[0,0,1]);f=V.norm([f[0],0,f[2]]);r=Q.slerp(r,Q.look([0,1,0],f),flat)}q[c]=r}}
 // long hair: a two-link chain with gravity that slides over the head, neck, back and mat
 tail(dt){this.bobOn=!!(this.look&&bobOf(this.look));if(this.bobOn)this.bob(dt);const s=this.s*this.hs,J=this.J,o=V.add(this.w[4],Q.rot(this.q[4],V.mul(V.sub(J[17],J[4]),s))),L=[V.dist(J[17],J[18])*s,.17*s],dn=Q.rot(this.q[4],[0,-1,0]),bk=Q.rot(this.q[4],[0,0,-1]),h=clamp(dt,0,.04);
  let T=this.tp;if(!T||V.dist(T[0],o)>.7){T=this.tp=[V.mad(o,dn,L[0]),V.mad(o,dn,L[0]+L[1])];this.tv=[[0,0,0],[0,0,0]]}
  const back=Q.rot(this.q[2],[0,0,-1]),sp=[[this.pt(4,[0,.1,-.005]),.09*s],[this.w[3],.055*s],[V.lerp(this.w[2],this.w[3],.8),.09*s],[V.lerp(this.w[2],this.w[3],.45),.122*s],[V.lerp(this.w[2],this.w[3],.1),.118*s],[this.w[5],.075*s],[this.w[8],.075*s]];
  const N=T.map((p,i)=>V.mad(p,V.mul(V.add(this.tv[i],[0,-9.8*h,0]),Math.exp(-4.6*h)),h));
  for(let k=0;k<4;k++){N[0]=V.mad(o,V.norm(V.sub(N[0],o)),L[0]);N[1]=V.mad(N[0],V.norm(V.sub(N[1],N[0])),L[1]);for(let i=0;i<2;i++){for(const[c,r]of sp){const d=V.sub(N[i],c),l=V.len(d);if(l<r)N[i]=V.mad(c,V.norm(V.mad(d,i?back:bk,.03)),r)}N[i][1]=Math.max(N[i][1],.035)}}
  if(h>.004)this.tv=N.map((p,i)=>V.mul(V.sub(p,T[i]),1/h).map(x=>clamp(x,-3,3)));this.tp=N;{const a=this.tv,q=this.hv||(this.hv=[0,0,0,0]),u=clamp(h*14,0,1);for(let i=0;i<3;i++)q[i]=lerp(q[i],clamp((a[0][i]*.35+a[1][i]*.65)*.030,-.055,.055),u);q[3]=.0045+Math.hypot(q[0],q[1],q[2])*.22}
  const f=Q.rot(this.q[4],[0,0,1]),al=Q.rot(this.q[4],[0,1,0]),ori=d=>{const y=V.mul(V.norm(d),-1);return Q.look(y,Math.abs(V.dot(y,f))>.95?al:f)};this.w[17]=o;this.q[17]=ori(V.sub(N[0],o));this.w[18]=N[0];this.q[18]=ori(V.sub(N[1],N[0]))}
 /* A bob: 16 strands round the head, each fixed at the temple line, with a point halfway and one at the tips. They hang by gravity, spring back to the cut, trail a little when the
    head turns, and slide over the face, neck, shoulders, the other wrestler and the mat. The shader moves every hair by the strands nearest to it */
 bob(dt){const NB=16,s=this.s*this.hs,q=this.q[4],o=this.w[4],J=this.J,j4=J[4],B=this.bb||(this.bb=(()=>{const R=[];for(let i=0;i<NB;i++){const a=i/NB*2*Math.PI,S=Math.sin(a),C=Math.cos(a);R.push([[S*.080,1.700,-.012+C*.098],[S*.088,1.622,-.014+C*.100],[S*.092,1.545,-.016+C*.102]].map(p=>V.sub(p,j4)))}
   return{R,off:new Float32Array(NB*6),p:null,v:null,o:null,ok:null}})()),W=B.R.map(r=>r.map(p=>V.add(o,Q.rot(q,V.mul(p,s))))),h0=clamp(dt,0,.04);
  // head and neck as balls that move with the head, and the body below
  const hd=[[0,1.722,-.010,.079],[0,1.700,.012,.076],[0,1.664,.022,.062],[0,1.640,.040,.046]].map(([x,y,z,r])=>[V.add(o,Q.rot(q,V.mul(V.sub([x,y,z],j4),s))),r*s]),w=this.w,bd=[[V.lerp(w[3],w[4],.75),.050*s],[V.lerp(w[3],w[4],.25),.052*s],[w[3],.058*s],[V.lerp(w[2],w[3],.75),.080*s],[V.lerp(w[2],w[5],.72),.074*s],[V.lerp(w[2],w[8],.72),.074*s],[V.lerp(w[2],w[5],.95),.070*s],[V.lerp(w[2],w[8],.95),.070*s]],sp=[...hd,...bd];
  if(!B.ok){/* what already touches when she just stands there is allowed */const z=(a,b,u)=>V.lerp(J[a],J[b],u),n=[[0,1.722,-.010],[0,1.700,.012],[0,1.664,.022],[0,1.640,.040],z(3,4,.75),z(3,4,.25),J[3],z(2,3,.75),z(2,5,.72),z(2,8,.72),z(2,5,.95),z(2,8,.95)];B.ok=B.R.map(r=>r.map(p=>n.map(c=>V.dist(V.add(p,j4),c)*s-.004)))}
  if(!B.p||V.dist(B.o,o)>.5){B.p=W.map(r=>[[...r[1]],[...r[2]]]);B.v=W.map(()=>[[0,0,0],[0,0,0]]);B.w=W}B.o=[...o];
  const foe=(this.foe||[]).filter(c=>{const u=V.sub(c.q,c.p),t=clamp(V.dot(V.sub(o,c.p),u)/(V.dot(u,u)||1e-9),0,1);return V.dist(o,V.mad(c.p,u,t))<.34+Math.max(c.a,c.b)}),L=.078*s,
   // gravity only counts for how far the head is tipped, so standing up the cut hangs exactly as it was made
   dh=Q.rot(q,[0,-1,0]),G=V.mul(V.sub([0,-1,0],dh),9.8),N=h0>0?Math.max(1,Math.ceil(h0/.0085)):0,h=N?h0/N:0;
  for(let z=1;z<=N;z++){const u=z/N;for(let i=0;i<NB;i++){const r0=V.lerp(B.w[i][0],W[i][0],u);for(const k of[0,1]){const R=V.lerp(B.w[i][k+1],W[i][k+1],u),vr=V.mul(V.sub(W[i][k+1],B.w[i][k+1]),1/h0),p=B.p[i][k],v=B.v[i][k],K=k?150:420,c=k?13:24;for(let c0=0;c0<3;c0++)v[c0]+=(G[c0]+(R[c0]-p[c0])*K-(v[c0]-vr[c0])*c)*h;B.p[i][k]=V.mad(p,v,h)}
     B.r0=B.r0||[];B.r0[i]=r0}
   const old=B.p.map(r=>[[...r[0]],[...r[1]]]);
   for(let it=0;it<3;it++){for(let i=0;i<NB;i++){const P=B.p[i],r0=B.r0[i];
     // neighbours keep together, so the cut never opens like fingers
     for(const k of[0,1]){const n=B.p[(i+1)%NB][k],d=V.sub(n,P[k]),l=V.len(d)||1e-6,g=V.dist(B.R[i][k+1],B.R[(i+1)%NB][k+1])*s,e=l>g*1.25?l-g*1.25:l<g*.55?l-g*.55:0;if(e){const m=e/l*.5;P[k]=V.mad(P[k],d,m);B.p[(i+1)%NB][k]=V.mad(n,d,-m)}}
     P[0]=V.mad(r0,V.norm(V.sub(P[0],r0)),L);P[1]=V.mad(P[0],V.norm(V.sub(P[1],P[0])),L);
     for(const k of[0,1]){let p=P[k];for(let c=0;c<sp.length;c++){const[C,R0]=sp[c],R=Math.min(R0+.012*s,B.ok[i][k+1][c]),d=V.sub(p,C),l=V.len(d);if(l<R&&l>1e-5)p=V.mad(C,d,R/l)}
      for(const c of foe){const x=V.sub(c.q,c.p),t=clamp(V.dot(V.sub(p,c.p),x)/(V.dot(x,x)||1e-9),0,1),C=V.mad(c.p,x,t),R=lerp(c.a,c.b,t)+.006,d=V.sub(p,C),l=V.len(d);if(l<R&&l>1e-5)p=V.mad(C,d,R/l)}
      if(p[1]<.014)p=[p[0],.014,p[2]];P[k]=p}}}
   for(let i=0;i<NB;i++)for(const k of[0,1]){const d=V.sub(B.p[i][k],old[i][k]);B.v[i][k]=V.mad(B.v[i][k],d,.6/h).map(x=>clamp(x,-3.5,3.5))}}
  B.w=W;for(let i=0;i<NB;i++)for(const k of[0,1])for(let c=0;c<3;c++)B.off[i*6+k*3+c]=B.p[i][k][c]-W[i][k+1][c]}
 // Feet and shoes rest on the mat instead of sinking into it. The toes point back until the toe box only presses in a little; if the ankle can't point any further, the
 // shin comes up by the rest. This only changes how a foot is drawn, never the pose, so saved moves stay as they are. A foot that stands flat is left alone.
 rest1(i){const[a,j]=i?[15,16]:[12,13],P=this.sole&&this.sole[i],s=this.s;this.fx=this.fx||[null,null];this.fx[i]=null;if(!P||!P.length)return;let qa=this.q[a],q0=this.q[j],wj=this.w[j];const p=[0,0,.020*s],K=this.w[a],
   // turns the shin about the knee so the ankle moves by d
   swing=d=>{const v=V.sub(wj,K),T=FK.between(v,V.add(v,d));qa=Q.mul(T,qa);q0=Q.mul(T,q0);wj=V.add(K,Q.rot(T,v))};
  // out of the other wrestler first: sideways, away from whatever part of them the shoe is deepest in
  {const E=this.foe,G=[0,0,0];if(E){const n0=[...wj],c0=E.filter(c=>!(c.l&&c.l[1]==='a')&&V.dist(V.lerp(c.p,c.q,.5),wj)<.55*s);if(c0.length){const Pw=P.map(v=>V.sub(V.add(wj,Q.rot(q0,V.mul(v,s))),n0));for(let z=0;z<4;z++){let m=.012*s,g=null;for(const v of Pw){const x=[v[0]+n0[0]+G[0],v[1]+n0[1]+G[1],v[2]+n0[2]+G[2]];for(const c of c0){const u=V.sub(c.q,c.p),t=clamp(V.dot(V.sub(x,c.p),u)/(V.dot(u,u)||1e-9),0,1),w=V.sub(x,V.mad(c.p,u,t)),l=V.len(w),e=lerp(c.a,c.b,t)-l;if(e>m){m=e;const h=[w[0],Math.max(0,w[1]),w[2]],y=V.len(h);g=y>1e-4?V.mul(h,(e-.012*s)/y):null}}}if(!g)break;for(let i=0;i<3;i++)G[i]+=g[i]}
     const l=V.len(G);if(l>.065)for(let i=0;i<3;i++)G[i]*=.065/l}}
   const S=this.fo=this.fo||[],h=S[i]=S[i]&&V.dist(S[i].w,wj)<.12?S[i]:{g:[...G],w:wj};h.g=V.lerp(h.g,G,.08);h.w=this.w[j];if(V.len(h.g)>.0008){swing(h.g);this.fx[i]={q:q0,qa,w:wj,t:0}}}
  if(wj[1]>.24*s)return;const up=Q.rot(q0,[0,1,0])[1],k=1-smooth((up-.86)/.08);let o=V.add(wj,Q.rot(qa,p));const z=(this.look&&this.look.shape&&this.look.shape.foot)||1,low=q=>{const x=Q.rot(q,[1,0,0])[1]*s*z,y=Q.rot(q,[0,1,0])[1]*s*z,w=Q.rot(q,[0,0,1])[1]*s*z,b=o[1]-Q.rot(q,p)[1];let m=9;for(const v of P){const h=b+x*v[0]+y*v[1]+w*v[2];if(h<m)m=h}return m},press=-.004;
  let d0=low(q0);if(d0>=press)return;/* a planted foot that sank a touch just comes up */if(k<.999&&d0>-.03)wj=V.add(wj,[0,(press-d0)*(1-k),0]);if(k<=0){this.fx[i]={q:q0,qa,w:wj,t:0};return}const rel=Q.mul(Q.conj(qa),q0),now=2*Math.atan2(rel[0],rel[3])/D2R,mx=Math.max(0,(this.heel>.03?25:44)-now),turn=t=>Q.mul(q0,Q.axis([1,0,0],t*D2R));let t=0,q=q0,d=d0;
  if(mx>0){let hi=0,bd=d0;for(let e=4;e<=mx+3.99;e+=4){const g=Math.min(e,mx),v=low(turn(g));if(v>bd){bd=v;hi=g}if(v>=press)break;if(v<bd-.01)break}
   if(hi){let lo=0;if(bd>=press)for(let n=0;n<8;n++){const c=(lo+hi)/2;if(low(turn(c))>=press)hi=c;else lo=c}t=hi*k;q=turn(t);d=low(q)}}
  q0=q;for(let n=0;n<3;n++){o=V.add(wj,Q.rot(qa,p));const need=clamp(press-low(q0),-.03,.10)*k;if(need<.0005&&!n||Math.abs(need)<.0005)break;swing([0,need,0])}
  this.fx[i]={q:q0,qa,w:wj,t}}
 matrices(){const m=this.mat,s=this.s,keep=[];this.rest1(0);this.rest1(1);for(const[i,a,j]of[[0,12,13],[1,15,16]]){const x=this.fx[i];if(x){keep.push([a,this.q[a],this.w[a]],[j,this.q[j],this.w[j]]);this.q[a]=x.qa;this.q[j]=x.q;if(x.w)this.w[j]=x.w}}
  try{return this.matrix(m,s)}finally{for(const[i,q,w]of keep){this.q[i]=q;this.w[i]=w}}}
 matrix(m,s){for(const[h,a,b,j]of[[19,11,12,12],[20,14,15,15],[21,5,6,6],[22,8,9,9],[23,0,11,11],[24,0,14,14]]){this.q[h]=Q.slerp(this.q[a],this.q[b],.5);this.w[h]=this.w[j]}
  // A tightly folded knee or elbow squeezes flesh into the crook: thicken the half-angle bone towards the fold and slightly sideways.
  const fold=[0,0];for(const[n,h,a,b]of[[0,19,11,12],[1,20,14,15]]){const d=Math.min(1,Math.abs(this.q[a].reduce((t,v,i)=>t+v*this.q[b][i],0))),f=fold[n]=smooth((2*Math.acos(d)-.7)/1.3);this.w[h]=V.add(this.w[h],Q.rot(this.q[h],[0,-.004*f*s,-.021*f*s]))}
  // ankle: the foot swings about the front of the joint, so the instep runs straight on from the shin instead of humping up
  const sh=[],pt=[];for(const[h,a,b]of[[27,12,13],[28,15,16]]){this.q[h]=Q.slerp(this.q[a],this.q[b],.5);const rl=Q.mul(Q.conj(this.q[a]),this.q[b]),pb=2*Math.atan2(rl[0],rl[3])/D2R,u=smooth((pb-8)/30);/* pointed toes: the hinge sits right under the skin at the front, so the instep keeps its length and arches forward while the heel tucks up */pt[h]=u;const p=[0,0,(.020+.014*u)*s],o=V.add(this.w[b],V.add(Q.rot(this.q[a],[0,0,.020*s]),Q.rot(this.q[h],[0,.001*u*s,.014*u*s])));sh[h]=V.sub(o,Q.rot(this.q[h],p));sh[b]=V.sub(o,Q.rot(this.q[b],p))}
  // forearm and wrist: half of the hand's turn already happens along the forearm, and the wrist joint sits halfway between the two
  for(const i of[0,1]){const a=6+i*3,qa=this.q[a],u=[i?-ARMD[0]:ARMD[0],ARMD[1],0],d=Q.mul(Q.conj(qa),this.q[a+1]);let an=2*Math.atan2(d[0]*u[0]+d[1]*u[1],d[3]);an=Math.atan2(Math.sin(an),Math.cos(an));const sw=QN(Q.mul(d,Q.axis(u,-an)));this.q[31+i]=Q.mul(qa,Q.axis(u,an*.5));this.q[29+i]=Q.mul(qa,Q.mul(Q.slerp([0,0,0,1],sw,.5),Q.axis(u,an*.8)));this.w[29+i]=this.w[31+i]=this.w[a+1]}
  for(let i=0;i<33;i++){const q=this.q[i],k=i===4||i===17||i===18?s*this.hs:i===7||i===10?s*Math.max(.001,1-Math.min(1,this.op[i===7?0:1])):i===25||i===26?s*Math.max(.001,Math.min(1,this.op[i-25])):s,fo=i===19?fold[0]:i===20?fold[1]:0,pu=pt[i]||0,x=Q.rot(q,[k*(1+.10*fo+.05*pu),0,0]),y=Q.rot(q,[0,k,0]),z=Q.rot(q,[0,0,k*(1+.68*fo+.16*pu)]),j=this.J[i],w=sh[i]||this.w[i],o=i*12;
   for(let r=0;r<3;r++){m[o+r*4]=x[r];m[o+r*4+1]=y[r];m[o+r*4+2]=z[r];m[o+r*4+3]=w[r]-(x[r]*j[0]+y[r]*j[1]+z[r]*j[2])}}if(this.kp)this.knees(m,fold);return m}
 /* A bent knee. The skin over the joint gets pushed out to a point, and right above it the thigh dips in. Here the point is taken back until the kneecap is blunt and round, and the dip is
    filled up to the line that runs straight from the knee to the thigh. It is worked out from her own outline, so it fits every body and every bend.
    kf = for each leg, eight heights from the shin to the middle of the thigh: how far the front moves forward (metres in the resting body) */
 knees(m,fold){const K=this.kf||(this.kf=new Float32Array(16)),Y=Shape.KY,Z=this.kp,n=Y.length;for(const g of[0,1]){const[a,b]=g?[14,15]:[11,12],h=g?20:19,qa=this.q[a],rl=Q.mul(Q.conj(qa),this.q[b]),bend=2*Math.acos(Math.min(1,Math.abs(rl[3]))),on=smooth((bend-.35)/.75),fo=fold[g];if(on<.002){for(let i=0;i<8;i++)K[g*8+i]=0;continue}
   const x=this.J[b][0],up=Q.rot(qa,[0,1,0]),fw=Q.rot(qa,[0,0,1]),o=this.w[b],W=y=>{const u=smooth((.60-y)/.19);return u<.5?[[a,1-2*u],[h,2*u]]:[[h,2-2*u],[b,2*u-1]]},at=(y,z)=>{let p=0,q=0;for(const[k,w]of W(y)){if(w<=0)continue;const j=k*12;for(let r=0;r<3;r++){const v=(m[j+r*4]*x+m[j+r*4+1]*y+m[j+r*4+2]*z+m[j+r*4+3]-o[r])*w;p+=v*up[r];q+=v*fw[r]}}return[p,q]},
    hb=y=>1-Math.abs(2*smooth((.60-y)/.19)-1),z0=Y.map((y,i)=>Z[i]+hb(y)*((Z[i]-(.004+.10*Math.max(0,Z[i]-.060))*on+.021*fo)/(1+.68*fo)-Z[i])),G=Y.map((y,i)=>{const p=at(y,z0[i]),q=at(y,z0[i]+.01);return{p,g:[(q[0]-p[0])*100,(q[1]-p[1])*100]}});
   // two outlines, one fuller and rounder from the side and one closer to her plain leg. She gets the middle of the two
   const one=([it,c0,c1,lf,ly,lw,sg,fl])=>{// round off the corner at the kneecap
   let C=G.map(e=>[...e.p]);for(let k=0;k<it;k++){const c=C.map(v=>[...v]);for(let i=1;i<n-1;i++){const w=.25*on*(1-smooth((i-c0)/c1));for(const a of[0,1])C[i][a]=c[i][a]+w*(c[i-1][a]+c[i+1][a]-2*c[i][a])}}
   // rounding takes the knee back. It gets that length again as a whole, so it is round and still reaches the mat
   {const bf=Q.rot(this.q[h],[0,0,1]),B0=[V.dot(bf,up),V.dot(bf,fw)],far=S=>Math.max(...S.slice(1,8).map(v=>v[0]*B0[0]+v[1]*B0[1])),e=(far(G.map(e=>e.p))-far(C))-.002*on;for(let i=0;i<n;i++){const w=Math.max(0,e)*lf*Math.exp(-Math.pow((Y[i]-ly)/lw,2));C[i][0]+=B0[0]*w;C[i][1]+=B0[1]*w}}
   // the outline from the kneecap up the thigh, and a full, slightly rounded line over it
   const H=[];for(let i=5;i<n;i++){const p=[...C[i],i];while(H.length>1){const s=H[H.length-2],t=H[H.length-1];if((t[0]-s[0])*(p[1]-s[1])-(t[1]-s[1])*(p[0]-s[0])>=0)H.pop();else break}H.push(p)}
   const a0=C[5][0],a1=C[n-1][0],L=C.map((c,i)=>{if(i<5)return 0;let s=H[0],t=H[H.length-1];for(let k=1;k<H.length;k++)if(i<=H[k][2]&&i>=H[k-1][2]){s=H[k-1];t=H[k];break}const w=clamp((c[0]-s[0])/((t[0]-s[0])||1e-6),0,1),u=clamp((c[0]-a0)/((a1-a0)||1),0,1);return Math.max(0,lerp(s[1],t[1],w)+sg*this.s*16*u*u*(1-u)*(1-u)-c[1])*on*fl});for(let k=0;k<2;k++){const c=[...L];for(let i=1;i<n-1;i++)L[i]=(c[i-1]+2*c[i]+c[i+1])/4}
   return Y.map((y,i)=>{const e=G[i],v=[C[i][0]-e.p[0],C[i][1]+L[i]-e.p[1]],l=e.g[0]*e.g[0]+e.g[1]*e.g[1];return z0[i]-Z[i]+(v[0]*e.g[0]+v[1]*e.g[1])/Math.max(l,.2)})},d1=one([9,7,4,.72,.510,.135,.007,1]),d2=one([4,5,3,.85,.505,.080,0,.75]),d=d1.map((v,i)=>(v+d2[i])/2);
   // eight places, closest together at the kneecap
   for(let i=0;i<8;i++){const t=clamp((.505+.05*Math.sinh((i-3)/1.6)-Y[0])/.027,0,n-1.001),k=Math.floor(t);K[g*8+i]=i===0||i===7?0:clamp(lerp(d[k],d[k+1],t-k),-.045,.085)}}}
 spheres(){const W=this.w,s=this.s,mid=(a,b,t=.5)=>V.lerp(W[a],W[b],t);return[[...W[0],.15*s],[...mid(1,2),.14*s],[...mid(2,3,.45),.17*s],[...this.pt(4,[0,.11,0]),.11*s],
  [...mid(5,6),.07*s],[...mid(6,7,.6),.06*s],[...mid(8,9),.07*s],[...mid(9,10,.6),.06*s],[...mid(11,12,.6),.09*s],[...mid(12,13,.6),.07*s],[...mid(14,15,.6),.09*s],[...mid(15,16,.6),.07*s]]}
}

const SH0={hip:0,thw:0,thd:0,caw:0,cad:0,buw:0,bud:0,hand:1,foot:1,thigh:1,calf:1,mus:0,rear:0,waist:1,bust:1,chest:1,arm:1};
// Jiggle for Mila's bust, rear and thighs. Each side is a weight on a spring that follows its bone, so it swings when she moves or gets hit and settles again.
// Set per body type: jb, jr, jt = amount from 0 to 25, jbx, jrx, jtx = switched off
const JG0=new Float32Array(32),JIG=[['b','Bust',.044,1.0],['r','Rear',.036,.9],['t','Thigh',.022,.6]],jigAmt=(v,k)=>v['j'+k+'x']?0:(v['j'+k]===undefined?10:clamp(+v['j'+k]||0,0,25))/25;
const KNP=new WeakMap();
function jiggle(f,dt){const R=f.rig;if(f.def!==MILA||!(dt>0))return;{let k=f.body.kp;if(!k&&!(k=KNP.get(f.body.p)))KNP.set(f.body.p,k=Shape.knee(f.body));R.kp=k}const v=Shape.v(),z=f.look.shape||SH0,J=R.J,o=R.jig||(R.jig=new Float32Array(32)),S=R.jigS||(R.jigS=[]),K=f.look.kit,sk=K&&isSkirt(K),jo=R.jolt;R.jolt=null;o[3]=sk?f.look.sk1:9;o[7]=sk?f.look.sk0:9;
 for(let i=0;i<8;i++){const q=i>>1,g=i&1?-1:1,/* the back of the calf swings along with the Thigh slider, but less */[id,,mx,gn]=JIG[q]||['t','',.013,.45],a=jigAmt(v,id),b=q===0?2:q===1?0:q===3?(g>0?12:15):g>0?11:14,r=q===3?[g*.112,.375,-.045]:q===0?[g*.0618,1.321,.0765]:q===1?[g*.075,.915,-.085]:[g*.114,.735,0],A=R.pt(b,[r[0]-(q>1?J[b][0]:0),r[1]-J[b][1],r[2]-J[b][2]]);let s=S[i];
  if(!s||!a||V.dist(A,s.a)>.35){S[i]={a:A,p:[...A],v:[0,0,0]};o[i*4]=o[i*4+1]=o[i*4+2]=0;continue}
  const n=Math.max(1,Math.ceil(dt/.006)),h=dt/n,w=6.2832*lerp(4.8,2.4,a),c=2*w*lerp(.30,.11,a),va=V.mul(V.sub(A,s.a),1/dt);if(jo&&i>1&&i<6)s.v=V.add(s.v,jo[i-2]);for(let k=1;k<=n;k++)for(let j=0;j<3;j++){const t=lerp(s.a[j],A[j],k/n);s.v[j]+=((t-s.p[j])*w*w-(s.v[j]-va[j])*c)*h;s.p[j]+=s.v[j]*h}s.a=A;
  const big=q===0?clamp(z.bust+(z.buw+z.bud)*.5,.6,1.6):q===1?1+.25*clamp(z.rear,-1,2):clamp(z.thigh+(z.thw+z.thd)*.5,.7,1.5),d=V.sub(s.p,A);d[0]*=.65;d[2]*=.65;const l=V.len(d),m=mx*(.25+a)*big,e=l>1e-6?m*Math.tanh(l*gn*big*(.5+a)/m)/l:0;for(let j=0;j<3;j++)o[i*4+j]=d[j]*e}}
/* Squish: soft parts flatten under whatever presses on them and swell out to the sides, so no flesh disappears.
   Works out eight pressure points a frame for the graphics chip (see squish() in render.js). It only changes how a body is drawn, never the pose.
   Set per body type: qb, qr, qt = softness of bust, rear and thighs from 0 to 25. */
const SQ=[['b','Chest'],['r','Rear'],['t','Thigh']],sqAmt=(v,k)=>(v['q'+k]===undefined?14:clamp(+v['q'+k]||0,0,25))/25;
function soften(f,o,dt){const R=f.rig,J=R.J,s=R.s,me=f.def===MILA,v=me?Shape.v():null,z=f.look.shape||SH0,G=me?SQ.map(q=>sqAmt(v,q[0])*1.55):[0,.28,.30],U=R.sq||(R.sq=new Float32Array(128)),S=R.sqS||(R.sqS=Array.from({length:8},()=>new Float64Array(14))),so=R.soft||(R.soft=new Float32Array(3));for(let i=0;i<3;i++)so[i]=Math.min(1,G[i]*.8);
 const near=o&&o.caps&&V.dist(R.w[0],o.rig.w[0])<2.2,P=[...(near?Solid.skin(o.rig,o.caps):[]),...(f.props||[])],own=f.caps.filter(c=>c.l&&c.l[1]==='l'&&c.n>0),at=(b,x,y,q)=>R.pt(b,[x-(b>10?J[b][0]:0),y-J[b][1],q-J[b][2]]),F=Q.rot(R.q[2],[0,0,1]),X2=Q.rot(R.q[2],[1,0,0]),X0=Q.rot(R.q[0],[1,0,0]);
 const near1=(c,C)=>{const d=V.sub(c.q,c.p),t=clamp(V.dot(V.sub(C,c.p),d)/(V.dot(d,d)||1e-9),0,1),q=V.mad(c.p,d,t),e=V.sub(q,C),l=V.len(e);return[e,l,lerp(c.a,c.b,t)]};
 const T=[];// for each place: [held at, flatten x direction, shove aside, along, length, spread]
 for(let i=0;i<2;i++){const g=i?-1:1,big=clamp(z.bust+(z.buw+z.bud)*.5,.6,1.8),C=at(2,g*(.060+.012*(big-1)),1.314,.082+.034*(big-1)),A=at(2,g*.052,1.314,.012),rb=(.044+.020*(big-1))*s;let U1=[0,0,0],m=0,sum=0;
  if(G[0])for(const c of P){let[e,l,rc]=near1(c,C),pen=rb+rc-l;if(pen<=0||l<1e-5)continue;let u=V.mul(e,1/l);const b=V.dot(u,F);if(b<.15)u=V.norm(V.mad(u,F,.15-b));pen=Math.min(pen,.075*s);U1=V.mad(U1,u,pen);sum+=pen;m=Math.max(m,pen)}
  if(G[0]){const pen=rb-C[1]+.004;if(pen>0&&F[1]<-.2){U1=V.mad(U1,[0,-1,0],pen);sum+=pen;m=Math.max(m,pen)}}
  if(m)U1=V.mul(U1,m/sum);const fz=Math.max(0,V.dot(U1,F)),side=V.mad(U1,F,-V.dot(U1,F)),k=Math.min(.66,fz/(rb*1.25)*.62*G[0]);
  // straight on, both flatten and widen away from the middle. From between them, each is pushed to its own side
  T.push([A,V.mul(F,k),V.add(V.mul(side,-1.05*G[0]),V.mul(X2,g*fz*.42*G[0])),F,0,.62])}
 for(let i=0;i<2;i++){const g=i?-1:1,big=1+.32*clamp(z.rear,-1,2.4),C=at(0,g*.078,.905,-.078-.030*(big-1)),A=at(0,g*.058,.958,-.004),rb=.080*big*s;let U1=[0,0,0],m=0,sum=0;
  if(G[1]){for(const c of P.concat(own)){const[e,l,rc]=near1(c,C);let pen=rb+rc-l-(c.l&&own.includes(c)?.012:0);if(pen<=0||l<1e-5)continue;pen=Math.min(pen,.075*s);U1=V.mad(U1,e,pen/l);sum+=pen;m=Math.max(m,pen)}
   const pen=Math.min(.100*big*s-C[1]+.004,.08*s);if(pen>0){U1=V.mad(U1,[0,-1,0],pen);sum+=pen;m=Math.max(m,pen)}if(m)U1=V.mul(U1,m/sum)}
  const l=V.len(U1),d=l>1e-6?V.mul(U1,1/l):[0,-1,0],out=V.mad(X0,d,-V.dot(X0,d));T.push([A,V.mul(d,Math.min(.60,l/(rb*.9)*.46*G[1])),V.mul(out,g*l*.40*G[1]),d,0,.58])}
 const TH=[];for(let i=0;i<2;i++){const L=i?'rl':'ll',h=i?14:11,c=f.caps.find(c=>c.l===L&&c.n===0),ax=V.norm(V.sub(R.w[h+1],R.w[h])),ln=V.dist(R.w[h+1],R.w[h]);const X={p:V.lerp(R.w[h],R.w[h+1],.14),q:V.lerp(R.w[h],R.w[h+1],.88),a:c.a+.006*s,b:lerp(c.a,c.b,.8)};let U1=[0,0,0],m=0,sum=0,tt=0,rr=0;
  if(G[2])for(const y of P){const pen=Math.min(-Solid.gap(X,y),.08*s);if(pen<=0)continue;const t=Solid.S,q=V.lerp(X.p,X.q,t);let e=V.sub(V.lerp(y.p,y.q,Solid.T),q);e=V.mad(e,ax,-V.dot(e,ax));const l=V.len(e);if(l<1e-4)continue;const w=pen*pen;U1=V.mad(U1,e,w/l);sum+=w;tt+=t*w;rr+=lerp(y.a,y.b,Solid.T)*w;m=Math.max(m,pen)}
  const t=sum?tt/sum:.5,l0=sum?V.len(U1)/sum:0,d=l0>1e-4?V.norm(U1):F,k=Math.min(.60,m*Math.min(1,l0*1.3)/(.070*s)*.44*G[2]);TH.push([V.lerp(X.p,X.q,t),V.mul(d,k),[0,0,0],ax,(.090+.75*(sum?rr/sum:.05))*s,1.20]);
  // the mat, a second pressure point on the same thigh
  let pn=0,tn=.5;if(G[2])for(const q of[.15,.4,.65,.9]){const y=lerp(X.p[1],X.q[1],q),e=lerp(X.a,X.b,q)+.006-y;if(e>pn){pn=e;tn=q}}TH.push([V.lerp(X.p,X.q,tn),[0,-Math.min(.5,Math.min(pn,.07)/(.070*s)*.40*G[2]),0],[0,0,0],ax,.17*s,.95])}
 T.push(TH[0],TH[2],TH[1],TH[3]);
 // each one is a soft spring, so flesh gives way and comes back instead of snapping
 const n=Math.max(1,Math.ceil(Math.min(dt,.05)/.008)),h=Math.min(dt,.05)/n;T.forEach(([A,D,O,ax,len,sp],i)=>{const q=S[i],I=i*16;for(let c=0;c<6;c++){const t=c<3?D[c]:O[c-3];if(!q[12]){q[c]=t;q[c+6]=0}else for(let j=0;j<n;j++){q[c+6]+=((t-q[c])*1150-q[c+6]*40)*h;q[c]+=q[c+6]*h}}q[12]=1;
  const k=Math.hypot(q[0],q[1],q[2]),e=k>1e-5?1/k:0;U[I]=A[0];U[I+1]=A[1];U[I+2]=A[2];U[I+3]=Math.min(k,.68);U[I+4]=q[0]*e;U[I+5]=q[1]*e;U[I+6]=q[2]*e;U[I+7]=Math.min(k,.68)*sp;U[I+8]=q[3];U[I+9]=q[4];U[I+10]=q[5];U[I+11]=i>3?1:0;U[I+12]=ax[0];U[I+13]=ax[1];U[I+14]=ax[2];U[I+15]=len||1});
 // how far the waist, hips and knees are bent, for wrinkles in what she wears
 const an=(a,b)=>2*Math.acos(Math.min(1,Math.abs(R.q[a][0]*R.q[b][0]+R.q[a][1]*R.q[b][1]+R.q[a][2]*R.q[b][2]+R.q[a][3]*R.q[b][3]))),x=R.flex||(R.flex=new Float32Array(5));x[0]=clamp(an(0,2)/.8,0,1.3);x[1]=clamp(an(0,11)/1.6,0,1.3);x[2]=clamp(an(0,14)/1.6,0,1.3);x[3]=clamp(an(11,12)/1.7,0,1.3);x[4]=clamp(an(14,15)/1.7,0,1.3);
 // how hard each arm, each leg and the core is working: from the live layer in a hold, from the strain of a match, and a little from a bent elbow or knee
 const tn=R.tn||(R.tn=new Float32Array(5)),tt=R.tt,sh=clamp(((f.shake||0)-.45)*.75,0,.85),e=[an(5,6),an(8,9)],uu=clamp(dt*7,0,1);for(let i=0;i<5;i++){const v=clamp(Math.max(tt?tt[i]:0,sh*(1-(tt&&tt[5]||0)))+(i<2?smooth((e[i]-.5)/1.4)*.30:i<4?smooth(x[i+1]/1.1)*.12:0),0,1);tn[i]=lerp(tn[i],v,uu)}R.tt=null}
// Skirt cloth: a 32 x 7 sheet pinned at the waistband. Position-based: gravity, stretch limits, then pushed out of the bodies.
class Cloth{
 constructor(rest,rig,th=1){this.th=.004+(th-1.36)*.05;this.rest=rest;this.rig=rig;const s=rig.s,n=rest.length/3;this.n=n;this.p=new Float32Array(n*3);this.q=new Float32Array(n*3);this.img=new Float32Array(n*4);this.acc=0;this.cold=true;this.C=[];this.prev=new Map();
  const id=(i,j)=>j*32+(i+32)%32,K=this.K=[],L=(a,b)=>Math.hypot(rest[a*3]-rest[b*3],rest[a*3+1]-rest[b*3+1],rest[a*3+2]-rest[b*3+2])*s,add=(a,b,t)=>K.push([a,b,L(a,b),t]);
  for(let j=0;j<7;j++)for(let i=0;i<32;i++){const a=id(i,j);if(j<6)add(a,id(i,j+1),0);if(j){add(a,id(i+1,j),1);add(a,id(i+2,j),3)}if(j<6){add(a,id(i+1,j+1),2);add(a,id(i-1,j+1),2)}if(j<5)add(a,id(i,j+2),4)}
  {const m=K.length;this.kn=m;this.ka=new Uint16Array(m);this.kb=new Uint16Array(m);this.kr=new Float64Array(m);this.kt=new Uint8Array(m);K.forEach(([a,b,r,t],i)=>{this.ka[i]=a*3;this.kb[i]=b*3;this.kr[i]=r;this.kt[i]=t})}
  this.reach=new Float32Array(n);for(let j=1;j<7;j++)for(let i=0;i<32;i++)this.reach[id(i,j)]=this.reach[id(i,j-1)]+L(id(i,j),id(i,j-1))*1.03}
 at(k,o){const r=this.rest;return V.add(this.rig.w[0],Q.rot(this.rig.q[0],V.mul([r[k*3],r[k*3+1]-.98,r[k*3+2]],this.rig.s)))}
 // bodies as tapered capsules: [key, a, b, radius a, radius b]
 solids(o){const R=this.rig,W=R.w,s=R.s,L=[],P=(b,x,y,z)=>R.pt(b,[x,y-R.J[b][1],z-R.J[b][2]]),add=(k,a,b,ra,rb,sc)=>L.push([k,a,b,ra*sc,rb*sc]),z0=R.look&&R.look.shape||SH0,kl=z0.thigh+(z0.thw+z0.thd)*.5,kv=z0.calf+(z0.caw+z0.cad)*.5,kt=1+(kl-1)*(kl>1?.70:.6),r0=.107+this.th,r1=(.097+this.th)*kl+Math.max(0,kl-1)*.010,xt=.012+.091*kt,xb=.012+.093*kl,yt=.93-Math.max(0,r0*(kt-1)),kw=1+(z0.waist-1)*.45,kc=1+(z0.chest-1)*.6,ke=z0.rear;
  const F=this.pf&&this.pf.map(([y,o,i,f,b])=>{const d=(f-b)/2,w=y>.92?o*.94:(o-i)/2,q=Math.min(d,w)*.45+d*.55;return[y,o-q,(f+b)/2,q]});
  for(const g of[1,-1]){const h=g>0?11:14,jx=R.J[h][0],T=(y,x,z)=>R.pt(h,[g*x-jx,y-.94,z]);
   if(F){const jg=R.jig,ji=g>0?0:4,mv=(p,y)=>{if(!jg)return p;const a=.45*Math.exp(-Math.pow((y-.915)/.085,2)),b=.45*Math.exp(-Math.pow((y-.735)/.13,2));return[0,1,2].map(c=>p[c]+jg[8+ji+c]*a+jg[16+ji+c]*b)},at=i=>mv(i<3?P(0,g*F[i][1],F[i][0],F[i][2]):T(F[i][0],F[i][1],F[i][2]),F[i][0]);['q','q','t','t','t','u','u'].forEach((k,i)=>{if(i===2)add('t'+i+g,T(F[2][0]-.02,F[2][1],F[2][2]),at(3),F[2][3]*.97,F[3][3],s);else add(k+i+g,at(i),at(i+1),F[i][3],F[i+1][3],s);if(k!=='q')L[L.length-1].y=[F[i][0],F[i][1],F[i+1][0],F[i+1][1],g]});add('u8'+g,at(7),W[h+1],F[7][3],.058*Math.min(kv,1.3),s);L[L.length-1].y=[F[7][0],F[7][1],.505,.112,g]}
   else{add('t'+g,T(yt,xt,.004),T(.74,xb,.009),r0*kt,r1,s);add('u'+g,T(.74,xb,.009),W[h+1],r1,(.061+this.th*.5)*Math.min(kl,1.25),s)}add('v'+g,W[h+1],W[h+2],.052*kv,.036,s);
   add('w'+g,P(1,g*.036,1.02,0),P(2,g*.036,1.20,0),.066*kw,.070*kw,s);add('r'+g,P(2,g*.046,1.20,0),P(2,g*.046,1.38,-.01),.074*kc,.078*kc,s);const f=g>0?6:9;add('f'+g,W[f],W[f+1],.036,.030,s);add('h'+g,W[f+1],V.add(W[f+1],V.mul(V.norm(V.sub(W[f+1],W[f])),.08*s)),.036,.036,s)}
  /* a skirt hangs straight across from one cheek to the other, it does not follow the crease between them */if(F)for(const[i,j,t]of[[1,1,0],[2,2,0],[3,3,0],[3,4,.55]]){const y=lerp(F[i][0],F[j][0],t),x=lerp(F[i][1],F[j][1],t),z=lerp(F[i][2],F[j][2],t),r=lerp(F[i][3],F[j][3],t)*(t?.94:.985);add('b'+i+(t?1:0),P(0,x,y,z),P(0,-x,y,z),r,r,s)}
  if(!F)add('q',P(0,.054,1.012,0),P(0,-.054,1.012,0),.078*kw,.078*kw,s);add('p',P(0,.055,.965,0),P(0,-.055,.965,0),.088,.088,s);if(!F)add('b',P(0,.066+ke*.014,.920,-.046-ke*.034),P(0,-.066-ke*.014,.920,-.046-ke*.034),.086+ke*(ke>0?.036:.022),.086+ke*(ke>0?.036:.022),s);
  if(o){const w=o.w,z=o.s,hs=o.hs;add('H',o.pt(4,[0,.075,.0]),o.pt(4,[0,.115,.0]),.098*hs,.092*hs,z);add('N',w[3],w[4],.056,.056,z);add('S',w[5],w[8],.066,.066,z);
   for(const g of[1,-1]){const X=(b,x,y)=>o.pt(b,[g*x,y,0]);add('T'+g,X(0,.05,0),X(2,.055,.06),.098,.112,z);const a=g>0?5:8,l=g>0?11:14;add('A'+g,w[a],w[a+1],.054,.044,z);add('F'+g,w[a+1],w[a+2],.044,.034,z);add('G'+g,w[a+2],V.add(w[a+2],V.mul(V.norm(V.sub(w[a+2],w[a+1])),.09*z)),.042,.042,z);add('Q'+g,w[l],w[l+1],.090,.062,z);add('R'+g,w[l+1],w[l+2],.060,.046,z)}}
  const c=W[0],m=new Map(),out=[];for(const e of L){const o0=this.prev.get(e[0])||e,mx=(e[1][0]+e[2][0])/2-c[0],my=(e[1][1]+e[2][1])/2-c[1],mz=(e[1][2]+e[2][2])/2-c[2],hl=V.dist(e[1],e[2])/2;m.set(e[0],e);if(this.drape&&(this.drape>1?'AFGTS':'AFG').includes(e[0][0]))continue;if(Math.hypot(mx,my,mz)<.42+hl+e[3]){const g=this.tight?.004:F?.007:.011;out.push([e[1],e[2],e[3]+g,e[4]+g,o0[1],o0[2],e[0],e.y])}}this.prev=m;return out}
 update(dt,o){const n=this.n,p=this.p;const c=this.at(0),far=this.cold||Math.hypot(p[0]-c[0],p[1]-c[1],p[2]-c[2])>.45;
  if(far){this.cold=false;this.tg=null;this.prev=new Map();for(let k=0;k<n;k++){const a=this.at(k);p.set(a,k*3);this.q.set(a,k*3)}this.W0=this.wedge(o,null);const S=this.solids(o),R=this.rig,g0=k=>{const h=k.includes('-')?-1:1,z=(y,x)=>V.add(R.w[0],Q.rot(R.q[0],V.mul([h*x,y-.98,.004],R.s)));return k[0]==='t'?[z(.93,.10),z(.74,.105)]:k[0]==='u'?[z(.74,.105),z(.505,.112)]:k[0]==='v'?[z(.505,.112),z(.085,.112)]:null};
   const T=S.map(e=>{const Y=e[7],zz=(y,x)=>V.add(R.w[0],Q.rot(R.q[0],V.mul([Y[4]*x,y-.98,.004],R.s))),a=Y?[zz(Y[0],Y[1]),zz(Y[2],Y[3])]:g0(e[6]);return{e,a,own:!!a||'wrpqb'.includes(e[6][0])}});for(let k=1;k<=70;k++){const f=smooth(k/50),h=smooth((k-1)/50);this.step(T.map(({e,a,own})=>a?[V.lerp(a[0],e[0],f),V.lerp(a[1],e[1],f),e[2],e[3],V.lerp(a[0],e[0],h),V.lerp(a[1],e[1],h)]:[e[0],e[1],own?e[2]:e[2]*f,own?e[3]:e[3]*f,e[0],e[1]]),null,1,0,0,k>30?this.W0:null)}this.acc=0;return}
  this.acc=Math.min(this.acc+dt,.05);const N=Math.floor(this.acc*60+1e-4);if(!N)return;this.acc-=N/60;const w0=this.wg?this.wg.w:0;if(this.drape>2&&w0<.05){const m=1-Math.pow(.86,N);for(let k=32;k<n;k++){const a=this.at(k),x=k*3;for(let c=0;c<3;c++){const d=(a[c]-p[x+c])*m;p[x+c]+=d;this.q[x+c]+=d}}} /* face down with straight legs: keep returning to the natural shape, so it can never stay flipped up */ if(w0<.05)this.settle(N);const G0=this.tg,G1=this.tg=this.aim(); const from=[];for(let i=0;i<32;i++)from.push([p[i*3],p[i*3+1],p[i*3+2]]);const S=this.solids(o),W=this.wedge(o,N/60);
  for(let k=1;k<=N;k++){const f=k/N,g=(k-1)/N;this.step(S.map(e=>[V.lerp(e[4],e[0],f),V.lerp(e[5],e[1],f),e[2],e[3],V.lerp(e[4],e[0],g),V.lerp(e[5],e[1],g)]),from,f,G0||G1,G1,W)}}
 /* A head held between her thighs is in the way of the skirt. Real cloth can't lie over it: it is pushed back towards the waist, gathers in folds between his head and her hips,
    and lies flat along the outside of the thighs. This finds out whether that is so, where the head is, and how far it has come */
 wedge(o,dt){const R=this.rig,s=R.s,W=this.wg||(this.wg={w:0,d:0});let to=0;if(o){const C=o.pt(4,[0,.085,-.005]),P=R.pt(0,[0,-.045,0]),v=V.sub(C,P),d=V.len(v),r=.112*o.hs*o.s,h=V.mul(v,1/(d||1)),up=Q.rot(R.q[0],[0,1,0]),near=g=>{const a=g>0?11:14,A=R.w[a],E=V.sub(R.w[a+1],A),t=clamp(V.dot(V.sub(C,A),E)/V.dot(E,E),0,1),x=V.sub(C,V.mad(A,E,t));return{k:smooth((.27*s+r*.3-V.len(x))/(.07*s)),x}},a=near(1),b=near(-1);
   // between the thighs means that they are on opposite sides of it
   const op=smooth((.45-V.dot(V.norm(a.x),V.norm(b.x)))/.5);to=smooth((.44*s-d)/(.09*s))*a.k*b.k*op*smooth((.55-V.dot(h,up))/.4);Object.assign(W,{C,P,h,d,r:r+.010})}
  W.w=dt===null?to:lerp(W.w,to,clamp(dt*6,0,1));if(W.w<.01&&!to)W.w=0;return W.w>0&&W.C?W:null}
 ride(W,G){const{p,q,n,rest,rig:R}=this,s=R.s,{C,P,h,d,r}=W,w=W.w,dn=Q.rot(R.q[0],[0,-1,0]),ax=[11,14].map(i=>{const A=R.w[i],E=V.sub(R.w[i+1],A);return[A,V.norm(E),V.len(E)]});
  for(let k=32;k<n;k++){const x=k*3,j=k>>5,vx=p[x]-P[0],vy=p[x+1]-P[1],vz=p[x+2]-P[2],a=vx*h[0]+vy*h[1]+vz*h[2],bx=vx-h[0]*a,by=vy-h[1]*a,bz=vz-h[2]*a,b=Math.sqrt(bx*bx+by*by+bz*bz);
   // how far this point may go: up to the head, and past it only well beside it
   const L=(b<r?d-Math.sqrt(r*r-b*b):d+(b-r)*3.2)-.002*(6-j)*s;if(a>L){const m=Math.min((a-L)*.7,.10)*w;p[x]-=h[0]*m;p[x+1]-=h[1]*m;p[x+2]-=h[2]*m;q[x]-=h[0]*m;q[x+1]-=h[1]*m;q[x+2]-=h[2]*m}
   // it gathers below the waistband, row under row, and never turns over it onto her stomach
   {const y=(k&31)*3,e=.0165*j*s-((p[x]-p[y])*dn[0]+(p[x+1]-p[y+1])*dn[1]+(p[x+2]-p[y+2])*dn[2]);if(e>0)for(let c=0;c<3;c++){p[x+c]+=dn[c]*e*w;q[x+c]+=dn[c]*e*w}}
   // beside it the cloth stays where it hangs on the leg, and is drawn against it
   if(G){const gx=G[x]-P[0],gy=G[x+1]-P[1],gz=G[x+2]-P[2],ga=gx*h[0]+gy*h[1]+gz*h[2],gb=Math.hypot(gx-h[0]*ga,gy-h[1]*ga,gz-h[2]*ga),f=.16*w*smooth((gb-r*.80)/(r*.45));if(f>0)for(let c=0;c<3;c++){const e=(G[x+c]-p[x+c])*f;p[x+c]+=e;q[x+c]+=e}}
   const[A,E,l]=ax[rest[x]>0?0:1],ux=p[x]-A[0],uy=p[x+1]-A[1],uz=p[x+2]-A[2],t=ux*E[0]+uy*E[1]+uz*E[2];if(t>0&&t<l){const f=.10*w*smooth(t/(.08*s))*smooth((b-r*.7)/(r*.4));for(let c=0;c<3;c++){const e=((c?c>1?uz:uy:ux)-E[c]*t)*f;p[x+c]-=e;q[x+c]-=e}}}}
 // where every point would be if the skirt were part of her body: hips at the top, blending into the thighs
 aim(){const{n,rest,rig:R}=this,J=R.J,o=new Float32Array(n*3);const dn=Q.rot(R.q[0],[0,-1,0]);this.lift=[11,14].map(h=>smooth((.50-V.dot(V.norm(V.sub(R.w[h+1],R.w[h])),dn))/.55)); // a leg raised high carries the front of the skirt with it, so that part gets more slack
  for(let k=32;k<n;k++){const x=k*3,X=rest[x],Y=rest[x+1],Z=rest[x+2],w=smooth((.985-Y)/.16),g=smooth(X/.14+.5);let a=this.at(k);
   if(w>0){const t=h=>R.pt(h,[X-J[h][0],Y-J[h][1],Z-J[h][2]]);a=V.lerp(a,g>=1?t(11):g<=0?t(14):V.lerp(t(14),t(11),g),w)}o[x]=a[0];o[x+1]=a[1];o[x+2]=a[2]}return o}
 // On the side of a leg that points straight down, cloth that has ridden up over the hips is brought back to where it hangs, so a skirt never stays up after a kick
 settle(N){const{p,q,n,rest,rig:R}=this,s=R.s,u=Q.rot(R.q[0],[0,1,0]),w=[1,-1].map(g=>{const h=g>0?11:14,d=V.norm(V.sub(R.w[h+1],R.w[h]));return smooth((-V.dot(d,u)-.80)/.14)});if(!w[0]&&!w[1])return;
  for(let k=64;k<n;k++){const x=k*3,a=this.at(k),up=((p[x]-a[0])*u[0]+(p[x+1]-a[1])*u[1]+(p[x+2]-a[2])*u[2])/s,e=smooth((up-.030)/.045);if(e<=0)continue;const m=(1-Math.pow(.80,N))*e*lerp(w[1],w[0],smooth(rest[x]/.12+.5));for(let c=0;c<3;c++){const d=(a[c]-p[x+c])*m;p[x+c]+=d;q[x+c]+=d}}}
 // drape: a light pull towards the feet, so the skirt stays down when its wearer is face down on top of someone
 step(S,from,f,G0,G1,WG){const wg=WG?WG.w:0;const{p,q,n,K,rest,reach}=this,g=this.drape?Q.rot(this.rig.q[0],[0,-.0036*this.drape*(1-wg),0]):[0,0,0],sf=this.stiff===undefined?.32:this.stiff,hard=Math.max(0,(sf-.32)/.68),soft=Math.max(0,(.32-sf)/.32),dp=(lerp(.975,.70,hard)+.017*soft)*(1-.55*wg),ks=1-.75*soft,hold=hard*hard*.30;
  // stiffness: 8 of 25 is ordinary cloth. Below it the cloth folds more easily and swings longer; above it, it keeps its cut shape and moves with her
  for(let i=0;i<32;i++){const a=this.at(i),b=from?V.lerp(from[i],a,f):a;p.set(b,i*3);q.set(b,i*3)}
  for(let k=32;k<n;k++){const x=k*3;let vx=(p[x]-q[x])*dp,vy=(p[x+1]-q[x+1])*dp,vz=(p[x+2]-q[x+2])*dp;const l=Math.hypot(vx,vy,vz);if(l>.07){const m=.07/l;vx*=m;vy*=m;vz*=m}q[x]=p[x];q[x+1]=p[x+1];q[x+2]=p[x+2];p[x]+=vx+g[0];p[x+1]+=vy-.0027+g[1];p[x+2]+=vz+g[2];if(hold&&G1){const h=hold*(1-.75*this.lift[rest[x]>0?0:1]);for(let c=0;c<3;c++)p[x+c]+=(lerp(G0[x+c],G1[x+c],f)-p[x+c])*h}}
  if(wg)(this.st0||(this.st0=new Float32Array(n*3))).set(q);
  if(this.tuck){const W=this.rig.w,s=this.rig.s,q0=this.rig.q[0],C=V.add(W[0],Q.rot(q0,[0,-.075*s,0])),dir=V.norm(V.sub(V.lerp(W[12],W[15],.5),V.lerp(W[11],W[14],.5)));
   // tuck: the middle of the front and back gathers down between the thighs close to the hips, so an open leg position stays covered
   for(let k=64;k<n;k++){const rx=rest[k*3]/.075,w=1-rx*rx;if(w<=0)continue;const j=k>>5,t=V.add(V.mad(C,dir,(.02+.015*j)*s),Q.rot(q0,[rest[k*3]*.6*s,0,(rest[k*3+2]>0?.02:-.02)*s])),m=w*Math.min(1,(j-1)/3)*.10*this.tuck,x=k*3;for(let c=0;c<3;c++)p[x+c]+=(t[c]-p[x+c])*m}}
  const kn=this.kn,ka=this.ka,kb=this.kb,kr=this.kr,kt=this.kt,TL=this.tight||this.long,tg=this.tight?.20:.12;
  for(let it=0;it<6;it++){
   for(let c=0;c<kn;c++){const x=ka[c],y=kb[c],r=kr[c],t=kt[c];let dx=p[y]-p[x],dy=p[y+1]-p[x+1],dz=p[y+2]-p[x+2];const l=Math.sqrt(dx*dx+dy*dy+dz*dz)||1e-6;let e;
    if(t===0)e=(l-r)*(l>r?1:.5);else if(t===1)e=TL?(l>r*1.9?(l-r*1.9)*.9+r*.18:(l-r)*tg):l>r*1.25?(l-r*1.25)*.9+r*.03:(l-r)*.12;else if(t===2)e=TL?(l>r*1.7?(l-r*1.7)*.5:(l-r)*.10):l>r*1.2?(l-r*1.2)*.5:(l-r)*.05;else if(l<r)e=(l-r)*(t===3?.05:.10);else continue;if(wg&&l<r)e*=1-.85*wg;/* gathered cloth folds up easily */
    if(soft&&t)e*=ks;const wa=x<96?0:y<96?1:.5,wb=1-wa;e/=l;dx*=e;dy*=e;dz*=e;if(wa){p[x]+=dx*wa;p[x+1]+=dy*wa;p[x+2]+=dz*wa}if(wb&&y>=96){p[y]-=dx*wb;p[y+1]-=dy*wb;p[y+2]-=dz*wb}}
   for(let k=32;k<n;k++){const x=k*3,y=(k&31)*3,dx=p[x]-p[y],dy=p[x+1]-p[y+1],dz=p[x+2]-p[y+2],l=Math.sqrt(dx*dx+dy*dy+dz*dz);if(l>reach[k]){const m=reach[k]/l;p[x]=p[y]+dx*m;p[x+1]=p[y+1]+dy*m;p[x+2]=p[y+2]+dz*m}}
   // tether: how far a point may stray from where it would sit if it were sewn to her hip and thigh. Without it a leg moved by hand could sweep the whole skirt off one hip
   if(G1){const c0=(this.tuck?1.7:1)*(1+3*wg),hf=this.lift;for(let k=32;k<n;k++){const x=k*3,c=c0*(1+14*hf[rest[x]>0?0:1]*smooth(rest[x+2]/.06+1.1)),ex=lerp(G0[x],G1[x],f)-p[x],ey=lerp(G0[x+1],G1[x+1],f)-p[x+1],ez=lerp(G0[x+2],G1[x+2],f)-p[x+2],l=Math.sqrt(ex*ex+ey*ey+ez*ez),m=(.026+.42*reach[k])*c;if(l>m){const w=(l-m)/l*.5;p[x]+=ex*w;p[x+1]+=ey*w;p[x+2]+=ez*w;q[x]+=ex*w*.7;q[x+1]+=ey*w*.7;q[x+2]+=ez*w*.7}}}
   if(WG)this.ride(WG,G1);if(it===2||it===5){if(this.long&&wg<.3)this.wrap();this.collide(S)}}
  // a gathered point caught between two pushes would hop back and forth: whatever turns round from one step to the next is damped out
  if(wg){const s=this.st0,D=this.dl||(this.dl=new Float32Array(n*3)),G=this.gn||(this.gn=new Float32Array(n).fill(1));let ms=0;for(const e of S)ms=Math.max(ms,V.dist(e[0],e[4]),V.dist(e[1],e[5]));/* once it lies there, it only shifts as fast as the bodies do, and a little */const cap=.0022+1.6*ms+(wg<.97?.05:.030*Math.exp(-(this.wg.n=(this.wg.n||0)+1)/22));if(wg<.97)this.wg.n=0;const rs=Math.max(1-smooth((this.wg.n-50)/110)*.92,Math.min(1,ms/.003));/* while nobody moves it comes to rest */for(let k=32;k<n;k++){const x=k*3;let a=p[x]-s[x],b=p[x+1]-s[x+1],c=p[x+2]-s[x+2];const t=a*D[x]+b*D[x+1]+c*D[x+2],l=a*a+b*b+c*c;G[k]=t<0&&l>1e-7?Math.max(.12,G[k]*.6):Math.min(1,G[k]*1.04);const m=Math.min((1-(1-G[k])*wg)*rs,cap/Math.sqrt(l+1e-12));D[x]=a;D[x+1]=b;D[x+2]=c;if(m<1){for(let i=0;i<3;i++){const e=(p[x+i]-s[x+i])*(1-m);p[x+i]-=e}q[x]=lerp(p[x],q[x],m);q[x+1]=lerp(p[x+1],q[x+1],m);q[x+2]=lerp(p[x+2],q[x+2],m)}}}}
 // Long skirts: every point knows which side of the leg it started on. If a fast leg got past it, it is brought back round to that side
 wrap(){const{p,q,n,rest,rig:R}=this,s=R.s,z=R.look&&R.look.shape||SH0,zt=z.thigh+(z.thw+z.thd)*.5,r0=(.092+this.th)*(1+(zt-1)*.7)*s,r1=(.060+this.th*.5)*Math.min(zt,1.3)*s;
  for(const g of[1,-1]){const h=g>0?11:14,H=R.w[h],E=V.sub(R.w[h+1],H),L=V.dot(E,E)||1e-9,a=V.mul(E,1/Math.sqrt(L)),Z=this.dirs||(this.dirs=new Map());
   for(let k=64;k<n;k++){const x=k*3;if(rest[x]*g<-.012)continue;const u=[rest[x]-g*.105,0,rest[x+2]-.004];let w=Q.rot(R.q[h],V.norm(u));w=V.norm(V.mad(w,a,-V.dot(w,a)));
    const v=[p[x]-H[0],p[x+1]-H[1],p[x+2]-H[2]],t=V.dot(v,E)/L;if(t<.12||t>1.12)continue;const c=V.mad(v,E,-t),d=V.dot(c,w),b=V.mad(c,w,-d),l=V.len(b),r=lerp(r0,r1,Math.min(t,1));if(l>r*.92)continue;const need=Math.sqrt(r*r-l*l);if(d>=need*.6||d<-.40)continue;const m=Math.min(need-d,.07);
    for(let i=0;i<3;i++){p[x+i]+=w[i]*m;q[x+i]+=w[i]*m}}}}
 collide(S){const{p,q,n}=this,hit=this.hit||(this.hit=new Uint8Array(n));hit.fill(0);for(let z=S.length-1;z>=0;z--){const[a,b,ra,rb,a0,b0]=S[z],ex=b[0]-a[0],ey=b[1]-a[1],ez=b[2]-a[2],L=ex*ex+ey*ey+ez*ez||1e-9;
   for(let k=32;k<n;k++){const x=k*3,px=p[x]-a[0],py=p[x+1]-a[1],pz=p[x+2]-a[2];let t=(px*ex+py*ey+pz*ez)/L;t=t<0?0:t>1?1:t;const dx=px-ex*t,dy=py-ey*t,dz=pz-ez*t,r=ra+(rb-ra)*t,d2=dx*dx+dy*dy+dz*dz;if(d2>=r*r)continue;const d=Math.sqrt(d2)||1e-6,m=(r-d)/d;
    p[x]+=dx*m;p[x+1]+=dy*m;p[x+2]+=dz*m;hit[k]++;
    // friction: ride along with the surface it touches
    for(let c=0;c<3;c++){const sv=(a[c]+(b[c]-a[c])*t)-(a0[c]+(b0[c]-a0[c])*t);q[x+c]+=(p[x+c]-sv-q[x+c])*.35}}}
  // cloth pinched between two bodies stays put instead of buzzing
  for(let k=32;k<n;k++)if(hit[k]>1){const x=k*3;for(let c=x;c<x+3;c++)q[c]+=(p[c]-q[c])*.7}
  for(let k=32;k<n;k++){const x=k*3;if(p[x+1]<.014){p[x+1]=.014;q[x]+=(p[x]-q[x])*.5;q[x+2]+=(p[x+2]-q[x+2])*.5}}}
}

/* The frill on the frilled crop top: a gathered strip of cloth sewn on in a line round the bust. 48 strands of 5 points swing, fall and rest on her and on the other wrestler,
   and a finer, pleated strip is drawn through them. The fitted band under it always covers the bust, however the frill flies. */
const FRN=48;
class Frill{
 constructor(f){this.f=f;const b=f.body,P=b.p,D=f.mesh.off,n=b.m.length,z=f.look.shape||SH0,big=clamp(z.bust+(z.buw+z.bud)*.5,.6,1.8);this.big=big;const[LK,LX]=frillLen(f.look.kit),M=this.M=5+Math.round(LX/.045);this.LX=LX;this.ratio=LK+LX/.075;this.R0=[];
  // the seam: the outermost point of the real, shaped body in each direction at bust height
  const best=Array.from({length:FRN},()=>[-1,-1]);for(let i=0;i<n;i++){if(b.m[i])continue;const y=P[i*3+1];if(Math.abs(y-1.326)>.006||Math.abs(P[i*3])>.165)continue;const x=P[i*3]+(D?D[i*3]:0),w=P[i*3+2]+(D?D[i*3+2]:0),a=Math.atan2(x,w-.02),k=((Math.round(a/(2*Math.PI)*FRN)%FRN)+FRN)%FRN,r=Math.hypot(x,w-.02);if(r>best[k][0])best[k]=[r,i]}
  for(let k=0;k<FRN;k++){let q=0;while(best[(k+q)%FRN][1]<0&&q<FRN)q++;const i=best[(k+q)%FRN][1],a=k/FRN*2*Math.PI,r=best[(k+q)%FRN][0]+.0035;this.R0.push(i<0?[Math.sin(a)*.12,1.326,.02+Math.cos(a)*.10]:[Math.sin(a)*r,P[i*3+1]+(D?D[i*3+1]:0),.02+Math.cos(a)*r])}
  // two passes of smoothing: the cloth bridges the gap between the breasts instead of dipping into it
  for(let q=0;q<2;q++){const o=this.R0.map(v=>[...v]);this.R0.forEach((v,k)=>{const a=o[(k+FRN-1)%FRN],c=o[(k+1)%FRN];for(const j of[0,1,2])v[j]=v[j]*.5+(a[j]+c[j])*.25;const m=Math.hypot(o[k][0],o[k][2]-.02),l=Math.hypot(v[0],v[2]-.02);if(l<m){v[0]*=m/l;v[2]=.02+(v[2]-.02)*m/l}})}
  this.len=this.R0.map(v=>lerp(.052,.086,smooth((v[2]+.02)/.10))*lerp(1,big,.5)*LK+LX);this.gap=this.R0.map((v,k)=>V.dist(v,this.R0[(k+1)%FRN]));this.reach=Math.max(...this.len)+.20;this.p=new Float32Array(FRN*M*3);this.q=new Float32Array(FRN*M*3);this.cold=true;this.acc=0;
  // the drawn strip
  const S=4,W=this.W=FRN*S,H=this.H=9+(M-5)*2;this.V=new Float32Array((W+1)*H*8);const I=[];for(let j=0;j<H-1;j++)for(let i=0;i<W;i++){const a=j*(W+1)+i,c=a+W+1;I.push(a,c,a+1,a+1,c,c+1)}this.I=new Uint16Array(I);this.on=true}
 seam(k){const R=this.f.rig,r=this.R0[k],J=R.J[2],jg=R.jig,p=R.pt(2,[r[0],r[1]-J[1],r[2]-J[2]]);if(jg)for(const g of[0,1]){const s=g?-1:1,d=(r[0]-s*.0618)**2+(r[1]-1.318)**2+(r[2]-.080)**2,w=Math.exp(-d/(.0042*this.big));for(let c=0;c<3;c++)p[c]+=jg[g*4+c]*w}return p}
 solids(o){const R=this.f.rig,s=R.s,J=R.J[2],jg=R.jig,P=(x,y,z)=>R.pt(2,[x,y-J[1],z-J[2]]),b=this.big,L=[];for(const g of[1,-1]){const c=P(g*(.0618+.012*(b-1)),1.316,.0765+.020*(b-1)),i=g>0?0:4;if(jg)for(let q=0;q<3;q++)c[q]+=jg[i+q]*.9;L.push([c,c,(.0665+.034*(b-1))*s,(.0665+.034*(b-1))*s]);L.push([P(g*.050,1.20,0),P(g*.052,1.36,-.004),.074*s,.080*s]);if(this.LX>.02){const J1=R.J[1],kw=1+((this.f.look.shape||SH0).waist-1)*.45;L.push([R.pt(1,[g*.036-J1[0],1.02-J1[1],-J1[2]]),P(g*.036,1.20,0),.069*kw*s,.072*kw*s])}}
  for(const c of this.f.caps||[])if(c.l&&(c.l[1]==='a'||this.LX>.05&&c.l[1]==='l'))L.push([c.p,c.q,c.a,c.b]);if(o&&V.dist(o.rig.w[2],R.w[2])<1.1)for(const c of o.caps||[])L.push([c.p,c.q,c.a,c.b]);/* only what the cloth could touch */const C=P(0,1.326,.01),rr=this.reach*s;return L.filter(([a,b,ra,rb])=>{const e=V.sub(b,a),t=clamp(V.dot(V.sub(C,a),e)/(V.dot(e,e)||1e-9),0,1);return V.dist(C,V.mad(a,e,t))<rr+Math.max(ra,rb)})}
 reset(){const M=this.M,d=Q.rot(this.f.rig.q[2],[0,-1,0]);for(let k=0;k<FRN;k++){const a=this.seam(k),h=this.len[k]*this.f.rig.s/(M-1);for(let j=0;j<M;j++){const v=V.mad(a,d,h*j);this.p.set(v,(k*M+j)*3);this.q.set(v,(k*M+j)*3)}}this.old=null}
 update(dt,o){const M=this.M,R=this.f.rig,s=R.s,p=this.p,q=this.q,A=this.R0.map((_,k)=>this.seam(k));let first=false;if(this.cold||V.dist([p[0],p[1],p[2]],A[0])>.45){this.cold=false;this.reset();first=true}
  this.acc=Math.min(this.acc+dt,.05);let N=Math.floor(this.acc*120+1e-4);this.acc-=N/120;if(first)N=60;if(N){const S=this.solids(o),B=this.old||A,up=Q.rot(R.q[2],[0,1,0]);
   for(let z=1;z<=N;z++){const u=first?1:z/N;for(let k=0;k<FRN;k++){const a=V.lerp(B[k],A[k],u),x0=k*M*3;p.set(a,x0);q.set(a,x0);for(let j=1;j<M;j++){const x=x0+j*3;let v=[p[x]-q[x],p[x+1]-q[x+1],p[x+2]-q[x+2]];const l=Math.hypot(...v),m=(l>.03?.03/l:1)*.982;for(let c=0;c<3;c++){q[x+c]=p[x+c];p[x+c]+=v[c]*m}p[x+1]-=9.8/14400}}
    for(let it=0;it<3;it++){for(let k=0;k<FRN;k++){const h=this.len[k]*s/(M-1),g=this.gap[k]*s*1.45+.002;for(let j=1;j<M;j++){const x=(k*M+j)*3,y=x-3;let dx=p[x]-p[y],dy=p[x+1]-p[y+1],dz=p[x+2]-p[y+2],l=Math.hypot(dx,dy,dz)||1e-6,e=(l-h)/l,w=j===1?1:.5;p[x]-=dx*e*w;p[x+1]-=dy*e*w;p[x+2]-=dz*e*w;if(j>1){p[y]+=dx*e*(1-w);p[y+1]+=dy*e*(1-w);p[y+2]+=dz*e*(1-w)}
       // neighbours stay a pleat's width apart, with plenty of slack because the strip is gathered
       const n=(((k+1)%FRN)*M+j)*3;dx=p[n]-p[x];dy=p[n+1]-p[x+1];dz=p[n+2]-p[x+2];l=Math.hypot(dx,dy,dz)||1e-6;if(l>g||l<g*.45){e=(l-(l>g?g:g*.45))/l*.35;p[x]+=dx*e;p[x+1]+=dy*e;p[x+2]+=dz*e;p[n]-=dx*e;p[n+1]-=dy*e;p[n+2]-=dz*e}
       // sewn cloth can't fold back up over its own seam: it may stand out, but not flip over
       if(it===2){const s0=k*M*3,d=(p[x]-p[s0])*up[0]+(p[x+1]-p[s0+1])*up[1]+(p[x+2]-p[s0+2])*up[2],mx=h*j*.25;if(d>mx)for(let c=0;c<3;c++)p[x+c]-=up[c]*(d-mx)*.5}}}
     for(let i=0;i<S.length;i++){const[a,b,ra,rb]=S[i],E=V.sub(b,a),L=V.dot(E,E)||1e-9,ga=.0045;for(let k=0;k<FRN;k++)for(let j=1;j<M;j++){const x=(k*M+j)*3,px=p[x]-a[0],py=p[x+1]-a[1],pz=p[x+2]-a[2],t=clamp((px*E[0]+py*E[1]+pz*E[2])/L,0,1),dx=px-E[0]*t,dy=py-E[1]*t,dz=pz-E[2]*t,rr=lerp(ra,rb,t)+ga,d=dx*dx+dy*dy+dz*dz;if(d>=rr*rr)continue;const l=Math.sqrt(d)||1e-6,m=(rr-l)/l;p[x]+=dx*m;p[x+1]+=dy*m;p[x+2]+=dz*m;for(let c=0;c<3;c++)q[x+c]+=(p[x+c]-q[x+c])*.12}}}
    // squashed or not, the cloth never stretches: pull each point back to its own length from the one above
    for(let k=0;k<FRN;k++){const h=this.len[k]*s/(M-1)*1.12;for(let j=1;j<M;j++){const x=(k*M+j)*3,y=x-3,dx=p[x]-p[y],dy=p[x+1]-p[y+1],dz=p[x+2]-p[y+2],l=Math.hypot(dx,dy,dz);if(l>h){const m=h/l;p[x]=p[y]+dx*m;p[x+1]=p[y+1]+dy*m;p[x+2]=p[y+2]+dz*m}if(p[x+1]<.006)p[x+1]=.006}}}
   this.old=A.map(v=>[...v])}
  this.skin()}
 // a pleated strip through the strands: smooth along and across, with folds that open towards the hem
 skin(){const{p,V:O,W,H,M}=this,S=4,G=(k,j,c)=>p[(((k%FRN)+FRN)%FRN*M+j)*3+c],T=W+1;const cr=(a,b,c,d,t)=>b+.5*t*(c-a+t*(2*a-5*b+4*c-d+t*(3*(b-c)+d-a))),s=this.f.rig.s;
  for(let j=0;j<H;j++){const v=j/(H-1)*(M-1),j0=Math.min(M-2,v|0),u=v-j0;for(let i=0;i<=W;i++){const k=(i/S)|0,t=i/S-k,o=(j*T+i)*8;for(let c=0;c<3;c++){const f=q=>cr(G(k-1,q,c),G(k,q,c),G(k+1,q,c),G(k+2,q,c),t);O[o+c]=M>5?cr(f(Math.max(0,j0-1)),f(j0),f(j0+1),f(Math.min(M-1,j0+2)),u):lerp(f(j0),f(j0+1),u)}O[o+6]=i/W;O[o+7]=j/(H-1)}}
  const nrm=()=>{for(let j=0;j<H;j++)for(let i=0;i<=W;i++){const a=(j*T+(i?i-1:W-1))*8,b=(j*T+(i<W?i+1:1))*8,c=(Math.max(0,j-1)*T+i)*8,d=(Math.min(H-1,j+1)*T+i)*8,x1=O[b]-O[a],y1=O[b+1]-O[a+1],z1=O[b+2]-O[a+2],x2=O[d]-O[c],y2=O[d+1]-O[c+1],z2=O[d+2]-O[c+2],nx=y2*z1-z2*y1,ny=z2*x1-x2*z1,nz=x2*y1-y2*x1,l=Math.hypot(nx,ny,nz)||1,o=(j*T+i)*8;O[o+3]=nx/l;O[o+4]=ny/l;O[o+5]=nz/l}};nrm();
  for(let j=1;j<H;j++){const v=j/(H-1);for(let i=0;i<=W;i++){const o=(j*T+i)*8,a=i/W*Math.PI*2,w=(.0010+.0085*v*v*.6+.0040*v)*s,f=w*(1.0+Math.sin(a*32+1.2*Math.sin(a*3))*.95);O[o]+=O[o+3]*f;O[o+1]+=O[o+4]*f+.0016*s*v*Math.sin(a*32+1.7);O[o+2]+=O[o+5]*f}}nrm()}
}
