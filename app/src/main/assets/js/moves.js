'use strict';
/* Custom moves. A move is a list of key poses for two wrestlers: a hip position plus one rotation per joint.
   Everything between two keys is filled in here. Limbs can be planted on the mat or stuck to the other wrestler, and stay there while the bodies move. */
const FKP=[-1,0,1,2,3,2,5,6,2,8,9,0,11,12,0,14,15];
const EASES=[['Smooth',u=>smooth(u)],['Even',u=>u],['Snap',u=>1-Math.pow(1-u,3)],['Heavy',u=>u*u*u],['Step',u=>u<1?0:1]];
const PINL=['ll','rl','la','ra'];
const QN=q=>{const l=Math.hypot(q[0],q[1],q[2],q[3])||1;return[q[0]/l,q[1]/l,q[2]/l,q[3]/l]}; // rotations are kept at unit length, or tiny errors would grow with every edit
const FK={
 // reads the joint rotations out of a rig
 grab(r){const q=r.q,S={p:[...r.w[0]],r:[QN(q[0])],h:r.op?r.op.map(v=>v>.5?1:0):[0,0]};for(let i=1;i<17;i++)S.r[i]=QN(Q.mul(Q.conj(q[FKP[i]]),q[i]));return S},
 // writes them back, every joint following its parent
 put(r,S,k=1){r.w[0]=V.mul(S.p,k);r.q[0]=QN(S.r[0]);for(let i=1;i<17;i++){const p=FKP[i];r.q[i]=QN(Q.mul(r.q[p],S.r[i]));r.w[i]=V.add(r.w[p],Q.rot(r.q[p],V.mul(V.sub(r.J[i],r.J[p]),r.s)))}r.op=[...S.h];this.hands(r)},
 hands(r){for(const i of[0,1]){r.q[25+i]=r.q[7+i*3];r.w[25+i]=r.w[7+i*3]}},
 mix(a,b,u){return{p:V.lerp(a.p,b.p,u),r:a.r.map((q,i)=>Q.slerp(q,b.r[i],u)),h:a.h.map((v,i)=>lerp(v,b.h[i],u))}},
 // moves the pair as a whole: where they stand in the ring and which way they face
 place(r,o,yaw){const y=Q.axis([0,1,0],yaw);for(let i=0;i<17;i++){r.w[i]=V.add(o,Q.rot(y,r.w[i]));r.q[i]=Q.mul(y,r.q[i])}this.hands(r)},
 hinge(r,L){return Q.rot(Q.conj(r.rest[L].q1),[0,1,0])}, // the axis a knee or elbow bends about, in the resting body
 // two-bone solve: puts a hand or foot at t, keeping the knee or elbow on the side it was on
 ik(r,L,t,qe,pole){const[a,b,c]=LIMB[L],R=r.rest[L],s=r.s,l1=R.l1*s,l2=R.l2*s,A=r.w[a];let d=V.sub(t,A),D=V.len(d);d=D<1e-4?[0,-1,0]:V.norm(d);
  const od=V.norm(V.sub(r.w[c],A)),n0=Q.rot(r.q[a],this.hinge(r,L));let P=pole||V.cross(n0,od),n=V.cross(d,P);if(V.len(n)<.02)n=n0;n=V.norm(n);
  D=clamp(D,Math.abs(l1-l2)+.07,(l1+l2)*.9985);const m=V.norm(V.cross(n,d)),ca=clamp((l1*l1+D*D-l2*l2)/(2*l1*D),-1,1),sa=Math.sqrt(1-ca*ca),lc=Q.mul(Q.conj(r.q[b]),r.q[c]);
  r.w[b]=V.add(A,V.add(V.mul(d,l1*ca),V.mul(m,l1*sa)));r.w[c]=V.mad(A,d,D);const d1=V.norm(V.sub(r.w[b],A)),d2=V.norm(V.sub(r.w[c],r.w[b]));r.q[a]=Q.mul(colsQ(d1,n),R.q1);r.q[b]=Q.mul(colsQ(d2,n),R.q2);r.q[c]=qe||Q.mul(r.q[b],lc);this.hands(r)},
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
 ik(r,L,t,qe,B,pole){const[a,b,c]=LIMB[L],p=FKP[a],sv=[a,b,c].map(i=>[[...r.w[i]],r.q[i]]),bk=()=>[a,b,c].forEach((i,n)=>{r.w[i]=[...sv[n][0]];r.q[i]=sv[n][1]}),od=V.norm(V.sub(r.w[c],r.w[a])),P0=pole||V.cross(Q.rot(r.q[a],FK.hinge(r,L)),od),ax=V.norm(V.sub(t,r.w[a]));let best=null;
  for(const g of[0,12,-12,24,-24,40,-40,60,-60,85,-85]){bk();FK.ik(r,L,t,qe,g?Q.rot(Q.axis(ax,g*D2R),P0):P0);const x=this.read(a,Q.mul(Q.conj(r.q[p]),r.q[a])),e=Math.max(0,x.k-(B?B[a][0]:1))*60+Math.max(0,Math.abs(x.t)-(B?B[a][1]:this.J[a].t));if(!best||e<best[0]-.5)best=[e,g];if(e<=0)break}
  bk();FK.ik(r,L,t,qe,best[1]?Q.rot(Q.axis(ax,best[1]*D2R),P0):P0)}};
/* Bodies as capsules, for keeping them out of each other. */
const Solid={
 caps(r){const w=r.w,s=r.s,o=r.look,m=o.fem?1:1.02+.25*((o.bulk||1)-.9),T=Math.sqrt(o.thigh||1),L=[],P=(b,x,y,z)=>r.pt(b,[x,y-r.J[b][1],z-r.J[b][2]]),add=(k,l,n,p,q,a,b)=>L.push({k,l,n,p,q,a:a*s,b:b*s});
  add('p',0,0,P(0,.055,.965,0),P(0,-.055,.965,0),.092,.092);for(const g of[1,-1]){add('w',0,0,P(1,g*.04,1.03,0),P(2,g*.04,1.2,0),.07*m,.074*m);add('r',0,0,P(2,g*.055,1.2,.005),P(2,g*.06,1.37,0),.082*m,.08*m)}add('n',0,0,w[3],w[4],.052*m,.052*m);add('h',0,0,r.pt(4,[0,.075*r.hs,0]),r.pt(4,[0,.115*r.hs,0]),.088,.088);
  for(const l of PINL){const[a,b,c]=LIMB[l];if(l[1]==='a'){add('u',l,0,w[a],w[b],.05*m,.042*m);add('f',l,1,w[b],w[c],.04*m,.03*m);add('e',l,2,w[c],V.mad(w[c],V.norm(V.sub(w[c],w[b])),.08*s),.034,.034)}else{add('u',l,0,r.pt(a,[0,-.05,0]),w[b],.082*T,.058);add('f',l,1,w[b],w[c],.054,.036);add('e',l,2,w[c],r.pt(c,[0,-.06,.12]),.036,.03)}}return L},
 seg(p1,q1,p2,q2){const d1=V.sub(q1,p1),d2=V.sub(q2,p2),r=V.sub(p1,p2),a=V.dot(d1,d1)||1e-9,e=V.dot(d2,d2)||1e-9,f=V.dot(d2,r),c=V.dot(d1,r),b=V.dot(d1,d2),D=a*e-b*b;let s=D>1e-9?clamp((b*f-c*e)/D,0,1):0,t=(b*s+f)/e;if(t<0){t=0;s=clamp(-c/a,0,1)}else if(t>1){t=1;s=clamp((b-c)/a,0,1)}return[s,t,V.sub(V.mad(p1,d1,s),V.mad(p2,d2,t))]},
 // which parts of one body may press into each other are left out: neighbours always touch
 own(x,y){if(x.l&&x.l===y.l)return false;const arm=l=>l&&l[1]==='a';if(!x.l&&!y.l)return false;if(!x.l||!y.l){const z=x.l?x:y,t=x.l?y:x;return arm(z.l)?z.n>0&&!(z.n===1&&t.k==='n'):z.n>0||t.k==='w'||t.k==='r'}return arm(x.l)!==arm(y.l)?true:x.n+y.n>0||!arm(x.l)},
 // every overlap deeper than what is allowed: [fighter, capsule, fighter, capsule, depth, direction, s, t, id]
 hits(R,al,tol=.022){const C=R.map(r=>this.caps(r)),o=[],go=(i,x,j,y,id)=>{const X=C[i][x],Y=C[j][y],[s,t,d]=this.seg(X.p,X.q,Y.p,Y.q),l=V.len(d),over=lerp(X.a,X.b,s)+lerp(Y.a,Y.b,t)-l,A=Math.max(tol*(i===j?1.6:1),al&&al.get(id)||0);if(over>A+1e-4)o.push([i,X,j,Y,over-A,l>.004?V.mul(d,1/l):[0,1,0],s,t,id,over])};
  const n=C[0].length;for(let x=0;x<n;x++)for(let y=0;y<n;y++)go(0,x,1,y,x*64+y);for(const i of[0,1])for(let x=0;x<n;x++)for(let y=x+1;y<n;y++)if(this.own(C[i][x],C[i][y]))go(i,x,i,y,8192*(i+1)+x*64+y);return o},
 depth(R){const m=new Map();for(const h of this.hits(R,null,.012))m.set(h[8],h[9]+.004);return m},
 // nudges free limbs out of whatever they are too deep in. free = the limbs each fighter may move
 clear(R,free,al,n,B){for(let z=0;z<n;z++){const H=this.hits(R,al),M=[{},{}];if(!H.length)return;let any=false;for(const[i,X,j,Y,d,v,s,t]of H){const fx=X.l&&free[i].includes(X.l),fy=Y.l&&free[j].includes(Y.l);if(!fx&&!fy)continue;any=true;for(const[f,c,u,g,o]of[[i,X,s,1,fx],[j,Y,t,-1,fy]]){if(!o)continue;const m=M[f][c.l]||(M[f][c.l]={e:[0,0,0],k:[0,0,0]}),q=V.mul(v,g*d*(fx&&fy?.55:1));const a=c.n===2?1:c.n===1?u:0,b=c.n===0?u:c.n===1?1-u:0;m.e=V.mad(m.e,q,a+b*.35);m.k=V.mad(m.k,q,b*1.6)}}
   if(!any)return;for(const f of[0,1])for(const l in M[f]){const r=R[f],[a,b,c]=LIMB[l],m=M[f][l];let e=V.add(r.w[c],V.mul(m.e,Math.min(1,.12/(V.len(m.e)||1))));e[1]=Math.max(e[1],l[1]==='l'?.07:.035);const od=V.norm(V.sub(r.w[c],r.w[a])),x=V.sub(r.w[b],r.w[a]),h=V.norm(V.cross(Q.rot(r.q[a],FK.hinge(r,l)),od)),q=V.add(V.mul(h,Math.max(.12,V.len(V.mad(x,od,-V.dot(x,od))))),m.k);B&&B[f]?Human.ik(r,l,e,r.q[c],B[f],q):FK.ik(r,l,e,r.q[c],q)}}}};
// where a stuck hand or foot belongs, given the other wrestler's pose right now
const grabAt=(g,o)=>({p:V.add(o.w[g.b],Q.rot(o.q[g.b],V.mul(g.o,o.s))),q:Q.mul(o.q[g.b],g.q)});
const Clip={
 end:c=>c.keys[c.keys.length-1].t,marks:c=>c.keys.filter(k=>k.m),
 // the motion between two keys, worked out once: the plain blend, with limbs and bodies moved out of each other, then smoothed so nothing jerks
 span(c,a,b,R){const W=this.sp||(this.sp=new WeakMap()),id=JSON.stringify([a.A,a.D,a.pin,a.grab,b.A,b.D,b.pin,b.grab,R[0].s,R[1].s]);let e=W.get(b);if(e&&e.id===id)return e.S;
  const N=16,c2={s:c.s,keys:[{...a,t:0,e:1},{...b,t:1,e:1}]},free=['A','D'].map(n=>PINL.filter(L=>!(a.pin[n][L]&&b.pin[n][L])&&!(a.grab[n][L]&&b.grab[n][L]))),dp=k=>{this.base(c2,k,R);return Solid.depth(R)},x=dp(0),y=dp(1);let off=[[0,0,0],[0,0,0]],S=[],O=[];
  // how far the two bodies have to stay apart along the way
  for(let i=0;i<=N;i++){const u=i/N,al=new Map();for(const m of[x,y])for(const g of m.keys())al.set(g,lerp(x.get(g)||0,y.get(g)||0,u));this.base(c2,u,R);let o=[0,0,0];if(i&&i<N)for(let z=0;z<4;z++){let m=[0,0,0],n=0;for(const h of Solid.hits(R,al))if(h[0]!==h[2]&&!h[1].l&&!h[3].l){m=V.mad(m,h[5],h[4]);n++}if(!n)break;m=V.mul(m,1/n);o=V.add(o,m);for(const[j,g]of[[0,.5],[1,-.5]]){const T=FK.grab(R[j]);T.p=V.mad(T.p,m,g);T.p[1]=Math.max(T.p[1],.115*R[j].s);FK.put(R[j],T)}}O.push({o,al})}
  const sm=(A,f)=>A.map((v,i)=>i&&i<A.length-1?f(A[i-1],v,A[i+1]):v);let P=O.map(q=>q.o);for(let z=0;z<3;z++)P=sm(P,(p,q,r)=>V.add(V.mul(q,.5),V.mul(V.add(p,r),.25)));
  for(let i=0;i<=N;i++){const u=i/N;this.base(c2,u,R);if(i&&i<N){[.5,-.5].forEach((g,j)=>{const T=FK.grab(R[j]);T.p=V.mad(T.p,P[i],g);T.p[1]=Math.max(T.p[1],.115*R[j].s);FK.put(R[j],T)});this.stick(c2,u,R);Solid.clear(R,free,O[i].al,5)}S.push([FK.grab(R[0]),FK.grab(R[1])])}
  // clear, smooth, clear again: each round starts from its neighbours' answer, so limbs agree on which side to go round
  for(let z=0;z<5;z++){S=sm(S,(p,q,r)=>q.map((v,j)=>FK.mix(FK.mix(p[j],r[j],.5),v,z===4?.7:.45)));if(z<4)for(let i=1;i<N;i++){for(const j of[0,1])FK.put(R[j],S[i][j]);this.stick(c2,i/N,R);Solid.clear(R,free,O[i].al,3);S[i]=[FK.grab(R[0]),FK.grab(R[1])]}}
W.set(b,e={id,S});return S},
 // poses both rigs for time t
 at(c,t,R){const K=c.keys;let i=0;while(i<K.length-1&&t>=K[i+1].t)i++;const a=K[i],b=K[i+1];if(!b||t<=a.t+1e-6||EASES[b.e||0][0]==='Step'){this.base(c,t,R);return}
  const S=this.span(c,a,b,R),v=EASES[b.e||0][1](clamp((t-a.t)/(b.t-a.t),0,1))*(S.length-1),n=Math.min(S.length-2,Math.floor(v));for(const j of[0,1])FK.put(R[j],FK.mix(S[n][j],S[n+1][j],v-n));this.stick(c,t,R)},
 base(c,t,R){const K=c.keys;let i=0;while(i<K.length-1&&t>=K[i+1].t)i++;const a=K[i],b=K[Math.min(i+1,K.length-1)],u=a===b?0:EASES[b.e||0][1](clamp((t-a.t)/(b.t-a.t),0,1)),N=['A','D'],k=N.map((n,j)=>R[j].s/c.s[j]);
  N.forEach((n,j)=>FK.put(R[j],a===b?a[n]:FK.mix(a[n],b[n],u),k[j]));
  N.forEach((n,j)=>{for(const L of PINL){const x=a.pin[n][L],y=b.pin[n][L];if(x&&y)FK.ik(R[j],L,V.mul(V.lerp(x.p,y.p,u),k[j]),Q.slerp(x.q,y.q,u))}});
 },
 stick(c,t,R){const K=c.keys;let i=0;while(i<K.length-1&&t>=K[i+1].t)i++;const a=K[i],b=K[Math.min(i+1,K.length-1)],u=a===b?0:EASES[b.e||0][1](clamp((t-a.t)/(b.t-a.t),0,1)),N=['A','D'];
  N.forEach((n,j)=>{const r=R[j],o=R[1-j];for(const L of PINL){const x=a.grab[n][L],y=b.grab[n][L];if(!x&&!y)continue;const c1=LIMB[L][2];let g,w;
   if(x&&y&&x.b===y.b){g=grabAt({b:x.b,o:V.lerp(x.o,y.o,u),q:Q.slerp(x.q,y.q,u)},o);w=1}else if(x&&y){const g0=grabAt(x,o),g1=grabAt(y,o);g={p:V.lerp(g0.p,g1.p,u),q:Q.slerp(g0.q,g1.q,u)};w=1}else{g=grabAt(x||y,o);w=x?1-u:u}
   if(w>.001)FK.ik(r,L,V.lerp(r.w[c1],g.p,w),Q.slerp(r.q[c1],g.q,w))}})},
 // time inside a hold: a gentle rock back towards the pose before it
 sway(c,k,time){const i=c.keys.indexOf(k);if(!k.w||i<1)return k.t;return k.t-(k.t-c.keys[i-1].t)*[0,.10,.22][k.w]*(.5-.5*Math.cos(time*1.9))}};
/* ---- in a match ---- */
const MPOS=[['clinch','top','Collar tie-up'],['rear','top','Behind, standing'],['turtle','top','Front headlock'],['guard','top','In their guard'],['guard','bot','On her back, guard'],['side','top','Side control'],['mount','top','Full mount'],['ride','top','On their back']],MBTN=['A','B','X','Y','L','R'],MEND=[['','Back to standing'],['guard','Guard, on top'],['side','Side control'],['mount','Full mount'],['ride','Back control']];
const Moves={list:()=>Save.d.moves||(Save.d.moves=[]),slots:()=>Save.d.slots||(Save.d.slots={}),get(id){return this.list().find(m=>m.id===id)},
 key:(p,r,b)=>p+':'+r+':'+b,
 // her own moves replace the standard ones on the buttons they were given
 acts(f,pos,top,base){if(f.def.id!=='kovac')return base;const S=this.slots(),r=top||pos==='clinch'?'top':'bot';let o=null;for(const b of MBTN){const m=S[this.key(pos,r,b)]&&this.get(S[this.key(pos,r,b)]);if(m&&m.keys.length>1){o=o||{...base};o[b]={n:m.name,k:'cm',id:m.id,c:0}}}return o||base},
 // which button a move is on, if any
 slotOf(m){const S=this.slots();return Object.keys(S).find(k=>S[k]===m.id)},
 put(m,on){const S=this.slots(),k=this.slotOf(m);if(k)delete S[k];if(on)S[this.key(MPOS[m.pos][0],MPOS[m.pos][1],m.btn)]=m.id;Save.put()}};
// after a custom move the usual animation takes over again from wherever the bodies ended up
function rigToCur(f){const r=f.rig,e=(a,b)=>{const q=Q.mul(Q.conj(r.q[a]),r.q[b]),s=q[3]<0?-2:2;return[q[0]*s/D2R,q[1]*s/D2R,q[2]*s/D2R]},C={p:[...r.w[0]],q:[...r.q[0]],s:e(0,2),h:e(2,4)};
 for(const L of PINL){const[a,b,c]=LIMB[L],n=Q.rot(r.q[a],FK.hinge(r,L));C[L]=[[...r.w[c]],V.cross(n,V.norm(V.sub(r.w[c],r.w[a]))),L[1]==='a'&&r.op&&r.op[L[0]==='l'?0:1]>.5?.8:0,[0,0,0]]}
 f.cur=C;f.from=null;f.key='';f.fold=undefined}
Object.assign(Match.prototype,{
 startCm(i,m){if(i!==this.top){if(this.pos==='clinch')this.yaw+=Math.PI;this.top=i}const f=this.f[i],K=Clip.marks(m),snap=[this.f[i].a,this.f[1-i].a].map(a=>FK.grab(a.rig));this.pos=null;for(const g of this.f){g.a.v=[0,0,0];g.a.grip=0;g.a.o=this.po;g.a.yaw=this.yaw}
  this.cm={c:m,i,t:0,to:0,b:0,snap,k:null,el:0};Snd.grab();
  if(m.type==='hit'){this.state='cm';this.cm.to=Clip.end(m);this.cm.hits=(K.length?K:[m.keys[m.keys.length-1]]).map(k=>k.t);this.cm.n=this.cm.hits.length;f.use(6);return}
  const G=(K.length?K:[m.keys[m.keys.length-1]]).slice(0,4);while(G.length<3)G.push(G[G.length-1]);this.cm.G=G;const s={n:m.name,part:m.part,back:MPOS[m.pos][0],swapBack:MPOS[m.pos][1]==='bot',cam:.9};
  this.state='sub';this.cm.k=G[0];this.cm.to=G[0].t;this.sub={i,k:'cm',k0:'cm',s,G:G.map((k,j)=>({m:['LOCKED UP','TIGHTER','LOCKED IN','NO WAY OUT'][j]})),n:G.length,at:0,st:0,p:clamp(.34+hurt(this.f[1-i],s)*.002,.34,.5),t:0,m:0,z:0,ph:rnd(50),near:false,ent:G[0].t+.35};this.cheer(.2);this.say(m.name.toUpperCase(),1.3,i?'r':'b')},
 stepCm(){const k=this.cm.G[this.sub.at];this.cm.k=k;this.cm.to=k.t;this.sub.ent=Math.max(.4,Math.abs(k.t-this.cm.t)+.1)},
 endCm(){const c=this.cm;if(!c)return;this.cm=null;const a=this.f[c.i].a,b=this.f[1-c.i].a;for(const f of[a,b])rigToCur(f);const m=V.lerp(a.rig.w[0],b.rig.w[0],.5);this.po=[m[0],0,m[2]];this.clampPo()},
 cmTick(dt){const c=this.cm;if(c.t<c.to)return;const e=MEND[c.c.end||0][0];if(e)this.goPos(e,.6);else{this.state='free';this.setFree();this.cool=.7}},
 cmHit(){const c=this.cm,D=this.f[1-c.i],A=this.f[c.i],w=c.c.dmg||1;const d=[0,6,12,20][w]/c.n*(.7+A.st.pow*.06);D.dmg[c.c.part]=clamp(D.dmg[c.c.part]+d,0,100);D.use(3+w*2);A.pts+=w;D.a.shake=1.6;this.shake=.25+w*.2;Snd.slam(.35+w*.2);this.buzz(30+w*20);this.cheer(.08*w);if(c.hits.length===0)this.say(c.c.name.toUpperCase(),1,c.i?'r':'b')},
 // replaces the normal animator while a custom move runs
 animate(dt){const c=this.cm;if(!c){animatePair(this.tF().a,this.bF().a,dt,this.time);return}
  const A=this.f[c.i].a,D=this.f[1-c.i].a,R=[A.rig,D.rig],go=c.to-c.t,s=Math.abs(go)<=dt?go:Math.sign(go)*dt;c.t+=s;c.el+=dt;c.b=Math.min(1,c.b+dt/.35);
  if(c.hits)while(c.hits.length&&c.t>=c.hits[0]-1e-4){c.hits.shift();this.cmHit()}
  c.held=c.t===c.to&&c.k?(c.held||0)+dt:0;Clip.at(c.c,c.held?Clip.sway(c.c,c.k,c.held):c.t,R);
  [A,D].forEach((f,j)=>{FK.place(f.rig,this.po,this.yaw);const br=Math.sin(this.time*(2.2+f.sweat*2)+j*2),n=(x,y)=>Math.sin(this.time*x+y)*f.shake,S=FK.grab(f.rig);S.r[2]=Q.mul(S.r[2],Q.axis([1,0,0],(br*1.1+n(11,j)*1.6)*D2R));S.r[4]=Q.mul(S.r[4],Q.mul(Q.axis([1,0,0],n(10,4+j)*3*D2R),Q.axis([0,0,1],n(9,5+j)*3*D2R)));
   const T=c.b<1?FK.mix(c.snap[j],S,smooth(c.b)):S;T.h=T.h.map(v=>v);FK.put(f.rig,T)});
  if(c.b>=1){const L=c.c.keys;let i=0;while(i<L.length-1&&c.t>=L[i+1].t)i++;['A','D'].forEach((n,j)=>{for(const l of PINL)if(L[i].grab[n][l]&&(i===L.length-1||L[i+1].grab[n][l]&&L[i+1].grab[n][l].b===L[i].grab[n][l].b||c.held)){const g=grabAt(L[i].grab[n][l],R[1-j]);FK.ik(R[j],l,g.p,g.q)}})}
  finishPair(A,D,dt,this.time,1)}});
