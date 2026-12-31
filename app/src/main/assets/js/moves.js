'use strict';
/* Custom moves. A move is a list of key poses for two wrestlers: a hip position plus one rotation per joint.
   Everything between two keys is filled in here. Limbs can be planted on the mat or stuck to the other wrestler, and stay there while the bodies move. */
const FKP=[-1,0,1,2,3,2,5,6,2,8,9,0,11,12,0,14,15];
const EASES=[['Smooth',u=>smooth(u)],['Even',u=>u],['Snap',u=>1-Math.pow(1-u,3)],['Heavy',u=>u*u*u],['Step',u=>u<1?0:1],['Slow start',u=>u*u*(3-u)/2],['Slow end',u=>1-(1-u)*(1-u)*(2+u)/2],['Stop',u=>smooth(u)]];
const PINL=['ll','rl','la','ra'];
const QN=q=>{const l=Math.hypot(q[0],q[1],q[2],q[3])||1;return[q[0]/l,q[1]/l,q[2]/l,q[3]/l]}; // rotations are kept at unit length, or tiny errors would grow with every edit
const FK={
 // reads the joint rotations out of a rig
 grab(r){const q=r.q,S={p:[...r.w[0]],r:[QN(q[0])],h:r.op?r.op.map(v=>v>1?v:v>.5?1:0):[0,0]};for(let i=1;i<17;i++)S.r[i]=QN(Q.mul(Q.conj(q[FKP[i]]),q[i]));return S},
 // writes them back, every joint following its parent
 put(r,S,k=1){r.w[0]=V.mul(S.p,k);r.q[0]=QN(S.r[0]);for(let i=1;i<17;i++){const p=FKP[i];r.q[i]=QN(Q.mul(r.q[p],S.r[i]));r.w[i]=V.add(r.w[p],Q.rot(r.q[p],V.mul(V.sub(r.J[i],r.J[p]),r.s)))}r.op=[...S.h];this.hands(r)},
 hands(r){for(const i of[0,1]){r.q[25+i]=r.q[7+i*3];r.w[25+i]=r.w[7+i*3]}},
 mix(a,b,u){return{p:V.lerp(a.p,b.p,u),r:a.r.map((q,i)=>Q.slerp(q,b.r[i],u)),h:a.h.map((v,i)=>lerp(v,b.h[i],u))}},
 // moves the pair as a whole: where they stand in the ring and which way they face
 place(r,o,yaw){const y=Q.axis([0,1,0],yaw);for(let i=0;i<17;i++){r.w[i]=V.add(o,Q.rot(y,r.w[i]));r.q[i]=Q.mul(y,r.q[i])}this.hands(r)},
 hinge(r,L){return Q.rot(Q.conj(r.rest[L].q1),[0,1,0])}, // the axis a knee or elbow bends about, in the resting body
 // the plane a limb bends in right now: [its normal, where the knee or elbow is off the straight line, the line]. A straight limb has no plane of its own, so there the hinge decides
 plane(r,L){const[a,b,c]=LIMB[L],od=V.norm(V.sub(r.w[c],r.w[a])),x=V.sub(r.w[b],r.w[a]),v=V.mad(x,od,-V.dot(x,od)),k=V.len(v);let h=Q.rot(r.q[a],this.hinge(r,L));h=V.mad(h,od,-V.dot(h,od));let N=V.len(h)>.05?V.norm(h):null;const H=N;if(k>.004){const G=V.norm(V.cross(od,v));if(!N)N=G;else{const d=V.dot(G,N);if(d>0)N=V.norm(V.lerp(N,G,smooth(k/.025)));else N=G}}N=N||V.norm(V.cross(od,Math.abs(od[1])<.9?[0,1,0]:[1,0,0]));return[N,v,od,H&&k<.03&&V.dot(N,H)<0?H:null]},
 // two-bone solve: puts a hand or foot at t, keeping the knee or elbow on the side it was on. It only turns the limb from the pose it is in, so every twist
 // that was set by hand stays, and asking for the place it already has changes nothing
 ik(r,L,t,qe,pole){const[a,b,c]=LIMB[L],R=r.rest[L],s=r.s,l1=R.l1*s,l2=R.l2*s,A=r.w[a],[N0,,od,H]=this.plane(r,L),D0=V.dist(r.w[c],A),o1=V.norm(V.sub(r.w[b],A)),o2=V.norm(V.sub(r.w[c],r.w[b]));let N=N0,d=V.sub(t,A),D=V.len(d);d=D<1e-4?[0,-1,0]:V.norm(d);
  let P=pole||V.cross(N,od),n=V.cross(d,P);if(V.len(n)<.02)n=V.mad(N,d,-V.dot(N,d));n=V.norm(n);/* a hair past straight: it stays as it is, unless it is asked to bend the proper way */if(H&&V.dot(n,H)>0)N=H;
  D=clamp(D,Math.min(D0,Math.abs(l1-l2)+.07),Math.max(Math.min(D0,l1+l2),(l1+l2)*.9985));const m=V.norm(V.cross(n,d)),ca=clamp((l1*l1+D*D-l2*l2)/(2*l1*D),-1,1),sa=Math.sqrt(1-ca*ca),lc=Q.mul(Q.conj(r.q[b]),r.q[c]);
  r.w[b]=V.add(A,V.add(V.mul(d,l1*ca),V.mul(m,l1*sa)));r.w[c]=V.mad(A,d,D);const d1=V.norm(V.sub(r.w[b],A)),d2=V.norm(V.sub(r.w[c],r.w[b])),at=(x,z)=>colsQ(x,V.norm(V.mad(z,x,-V.dot(z,x))));r.q[a]=QN(Q.mul(Q.mul(at(d1,n),Q.conj(at(o1,N))),r.q[a]));r.q[b]=QN(Q.mul(Q.mul(at(d2,n),Q.conj(at(o2,N))),r.q[b]));r.q[c]=qe||Q.mul(r.q[b],lc);this.hands(r)},
 between(a,b){a=V.norm(a);b=V.norm(b);const c=V.cross(a,b),w=1+V.dot(a,b);if(w<1e-4)return[1,0,0,0];const l=Math.hypot(c[0],c[1],c[2],w);return[c[0]/l,c[1]/l,c[2]/l,w/l]}};
/* What a body can do. Each joint swings inside a rounded limit (degrees: back/forward or in/out from the resting pose) and twists only so far.
   A pose that already goes further, like a wrenched arm in a hold, may stay there but cannot be pushed further. */
const Human={J:(()=>{const o={},d=[.722,-.692,0],S=(i,a,e1,l1,e2,l2,t)=>o[i]={a:V.norm(a),e1:V.norm(e1),l1,e2:V.norm(e2),l2,t};
 S(1,[0,1,0],[1,0,0],[22,38],[0,0,1],[20,20],22);S(2,[0,1,0],[1,0,0],[20,34],[0,0,1],[18,18],24);S(3,[0,1,0],[1,0,0],[30,28],[0,0,1],[20,20],38);S(4,[0,1,0],[1,0,0],[30,28],[0,0,1],[20,20],40);
 for(const s of[1,-1]){const u=s>0?5:8,l=s>0?11:14,a=[d[0]*s,d[1],0],m=v=>s>0?v:[v[1],v[0]];S(u,a,[0,0,1],m([48,128]),V.cross(a,[0,0,1]),[52,118],85);S(u+2,a,[0,0,1],[62,62],V.cross(a,[0,0,1]),[70,72],88);
  S(l,[0,-1,0],[1,0,0],[132,28],[0,0,1],m([32,72]),55);S(l+2,[0,-1,0],[1,0,0],[34,52],[0,0,1],[24,24],34)}return o})(),
 // [how far out of its limit the swing is (1 = at the limit), twist in degrees, the pieces]
 read(i,q){const j=this.J[i],s=FK.between(j.a,Q.rot(q,j.a)),t=Q.mul(Q.conj(s),q);let a=2*Math.atan2(V.dot(t,j.a),t[3])/D2R;if(a>180)a-=360;if(a<-180)a+=360;const h=s[3]<0?-1:1,w=2*Math.acos(clamp(s[3]*h,-1,1)),n=Math.hypot(s[0],s[1],s[2])||1,v=V.mul(s,w*h/n/D2R),x=V.dot(v,j.e1),y=V.dot(v,j.e2);return{k:Math.hypot(x/j.l1[x<0?0:1],y/j.l2[y<0?0:1]),t:a,v}},
 bend(r,S,L){const b=LIMB[L][1],h=V.mul(FK.hinge(r,L),-1),q=S.r[b];let a=2*Math.atan2(V.dot(q,h),q[3]);if(a>Math.PI)a-=2*Math.PI;if(a<-Math.PI)a+=2*Math.PI;return{a,h}},
 base(r,S){const o={};for(const i in this.J){const x=this.read(i,S.r[i]);o[i]=[Math.max(1,x.k+.01),Math.max(this.J[i].t,Math.abs(x.t)+1)]}for(const L of PINL){const a=this.bend(r,S,L).a;o[L]=[Math.min(-.03,a),Math.max(2.65,a)]}return o},
 // pulls every joint back inside its limits
 clamp(r,S,B){for(const i in this.J){const x=this.read(i,S.r[i]),j=this.J[i],K=B?B[i][0]:1,T=B?B[i][1]:j.t;if(x.k<=K&&Math.abs(x.t)<=T)continue;const v=x.k>K?V.mul(x.v,K/x.k):x.v,l=V.len(v),s=l>1e-4?Q.axis(V.mul(v,1/l),l*D2R):[0,0,0,1];S.r[i]=Q.mul(s,Q.axis(j.a,clamp(x.t,-T,T)*D2R))}
  for(const L of PINL){const b=LIMB[L][1],{a,h}=this.bend(r,S,L),lo=B?B[L][0]:-.03,hi=B?B[L][1]:2.65,c=clamp(a,lo,hi);if(Math.abs(c-a)>1e-4)S.r[b]=Q.mul(Q.axis(h,c-a),S.r[b])}return S},
 // limb solve that keeps the hip or shoulder comfortable: the knee or elbow swings round if that is what it takes
 ik(r,L,t,qe,B,pole){const[a,b,c]=LIMB[L],p=FKP[a],sv=[a,b,c].map(i=>[[...r.w[i]],r.q[i]]),bk=()=>[a,b,c].forEach((i,n)=>{r.w[i]=[...sv[n][0]];r.q[i]=sv[n][1]}),[N,,od,H]=FK.plane(r,L),P0=pole||V.cross(H||N,od),ax=V.norm(V.sub(t,r.w[a]));let best=null;
  for(const g of[0,12,-12,24,-24,40,-40,60,-60,85,-85]){bk();FK.ik(r,L,t,qe,g?Q.rot(Q.axis(ax,g*D2R),P0):P0);const x=this.read(a,Q.mul(Q.conj(r.q[p]),r.q[a])),e=Math.max(0,x.k-(B?B[a][0]:1))*60+Math.max(0,Math.abs(x.t)-(B?B[a][1]:this.J[a].t));if(!best||e<best[0]-.5)best=[e,g];if(e<=0)break}
  bk();FK.ik(r,L,t,qe,best[1]?Q.rot(Q.axis(ax,best[1]*D2R),P0):P0)}};
/* Bodies as capsules, for keeping them out of each other. */
const Solid={
 caps(r){const w=r.w,s=r.s,o=r.look,m=o.fem?1:1.02+.25*((o.bulk||1)-.9),z=o.shape||SH0,T=Math.sqrt(o.thigh||1)*z.thigh,L=[],P=(b,x,y,z)=>r.pt(b,[x,y-r.J[b][1],z-r.J[b][2]]),add=(k,l,n,p,q,a,b)=>L.push({k,l,n,p,q,a:a*s,b:b*s});
  add('p',0,0,P(0,.055,.965,0),P(0,-.055,.965,0),.092,.092);for(const g of[1,-1]){add('w',0,0,P(1,g*.04,1.03,0),P(2,g*.04,1.2,0),.07*m*z.waist,.074*m*z.waist);add('r',0,0,P(2,g*.055,1.2,.005),P(2,g*.06,1.37,0),.082*m*z.chest,.08*m*z.chest)}add('n',0,0,w[3],w[4],.052*m,.052*m);add('h',0,0,r.pt(4,[0,.075*r.hs,0]),r.pt(4,[0,.115*r.hs,0]),.088,.088);
  for(const l of PINL){const[a,b,c]=LIMB[l];if(l[1]==='a'){add('u',l,0,w[a],w[b],.05*m*z.arm,.042*m*z.arm);add('f',l,1,w[b],w[c],.04*m*z.arm,.03*m);add('e',l,2,w[c],V.mad(w[c],V.norm(V.sub(w[c],w[b])),.08*s*z.hand),.034*z.hand,.034*z.hand)}else{add('u',l,0,r.pt(a,[0,-.05,0]),w[b],.082*T,.058);add('f',l,1,w[b],w[c],.054*z.calf,.036);add('e',l,2,w[c],r.pt(c,[0,-.06,.12]),.036,.03)}}return L},
 /* the same list for drawing. A hand presses where it really is: along the hand, not straight on from the forearm, and an open one is flat */
 skin(r,C){const o=r.op||[0,0];return C.map(c=>{if(!c.l||c.l[1]!=='a'||!c.n)return c;const i=c.l==='la'?0:1,x=i?-1:1,k=Math.min(1,o[i]);if(c.n===1)return{...c,b:c.b*(1-.42*k)};const h=LIMB[c.l][2],q=r.q[h],F=Q.rot(q,[ARMD[0]*x,ARMD[1],0]),s=c.a/.034;return{...c,p:V.mad(r.w[h],F,.022*s),q:V.mad(r.w[h],F,.080*s),a:c.a*lerp(1,.44,k),b:c.b*lerp(1,.38,k)}})},
 seg(p1,q1,p2,q2){const d1=V.sub(q1,p1),d2=V.sub(q2,p2),r=V.sub(p1,p2),a=V.dot(d1,d1)||1e-9,e=V.dot(d2,d2)||1e-9,f=V.dot(d2,r),c=V.dot(d1,r),b=V.dot(d1,d2),D=a*e-b*b;let s=D>1e-9?clamp((b*f-c*e)/D,0,1):0,t=(b*s+f)/e;if(t<0){t=0;s=clamp(-c/a,0,1)}else if(t>1){t=1;s=clamp((b-c)/a,0,1)}return[s,t,V.sub(V.mad(p1,d1,s),V.mad(p2,d2,t))]},
 // the space between two capsules (below zero = overlapping), without building any arrays
 gap(X,Y){const p=X.p,q=X.q,r=Y.p,w=Y.q,ux=q[0]-p[0],uy=q[1]-p[1],uz=q[2]-p[2],vx=w[0]-r[0],vy=w[1]-r[1],vz=w[2]-r[2],rx=p[0]-r[0],ry=p[1]-r[1],rz=p[2]-r[2],a=ux*ux+uy*uy+uz*uz||1e-9,e=vx*vx+vy*vy+vz*vz||1e-9,f=vx*rx+vy*ry+vz*rz,c=ux*rx+uy*ry+uz*rz,b=ux*vx+uy*vy+uz*vz,D=a*e-b*b;let s=D>1e-9?clamp((b*f-c*e)/D,0,1):0,t=(b*s+f)/e;if(t<0){t=0;s=clamp(-c/a,0,1)}else if(t>1){t=1;s=clamp((b-c)/a,0,1)}this.S=s;this.T=t;const x=rx+ux*s-vx*t,y=ry+uy*s-vy*t,z=rz+uz*s-vz*t;return Math.sqrt(x*x+y*y+z*z)-lerp(X.a,X.b,s)-lerp(Y.a,Y.b,t)},
 // which parts of one body may press into each other are left out: neighbours always touch
 own(x,y){if(x.l&&x.l===y.l)return false;const arm=l=>l&&l[1]==='a';if(!x.l&&!y.l)return false;if(!x.l||!y.l){const z=x.l?x:y,t=x.l?y:x;return arm(z.l)?z.n>0&&!(z.n===1&&t.k==='n'):z.n>0||t.k==='w'||t.k==='r'}return arm(x.l)!==arm(y.l)?true:x.n+y.n>0||!arm(x.l)},
 // every overlap deeper than what is allowed: [fighter, capsule, fighter, capsule, depth, direction, s, t, id]
 hits(R,al,tol=.022){const C=R.map(r=>this.caps(r)),o=[],go=(i,x,j,y,id)=>{const X=C[i][x],Y=C[j][y],[s,t,d]=this.seg(X.p,X.q,Y.p,Y.q),l=V.len(d),over=lerp(X.a,X.b,s)+lerp(Y.a,Y.b,t)-l,A=Math.max(tol*(i===j?1.6:1),al&&al.get(id)||0);if(over>A+1e-4)o.push([i,X,j,Y,over-A,l>.004?V.mul(d,1/l):[0,1,0],s,t,id,over])};
  const n=C[0].length;for(let x=0;x<n;x++)for(let y=0;y<n;y++)go(0,x,1,y,x*64+y);for(const i of[0,1])for(let x=0;x<n;x++)for(let y=x+1;y<n;y++)if(this.own(C[i][x],C[i][y]))go(i,x,i,y,8192*(i+1)+x*64+y);return o},
 depth(R){const m=new Map();for(const h of this.hits(R,null,.012))m.set(h[8],h[9]+.004);return m},
 // nothing goes through the mat: hips up first, then hands, feet, knees and elbows
 floor(R,lim){R.forEach((r,j)=>{const m=Math.max(0,...[1,2,3,4,11,14,5,8].map(i=>(lim?Math.min(.06,lim[j][i]):.06)-r.w[i][1]));if(m>.002){for(let i=0;i<33;i++)if(r.w[i])r.w[i]=[r.w[i][0],r.w[i][1]+m,r.w[i][2]]}
  for(const l of PINL){const[a,b,c]=LIMB[l],f=i=>Math.min(i===c?(l[1]==='l'?.065:.03):.045,lim?lim[j][i]:9),y=r.w[c][1],k=r.w[b][1];if(y>=f(c)-.002&&k>=f(b)-.002)continue;for(let z=0;z<4;z++){const e=[r.w[c][0],Math.max(r.w[c][1],f(c)),r.w[c][2]],u=Math.max(0,f(b)-r.w[b][1]),d=V.norm(V.sub(e,r.w[a])),x=V.add(V.sub(r.w[b],r.w[a]),[0,u*2.2,0]);if(z&&!u&&r.w[c][1]>=f(c)-.002)break;const P=V.mad(x,d,-V.dot(x,d));FK.ik(r,l,e,r.q[c],V.len(P)>.015?P:null)}}})},
 // nudges free limbs out of whatever they are too deep in. free = the limbs each fighter may move
 clear(R,free,al,n,B){for(let z=0;z<n;z++){const H=this.hits(R,al),M=[{},{}];if(!H.length)return;let any=false;for(const[i,X,j,Y,d,v,s,t]of H){const fx=X.l&&free[i].includes(X.l),fy=Y.l&&free[j].includes(Y.l);if(!fx&&!fy)continue;any=true;for(const[f,c,u,g,o]of[[i,X,s,1,fx],[j,Y,t,-1,fy]]){if(!o)continue;const m=M[f][c.l]||(M[f][c.l]={e:[0,0,0],k:[0,0,0]}),q=V.mul(v,g*d*(fx&&fy?.55:1));const a=c.n===2?1:c.n===1?u:0,b=c.n===0?u:c.n===1?1-u:0;m.e=V.mad(m.e,q,a+b*.35);m.k=V.mad(m.k,q,b*1.6)}}
   if(!any)return;for(const f of[0,1])for(const l in M[f]){const r=R[f],[a,b,c]=LIMB[l],m=M[f][l];let e=V.add(r.w[c],V.mul(m.e,Math.min(1,.12/(V.len(m.e)||1))));e[1]=Math.max(e[1],l[1]==='l'?.07:.035);const[N,x,od,H]=FK.plane(r,l),q=V.add(V.mul(V.cross(H||N,od),Math.max(.12,V.len(x))),m.k);B&&B[f]?Human.ik(r,l,e,r.q[c],B[f],q):FK.ik(r,l,e,r.q[c],q)}}}};
// where a stuck hand or foot belongs, given the other wrestler's pose right now
const grabAt=(g,o)=>({p:V.add(o.w[g.b],Q.rot(o.q[g.b],V.mul(g.o,o.s))),q:Q.mul(o.q[g.b],g.q)});
/* Stages: 1 to 4 are the hold itself (finished holds use three), HUM is the humiliation after the tap. It is shown as H */
// while he has her legs pried open, a hold hurts less
const easeOf=c=>1-.6*clamp(c&&c.lv&&c.lv.open||0,0,1);
const HUM=9,stN=n=>n===HUM?'H':n,hnOf=k=>k.hn===undefined?3:clamp(Math.round(+k.hn)||1,1,99),dmOf=k=>(k.dm===undefined?10:k.dm)/10;
const Clip={
 end:c=>c.keys[c.keys.length-1].t,
 /* The stages of a hold. A key marked 1, 2 or 3 starts that stage. A later key marked as a loop end sends the motion back to the start of its stage,
    over and over, until the hold moves on. S = start, E = end of the loop, back = time to blend back when the two poses differ */
 stages(c){const K=c.keys,A=K.filter(k=>k.m),o=[];for(const k of A.length?A:[K[K.length-1]]){const i=K.indexOf(k);let e=null;for(let j=i+1;j<K.length&&!K[j].m;j++)if(K[j].l)e=K[j];let back=0;if(e&&JSON.stringify([e.A,e.D])!==JSON.stringify([k.A,k.D])){/* as long as the way back asks for, at the pace of the loop */const far=this.far,j=K.indexOf(e);let w=0;for(let q=i;q<j;q++)w+=far(K[q],K[q+1]);back=clamp((e.t-k.t)*clamp(far(e,k)/(w||1),.1,1),.12,.9)}o.push({k,n:k.m||1,S:k.t,E:e?e.t:k.t,e,back,T:e?e.t-k.t+back:0,still:!!e&&this.quiet(K,k,e)})}return o},
 /* Finished holds used to be copied into the editor with their idle swaying as a loop: one halfway key and one end key, always a set time apart. Such a loop is held still
    unless it is switched on (k.mv = 1). A loop someone made plays, unless it is switched off (k.mv = 0) */
 quiet(K,k,e){if(k.mv!==undefined)return!k.mv;if(k.m===HUM)return false;const i=K.indexOf(k),j=K.indexOf(e),h=K[i+1],T=e.t-k.t;return j===i+2&&!h.x&&!e.x&&Math.abs(h.t-k.t-T/2)<.002&&IDLE.some(q=>Math.abs(2*Math.PI/q[1]-T)<.002)},
 // limp limbs fall to wherever they come to rest between two keys that both have them limp, and ease in or out when only one does
 lay(c,t,R){const K=c.keys;if(!K.some(k=>k.lie))return;['A','D'].forEach((n,j)=>{const k=R[j].s/c.s[j];for(const L of PINL){const{a,b,u}=this.trk(c,n,LIMB[L],t),x=lieOf(a,n,L),y=lieOf(b,n,L);if(!x&&!y)continue;const ref=x&&y?{k:V.lerp(x.k,y.k,u),f:V.lerp(x.f,y.f,u),h:V.lerp(x.h,y.h,u)}:x||y,w=x&&y?1:x?1-u:u;if(w>.999)layLimb(R[j],R[1-j],L,ref,k);else if(w>.001){const S=FK.grab(R[j]);layLimb(R[j],R[1-j],L,ref,k);const E=FK.grab(R[j]);for(const i of LIMB[L])S.r[i]=Q.slerp(S.r[i],E.r[i],w);FK.put(R[j],S)}}})},
 // the pose some time into a stage. Returns where that is on the timeline
 hold(c,s,h,R){if(s.still){this.at(c,s.S,R);return s.S}if(!s.e){const t=this.sway(c,s.k,h);this.at(c,t,R);return s.S}const n=s.k.m===HUM?hnOf(s.k):1e9;let q=Math.floor(h/s.T+1e-9),u=h-q*s.T;const L=s.E-s.S;if(q>=n){q=n-1;u=L}const last=q===n-1;if(last)u=Math.min(u,L);this.at(this.ring(c,s,!q,last),s.S+u,R);return u<=L?s.S+u:s.E},
 // how different two poses are
 far(a,b){let m=0;for(const n of['A','D']){m+=V.dist(a[n].p,b[n].p)*4;for(let q=0;q<17;q++)m+=Math.acos(Math.min(1,Math.abs(a[n].r[q].reduce((v,x,w)=>v+x*b[n].r[q][w],0))))}return m},
 // spreads the keys of a loop so the motion keeps one pace: a big change gets more time than a small one. The loop stays as long as it was
 pace(c,s){const K=c.keys,I=K.indexOf(s.k),J=K.indexOf(s.e);if(J-I<2)return false;const L=s.E-s.S,d=[];for(let i=I;i<J;i++)d.push(Math.pow(this.far(K[i],K[i+1]),.75));const sum=d.reduce((a,b)=>a+b,0);if(sum<1e-4)return false;const mn=Math.min(.12,L/(J-I)*.6),w=d.map(v=>Math.max(mn,v/sum*L)),k=L/w.reduce((a,b)=>a+b,0);let t=s.S;for(let i=I+1;i<J;i++){t+=w[i-I-1]*k;K[i].t=Math.round(t*1e3)/1e3}return true},
 // impacts passed between two moments
 hits:(c,a,b)=>c.keys.filter(k=>k.x&&k.t>a+1e-6&&k.t<=b+1e-6),
 /* What was changed to keep limbs and bodies apart, as turns and shifts on top of the plain motion between the keys. They start and end at nothing on every key (z), and never
    move faster than a limb would: where getting out of the way in time isn't possible, bodies press in a little instead of jumping */
 glide(S,B,T,z){const M=S.length-1,C=S.map((s,i)=>s.map((v,j)=>{const o=new Float64Array(54);if(z(i))return o;const b=B[i][j],d=V.sub(v.p,b.p);o[0]=d[0];o[1]=d[1];o[2]=d[2];for(let k=0;k<17;k++){const q=Q.mul(v.r[k],Q.conj(b.r[k])),g=q[3]<0?-1:1,n=Math.hypot(q[0],q[1],q[2]),a=n>1e-6?2*Math.atan2(n,q[3]*g)*g/n:2*g;for(let c=0;c<3;c++)o[3+k*3+c]=q[c]*a}return o})),
   put=[];for(const j of[0,1])for(let g=0;g<18;g++){const I=g*3,lim=i=>Math.max(.008,T[i+1]-T[i])*(g?3.4:.5)/(g>1&&g<6?1.6:1),far=new Float64Array(M+1).fill(1e9);far[0]=0;for(let i=0;i<=M;i++){if(z(i))far[i]=0;if(i)far[i]=Math.min(far[i],far[i-1]+lim(i-1))}for(let i=M-1;i>=0;i--)far[i]=Math.min(far[i],far[i+1]+lim(i));
    for(let i=0;i<=M;i++){const c=C[i][j],l=Math.hypot(c[I],c[I+1],c[I+2]);if(l>far[i]){const m=far[i]/(l||1);c[I]*=m;c[I+1]*=m;c[I+2]*=m}}
    for(let n=0;n<70;n++){let bad=n<4;if(!bad)for(let i=0;i<M;i++){const a=C[i][j],b=C[i+1][j];if(Math.hypot(b[I]-a[I],b[I+1]-a[I+1],b[I+2]-a[I+2])>lim(i)){bad=true;break}}if(!bad)break;let p=[0,0,0];for(let i=1;i<M;i++){const c=C[i][j],e=C[i+1][j],o=[c[I],c[I+1],c[I+2]];if(!z(i))for(let q=0;q<3;q++)c[I+q]=o[q]*.5+(p[q]+e[I+q])*.25;p=o}}}
  // they swell and fade gently, so nothing kicks off at a key
  const near=new Float64Array(M+1).fill(1e9);for(let i=0;i<=M;i++)near[i]=z(i)?0:i?near[i-1]+T[i]-T[i-1]:0;for(let i=M-1;i>=0;i--)near[i]=Math.min(near[i],near[i+1]+T[i+1]-T[i]);for(let i=1;i<M;i++){const w=smooth(Math.min(1,near[i]/.13));if(w<1)for(const j of[0,1])for(let q=0;q<54;q++)C[i][j][q]*=w}
  return C},
 // the plain motion at time t with those changes on top, n + u = where between two samples. Anchored limbs stay on their spot, grips keep holding
 lay2(c,t,R,C,n,u){this.base(c,t,R);const hold=['A','D'].map((k,j)=>PINL.filter(L=>{const{a,b}=this.trk(c,k,LIMB[L],t);return a.pin[k][L]&&b.pin[k][L]}).map(L=>{const e=LIMB[L][2];return[L,[...R[j].w[e]],R[j].q[e]]}));
  const N=C.length-1,cr=(a,b,c,d)=>b+.5*u*(c-a+u*(2*a-5*b+4*c-d+u*(3*(b-c)+d-a)));for(const j of[0,1]){const A=C[Math.max(0,n-1)][j],B=C[n][j],D=C[n+1][j],E=C[Math.min(N,n+2)][j],v=new Float64Array(54);let any=0;for(let i=0;i<54;i++){v[i]=cr(A[i],B[i],D[i],E[i]);any+=Math.abs(v[i])}if(any<1e-7)continue;const S=FK.grab(R[j]);S.p=[S.p[0]+v[0],S.p[1]+v[1],S.p[2]+v[2]];for(let k=0;k<17;k++){const x=v[3+k*3],y=v[4+k*3],z=v[5+k*3],l=Math.hypot(x,y,z);if(l>1e-7)S.r[k]=Q.mul(Q.axis([x/l,y/l,z/l],l),S.r[k])}FK.put(R[j],S);for(const[L,p,q]of hold[j])FK.ik(R[j],L,p,q)}
  this.stick(c,t,R)},
 // the motion between two keys, worked out once: the plain blend, with limbs and bodies moved out of each other, then smoothed so nothing jerks
 span(c,a,b,R){const g=this.soft(b.e)?this.tans(c,a,b):null;const W=this.sp||(this.sp=new WeakMap()),id=(g?['A','D'].map(n=>g[n].map(x=>(x[1]||[0]).concat(x[2]||[0]).map(v=>Math.round(v*1e3)).join()).join('/')).join('|'):'')+(b.e||0)+JSON.stringify([b.t-a.t,a.kc,b.kc,a.lie,b.lie,a.A,a.D,a.pin,a.grab,b.A,b.D,b.pin,b.grab,R[0].s,R[1].s,R[0].heel]);let e=W.get(b);if(e&&e.id===id)return e.C;
  const N=16,c2={s:c.s,hl:c.hl,keys:[{...a,t:0,e:1},{...b,t:1,e:this.soft(b.e)?b.e||0:1}],tg:g},free=['A','D'].map(n=>PINL.filter(L=>!(lieOf(a,n,L)&&lieOf(b,n,L))&&!(a.pin[n][L]&&b.pin[n][L])&&!(a.grab[n][L]&&b.grab[n][L]))),dp=k=>{this.base(c2,k,R);return Solid.depth(R)},x=dp(0),y=dp(1);const hy=k=>{this.base(c2,k,R);return R.map(r=>r.w.slice(0,17).map(v=>v[1]))},h0=hy(0),h1=hy(1),Y=u=>h0.map((h,j)=>h.map((v,i)=>lerp(v,h1[j][i],u)));let S=[],O=[];const B=[];
  // how far the two bodies have to stay apart along the way
  for(let i=0;i<=N;i++){const u=i/N,al=new Map();for(const m of[x,y])for(const g of m.keys())al.set(g,lerp(x.get(g)||0,y.get(g)||0,u));this.base(c2,u,R);let o=[0,0,0];if(i&&i<N)for(let z=0;z<4;z++){let m=[0,0,0],n=0;for(const h of Solid.hits(R,al))if(h[0]!==h[2]&&!h[1].l&&!h[3].l){m=V.mad(m,h[5],h[4]);n++}if(!n)break;m=V.mul(m,1/n);o=V.add(o,m);for(const[j,g]of[[0,.5],[1,-.5]]){const T=FK.grab(R[j]);T.p=V.mad(T.p,m,g);T.p[1]=Math.max(T.p[1],.115*R[j].s);FK.put(R[j],T)}}O.push({o,al})}
  const sm=(A,f)=>A.map((v,i)=>i&&i<A.length-1?f(A[i-1],v,A[i+1]):v);let P=O.map(q=>q.o);for(let z=0;z<3;z++)P=sm(P,(p,q,r)=>V.add(V.mul(q,.5),V.mul(V.add(p,r),.25)));
  for(let i=0;i<=N;i++){const u=i/N;this.base(c2,u,R);B.push([FK.grab(R[0]),FK.grab(R[1])]);if(i&&i<N){[.5,-.5].forEach((g,j)=>{const T=FK.grab(R[j]);T.p=V.mad(T.p,P[i],g);T.p[1]=Math.max(T.p[1],.115*R[j].s);FK.put(R[j],T)});this.stick(c2,u,R);Solid.clear(R,free,O[i].al,5);Solid.floor(R,Y(i/N))}S.push([FK.grab(R[0]),FK.grab(R[1])])}
  // clear, smooth, clear again: each round starts from its neighbours' answer, so limbs agree on which side to go round
  for(let z=0;z<5;z++){S=sm(S,(p,q,r)=>q.map((v,j)=>FK.mix(FK.mix(p[j],r[j],.5),v,z===4?.7:.45)));if(z<4)for(let i=1;i<N;i++){for(const j of[0,1])FK.put(R[j],S[i][j]);this.stick(c2,i/N,R);Solid.clear(R,free,O[i].al,3);Solid.floor(R,Y(i/N));S[i]=[FK.grab(R[0]),FK.grab(R[1])]}}
  const T=S.map((_,i)=>i/N*(b.t-a.t)),C=this.glide(S,B,T,i=>!i||i===N);W.set(b,e={id,C});return C},
 /* Every body part has its own timeline. k.f lists the joints a key leaves alone, for each wrestler: those pass straight through it, from the last key
    that set them to the next one that does. A key without f sets the whole body, so moves from before this play exactly as they did.
    The key still stores a full pose, with the passing joints filled in as they are at that moment. */
 has:(k,n,js)=>!k.f||js.some(j=>!k.f[n].includes(j)),
 trk(c,n,js,t){const K=c.keys;let a=K[0],b=null;for(const k of K){if(!this.has(k,n,js))continue;if(k.t<=t)a=k;else{b=k;break}}if(!b)b=a;return{a,b,u:a===b?0:EASES[b.e||0][1](clamp((t-a.t)/(b.t-a.t),0,1))}},
 flow(c,t,R){const k=[0,1].map(j=>R[j].s/c.s[j]),hl=c.hl===undefined?.08:c.hl,dh=(R[0].heel-hl)*R[0].s;['A','D'].forEach((n,j)=>{const S={p:null,r:[],h:[0,0]},lt={};
   for(let i=0;i<17;i++){const{a,b,u}=this.trk(c,n,[i],t);if(a!==b&&this.soft(b.e)){const w=clamp((t-a.t)/(b.t-a.t),0,1);S.r[i]=QN(Q.mul(this.rq(this.her(this.tan(c,n,i,a,b),w)),a[n].r[i]));if(!i)S.p=V.add(a[n].p,this.her(this.tan(c,n,-1,a,b),w))}else{S.r[i]=Q.slerp(a[n].r[i],b[n].r[i],u);if(!i)S.p=V.lerp(a[n].p,b[n].p,u)}if(i===7)S.h[0]=lerp(a[n].h[0],b[n].h[0],u);if(i===10)S.h[1]=lerp(a[n].h[1],b[n].h[1],u)}
   for(const L of PINL)lt[L]=this.trk(c,n,LIMB[L],t);if(!j&&Math.abs(dh)>.0005&&S.p[1]>.55)S.p[1]+=dh*.9*['ll','rl'].reduce((v,L)=>v+lerp(lt[L].a.pin.A[L]?.5:0,lt[L].b.pin.A[L]?.5:0,lt[L].u),0);FK.put(R[j],S,k[j]);
   for(const L of PINL){const{a,b,u}=lt[L],x=a.pin[n][L],y=b.pin[n][L];if(x&&y){const p=V.mul(V.lerp(x.p,y.p,u),k[j]);if(!j&&L[1]==='l'&&p[1]<.32)p[1]+=dh;FK.ik(R[j],L,p,Q.slerp(x.q,y.q,u))}}});this.lay(c,t,R)},
 // fills in the passing joints of every key again after something changed. The first and last key always set everything
 fill(c,R){const K=c.keys,N=['A','D'],o=[];for(const k of K){if(!k.f)continue;this.base(c,k.t,R);this.stick(c,k.t,R);const G=[FK.grab(R[0]),FK.grab(R[1])],q={};N.forEach((n,j)=>{const S={p:k[n].p,r:[...k[n].r],h:[...k[n].h]},P={...k.pin[n]},H={...k.grab[n]},Y={...(k.lie&&k.lie[n]||{})};for(const i of k.f[n]){S.r[i]=G[j].r[i];if(!i)S.p=G[j].p;if(i===7)S.h[0]=G[j].h[0];if(i===10)S.h[1]=G[j].h[1]}
    for(const L of PINL)if(!this.has(k,n,LIMB[L])){const{a,b,u}=this.trk(c,n,LIMB[L],k.t),x=a.pin[n][L],y=b.pin[n][L],g=a.grab[n][L],h=b.grab[n][L];delete P[L];delete H[L];delete Y[L];const l0=lieOf(a,n,L),l1=lieOf(b,n,L);if(l0&&l1)Y[L]={k:V.lerp(l0.k,l1.k,u),f:V.lerp(l0.f,l1.f,u),h:V.lerp(l0.h,l1.h,u)};if(x&&y)P[L]={p:V.lerp(x.p,y.p,u),q:Q.slerp(x.q,y.q,u)};if(g&&h&&g.b===h.b)H[L]={b:g.b,o:V.lerp(g.o,h.o,u),q:Q.slerp(g.q,h.q,u)}}q[n]=[S,P,H,Y]});o.push([k,q])}
  for(const[k,q]of o)for(const n of N){let Y;[k[n],k.pin[n],k.grab[n],Y]=rnd4(q[n]);if(k.lie||Object.keys(Y).length)(k.lie||(k.lie={A:{},D:{}}))[n]=Y}for(const k of K)if(k.f&&(k===K[0]||k===K[K.length-1]||!k.f.A.length&&!k.f.D.length))delete k.f},
 // the motion through a row of partial keys, worked out like span: from one full key to the next, in one go, so nothing stops along the way
 run(c,lo,hi,R){const W=this.rn||(this.rn=new WeakMap()),K=c.keys.slice(lo,hi+1),Z=K[K.length-1],all=c.all||c.keys,nb=[all[all.indexOf(K[0])-1],all[all.indexOf(Z)+1]].map(k=>k?[k.t,k.e,k.x,k.A,k.D]:0),id=JSON.stringify([nb,K.map(k=>[k.t,k.e,k.f,k.A,k.D,k.pin,k.grab,k.lie,k.kc]),R[0].s,R[1].s,R[0].heel]);let e=W.get(Z);if(e&&e.id===id)return e;
  const c2={s:c.s,hl:c.hl,keys:K,all},N=['A','D'],pose=t=>{this.base(c2,t,R);this.stick(c2,t,R)},T=[],sg=[],tot=Z.t-K[0].t,dens=Math.min(30,72/Math.max(.1,tot));for(let i=0;i<K.length-1;i++){const n=clamp(Math.round((K[i+1].t-K[i].t)*dens),4,16);for(let q=0;q<n;q++){T.push(lerp(K[i].t,K[i+1].t,q/n));sg.push([i,q/n])}}T.push(Z.t);sg.push([K.length-2,1]);const M=T.length-1;
  // what each key allows: how deep parts may press in, and how low they may go. A passing part goes by the full keys at either end
  const lm=(x,y,u)=>{const m=new Map();for(const w of[x,y])for(const g of w.keys())m.set(g,lerp(x.get(g)||0,y.get(g)||0,u));return m},ys=()=>R.map(r=>r.w.slice(0,17).map(v=>v[1])),A=[];for(const k of[K[0],Z]){pose(k.t);A.push([Solid.depth(R),ys()])}
  const al=K.map((k,i)=>{if(!i)return A[0];if(k===Z)return A[1];const u=(k.t-K[0].t)/tot,m=lm(A[0][0],A[1][0],u);pose(k.t);const Y=ys().map((h,j)=>h.map((v,q)=>this.has(k,N[j],[q])?v:lerp(A[0][1][j][q],A[1][1][j][q],u))),on=(j,p)=>this.has(k,N[j],p.l?LIMB[p.l]:[0,1,2,3,4]);for(const h of Solid.hits(R,null,.012))if(on(h[0],h[1])||on(h[2],h[3]))m.set(h[8],Math.max(m.get(h[8])||0,h[9]+.004));return[m,Y]});
  const at=T.map((t,i)=>{const[g,u]=sg[i],a=al[g],b=al[g+1];return{al:lm(a[0],b[0],u),Y:a[1].map((h,j)=>h.map((v,q)=>lerp(v,b[1][j][q],u))),free:N.map(n=>PINL.filter(L=>{const{a,b}=this.trk(c2,n,LIMB[L],t);return!(lieOf(a,n,L)&&lieOf(b,n,L))&&!(a.pin[n][L]&&b.pin[n][L])&&!(a.grab[n][L]&&b.grab[n][L])}))}});
  const sm=(A,f)=>A.map((v,i)=>i&&i<A.length-1?f(A[i-1],v,A[i+1],i):v),B=[];let P=T.map((t,i)=>{this.base(c2,t,R);B.push([FK.grab(R[0]),FK.grab(R[1])]);let o=[0,0,0];if(i&&i<M)for(let z=0;z<4;z++){let m=[0,0,0],n=0;for(const h of Solid.hits(R,at[i].al))if(h[0]!==h[2]&&!h[1].l&&!h[3].l){m=V.mad(m,h[5],h[4]);n++}if(!n)break;m=V.mul(m,1/n);o=V.add(o,m);for(const[j,g]of[[0,.5],[1,-.5]]){const T=FK.grab(R[j]);T.p=V.mad(T.p,m,g);T.p[1]=Math.max(T.p[1],.115*R[j].s);FK.put(R[j],T)}}return o});
  for(let z=0;z<3;z++)P=sm(P,(p,q,r)=>V.add(V.mul(q,.5),V.mul(V.add(p,r),.25)));
  let S=T.map((t,i)=>{this.base(c2,t,R);if(i&&i<M){[.5,-.5].forEach((g,j)=>{const T=FK.grab(R[j]);T.p=V.mad(T.p,P[i],g);T.p[1]=Math.max(T.p[1],.115*R[j].s);FK.put(R[j],T)});this.stick(c2,t,R);Solid.clear(R,at[i].free,at[i].al,5);Solid.floor(R,at[i].Y)}return[FK.grab(R[0]),FK.grab(R[1])]});
  // only the corrections are smoothed, never the motion itself, so a sharp punch stays sharp
  const mv=(s,b,o)=>({p:V.add(V.sub(s.p,b.p),o.p),r:s.r.map((q,i)=>Q.mul(Q.mul(q,Q.conj(b.r[i])),o.r[i])),h:o.h});
  for(let z=0;z<5;z++){S=sm(S,(p,q,r,i)=>q.map((v,j)=>FK.mix(FK.mix(mv(p[j],B[i-1][j],B[i][j]),mv(r[j],B[i+1][j],B[i][j]),.5),v,z===4?.7:.45)));if(z<4)for(let i=1;i<M;i++){for(const j of[0,1])FK.put(R[j],S[i][j]);this.stick(c2,T[i],R);Solid.clear(R,at[i].free,at[i].al,3);Solid.floor(R,at[i].Y);S[i]=[FK.grab(R[0]),FK.grab(R[1])]}}
  const C=this.glide(S,B,T,i=>sg[i][1]===0||i===M);W.set(Z,e={id,T,C});return e},
 // poses both rigs for time t. still = exactly the key pose when t is on a key
 // Playing passes through the keys on the way in a curve: right around a key where nothing stops, the pose is the middle of just before and just after. Impacts stay sharp
 at(c,t,R,still){const K=c.keys;if(!still)for(let i=1;i<K.length-1;i++){const k=K[i],n=K[i+1],w=Math.min(.075,(k.t-K[i-1].t)*.4,(n.t-k.t)*.4),d=Math.abs(t-k.t);if(d>=w||k.x||![1,5].includes(k.e||0)||![1,6].includes(n.e||0))continue;
   const u=1-d/w,h=w*.62*u*u*(3-2*u),P=[t-h,t+h].map(q=>{this.at0(c,q,R);return[R.map(r=>FK.grab(r)),R.map(r=>PINL.map(L=>[...r.w[LIMB[L][2]]])),R.map(r=>PINL.map(L=>r.q[LIMB[L][2]]))]});
   for(const j of[0,1]){FK.put(R[j],FK.mix(P[0][0][j],P[1][0][j],.5));PINL.forEach((L,g)=>{if(K[i-1].pin['AD'[j]][L]&&k.pin['AD'[j]][L]&&n.pin['AD'[j]][L])FK.ik(R[j],L,V.lerp(P[0][1][j][g],P[1][1][j][g],.5),Q.slerp(P[0][2][j][g],P[1][2][j][g],.5))})}this.stick(c,t,R);return}
  this.at0(c,t,R,still)},
 at0(c,t,R,still){const K=c.keys;let i=0;while(i<K.length-1&&t>=K[i+1].t)i++;const a=K[i],b=K[i+1];
  if(a.f||b&&b.f){if(still&&t<=a.t+1e-6){this.base(c,t,R);this.stick(c,t,R);return}let lo=i,hi=i+1;while(K[lo].f&&lo)lo--;while(K[hi].f&&hi<K.length-1)hi++;const{T,C}=this.run(c,lo,hi,R);let n=0;while(n<T.length-2&&t>=T[n+1])n++;this.lay2(c,t,R,C,n,clamp((t-T[n])/(T[n+1]-T[n]),0,1));return}
  if(!b||t<=a.t+1e-6||EASES[b.e||0][0]==='Step'){this.base(c,t,R);return}
  const C=this.span(c,a,b,R),v=(this.soft(b.e)?x=>x:EASES[b.e||0][1])(clamp((t-a.t)/(b.t-a.t),0,1))*(C.length-1),n=Math.min(C.length-2,Math.floor(v));this.lay2(c,t,R,C,n,v-n)},
 base(c,t,R){const K=c.keys;let i=0;while(i<K.length-1&&t>=K[i+1].t)i++;const a=K[i],b=K[Math.min(i+1,K.length-1)];if(a.f||b.f){this.flow(c,t,R);return}const u=a===b?0:EASES[b.e||0][1](clamp((t-a.t)/(b.t-a.t),0,1)),N=['A','D'],k=N.map((n,j)=>R[j].s/c.s[j]);
  // Mila may be in taller shoes than when the move was made, or barefoot: planted feet follow the new heel, and so do the hips when she stands
  const hl=c.hl===undefined?.08:c.hl,dh=(R[0].heel-hl)*R[0].s,on=q=>(q.pin.A.ll?.5:0)+(q.pin.A.rl?.5:0);
  const sf=a!==b&&this.soft(b.e),g=sf?c.tg||this.tans(c,a,b):null,w=sf?clamp((t-a.t)/(b.t-a.t),0,1):0;N.forEach((n,j)=>{const S=a===b?a[n]:sf?this.pass(g,a,b,n,w):FK.mix(a[n],b[n],u);FK.put(R[j],!j&&Math.abs(dh)>.0005&&S.p[1]>.55?{...S,p:[S.p[0],S.p[1]+dh*.9*lerp(on(a),on(b),u),S.p[2]]}:S,k[j])});
  N.forEach((n,j)=>{for(const L of PINL){const x=a.pin[n][L],y=b.pin[n][L];if(x&&y){const p=V.mul(V.lerp(x.p,y.p,u),k[j]);if(!j&&L[1]==='l'&&p[1]<.32)p[1]+=dh;FK.ik(R[j],L,p,Q.slerp(x.q,y.q,u))}}});this.lay(c,t,R)
 },
 // a grip exactly as the key pose has it. When both hold on to each other, the pose on the key is what counts, so nothing is pulled away from it
 grip(c,k,n,L,R){const g=k.grab[n][L];if(!g)return null;const W=this.gp||(this.gp=new WeakMap());let e=W.get(k);if(!e||e.A!==k.A||e.D!==k.D||e.s!==R[0].s+R[1].s*9)W.set(k,e={A:k.A,D:k.D,s:R[0].s+R[1].s*9,h:{}});const h=e.h[n+L];if(h&&h.g===g)return h.v;const S=R.map(r=>FK.grab(r));['A','D'].forEach((x,q)=>FK.put(R[q],k[x],R[q].s/c.s[q]));
  const j=n==='A'?0:1,r=R[j],o=R[1-j],w=LIMB[L][2],qi=Q.conj(o.q[g.b]),p=V.mul(Q.rot(qi,V.sub(r.w[w],o.w[g.b])),1/o.s),far=V.dist(p,g.o),v=far<.16?{b:g.b,o:p,q:Q.mul(qi,r.q[w])}:g;e.h[n+L]={g,v};S.forEach((s,q)=>FK.put(R[q],s));return v},
 stick(c,t,R){const K=c.keys;let i=0;while(i<K.length-1&&t>=K[i+1].t)i++;const a=K[i],b=K[Math.min(i+1,K.length-1)],u=a===b?0:EASES[b.e||0][1](clamp((t-a.t)/(b.t-a.t),0,1)),N=['A','D'];
  const part=a.f||b.f,a0=a,b0=b,u0=u;N.forEach((n,j)=>{const r=R[j],o=R[1-j];for(const L of PINL){const{a,b,u}=part?this.trk(c,n,LIMB[L],t):{a:a0,b:b0,u:u0},x=this.grip(c,a,n,L,R),y=a===b?x:this.grip(c,b,n,L,R);if(!x&&!y)continue;const c1=LIMB[L][2];let g,w;
   if(x&&y&&x.b===y.b){g=grabAt({b:x.b,o:V.lerp(x.o,y.o,u),q:Q.slerp(x.q,y.q,u)},o);w=1}else if(x&&y){const g0=grabAt(x,o),g1=grabAt(y,o);g={p:V.lerp(g0.p,g1.p,u),q:Q.slerp(g0.q,g1.q,u)};w=1}else{g=grabAt(x||y,o);/* it lets go, or takes hold, close to the key that has the grip: there hand and grip agree, so nothing swings round */w=smooth(clamp((x?1-u:u)*1.8-.8,0,1))}
   if(w>.001)FK.ik(r,L,V.lerp(r.w[c1],g.p,w),Q.slerp(r.q[c1],g.q,w))}
   if(a0.kc&&b0.kc&&a0.kc[n]&&b0.kc[n]&&!['ll','rl'].some(L=>a0.pin[n][L]||b0.pin[n][L]||a0.grab[n][L]||b0.grab[n][L]))Ankles.keep(r,V.lerp(a0.kc[n],b0.kc[n],u0))})},
 /* Flow. Smooth keys don't stop at a pose, they pass through it: every joint keeps the speed it has there and carries it into the next key, slowing only where it turns round.
    Slow start and Slow end join in when a Smooth key is next to them. A key is only a real stop at the first and last key, where a hold waits, at an impact, or when it is set to Stop.
    tan = how each joint leaves key a and arrives at key b, as turns (or a shift for the hips) over the whole stretch */
 soft:e=>!e||e===5||e===6,
 rv(q){const g=q[3]<0?-1:1,n=Math.hypot(q[0],q[1],q[2]),a=n>1e-7?2*Math.atan2(n,q[3]*g)*g/n:2*g;return[q[0]*a,q[1]*a,q[2]*a]},
 rq(v){const l=Math.hypot(v[0],v[1],v[2]);return l<1e-8?[0,0,0,1]:Q.axis([v[0]/l,v[1]/l,v[2]/l],l)},
 halt(c,k){if(k.x)return true;if(!k.m||k.go)return false;/* a stage that waits is a stop, one that goes straight into its loop is not */const L=c.all||c.keys;let e=null;for(let i=L.indexOf(k)+1;i>0&&i<L.length&&!L[i].m;i++)if(L[i].l)e=L[i];return!e||this.quiet(L,k,e)},
 // d = from a to b for joint i (-1 = where the hips are)
 step(a,b,n,i){return i<0?V.sub(b[n].p,a[n].p):this.rv(Q.mul(b[n].r[i],Q.conj(a[n].r[i])))},
 tan(c,n,i,a,b){const L=c.all||c.keys,j=[Math.max(0,i)],d=this.step(a,b,n,i),h=b.t-a.t,e=b.e||0,leg=V.mul(d,1.5);let p=null,q=null;for(const k of L){if(k!==a&&k!==b&&this.has(k,n,j)){if(k.t<a.t-1e-6)p=k;else if(k.t>b.t+1e-6){q=k;break}}}
  /* the speed through a key: between the speed before it and after it, so a corner becomes a bend. Turning right back gives nothing, and a pose that is held stays held */const mid=(d0,h0,d1,h1,hh)=>{const u=V.mul(d0,1/h0),v=V.mul(d1,1/h1),w=V.mul(V.add(V.mul(u,h1),V.mul(v,h0)),1/(h0+h1)),l=V.len(w),mx=2.2*Math.min(V.len(u),V.len(v));return V.mul(w,(l>mx?mx/(l||1):1)*hh)},inE=a.e||0,outE=q?q.e||0:-1;
  const s=e===5?null:p&&!this.halt(c,a)&&(inE===0&&(e===0||e===6)||inE===5&&e===0)?mid(this.step(p,a,n,i),a.t-p.t,d,h,h):e===6?leg:null;
  const t=e===6?null:q&&!this.halt(c,b)&&(outE===0&&(e===0||e===5)||outE===6&&e===0)?mid(d,h,this.step(b,q,n,i),q.t-b.t,h):e===5?leg:null;return[d,s,t]},
 her([d,s,t],u){const u2=u*u,u3=u2*u,h1=3*u2-2*u3,h0=u3-2*u2+u,h2=u3-u2;return[0,1,2].map(x=>d[x]*h1+(s?s[x]*h0:0)+(t?t[x]*h2:0))},
 tans(c,a,b){const g={};for(const n of['A','D']){g[n]=[];for(let i=-1;i<17;i++)g[n].push(this.tan(c,n,i,a,b))}return g},
 // the pose a part u of the way from key a to key b
 pass(g,a,b,n,u){const S={p:V.add(a[n].p,this.her(g[n][0],u)),r:[],h:a[n].h.map((v,i)=>lerp(v,b[n].h[i],smooth(u)))};for(let i=0;i<17;i++)S.r[i]=QN(Q.mul(this.rq(this.her(g[n][i+1],u)),a[n].r[i]));return S},
 /* A loop as a ring of keys, so it runs round without a hitch. The first time round it comes in from the key before the stage; the last time (which only the humiliation has) it
    goes on into the key after it */
 ring(c,s,first,last){const W=this.rg||(this.rg=new WeakMap());let o=W.get(s.k);const K=c.keys,I=K.indexOf(s.k),J=K.indexOf(s.e),pk=k=>k&&[k.t,k.e,k.f,k.x,k.kc,k.A,k.D,k.pin,k.grab,k.lie],id=JSON.stringify([s.T,s.back,K.slice(Math.max(0,I-1),J+2).map(pk)]);if(!o||o.id!==id)W.set(s.k,o={id});const w=(first?1:0)+(last?2:0);if(o[w])return o[w];
  const cp=(k,t,x)=>({...k,t,m:0,l:0,go:1,...x}),L=K.slice(I,J+1).map((k,i,A)=>cp(k,k.t,i&&i<A.length-1?{}:{f:null})),sm=!s.back,k1=K[I+1];if(!first)L[0].e=0;
  const pre=first?I?cp(K[I-1],K[I-1].t,{f:null}):null:sm?cp(K[J-1],K[J-1].t-s.T,{f:null}):cp(s.e,s.S-s.back,{f:null}),keys=[...L];let post;if(last)post=K[J+1]?cp(K[J+1],K[J+1].t,{f:null}):null;else{if(!sm)keys.push(cp(s.k,s.S+s.T,{f:null,e:0}));post=cp(k1,k1.t+s.T,{f:null})}
  return o[w]={s:c.s,hl:c.hl,keys,all:[...(pre?[pre]:[]),...keys,...(post?[post]:[])]}},
 // time inside a hold: a gentle rock back towards the pose before it
 sway(c,k,time){const i=c.keys.indexOf(k);if(!k.w||i<1)return k.t;return k.t-(k.t-c.keys[i-1].t)*[0,.10,.22][k.w]*(.5-.5*Math.cos(time*1.9))}};
/* ---- in a match ---- */
const MPOS=[['clinch','top','Collar tie-up'],['rear','top','Behind, standing'],['turtle','top','Front headlock'],['guard','top','In their guard'],['guard','bot','On her back, guard'],['side','top','Side control'],['mount','top','Full mount'],['ride','top','On their back']],MEND=[['','Back to standing'],['guard','Guard, on top'],['side','Side control'],['mount','Full mount'],['ride','Back control']];
const Moves={list(){const L=Save.d.moves||(Save.d.moves=[]);for(const m of L)this.fix(m);return L},edits:()=>Save.d.edits||(Save.d.edits={}),
 // moves from the first version: hold points become stages 1 to 3, impacts get a body part
 fix(m){if(m.v===2)return m;m.v=2;let n=0;for(const k of m.keys)if(k.m){if(m.type==='hit'){k.x=m.part;k.m=0}else k.m=n<3?++n:0}return m},
 MAX:50,mine(){return this.list().filter(m=>!m.base)},full(){return this.mine().length>=this.MAX},
 isOn(m){return m.base?this.edits()[m.base]===m.id:this.where(m).length>0},get(id){return this.list().find(m=>m.id===id)},
 // Mila's move list: three moves on every grapple point. A finished hold is stored by name, a saved move as '@' and its id
 load(def){if(def!==MILA)return LOAD;const d=Save.d;if(!d.load){d.load=JSON.parse(JSON.stringify(LOAD));
   // moves that an older version kept on buttons go to the matching grapple
   const G={'clinch:top':'fs','rear:top':'bs','turtle:top':'dh','ride:top':'dh','guard:top':'ul','guard:bot':'bt','side:top':'ua','mount:top':'uh'};for(const k in d.slots||{}){const p=k.split(':'),L=d.load[G[p[0]+':'+p[1]]];if(!L)continue;const e=L.indexOf(null);L[e<0?2:e]='@'+d.slots[k]}delete d.slots}return d.load},
 set(g,j,v){this.load(MILA)[g][j]=v;Save.put()},
 name(v){if(!v)return'Empty';if(v[0]!=='@')return SHOLD.find(h=>h[1]===v)[0];const m=this.get(v.slice(1));return m?m.name:'Empty'},
 // what pressing a slot does
 act(def,v){if(!v)return null;if(v[0]==='@'){const m=this.get(v.slice(1));return m&&m.keys.length>1?{n:m.name,k:'cm',id:m.id,c:0}:null}const e=def===MILA&&this.get(this.edits()[v]);return{n:this.name(v),sub:v,...(e?{k:'cm',id:e.id}:{k:'sub'})}},
 // before editing, a move is refitted to the shoes she has on now
 heel(m){const[A,D]=Studio.actors(),R=[A.rig,D.rig],h=R[0].heel,o=m.hl===undefined?.08:m.hl;if(Math.abs(h-o)<.0005)return;const N=m.keys.map(k=>{Clip.base(m,k.t,R);return FK.grab(R[0])}),dh=(h-o)*R[0].s;m.keys.forEach((k,i)=>{k.A=N[i];for(const L of['ll','rl']){const p=k.pin.A[L];if(p&&p.p[1]<.32)p.p[1]+=dh}});m.hl=h},
 where(m){const L=this.load(MILA),o=[];for(const g of GRAP)L[g[0]].forEach((v,j)=>{if(v==='@'+m.id)o.push([g[0],j])});return o},
 kind:m=>m.pos<2?'stand':'ground',
 fits(g,m){return this.kind(m)===GRAP.find(x=>x[0]===g)[2]},
 put(m,on){if(m.base){if(on)this.edits()[m.base]=m.id;else if(this.edits()[m.base]===m.id)delete this.edits()[m.base]}else if(!on)for(const[g,j]of this.where(m))this.load(MILA)[g][j]=null;Save.put()}};
// after a custom move the usual animation takes over again from wherever the bodies ended up
function rigToCur(f){const r=f.rig,e=(a,b)=>{const q=Q.mul(Q.conj(r.q[a]),r.q[b]),s=q[3]<0?-2:2;return[q[0]*s/D2R,q[1]*s/D2R,q[2]*s/D2R]},C={p:[...r.w[0]],q:[...r.q[0]],s:e(0,2),h:e(2,4)};
 for(const L of PINL){const[a,b,c]=LIMB[L],n=Q.rot(r.q[a],FK.hinge(r,L));C[L]=[[...r.w[c]],V.cross(n,V.norm(V.sub(r.w[c],r.w[a]))),L[1]==='a'&&r.op&&r.op[L[0]==='l'?0:1]>.5?.8:0,[0,0,0]]}
 f.cur=C;f.from=null;f.key='';f.fold=undefined}
Object.assign(Match.prototype,{
 startCm(i,m){const from=this.pos;if(i!==this.top){if(this.pos==='clinch')this.yaw+=Math.PI;this.top=i}const f=this.f[i],snap=[this.f[i].a,this.f[1-i].a].map(a=>FK.grab(a.rig));this.pos=null;for(const g of this.f){g.a.v=[0,0,0];g.a.grip=0;g.a.o=this.po;g.a.yaw=this.yaw}
  // started from another position than the one it was made for: skip the first pose and go straight in
  const t0=from&&from!==MPOS[m.pos][0]&&m.keys.length>2&&!m.keys[0].m?m.keys[1].t:m.keys[0].t;this.cm={c:m,i,t:t0,to:0,b:0,bd:t0?.7:from&&from!==MPOS[m.pos][0]?.6:.35,snap,s:null,h:0};Snd.grab();
  if(m.type==='hit'){this.state='cm';const n=m.keys.filter(k=>k.x).length;this.cm.last=n?null:m.keys[m.keys.length-1];this.cm.n=n||1;this.cm.to=Clip.end(m);f.use(6);return}
  const A9=Clip.stages(m),HZ=A9.find(z=>z.k.m===HUM),Z=A9.filter(z=>z!==HZ);/* only an H marked: the key before it is the hold */if(!Z.length){const x=m.keys[Math.max(0,m.keys.indexOf(HZ.k)-1)];Z.push({k:x,n:1,S:x.t,E:x.t,e:null,back:0,T:0,still:false})}while(Z.length<3)Z.push(Z[Z.length-1]);this.cm.H=HZ||null;const B=m.base,G=B?stagesOf(B):null,s=B?{...SUBS[B],part:m.part||SUBS[B].part,part2:m.part2===undefined?SUBS[B].part2:m.part2}:{n:m.name,part:m.part,part2:m.part2,back:MPOS[m.pos][0],swapBack:MPOS[m.pos][1]==='bot',cam:.9};
  this.state='sub';this.cm.Z=Z;this.cm.s=Z[0];this.cm.to=Z[0].S;this.cm.t=Math.min(this.cm.t,Z[0].S);this.sub={i,k:B||'cm',k0:B||'cm',s,G:Z.map((k,j)=>({...(G&&G[j]?{...G[j],pose:null,via:null}:{}),m:G&&G[j]&&G[j].m||['LOCKED UP','TIGHTER','LOCKED IN','NO WAY OUT'][j]})),n:Z.length,at:0,st:0,p:clamp(.34+hurt(this.f[1-i],s)*.002,.34,.5),t:0,m:0,z:0,ph:rnd(50),near:false,ent:Z[0].S-this.cm.t+.35};this.cheer(.2);this.say((this.sub.G[0].m&&G?this.sub.G[0].m:m.name).toUpperCase(),1.3,i?'r':'b')},
 // on to another stage: out of the loop, along the keys in between, into the next one
 stepCm(){const c=this.cm,z=c.Z[this.sub.at],o=c.s;if(z===o&&!c.wt)return;const up=z.S>o.S,L=o.e&&!o.still&&c.t===c.to,rest=L?o.E-o.S-c.h%o.T:9;/* a loop that is about to end is played to its end first, so nothing is cut short */if(up&&L&&rest>.05&&rest<.75){c.wt=[rest,z];this.sub.ent=rest+Math.max(.4,z.S-o.E+.1);return}this.toCm(z)},
 toCm(z){const c=this.cm,o=c.s,up=z.S>o.S;c.wt=null;if(z===o)return;if(c.t===c.to){if(o.e)this.carry(.85);c.t=up?o.E:o.S}else if((c.to>c.t)!==up)this.carry(.6);c.s=z;c.to=up?z.S:z.E;c.h=up?0:z.E-z.S;this.sub.ent=Math.max(.4,Math.abs(c.to-c.t)+.1)},
 /* From one part of a move into another without a cut: both bodies keep the speed they have, and what is left of the old pose and speed fades out over the new motion */
 carry(mx=.8){const c=this.cm;if(c.now)c.ine={t:0,T:0,mx,a:c.now,b:c.was,h:c.dtl||.016}},
 blendCm(S,dt,nx){const c=this.cm,I=c.ine,vec=q=>{const s=q[3]<0?-1:1,w=2*Math.acos(clamp(q[3]*s,-1,1)),n=Math.hypot(q[0],q[1],q[2]);return n<1e-7?[0,0,0]:V.mul(q,s*w/n)},off=(a,b)=>vec(Q.mul(a,Q.conj(b))),lim=(v,m)=>{const l=V.len(v);return l>m?V.mul(v,m/l):v};
  if(!I.D){let far=0;const h=.02;I.D=S.map((s,j)=>{const a=I.a[j],b=I.b&&I.b[j]||a,n=nx?nx[j]:s;return{p:V.sub(a.p,s.p),vp:lim(V.sub(V.mul(V.sub(a.p,b.p),1/I.h),V.mul(V.sub(n.p,s.p),1/h)),1.8),r:s.r.map((q,i)=>{const d=off(a.r[i],q),v=lim(V.sub(V.mul(off(a.r[i],b.r[i]),1/I.h),V.mul(off(n.r[i],q),1/h)),5);far=Math.max(far,V.len(d));return[d,v]})}});far=Math.max(far,...I.D.map(d=>V.len(d.p)*3));I.T=clamp(.34+far*.42,.4,I.mx)}
  I.t+=dt;const u=I.t/I.T;if(u>=1){c.ine=null;return S}const u3=u*u*u,x=1-10*u3+15*u3*u-6*u3*u*u,y=I.T*(u-6*u3+8*u3*u-3*u3*u*u);
  return S.map((s,j)=>{const d=I.D[j];return{h:s.h,p:V.add(s.p,V.add(V.mul(d.p,x),V.mul(d.vp,y))),r:s.r.map((q,i)=>{const e=V.add(V.mul(d.r[i][0],x),V.mul(d.r[i][1],y)),l=V.len(e);return l<1e-6?q:QN(Q.mul(Q.axis(V.mul(e,1/l),l),q))})}})},
 /* The humiliation: a short scene after the tap that decides the match. It goes from the last stage into H, plays its loop as often as the move says, then any keys that are left,
    and then the winner celebrates. Nobody can do anything about it */
 startHum(){const c=this.cm,z=c.H,l=c.Z[c.Z.length-1],n=hnOf(z.k);this.state='hum';this.t=0;this.slow=1;c.wt=null;this.carry(.9);c.t=l.S<z.S?l.E:z.S;c.s=z;c.to=z.S;c.h=0;c.hum={p:0,w:0,T:z.e&&!z.still?n*z.T-z.back:3}},
 humTick(dt){const c=this.cm,q=c&&c.hum;if(!q){this.finish();return}this.f[1-this.win].a.shake=.4;const at=Math.abs(c.to-c.t)<1e-6;if(q.p===0){if(at&&c.h>=q.T-1e-6){q.p=1;const z=c.s,K=c.c.keys,k=K[K.length-1];this.carry(.6);c.t=z.e?z.E:z.S;c.to=Math.max(c.t,k.t);c.h=0;c.s={k,n:HUM,S:k.t,E:k.t,e:null,back:0,T:0,still:false}}}else if(at&&(q.w+=dt)>=.35)this.finish()},
 endCm(){const c=this.cm;if(!c)return;this.cm=null;const a=this.f[c.i].a,b=this.f[1-c.i].a;for(const f of[a,b])rigToCur(f);const m=V.lerp(a.rig.w[0],b.rig.w[0],.5);this.po=[m[0],0,m[2]];this.clampPo()},
 cmTick(dt){const c=this.cm;if(c.t<c.to)return;const e=MEND[c.c.end||0][0];if(e)this.goPos(e,.6);else{this.state='free';this.setFree();this.cool=.7}},
 cmHit(part,w,n){const c=this.cm,D=this.f[1-c.i],A=this.f[c.i],hold=c.c.type!=='hit',d=hold?w*(c.s?dmOf(c.s.k):1)*easeOf(c):[0,6,12,20][w]/n*(.7+A.st.pow*.06);D.dmg[part]=clamp(D.dmg[part]+d,0,100);this.hitMark(1-c.i,part,hold?.02:.06+w*.03);D.use(hold?1.5:3+w*2);D.a.shake=1.6;const k=hold?(w>2?.5:.18):.25+w*.2;this.shake=Math.max(this.shake,k);if(k<.2)Snd.noise(300,.7,.35,.12,'lowpass');else Snd.slam(k+.1);this.buzz(k*120);if(hold)return;A.pts+=w;this.cheer(.08*w);if(--c.n===0)this.say(c.c.name.toUpperCase(),1,c.i?'r':'b')},
 // replaces the normal animator while a custom move runs
 animate(dt){const c=this.cm;for(const f of this.f)f.a.still=this.state==='sub'&&!c;if(!c){const b=this.bl;if(b&&(b.t+=dt)>=b.d)this.bl=null;/* into a hold from an unusual position: every joint turns the short way round */const l=this.bl;animatePair(this.tF().a,this.bF().a,dt,this.time,l&&(()=>{const R=l.s.map(([a,s])=>{const S=FK.grab(a.rig),W=FK.mix({...s,h:S.h},S,smooth(l.t/l.d));FK.put(a.rig,W);return a.rig});Solid.floor(R)}));return}
  const A=this.f[c.i].a,D=this.f[1-c.i].a,R=[A.rig,D.rig],m=c.c,hit=m.type==='hit',t0=c.t;if(c.wt&&(c.wt[0]-=dt)<=0)this.toCm(c.wt[1]);const go=c.to-c.t;let at;c.b=Math.min(1,c.b+dt/c.bd);
  if(Math.abs(go)>1e-6||!c.s){c.t+=Math.abs(go)<=dt?go:Math.sign(go)*dt;if(Math.abs(c.to-c.t)<1e-6)c.t=c.to;if(c.t>t0)FX.cross(m,c.f0===undefined?t0-1e-3:t0,c.t,[A,D]);c.f0=1;if(c.t>t0)for(const k of Clip.hits(m,t0,c.t))this.cmHit(k.x,hit?m.dmg||1:4,hit?m.keys.filter(k=>k.x).length:1);if(c.last&&c.t>=c.to){c.last=null;this.cmHit(m.part,m.dmg||1,1)}Clip.at(m,at=c.t,R)}
  else{const h0=c.h,s=c.s;c.h+=dt;if(s.e&&!s.still){const a=h0%s.T,b=a+dt;FX.cross(m,s.S+a,Math.min(s.S+b,s.E),[A,D]);for(const k of Clip.hits(m,s.S+a,Math.min(s.S+b,s.E)))this.cmHit(k.x,1.2,1)}at=Clip.hold(m,s,c.h,R)}
  Live.step(m,at,R,c.lv||(c.lv=Live.fresh()),c.s&&c.s.k.sg,dt);
  // near the ropes the pair is eased back inside the ring
  const mid=V.add(this.po,Q.rot(Q.axis([0,1,0],this.yaw),V.lerp(R[0].w[0],R[1].w[0],.5))),x=[mid[0]-clamp(mid[0],-1.95,1.95),0,mid[2]-clamp(mid[2],-1.95,1.95)];if(x[0]||x[2]){this.po=V.mad(this.po,x,-Math.min(1,dt*4));A.o=D.o=this.po}
  let nx=null;if(c.ine&&!c.ine.D){/* how the new motion is moving at this moment */const K=R.map(r=>FK.grab(r)),q=c.to-c.t,at1=Math.abs(q)>1e-6?c.t+Math.sign(q)*Math.min(.02,Math.abs(q)):null;if(at1!==null)Clip.at(m,at1,R);else Clip.hold(m,c.s,c.h+.02,R);R.forEach(r=>FK.place(r,this.po,this.yaw));nx=R.map(r=>FK.grab(r));if(at1!==null)Clip.at(m,at,R);else Clip.hold(m,c.s,c.h,R);R.forEach(r=>FK.place(r,this.po,this.yaw));const b0=R.map(r=>FK.grab(r));R.forEach((r,j)=>FK.put(r,K[j]));/* the live layer moves on top of both alike */nx=nx.map((n,j)=>({n,b:b0[j]}))}
  const L=m.keys;let i=0;while(i<L.length-1&&at>=L[i+1].t-1e-6)i++;
  [A,D].forEach((f,j)=>{FK.place(f.rig,this.po,this.yaw);const br=hit?Math.sin(this.time*(2.2+f.sweat*2)+j*2):0,/* in a hold only what the move itself says moves */n=(x,y)=>hit?Math.sin(this.time*x+y)*f.shake:0,S=FK.grab(f.rig);S.r[2]=Q.mul(S.r[2],Q.axis([1,0,0],(br*1.1+n(11,j)*1.6)*D2R));S.r[4]=Q.mul(S.r[4],Q.mul(Q.axis([1,0,0],n(10,4+j)*3*D2R),Q.axis([0,0,1],n(9,5+j)*3*D2R)));
   FK.put(f.rig,c.b<1?FK.mix(c.snap[j],S,smooth(c.b)):S)});if(c.ine){const S=R.map(r=>FK.grab(r));if(nx)nx=nx.map(({n,b},j)=>({p:V.add(S[j].p,V.sub(n.p,b.p)),r:S[j].r.map((q,i)=>Q.mul(Q.mul(n.r[i],Q.conj(b.r[i])),q))}));c.fl=R.map((r,j)=>r.w.slice(0,17).map((v,i)=>Math.min(v[1],c.ht?c.ht[j][i]:9)));const O=this.blendCm(S,dt,nx);R.forEach((r,j)=>FK.put(r,O[j]))}if(c.b<1)Solid.floor(R);else if(c.ine)Solid.floor(R,c.fl);c.ht=R.map(r=>r.w.slice(0,17).map(v=>v[1]));
  if(c.b>=1&&!c.ine)['A','D'].forEach((n,j)=>{for(const l of PINL){if(j&&c.lv.fw&&c.lv.fw[l]>.004)continue;const k=Clip.trk(m,n,LIMB[l],at+1e-6),u=k.u,a=Clip.grip(m,k.a,n,l,R),b=Clip.grip(m,k.b,n,l,R);if(a&&b&&b.b===a.b){const g=grabAt({b:a.b,o:V.lerp(a.o,b.o,u),q:Q.slerp(a.q,b.q,u)},R[1-j]);FK.ik(R[j],l,g.p,g.q)}}});
  [A,D].forEach((f,j)=>{const v=faceAt(m,'AD'[j],at);if(v)f.mood=[v,1]});
  c.was=c.now;c.dtl=Math.max(dt,.004);c.now=[FK.grab(R[0]),FK.grab(R[1])];finishPair(A,D,dt,this.time,L[i].dr||1,L[i].tk||0);if(c.pi===undefined)c.pi=Props.ids(m);Props.move=c.pi.length?{m,ids:c.pi,t:at,o:this.po,y:this.yaw,sw:c.i===1}:null}});
