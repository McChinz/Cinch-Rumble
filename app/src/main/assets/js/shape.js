'use strict';
/* Body sliders for Mila. The finished mesh is reshaped in its resting pose, so it is instant and whatever she wears stretches with her.
   Every slider runs from -25 to 25 with 0 as her own body. */
const SLIDE=[['thigh','Thigh size',.66,1.50],['thw','Thigh width',-.22,.30,,1],['thd','Thigh depth',-.22,.26,,1],['tmu','Thigh muscle',-1,1,,1],['hip','Hip width',-1,1,,1],['rear','Rear size',-1,1,,1],['rht','Rear height',-1,1,,1],['rwd','Rear width',-1,1,,1],['calf','Calf size',.72,1.45],['caw','Calf width',-.18,.20,,1],['cad','Calf depth',-.22,.26,,1],['cmu','Calf muscle',-1,1,,1],['foot','Foot size',.6,2.1],
 ['waist','Waist size',-1,1,,1],['wht','Waist height',-1,1,,1],['tum','Stomach tone',-1,1,,1],['bust','Bust size',.62,1.80,,1.17],['buw','Bust width',-.34,.55,,1],['bud','Bust depth',-.38,.65,,1],['bht','Bust height',-1,1,,1],['bgp','Bust spacing',-1,1,,1],['bfl','Bust fullness',-1,1,,1],['chest','Chest size',.76,1.7],['shl','Shoulders',-1,1,,1],['arm','Arm size',-1,1,,1],['amu','Arm muscle',-1,1,,1],['hand','Hand size',.5,2.5],['mus','Muscle',0,1.25,0,1],['oth','Classic shape',0,1,0,1],['ocf','Classic shape',0,1,0,1]];
const Shape={v(){const b=Save.d.body||(Save.d.body={});if('leg'in b){b.thigh=b.calf=b.leg;delete b.leg}
  // saves from when the sliders went to 10: same body, finer steps
  if(!b.u){for(const id of[...SLIDE.map(s=>s[0]),'jb','jr','jt'])if(b[id])b[id]=clamp(Math.round(b[id]*2.5),-25,25);b.u=25}return b},
 // slider values as factors. The rear is an amount instead: 0 is unchanged
 k(v=this.v()){const o={};for(const[id,,lo,hi,,z]of SLIDE){const x=clamp(+v[id]||0,-25,25)/25,m=z===1?0:z||1;o[id]=x>=0?m+x*(hi-m):m+x*(m-lo)}
  // most sliders blend toward a figure that was sculpted for that end of the track (models.js, shapes)
  o.act=this.grids(v);return o},
 G:null,grids(v){const M=MODEL&&MODEL.f.shapes;if(!M)return[];if(!this.G){this.G={};for(const id in M.c)this.G[id]=M.c[id].map(g=>({lo:g.lo,n:g.n,s:g.s/32767,d:new Int16Array(Skin.bytes(g.d))}))}const L=[];for(const id in this.G){const x=clamp(+v[id]||0,-25,25)/25;if(x)L.push([this.G[id][x>0?0:1],Math.abs(x),id])}return L},
 D:[0,0,0],
 // how far the point (ax, y, z) on her left side moves, added up over every slider that is not at its middle
 drift(ax,y,z,L){const D=this.D;D[0]=D[1]=D[2]=0;for(let q=0;q<L.length;q++){const g=L[q][0],n=g.n,a=(ax-g.lo[0])*80,b=(y-g.lo[1])*80,c=(z-g.lo[2])*80;if(a<0||b<0||c<0||a>=n[0]-1||b>=n[1]-1||c>=n[2]-1)continue;const i=a|0,j=b|0,k=c|0,u=a-i,v=b-j,w=c-k,d=g.d,s=g.s*L[q][1],o=((i*n[1]+j)*n[2]+k)*3,X=n[1]*n[2]*3,Y=n[2]*3,p=(1-u)*(1-v),r=(1-u)*v,t=u*(1-v),e=u*v;for(let m=0;m<3;m++){const h=o+m;D[m]+=s*((d[h]*p+d[h+Y]*r+d[h+X]*t+d[h+X+Y]*e)*(1-w)+(d[h+3]*p+d[h+Y+3]*r+d[h+X+3]*t+d[h+X+Y+3]*e)*w)}}return D},
 plain:k=>!k.act.length&&SLIDE.every(([id,,,,,z])=>Math.abs(k[id]-(z?0:1))<1e-4),
 out:[0,0,0],
 // moves one point of the resting body. m = which part of the mesh it belongs to
 warp(x,y,z,m,k,J){const O=this.out,sg=x<0?-1:1,ax=x*sg,e=ARMD,S=J[5],W=J[7];let X=ax,Y=y,Z=z;const M=k.mus||0;const at=(ax-S[0])*e[0]+(y-S[1])*e[1],dx=(k.chest-1)*.10;
  const A=k.act&&k.act.length?this.drift(ax,y,z,k.act):null;
  if(m===2){const u=ax-W[0],v=y-W[1],w=z-W[2];X=W[0]+u*k.hand+dx;Y=W[1]+v*k.hand;Z=W[2]+w*k.hand;if(A){X+=A[0];Y+=A[1];Z+=A[2]}O[0]=X*sg;O[1]=Y;O[2]=Z;return}
  // arms: thicker around their own line, from the shoulder to the wrist
  if(A){X+=A[0];Y+=A[1];Z+=A[2]}
  if(M){const px=ax-S[0]-at*e[0],py=y-S[1]-at*e[1],pz=z-S[2],r=Math.sqrt(px*px+py*py+pz*pz),w=M*this.armMus(at,pz/(r||1),(px*.692+py*.722)/(r||1))*(1-smooth((r-.062)/.03))/Math.max(r,.012);X+=px*w;Y+=py*w;Z+=pz*w}
  // ribcage and shoulders
  const arm=smooth((ax-.20)/.05),up=smooth((y-1.17)/.16);X+=dx*Math.max(arm,up*smooth(ax/.15));
  const body=1-smooth((ax-.14)/.06);Z+=(z+.01)*(k.chest-1)*.75*smooth((y-1.16)/.12)*(1-smooth((y-1.40)/.09))*body;
  // bust: grows out from the ribs
  if(z>-.02&&y>1.15&&y<1.47){const u=ax-.056,v=y-1.312,w=z-.012,q=(u*u+v*v)/.0072,G=Math.exp(-q*q*.55)*smooth((z-.005)/.05),g=k.bust-1,gx=(g+k.buw)*G,gy=(g+k.buw*.45+k.bud*.15)*G;X+=u*gx*.72*(u<0?smooth(ax/.045):1);Y+=(v-.012*g)*gy*.72;Z+=w*(g+k.bud)*G}
  // muscle on the trunk and legs
  if(M&&ax<.24&&y<1.47){if(y>1.03&&y<1.27&&z>.02){const q=(y-1.045)/.0615,c=Math.pow(Math.abs(Math.sin(q*Math.PI)),.7);Z+=M*.0078*smooth(ax/.010)*(1-smooth((ax-.042)/.016))*(.35+.65*c)*smooth((1.255-y)/.03)*smooth((z-.02)/.03)}
   X+=M*(1-smooth((ax-.142)/.035))*(.013*Math.exp(-Math.pow((y-1.33)/.075,2))*smooth((ax-.07)/.05)*(1-smooth((z-.02)/.05))+.004*Math.exp(-Math.pow((y-1.10)/.05,2))*smooth((ax-.06)/.03));
   if(y<.95){const f=smooth(z/.04),b=smooth(-z/.03),G=(v,c,s)=>Math.exp(-((v-c)/s)*((v-c)/s));Z+=M*f*(.013*G(y,.73,.10)*G(ax,.108,.055)+.009*G(y,.585,.032)*(G(ax,.084,.020)+.8*G(ax,.136,.020)));X+=M*.010*G(y,.75,.11)*smooth((ax-.11)/.05);Z-=M*b*(.009*G(y,.68,.09)+.014*G(y,.385,.05)*(G(ax,.092,.020)+G(ax,.132,.020)));X+=M*(ax-.112)*.16*G(y,.385,.055)}}
  // feet and shoes: longer and wider on the same heel, with a deeper toe
  if(y<.17&&ax<.3){const w=(k.foot-1)*(1-smooth((y-.045)/.11));X+=(ax-.112)*w*.92;Z+=(z+.028)*w;Y+=(y-k.fl)*w*.42*smooth((z-.01)/.07)}
  O[0]=X*sg;O[1]=Y;O[2]=Z},
 // biceps, triceps, shoulder cap and forearm, as height above the plain arm. f = towards the front, o = towards the outside
 armMus(a,f,o){const G=(c,s)=>Math.exp(-((a-c)/s)*((a-c)/s)),p=v=>v>0?v:0;return 1.3*(.0125*G(.165,.050)*Math.pow(p(f),1.3)+.0120*G(.130,.058)*Math.pow(p(-f),1.2)+.0130*G(.045,.045)*(.35+.65*p(o))+.0085*G(.335,.050)*(.55+.45*p(o))+.0025*smooth(a/.05)*(1-smooth((a-.40)/.08)))},
 // new points, normals, joints and skirt for a finished body
 // how far the clothes painted on the skin stand off it. Loose ones hang in folds
 fab(x,y,z,o,J){const K=o.kit,ax=Math.abs(x),S=J[5],e=ARMD,at=(ax-S[0])*e[0]+(y-S[1])*e[1],px=ax-S[0]-at*e[0],py=y-S[1]-at*e[1],pa=Math.hypot(px,py,z-S[2]),arm=ax>.235&&y>.95||ax>.155&&pa<.06&&at>0,T=K.top,a=Math.atan2(z,x),band=(v,lo,hi,s=.008)=>smooth((v-lo)/s)*(1-smooth((v-hi+s)/s));let t=0;
  if(arm){if(T===4||T===5||T===26){const s=T===4?.105:.468,b=(10-K.tt)/10+(T===26?.10:0);t+=(.0022+b*((T===26?.015:.009)*smooth(at/.07)*(T===5?1-.55*smooth((at-.40)/.05):1)+.0035*Math.sin(at*95+a*2)*smooth(at/.08)))*(1-smooth((at-s+.006)/.006))}if(T===29){const b=.62+.38*(10-K.tt)/10;t+=.0020*(1-smooth((at-.158)/.012))+b*smooth((at+.004)/.045)*(1-smooth((at-.116)/.020))*(.013+.011*smooth(at/.09)+.0017*Math.sin(a*13)*smooth((at-.05)/.05)+.0012*Math.sin(a*9+2)*(1-smooth((at-.02)/.04)))}if(T===19||T===20||T===25)t+=.0009*(1-smooth((at-.460)/.006));if(K.glove===2)t+=.0014*smooth((at-.172)/.006);return t}
  if(ax<.24&&y<1.05){const sk=isSkirt(K),h=botHem(K),b=(10-K.bt)/10;if(sk)t-=.006*smooth((y-h+.012)/.10)*(1-smooth((y-.995)/.045));
   else{const boot=SHOES[K.shoe].top||0,inn=.35+.65*smooth((ax-.055)/.06),lg=isPants(K),low=isLow(K);if(low)t+=K.bot===17?.0013*band(y,.86,1.10):.0014*band(y,.84,K.bot===5||K.bot===13?.985:K.bot===6?1.07:K.bot===16?1.041:.998);else{t+=(K.bot===3?.0046:.0016)*band(y,h,1.041);
    let q=b*inn*smooth((1.0-y)/.14)*smooth((y-h)/.008);if(lg&&K.bot!==10)q*=(1-.80*smooth((h+.08-y)/.06))*(boot>.12?smooth((y-boot-.01)/.06):1);const wv=[2,4,9,14].includes(K.bot)?0:1;t+=q*((lg?.030:.026)+.0034*wv*Math.sin(y*41+a*3+Math.sin(y*17+a)*1.6)*smooth((.93-y)/.1)+.0026*wv*Math.sin(y*73-a*5+x*30));if(K.bot===3)t+=.0040*Math.exp(-Math.pow((y-h)/.022,2))*smooth((y-h)/.004);if(K.bot===15)t+=.0040*band(y,h,1.041,.006)+.0040*Math.exp(-Math.pow((y-1.022)/.016,2))-.0030*band(y,h,h+.030);if(K.bot===10)t+=smooth((y-h)/.010)*(.040+.030*b)*Math.pow(smooth((.46-y)/.33),1.3)*(.5+.5*inn)*(1+.10*Math.sin(a*7))}}
   if(K.waist===1)t+=.005*band(y,1.0,1.055);if(K.waist===2&&sk)t+=.0012*band(y,.984,1.034);
   if(K.sock===7)t+=(.0085+.0035*Math.sin(y*150+Math.sin(a*2)*1.5)+.002*Math.sin(a*9))*band(y,.140,.470,.012);else if(K.sock===9)t+=.0021*(1-smooth((y-.140)/.005))+(.0095+.0040*Math.sin(a*22))*Math.exp(-Math.pow((y-.143)/.0085,2));else if(K.sock===11)t+=(.0050+.0042*Math.sin(y*118+Math.sin(a*2+1)*1.2)+.0015*Math.sin(a*7))*band(y,.130,.330,.012);else if(K.sock===13)t+=(.0085*smooth((z+.030)/.030)+.0022)*band(y,.425,.585,.010);else if(K.sock===12)t+=.0018*band(y,.170,.445,.004);else if(K.sock===14||K.sock===15&&x>0)t+=(K.sm<4?.0018:.0008)*(1-smooth((y-.741)/.005));else if(K.sock&&K.sock<6)t+=(K.sm<4?.0021:.0008)*(1-smooth((y-SOCKY[K.sock]+.004)/.005))}
  if(y>.99&&ax<.2){const h=topHem(K),b=T>14&&![20,24,26].includes(T)?0:(10-K.tt)/10;if(T===0)t-=.0050*smooth((y-1.17)/.03)*(1-smooth((y-1.42)/.03));
   else if(T===1)t+=.0022*band(y,1.222,1.43);else if(T===9||T===10||T===11)t+=.0013*band(y,h-.004,1.40);else if(T===3)t+=(y>1.24&&y<1.40&&z>.02?.0014:.0008)*band(y,1.243,1.45);else if(T===8)t+=.0030*band(y,h,1.385);else if(isSuit(K))t+=.0015*smooth((y-.985)/.02)*(1-smooth((y-1.452)/.01));else if(T===27||T===28)t+=.0018*band(y,h,1.40);else if(T===21||T===22||T===23)t+=.0016*band(y,h,T===21?1.43:1.40)+(T===21?0:.0016*band(y,h,h+.016,.004));else if(T===20)t+=.0014*band(y,h,1.52)+b*band(y,h,1.42,.012)*.016*(.35+.65*smooth((1.36-y)/.08))*(1+.20*Math.sin(a*5+y*24));else if(T===25)t+=.0010*band(y,h,1.46);else if(T===29)t+=.0028*band(y,h,1.47)+(.55+.45*(10-K.tt)/10)*band(y,h+.032,1.44,.012)*(.020*(.30+.70*smooth((1.33-y)/.09)+.65*smooth((1.27-y)/.07))+.0016*Math.sin(a*17)*(1-smooth((y-h-.05)/.05)));
   else t+=(T===2?.0010:.0022)*band(y,h,1.46)+b*band(y,h,1.44,.012)*(T===2?.010:.020)*(.35+.65*smooth((1.36-y)/.08))*(1+.20*Math.sin(a*5+y*24)+.10*Math.sin(y*60-a*4))}
  return t},
 // normals of the moved skin: her own, turned by as much as the surface under them turned
 skinN(b,k,P,w){const B=b.p,M=b.m,n=M.length,O=this.out,I=b.i;if(!b.wid){const g=new Map(),id=b.wid=new Int32Array(n).fill(-1);for(let i=0;i<n;i++){if(M[i])continue;const a=i*3,q=Math.round(B[a]*5e4)*4e9+Math.round(B[a+1]*5e4)*1e5+Math.round(B[a+2]*5e4),v=g.get(q);if(v===undefined){g.set(q,i);id[i]=i}else id[i]=v}const T=[];for(let t=0;t<I.length;t+=3)if(!M[I[t]])T.push(id[I[t]],id[I[t+1]],id[I[t+2]]);b.wt=new Int32Array(T);b.rn=this.avg(b,null)}
  const N=new Float32Array(n*3),id=b.wid,plain=this.plain(k);for(let i=0;i<n;i++){if(M[i])continue;const a=i*3;if(id[i]!==i){const c=id[i]*3;P[a]=P[c];P[a+1]=P[c+1];P[a+2]=P[c+2];continue}if(plain)continue;w(B[a],B[a+1],B[a+2],0);P[a]=O[0]-B[a];P[a+1]=O[1]-B[a+1];P[a+2]=O[2]-B[a+2]}
  const A=plain?b.rn:this.avg(b,P),R=b.rn;for(let i=0;i<n;i++){if(M[i])continue;const a=i*3,c=id[i]*3,x=b.n[a]+A[c]-R[c],y=b.n[a+1]+A[c+1]-R[c+1],z=b.n[a+2]+A[c+2]-R[c+2],l=Math.sqrt(x*x+y*y+z*z)||1;N[a]=x/l;N[a+1]=y/l;N[a+2]=z/l}return N},
 avg(b,P){const B=b.p,T=b.wt,N=new Float32Array(B.length),g=(i,j)=>B[i*3+j]+(P?P[i*3+j]:0);for(let t=0;t<T.length;t+=3){const a=T[t],c=T[t+1],e=T[t+2],ax=g(a,0),ay=g(a,1),az=g(a,2),ux=g(c,0)-ax,uy=g(c,1)-ay,uz=g(c,2)-az,vx=g(e,0)-ax,vy=g(e,1)-ay,vz=g(e,2)-az,x=uy*vz-uz*vy,y=uz*vx-ux*vz,z=ux*vy-uy*vx;for(const q of[a,c,e]){N[q*3]+=x;N[q*3+1]+=y;N[q*3+2]+=z}}for(let i=0;i<N.length;i+=3){const l=Math.hypot(N[i],N[i+1],N[i+2])||1;N[i]/=l;N[i+1]/=l;N[i+2]/=l}return N},
 // the face sliders: every point of the head, the lashes, the brows and the eyes moves with them
 face(b,P,N){const F=b.skn.face,s=Save.d.face&&Save.d.face.s||{},L=F?F.k.map((id,i)=>[i*2+(s[id]<0?1:0),Math.abs(s[id]||0)/25]).filter(x=>x[1]):[];b.eye=null;if(!L.length)return false;const n=b.m.length,E=b.skn.eyes[0],e=[0,0,0,0];for(const[c,v]of L)for(let j=0;j<4;j++)e[j]+=F.eye[c][j]*v;const ey=b.eye=[E[0]+e[0],E[1]+e[1],E[2]+e[2],E[3]+e[3]],q=ey[3]/E[3];
  for(let i=0;i<n;i++){const m=b.m[i],a=i*3;if(m===9){const g=b.p[a]<0?-1:1;P[a]=g*(ey[0]+(b.p[a]*g-E[0])*q)-b.p[a];P[a+1]=ey[1]+(b.p[a+1]-E[1])*q-b.p[a+1];P[a+2]=ey[2]+(b.p[a+2]-E[2])*q-b.p[a+2];continue}const r=b.mr[i]-1;if(r<0||m!==1&&m<10)continue;let x=0,y=0,z=0,u=0,v=0,w=0;for(const[c,k]of L){const o=(c*F.n+r)*3,d=F.d,f=F.s[c]/127*k;x+=d[o]*f;y+=d[o+1]*f;z+=d[o+2]*f;if(m===1){const h=(c*F.h+r)*3,t=k*2/127;u+=F.dn[h]*t;v+=F.dn[h+1]*t;w+=F.dn[h+2]*t}}P[a]=x;P[a+1]=y;P[a+2]=z;if(m===1){const X=b.n[a]+u,Y=b.n[a+1]+v,Z=b.n[a+2]+w,l=Math.hypot(X,Y,Z)||1;N[a]=X/l;N[a+1]=Y/l;N[a+2]=Z/l}}return true},
 body(b,k,look=MILA.look){k.fl=look.kit?look.fl:FLOOR;const K=look.kit;k.base=K?1:0;const loose=K&&(K.tt<10||K.bt<10||K.bot===3);const n=b.p.length/3,P=new Float32Array(n*3),N=new Float32Array(n*3),J=b.J,O=this.out,h=.005,y0=look.sk0||1.045,y1=look.sk1||.80,w=(x,y,z,m)=>this.warp(x,y,z,m,k,J);
  const FS=this.face(b,P,N),NM=this.skinN(b,k,P,w);
  for(let i=0;i<n;i++){const a=i*3,m=b.m[i],x=b.p[a],y=b.p[a+1],z=b.p[a+2],nx=b.n[a],ny=b.n[a+1],nz=b.n[a+2];if(m===1||m===3||m===4||m===5||m>8){if(m!==1||!FS){N[a]=nx;N[a+1]=ny;N[a+2]=nz}continue}
   let p,q,u;if(m===0){p=NM[a];q=NM[a+1];u=NM[a+2];const X=x+P[a],Z=z+P[a+2];if(b.skirt&&y>y1&&y<y0&&Math.abs(x)<.26&&Math.hypot(X,Z)>Math.hypot(x,z)){const f=1-.6*smooth((y-y1-.012)/.05)*(1-smooth((y-y0+.045)/.035));P[a]*=f;P[a+2]*=f}}else{
   w(x,y,z,m);const X=O[0],Y=O[1],Z=O[2];P[a]=X-x;P[a+1]=Y-y;P[a+2]=Z-z;w(x+h,y,z,m);const A=O[0]-X,B=O[1]-Y,C=O[2]-Z;w(x,y+h,z,m);const D=O[0]-X,E=O[1]-Y,F=O[2]-Z;w(x,y,z+h,m);const G=O[0]-X,H=O[1]-Y,I=O[2]-Z;
   const r=(E*I-F*H)*nx+(H*C-I*B)*ny+(B*F-C*E)*nz,s=(F*G-D*I)*nx+(I*A-G*C)*ny+(C*D-A*F)*nz,t=(D*H-E*G)*nx+(G*B-H*A)*ny+(A*E-B*D)*nz,l=Math.sqrt(r*r+s*s+t*t)||1;// hips hidden by a skirt grow less than the skirt over them, so they never show through it
   if(m===8&&K.top===15&&k.bust+k.bud>1)P[a+2]+=(k.bust+k.bud-1)*.070;
   p=r/l;q=s/l;u=t/l}if(K&&m===7&&K.tt!==3){const f=(3-K.tt)*(K.tt<3?.0055:.0006)*smooth((1.40-y)/.10);P[a]+=p*f;P[a+1]+=q*f*.3;P[a+2]+=u*f}
   if(K&&m===0){const f=this.fab(x,y,z,look,J);if(f){P[a]+=p*f;P[a+1]+=q*f;P[a+2]+=u*f}if(loose){const g=.003,gx=(this.fab(x+g,y,z,look,J)-f)/g,gy=(this.fab(x,y+g,z,look,J)-f)/g,gz=(this.fab(x,y,z+g,look,J)-f)/g,d=gx*nx+gy*ny+gz*nz,c=v=>clamp(v,-1.2,1.2);p-=c(gx-d*nx);q-=c(gy-d*ny);u-=c(gz-d*nz);const L=Math.sqrt(p*p+q*q+u*u)||1;p/=L;q/=L;u/=L}}
   N[a]=p;N[a+1]=q;N[a+2]=u}
  const dx=(k.chest-1)*.10,J2=J.map((v,i)=>[5,6,7,21,25,29,31].includes(i)?[v[0]+dx,v[1],v[2]]:[8,9,10,22,26,30,32].includes(i)?[v[0]-dx,v[1],v[2]]:[...v]);
  let sk=null;if(b.skirt){sk=[];for(let i=0;i<b.skirt.length;i+=3){w(b.skirt[i],b.skirt[i+1],b.skirt[i+2],5);sk.push(O[0],O[1],O[2])}
   // a skirt hangs from its widest point: no row may be narrower than the one above it
   for(let c=0;c<32;c++)for(let j=1;j<7;j++){const a=(j*32+c)*3,u=a-96,r0=Math.hypot(sk[u],sk[u+2])-(K&&(K.bot===1||K.bot===7)?.008:0),r1=Math.hypot(sk[a],sk[a+2]),q=Math.max(1,(r0+.002)/r1);sk[a]*=q;sk[a+2]*=q}}
  // her real outline from the ribs to the knee, for fitting skirts to: height, half width, inner edge, front, back
  let pf=null;if(K&&b.skirt){const Y=[1.035,.995,.95,.90,.83,.75,.63,.515],q=Y.map(()=>[0,9,-9,9]);for(let i=0;i<n;i++){if(b.m[i])continue;const y=b.p[i*3+1];if(y<.49||y>1.05)continue;const X=Math.abs(b.p[i*3]+P[i*3]),Z=b.p[i*3+2]+P[i*3+2];if(X>.40||Math.abs(b.p[i*3])>.27)continue;for(let j=0;j<Y.length;j++)if(Math.abs(y-Y[j])<.011){const c=q[j];if(X>c[0])c[0]=X;if(X<c[1])c[1]=X;if(Z>c[2])c[2]=Z;if(Z<c[3])c[3]=Z}}pf=Y.map((y,j)=>[y,...q[j]])}
  return{P,N,b:{...b,J:J2,J0:J,skirt:sk||b.skirt,pf,kp:this.knee(b,P)}}},
 // the front of the leg in profile, from the shin to the middle of the thigh: how far it stands forward at each height
 KY:Array.from({length:15},(_,i)=>.410+i*.027),
 knee(b,P){const Y=this.KY,q=Y.map(()=>-9);for(let i=0,n=b.p.length/3;i<n;i++){if(b.m[i])continue;const y0=b.p[i*3+1];if(y0<.38||y0>.82)continue;const x=b.p[i*3];if(x<.085||x>.139)continue;const y=y0+(P?P[i*3+1]:0),z=b.p[i*3+2]+(P?P[i*3+2]:0);for(let j=0;j<Y.length;j++)if(Math.abs(y-Y[j])<.010&&z>q[j])q[j]=z}for(let j=1;j<Y.length;j++)if(q[j]<-1)q[j]=q[j-1];return q.map((v,j)=>j&&j<14?(q[j-1]+2*v+q[j+1])/4:v)},
 // puts the current sliders on one of her actors
 apply(f){const k=this.k(),base=getBody(f.def),K=f.look.kit,key=JSON.stringify(this.v())+JSON.stringify(f.look.fc&&f.look.fc.s||{})+(K?[K.top,K.cl,K.tl,K.tt,K.bot,K.len,K.bt,K.waist,K.sock,K.sm,K.shoe,K.glove]:''),M=f.mesh;f.heel=0;if(this.plain(k)&&!K){f.body=base;f.look.shape=null;if(M.shape){f.R.reshape(M,null,base.n);M.shape=''}}
  else{const c=M.shape===key&&M.sb?M.sb:(()=>{const r=this.body(base,k);f.R.reshape(M,r.P,r.N);M.off=r.P;M.shape=key;return M.sb=r.b})();f.body=c;f.look.shape=this.plain(k)?null:k}
  const o=f.rig;f.rig=new Rig(f.body,f.def.h/1.8);f.rig.look=f.look;if(o){f.rig.w=o.w;f.rig.q=o.q;f.rig.tp=null}if(f.body.skirt){f.cloth=new Cloth(f.body.skirt,f.rig,f.look.thigh);f.cloth.pf=f.body.pf;f.cloth.stiff=K&&K.st!==undefined?K.st/25:.32;f.cloth.long=!!(K&&f.look.sk1<.745);f.cloth.tight=!!(K&&K.bot===1&&K.bt>4)}else f.cloth=null;f.frill=K&&K.top===28?new Frill(f):null}};
