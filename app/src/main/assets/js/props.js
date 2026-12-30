'use strict';
/* Props and effects.
   A prop is a simple shape: {h: shape, c: colour, f: finish, o: roundness 0-25, a: what it is fixed to, p: place in cm, r: turn in degrees, d: [width, height, depth] in cm, z: size in %}.
   Worn props are in Save.d.props = [Mila's, Dane's] and are always there. Props in a move live on its keys, as k.pr[id] = {...prop, v: shown or not, e: how it comes and goes}; between two keys
   everything about them glides from one to the other. Effects are on keys too, as k.fx = [{k: kind, a: where from, c: colour, n: amount, v: speed, z: drop size, w: spread, y: turn, u: tilt, d: seconds}].
   New shapes go in SHAPES, new effects in FXK. */
const TAU=Math.PI*2;
const SHAPES=(()=>{
 // points are c (on a frame the size of the prop) plus q (rounding). Everything is scaled later, so round edges stay round
 const mk=()=>({c:[],q:[],n:[],i:[]}),pt=(g,c,q,n)=>{g.c.push(...c);g.q.push(...q);g.n.push(...n);return g.c.length/3-1},grid=(g,U,W,f)=>{const o=g.c.length/3;for(let j=0;j<=W;j++)for(let i=0;i<=U;i++)pt(g,...f(i/U,j/W));for(let j=0;j<W;j++)for(let i=0;i<U;i++){const a=o+j*(U+1)+i,b=a+U+1;g.i.push(a,b,a+1,a+1,b,b+1)}};
 const lathe=(g,P,S=40)=>{/* P: [radius, height, normal r, normal y] pairs, one flat band each */for(let k=0;k<P.length;k+=2){const[a,b]=[P[k],P[k+1]];grid(g,S,1,(u,w)=>{const t=u*TAU,p=w?b:a,C=Math.cos(t),D=Math.sin(t);return[[p[0]*C,p[1],p[0]*D],[0,0,0],[p[2]*C,p[3],p[2]*D]]})}return g};
 const flat=(g,L)=>{/* polygons with one normal each */for(const P of L){const N=V.norm(V.cross(V.sub(P[1],P[0]),V.sub(P[2],P[0]))),o=P.map(p=>pt(g,p,[0,0,0],N));for(let i=1;i<P.length-1;i++)g.i.push(o[0],o[i],o[i+1])}return g};
 const extr=(L)=>{/* an outline (counter-clockwise) with thickness */const g=mk(),n=L.length,m=[0,0];for(const z of[1,-1]){const c=pt(g,[0,0,z],[0,0,0],[0,0,z]),o=L.map(p=>pt(g,[p[0],p[1],z],[0,0,0],[0,0,z]));for(let i=0;i<n;i++)z>0?g.i.push(c,o[i],o[(i+1)%n]):g.i.push(c,o[(i+1)%n],o[i])}return flat(g,L.map((p,i)=>{const q=L[(i+1)%n];return[[p[0],p[1],-1],[q[0],q[1],-1],[q[0],q[1],1],[p[0],p[1],1]]}))};
 const sph=(c)=>{const g=mk();grid(g,36,24,(u,w)=>{const a=u*TAU,b=w*Math.PI-Math.PI/2,n=[Math.cos(b)*Math.cos(a),Math.sin(b),Math.cos(b)*Math.sin(a)];return[c(n,w),n,n]});return g};
 const cyl=()=>lathe(mk(),[[0,-1,0,-1],[1,-1,0,-1],[1,-1,1,0],[1,1,1,0],[1,1,0,1],[0,1,0,1]]);
 // rounded cylinder: the side, two rounded rims and two flat ends. At full roundness the ends are half balls
 const rcyl=()=>{const g=mk(),R=8;grid(g,40,R*2+3,(u,w)=>{const a=u*TAU,C=Math.cos(a),D=Math.sin(a),k=Math.round(w*(R*2+3));if(!k||k===R*2+3){const s=k?1:-1;return[[0,s,0],[0,s,0],[0,s,0]]}const j=k-1,lo=j<=R,b=(lo?j/R*90-90:(j-R-1)/R*90)*D2R,n=[Math.cos(b)*C,Math.sin(b),Math.cos(b)*D];return[[C,lo?-1:1,D],n,n]});return g};
 const box=()=>flat(mk(),[[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]].map(n=>{const u=n[1]?[1,0,0]:[0,1,0],v=V.cross(n,u);return[[-1,-1],[1,-1],[1,1],[-1,1]].map(([a,b])=>V.add(n,V.add(V.mul(u,a),V.mul(v,b))))}));
 const rbox=()=>{const g=mk(),K=[-90,-67.5,-45,-22.5,0,0,22.5,45,67.5,90],H=[0,22.5,45,67.5,90];const A=[];for(let s=0;s<4;s++)for(const h of H)A.push([s,(s*90+h)*D2R]);A.push([0,TAU]);grid(g,A.length-1,K.length+1,(u,w)=>{const[s,a]=A[Math.round(u*(A.length-1))],k=Math.round(w*(K.length+1)),X=[1,-1,-1,1][s%4],Z=[1,1,-1,-1][s%4];if(!k||k===K.length+1){const y=k?1:-1;return[[0,y,0],[0,y,0],[0,y,0]]}const b=K[k-1]*D2R,n=[Math.cos(b)*Math.cos(a),Math.sin(b),Math.cos(b)*Math.sin(a)];return[[X,k-1<5?-1:1,Z],n,n]});return g};
 const ring=()=>{const g=mk();grid(g,48,16,(u,w)=>{const a=u*TAU,b=w*TAU,C=Math.cos(a),D=Math.sin(a),n=[Math.cos(b)*C,Math.sin(b),Math.cos(b)*D];return[[C,0,D],n,n]});return g};
 const star=Array.from({length:10},(_,i)=>{const a=i*36*D2R+Math.PI/2,r=i%2?.44:1;return[Math.cos(a)*r,Math.sin(a)*r]}),t=.74;
 return[{n:'Cylinder',g:cyl,d:[10,30,10]},{n:'Rounded cylinder',g:rcyl,d:[10,30,10],rd:'min',o:10},{n:'Cube',g:box,d:[20,20,20]},{n:'Rounded cube',g:rbox,d:[20,20,20],rd:'min',o:8},
  {n:'Tube',g:()=>lathe(mk(),[[1,-1,1,0],[1,1,1,0],[1,1,0,1],[t,1,0,1],[t,1,-1,0],[t,-1,-1,0],[t,-1,0,-1],[1,-1,0,-1]]),d:[14,30,14]},{n:'Ball',g:()=>sph(()=>[0,0,0]),d:[20,20,20],rd:'all'},
  {n:'Cone',g:()=>lathe(mk(),[[1,-1,.894,.447],[.001,1,.894,.447],[0,-1,0,-1],[1,-1,0,-1]]),d:[18,28,18]},{n:'Pyramid',g:()=>flat(mk(),[[[-1,-1,1],[1,-1,1],[0,1,0]],[[1,-1,1],[1,-1,-1],[0,1,0]],[[1,-1,-1],[-1,-1,-1],[0,1,0]],[[-1,-1,-1],[-1,-1,1],[0,1,0]],[[-1,-1,-1],[1,-1,-1],[1,-1,1],[-1,-1,1]]]),d:[22,22,22]},
  {n:'Ring',g:ring,d:[24,4,24],rd:'y'},{n:'Half ball',g:()=>{const g=mk();grid(g,40,12,(u,w)=>{const a=u*TAU,b=w*Math.PI/2,n=[Math.cos(b)*Math.cos(a),Math.sin(b),Math.cos(b)*Math.sin(a)];return[[n[0],n[1]*2-1,n[2]],[0,0,0],n]});return lathe(g,[[0,-1,0,-1],[1,-1,0,-1]])},d:[22,11,22]},
  {n:'Wedge',g:()=>flat(mk(),[[[-1,-1,1],[1,-1,1],[-1,1,1]],[[1,-1,-1],[-1,-1,-1],[-1,1,-1]],[[-1,-1,-1],[1,-1,-1],[1,-1,1],[-1,-1,1]],[[-1,-1,-1],[-1,-1,1],[-1,1,1],[-1,1,-1]],[[1,-1,1],[1,-1,-1],[-1,1,-1],[-1,1,1]]]),d:[24,16,18]},{n:'Star',g:()=>extr(star),d:[22,22,5]}]})();
const FINISH=['Matte','Glossy','Metal','Rubber','Glow','See-through'],PIN=['Cut','Fade','Grow','Pop','Drop in'],PDUR=[0,.40,.40,.28,.45];
/* what a prop can be fixed to: [name, bone, spot on the resting body measured from the joint]. Head, trunk, arms and lower legs */
const PATT=[['Top of head',4,[0,.225,-.01]],['Back of head',4,[0,.120,-.120]],['Neck',3,[0,.055,.0]],['Upper back',2,[0,.140,-.130]],['Left shoulder',5,[.02,.055,0]],['Right shoulder',8,[-.02,.055,0]],['Left upper arm',5,[.105,-.100,0]],['Right upper arm',8,[-.105,-.100,0]],['Left forearm',6,[.085,-.082,0]],['Right forearm',9,[-.085,-.082,0]],['Left hand',7,[.052,-.050,.006]],['Right hand',10,[-.052,-.050,.006]],['Left knee',12,[0,.0,.062]],['Right knee',15,[0,.0,.062]],['Left shin',12,[0,-.210,.030]],['Right shin',15,[0,-.210,.030]],['Left foot',13,[0,-.060,.070]],['Right foot',16,[0,-.060,.070]]];
// where an effect can come from, with the way it points
const FXS=[['Mouth',4,[0,.043,.090]],['Nose',4,[0,.070,.112]],['Forehead',4,[0,.125,.085]],['Left hand',7,[.060,-.058,0]],['Right hand',10,[-.060,-.058,0]],['Left elbow',6,[0,0,-.03]],['Right elbow',9,[0,0,-.03]],['Left knee',12,[0,0,.065]],['Right knee',15,[0,0,.065]],['Left foot',13,[0,-.10,.11]],['Right foot',16,[0,-.10,.11]]];
/* effects. g = how hard gravity pulls, r = air drag, s = stretch along the way, z = size in mm, l = seconds each piece lasts, b = how it is drawn (0 drop, 1 soft cloud, 2 glowing), m = leaves marks on the mat,
   n = pieces at amount 10, v = speed in m/s at 10, w = usual spread, c = first colour */
const FXK=[{n:'Spray',g:1,r:1.6,s:1,z:4.2,l:1.6,b:0,m:1,c:'a3121a',q:150,v:3.4,w:9},{n:'Splash',g:1,r:.5,s:.55,z:8,l:1.8,b:0,m:1,c:'a3121a',q:60,v:2.6,w:12},{n:'Drip',g:1,r:.3,s:.6,z:5,l:2,b:0,m:1,c:'a3121a',q:16,v:.35,w:3,d:1},{n:'Mist',g:-.02,r:3.2,s:0,z:52,l:1.3,b:1,m:0,c:'3fa35a',q:46,v:2.4,w:8},
 {n:'Sweat',g:1,r:1.2,s:.8,z:3.4,l:1.4,b:0,m:0,c:'d8ecf5',q:70,v:2.6,w:14},{n:'Sparks',g:.55,r:.8,s:1.6,z:3.6,l:.8,b:2,m:0,c:'ffb347',q:90,v:4.2,w:16},{n:'Dust',g:-.01,r:4,s:0,z:75,l:1.1,b:1,m:0,c:'cfc3b2',q:26,v:1.6,w:20},{n:'Confetti',g:.10,r:2.6,s:0,z:9,l:3.2,b:3,m:1,c:'f7c531',q:70,v:3.6,w:16},{n:'Crumbs',g:.9,r:1.2,s:0,z:5,l:1.6,b:4,m:1,c:'6b4326',q:34,v:.7,w:18}];
const FXC=[['Red','a3121a'],['Dark red','5e0a10'],['Clear','d8ecf5'],['Water','6fb7e8'],['Green','3fa35a'],['Purple','7a3fc0'],['Gold','f7c531'],['Orange','f58a2c'],['Black','15151a'],['Blue','1f56b5'],['Teal','2fb3a6'],['Pink','e05aa8'],['Brown','6b4326']];
const Props={R3:null,move:null,
 q(r){return Q.mul(Q.axis([0,1,0],r[1]*D2R),Q.mul(Q.axis([1,0,0],r[0]*D2R),Q.axis([0,0,1],r[2]*D2R)))},
 // a new prop, and one read from a save or a code with anything odd put right
 make:(h=1,a=0,c='c21f2b')=>({h,c,f:1,o:SHAPES[h].o||0,a,p:[0,0,0],r:[0,0,0],d:[...SHAPES[h].d],z:100}),
 fix(p,mv){const n=(v,a,b,d)=>Number.isFinite(+v)&&v!==null?clamp(+v,a,b):d,h=Math.round(n(p&&p.h,0,SHAPES.length-1,1)),D=SHAPES[h].d,q=p||{},A=(x,f)=>[0,1,2].map(i=>f(Array.isArray(x)?x[i]:undefined,i)),lim=mv&&typeof q.a==='string'&&q.a[0]==='r';
  const o={h,c:/^[0-9a-f]{6}$/i.test(q.c||'')?q.c:'c21f2b',f:Math.round(n(q.f,0,FINISH.length-1,1)),o:n(q.o,0,25,0),a:mv?this.afix(q.a):Math.round(n(q.a,0,PATT.length-1,0)),p:A(q.p,(v,i)=>n(v,lim?i===1?0:-280:-40,lim?i===1?300:280:40,0)),r:A(q.r,v=>n(v,-720,720,0)),d:A(q.d,(v,i)=>n(v,.5,150,D[i])),z:n(q.z,5,400,100)};if(mv){o.v=q.v===0?0:1;o.e=Math.round(n(q.e,0,PIN.length-1,3))}return o},
 // 'r' = loose in the ring, 'A3' or 'D3' = fixed to a wrestler
 afix(a){if(typeof a!=='string'||a==='r')return'r';const n=parseInt(a.slice(1),10);return(a[0]==='A'||a[0]==='D')&&n>=0&&n<PATT.length?a[0]+n:'r'},
 fxFix(x){const n=(v,a,b,d)=>Number.isFinite(+v)&&v!==null?clamp(+v,a,b):d,q=x||{},k=Math.round(n(q.k,0,FXK.length-1,0)),m=typeof q.a==='string'?parseInt(q.a.slice(1),10):0;return{k,a:(q.a&&q.a[0]==='A'?'A':'D')+(m>=0&&m<FXS.length?m:0),c:FXC.concat(FXK.map(f=>['',f.c])).some(c=>c[1]===q.c)?q.c:FXK[k].c,n:n(q.n,1,25,10),v:n(q.v,1,25,10),z:n(q.z,1,25,10),w:n(q.w,0,25,FXK[k].w),y:n(q.y,-180,180,0),u:n(q.u,-90,90,5),d:n(q.d,.02,3,FXK[k].d||.12)}},
 fixKey(k){if(k.mf){for(const n in k.mf)if(!['A','D'].includes(n)||!FACES.some(f=>f[0]===k.mf[n]))delete k.mf[n];if(!Object.keys(k.mf).length)delete k.mf}if(k.pr){const o={};let n=0;for(const i in k.pr)if(/^p[a-z0-9]+$/.test(i)&&n++<12)o[i]=this.fix(k.pr[i],1);if(n)k.pr=o;else delete k.pr}if(k.fx){if(Array.isArray(k.fx)&&k.fx.length)k.fx=k.fx.slice(0,8).map(x=>this.fxFix(x));else delete k.fx}return k},
 ids(m){const o=[];for(const k of m.keys)for(const i in k.pr||{})if(!o.includes(i))o.push(i);return o},
 has:m=>m.keys.some(k=>k.pr||k.fx),
 // one prop of a move at time t: what it looks like, how solid it is and how far it has grown. still = as it is on the key, with no coming or going
 one(m,id,t,still){const L=m.keys.filter(k=>k.pr&&k.pr[id]);let i=-1;while(i<L.length-1&&L[i+1].t<=t+1e-4)i++;if(i<0)return null;const a=L[i],A=a.pr[id],b=L[i+1],B2=b&&b.pr[id];let s={...A,al:1,gr:1,dy:0};
  if(A.v){if(B2&&B2.v&&B2.a===A.a&&B2.h===A.h&&b.t>a.t){const u=EASES[b.e||0][1](clamp((t-a.t)/(b.t-a.t),0,1)),c0=hex(A.c),c1=hex(B2.c);s.p=V.lerp(A.p,B2.p,u);s.r=V.lerp(A.r,B2.r,u);s.d=V.lerp(A.d,B2.d,u);s.z=lerp(A.z,B2.z,u);s.o=lerp(A.o,B2.o,u);s.rgb=V.lerp(c0,c1,u)}
   let j=i;while(j>0&&L[j-1].pr[id].v)j--;const u=still?1:clamp((t-L[j].t)/(PDUR[L[j].pr[id].e]||1e-6),0,1);this.come(s,L[j].pr[id].e,u,1)}
  else{const P=i?L[i-1].pr[id]:null;if(!P||!P.v||still)return{...s,al:0};this.come(s=Object.assign({...P,al:1,gr:1,dy:0}),A.e,clamp((t-a.t)/(PDUR[A.e]||1e-6),0,1),0)}
  return s},
 come(s,e,u,on){const k=on?u:1-u;if(e===1)s.al=smooth(k);else if(e===2)s.gr=Math.max(.001,smooth(k));else if(e===3)s.gr=Math.max(.001,on?1+2.4*Math.pow(k-1,3)+1.4*Math.pow(k-1,2):smooth(k));else if(e===4){s.al=smooth(Math.min(1,k*2.5));s.dy=on?(1-k)*(1-k)*1.1:(1-k)*(1-k)*1.1}else if(k<1&&!on)s.al=0},
 // everything to draw this frame, as shapes in the ring. Runs after the bodies are posed, so fixed props sit exactly on them
 scene(fs){const o=[],bod=fs.map(f=>(f.caps||Solid.caps(f.rig)).filter(c=>!c.l||c.l[1]==='l'&&c.n===0)),put=(s,p,q,own)=>{if(!s||s.al<=.004)return;const k=s.z/100*s.gr/100,d=s.d.map(v=>Math.max(.002,v*k)),mn=Math.min(...d),T=SHAPES[s.h].rd,rr=(p=this.solid(p,q,d,bod,own),T)==='all'?d.map(v=>v/2):T==='y'?[1,1,1].map(()=>Math.min(d[1],d[0]*.98,d[2]*.98)/2):T==='min'?[1,1,1].map(()=>mn/2*clamp(s.o/25,.02,1)):[0,0,0];o.push({h:s.h,p,q,d,rr,n:T?[1,1,1]:d.map(v=>1/v),c:s.rgb||hex(s.c),f:s.f,al:s.al})};
  const on=(f,s,A)=>{const a=A[s.a===undefined?0:s.a],R=f.rig,M=R.mat,b=a[1],j=R.J[b],q=this.mq(M,b),x=V.add(j,a[2]),b0=[0,1,2].map(i=>M[b*12+i*4]*x[0]+M[b*12+i*4+1]*x[1]+M[b*12+i*4+2]*x[2]+M[b*12+i*4+3]),off=[s.p[0]/100,(s.p[1]+(s.dy||0)*100)/100,s.p[2]/100];put(s,V.add(b0,Q.rot(q,V.mul(off,R.s))),Q.mul(q,this.q(s.r)),[2,3,4,5,8].includes(b)?fs.indexOf(f):-1)};
  const W=Save.d.props;if(W)for(const f of fs)for(const s of W[f.def===MILA?0:1]||[])if(s&&!s.off)on(f,{...s,al:1,gr:1},PATT);
  const m=this.move;if(m)for(const id of m.ids){const s=this.one(m.m,id,m.t,m.still);if(!s)continue;if(s.a==='r'){const p=[s.p[0]/100,s.p[1]/100+(s.dy||0),s.p[2]/100],y=Q.axis([0,1,0],m.y||0);put(s,V.add(m.o||[0,0,0],Q.rot(y,p)),Q.mul(y,this.q(s.r)))}else{const f=fs[m.sw?(s.a[0]==='A'?1:0):(s.a[0]==='A'?0:1)];if(f)on(f,{...s,a:+s.a.slice(1)},PATT)}}
  return o},
 // props are solid: one that would sink into a head, trunk or thigh is pushed out until it rests against it. own = the body it is worn on
 solid(p,q,d,B,own){const i=d.indexOf(Math.max(...d)),w=d.filter((_,j)=>j!==i),rd=Math.max(...w)/2,h=Math.max(0,d[i]/2-rd),ax=Q.rot(q,[+(i===0),+(i===1),+(i===2)]);const deep=x=>{let b=0,m=null;B.forEach((C,j)=>{if(j===own)return;for(const c of C){const g=-Solid.gap({p:V.mad(x,ax,-h),q:V.mad(x,ax,h),a:rd,b:rd},c);if(g>b){b=g;m=c}}});return[b,m]};
  // it slides straight out, away from the middle of whatever it is in, until nothing of it is inside
  const[b0,c0]=deep(p);if(b0<=.004)return p;let D=V.sub(p,V.lerp(c0.p,c0.q,.5));D[1]=Math.max(D[1],-.02);D=V.len(D)>.01?V.norm(D):[0,1,0];let hi=0;for(let k=.01;k<=1.6;k+=.02)if(deep(V.mad(p,D,k))[0]<=.004){hi=k;break}if(!hi)return p;let lo=Math.max(0,hi-.02);for(let k=0;k<5;k++){const m=(lo+hi)/2;if(deep(V.mad(p,D,m))[0]<=.004)hi=m;else lo=m}return V.mad(p,D,hi)},
 mq(M,b){const c=k=>V.norm([M[b*12+k],M[b*12+4+k],M[b*12+8+k]]);return Q.fromCols(c(0),c(1),c(2))},
 // worn props for one of them
 worn(w){const P=Save.d.props=Array.isArray(Save.d.props)?Save.d.props:[[],[]];P[w]=(Array.isArray(P[w])?P[w]:[]).slice(0,8).map(p=>({...this.fix(p),...(p&&p.off?{off:1}:{})}));return P[w]},
 load(){this.worn(0);this.worn(1)}};
/* Effects are little pieces that fly, fall and land. They are only for show and never touch a pose or a score */
const FX={L:[],E:[],MAX:900,
 clear(){this.L.length=0;this.E.length=0},
 // starts an effect. F = [attacker, defender]
 fire(x,F){this.E.push({x,F,t:0,left:Math.max(1,Math.round(FXK[x.k].q*x.n/10)),n:0});if(this.E.length>24)this.E.shift()},
 // sets off the effects on keys between two times
 cross(m,a,b,F){for(const k of m.keys)if(k.fx&&k.t>a+1e-6&&k.t<=b+1e-6)for(const x of k.fx)this.fire(x,F)},
 from(x,F){const f=F[x.a[0]==='A'?0:1],s=FXS[+x.a.slice(1)],R=f.rig,q=R.q[s[1]],p=V.add(R.w[s[1]],Q.rot(q,V.mul(s[2],R.s*(s[1]===4?R.hs:1)))),d=Q.rot(Q.mul(Q.axis([0,1,0],x.y*D2R),Q.axis([1,0,0],-x.u*D2R)),[0,0,1]);return[p,Q.rot(q,d)]},
 step(dt){if(!(dt>0))return;dt=Math.min(dt,.05);const E=this.E;for(let i=E.length-1;i>=0;i--){const e=E[i],x=e.x,K=FXK[x.k],t0=e.t;e.t+=dt;const all=Math.round(K.q*x.n/10),want=Math.min(all,Math.ceil(all*Math.min(1,e.t/Math.max(.02,x.d)))),[p,d]=this.from(x,e.F),pv=e.p||p;e.p=p;const c=hex(x.c),sz=K.z/1000*lerp(.35,2.2,x.z/25),sp=K.v*lerp(.15,2.1,x.v/25),w=x.w/25*1.15;
   for(;e.n<want;e.n++){if(this.L.length>=this.MAX)this.L.shift();const u=Math.random(),r=()=>Math.random()+Math.random()+Math.random()-1.5,j=[r(),r(),r()],dir=V.norm(V.mad(d,j,w)),s=sp*(.45+.85*Math.random()),k=K.b===3?.75+.5*Math.random():1,hue=K.b===3?hex(FXC[[0,3,4,5,6,7][Math.random()*6|0]][1]):c;this.L.push({p:V.mad(V.lerp(pv,p,u),dir,Math.random()*.012),v:V.mul(dir,s),c:V.mul(K.b===3&&Math.random()<.75?hue:c,.75+.5*Math.random()),z:sz*Math.pow(Math.random(),1.6)*1.5+sz*.45,k:x.k,t:0,l:K.l*(.6+.6*Math.random()),on:0,a:Math.random()*6.28,w:(Math.random()-.5)*14*k})}
   if(e.n>=all)E.splice(i,1)}
  const L=this.L;for(let i=L.length-1;i>=0;i--){const q=L[i],K=FXK[q.k];q.t+=dt;if(q.on){if(q.t>q.l)L.splice(i,1);continue}q.v[1]-=9.8*K.g*dt;const f=Math.exp(-K.r*dt);q.v[0]*=f;q.v[1]*=f;q.v[2]*=f;q.p=V.mad(q.p,q.v,dt);q.a+=q.w*dt;
   if(q.p[1]<=.006&&K.b!==1){if(K.m&&Math.abs(q.p[0])<3.2&&Math.abs(q.p[2])<3.2){q.on=1;q.t=0;q.l=K.b===3?6:7+4*Math.random();q.p[1]=.004+Math.random()*.002;q.z*=K.b===3?1:1.1+Math.min(1.2,Math.abs(q.v[1])*.22)}else if(q.p[1]<-.02||!K.m)L.splice(i,1)}else if(q.t>q.l)L.splice(i,1)}},
 // 16 numbers a piece for the graphics chip: place, size, way it moves, kind, colour, see-through, turn, how flat
 data(){const L=this.L,B=this.buf||(this.buf=new Float32Array(this.MAX*16));L.forEach((q,i)=>{const K=FXK[q.k],o=i*16,u=q.t/q.l,a=q.on?.92*(1-smooth((u-.55)/.45)):K.b===1?.34*smooth(u*6)*(1-smooth(u)):1-smooth((u-.7)/.3),v=q.on?[0,0,0]:q.v,gz=K.b===1?q.z*(.45+1.5*smooth(u*1.2)):q.z;B[o]=q.p[0];B[o+1]=q.p[1];B[o+2]=q.p[2];B[o+3]=gz;B[o+4]=v[0]*K.s;B[o+5]=v[1]*K.s;B[o+6]=v[2]*K.s;B[o+7]=K.b;B[o+8]=q.c[0];B[o+9]=q.c[1];B[o+10]=q.c[2];B[o+11]=a;B[o+12]=q.a;B[o+13]=q.on;B[o+14]=0;B[o+15]=0});return[B,L.length]}};
