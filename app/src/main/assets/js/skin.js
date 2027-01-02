'use strict';
/* The wrestlers' skin. models.js holds one finished figure each for Mila and Dane, already in this game's resting pose and on its joints.
   Here it is unpacked, laid over the same body surface the holds are worked out against, and given the same skin weights as before. */
const Skin={C:{},
 // opens the packed models. The file is an index followed by plain numbers
 async load(){if(MODEL)return;const b=atob(MODELZ),n=b.length,a=new Uint8Array(n);for(let i=0;i<n;i++)a[i]=b.charCodeAt(i);MODELZ=null;this.open(await new Response(new Blob([a]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer())},
 open(B){const n=new Uint32Array(B,0,1)[0];MODEL=JSON.parse(new TextDecoder().decode(new Uint8Array(B,8,n)));this.B=B;this.o=8+n},
 bytes(r){return this.B.slice(this.o+r[0],this.o+r[0]+r[1])},
 of(o){const k=o.fem?'f':'m';if(this.C[k])return this.C[k];const M=MODEL[k],F={k,eyes:M.eyes},pt=(m)=>{const q=new Uint16Array(this.bytes(m.p.d)),r=new Int16Array(this.bytes(m.nr)),P=new Float32Array(m.n*3),N=new Float32Array(m.n*3);for(let i=0;i<m.n*3;i++){P[i]=m.p.lo[i%3]+q[i]*m.p.s[i%3];N[i]=r[i]/32767}
   const u=m.uv?new Uint16Array(this.bytes(m.uv)):null,U=u?Float32Array.from(u,v=>v/65535):null;return{n:m.n,P,N,I:new Uint32Array(this.bytes(m.i)),U,at:m.at,row:m.row?new Uint32Array(this.bytes(m.row)):null}};
  for(const p in M)if(/^(body|hand|foot|head|lash|brow|teeth|stache)/.test(p))F[p]=pt(M[p]);
  F.morph={n:M.morph.n,c:M.morph.c,s:M.morph.s,d:new Int16Array(this.bytes(M.morph.d)),dn:new Int16Array(this.bytes(M.morph.dn))};
  if(M.face)F.face={k:M.face.k,eye:M.face.eye,n:M.face.n,h:M.face.h,s:M.face.s,d:new Int8Array(this.bytes(M.face.d)),dn:new Int8Array(this.bytes(M.face.dn))};
  for(const[a,b]of[['g','sdf'],['lF','legF'],['lA','legA'],['bd','figure']]){const g=M[b];if(g)F[a]={lo:g.lo,s:g.s,n:g.n,d:new Int16Array(this.bytes(g.d))}}return this.C[k]=F},
 // distance to the skin of the head, for fitting hair to it (g), or to the bare leg and foot, for fitting shoes (lF standing flat, lA on a raised heel)
 field(F,which='g'){const{lo,s,n,d}=F[which],[nx,ny,nz]=n,at=(i,j,k)=>d[(i*ny+j)*nz+k]*(.06/32767);return(x,y,z)=>{x=Math.abs(x);let a=(x-lo[0])/s,b=(y-lo[1])/s,c=(z-lo[2])/s,o=0;const cl=(v,m)=>{if(v<0){o+=v*v;return 0}if(v>m){o+=(v-m)*(v-m);return m}return v};a=cl(a,nx-1.001);b=cl(b,ny-1.001);c=cl(c,nz-1.001);const i=a|0,j=b|0,k=c|0,u=a-i,v=b-j,w=c-k;
  const q=(at(i,j,k)*(1-u)+at(i+1,j,k)*u)*(1-v)+(at(i,j+1,k)*(1-u)+at(i+1,j+1,k)*u)*v,r=(at(i,j,k+1)*(1-u)+at(i+1,j,k+1)*u)*(1-v)+(at(i,j+1,k+1)*(1-u)+at(i+1,j+1,k+1)*u)*v;return q*(1-w)+r*w+Math.sqrt(o)*s}},
 // adds one piece. to = where each point should move to (or null), w = its skin weights, keep = which triangles
 add(out,m,mat,w,o={}){const base=out.p.length/3,P=m.P,N=m.N,n=m.n;for(let i=0;i<n;i++){const a=i*3;let p=[P[a],P[a+1],P[a+2]],q=[N[a],N[a+1],N[a+2]];if(o.to)p=o.to(p,q)||p;const s=w(p);out.p.push(p[0],p[1],p[2]);out.n.push(q[0],q[1],q[2]);out.b.push(...s[0]);out.w.push(...s[1]);out.m.push(mat)}
  const I=m.I,k=o.keep;for(let i=0;i<I.length;i+=3)if(!k||k(P,I[i]*3,I[i+1]*3,I[i+2]*3))out.i.push(base+I[i],base+I[i+1],base+I[i+2]);return base},
 // new normals for points that were moved
 smooth(out,at,n,i0,mv){const P=out.p,N=new Float32Array(n*3),I=out.i,g=new Map(),id=new Int32Array(n);for(let i=0;i<n;i++){const a=(at+i)*3,k=Math.round(P[a]*2e5)+','+Math.round(P[a+1]*2e5)+','+Math.round(P[a+2]*2e5);let v=g.get(k);if(v===undefined)g.set(k,v=i);id[i]=v}
  for(let t=i0;t<I.length;t+=3){if(I[t]<at||I[t]>=at+n)continue;const a=I[t]*3,b=I[t+1]*3,c=I[t+2]*3,ux=P[b]-P[a],uy=P[b+1]-P[a+1],uz=P[b+2]-P[a+2],vx=P[c]-P[a],vy=P[c+1]-P[a+1],vz=P[c+2]-P[a+2],x=uy*vz-uz*vy,y=uz*vx-ux*vz,z=ux*vy-uy*vx;for(const q of[I[t],I[t+1],I[t+2]]){const e=id[q-at]*3;N[e]+=x;N[e+1]+=y;N[e+2]+=z}}
  for(let i=0;i<n;i++){if(mv&&!mv[i])continue;const e=id[i]*3,l=Math.hypot(N[e],N[e+1],N[e+2]);if(l>1e-12){const a=(at+i)*3;out.n[a]=N[e]/l;out.n[a+1]=N[e+1]/l;out.n[a+2]=N[e+2]/l}}},
 // evens out a patch of a piece. wt(x,y,z) = how much each point may move
 ease(out,at,n,wt,it){const P=out.p,I=out.i,g=new Map(),id=new Int32Array(n),w=new Float32Array(n);for(let i=0;i<n;i++){const a=(at+i)*3,q=Math.round(P[a]*2e5)+','+Math.round(P[a+1]*2e5)+','+Math.round(P[a+2]*2e5);let v=g.get(q);if(v===undefined)g.set(q,v=i);id[i]=v;w[i]=wt(P[a],P[a+1],P[a+2])}
  const N=new Map();for(let t=0;t<I.length;t+=3){if(I[t]<at||I[t]>=at+n)continue;const T=[0,1,2].map(j=>id[I[t+j]-at]);for(let j=0;j<3;j++)if(w[T[j]]>.001){let s=N.get(T[j]);if(!s)N.set(T[j],s=new Set());s.add(T[(j+1)%3]);s.add(T[(j+2)%3])}}
  for(let k=0;k<it;k++){const m=[];for(const[v,s]of N){let x=0,y=0,z=0;for(const u of s){const a=(at+u)*3;x+=P[a];y+=P[a+1];z+=P[a+2]}m.push([v,x/s.size,y/s.size,z/s.size])}for(const[v,x,y,z]of m){const a=(at+v)*3,q=w[v]*.6;P[a]+=(x-P[a])*q;P[a+1]+=(y-P[a+1])*q;P[a+2]+=(z-P[a+2])*q}}
  for(let i=0;i<n;i++)if(id[i]!==i){const a=(at+i)*3,b=(at+id[i])*3;P[a]=P[b];P[a+1]=P[b+1];P[a+2]=P[b+2]}return w},
 // moves points from the bare body to a surface that stands off it (clothes, boots, a firm top), keeping their own small relief
 onto(bare,f,lim=1){return(p,q)=>{const e=.0015,L=bare(p[0],p[1],p[2]);let r=p;for(let k=0;k<7;k++){const d=f(r[0],r[1],r[2])-L;if(Math.abs(d)<.0002)break;const g=V.norm([f(r[0]+e,r[1],r[2])-f(r[0]-e,r[1],r[2]),f(r[0],r[1]+e,r[2])-f(r[0],r[1]-e,r[2]),f(r[0],r[1],r[2]+e)-f(r[0],r[1],r[2]-e)]);r=V.mad(r,g,-d*.9*lim);/* trouser legs that touch meet in the middle instead of running through each other */if(Math.abs(p[0])>.0016?r[0]*Math.sign(p[0])<.0016:0)r=[Math.sign(p[0])*.0016,r[1],r[2]];const m=V.dist(r,p);if(m>.045)r=V.lerp?V.lerp(p,r,.045/m):p.map((v,i)=>v+(r[i]-v)*.045/m)}return r}},
 // the two eyeballs: the front of a ball, a little fuller over the iris
 eyes(F){const P=[],N=[],I=[];for(const[x,y,z,r0]of F.eyes){const r=r0*.975,b=P.length/3,R=18,S=36;for(let j=0;j<=R;j++){const a=j/R*1.75,bu=1+.045*Math.exp(-Math.pow(a/.52,4));for(let i=0;i<S;i++){const t=i/S*6.28319,n=[Math.sin(a)*Math.cos(t),Math.sin(a)*Math.sin(t),Math.cos(a)];P.push(x+n[0]*r*bu,y+n[1]*r*bu,z+n[2]*r*bu);N.push(...n)}}
   for(let j=0;j<R;j++)for(let i=0;i<S;i++){const p=b+j*S+i,q=b+j*S+(i+1)%S;I.push(p,p+S,q+S,p,q+S,q)}}return{n:P.length/3,P:new Float32Array(P),N:new Float32Array(N),I:new Uint32Array(I),U:null}},
 // how strongly each expression shows: jaw, blink, narrowed, smile, pulled wide, inner brows up, brows down, brows up
 mood(f,w=new Float32Array(8)){const e=f.ex||[0,0,0,0],s=f.strain||0,g=f.gz||[0,0,0],c=v=>clamp(v,0,1);w[0]=c(((f.jaw||0)-.06)/.94);{const b=c(f.blink||0);w[1]=f.body&&f.body.skn&&f.body.skn.k==='f'?.13*(1-c((e[1]||0)*.9))+b*.87:b}/* her lids rest a little way down over the iris, and lift when the brows do */w[2]=c((e[2]||0)*.9+s*.25);w[3]=clamp((g[2]||0)*.9,-.45,1);w[4]=clamp(((e[3]||0)-.06)*1.28+s*.18,0,1.2);w[5]=clamp(e[0]*1.35,0,1.6);w[6]=clamp(-e[1]*1.5-Math.min(0,e[0])*.95+s*(e[0]>0?.15:.85),0,1.6);w[7]=clamp(e[1]*1.5,0,1.7);return w}};
