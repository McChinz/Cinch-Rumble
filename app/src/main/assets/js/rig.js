'use strict';
// Pose -> skeleton. A pose is torso placement plus four IK limb targets.
const LIMB={la:[B.uaL,B.faL,B.haL],ra:[B.uaR,B.faR,B.haR],ll:[B.thL,B.shL,B.ftL],rl:[B.thR,B.shR,B.ftR]};
const colsQ=(d,n)=>Q.fromCols(d,n,V.cross(d,n));
class Rig{
 constructor(body,scale){this.hs=body.hs;this.nk=body.nk||0;this.J=body.J;this.s=scale;this.q=[];this.w=[];for(let i=0;i<27;i++){this.q[i]=[0,0,0,1];this.w[i]=[...this.J[i]]}
  this.mat=new Float32Array(27*12);this.rest={};
  for(const k in LIMB){const[a,b,c]=LIMB[k],J=this.J,arm=k[1]==='a',d1=V.norm(V.sub(J[b],J[a])),d2=V.norm(V.sub(J[c],J[b])),pole=arm?[0,0,-1]:[0,0,1];
   const n=V.norm(V.cross(d1,pole)),n2=V.norm(V.cross(d2,pole)),o=x=>V.norm(V.cross(V.cross(x[0],x[1]),x[0]));
   this.rest[k]={l1:V.dist(J[a],J[b]),l2:V.dist(J[b],J[c]),q1:Q.conj(colsQ(d1,o([d1,n]))),q2:Q.conj(colsQ(d2,o([d2,n2])))}}}
 pt(i,off){return V.add(this.w[i],Q.rot(this.q[i],V.mul(off,this.s)))}
 torso(S){const{J,s,q,w}=this,ch=(p,c,r,cut=0)=>{q[c]=Q.mul(q[p],r);const o=V.sub(J[c],J[p]);o[1]-=cut;w[c]=V.add(w[p],Q.rot(q[p],V.mul(o,s)))};
  w[0]=S.p;q[0]=S.q;const e=(a,k)=>Q.mul(Q.mul(Q.axis([0,1,0],a[2]*D2R*k),Q.axis([0,0,1],a[1]*D2R*k)),Q.axis([1,0,0],a[0]*D2R*k));
  ch(0,1,e(S.s,.5));ch(1,2,e(S.s,.5));ch(2,3,e(S.h,.45),this.nk*.42);ch(3,4,e(S.h,.55),this.nk*.58);
  for(const k in LIMB){const[a]=LIMB[k],p=k[1]==='a'?2:0;w[a]=V.add(w[p],Q.rot(q[p],V.mul(V.sub(J[a],J[p]),s)))}}
 limb(k,t,pole,flat){const[a,b,c]=LIMB[k],{q,w,s}=this,R=this.rest[k],l1=R.l1*s,l2=R.l2*s;let d=V.sub(t,w[a]),L=V.len(d);d=V.norm(d);
  if(k[1]==='a'){const pull=clamp((L-(l1+l2)*.97),0,.06);w[a]=V.mad(w[a],d,pull);L-=pull}
  L=clamp(L,Math.abs(l1-l2)+.06,(l1+l2)*.995);let n=V.cross(d,pole);if(V.len(n)<.01)n=V.cross(d,[.3,.2,.9]);n=V.norm(n);
  let m=V.norm(V.cross(n,d));const ca=clamp((l1*l1+L*L-l2*l2)/(2*l1*L),-1,1),sa=Math.sqrt(1-ca*ca);
  // keep knees and elbows on top of the mat by swinging them around the limb axis
  const cy=w[a][1]+d[1]*l1*ca,rr=l1*sa,mn=(k[1]==='a'?.04:.062)*s;if(rr>1e-4&&cy+rr*m[1]<mn){const am=Math.hypot(m[1],n[1])||1e-6,p0=Math.atan2(n[1],m[1]),c=clamp((mn-cy)/(rr*am),-1,1),o=Math.acos(c),w1=x=>Math.atan2(Math.sin(x),Math.cos(x)),a1=w1(p0+o),a2=w1(p0-o),f=Math.abs(a1)<Math.abs(a2)?a1:a2,C=Math.cos(f),Z=Math.sin(f),m2=V.add(V.mul(m,C),V.mul(n,Z));n=V.add(V.mul(n,C),V.mul(m,-Z));m=m2}
  w[b]=V.add(w[a],V.add(V.mul(d,l1*ca),V.mul(m,l1*sa)));w[c]=V.mad(w[a],d,L);
  const d1=V.norm(V.sub(w[b],w[a])),d2=V.norm(V.sub(w[c],w[b]));q[a]=Q.mul(colsQ(d1,n),R.q1);q[b]=Q.mul(colsQ(d2,n),R.q2);
  if(k[1]==='a'){q[c]=q[b];const i=k[0]==='l'?0:1,e=(this.op=this.op||[0,0])[i]=smooth((flat-.35)/.4);
   if(flat>0){const sx=i?-1:1,up=Q.rot(q[2],[0,1,0]),F=V.norm([up[0]+sx*.0+d2[0]*.35,0,up[2]+d2[2]*.35]);q[c]=Q.slerp(q[b],Q.mul(colsQ(F,[0,-1,0]),Q.conj(colsQ([ARMD[0]*sx,ARMD[1],0],[ARMD[1]*sx,-ARMD[0],0]))),flat)}
   q[25+i]=q[c];w[25+i]=w[c]}
  else{let r=Q.mul(q[b],Q.axis([1,0,0],35*D2R));if(flat>0){let f=Q.rot(q[b],[0,0,1]);f=V.norm([f[0],0,f[2]]);r=Q.slerp(r,Q.look([0,1,0],f),flat)}q[c]=r}}
 // long hair: a two-link chain with gravity that slides over the head, neck, back and mat
 tail(dt){const s=this.s*this.hs,J=this.J,o=V.add(this.w[4],Q.rot(this.q[4],V.mul(V.sub(J[17],J[4]),s))),L=[V.dist(J[17],J[18])*s,.17*s],dn=Q.rot(this.q[4],[0,-1,0]),bk=Q.rot(this.q[4],[0,0,-1]),h=clamp(dt,0,.04);
  let T=this.tp;if(!T||V.dist(T[0],o)>.7){T=this.tp=[V.mad(o,dn,L[0]),V.mad(o,dn,L[0]+L[1])];this.tv=[[0,0,0],[0,0,0]]}
  const back=Q.rot(this.q[2],[0,0,-1]),sp=[[this.pt(4,[0,.1,-.005]),.09*s],[this.w[3],.055*s],[V.lerp(this.w[2],this.w[3],.8),.09*s],[V.lerp(this.w[2],this.w[3],.45),.122*s],[V.lerp(this.w[2],this.w[3],.1),.118*s],[this.w[5],.075*s],[this.w[8],.075*s]];
  const N=T.map((p,i)=>V.mad(p,V.mul(V.add(this.tv[i],[0,-9.8*h,0]),Math.exp(-8*h)),h));
  for(let k=0;k<4;k++){N[0]=V.mad(o,V.norm(V.sub(N[0],o)),L[0]);N[1]=V.mad(N[0],V.norm(V.sub(N[1],N[0])),L[1]);for(let i=0;i<2;i++){for(const[c,r]of sp){const d=V.sub(N[i],c),l=V.len(d);if(l<r)N[i]=V.mad(c,V.norm(V.mad(d,i?back:bk,.03)),r)}N[i][1]=Math.max(N[i][1],.035)}}
  if(h>.004)this.tv=N.map((p,i)=>V.mul(V.sub(p,T[i]),1/h).map(x=>clamp(x,-3,3)));this.tp=N;
  const f=Q.rot(this.q[4],[0,0,1]),al=Q.rot(this.q[4],[0,1,0]),ori=d=>{const y=V.mul(V.norm(d),-1);return Q.look(y,Math.abs(V.dot(y,f))>.95?al:f)};this.w[17]=o;this.q[17]=ori(V.sub(N[0],o));this.w[18]=N[0];this.q[18]=ori(V.sub(N[1],N[0]))}
 matrices(){const m=this.mat,s=this.s;for(const[h,a,b,j]of[[19,11,12,12],[20,14,15,15],[21,5,6,6],[22,8,9,9],[23,0,11,11],[24,0,14,14]]){this.q[h]=Q.slerp(this.q[a],this.q[b],.5);this.w[h]=this.w[j]}
  // A tightly folded knee or elbow squeezes flesh into the crook: thicken the half-angle bone towards the fold and slightly sideways.
  const fold=[0,0];for(const[n,h,a,b]of[[0,19,11,12],[1,20,14,15]]){const d=Math.min(1,Math.abs(this.q[a].reduce((t,v,i)=>t+v*this.q[b][i],0))),f=fold[n]=smooth((2*Math.acos(d)-.7)/1.3);this.w[h]=V.add(this.w[h],Q.rot(this.q[h],[0,-.004*f*s,-.030*f*s]))}
  for(let i=0;i<27;i++){const q=this.q[i],k=i===4||i===17||i===18?s*this.hs:i===7||i===10?s*Math.max(.001,1-this.op[i===7?0:1]):i>24?s*Math.max(.001,this.op[i-25]):s,fo=i===19?fold[0]:i===20?fold[1]:0,x=Q.rot(q,[k*(1+.10*fo),0,0]),y=Q.rot(q,[0,k,0]),z=Q.rot(q,[0,0,k*(1+.50*fo)]),j=this.J[i],w=this.w[i],o=i*12;
   for(let r=0;r<3;r++){m[o+r*4]=x[r];m[o+r*4+1]=y[r];m[o+r*4+2]=z[r];m[o+r*4+3]=w[r]-(x[r]*j[0]+y[r]*j[1]+z[r]*j[2])}}return m}
 spheres(){const W=this.w,s=this.s,mid=(a,b,t=.5)=>V.lerp(W[a],W[b],t);return[[...W[0],.15*s],[...mid(1,2),.14*s],[...mid(2,3,.45),.17*s],[...this.pt(4,[0,.11,0]),.11*s],
  [...mid(5,6),.07*s],[...mid(6,7,.6),.06*s],[...mid(8,9),.07*s],[...mid(9,10,.6),.06*s],[...mid(11,12,.6),.09*s],[...mid(12,13,.6),.07*s],[...mid(14,15,.6),.09*s],[...mid(15,16,.6),.07*s]]}
}
