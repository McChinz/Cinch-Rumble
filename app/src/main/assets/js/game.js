'use strict';
const SUBS={guillotine:{n:'Guillotine choke',part:'head',back:'clinch',cam:1.2},triangle:{n:'Figure four choke',part:'head',back:'guard',swapBack:true,cam:-.6},armbar:{n:'Cross armbar',part:'arms',back:'side',cam:-.75},americana:{n:'Americana',part:'arms',back:'side',cam:-1.15},
 rnc:{n:'Rear naked choke',part:'head',part2:'body',back:'ride',cam:.5},crab:{n:'Boston crab',part:'body',back:'ride',cam:1.95},ankle:{n:'Ankle lock',part:'legs',back:'guard',cam:.8},camel:{n:'Camel clutch',part:'body',back:'ride',cam:.75}};
SUBS.scissor={n:'Straight headscissor',part:'head',back:'guard',swapBack:true,cam:-1.0}; // reached only from a deep triangle
SUBS.octopus={n:'Octopus bar',part:'arms',part2:'head',back:'clinch',cam:2.75}; // standing: a kick to the gut folds them, then the attacker hangs off the neck by the legs and stretches the arm
SUBS.sidescissor={n:'Side headscissor',part:'head',part2:'body',back:'guard',swapBack:true,cam:-.95};
SUBS.smother={n:'Mounted smother',part:'head',back:'mount',cam:.95,drain:2.1}; // cutting off the air costs far more stamina than any other hold
SUBS.revscissor={n:'Reverse headscissor',part:'head',back:'mount',cam:1.45}; // rough first version
const POSN={clinch:'Collar tie-up',rear:'Waistlock',guard:'Guard',side:'Side control',mount:'Full mount',ride:'Back control',turtle:'Front headlock'};
const CAMY={clinch:1.57,rear:1.1,guard:1.15,side:-1.1,mount:.95,ride:.95,turtle:1.75};
const P=(n,to,o={})=>({n,k:'pos',to,...o});
const GR={n:'Grind',k:'grind'};
// What each button does, by position and role. top = whoever has control.
const ACT={
 clinch:{top:{A:{n:'Suplex',k:'seq',seq:'sup',c:.0},Y:P('Take the back','rear',{c:.05}),B:{n:'Break off',k:'free',c:-.3},L:P('Snap down','turtle',{c:.05})}},
 rear:{top:{A:{n:'Mat return',k:'seq',seq:'mat',c:-.08},B:{n:'Let go',k:'free',c:-1}},bot:{A:P('Face up','clinch',{c:-.05}),Y:P('Switch','rear',{swap:1,c:.12}),B:{n:'Break grip',k:'free',c:.05}}},
 guard:{top:{A:P('Pass guard','side',{c:0}),X:GR,B:{n:'Stand up',k:'free',c:-.6}},bot:{A:P('Sweep','mount',{swap:1,c:.12}),B:{n:'Get up',k:'free',c:.05}}},
 side:{top:{A:P('Mount','mount',{c:0}),Y:P('Turn over','ride',{c:.05}),X:GR},bot:{A:P('Re-guard','guard',{c:-.05}),Y:P('Reverse','side',{swap:1,c:.18}),B:{n:'Get up',k:'free',c:.12}}},
 mount:{top:{A:P('Take the back','ride',{c:-.05}),X:GR},bot:{A:P('Bridge and roll','guard',{swap:1,c:.12}),B:P('Shrimp out','guard',{c:.02})}},
 ride:{top:{A:P('Roll to mount','mount',{c:-.05}),X:GR},bot:{A:P('Stand up','rear',{c:0}),Y:P('Roll to guard','guard',{c:.06}),B:{n:'Slip out',k:'free',c:.2}}},
 turtle:{top:{A:P('Spin behind','ride',{c:-.05}),X:GR},bot:{A:P('Stand up','clinch',{c:-.05}),Y:{n:'Finish the shot',k:'seq',seq:'dl',swap:1,c:.15},B:{n:'Get away',k:'free',c:.08}}}};
ACT.clinch.bot=ACT.clinch.top;
/* Grapple points. In every position R opens the grapple for where you are, with up to three moves on each point.
   On the ground you choose what to go for: the head, the arms or the legs. */
const GRAP=[['fs','Front standing grapple','stand','Front standing'],['bs','Back standing grapple','stand','Back standing'],['uh','Ground, face up: head','ground','Face up: head'],['ua','Ground, face up: arms','ground','Face up: arms'],['ul','Ground, face up: legs','ground','Face up: legs'],['dh','Ground, face down: head','ground','Face down: head'],['da','Ground, face down: arms','ground','Face down: arms'],['dl','Ground, face down: legs','ground','Face down: legs'],['bt','On her back','ground','On her back']],
 GSHORT={uh:'Head',ua:'Arms',ul:'Legs',dh:'Head',da:'Arms',dl:'Legs'},GAT={clinch:['fs'],rear:['bs'],guard:['uh','ua','ul'],side:['uh','ua','ul'],mount:['uh','ua','ul'],ride:['dh','da','dl'],turtle:['dh','da','dl']},
 LOAD={fs:['octopus','guillotine',null],bs:['rnc',null,null],uh:['smother','revscissor',null],ua:['armbar','americana',null],ul:['ankle','crab',null],dh:['camel','rnc','guillotine'],da:[null,null,null],dl:['crab',null,null],bt:['triangle','sidescissor',null]},
 // where each hold naturally starts, and which grapples it can be put on
 HAT={octopus:['clinch'],guillotine:['clinch','turtle'],rnc:['rear','ride'],smother:['mount'],revscissor:['mount'],armbar:['side','mount'],americana:['side','mount'],ankle:['guard'],crab:['ride'],camel:['ride'],triangle:['guard'],sidescissor:['guard']},
 HON={octopus:['fs','bs'],guillotine:['fs','bs','uh','dh','da'],rnc:['fs','bs','uh','ua','dh','da','bt']},canGo=(h,g)=>HON[h]?HON[h].includes(g):GRAP.find(x=>x[0]===g)[2]==='ground';
const SEQ={sup:{keys:[['supLock',.42],['supLift',.62],['supFall',.42],['supLand',.2,1]],hold:.55,to:'side',shift:[-.3,0,-1.75],dmg:{body:13,head:7},pts:3,n:'SUPLEX'},
 dl:{keys:[['dlShoot',.3],['dlLift',.45],['guard',.3,.8]],hold:.3,to:'guard',dmg:{body:7},pts:2,n:'DOUBLE LEG'},mat:{keys:[['rearLift',.42],['ride',.3,.9]],hold:.3,to:'ride',dmg:{body:5,legs:6},pts:2,n:'MAT RETURN'}};
const PARTS=['head','arms','body','legs'],GRIND={guard:'legs',side:'arms',mount:'head',ride:'body',turtle:'head'};
/* Every hold tightens through stages: fill the bar and it steps up, let it empty and it slips back.
   A fresh fighter only taps in the last stage. Damage to the body part it attacks brings the tap forward, one stage at a time. */
const hurt=(f,s)=>s.part2?Math.max(f.dmg[s.part],f.dmg[s.part2]):f.dmg[s.part]; // a hold on two body parts taps on whichever is worse
const STAGES={rnc:[{pose:'rnc',m:'CHOKE IS IN'},{pose:'rncLock',dur:.85,m:'LEGS LOCKED ROUND THE WAIST'},{pose:'rncFade',dur:.8,m:'ARMS GIVE OUT'}],
 octopus:[{pose:'octHang',m:'HANGING OFF THE NECK'},{pose:'octStretch',dur:.75,m:'LEG SHOT OUT, ARM WRENCHED'},{pose:'octStretch',m:'NO LETTING GO'}],
 sidescissor:[{pose:'sidescissor',m:'HEAD AND ARM TRAPPED'},{pose:'sideX',dur:1,m:'STRETCHED OUT'},{pose:'sideX',m:'ANKLES LOCKED'}],
 revscissor:[{pose:'revscissor',m:'HEAD TRAPPED'},{pose:'revTight',dur:.9,m:'ARMS HOOKED, LEGS LOCKED'},{pose:'revTight',m:'NO WAY OUT'}],
 guillotine:[{pose:'guillotine',m:'HEAD TRAPPED'},{pose:'guiHang',via:[['guiDip',.24],['guiJump',.3]],dur:.42,m:'LEGS LOCKED ROUND THE WAIST'},{pose:'guiSeat',via:[['guiStepA',.2],['guiStepB',.18],['guiStepC',.22],['guiFall',.32]],dur:.24,land:1,drift:1.32,esc:1,back:'guard',m:'DOWN THEY GO'}],
 smother:[{pose:'smPin',m:'ARMS PINNED'},{pose:'smWrap',m:'HEAD WRAPPED UP'},{pose:'smLift',m:'HAULED UP TIGHT',flat:1}],triangle:[{pose:'triangle',m:'FIGURE FOUR'},{pose:'scissor',k:'scissor',via:[['triOpen',.42],['triKick',.38]],m:'STRAIGHT HEADSCISSOR',esc:1},{pose:'scFlat',k:'scissor',m:'ARMS GIVE OUT',flat:1}]};
const stagesOf=k=>STAGES[k]||[{pose:k},{pose:k,m:'TIGHTER'},{pose:k,m:'LOCKED IN'}];
const tapStage=(dmg,n)=>Math.max(1,n-Math.floor(dmg*n/100+1e-6)); // 1 = taps in the very first stage
const HOLD_MIN=4; // seconds a stage lasts at the very least
class Fighter{constructor(def,cpu,lvl,st){this.def=def;this.cpu=cpu;this.lvl=lvl||3;this.st={...(st||def.st)};this.dmg={head:0,arms:0,body:0,legs:0};this.sta=100;this.breaks=3;this.falls=0;this.pts=0;this.lock=0;this.think=1.2;this.block=false;this.q=.5}
 use(n){this.sta=clamp(this.sta-n*(1.25-this.st.sta*.05),0,100)}}
class Match{
 constructor(R,o){this.R=R;this.o=o;this.f=[new Fighter(o.a,o.watch,o.lvl,o.stA),new Fighter(o.b,true,o.lvl,o.stB)];this.f[0].a=o.actA;this.f[1].a=o.actB;this.need=o.falls||1;this.state='intro';this.t=0;this.clock=0;this.top=0;this.pos=null;this.po=[0,0,0];this.yaw=0;this.hype=.35;this.shake=0;this.cool=0;this.slow=1;this.log=[];this.camY=.5;this.camOff=0;this.camR=6.2;this.camP=.34;this.camT=[0,.9,0];this.time=0;this.dof=0;for(const f of this.f)f.a.wr=null;this.setFree(1.7);this.say(o.title||'FIGHT NIGHT',1.6);if(!o.trial&&!o.tut0){/* each of them gets a moment before the bell. Any button skips it */this.ent=1;for(const f of this.f)f.a.set(f.def.sex==='female'?'hips':'flex','a',.01)}}
 say(m,d=1.2,c=''){this.msg={m,t:d,c}}
 cheer(h){this.hype=clamp(this.hype+h,0,1)}
 tF(){return this.f[this.top]} bF(){return this.f[1-this.top]}
 setFree(gap){this.endCm();this.pos=null;for(let i=0;i<2;i++){const a=this.f[i].a;let x,z;if(gap){x=(i?1:-1)*gap*.5;z=0}else{const w=a.rig.w[0];x=w[0];z=w[2]}a.o=[x,0,z];a.v=[0,0,0];a.set('stand','a',.5)}
  if(!gap){const A=this.f[0].a,D=this.f[1].a;let d=V.sub(D.o,A.o);d[1]=0;const l=V.len(d);if(l<1.5){d=l<.05?[Math.sin(this.yaw),0,Math.cos(this.yaw)]:V.norm(d);const m=V.lerp(A.o,D.o,.5);A.o=V.mad(m,d,-.75);D.o=V.mad(m,d,.75)}}this.keep();this.faceUp(1)}
 keep(){for(const f of this.f){const o=f.a.o;o[0]=clamp(o[0],-2.6,2.6);o[2]=clamp(o[2],-2.6,2.6)}}
 faceUp(k){const[A,D]=[this.f[0].a,this.f[1].a],y=Math.atan2(D.o[0]-A.o[0],D.o[2]-A.o[2]);for(const[a,t]of[[A,y],[D,y+Math.PI]]){let d=(t-a.yaw)%(2*Math.PI);if(d>Math.PI)d-=2*Math.PI;if(d<-Math.PI)d+=2*Math.PI;a.yaw+=d*k}}
 setPair(pose,dur){this.endCm();const T=this.tF().a,Bt=this.bF().a;for(const a of[T,Bt]){a.o=this.po;a.yaw=this.yaw;a.v=[0,0,0]}T.set(pose,'a',dur);Bt.set(pose,'d',dur)}
 lockUp(top,pose,dur){const T=this.f[top].a,D=this.f[1-top].a;this.top=top;this.yaw=Math.atan2(D.o[0]-T.o[0],D.o[2]-T.o[2]);this.po=V.lerp(T.o,D.o,.5);this.clampPo();this.setPair(pose,dur)}
 clampPo(){const m=1.95;this.po=[clamp(this.po[0],-m,m),0,clamp(this.po[2],-m,m)]}
 goPos(p,dur=.55){this.gm=null;this.pos=p;this.state='hold';this.cool=.45;this.setPair(p,dur);for(const f of this.f){f.think=rnd(.9,1.8)-f.lvl*.07;f.lock=0}}
 actions(i){if(this.state!=='hold')return{};const a=ACT[this.pos],t=i===this.top;const o={...(t||this.pos==='clinch'?a.top:a.bot)};if(this.points(i).length)o.R={n:'Grapple',k:'menu'};return o}
 // the grapple points open to a wrestler right now
 points(i){if(this.state!=='hold')return[];if(this.pos==='clinch'||i===this.top)return GAT[this.pos]||[];return this.pos==='guard'?['bt']:[]}
 // the three moves on a grapple point
 grapples(i,g){const f=this.f[i],L=Moves.load(f.def)[g]||[];return[0,1,2].map(j=>Moves.act(f.def,L[j]))}
 // the grapple menu: Y, X and A are the three moves, L and R or up and down change what you go for, B backs out
 grapTick(i,h){const P=this.points(i),m=this.gm,n=P.length;if(!P.length){this.gm=null;return}m.at=Math.min(m.at,n-1);if(h.hit.B){this.gm=null;Snd.ui();return}
  if(n>1){const d=h.hit.R||h.hit.down?1:h.hit.L||h.hit.up?-1:0;if(d){m.at=(m.at+d+n)%n;this.gAt=m.at;Snd.ui();return}}const A=this.grapples(i,P[m.at]);['Y','X','A'].forEach((b,j)=>{if(!h.hit[b]||!this.gm)return;if(!A[j]){Snd.bad();return}if(this.f[i].sta<=5){this.say('TOO TIRED',.6);Snd.bad();this.f[i].lock=.5;return}this.gm=null;this.attempt(i,A[j])})}
 // ---- attempts and counters
 attempt(i,act){this.gm=null;const f=this.f[i],g=this.f[1-i];if(act.k==='grind'){this.grind(i);return}f.use(act.k==='sub'?9:7);Snd.grab();
  const edge=(f.st.tec-g.st.tec)*.02+(f.sta-g.sta)*.002+(f.a.mom||0);const cost=(act.c||0);
  const win=clamp(1.02+edge*-.9+cost*.7-this.o.lvl*.055,.5,1.35);this.state='att';this.att={i,act,t:0,win,btn:pick(['A','B','X','Y']),done:false,
   cpuAt:g.cpu?(Math.random()<clamp(.26+g.lvl*.055+cost-edge*1.2-(g.sta<25?.15:0),.05,.85)?win*rnd(.45,.9):99):99};
  const T=act.k==='sub'?act.sub:act.k==='seq'?SEQ[act.seq].keys[0][0]:null;this.tF().a.shake=this.bF().a.shake=1.2;this.say(act.n.toUpperCase()+(f.cpu&&!g.cpu?'!':''),.7,i?'r':'b')}
 resolve(ok,perfect){const{i,act}=this.att,f=this.f[i],g=this.f[1-i];this.att=null;this.f[0].a.shake=this.f[1].a.shake=.3;
  if(!ok){Snd.good();f.use(6);f.lock=perfect?1.5:.9;g.lock=0;g.think=rnd(.25,.7);this.cool=.15;this.state='hold';this.cheer(.06);this.say(perfect?'PERFECT COUNTER':'COUNTERED',.8,i?'b':'r');
   if(act.shot){this.top=1-i;this.yaw+=Math.PI;this.goPos('turtle',.45);this.f[i].lock=.8;g.pts++;this.say('SPRAWL',.9)}return}
  this.cheer(.07);
  if(act.k==='free'){this.state='free';this.setFree();this.cool=.7;return}
  if(act.k==='pos'){const from=this.pos;if(act.swap){this.top=1-this.top}else if(from==='clinch'&&i!==this.top){this.top=i;this.yaw+=Math.PI}if(i===this.top)f.pts++;Snd.grab();this.goPos(act.to,.65);return}
  if(act.k==='cm'){this.startCm(i,Moves.get(act.id));return}
  if(act.k==='sub'){const s=SUBS[act.sub];if(act.sub==='triangle'||act.sub==='sidescissor')this.top=i;else if(this.pos==='clinch'&&i!==this.top){this.top=i;this.yaw+=Math.PI}this.startSub(i,act.sub,(HAT[act.sub]||[]).includes(this.pos)?0:.8);return}
  if(act.k==='seq'){if(this.top!==i){this.top=i;this.yaw+=Math.PI}const s=SEQ[act.seq];f.use(6);this.seq={s,k:-1,t:0,i};this.state='seq';
   if(s.shift){const e=V.add(this.po,Q.rot(Q.axis([0,1,0],this.yaw),s.shift));if(Math.max(Math.abs(e[0]),Math.abs(e[2]))>1.9)this.yawT=Math.atan2(this.po[0],this.po[2])}this.nextKey()}}
 nextKey(){const q=this.seq,s=q.s;q.k++;if(q.k>=s.keys.length){this.seq=null;if(s.shift){this.po=V.add(this.po,Q.rot(Q.axis([0,1,0],this.yaw),s.shift));this.clampPo()}this.goPos(s.to,s.shift?.95:.4);return}
  const[p,d]=s.keys[q.k];q.t=d+(q.k===s.keys.length-1?s.hold:0);q.hit=s.keys[q.k][2]?d:0;q.el=0;this.setPair(p,d)}
 impact(k,s,i){const g=this.f[1-i];this.shake=k;Snd.slam(k);for(const p in s.dmg)this.hitMark(1-i,p,s.dmg[p]*.012),g.dmg[p]=clamp(g.dmg[p]+s.dmg[p]*(.7+this.f[i].st.pow*.06),0,100);g.use(8*k);this.f[i].pts+=s.pts;this.cheer(.35*k);Snd.cheer();this.say(s.n,1,i?'r':'b');this.buzz(60)}
 buzz(ms){if(this.o.watch)return;try{window.Native?Native.buzz(ms):navigator.vibrate&&navigator.vibrate(ms)}catch(e){}}
 grind(i){const f=this.f[i],g=this.f[1-i];f.use(4);const p=GRIND[this.pos]||'body';g.dmg[p]=clamp(g.dmg[p]+3.5+f.st.pow*.35,0,100);g.use(6);f.lock=1.1;this.cool=.35;g.a.shake=1.6;f.a.shake=1;Snd.noise(300,.7,.35,.12,'lowpass');this.shake=Math.max(this.shake,.12)}
 // ---- submission battle
 startSub(i,k,slow=0){const s=SUBS[k],g=this.f[1-i],G=stagesOf(k);this.state='sub';this.pos=null;for(const f of this.f)f.a.grip=0;if(slow)this.bl={t:0,d:slow,s:[this.f[i].a,g.a].map(a=>[a,FK.grab(a.rig)])};this.setPair(G[0].pose,slow?.001:.6);this.sub={i,k,k0:k,s,G,n:G.length,at:0,st:0,p:clamp(.34+hurt(g,s)*.002,.34,.5),t:0,m:0,z:0,ph:rnd(50),near:false,ent:.7};
  if(k==='sidescissor'){this.setPair('triRoll',slow?.001:.5);this.sub.ent=1.15+slow;this.sub.chain=[['sidescissor',.55]];this.sub.ct=slow||.55}if(k==='octopus'){this.setPair('octLoad',slow?.001:.26);this.sub.ent=2.0+slow;this.sub.chain=[['octKick',.22],['octFold',.5],['octLeap',.34],['octHang',.36]];this.sub.ct=slow||.26}if(k==='revscissor'){this.setPair('revTurn',slow?.001:.5);this.sub.ent=1.2+slow;this.sub.chain=[['revscissor',.6]];this.sub.ct=slow||.5}this.cheer(.2);this.say((G[0].m||s.n).toUpperCase(),1.3,i?'r':'b');Snd.grab()}
 tapAt(){const b=this.sub;return tapStage(hurt(this.f[1-b.i],b.s),b.n)}
 // step the hold up (d = 1) or let it slip back (d = -1)
 step(d){const b=this.sub,D=this.f[1-b.i];b.at+=d;const g=b.G[b.at];b.st=0;b.near=false;b.p=d>0?.42:.62;if(g.k){b.k=g.k;b.s=SUBS[g.k]}
  if(this.cm)this.stepCm();else if(d>0&&g.via){b.chain=[...g.via.slice(1),[g.pose,g.dur||.5]];b.ct=g.via[0][1];b.ent=g.via.reduce((s,v)=>s+v[1],0)+.55;this.setPair(...g.via[0]);if(g.drift){const e=V.add(this.po,Q.rot(Q.axis([0,1,0],this.yaw),[0,0,g.drift])),m=1.95;b.po=V.add(this.po,[clamp(e[0],-m,m)-e[0],0,clamp(e[2],-m,m)-e[2]])}}else if(b.G[b.at-d].pose!==g.pose){this.setPair(g.pose,g.dur||(g.flat?.8:.6));b.ent=g.dur||(g.flat?.85:.5)}
  if(d>0){this.say((this.f[b.i].def.sex==='male'&&g.him)||g.m||'TIGHTER',1.4,b.i?'r':'b');Snd.grab();Snd.cheer();this.cheer(.16);this.shake=.3;this.buzz(50);D.use(5);D.a.shake=2;if(g.flat){Snd.slam(.6);this.shake=.6;this.buzz(120)}}else{this.say('SLIPPING',1,b.i?'b':'r');Snd.good()}}
 subTick(dt,h){const b=this.sub,A=this.f[b.i],D=this.f[1-b.i],G=b.G[b.at],k=clamp(dt*2.2,0,1);let s=b.s;b.t+=dt;
  // the grip tightens with the stage and with the pressure inside it
  const gt=b.k0==='triangle'?(G.pose==='scissor'?.3+b.p*.7:.4+b.p*.6):clamp((b.at+b.p*.9)/(b.n-.1),0,1);for(const f of this.f)f.a.grip=lerp(f.a.grip===undefined?1:f.a.grip,gt,k);
  if(b.po){this.po=V.lerp(this.po,b.po,clamp(dt*3,0,1));for(const f of this.f)f.a.o=this.po;if(V.dist(this.po,b.po)<.01)b.po=null} // falling backwards near the ropes: carry both back inside
  if(b.land>0&&(b.land-=dt)<=0){Snd.slam(.8);this.shake=.8;this.buzz(120);D.dmg.body=clamp(D.dmg.body+4,0,100)}
  if(b.ent>0){b.ent-=dt;if(b.chain&&b.chain.length&&(b.ct-=dt)<=0){const c=b.chain.shift();this.setPair(c[0],c[1]);b.ct=c[1];if(c[0]==='octFold'){Snd.slam(.55);this.shake=.55;this.buzz(70);D.dmg.body=clamp(D.dmg.body+4,0,100);D.a.shake=1.4;this.say('RIGHT IN THE GUT',.8,b.i?'r':'b')}if(!b.chain.length){if(G.land)b.land=c[1]*.85;Snd.grab();this.shake=.25;this.buzz(40)}}return}
  if(G.pose==='rnc'){const T=POSES.rnc.a.jab.T,p=this.time%T;if(p>=.39&&b.jp<.39&&b.jp!==undefined){Snd.noise(300,.7,.35,.12,'lowpass');D.dmg.legs=clamp(D.dmg.legs+1.2,0,100);D.use(1.5);D.a.shake=1.6;this.shake=Math.max(this.shake,.18);this.buzz(30)}b.jp=p} // heel kick to the thigh
  b.st+=dt;const hot=.75+b.p*.5+b.at*.12;b.ph+=dt*hot;b.z=clamp(.62*Math.sin(b.ph*1.15)+.38*Math.sin(b.ph*2.3+1.3)+.2*Math.sin(b.ph*3.9),-1,1)*.85;
  const q=[0,0],sq=[0,0];let crawl=false;
  for(const j of[0,1]){const f=this.f[j],atk=j===b.i;if(!f.cpu){b.m=clamp(b.m+h.x*dt*2.7,-1,1);sq[j]=h.held.A&&f.sta>4?1:0;b.w=.2+f.st.tec*.009-(sq[j]?.045:0);const e=Math.abs(b.m-b.z);q[j]=e<b.w?1:clamp(1-(e-b.w)*3.2,0,1);b.on=e<b.w;if(!atk&&h.held.X){crawl=true}}
   else{f.qt=(f.qt||0)-dt;if(f.qt<=0){f.qt=rnd(.4,1.1);f.qg=clamp(.30+f.lvl*.065+rnd(-.28,.28),0,1);f.sq=f.sta>22&&Math.random()<.32+f.lvl*.05;const far=2.0-Math.max(Math.abs(this.po[0]),Math.abs(this.po[2]));f.cr=!atk&&f.breaks>0&&(b.p>.5||b.at>1)&&far<.9&&Math.random()<.75}f.q=lerp(f.q,f.qg,dt*4);q[j]=f.q;sq[j]=f.sq?1:0;if(!atk&&f.cr)crawl=true}}
  const pw=(f,j,a)=>(.45+.75*q[j])*(1+.42*sq[j])*(a?.72+(f.st.pow+f.st.tec)*.02:.76+(f.st.flex+f.st.pow)*.018)*(.6+.4*f.sta/100);
  let ap=pw(A,b.i,1)*(.93+hurt(D,s)*.006)*(A.def.fav===b.k0?1.1:1)*(1.13+b.at*.03),dp=pw(D,1-b.i,0)*(crawl?.7:1)*(1+(1-hurt(D,s)/100)*(b.at?.10:0));if(b.st>14)ap*=Math.max(.4,1-(b.st-14)*.06); // a stage that goes nowhere burns the attacker out
  const df=(this.cm&&this.cm.Z?dmOf(this.cm.Z[b.at].k):1)*easeOf(this.cm);/* how hard this stage hits: a light one also fills the bar slowly */{const d=(ap-dp)*.36*dt;b.p+=d*(d>0?df:Math.min(1,df))}if(b.st<HOLD_MIN)b.p=clamp(b.p,.02,.99);A.use((1.6+sq[b.i]*6)*dt);D.use((2+sq[1-b.i]*6.5)*(s.drain||1)*dt);for(const q of s.part2?[s.part,s.part2]:[s.part])D.dmg[q]=clamp(D.dmg[q]+(.32+b.p*.55)*(1+b.at*.2)*(s.part2?.75:1)*df*dt,0,100);
  A.a.shake=.5+sq[b.i]*.9;D.a.shake=.8+sq[1-b.i]*1.1+b.p*.8+b.at*.15;A.a.red=lerp(A.a.red,.15+sq[b.i]*.3,dt);D.a.red=lerp(D.a.red,clamp((s.part==='head'?.75:.4)*(b.at+b.p)/b.n*1.5,0,1.1),dt*1.5);this.hype=lerp(this.hype,.35+(b.at+b.p)/b.n*.65,dt*.8);b.crawl=crawl;
  if(b.p>.8&&!b.near&&b.at+1>=this.tapAt()){b.near=true;A.pts+=2;Snd.cheer()}
  if(crawl){const ax=Math.abs(this.po[0])>Math.abs(this.po[2])?0:2,sg=this.po[ax]>=0?1:-1;this.po[ax]+=sg*(G.flat?.07:.17)*dt;for(const f of this.f)f.a.o=this.po;D.use(3*dt)}
  if(Math.max(Math.abs(this.po[0]),Math.abs(this.po[2]))>=2.0&&crawl){if(D.breaks>0){D.breaks--;Snd.bell();this.say(Save.d.opt.place?'ROPE BREAK':'OFF THE RUG',1.4);this.cheer(.2);this.endSub();this.state='free';this.po=V.mul(this.po,.8);this.setFree();this.cool=1;return}}
  if(b.p>=1){if(b.at+1>=this.tapAt()||b.at===b.n-1){this.tapOut(b.i);return}this.step(1);return}
  if(b.p<=0&&b.at>0&&!G.esc){this.step(-1);return}
  if(b.p<=0){Snd.good();this.say('ESCAPED',1.1,b.i?'b':'r');A.use(10);D.pts++;this.cheer(.15);const sw=Math.random()<.4,bk=G.back||s.back;this.endSub();if(Math.random()<.3){this.state='free';this.setFree();this.cool=.8;return}
   if(bk==='clinch'){this.goPos('clinch',.6)}else{if(s.swapBack||G.back==='guard'){this.top=1-b.i}else if(sw&&bk==='guard')this.top=1-this.top;this.goPos(bk,.7)}A.lock=1.1}}
 endSub(){this.sub=null;for(const f of this.f){f.a.shake=.2;f.a.grip=1}}
 tapOut(i){const s=this.sub;this.last=s.s.n;this.f[i].falls++;this.state='tap';this.t=0;this.win=i;this.say('TAP OUT',2.6,i?'r':'b');Snd.tap();setTimeout(()=>Snd.bell(3),450);Snd.cheer();this.hype=1;this.buzz(200);this.R.flash=.5;this.slow=.30}
 decide(){const[a,b]=this.f;this.win=a.pts===b.pts?(a.sta>=b.sta?0:1):a.pts>b.pts?0:1;this.last='points decision';this.f[this.win].falls++;Snd.bell(3);this.finish()}
 finish(){this.state='end';this.t=0;this.endSub();this.att=null;this.setFree();this.f[this.win].a.set((W=>W[Math.random()*W.length|0])(this.f[this.win].def.sex==='female'?['win','fist','hips']:['win','flex','fist']),'a',1);this.f[1-this.win].a.set('kneel','a',1);this.hype=1}
 // ---- CPU
 ai(i,dt){const f=this.f[i],g=this.f[1-i];f.think-=dt;if(f.think>0||f.lock>0||this.cool>0)return;f.think=rnd(.9,2.3)-f.lvl*.13;
  if(this.state==='hold'){const A=this.actions(i),top=i===this.top;delete A.R;{/* the CPU looks at a few of its grapples each time */const G=new Map();for(const p of this.points(i))for(const a of this.grapples(i,p))if(a)G.set(a.sub||a.id,a);const L=[...G.values()];for(let q=0;q<3&&L.length;q++)A['G'+q]=L.splice(Math.random()*L.length|0,1)[0]}const K=Object.keys(A);if(this.o.tut&&Math.random()<.6)return;if(f.sta<14&&Math.random()<.7)return;let best=null,bw=-1;const all=PARTS.reduce((s,p)=>s+g.dmg[p],0);
   for(const k of K){const a=A[k];let w=1;if(a.k==='sub'||a.sub){w=.35+hurt(g,SUBS[a.sub])*.035+(100-g.sta)*.012+(f.def.fav===a.sub?.6:0);if(!HAT[a.sub].includes(this.pos))w*=.55}if(a.k==='seq')w=1.5;if(a.k==='cm')w=a.sub?Math.max(w,1.2):1.4;if(a.k==='free')w=this.pos==='clinch'?.15:top?.05:.9;if(a.k==='grind')w=f.lock?0:.9;if(a.k==='pos')w=top?1.1:1.2;if(this.pos==='mount'&&a.k==='pos'&&top)w=.35;if(this.pos==='ride'&&a.k==='pos'&&top)w=.35;w*=rnd(.3,1.4);if(w>bw){bw=w;best=a}}
   if(best)this.attempt(i,best)}
  else if(this.state==='free'){f.block=Math.random()<.18+(f.sta<35?.35:0);f.mv=Math.random()<.35?pick([-1,1]):0;f.think=rnd(.35,.9)}}
 freeTick(dt,h){const d=V.dist(this.f[0].a.o,this.f[1].a.o);
  for(let i=0;i<2;i++){const f=this.f[i],a=f.a,o=this.f[1-i].a.o;let v=[0,0,0];const to=V.norm(V.sub(o,a.o)),sd=[-to[2],0,to[0]];f.lock-=dt;
   if(!f.cpu){const y=this.camA,R=[Math.cos(y),0,-Math.sin(y)],F=[-Math.sin(y),0,-Math.cos(y)];v=V.add(V.mul(R,h.x),V.mul(F,-h.y));const l=V.len(v);if(l>1)v=V.mul(v,1/l);f.block=!!h.held.B;v=V.mul(v,f.block?.7:1.7);
    if(this.cool<=0&&f.lock<=0){if(h.hit.A)this.tryLock(i,d);else if(h.hit.X)this.tryShoot(i,d);else if(h.hit.Y&&d>1.1){a.set('taunt','a',.3);f.lock=1.1;f.taunt=1;this.cheer(.15);Snd.cheer();f.sta=clamp(f.sta+8,0,100)}}}
   else{this.ai(i,dt);v=V.add(V.mul(to,f.block?-.4:d>1.15?1.15:.1),V.mul(sd,(f.mv||0)*.6));if(this.cool<=0&&f.lock<=0&&!f.block&&!this.o.tut0){const r=Math.random();if(d<1.25&&r<dt*(1.1+f.lvl*.2))this.tryLock(i,d);else if(d<1.75&&r<dt*(.35+f.lvl*.08))this.tryShoot(i,d)}}
   if(this.state!=='free')return;if(f.lock>0&&f.taunt)v=[0,0,0];else f.taunt=0;const step=V.mad(a.o,v,dt);if(V.dist(step,o)>.95)a.o=step;else a.o=V.mad(a.o,V.mul(sd,V.dot(v,sd)),dt);a.v=V.lerp(a.v,v,clamp(dt*8,0,1));const w0=a.walk;a.walk+=V.len(a.v)*dt*5.2;if(Math.floor(w0/Math.PI)!==Math.floor(a.walk/Math.PI))Snd.step();
   if(!f.taunt)a.set(f.block?'block':'stand','a',.25);f.sta=clamp(f.sta+(f.block?9:5)*dt*(.6+f.st.sta*.07),0,100)}this.keep();this.faceUp(clamp(dt*7,0,1))}
 tryLock(i,d){const f=this.f[i],g=this.f[1-i];if(d>1.35){f.lock=.35;return}if(g.block&&Math.random()<.6){f.lock=.9;f.use(5);this.say('SLIPPED',.7);Snd.grab();return}this.lockUp(i,'clinch',.35);Snd.grab();this.goPos('clinch',.35);this.bF().lock=.25}
 tryShoot(i,d){const f=this.f[i],g=this.f[1-i];if(d>1.9){f.lock=.4;return}this.lockUp(i,'dlShoot',.32);this.pos='clinch';this.attempt(i,{n:'Double leg',k:'seq',seq:'dl',shot:1,c:g.block?.35:.04})}
 // ---- main tick
 update(rdt,h){this.time+=rdt;const dt=rdt*this.slow;this.t+=rdt;this.cool-=dt;this.shake=Math.max(0,this.shake-rdt*2.4);this.R.flash=Math.max(0,this.R.flash-rdt*1.6);if(this.msg&&(this.msg.t-=rdt)<=0)this.msg=null;
  for(const f of this.f){f.a.sweat=lerp(f.a.sweat,.25+(100-f.sta)*.004+Math.min(.4,this.clock*.003),dt*.3);if(this.state!=='sub'){f.a.red=lerp(f.a.red,(100-f.sta)*.003,dt*.6);f.a.shake=lerp(f.a.shake,this.state==='hold'?.35:.0,dt*3)}}
  if(this.yawT!==undefined){let d=(this.yawT-this.yaw)%(2*Math.PI);if(d>Math.PI)d-=2*Math.PI;if(d<-Math.PI)d+=2*Math.PI;this.yaw+=d*clamp(dt*7,0,1);if(Math.abs(d)<.02)this.yawT=undefined;if(this.state==='seq')for(const f of this.f)f.a.yaw=this.yaw}
  const live=['free','hold','att','seq','sub','cm'].includes(this.state);if(live){this.clock+=dt;if(!this.sub)this.hype=lerp(this.hype,.22,dt*.12);if(this.clock>480&&this.state!=='seq'&&this.state!=='sub'&&this.state!=='cm')return this.decide()}
  if(this.state==='intro'){if(this.ent&&(this.t>5||Object.keys(h.hit||{}).length&&this.t>.25)){this.ent=0;this.t=.6;for(const f of this.f)f.a.set('stand','a',.45)}if(!this.ent&&this.t>1.7){this.state='free';Snd.bell();this.say('WRESTLE',.9);this.cool=.4}}
  else if(this.state==='free')this.freeTick(dt,h);
  else if(this.state==='hold'){for(let i=0;i<2;i++){const f=this.f[i];f.lock-=dt;f.sta=clamp(f.sta+(i===this.top?3.6:3)*dt*(.6+f.st.sta*.07),0,100);if(f.cpu){if(!(this.o.tut0))this.ai(i,dt)}else if(this.cool<=0&&f.lock<=0)if(this.gm)this.grapTick(i,h);else{const A=this.actions(i);for(const k in A)if(h.hit[k]&&A[k].k==='menu'){this.gm={at:this.gAt||0};Snd.ui();break}else if(h.hit[k]&&f.sta>5){this.attempt(i,A[k]);break}else if(h.hit[k]){this.say('TOO TIRED',.6);Snd.bad();f.lock=.5;break}}if(this.state!=='hold')break}
   if(this.state==='hold'&&!this.f[this.top].cpu&&!this.gm&&(h.x||h.y)){const y=this.camA;this.po=V.add(this.po,V.mul([Math.cos(y)*h.x+Math.sin(y)*h.y,0,-Math.sin(y)*h.x+Math.cos(y)*h.y],.22*dt));this.clampPo();for(const f of this.f)f.a.o=this.po}}
  else if(this.state==='att'){const a=this.att,g=this.f[1-a.i];a.t+=dt;if(!g.cpu){for(const k of['A','B','X','Y'])if(h.hit[k]){if(k===a.btn)this.resolve(false,a.t<a.win*.45);else{Snd.bad();this.resolve(true)}return}}else if(a.t>a.cpuAt){this.resolve(false);return}if(a.t>=a.win)this.resolve(true)}
  else if(this.state==='seq'){const q=this.seq;q.el+=dt;if(q.hit&&q.el>=q.hit*.8){this.impact(q.s.keys[q.k][2],q.s,q.i);q.hit=0}if(q.el>=q.t)this.nextKey()}
  else if(this.state==='cm')this.cmTick(dt);
  else if(this.state==='sub')this.subTick(dt,h);
  else if(this.state==='hum')this.humTick(dt);
  else if(this.state==='tap'){if(this.sub){this.f[1-this.win].a.shake=1.2}this.slow=this.t<1.35?.30:Math.min(1,.30+(this.t-1.35)*1.4);if(this.t>2.7){if(this.f[this.win].falls>=this.need){if(this.cm&&this.cm.H&&this.cm.i===this.win)this.startHum();else this.finish()}else{this.endSub();for(const f of this.f){f.sta=Math.max(f.sta,75);f.breaks=Math.max(f.breaks,1);f.lock=0}this.setFree(1.9);this.state='intro';this.t=.3;this.say('FALL '+(this.f[0].falls+this.f[1].falls+1),1.3)}}}
  this.moods();this.marks(dt);this.focus(rdt);Snd.crowd(this.hype);this.camera(rdt,h)}
 // what each face should show right now
 moods(){const st=this.state,b=this.sub;this.f.forEach((f,i)=>{let m=['fight',.55];if(st==='sub'&&b){const t=clamp((b.at+b.p)/b.n,0,1);m=i===b.i?['press',.45+t*.55]:['hurt',.35+t*.65]}else if(st==='tap')m=i===this.win?['press',1]:['tap',1];else if(st==='hum')m=i===this.win?['smirk',1]:['lose',1];else if(st==='end')m=i===this.win?['win',1]:['lose',1];else if(st==='cm'&&this.cm)m=i===this.cm.i?['press',.8]:['hurt',.55];else if(st==='hold')m=i===this.top?['press',.45]:['hurt',.30];else if(f.sta<35)m=['hurt',.30];f.a.mood=m})}
 /* Close shots during a hold: when it tightens, when it is about to end, and now and then in between. The best of many angles is used,
    so no arm or leg is in the way. Moving the camera by hand stops them for a while */
 shot(kind,d){const i=this.sub?this.sub.i:this.win,a=this.f[i].a,v=this.f[1-i].a,who=kind==='hold'?v:kind==='grip'?a:v,W=[a,v],low=Math.min(V.dist(a.rig.w[4],v.rig.w[0]),V.dist(v.rig.w[4],a.rig.w[0]))<.5,face=kind!=='part',part=this.sub?this.sub.s.part:'head',at=()=>face?who.rig.pt(4,[0,.08,.03]):part==='legs'?V.lerp(v.rig.w[12],v.rig.w[15],.5):part==='arms'?V.lerp(v.rig.w[6],v.rig.w[9],.5):V.lerp(v.rig.w[0],v.rig.w[2],.5),t=at(),C=W.flatMap(f=>Solid.caps(f.rig).map(c=>({...c,own:f===who}))),fw=Q.rot(who.rig.q[4],[0,0,1]),bk=Q.rot(a.rig.q[0],[0,0,-1]),r=face?1.3:1.7;let b=null;if(kind==='grip'&&low)return false;
  for(let q=0;q<20;q++)for(const p of[.10,.32,.62,.95]){const y=q/20*2*Math.PI,c=Math.cos(p),dir=[Math.sin(y)*c,Math.sin(p),Math.cos(y)*c],e=V.mad(t,dir,r);if(e[1]<.22||Math.abs(e[0])>2.75||Math.abs(e[2])>2.75)continue;let s=face?V.dot(fw,dir)*1.5:0;if(V.dist(e,a.rig.w[0])<r+.1)s-=3*Math.max(0,V.dot(bk,dir)-.1);s-=Math.abs(p-.35)*.5+Math.abs(wrap(y-this.camY))*.10;const e0=V.mad(t,dir,face?.06:.17);for(const c of C){if(face&&c.own&&(c.k==='h'||c.k==='n'))continue;const[u,w,x]=Solid.seg(e0,e,c.p,c.q),g=V.len(x)-lerp(c.a,c.b,w);if(g<.02)s-=(face?1.6:1.1)*clamp((.02-g)/.05,0,1)}if(!b||s>b.s)b={s,y,p}}
  if(!b||b.s<(face?.8:-.8))return false;this.sh={t:0,d,at,y:b.y,p:b.p,r,w:Math.random()<.5?-1:1};this.camY=b.y;this.camP=b.p;this.camR=r;this.camT=t;this.camOff=0;return true}
 camera(dt,h){if(!dt&&this.cam){this.lens();return}const[A,D]=this.f.map(f=>f.a),m=V.lerp(V.lerp(A.rig.w[0],A.rig.w[2],.5),V.lerp(D.rig.w[0],D.rig.w[2],.5),.5),k=clamp(dt*3,0,1);let y,r,p,f;const st=this.state;
  if(this.ent&&st==='intro'){const q=this.t<2.4?1:0,w=this.f[q].a,u=q?this.t/2.4:(this.t-2.4)/2.6,g=w.rig.w;y=w.yaw+(q?1:-1)*lerp(.62,.20,smooth(u));r=lerp(2.35,1.75,u);p=lerp(-.02,.10,u);m[0]=g[2][0];m[1]=lerp(g[0][1]*.9,g[4][1]-.06,smooth(u*1.15));m[2]=g[2][2];if(this.entQ!==q){this.entQ=q;this.camY=y;this.camP=p;this.camR=r;this.camT=[...m];this.say(this.f[q].def.name.toUpperCase(),2,q?'r':'b')}}
  else if(st==='end'){const w=this.f[this.win].a,e=Math.min(1,this.t/3);const l=this.f[1-this.win].a.rig.w[0],al=Math.atan2(l[0]-w.rig.w[0][0],l[2]-w.rig.w[0][2]);y=w.yaw+Math.sin(this.time*.25)*.45+.25;{/* the one who tapped never blocks the view of the winner */const d=wrap(y-al);if(Math.abs(d)<.85)y=al+(d<0?-.85:.85)}r=lerp(3.3,2.45,smooth(e));p=lerp(.02,.08,e);m[0]=w.rig.w[2][0];m[1]=1.25;m[2]=w.rig.w[2][2]}
  else if(st==='free'||st==='intro'){const b=Math.atan2(D.o[0]-A.o[0],D.o[2]-A.o[2]);y=b-Math.PI/2;r=4.5+V.dist(A.o,D.o)*.5;p=.2;m[1]=.95}
  else{const n=this.sub?this.sub.k:this.pos;const o=this.sub?this.sub.s.cam:st==='seq'?1.35:CAMY[n]||1.3;y=this.yaw+o;const g=(['clinch','rear','guillotine','octopus'].includes(n)&&!(this.sub&&this.sub.G[this.sub.at].land));if(st==='seq'){r=5.5;p=.16;m[1]=Math.max(.8,m[1]*.95)}else if(g){r=4.1;p=.17;m[1]=.98}else{r=this.sub?3.2:3.7;p=this.sub?.36:.42;m[1]=.42}if(this.cm){const y1=clamp((A.rig.w[2][1]+D.rig.w[2][1])/2,.3,1.05);r=lerp(3.1,4,smooth((y1-.4)/.5));p=lerp(.38,.16,smooth((y1-.4)/.5));m[1]=y1*.95}if(n==='armbar'){r=2.55;p=.4;m[1]=.36}if(n==='triangle'){r=2.75;p=.48;m[1]=.16}if(n==='scissor'){const fl=this.sub.G[this.sub.at].flat;r=fl?3:2.85;p=fl?.4:.3;m[1]=fl?.2:.42}if(n==='octopus'){r=4;p=.13;m[1]=.96}if(n==='sidescissor'){r=2.75;p=.42;m[1]=.3}if(n==='guillotine'&&!g){r=3.1;p=.28;m[1]=.45}if(n==='revscissor'){r=2.9;p=.34;m[1]=.26}if(n==='smother'){const up=this.sub.G[this.sub.at].flat;r=2.7;p=up?.36:.44;m[1]=up?.32:.16}if(n==='crab'){r=4.1;p=.26;m[1]=.72}if(this.sub)y+=Math.sin(this.time*.3)*.28}
  const b=this.sub,asp=this.R.W/this.R.H,z=asp<1.2?lerp(1.55,1,clamp((asp-.45)/.75,0,1)):1;if(this.look(dt,h,m,r*z,b))return;
  if(Save.d.opt.cam||!(b&&st==='sub'||st==='tap')){this.sh=null;this.shT=2.5;this.shA=b?b.at:0}
  else{if(st==='sub'){r*=1-.17*clamp((b.at+b.p)/b.n,0,1);f=.66}
   if(this.sh){const s=this.sh;s.t+=dt;if(s.t>s.d){this.sh=null;this.shT=6+Math.random()*3}else{this.camY=s.y+=s.w*dt*.07;this.camP=s.p;this.camR=s.r=s.r*(1-dt*.045);this.camT=V.lerp(this.camT,s.at(),clamp(dt*6,0,1));this.lens(h,dt);return}}
   else{this.shT-=dt;const up=b&&st==='sub'&&b.at>this.shA&&b.t>.0&&!(b.ent>.05);if(st==='tap'&&!this.shE){this.shE=true;this.shot('hold',1.6)}else if(up){this.shA=b.at;this.shot('hold',2.3)||this.shot('grip',2)||this.shot('part',2)}else if(this.shT<=0&&st==='sub'&&!(b.ent>.05)){this.shN=(this.shN||0)+1;if(!this.shot(['grip','part','hold'][this.shN%3],2.2))this.shT=2}else if(b&&b.at<this.shA)this.shA=b.at}}
  if(st!=='tap')this.shE=false;
  if(st!=='sub'&&st!=='end'&&st!=='seq'&&st!=='cm'){let d0=Math.abs(wrap(y-this.camY)),d1=Math.abs(wrap(y+Math.PI-this.camY));if(['free','clinch'].includes(st==='free'?'free':this.pos)&&d1<d0)y+=Math.PI}
  this.camY+=wrap(y-this.camY)*clamp(dt*1.9,0,1);this.camR=lerp(this.camR,r*z,k);this.camP=lerp(this.camP,p,k);this.camT=V.lerp(this.camT,m,clamp(dt*4,0,1));
  this.lens(h,dt)}
 // background blur for entrances and finishes. 0 = off
 focus(dt){const st=this.state,on=this.fc?0:st==='tap'?1:this.ent&&st==='intro'?.9:st==='end'?.7:0;this.dof=lerp(this.dof||0,on,clamp(dt*(on?5:3),0,1));if(this.dof<.02)this.dof=0}
 // skin that has been squeezed or hit turns red and stays marked for the rest of the match. One value per bone
 marks(dt){this.mk=(this.mk||0)+dt;if(this.mk<.1)return;const t=this.mk,hold=this.state==='sub'||this.state==='cm';this.mk=0;for(const f of this.f)if(!f.a.wr)f.a.wr=new Float32Array(36);const[A,D]=this.f.map(f=>f.a);if(!A.caps||!D.caps||V.dist(A.rig.w[0],D.rig.w[0])>2.2)return;
  const bone=c=>c.l?LIMB[c.l][c.n]:{p:0,w:1,r:2,n:3,h:4}[c.k];for(let i=0;i<A.caps.length;i++)for(let j=0;j<D.caps.length;j++){const g=Solid.gap(A.caps[i],D.caps[j]);if(g>.008)continue;const k=t*(hold?.012:.004)*clamp(1-g*28,.4,2);for(const[f,c]of[[A,A.caps[i]],[D,D.caps[j]]]){const b=bone(c),mx=b===4?.6:1;f.wr[b]=Math.min(mx,f.wr[b]+k*(1-f.wr[b]*.6))}}this.bruise()}
 bruise(){for(const f of this.f){const w=f.a.wr;if(!w)continue;for(const[h,a,b]of[[19,11,12],[20,14,15],[21,5,6],[22,8,9],[23,0,11],[24,0,14],[25,7,7],[26,10,10],[27,12,13],[28,15,16],[29,6,6],[30,9,9],[31,6,6],[32,9,9]])w[h]=(w[a]+w[b])/2}}
 hitMark(i,part,k){const w=this.f[i].a.wr;if(!w)return;const B={head:[4,3],arms:[6,9,5,8],body:[1,2,0],legs:[11,12,14,15]}[part]||[];B.forEach((b,j)=>w[b]=Math.min(b===4?.6:1,w[b]+k*(j<2?1:.6)));this.bruise()}
 // the player's own camera: all the way round, up and down, three zoom steps. Five seconds after the last touch it glides back to the set angles
 look(dt,h,m,r,b){const cx=h.cx||0,cy=h.cy||0,dg=h.drag,z=h.hit&&h.hit.R3;if(dg)h.drag=null;let c=this.fc;
  const hd=!!this.sub&&(this.state==='sub'||this.state==='tap'||this.state==='hum');this.zoomH(dt,h,hd,dg);
  if((Math.hypot(cx,cy)>.15||dg&&(!hd||Math.hypot(dg[0],dg[1])>1e-3)||z)&&this.state!=='intro'){if(!c)c=this.fc={y:this.camA,p:this.camP,z:1,vy:0,vp:0};c.i=0;this.sh=null}
  if(!c)return false;c.i+=dt;const u=clamp(dt*11,0,1);c.vy=lerp(c.vy,cx*2.7,u);c.vp=lerp(c.vp,cy*1.7,u);if(z)c.z=c.z===1?.68:c.z<1?1.35:1;if(dg){c.y-=dg[0]*.008;c.p+=dg[1]*.006;if(!hd)c.z=clamp(c.z*dg[2],.45,1.6)}
  c.y+=c.vy*dt;c.p=clamp(c.p+c.vp*dt,.04,1.35);this.camY=c.y;this.camP=lerp(this.camP,c.p,clamp(dt*16,0,1));this.camR=lerp(this.camR,r*c.z,clamp(dt*6,0,1));this.camT=V.lerp(this.camT,m,clamp(dt*5,0,1));
  if(c.i>5){this.fc=null;this.shT=2.5;this.shA=b?b.at:0;this.camY=wrap(this.camY)}this.lens();return true}
 /* zoom while a hold is on: hold a trigger, or pinch. The angles stay automatic, and the zoom stays where you left it until the hold is over */
 zoomH(dt,h,hd,dg){const H=h.held||{},w=hd?(H.ZL?1:0)-(H.ZR?1:0):0;this.zv=lerp(this.zv||0,w,clamp(dt*9,0,1));let z=this.zm||1;if(hd){z*=Math.exp(this.zv*dt*1.15);if(dg)z*=dg[2];z=clamp(z,.3,2.1)}else z=lerp(z,1,clamp(dt*2.2,0,1));if(Math.abs(z-1)<.004&&!w)z=1;this.zm=z;if(z!==1&&hd){this.sh=null;this.shT=2}}
 lens(){this.camA=this.camY+this.camOff;const s=this.shake*.05,t=V.add(this.camT,[Math.sin(this.time*71)*s,Math.sin(this.time*83)*s,Math.sin(this.time*67)*s]),c=Math.cos(this.camP),zm=this.zm||1,D=zm===1?this.camR:clamp(this.camR*zm,Math.min(this.camR,.8),Math.max(this.camR,7));this.cam={e:[t[0]+Math.sin(this.camA)*c*D,t[1]+Math.sin(this.camP)*D,t[2]+Math.cos(this.camA)*c*D],t,fov:.66}}
}
const wrap=d=>{d%=2*Math.PI;return d>Math.PI?d-2*Math.PI:d<-Math.PI?d+2*Math.PI:d};
