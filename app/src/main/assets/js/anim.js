'use strict';
// Pair animator: crossfades world-space pose targets, then solves both rigs.
class Actor{
 constructor(R,def){this.w0=def.wear||'';this.R=R;this.def=def;this.look=def.look;this.body=getBody(def);this.mesh=def._mesh&&def._mesh.R===R?def._mesh.m:(def._mesh={R,m:R.fighter(this.body)}).m;if(def.meshes)def.meshes[def.wear]=def._mesh;this.rig=new Rig(this.body,def.h/1.8);this.rig.look=this.look;this.cloth=this.body.skirt?new Cloth(this.body.skirt,this.rig,this.look.thigh):null;
  this.sweat=.25;this.red=0;this.cur=null;this.from=null;this.t=1;this.dur=1;this.shake=0;this.key='';this.o=[0,0,0];this.yaw=0;this.walk=0;this.v=[0,0,0];if(def===MILA)Shape.apply(this)}
 set(pose,slot,dur){const k=pose+slot;if(k===this.key)return;this.key=k;this.pose=POSES[pose][slot];this.poseName=pose;this.slot=slot;this.from=this.cur&&JSON.parse(JSON.stringify(this.cur));this.t=0;this.dur=dur||.35}
}
// folds the left calf under the thigh by some degrees without moving the thigh: returns the new ankle target and pole
function foldLeg(g,t,pl,fl,deg,L='ll'){g.limb(L,t,pl,fl);const i=L==='ll'?11:14,h=g.w[i],k=g.w[i+1],sh=V.sub(g.w[i+2],k),n=V.norm(V.cross(V.sub(k,h),sh)),e=V.add(k,Q.rot(Q.axis(n,deg*D2R),sh));return[e,V.sub(k,V.lerp(h,e,.5))]}
function resolveTarget(T,A,O,X,Xd){const t=T[0];if(typeof t[0]==='number')return X(t);let n=t[0],r=O.rig;if(n.startsWith('me:')){r=A.rig;n=n.slice(3);if(n==='che'||n[0]==='t')return V.add(r.w[B[n]],Q.rot(n==='che'?r.q[2]:A.qy,V.mul(t.slice(1),r.s)))}
 return V.add(r.w[B[n]],Xd(t.slice(1)))}
// a heel kick every T seconds: [foot lifted, foot on target, jolt of the one who takes it]
const JAB=(T,time)=>{const p=time%T,u=(a,b)=>smooth(clamp((p-a)/(b-a),0,1));return[u(0,.26)*(1-u(.62,1.05)),u(.28,.39)*(1-u(.50,.90)),p<.36?0:u(.36,.42)*Math.exp(-(p-.42)*(p>.42?5:0))]};
function animatePair(A,D,dt,time,post){/* A hold keeps still: no idle swaying, breathing or trembling. Only the kicks of a hold that has them go on, and whatever Struggle and Pressure add */const tm=time,ST=!!A.still;if(ST){const q=IDLE.find(q=>A.pose[q[0]]||D.pose[q[0]]);time=q?q[2]/q[1]:0}
 for(const f of[A,D]){f.t=Math.min(1,f.t+dt/f.dur);
  // the free calf hangs from the knee and sways like a pendulum
  const sw=f.pose.sway==='ll',to=sw?4*Math.sin(time*1.9):0,[k,c]=sw?[22,3.3]:[90,19];
  if(!f.cur||f.fold===undefined){f.fold=to;f.foldV=0}else{const n=Math.max(1,Math.ceil(dt/.0125)),q=dt/n;for(let i=0;i<n;i++){f.foldV+=((to-f.fold)*k-f.foldV*c)*q;f.fold+=f.foldV*q}}}
 for(let it=0;it<2;it++){for(const[f,o]of[[A,D],[D,A]]){const P=f.pose,s=f.rig.s,qy=f.qy=Q.axis([0,1,0],f.yaw),Xd=v=>Q.rot(qy,v),k=clamp(s,.89,1.08),X=v=>V.add(f.o,Xd([v[0]*k,v[1]*k,v[2]*k]));
   const gr=f.grip===undefined?1:f.grip,lo=P.lo||{},sl=1-gr,e=smooth(f.t),F=f.from,sk=ST?0:f.shake,N=(a,b)=>Math.sin(time*a+b)*sk,br=ST?0:Math.sin(time*(2.2+f.sweat*2)+(f===A?0:2));
   let S={p:X(P.p),q:Q.mul(qy,Q.look(P.u,P.f)),s:[...P.s],h:[...P.h]};if(P.p[1]>.6)S.p[1]+=f.body.heel*s*.85*((P.ll[2]||0)+(P.rl[2]||0))/2;S.p=V.add(S.p,[N(17,1)*.012,Math.abs(N(13,2))*.012,N(15,3)*.012]);S.s=[S.s[0]+br*1.3+N(11,0)*5,S.s[1]+N(9,1)*5,S.s[2]+N(12,2)*5];S.h=[S.h[0]+N(10,4)*8,S.h[1]+N(8,1)*6,S.h[2]+N(9,5)*9];
   // slack: a hold that isn't cinched up yet sits looser than its finished pose
   if(sl>.001){if(lo.p)S.p=V.add(S.p,Xd(V.mul(lo.p,sl*k)));if(lo.s)S.s=V.mad(S.s,lo.s,sl);if(lo.h)S.h=V.mad(S.h,lo.h,sl)}
   if(SOLO.has(f.poseName)&&f.poseName!=='down')S.p[1]+=br*.006-Math.abs(Math.sin(f.walk))*.018*Math.min(1,V.len(f.v));
   const hv=P.pull?(Math.sin(time*2.6)*.5+.5*Math.max(0,Math.sin(time*2.6)))*(.45+.55*gr):0;if(P.pull){if(f===A||f.slot==='a')S.s[0]-=7*hv;else S.s[2]-=4*hv}
   const qv=P.sq?Math.pow(Math.max(0,Math.sin(time*3.1)),.7)*P.sq*(.35+.65*gr):0;if(P.sq){if(f.slot==='a'){S.s[0]+=6*qv;S.p[1]+=.012*qv}else{S.h[0]-=7*qv;S.s[1]+=5*Math.sin(time*2.3)*(.4+.6*qv);S.p[1]-=.02*qv}} // scissor squeeze
   if(P.buck){const w=Math.max(0,Math.sin(time*2.3)),b=P.buck*w*w;S.p[1]+=.035*b;if(f.slot==='d'){S.s[0]-=8*b;S.s[1]+=6*P.buck*Math.sin(time*1.7);S.h[2]+=9*P.buck*Math.sin(time*2.9)}} // bridging and squirming underneath, with the top fighter riding it
   if(P.shuf)S.s[2]+=6*P.shuf*Math.sin(time*2.6); // shoulders lean from one hand to the other while the knees are re-planted
   const wr=P.wrench?Math.sin(time*1.6)*P.wrench:0;if(P.wrench){if(f.slot==='a')S.p=V.add(S.p,Xd([.065*wr*s,0,0]));else{S.s[2]+=9*wr;S.h[2]+=10*wr}} // slow side-to-side wrench: hips and legs swing together and drag the trapped head along
   const rk=P.kick||P.rock?.5-.5*Math.cos(time*1.75):0;if(P.rock&&f.slot==='a')S.s[0]-=P.rock*(rk*2-1); // slow, steady rhythm: the shoulders lean back and forth while the hips stay put
   const jt=P.jolt?JAB(P.jolt,tm)[2]:0;if(jt){S.s=V.add(S.s,[9*jt,0,-5*jt]);S.h=V.add(S.h,[-13*jt,0,6*jt])} // takes the kick
   if(P.press)S.s[0]+=P.press*(1.5+2.5*Math.sin(time*2.3+2)); // heavy, slow pressure
   if(F){S.p=V.lerp(F.p,S.p,e);S.q=Q.slerp(F.q,S.q,e);S.s=V.lerp(F.s,S.s,e);S.h=V.lerp(F.h,S.h,e)}
   S.p[1]=Math.max(S.p[1],.115);f.rig.torso(S);
   // pin: keep this fighter's neck against a point on the opponent's limb, whatever their sizes and however hard they strain
   if(P.pin){const[a,b,u,n,gap,ox,oy,oz]=P.pin,w=f.rig.w,at=V.sub(V.lerp(o.rig.w[B[a]],o.rig.w[B[b]],u),[0,gap*s,0]),g=V.sub(oz===undefined?at:V.add(at,Xd(V.mul([ox+(P.wide&&!f.look.fem?P.wide:0),oy,oz],o.rig.s))),V.lerp(w[3],w[4],n)),l=V.len(g);S.p=V.mad(S.p,g,e*Math.min(1,.3/(l||1)));S.p[1]=Math.max(S.p[1],.115,P.sit?P.sit*s*e:0);f.rig.torso(S)}
let cs=null;if(P.clear){const F=Xd([0,0,1]),k=P.clear*s-V.dot(V.sub(o.rig.w[4],S.p),F);if(k>0){cs=V.mul(F,-k*1.4);S.p=V.mad(S.p,F,-k*e);f.rig.torso(S)}} // clear: the hips never come closer to the other fighter's head than this, whatever the sizes
const C={p:S.p,q:S.q,s:S.s,h:S.h};
   for(const L of['ll','rl','la','ra']){const T=P[L];let t=resolveTarget(T,f,o,X,Xd),pl=Xd(T[1]),fl=T[2]||0;
    if(P.jab&&P.jab.L===L){const[a,b]=JAB(P.jab.T,tm);t=V.add(t,Xd(V.mul(V.add(V.mul(P.jab.up,a*(1-b)),V.mul(P.jab.hit,b)),k)))}
    if(P.jolt&&L==='rl')t=V.add(t,Xd([-.02*jt,0,-.07*jt]));
    if(cs&&L[1]==='l')t=V.add(t,cs);
    if(lo[L]&&sl>.001)t=V.add(t,Xd(V.mul(lo[L],sl)));
    if(typeof T[0][0]==='number'&&!fl&&!(P.lock&&L[1]==='l')&&!(P.calm&&P.calm.includes(L))){const i=L.charCodeAt(0)+L.charCodeAt(1)*3;t=V.add(t,[N(14,i)*.03,Math.abs(N(12,i*2))*.035,N(16,i*3)*.03])}
    if(wr&&f.slot==='a'&&L==='ll')t=V.add(t,Xd([.23*wr*s,0,0]));
    if(P.shuf&&L[1]==='l'){const v=Math.max(0,(L==='ll'?1:-1)*Math.sin(time*2.6))*P.shuf;t=V.add(t,Xd([(L==='ll'?1:-1)*.05*v*s,.06*v*s,.05*v*s]))}
    if(fl&&L[1]==='l')t=[t[0],t[1]+f.body.heel*fl*s,t[2]];
    if(fl&&L[1]==='l'&&V.len(f.v)>.05){const ph=f.walk+(L==='ll'?0:Math.PI),sp=Math.min(1,V.len(f.v)/1.2);t=V.add(t,V.mul(V.norm(f.v),Math.sin(ph)*.2*sp));t[1]+=Math.max(0,Math.cos(ph))*.09*sp}
    // crossed legs work as one: the knees keep a set distance and flex up and down together, however hard the fighter strains
    if(P.lock&&L[1]==='l'){const x=P.lock[0]+(P.lock[1]||0)*sl,v=P.lock[2]*(.35+.65*(1-qv)),h=Math.hypot(x,v)*s,b=f.rig.rest.ll,l1=b.l1*s,l2=b.l2*s;pl=Xd([L==='ll'?-x:x,v,0]);
     if(L==='ll'){const hp=f.rig.w[11];t=V.mad(hp,V.norm(V.sub(t,hp)),Math.sqrt(l1*l1-h*h)+Math.sqrt(l2*l2-h*h))}}
    if(P.rock&&f.slot==='d'&&L==='ra')t=V.add(t,Xd([-P.rock*(rk*2-1),-.2*P.rock*(rk*2-1),0]));
    if(P.pull&&f.slot==='d'&&L==='ra')t=V.add(t,Xd([.03*hv,.05*hv,.05*hv]));
    if(F){t=V.lerp(F[L][0],t,e);pl=V.lerp(F[L][1],pl,e);fl=lerp(F[L][2],fl,e)}
    t[1]=Math.max(t[1],L[1]==='l'?.07:lerp(.035,.024,fl));let to=(P.toe&&P.toe[L])||[0,0,0];if(P.flick&&P.flick[L])to=V.mad(to,P.flick[L],rk);if(F)to=V.lerp(F[L][3]||[0,0,0],to,e);C[L]=[t,pl,fl,to];if(L==='ll'&&Math.abs(f.fold)>.05)[t,pl]=foldLeg(f.rig,t,pl,fl,f.fold);if(P.kick&&P.kick[L])[t,pl]=foldLeg(f.rig,t,pl,fl,-P.kick[L]*rk*e,L);f.rig.limb(L,t,pl,fl);
    if(to[0]||to[1]||to[2]){const j=LIMB[L][2],qs=f.rig.q;
     // turning a foot out starts at the hip: share the twist along the leg so the ankle doesn't wring
     qs[j-2]=Q.mul(qs[j-2],Q.axis([0,1,0],to[1]*.5*D2R));qs[j-1]=Q.mul(qs[j-1],Q.axis([0,1,0],to[1]*D2R));f.rig.q[j]=Q.mul(f.rig.q[j],Q.mul(Q.axis([0,1,0],to[1]*D2R),Q.mul(Q.axis([0,0,1],to[2]*D2R),Q.axis([1,0,0],to[0]*D2R))))}
    if(P.sway===L){const j=LIMB[L][2],w=time*2.1;f.rig.q[j]=Q.mul(f.rig.q[j],Q.mul(Q.axis([1,0,0],(-10+15*Math.sin(w))*D2R*e),Q.axis([0,0,1],11*Math.sin(w*.5+.8)*D2R*e)))}}
   f.cur=C}}
 if(post)post();finishPair(A,D,dt,tm)}
// hair, skirt and face, after the bodies are posed
function finishPair(A,D,dt,time,drape=0,tuck=0){Fight.pulls(A,D,dt);
 for(const f of[A,D]){f.caps=Solid.caps(f.rig);f.capT=f.rig}
 A.rig.foe=V.dist(A.rig.w[0],D.rig.w[0])<1.9?D.caps:null;D.rig.foe=A.rig.foe&&A.caps;
 for(const f of[A,D]){f.rig.tail(dt);jiggle(f,dt);soften(f,f===A?D:A,dt);if(f.cloth)f.cloth.drape=drape||f.pose.drape||0,f.cloth.tuck=drape?tuck:f.pose.tuck||0,f.cloth.tuck?f.t>.8&&f.hung!==1&&(f.hung=1,f.cloth.cold=true):f.hung=0,f.cloth.update(dt,(f===A?D:A).rig);f.bl=(f.bl===undefined?1+Math.random()*2:f.bl)-dt;if(f.bl<-.16)f.bl=1.2+Math.random()*3.2;const k=f.bl<0?1-Math.abs(f.bl+.08)/.08:0,st=clamp((f.shake-.45)*.9,0,1);f.strain=lerp(f.strain||0,st,clamp(dt*6,0,1));const fd=f.rig.fade||0;f.rig.fade=0;f.strain*=1-.8*fd;/* fading: the lids get heavy, open once more, and close */f.blink=clamp(Math.max(k,f.strain*.42,smooth((fd-.18)/.62)*(1-.35*(1-smooth((fd-.7)/.25))*Math.max(0,Math.sin(time*.9)))),0,1);f.jaw=clamp(f.strain*(.55+.25*Math.sin(time*5+(f===A?0:2)))+f.sweat*.12+.30*smooth(fd),0,1);if(f.mood&&f.mood[0]==='chew')f.jaw=.17*Math.pow(.5+.5*Math.sin(time*7.5),2);if(f.frill){if(f.cloth&&f.cloth.cold)f.frill.cold=true;f.frill.update(dt,f===A?D:A)}express(f,f===A?D:A,dt,time)}}
/* Faces. A match sets f.mood = [kind, strength]; brows, eyes and mouth ease towards that look, and the eyes keep finding the opponent.
   Numbers: inner brows (up when hurting, down when angry), whole brows, narrowed eyes, mouth pulled wide, smile */
const MOOD={calm:[0,0,0,0,.08],fight:[-.6,-.15,.22,.05,0],press:[-.85,-.25,.40,.35,.30],hurt:[1,.15,.62,.40,-.60],tap:[1,.1,.95,.48,-.65],win:[.25,.6,.25,.95,1],lose:[.85,0,.55,.1,-.7],neutral:[0,0,.05,0,0],focus:[-.45,-.10,.35,0,.05],angry:[-1.25,-.45,.45,.20,-.35],grit:[-.9,-.3,.70,.75,.10],pain:[1.15,.10,.90,.55,-.70],shock:[.45,1.25,-.45,.10,-.15],smirk:[-.35,.15,.30,.10,.80],smile:[.15,.35,.20,.55,1.05],tired:[.75,-.10,.70,.05,-.35],chew:[0,.15,.25,.0,.15]};
// faces that can be picked on a key in the move editor. Each one stays until a later key changes it
const FACES=[['','Auto'],['neutral','Calm'],['focus','Focused'],['angry','Angry'],['grit','Gritted'],['pain','In pain'],['shock','Shocked'],['smirk','Smirk'],['smile','Smile'],['tired','Worn out'],['chew','Chewing']],faceAt=(m,n,t)=>{let v='';for(const k of m.keys){if(k.t>t+1e-4)break;if(k.mf&&k.mf[n]!==undefined)v=k.mf[n]}return v};
function express(f,o,dt,time){const[k,s]=f.mood||['calm',1],M=MOOD[k],e=f.ex||(f.ex=new Float32Array(4)),g=f.gz||(f.gz=new Float32Array(3)),r=f.rig,u=clamp(dt*(k==='hurt'||k==='tap'?7:4),0,1),pl=k==='hurt'?.85+.15*Math.sin(time*3.1):1;for(let i=0;i<4;i++)e[i]=lerp(e[i],M[i]*s*pl,u);g[2]=lerp(g[2],M[4]*s,u);
 const h=r.pt(4,[0,.09,.06]),d=Q.rot(Q.conj(r.q[4]),V.sub(o.rig.pt(4,[0,.08,.05]),h)),y=Math.atan2(d[0],d[2]),p=Math.atan2(d[1],Math.hypot(d[0],d[2])),see=Math.abs(y)<1.25&&V.len(d)<9;
 // small quick jumps now and then, like real eyes
 f.gt=(f.gt||0)-dt;if(f.gt<=0){f.gt=.25+Math.random()*(see?1.1:1.8);f.gj=[(Math.random()-.5)*(see?.16:1.1),(Math.random()-.5)*(see?.12:.5)]}const j=f.gj||[0,0],a=clamp((see?y:0)+j[0],-.75,.75)/.75*.0046,b=clamp((see?p:-.05)+j[1],-.5,.5)/.5*.0019,w=clamp(dt*20,0,1);g[0]=lerp(g[0],a,w);g[1]=lerp(g[1],b,w)}
