'use strict';
// Builds a wrestler mesh from a signed distance field, then skins it to a 17 bone rig.
const B={pel:0,spi:1,che:2,nec:3,hea:4,uaL:5,faL:6,haL:7,uaR:8,faR:9,haR:10,thL:11,shL:12,ftL:13,thR:14,shR:15,ftR:16,tail:17,tail2:18,knL:19,knR:20,elL:21,elR:22,hiL:23,hiR:24,opL:25,opR:26,anL:27,anR:28,wrL:29,wrR:30,twL:31,twR:32};
const ARMD=V.norm([.72,-.69,0]);
function makeSkel(o){ // rest joints, left side is +x
 const sw=o.fem?.147:.185*(.94+.06*o.bulk), hw=o.fem?.1:.095, r={};
 r.pel=[0,.98,0];r.spi=[0,1.09,0];r.che=[0,1.23,-.01];r.nec=[0,1.49,-.02];r.hea=[0,1.59,-.002];
 r.uaL=[sw,1.435,-.02];r.faL=V.mad(r.uaL,ARMD,.285);r.haL=V.mad(r.faL,ARMD,.255);
 r.thL=[hw,.94,0];r.shL=[hw+.012,.505,.005];r.ftL=[hw+.012,.085,-.012];
 for(const k of['ua','fa','ha','th','sh','ft'])r[k+'R']=[-r[k+'L'][0],r[k+'L'][1],r[k+'L'][2]];
 r.tail=o.hair==='long'?[0,1.655,-.075]:[0,1.772,o.face&&o.face.real?-.098:-.125];r.tail2=[0,r.tail[1]-.155,r.tail[2]-.012];for(const s of['L','R']){r['kn'+s]=r['sh'+s];r['el'+s]=r['fa'+s];r['hi'+s]=r['th'+s];r['op'+s]=r['wr'+s]=r['tw'+s]=r['ha'+s];r['an'+s]=r['ft'+s]}const J=[];for(const k in B)J[B[k]]=r[k];return J}
const smin=(a,b,k)=>{const h=Math.max(k-Math.abs(a-b),0)/k;return Math.min(a,b)-h*h*k*.25};
// every primitive has the same fields in the same order, which keeps the hot loop in sdf() fast
const Z3=[0,0,0],F0=new Float64Array(5),prim=o=>({t:o.t,cut:o.cut||0,k:+o.k,bc:o.bc,br:+o.br,c:o.c||Z3,r:o.r||Z3,m:o.m||0.5,a:o.a||Z3,d:o.d||Z3,l:o.l||0.5,ra:o.ra||0.5,rb:o.rb||0.5,F:o.F||F0,y0:o.y0||0.5,y1:o.y1||0.5,dy:o.dy||0.5,n:o.n||0,rm:o.rm||0.5});
const ell=(c,r,k=.035)=>prim({t:0,c,r,k,m:Math.min(...r),bc:c,br:Math.max(...r)});
const rc=(a,b,ra,rb,k=.03)=>{const d=V.sub(b,a);return prim({t:1,a,d,l:V.dot(d,d)||1e-9,ra,rb,k,bc:V.lerp(a,b,.5),br:V.len(d)/2+Math.max(ra,rb)})};
// Loft: one continuous limb surface from a table of [height, centre x, centre z, half width, front depth, back depth].
const loft=(rows,k)=>{rows=[...rows].sort((a,b)=>a[0]-b[0]);const y0=rows[0][0],y1=rows[rows.length-1][0],n=360,dy=(y1-y0)/(n-1);let T=[],i=0;for(let j=0;j<n;j++){const y=y0+j*dy;while(i<rows.length-2&&y>rows[i+1][0])i++;const t=clamp((y-rows[i][0])/(rows[i+1][0]-rows[i][0]),0,1);T.push([1,2,3,4,5].map(c=>lerp(rows[i][c],rows[i+1][c],t)))}
 for(let q=0;q<3;q++){const P=T.map((_,j)=>[0,1,2,3,4].map(c=>{let s=0,w=0;for(let d=-9;d<=9;d++){const e=clamp(j+d,0,n-1);s+=T[e][c];w++}return s/w}));T=P}
 return prim({t:2,F:new Float64Array(T.flat()),y0,y1,dy,n,k,rm:Math.max(...T.map(v=>Math.hypot(Math.abs(v[0]-.1)+v[2],Math.abs(v[1])+Math.max(v[3],v[4]))))*1.05,bc:[.1,(y0+y1)/2,0],br:(y1-y0)/2+.12})};
// a straight limb with its own radius at every point along it, so there are no joins to bulge
const tube=(a,d,R,step,k)=>{const n=R.length,l=(n-1)*step;return prim({t:3,a,d,F:new Float64Array(R),n,dy:step,y1:l,k,bc:V.mad(a,d,l/2),br:l/2+Math.max(...R)})};
const cutp=p=>prim({...p,cut:1});
function sdf(P,x,y,z,d=9,i0=0){for(let i=i0;i<P.length;i++){const p=P[i];if(p.t===2&&d<9){const m=d+p.k;if(m<=0||y>p.y1+m||y<p.y0-m||(x-.1)*(x-.1)+z*z>(m+p.rm)*(m+p.rm))continue}
  const bx=x-p.bc[0],by=y-p.bc[1],bz=z-p.bc[2],lim=p.br+p.k+(p.cut?-d:d);
  if(d<9&&(lim<=0||bx*bx+by*by+bz*bz>lim*lim*1.15))continue; // too far away to change the result
  let e;if(p.t===0){const a=(x-p.c[0])/p.r[0],b=(y-p.c[1])/p.r[1],c=(z-p.c[2])/p.r[2],k0=Math.sqrt(a*a+b*b+c*c);
   const a2=a/p.r[0],b2=b/p.r[1],c2=c/p.r[2],k1=Math.sqrt(a2*a2+b2*b2+c2*c2);e=k1>1e-6?k0*(k0-1)/k1:-p.m}
  else if(p.t===2){const T=p.F;let f=(y-p.y0)/p.dy;f=f<0?0:f>p.n-1.001?p.n-1.001:f;const i2=f|0,q=f-i2,o5=i2*5,u=x-(T[o5]+(T[o5+5]-T[o5])*q),w=z-(T[o5+1]+(T[o5+6]-T[o5+1])*q),rx=T[o5+2]+(T[o5+7]-T[o5+2])*q,c5=o5+(w>0?3:4),rz=T[c5]+(T[c5+5]-T[c5])*q,L=Math.sqrt(u*u+w*w),rho=Math.sqrt(u*u/(rx*rx)+w*w/(rz*rz));
   e=rho>.05?L-L/rho:-Math.min(rx,rz);const o=Math.max(p.y0-y,y-p.y1);if(o>0)e=e>0?Math.sqrt(e*e+o*o):Math.max(e,o)}
  else if(p.t===3){const u=x-p.a[0],v=y-p.a[1],w=z-p.a[2],q=u*p.d[0]+v*p.d[1]+w*p.d[2],h=q<0?0:q>p.y1?p.y1:q,X=u-p.d[0]*h,Y=v-p.d[1]*h,Z=w-p.d[2]*h,g=Math.min(h/p.dy,p.n-1.001),i2=g|0;e=Math.sqrt(X*X+Y*Y+Z*Z)-(p.F[i2]+(p.F[i2+1]-p.F[i2])*(g-i2))}
  else{const u=x-p.a[0],v=y-p.a[1],w=z-p.a[2];let h=(u*p.d[0]+v*p.d[1]+w*p.d[2])/p.l;h=h<0?0:h>1?1:h;
   const X=u-p.d[0]*h,Y=v-p.d[1]*h,Z=w-p.d[2]*h;e=Math.sqrt(X*X+Y*Y+Z*Z)-(p.ra+(p.rb-p.ra)*h)}
  if(p.cut){const h=Math.max(p.k-Math.abs(d+e),0)/p.k;d=Math.max(d,-e)+h*h*p.k*.25}else d=smin(d,e,p.k)}return d}
// surface nets
function nets(f,lo,hi,s,G){const n=[0,1,2].map(i=>G?G[i].length:Math.ceil((hi[i]-lo[i])/s)+1),[nx,ny,nz]=n,g=new Float32Array(nx*ny*nz).fill(1);
 const at=(a,i)=>{if(!G)return lo[a]+i*s;const T=G[a],k=Math.min(Math.max(i|0,0),T.length-2);return T[k]+(T[k+1]-T[k])*(i-k)};
 const C=4;for(let bz=0;bz<nz;bz+=C)for(let by=0;by<ny;by+=C)for(let bx=0;bx<nx;bx+=C){
  const m=f(at(0,bx+1.5),at(1,by+1.5),at(2,bz+1.5));
  if(Math.abs(m)>s*C*1.5){for(let z=bz;z<Math.min(bz+C,nz);z++)for(let y=by;y<Math.min(by+C,ny);y++)for(let x=bx;x<Math.min(bx+C,nx);x++)g[x+nx*(y+ny*z)]=m;continue}
  for(let z=bz;z<Math.min(bz+C,nz);z++)for(let y=by;y<Math.min(by+C,ny);y++)for(let x=bx;x<Math.min(bx+C,nx);x++)g[x+nx*(y+ny*z)]=f(at(0,x),at(1,y),at(2,z))}
 const id=new Int32Array(nx*ny*nz).fill(-1),P=[],I=[],O=[0,1,nx,nx+1,nx*ny,nx*ny+1,nx*ny+nx,nx*ny+nx+1];
 const E=[[0,1],[2,3],[4,5],[6,7],[0,2],[1,3],[4,6],[5,7],[0,4],[1,5],[2,6],[3,7]];
 for(let z=0;z<nz-1;z++)for(let y=0;y<ny-1;y++)for(let x=0;x<nx-1;x++){const b=x+nx*(y+ny*z);let m=0;for(let i=0;i<8;i++)if(g[b+O[i]]<0)m|=1<<i;
  if(m===0||m===255)continue;let c=0,X=0,Y=0,Z=0;for(const[i,j]of E){if((m>>i&1)===(m>>j&1))continue;const a=g[b+O[i]],t=a/(a-g[b+O[j]]);c++;
   X+=(i&1)+((j&1)-(i&1))*t;Y+=(i>>1&1)+((j>>1&1)-(i>>1&1))*t;Z+=(i>>2)+((j>>2)-(i>>2))*t}
  id[b]=P.length/3;P.push(at(0,x+X/c),at(1,y+Y/c),at(2,z+Z/c))}
 const q=(a,b,c,d,w)=>{if(a<0||b<0||c<0||d<0)return;w?I.push(a,b,c,a,c,d):I.push(a,c,b,a,d,c)};
 const sx=1,sy=nx,sz=nx*ny;
 for(let z=1;z<nz-1;z++)for(let y=1;y<ny-1;y++)for(let x=1;x<nx-1;x++){const b=x+nx*(y+ny*z),i=g[b]<0;
  if(i!==g[b+sx]<0)q(id[b],id[b-sy],id[b-sy-sz],id[b-sz],!i);
  if(i!==g[b+sy]<0)q(id[b],id[b-sz],id[b-sz-sx],id[b-sx],!i);
  if(i!==g[b+sz]<0)q(id[b],id[b-sx],id[b-sx-sy],id[b-sy],!i)}
 return{P,I}}
// Foot arched into a high heel. The ankle joint is at y = .085 and the floor is at y = -.08; anim.js lifts the ankle to match.
const FLOOR=-.08,archY=z=>lerp(.010,-.056,smooth((z+.040)/.112)); // underside of the foot, heel to ball
// five toes from the little row of knuckles. y and z are where the big toe's knuckle sits
const toes=(X,y,z)=>[[-.0205,.0112,.050],[-.0045,.0082,.047],[.0090,.0078,.041],[.0212,.0074,.034],[.0322,.0072,.026]].flatMap(([dx,r,l],i)=>{const a=[X+dx,y-.001*i,z-.0055*i],b=[X+dx+.003*(i-1),y-.0035,z-.0055*i+l*.55],c=[X+dx+.004*(i-1),y-.0050,z-.0055*i+l];return[rc(a,b,r*.95,r*.88,.006),rc(b,c,r*.90,r,.003)]});
// a bare foot standing flat, floor at y = 0
const flatFoot=X=>[rc([X,.115,-.026],[X,.040,-.047],.0170,.0240,.026),ell([X,.026,-.050],[.0270,.0255,.0300],.02),rc([X,.092,-.012],[X+.002,.055,.035],.0205,.0200,.034),rc([X+.002,.055,.035],[X+.003,.026,.082],.0200,.0150,.040),
 rc([X+.010,.022,-.030],[X+.012,.017,.070],.0190,.0160,.04),ell([X+.001,.0185,.078],[.0400,.0165,.0300],.022),ell([X-.020,.0165,.088],[.0160,.0150,.0180],.016),ell([X+.021,.082,-.016],[.0080,.013,.012],.018),ell([X-.021,.088,-.012],[.0080,.013,.012],.018),...toes(X-.001,.0125,.098)];
const footPrims=(X,bare)=>[
 rc([X,.110,-.026],[X,.040,-.047],.0170,.0240,.026),ell([X,.036,-.049],[.0265,.027,.028],.02),
 rc([X,.092,-.012],[X+.003,.036,.018],.0205,.0215,.034),rc([X+.003,.036,.018],[X+.005,-.013,.064],.0215,.0185,.036),rc([X+.005,-.012,.066],[X+.006,-.036,.094],.0205,.0150,.040),
 rc([X,.034,-.040],[X+.005,-.034,.068],.021,.0185,.04),
 ell([X+.006,-.039,.086],[.0365,.0165,.030],.026),...(bare?toes(X+.004,-.0445,.100):[ell([X+.005,-.044,.116],[.0325,.0115,.030],.018)]),
 ell([X+.021,.082,-.016],[.0080,.013,.012],.018),ell([X-.021,.088,-.012],[.0080,.013,.012],.018)];
// distance to a leg: the list of shapes it is made of, or a ready function
const LD=(leg,x,y,z)=>typeof leg==='function'?leg(x,y,z):sdf(leg,x,y,z);
function heelShoe(X,leg,round){const V=vamp(X,null,round,leg);
 return(x0,y,z)=>{const x=Math.abs(x0),d=LD(leg,x,y,z),bx=(x-X-.005)/.036,b=archY(z),R=(a,c,k)=>-smin(-a,-c,k);
  // pump: covers the toes, open over the instep, sides sweep up to a tall heel counter
  const top=b+lerp(.066,.021,smooth((z+.072)/.075)),thr=.088-.012*bx*bx,open=smin(y-top,(thr-z)*.8+(y+.02)*.25,.036);
  let e=R(front(upper(leg,x,y,z,b),lerp(.0028,.0052,z<0?1:smooth(-open/.022)),V,x,y,z),open,.0026);
  // one-piece sole: flat under the ball and toes, then its underside sweeps up in one curve to meet the arch at the heel
  const pz=(z-.092)/.0705,px=(x-X-.006)/.0435,sw=lerp(.0255,.0435,smooth((z+.045)/.125)),under=lerp(.002,FLOOR,smooth((z+.034)/.092)),
   side=z>.092?(Math.pow(Math.pow(Math.abs(px),2.5)+Math.pow(Math.abs(pz),2.5),.4)-1)*.040:Math.abs(x-X-lerp(.003,.006,smooth((z+.045)/.125)))-sw,
   plat=R(R((y-b-.002)*.8,(under-y)*(z>.06?1:.72),.004),Math.max(side,-.052-z),.006);
  // arched shank between the platform and the heel
  const w=lerp(.0245,.034,smooth((z+.05)/.10)),shank=Math.max(Math.abs(y-b+.004)*.8-.0062,Math.abs(x-X-.003)-w,-.072-z,z-.085);
  // block heel, flared toward the floor
  const t=clamp((.014-y)/.094,0,1),hx=lerp(.0235,.0285,t*t),hz=lerp(.0235,.0290,t*t),qx=Math.abs(x-X)-hx+.005,qz=Math.abs(z+.0495-.003*t)-hz+.005,
   heel=R(Math.hypot(Math.max(qx,0),Math.max(qz,0))+Math.min(Math.max(qx,qz),0)-.005,y-.018,.004);
  e=smin(e,shank,.012);e=smin(e,plat,z>.03?.0035:lerp(.012,.0035,smooth((z+.01)/.04)));e=smin(e,heel,.012);
  // ankle strap, back tab and buckle
  const ys=y-.101-z*.10;e=Math.min(e,Math.max(d-.0045,Math.abs(ys)-.0056),Math.max(d-.0050,Math.abs(x-X)-.0065,y-.108,.045-y,z+.03));
  if(x>X)e=Math.min(e,Math.max(d-.0072,Math.abs(ys)-.0085,Math.abs(z+.004)-.0085));
  return Math.max(e,FLOOR-y)}}
// every other shoe, from the numbers in SHOES (kit.js)
// a strap round the ankle, just above where leggings end, and a tab up the back that joins it to the heel of the shoe
const STRY=.141;
function ankStrap(X,leg,tab,y0=.030){return(x0,y,z)=>{const x=Math.abs(x0),d=LD(leg,x,y,z),ys=y-STRY-z*.06;let e=Math.max(d-.0056,-d-.002,Math.abs(ys)-.0052);if(tab)e=smin(e,Math.max(d-.0056,-d-.002,Math.abs(x-X)-lerp(.0125,.0062,smooth((y-.085)/.035)),y-STRY,y0-y,z+.02),.004);return e}}
// the front of a heel: one smooth line that leaves her instep, runs down over the ball of the foot and rounds off at the toe, close to the foot all the way
const VAMP=[[.060,.0110],[.070,-.0045],[.078,-.0140],[.086,-.0205],[.095,-.0242],[.108,-.0264],[.122,-.0285],[.138,-.0322],[.160,-.0385]];
// the fuller, rounder toe the heels had in build 102, on the same smooth line
const VAMPR=[[.060,.0110],[.070,-.0030],[.078,-.0100],[.086,-.0140],[.096,-.0162],[.112,-.0178],[.128,-.0200],[.142,-.0235],[.160,-.0310]];
function vamp(X,S,round,leg){const TB=round?VAMPR:VAMP,T=S&&S.toe||[.006,-.040,.119,.0425,.0235,.0415],w=S&&S.wide||0,len=.0685+w+(T[2]-.119),pw=T[2]>.12?2.05:2.5,up=(T[4]-.0165)*.55,wd=.0410+w,b=-.0565;
 const plan=(x,z)=>{const px=Math.abs(x-X-.006)/wd,pz=Math.max(0,z-.092)/len;return Math.pow(Math.pow(px,pw)+Math.pow(pz,pw),1/pw)};
 // the front is one sheet: how high the foot is at every spot, lifted a little, carried on over the toes, and smoothed as a whole
 const H=.003,x0=X-.054,z0=.036,nx=40,nz=50,F=new Float32Array(nx*nz);let Y=new Float32Array(nx*nz);
 for(let i=0;i<nx;i++)for(let j=0;j<nz;j++){const x=x0+i*H,z=z0+j*H;let y=.10,f=b;if(z<.152)for(;y>b;y-=.004)if(leg(x,y,z)<0){let a=y,c=y+.004;for(let q=0;q<6;q++){const m=(a+c)/2;leg(x,m,z)<0?a=m:c=m}f=a;break}
  F[i*nz+j]=f;const r=plan(x,z),h=(tab(TB,z)+up*smooth((z-.072)/.03)-b)*smooth((z-.060)/.030);Y[i*nz+j]=Math.max(f>b?f+.0034:b,b+h*Math.pow(Math.max(0,1-Math.pow(Math.min(1,r),2.5)),.5))}
 const blur=(A,s)=>{const R=Math.ceil(s*2.5),k=[];let t=0;for(let q=-R;q<=R;q++){const v=Math.exp(-q*q/(2*s*s));k.push(v);t+=v}let B=new Float32Array(nx*nz),C=new Float32Array(nx*nz);for(let i=0;i<nx;i++)for(let j=0;j<nz;j++){let v=0;for(let q=-R;q<=R;q++){const a=j+q,l=clamp(a,0,nz-1);v+=k[q+R]*(A[i*nz+l]+(a<0?a*(A[i*nz+1]-A[i*nz]):0))}B[i*nz+j]=v/t}for(let i=0;i<nx;i++)for(let j=0;j<nz;j++){let v=0;for(let q=-R;q<=R;q++)v+=k[q+R]*B[clamp(i+q,0,nx-1)*nz+j];C[i*nz+j]=v/t}return C};
 Y=blur(Y,2.3);for(let i=0;i<Y.length;i++)if(F[i]>b)Y[i]=Math.max(Y[i],F[i]+.0028);Y=blur(Y,1.1);
 return(x,y,z)=>{const a=clamp((x-x0)/H,0,nx-1.001),c=clamp((z-z0)/H,0,nz-1.001),i=a|0,j=c|0,u=a-i,v=c-j,o=i*nz+j,h=(Y[o]*(1-u)+Y[o+nz]*u)*(1-v)+(Y[o+1]*(1-u)+Y[o+nz+1]*u)*v,g=Math.hypot(Y[o+1]-Y[o],Y[o+nz]-Y[o],H)/H;
  return-smin(-Math.max((y-h)/g,b-.004-y),-(plan(x,z)-1)*.040,.006)}}
const upper=(leg,x,y,z,b)=>{const k=smooth((z+.040)/.035),yq=lerp(y,-smin(-y,-b-.024,.008),k);return-smin(-(LD(leg,x,yq,z)),-((b-.004-y)*k-.02*(1-k)),.005)};
// from the sides of the foot to that front, without a seam
const front=(u,th,V,x,y,z)=>{const t=smooth((z-.050)/.026);return t<=0?u-th:lerp(u-th,smin(V(x,y,z),u-.0034,.004),t)};/* u = distance to the foot itself, which still fills the sides */
function makeShoe(X,leg,S,round){const V=S.toe&&!S.flat&&vamp(X,S,round,leg),FILL=[rc([X+.001,.170,-.021],[X+.004,.004,.028],.0290,.0240,.02)],/* a boot runs straight from shin to instep */FL=S.fl,R=(a,c,k)=>-smin(-a,-c,k),T=S.toe&&[ell([X+S.toe[0],S.toe[1],S.toe[2]],S.toe.slice(3),.01)],[hx0,hx1,hz0,hz1,hp]=S.heel||[],w=S.wide||0;
 if(S.flat)return(x0,y,z)=>{const x=Math.abs(x0),d=LD(leg,x,y,z);let e=smin(d-S.th,sdf(T,x,y,z),.022);e=R(e,y-S.top-.012*smooth((-z-.02)/.03),.004);e=Math.max(e,.004-y); // upper
  const pz=(z-.036)/(.130),px=(x-X-.004)/(.0465+.004*smooth((z-.02)/.05)-.006*smooth((.03-Math.abs(z-.02))/.03)),side=(Math.pow(Math.pow(Math.abs(px),2.6)+Math.pow(Math.abs(pz),3.2),.37)-1)*.040,sole=R(Math.max(y-lerp(.013,.018,smooth((z-.09)/.05)),FL-y),side,.005);
  e=smin(e,sole,.0035);if(S.top>.2)e=Math.min(e,Math.max(d-S.th-.0022,Math.abs(y-S.top+.010)-.007));return Math.max(e,FL-y)};
 return(x0,y,z)=>{const x=Math.abs(x0),d=LD(leg,x,y,z),bx=(x-X-.005)/.036,b=archY(z);let e=9;
  if(S.shell==='pump'){const top=b+(S.low?lerp(.060,.013,smooth((z+.072)/.070)):lerp(.066,.021,smooth((z+.072)/.075))),thr=S.cover?.086-.010*bx*bx:(S.low?.085:.088)-.012*bx*bx,open=smin(y-top,(thr-z)*.8+(y+.02)*.25,S.cover?.060:.036);e=R(front(upper(leg,x,y,z,b),lerp(.0028,Math.min(S.th,.0052),z<0?1:smooth(-open/.022)),V,x,y,z),open,.0026)}
  else if(S.shell==='full'){e=R(front(smin(upper(leg,x,y,z,b),sdf(FILL,x,y,z),.030),S.th+.0016*smooth((y-S.top+.06)/.06),V,x,y,z),y-S.top-.010*smooth((z)/.05)*(S.top>.3?1:0),.003)}
  const pz=(z-.092)/(.0705+w+(S.toe?S.toe[2]-.119:0)),px=(x-X-.006)/(.0435+w),sw=lerp(.0255,.0435+w,smooth((z+.045)/.125)),under=lerp(S.wedge?FL:.002,FL,smooth((z+.034)/.092)),pw=S.toe&&S.toe[2]>.12?2.05:2.5,
   side=z>.092?(Math.pow(Math.pow(Math.abs(px),pw)+Math.pow(Math.abs(pz),pw),1/pw)-1)*.040:Math.abs(x-X-lerp(.003,.006,smooth((z+.045)/.125)))-sw,
   plat=R(R((y-b-.002)*.8,(under-y)*(z>.06?1:.72),Math.min(.004,(b-FL)*.3)),Math.max(side,(S.wedge?-.078:-.052)-z),S.wedge?.004:.006);
  const wd=lerp(.0245,.034,smooth((z+.05)/.10)),shank=Math.max(Math.abs(y-b+.004)*.8-(S.low||S.bands?.0046:.0062),Math.abs(x-X-.003)-wd,-.072-z,z-.085);
  const t=clamp((.014-y)/(.014-FL),0,1),q=Math.pow(t,hp),hx=lerp(hx0,hx1,hp<1?q:t*t),hz=lerp(hz0,hz1,hp<1?q:t*t),rr=Math.min(.005,hx*.7),qx=Math.abs(x-X)-hx+rr,qz=Math.abs(z+.0495-(hp<1?.004:.003)*t)-hz+rr,heel=R(Math.hypot(Math.max(qx,0),Math.max(qz,0))+Math.min(Math.max(qx,qz),0)-rr,y-.018,.004);
  e=smin(e,shank,e>8?.0001:.012);e=smin(e,plat,z>.03?.0035:lerp(.012,.0035,smooth((z+.01)/.04)));e=smin(e,heel,.012);
  if(S.mule)e=Math.min(e,Math.max(d-.0050,Math.abs(z-.072-(y+.03)*.45)-.0245,b-.006-y));
  if(S.peep)e=R(e,-R(R(Math.hypot((x-X+.004)*.88,Math.min(0,z-.146))-.0225,b+.0035-y,.004),.118-z,.004),.0035);
  if(S.tbar)e=Math.min(e,Math.max(d-.0048,Math.abs(x-X-.003)-.0052,b+.012-y,y-.106,.004-z));
  if(S.lace){const th=Math.atan2(z+.012,x-X)/6.28319,q=(y-.095)/.082,p1=q+th,p2=q-th,f=v=>Math.abs(v-Math.floor(v)-.5)*.082;e=Math.min(e,Math.max(d-.0040,Math.min(f(p1),f(p2))-.0036,.078-y,y-S.lace),Math.max(d-.0044,Math.abs(y-S.lace)-.0050))}
  if(S.bands){const s1=z-.083-(y+.03)*.35,s2=(z-.052)*.92-(y-.022)*.39-.10*(x-X);const bd=(w,t)=>Math.max(R(d-t,w,.0026),-d-.006);e=Math.min(e,Math.max(bd(Math.abs(s1)-.0090,.0050),b-.006-y,y-.085),Math.max(bd(Math.abs(s2)-.0056,.0042),b-.006-y,y-.085),Math.max(bd(z+.030-(.06-y)*.25,.0050),y-.070,b-.004-y))}
  if(S.strap){const ys=y-.101-z*.10;e=Math.min(e,Math.max(d-.0045,Math.abs(ys)-(S.bands?.0046:.0056)),Math.max(d-.0050,Math.abs(x-X)-.0065,y-.108,.045-y,z+.03));if(x>X)e=Math.min(e,Math.max(d-.0072,Math.abs(ys)-.0085,Math.abs(z+.004)-.0085))}
  if(S.ank)e=smin(e,ankStrap(X,leg,1,.06)(x0,y,z),.003);
  return Math.max(e,FL-y)}}
// Slim torso for the women: narrow waist, soft ribcage, no carved muscle. Hips and legs are built separately. Rows: height, centre x, centre z, half width, front, back.
const torsoF=(bu=0)=>[loft([[1.485,0,-.022,.080,.047,.052],[1.465,0,-.021,.100,.058,.060],[1.43,0,-.020,.1175,.069,.070],[1.38,0,-.018,.1265,.077,.080],[1.32,0,-.014,.1250,.077,.077],[1.26,0,-.008,.1155,.074,.069],[1.20,0,-.003,.1060,.070,.061],[1.15,0,0,.1005,.0675,.056],[1.11,0,0,.0995,.0675,.056],[1.075,0,-.001,.1045,.070,.062],[1.04,0,-.002,.1150,.073,.072],[1.00,0,-.002,.1280,.077,.082],[.96,0,-.002,.140,.080,.089]],.03),
 ...(bu?[ell([.0618,1.321,.0765],[.0660,.0660,.0680],.011),ell([.057,1.364,.048],[.047,.045,.041],.030)]
 :[ell([.057,1.316,.064],[.0600,.0585,.0580],.026),ell([.052,1.352,.046],[.050,.052,.040],.040)])]; // rounded bust with a gentle slope running into a flat upper chest
function bodyPrims(o,J){const b=o.bulk,F=o.fem,L=(F?.845:1.08)*(.8+.2*b),TH=o.thigh||1,Q0=(F?.98:1.06)*(.75+.25*b)*TH,w=F?.86:.9+.1*b,m=o.mus*(F?.80:1),P=[],k=.013,soft=o.soft||0;
 const sh=J[B.uaL],el=J[B.faL],wr=J[B.haL],hp=J[B.thL],kn=J[B.shL],an=J[B.ftL],A=(t,f,u=0)=>[sh[0]+ARMD[0]*t-ARMD[1]*u*L,sh[1]+ARMD[1]*t+ARMD[0]*u*L,sh[2]+f*L],S=(x,y,z)=>[sh[0]+x*L,sh[1]+y*L,sh[2]+z*L];
 // frame
 if(F)P.push(...torsoF(o.bust));else P.push(ell([0,1.3,-.018],[.15*w,.17,.103*w],.06),ell([0,1.12,.004+.02*soft],[.126*w+.012*soft,.15,.084*w+.018*soft],.06));
 P.push(ell([0,.985,0],[F?.155:.143*w,F?.092:.105,.1*w],F?.035:.05),
  ell([.066,.93,-.044],[.08*(F?1:w),.088,.07*w],.05),
  rc([0,1.43,-.025],[0,1.6,-.012],F?.0375:.061*(.85+.15*b),F?.0345:.056*(.85+.15*b),.045),rc([.03,1.525,-.035],[sh[0]*(F?.80:.84),F?1.452:1.458,-.028],(F?.030:.042)*m*(.6+.4*b),(F?.036:.042)*L,.045));
 // chest
 if(!F)P.push(ell([.074*w,1.36,.06*w],[.082*w,.056,.044*w*m],.016),rc([.112*w,1.378,.052],[sh[0]-.012,1.408,.02],.032*L,.028*L,.026));
 if(F)P.push(rc([.018,1.452,.034],[sh[0]*.86,1.462,.006],.0070,.0065,.030),ell([.105,1.425,.012],[.045,.040,.036],.035));else P.push(rc([.016,1.449,.034],[sh[0]*.93,1.47,-.002],.0095,.0085,.013));
 // stomach and sides
 const ab=F?0:1-soft,zf=.076*w+.03*soft;
 if(ab>.1){for(const[y,x,r]of[[1.226,.031,.026],[1.168,.03,.027],[1.108,.028,.027]])P.push(ell([x*(F?.9:w),y,zf-.004+(1.108-y)*-.02],[.029,r,.0125+.0095*ab],.010));P.push(ell([.024,1.04,zf-.002],[.032,.044,.02],.016))}
 if(!F)P.push(ell([.1*w,1.085,.024],[.034,.062,.052],.028));
 if(!F)for(let i=0;i<3;i++)P.push(ell([(.12-.007*i)*w,1.28-.036*i,.038],[.02,.014,.03],.02));
 // back
 if(F)P.push(ell([.070,1.375,-.066],[.050,.060,.024],.035));
 else P.push(ell([.102*w,1.3,-.045],[.062*w,.14,.064*w],.035),ell([.086*w,1.388,-.088*w],[.056,.05,.027*m],.02),ell([.034,1.43,-.088*w],[.04,.075,.022*m],.022),rc([.028,1.03,-.066*w],[.034,1.3,-.088*w],.026,.022,.03));
 // shoulder and arm
 if(F){const c=curve([[0,.0450],[.05,.0440],[.10,.0415],[.16,.0378],[.22,.0342],[.285,.0322],[.34,.0320],[.40,.0288],[.46,.0245],[.51,.0218],[.54,.0212]]),R=[];for(let i=0;i<=90;i++)R.push(c(i*.006)*(.86+.14*b));P.push(tube(V.add(sh,[0,0,0]),ARMD,R,.006,.034),ell(A(.030,0,.004),[.044*L,.046*L,.046*L],.05))}
 else P.push(rc(sh,el,.05*L,.038*L,.03),ell(S(.006,-.004,.03),[.036*L*m,.056*L,.036*L*m],k),ell(S(.03,-.012,-.002),[.035*L*m,.058*L,.038*L*m],k),ell(S(.006,-.006,-.034),[.036*L*m,.05*L,.033*L*m],k),
  rc(A(.1,.018,-.002),A(.205,.02,-.002),.0305*L*m,.027*L*m,k),rc(A(.07,-.024,-.004),A(.17,-.022,-.004),.0315*L*m,.026*L*m,k),rc(A(.075,-.012,.022),A(.16,-.012,.018),.024*L*m,.019*L*m,k),
  rc(el,wr,.036*L,.0255*L),rc(A(.262,.008,.014),A(.385,.006,.008),.0265*L*m,.0195*L,k),rc(A(.3,.006,-.016),A(.42,.002,-.006),.0265*L*m,.018*L,k),ell(A(.288,-.028,0),[.018*L,.018*L,.016*L],.02));
 // leg: a single smooth sweep, hip to ankle
 {const Q=(F?.97:1.1)*(.76+.24*b),c=(F?.98:1.12)*(.8+.2*b),X=hp[0]-.1,R=(y,cx,cz,rx,f,bk)=>{const up=smooth((y-.5)/.2),g=lerp(c*(1+(F?.32*(TH-1):0)*smooth((y-.16)/.14)),Q*lerp(1,TH,smooth((y-.47)/.24)),up);return[y,cx+X+(g-1)*rx*.45*up,cz,rx*g,f*g,bk*g]};
 P.push(loft([R(.97,.084,-.002,.074,.072,.078),R(.9,.092,.002,.081,.081,.084),R(.82,.097,.006,.0795,.081,.079),R(.72,.101,.008,.0725,.075,.069),R(.63,.105,.008,.0625,F?.0705:.064,.058),R(.56,.108,.008,.0535,F?.0625:.0545,.0495),R(.51,.11,.007,.0485,F?.0515:.0495,.045),...(F?[R(.465,.111,-.001,.0500,.0455,.0545),R(.425,.112,-.004,.0530,.0430,.0620),R(.385,.1128,-.007,.0538,.0408,.0655),R(.345,.113,-.008,.0520,.0392,.0630),R(.30,.1128,-.009,.0468,.0368,.0540),R(.25,.1125,-.010,.0398,.0338,.0435),R(.19,.112,-.011,.0327,.0307,.0342),...(o.heel?[R(.155,.112,-.0115,.0338,.0318,.0355),R(.125,.112,-.0125,.0320,.0300,.0345),R(.10,.112,-.0135,.0265,.0255,.0300),R(.07,.112,-.016,.0220,.0230,.0250)]:[])]:[R(.465,.111,.002,.0465,.0445,.0475),R(.405,.1125,-.004,.0475,.041,.0535),R(.35,.113,-.007,.0455,.039,.0525),R(.27,.1125,-.009,.0385,.0345,.042),R(.19,.112,-.011,.0315,.0305,.0325)]),...(o.heel?[]:[R(.12,.112,-.012,.0305,.031,.0315),R(.07,.112,-.012,.032,.034,.034)])],.06));
 if(!F)P.push(ell([kn[0]-.022,.6,.026],[.024*c,.05,.026*c],.035),rc([hp[0]+.034,.8,.01],[kn[0]+.022,.62,.014],.044*Q,.03*Q,.04),ell([kn[0]-.018,.39,-.03],[.026*c,.07,.028*c],.035));}
 if(o.heel){P.push(...(o.kit&&SHOES[o.kit.shoe].flat?flatFoot(an[0]):footPrims(an[0],o.kit&&SHOES[o.kit.shoe].toes)));return P}
 // boot
 const fw=F?.84:1;if(F)P.push(rc([an[0]+.004,.022,-.047],[an[0]+.004,.05,-.047],.026,.03,.014));
 P.push(rc([an[0],.062,-.04],[an[0]+.012,.044,.122],.041*fw,.036*fw,.035),ell([an[0]+.014,.036,.142],[.041*fw,.030,.048],.025),rc([an[0],.15,-.012],[an[0],.05,-.03],.031*(F?1:1.12),.039*fw,.045));
 if(F)P.push(cutp(ell([an[0]+.006,.0,.03],[.07,.024,.036],.008)));
 return P}
// Hairline and beard line: height by angle around the head (0 = nose, pi = back). render.js uses the same tables.
const bLow=a=>1.573+.057*smooth((a-.45)/.95);
const HL=[[0,1.765],[0.35,1.766],[0.62,1.763],[0.9,1.744],[1.12,1.718],[1.3,1.69],[1.42,1.676],[1.52,1.7],[1.66,1.716],[1.86,1.714],[1.96,1.674],[2.2,1.648],[2.5,1.634],[3.15,1.627]];
const BL=[[0,1.6290],[.18,1.6290],[.34,1.640],[.55,1.643],[.85,1.646],[1.15,1.664],[1.32,1.688],[1.45,1.7],[1.55,1.6],[1.7,1.4],[3.15,1.4]];
const tab=(T,a)=>{let i=0;while(i<T.length-2&&a>T[i+1][0])i++;return lerp(T[i][1],T[i+1][1],clamp((a-T[i][0])/(T[i+1][0]-T[i][0]),0,1))};
const az=(x,z)=>Math.atan2(Math.abs(x),z+.012);
function headPrims(o){const F=o.fem,b=o.bulk,f={jw:1,ch:1,nw:1,nl:0,br:1,lp:1,ck:1,fw:1,...o.face},j=(F?.83:1.05)*f.jw,n=(F?.78:1.04)*f.nw,T=f.nl-(F?.003:0),E=F?1.2:1.03,cy=F?1.604:1.6005;return[
 ell([0,1.722,-.018],[.0735*f.fw,.086,.094],.03),ell([0,1.738,.028],[.056*f.fw,.043,.045],.03),ell([0,1.672,.03],[(F?.05:.053)*f.fw,.05,.05],.03),
 rc([.047*j,1.648,.002],[(F?.015:.015)*j,cy+.0025,F?.061:.066],F?.0145:.0175,(F?.0105:.0132)*f.ch,.026),ell([0,cy,.0725],[(F?.0125:.0185)*j*f.ch,.0125,(F?.0125:.0145)*f.ch],F?.022:.016),ell([0,F?1.634:1.633,F?.0635:.068],[F?.027:.028,F?.023:.021,F?.0208:.02],F?.028:.02),...(F?[ell([.0215,1.6225,.043],[.0165,.0165,.0205],.028),ell([.0125,1.6775,.0755],[.0075,.0125,.0075],.018)]:[]),
 rc([F?.038:.036,F?1.677:1.674,F?.060:.064],[.06*f.fw,1.684,.024],.0095*f.ck,.0075,F?.042:.034),ell([F?.034:.041,1.652,.043],[F?.0175:.02,.023,F?.0195:.025],.03),
 rc([.011,1.7085,.081],[.046,1.7105,.0635],.0066*f.br*(F?.78:1),.0062,.015),
 cutp(ell([.0315,1.693,.1],[.0185*E,.0105*E,F?.0145:.0175],.015)),ell([.0315,1.6915,F?.0688:.0698],[.0138*E,.0122*E,.0128],.0045),
 rc([0,1.706,.0835],[0,1.669,.1045+T],.0058*n,.0076*n,F?.0165:.011),ell([0,F?1.6655:1.6645,.1055+T],[(F?.0086:.0092)*n,F?.0072:.0083,.0092],F?.008:.006),ell([.0118*n,1.661,.0935+T*.6],[.0066*n,.0064,.0088],F?.0085:.005),
 cutp(ell([.0062*n,1.6555,.1015+T],[.0036*n,.0032,.0052],.003)),cutp(ell([0,1.6465,.0935],[.0028,.0055,.003],.005)),
 rc([.0035,1.6379,.0894],[.0225,1.6333,F?.0745:.0755],(F?.0037:.0045)*f.lp,.0024,F?.007:.005),rc([.003,1.6266,.0888],[.0185,1.6302,.0765],(F?.0048:.0058)*f.lp,.003,F?.007:.005),cutp(rc([0,1.6326,.0962],[.0235,1.6322,.0815],.0021,.0016,.0035)),
 cutp(ell([0,1.6165,F?.0875:.0885],[.015,.004,F?.004:.0055],F?.014:.01)),
 ell([.0755*f.fw,1.685,-.012],[.0068,.0255,.0165],.005),ell([.0725*f.fw,1.662,-.004],[.0042,.0075,.0065],.006),cutp(ell([.0835*f.fw,1.687,-.008],[.0068,.0145,.0085],.004)),
 rc([0,1.5,-.022],[0,1.63,-.02],F?.0385:.055*(.85+.15*b),F?.0365:.051*(.85+.15*b),.03)]}
// ---- Women's heads. Smooth volumes for the bone structure, then fine relief for lids and lips that follows the painted outlines in render.js.
const GS=(x,c,w)=>{const t=(x-c)/w;return t*t>12?0:Math.exp(-t*t)};
const faceOf=o=>({jw:1,ch:1,nw:1,nt:0,ck:1,fw:1,es:1,tilt:1,lp:1,brow:0,np:1,nl:0,ln:0,bl:0,...o.face});
function femHead(o,body){const f=faceOf(o),n=f.nw,j=f.jw,tp=f.nt+f.nl,sz=.4+.6*f.np,Z=z=>.0745+(z-.0745)*f.np;
 const P=[ell([0,1.722,-.018],[.0725*f.fw,.086,.094],.03),ell([0,1.735,.0285],[.0555*f.fw,.045,.0455],.03),ell([0,1.672,.028],[.0500*f.fw,.056,.0475],.034),
  rc([.0390*j,1.652,.004],[.0070*j*f.ch,1.6085,.0590],.0140,.0086,.026),ell([0,1.6062,.0695],[.0098*f.ch,.0108,.0118],.020),ell([0,1.6350,.0600],[.0245,.0225,.0205],.028),ell([.0200,1.6225,.0420],[.0160,.0165,.0200],.028),
  rc([.0385,1.6770,.0510],[.0565*f.fw,1.6850,.0220],.0078*f.ck,.0070,.042),ell([.0300,1.6620,.0500],[.0170,.0200,.0150*(.75+.25*f.ck)],.034),
  rc([.0140,1.7090,.0745],[.0440,1.7120,.0600],.0050,.0050,.020),
  cutp(ell([.0320,1.6945,.1010],[.0205,.0115,.0170],.016)),ell([.0315,1.6915,.0672],[.0182*f.es,.0138*f.es,.0130],.0055),
  rc([0,1.7030,Z(.0775)],[0,1.6720+f.nl,Z(.0975)],.0052*n,.0058*n,.0140),ell([0,1.6655+tp,Z(.1010)],[.0074*n,.0066*sz,.0085*sz],.0085),ell([.0088*n,1.6618+f.nt*.6+f.nl,Z(.0905)],[.0042*n,.0044*sz,.0072*sz],.0075),ell([.0120,1.6760,.0740],[.0080,.0130,.0075],.018),
  cutp(ell([.0048*n,1.6572+tp+(1-sz)*.006,Z(.0975)],[.0027*n*(f.np<1?.8:1),.0024*sz*(f.np<1?.8:1),.0046*sz],.0025)),
  rc([0,1.50,-.030],[0,1.665,-.034],.0340,.0370,.03),
  ell([.0745*f.fw,1.683,-.012],[.0062,.0235,.0150],.005),ell([.0715*f.fw,1.661,-.004],[.0040,.0070,.0062],.006),cutp(ell([.0825*f.fw,1.685,-.008],[.0064,.0130,.0080],.004))];
 return(x,y,z)=>{x=Math.abs(x);let d=sdf(P,x,y,z);if(y<1.62)d=smin(d,body(x,y,z)+.03*smooth((y-1.56)/.05),.024);
  if(z>.045&&d<.02&&d>-.02&&y>1.60&&y<1.725&&x<.06){let h=0;
   if(y>1.672){const ex=(x-.0315)/(.0172*f.es);if(Math.abs(ex)<1.35){const c=Math.max(0,1-ex*ex),ty=(y-1.6915)/f.es-ex*.0014*f.tilt,up=ty-.0053*Math.pow(c,.80)*(1-.12*ex),dn=-.0043*Math.pow(c,.95)*(1+.18*ex)-ty,q=smooth((1.35-Math.abs(ex))/.4),ins=Math.max(up,dn);
     h+=q*(-.0016*smooth((.0006-ins)/.0014)-.0008*GS(up,.0050,.0018)+.0007*GS(up,.0018,.0020))}}
   else if(y<1.652&&x<.034){const X=x/.0232,c=Math.max(0,1-X*X),Y=y-1.6335-.0017*X*X,u=.0080*f.lp*Math.pow(c,.85)+.0004,l=.0098*f.lp*Math.pow(c,.75)+.0004,t=Math.pow(c,.55);
     h+=Y>0?.0030*t*GS(Y/u,.42,.46):.0042*t*GS(-Y/l,.46,.46);h-=.0012*GS(Y,0,.0010)*smooth((1.05-X)/.2)+.0010*GS(x,0,.0030)*GS(y,1.6465,.0042)+.0011*GS(x,.0250,.0032)*GS(y,1.6350,.0035)+.0013*GS(y,1.6195,.0030)*GS(x,0,.014)}
   d-=h*smooth((z-.045)/.02)}
  return d+.0012*smooth((1.545-y)/.016)}}
// ---- Profile-built head (face.real). The side outline and the front outline are drawn as curves, and the head is lofted between them,
// so the forehead, brow, nose root, lips and chin sit where they do on a real adult face. Units are metres; z is forwards.
const curve=T=>{const n=T.length,s=T.map((p,i)=>{const a=T[Math.max(0,i-1)],b=T[Math.min(n-1,i+1)];return(b[1]-a[1])/(b[0]-a[0])});return y=>{if(y<=T[0][0])return T[0][1];if(y>=T[n-1][0])return T[n-1][1];let i=0;while(y>T[i+1][0])i++;const h=T[i+1][0]-T[i][0],t=(y-T[i][0])/h,u=1-t;return T[i][1]*u*u*(1+2*t)+T[i+1][1]*t*t*(3-2*t)+h*(s[i]*t*u*u-s[i+1]*t*t*u)}};
const SIDE=curve([[1.590,.0700],[1.596,.0765],[1.602,.0800],[1.608,.0812],[1.614,.0806],[1.6215,.0786],[1.628,.0808],[1.6335,.0815],[1.639,.0828],[1.646,.0822],[1.6545,.0812],[1.663,.0795],[1.675,.0778],[1.690,.0776],[1.703,.0784],[1.7135,.0796],[1.726,.0795],[1.740,.0778],[1.755,.0738],[1.772,.0685],[1.79,.0565]]),
 FRONT=curve([[1.590,.0160],[1.596,.0245],[1.602,.0315],[1.610,.0385],[1.622,.0460],[1.637,.0530],[1.656,.0600],[1.675,.0650],[1.690,.0665],[1.7135,.0665],[1.735,.0645],[1.755,.0590],[1.79,.0440]]);
const SIDEC=curve([[1.590,.0700],[1.596,.0755],[1.604,.0785],[1.620,.0797],[1.640,.0798],[1.660,.0788],[1.675,.0778],[1.690,.0776],[1.7135,.0792],[1.740,.0778],[1.755,.0738],[1.772,.0685],[1.79,.0565]]),earLine=curve([[1.1,1.735],[1.35,1.712],[1.7,1.702],[2.0,1.680],[2.3,1.660],[2.7,1.648],[3.2,1.645]]);
function realHead(o,body){const f=faceOf(o),n=f.nw,smax=(a,b,k)=>-smin(-a,-b,k);
 const P=[ell([0,1.722,-.0120],[.0725,.0870,.0835],.03),rc([0,1.50,-.030],[0,1.665,-.028],.0340,.0360,.03),
  rc([.0410,1.6790,.0435],[.0600,1.6860,.0170],.0085*f.ck,.0070,.030),ell([.0300,1.6640,.0515],[.0160,.0180,.0145],.026),
  // eye sockets, then the eyeballs under their lids, set back behind the brow and the root of the nose
  cutp(ell([.0300,1.6930,.0835],[.0200,.0105,.0165],.013)),ell([.0315,1.6915,.0562],[.0180*f.es,.0136*f.es,.0132],.0050),
  // nose: slim bridge, small defined tip, neat wings
  rc([0,1.7000,.0748],[0,1.6700,.0885],.0050*n,.0054*n,.0130),ell([0,1.6660,.0898],[.0064*n,.0056,.0066],.0080),rc([0,1.6600,.0885],[0,1.6560,.0812],.0030,.0030,.0060),ell([.0080*n,1.6612,.0826],[.0042*n,.0044,.0064],.0065)];
 const SK=[P[0]],NK=[P[1]];
 // ear: rim, hollow, inner fold and lobe
 const E=[ell([.0722,1.6880,-.0060],[.0068,.0250,.0150],.004),ell([.0700,1.6630,.0010],[.0042,.0080,.0070],.007),cutp(ell([.0815,1.6885,-.0035],[.0068,.0165,.0090],.0025)),rc([.0725,1.7000,-.0070],[.0725,1.6790,-.0110],.0022,.0022,.004),ell([.0690,1.6830,.0070],[.0040,.0055,.0032],.004)];
 return(x,y,z)=>{x=Math.abs(x);let d;
  {const zc=.012,w=FRONT(y),D=lerp(SIDE(y),SIDEC(y),smooth((x-.006)/.022))-zc,dz=z-zc,b=dz>0?D:.070,m=lerp(2.20,2.35,smooth((y-1.625)/.06)),rho=Math.pow(Math.pow(x/w,m)+Math.pow(Math.abs(dz)/b,m),1/m);d=(rho-1)*Math.min(w,b)*.95;
   d=smax(d,(1.5945+(.074-z)*.30-y)*.92,.013);d=smax(d,(y-1.775)*.8,.02)}            // jawline rising to the ear; crown left to the skull
  d=smin(d,sdf(SK,x,y,z),.012);d=smin(d,sdf(NK,x,y,z),.022);
  d=sdf(P,x,y,z,d,2);
  if(x>.055&&z<.03&&z>-.045&&y>1.64&&y<1.73)d=smin(d,sdf(E,x,y,z),.0035);
  if(y<1.62)d=smin(d,body(x,y,z)+.03*smooth((y-1.56)/.05),.022);
  if(z>.045&&d<.02&&d>-.02&&y>1.60&&y<1.725&&x<.06){let h=0;
   if(y>1.672){const ex=(x-.0315)/(.0172*f.es);if(Math.abs(ex)<1.35){const c=Math.max(0,1-ex*ex),ty=(y-1.6915)/f.es-ex*.0014*f.tilt,up=ty-.0053*Math.pow(c,.80)*(1-.12*ex),dn=-.0043*Math.pow(c,.95)*(1+.18*ex)-ty,q=smooth((1.35-Math.abs(ex))/.4),ins=Math.max(up,dn);
     h+=q*(-.0016*smooth((.0006-ins)/.0014)-.0010*GS(up,.0052,.0018)+.0010*GS(up,.0018,.0022)+.0004*GS(dn,.0016,.0016))}}
   else if(y<1.652&&x<.034){const X=x/.0232,c=Math.max(0,1-X*X),Y=y-1.6335-.0017*X*X,u=.0080*f.lp*Math.pow(c,.85)+.0004,l=.0098*f.lp*Math.pow(c,.75)+.0004,t=Math.pow(c,.55);
     h+=Y>0?.0042*t*GS(Y/u,.48,.46):.0044*t*GS(-Y/l,.46,.46);h-=.0014*GS(Y,0,.0010)*smooth((1.05-X)/.2)+.0009*GS(x,0,.0028)*GS(y,1.6470,.0040)+.0010*GS(x,.0250,.0032)*GS(y,1.6350,.0035)}
   d-=h*smooth((z-.045)/.02)}
  return d+.0012*smooth((1.545-y)/.016)}}
const spaced=(a,b,h)=>{const T=[a];while(T[T.length-1]<b)T.push(T[T.length-1]+h(T[T.length-1]));return T};
const FGR=()=>[FG[0],FG[1],spaced(-.13,.13,z=>z>.045?.0022:z>-.028&&z<.018?.0026:.0050)];
const halfX=[0,...spaced(.0011,.1,x=>x<.046?.0020:Math.min(.005,.0020+(x-.046)*.12))],FG=[[...halfX.slice(1).map(v=>-v).reverse(),...halfX],spaced(1.500,1.828,y=>y>1.612&&y<1.704?.0019:y>1.595&&y<1.722?.0026:.0048),spaced(-.13,.13,z=>z>.045?.0024:.0050)];
const nz=(x,y,z)=>Math.sin(x*1.7+Math.sin(y*1.3)*1.5)*Math.sin(y*1.9+z*.8)*Math.sin(z*1.5+x*.6);
// Hair grows out of the scalp, so it thins to nothing at the hairline instead of ending in a hard edge.
function hairField(o,head){const s=o.hair;return(x,y,z)=>{const d=head(x,y,z),ax=Math.abs(x),a=az(x,z),m=y-(o.fem&&s==='long'?Math.min(tab(HL,a),lerp(1.80,1.655,smooth((a-.75)/.5))):o.fem&&o.face.real&&a>1.25?Math.min(tab(HL,a),earLine(a)):tab(HL,a));const lf=o.fem&&s==='long';let g=smooth(m/(lf?.011:.022)),t=-1;
  if(s==='short'||s==='crop'){const top=smooth((y-1.735)/.05);t=(s==='crop'?.0035+.0060*top:.007+.013*top)*g;t+=g*(s==='crop'?.0022*Math.sin((x*.9+.12*z)*560+nz(x*40,y*40,z*40)*2)*top:.0042*nz(x*150,y*150,z*150)*(.4+top))}
  else if(s==='mohawk'){const c=1-smooth((ax-.011)/.013);t=c*g*(.034+.0045*Math.sin((z-y*.35)*330)+.003*nz(x*200,y*60,z*200))}
  else if(s==='long')t=(lf?.0050+.0015*smooth((y-1.735)/.05):.0075+.006*smooth((y-1.735)/.05))*g*(1-.5*smooth((1.69-y)/.04))*smooth(m/.05)+g*.0004*Math.sin(Math.atan2(x-.022,z+.02)*46+nz(x*30,y*30,z*30));
  else{const q=s==='braids'?[ax-.045,y-1.655,z+.1]:[x,y-1.768,z+.13],ang=s==='braids'?Math.atan2(q[1],Math.hypot(q[0],q[2]))*3+a*2:Math.atan2(q[0],q[1]+q[2]*.4);t=(.0075+.0025*smooth((y-1.76)/.04)+(o.fem&&!o.fringe&&s!=='short'&&s!=='braids'?.0075*smooth((y-1.768)/.032):0))*g+g*(o.fem?.00045:.0012)*Math.sin(ang*(s==='braids'?16:34)+nz(x*30,y*30,z*30));if(s==='braids')t-=.005*(1-smooth(ax/.004))*g*smooth((y-1.7)/.02)}
  return d-t+.0022}}
function tailPrims(s,z=-.122){const P=[];
 if(s==='pony')P.push(ell([0,1.772,z],[.019,.018,.019],.012));
 if(s==='twin')P.push(ell([.066,1.768,-.052],[.017,.018,.018],.012));
 if(s==='bun')P.push(ell([0,1.797,-.098],[.036,.034,.036],.01),rc([0,1.772,-.095],[0,1.785,-.1],.022,.026,.012));
 if(s==='braids')for(let i=0;i<11;i++){const y=1.655-i*.0225,r=.0165-.0007*i;P.push(ell([.046+(i%2?.0055:-.0055)+i*.0008,y,-.103-.003*Math.sin(i)],[r*.82,.0165,r],.005))}
 return P.length?P:null}
function openHandPrims(){ // same palm with the fingers spread flat, for a hand planted on the mat
 const P=[rc([-.050,0,0],[.022,0,.001],.0222,.0228,.024),ell([.045,-.002,0],[.05,.038,.0145],.02),ell([.028,.026,.005],[.026,.016,.013],.014),ell([.03,-.027,.004],[.028,.012,.011],.012)];
 for(let i=0;i<4;i++){const y=.029-.0195*i,l=[.074,.083,.077,.060][i],r=[1,1.03,1,.88][i],sp=[.20,.05,-.09,-.26][i];P.push(ell([.081-(i==3?.004:0),y,-.004],[.0115,.0098*r,.0100],.007),rc([.080,y,-.001],[.080+l*.5,y+l*.5*sp,-.004],.0092*r,.0085*r,.005),rc([.080+l*.5,y+l*.5*sp,-.004],[.080+l,y+l*sp,.004],.0085*r,.0066*r,.003))}
 P.push(rc([.02,.028,.006],[.050,.058,.008],.0128,.0102,.012),rc([.050,.058,.008],[.076,.077,.008],.0100,.0078,.003));return P}
function handPrims(){ // local: x along arm, y toward thumb side (up), z = palm normal (+)
 const P=[rc([-.050,0,0],[.022,0,.001],.0222,.0228,.024),ell([.045,-.002,0],[.05,.037,.0155],.02),ell([.028,.026,.006],[.026,.016,.014],.014),ell([.03,-.027,.005],[.028,.012,.012],.012)];
 for(let i=0;i<4;i++){const y=.029-.0195*i,l=[.037,.042,.039,.031][i],r=[1,1.03,1,.88][i];P.push(ell([.081-(i==3?.004:0),y,-.004],[.0115,.0098*r,.0105],.007),rc([.082,y,.0],[.082+l*.72,y*.97,l*.62],.0092*r,.0086*r,.004),rc([.082+l*.72,y*.97,l*.62],[.082+l*.5,y*.95,l*1.25],.0087*r,.0078*r,.0025),rc([.082+l*.5,y*.95,l*1.25],[.082+l*.12,y*.95,l*1.45],.0078*r,.0066*r,.0025))}
 P.push(rc([.02,.028,.008],[.052,.05,.027],.0128,.0102,.012),rc([.052,.05,.027],[.078,.043,.044],.0098,.0078,.003));return P}
// Pleated skirt: an open cone fitted to the hips, carried by the pelvis at the waist and by the thighs at the hem.
// Hair locks: flat tapered strands that follow the skull, clear the neck and back, then hang from a swinging chain.
// short long-hair: it hangs all round the head, so it gets a ring of strands of its own (rig.js) instead of the ponytail's single one
const bobOf=o=>o.hair==='long'&&(o.len||0)>1.5;
function hairLocks(o,out,J,hf,bf){let sd=11+o.name0;const R=()=>(sd=(sd*16807)%2147483647)/2147483647,rr=(a,b)=>a+(b-a)*R(),long=o.hair==='long',wv=o.wave||0,len=o.len||1.36;
 const field=(x,y,z)=>Math.min(hf(x,y,z),y<1.62?bf(x,y,z):9),clear=(p,m)=>{for(let k=0;k<6;k++){const d=field(...p);if(d>=m)break;const e=.004,g=V.norm([field(p[0]+e,p[1],p[2])-field(p[0]-e,p[1],p[2]),field(p[0],p[1]+e,p[2])-field(p[0],p[1]-e,p[2]),field(p[0],p[1],p[2]+e)-field(p[0],p[1],p[2]-e)]);p=V.mad(p,g,(m-d)*.8)}return p},snap=(p,m)=>{for(let k=0;k<7;k++){const e=.004,d=hf(...p),g=V.norm([hf(p[0]+e,p[1],p[2])-hf(p[0]-e,p[1],p[2]),hf(p[0],p[1]+e,p[2])-hf(p[0],p[1]-e,p[2]),hf(p[0],p[1],p[2]+e)-hf(p[0],p[1],p[2]-e)]);p=V.mad(p,g,(m-d)*.8)}return p};
 const T1=J[17][1],T2=J[18][1],lock=(P,w,th,rigid)=>{for(let q=0;q<3;q++)P=P.map((p,i)=>i&&i<P.length-1?V.lerp(p,V.lerp(P[i-1],P[i+1],.5),.6):p);const n=P.length,S=6,base=out.p.length/3,id=.02+.98*R();for(let i=0;i<n;i++){const t=i/(n-1),d=V.norm(V.sub(P[Math.min(i+1,n-1)],P[Math.max(i-1,0)]));let nn=V.sub(P[i],[0,P[i][1],-.03]);nn=V.norm(V.sub(nn,V.mul(d,V.dot(nn,d))));const sv=V.cross(d,nn),W=w*(o.fem?.30+.70*smooth(t*(rigid?6:4)):.55+.45*Math.min(1,t*5))*(1-(o.fem&&rigid===1?.70:.45)*t*t*t),H=th*(1-t*t*.8)/* the ends thin out strand by strand in the shader */;
   for(let k=0;k<S;k++){const a=k/S*6.2832,c=Math.cos(a),q=Math.sin(a),p=V.add(P[i],V.add(V.mul(sv,c*W),V.mul(nn,q*H)));out.p.push(...p);out.n.push(...V.norm(V.add(V.mul(sv,c*.45),V.mul(nn,q+.35))));const y=p[1],a1=rigid||bobOf(o)?0:smooth((T1+.012-y)/.05)*(o.hair==='twin'?.45:1),b1=rigid?0:o.hair==='pony'?smooth((T2+.085-y)/.20):smooth((T2+.03-y)/.06);out.b.push(4,17,18,0);out.w.push(1-a1,a1*(1-b1),a1*b1,0);out.m.push(rigid===2?4:rigid?3:4);(out.ht=out.ht||[]).push(out.m.length-1,rigid===3?t*.55:t,id,c)}}
  for(let i=0;i<n-1;i++)for(let k=0;k<S;k++){const a=base+i*S+k,b=base+i*S+(k+1)%S;out.i.push(a,b,a+S,b,b+S,a+S)}};
 const wave=(p,i,ph,am)=>{const s=smooth((1.70-p[1])/.12);return[p[0]+Math.sin(p[1]*52+ph)*am*s,p[1],p[2]+Math.cos(p[1]*47+ph*1.7)*am*s]};
 const bg=long&&o.fringe===1;/* a bob with bangs: combed like the plain one, with the bangs on top */if(long){const sw=o.fringe>1||bg;for(let L=0;L<(sw?2:4);L++)for(const s of[1,-1])for(let i=0;i<34;i++){const a=lerp(1.16,3.13,(i+rr(.1,.9))/34),r0=.076+L*.003,ye=len+rr(-.06,.05)+L*.026+(a<1.7?.05:0),ph=rr(0,6.3),P=[],n=15;for(let k=0;k<n;k++){const t=k/(n-1),y=lerp(1.755-L*.018,ye,t),dn=smooth((1.67-y)/.16),aa=lerp(a,Math.max(a,1.75+.25*(a-1.18)),dn),rad=lerp(r0,.085+L*.009,dn);
    let p=[Math.sin(aa)*rad*s,y,-.012+Math.cos(aa)*rad*1.15-.012*dn];p=wave(p,k,ph,.004+.021*wv);P.push(y>1.67?V.lerp(snap(p,lerp(-.004,.0045+L*.0042,Math.min(1,t*6))),clear(p,sw?.003+L*.002:.0045+L*.0055),dn):clear(p,sw?.003+L*.002:.005+L*.0055))}lock(P,rr(.0044,.0072),.0030)}}
 else if(o.hair==='twin'){for(const s of[1,-1])for(let i=0;i<62;i++){const a=rr(0,6.283),q=.35+.65*Math.sqrt(R()),ye=len+rr(-.05,.05),ph=rr(0,6.3),P=[],n=14;for(let k=0;k<n;k++){const t=k/(n-1),arc=Math.sin(Math.min(1,t*3)*1.57),sp=(.008+.021*Math.sin(Math.min(1,t*1.5)*2.2))*q;let p=[s*(.070+.040*arc)+Math.sin(a)*sp,1.768+.014*Math.sin(Math.min(1,t*6)*3.14)-(1.768-ye)*Math.pow(t,1.2),-.055-.012*arc+Math.cos(a)*sp];p=wave(p,k,ph,.002+.007*wv);P.push(k<2?p:clear(p,.004))}lock(P,rr(.0080,.0115),.0030)}}
 else if(o.hair==='pony'){for(let i=0;i<120;i++){const a=rr(0,6.283),q=.35+.65*Math.sqrt(R()),ye=len+rr(-.05,.05),ph=rr(0,6.3),P=[],n=15;for(let k=0;k<n;k++){const t=k/(n-1),o1=Math.min(1,t*4),arc=Math.sin(Math.min(1,t*3.2)*1.57),spread=(.010+.024*Math.sin(Math.min(1,t*1.5)*2.2))*q;let p=[Math.sin(a)*spread,J[17][1]+.018*Math.sin(Math.min(1,t*6)*3.14)-(J[17][1]-ye)*Math.pow(t,1.25),J[17][2]-.005-.045*arc+Math.cos(a)*spread];p=wave(p,k,ph,.002+.007*wv);P.push(k<2?p:clear(p,.004))}lock(P,rr(.0085,.0125),.0030)}}
 if(o.hair==='crop'&&!o.fem)for(let L=0;L<3;L++)for(let i=0;i<(L?120:90);i++){/* from the forehead back over the crown */const u=Math.pow(R(),.8),sx=rr(-1,1),zz=lerp(.066,-.088,u),xw=.050*Math.sqrt(Math.max(.05,1-Math.pow((zz+.008)/.100,2))),x0=sx*xw,part=-.018,lean=(x0-part)*lerp(.55,.30,u),H=lerp(.044,.020,Math.pow(u,.8))*rr(.72,1.12)*(1-.45*sx*sx),bk=lerp(.050,.040,u)*rr(.8,1.2),c=rr(-.010,.010);let p0=snap([x0,lerp(1.785,1.800,Math.sin(Math.min(1,u*1.4)*1.57))-.030*sx*sx,zz],-.004);if(p0[1]<tab(HL,az(p0[0],p0[2]))+.004)p0=snap([p0[0]*.9,tab(HL,az(p0[0],p0[2]))+.006,p0[2]],-.004);const P=[],n=9;for(let k=0;k<n;k++){const t=k/(n-1),e=t*t;P.push(clear([p0[0]+lean*t+c*e,p0[1]+H*Math.sin(Math.min(1,t*1.15)*1.9)*.95,p0[2]-bk*(.25*t+.95*e)+.012*Math.sin(t*3.1)*(1-u)],k?.0030+.0030*L:-.004))}lock(P,rr(.0052,.0088),.0034,2)}
 // Swept hair: strands leave the parting, curve round the forehead and temple, then fall with the rest.
 const part=o.fringe===3?-.36:0;
 if(o.fringe>1||bg)for(const s of[1,-1])for(let L=0;L<3;L++){const N=34;for(let i=0;i<N;i++){const u=(i+rr(.1,.9))/N,a1=lerp(.93,2.95,u)+L*.02,f=Math.min(1,u/.42),ye=(f<1?lerp(1.555,len+.04,f):len)+rr(-.03,.03),ph=rr(0,6.3),P=[],n=18,
   px=Math.sin(part)*.075*(1-u)-s*rr(.001,.005),S=[px,1.815,lerp(.050,-.085,Math.pow(u,.85))],yt=lerp(1.698,1.722,f),T=[Math.sin(a1)*.080*s,yt,-.012+Math.cos(a1)*.098];
   for(let k=0;k<n;k++){const t=k/(n-1),v=Math.min(1,t/.40),q=smooth(v)*.6+v*.4,y=t<.4?S[1]+(yt-S[1])*Math.pow(v,lerp(1.45,1.8,Math.min(1,u*3)))+.006*Math.sin(v*3.14):lerp(yt,ye,(t-.4)/.6),dn=smooth((t-.4)/.35);
    let p=[lerp(S[0],T[0],Math.pow(Math.sin(q*1.5708),lerp(1.15,1,Math.min(1,u*3)))),y,lerp(S[2],T[2],1-Math.cos(q*1.5708))];if(a1>1.9)p[2]-=.02*dn;p=wave(p,k,ph,(.003+.018*wv)*smooth((t-.35)/.4));
    P.push(y>1.67?V.lerp(snap(p,.0030+L*.0024+.0075*Math.sin(v*3.0)*lerp(.25,1,Math.min(1,u*3))),clear(p,.007+L*.004),smooth((1.70-y)/.03)):clear(p,.0065+L*.0045))}lock(P,rr(.0048,.0074),.0028)}}
 if(o.fringe>1)for(const s of[1,-1]){const side=o.fringe===3,big=side&&s>0,N=big?64:side?30:50;for(let i=0;i<N;i++){const u=(i+rr(.1,.9))/N,A0=part-s*rr(.0,.05),A1=part+s*lerp(.06,big?1.0:.80,u),A2=s*lerp(1.02,1.22,Math.pow(u,.8)),y1=lerp(1.758,1.800,u),y2=lerp(1.664,1.752,u)+rr(-.008,.006),P=[],n=14;
  for(let k=0;k<n;k++){const t=k/(n-1),a=(1-t)*(1-t)*A0+2*t*(1-t)*A1+t*t*A2,y=(1-t)*(1-t)*1.812+2*t*(1-t)*y1+t*t*y2;P.push(snap([Math.sin(a)*.078,y,-.012+Math.cos(a)*lerp(.050,.1,Math.min(1,t*2.6))],.0040*(1-t*t)-.001+((big?.012:.0110)*lerp(1,.30,u))*Math.sin(t*3.05)+.0014*(i%4)*(1-t*t*t)))}lock(P,rr(.0040,.0064),.0024,1)}}
 if(o.fringe<=1)for(const s of[1,-1])for(let i=0;i<(bg?46:(o.frame||0)*10);i++){const N=bg?46:(o.frame||0)*10,u=i/(N-1),P=[],a0=lerp(.50,1.20,u),ph=rr(0,6),ye=lerp(1.60,1.655,Math.abs(u-.35)/.65)+(o.fem?rr(-.034,.022):rr(-.014,.010));/* with no bangs they part in the middle and sweep out past the forehead */const open=!o.fringe&&!bg;for(let k=0;k<12;k++){const t=k/11,y=open?lerp(1.806,ye,Math.pow(t,1.45)):lerp(1.792,ye,t),a1=a0-.10+(.34-.14*u)*Math.sin(t*2.0)+.12*smooth((t-.5)*2)*(1-u),a=open?lerp(lerp(.03,.62,u),Math.max(a1,.74+.3*u),Math.sin(Math.min(1,t*2.1)*1.5708)):a1;let p=[Math.sin(a)*.076*s,y,-.012+Math.cos(a)*.092];p=wave(p,k,ph,.0015+.004*wv);P.push(y>1.68?snap(p,-.007+.0112*smooth(t*3.2)+.005*Math.sin(Math.min(1,t*1.8)*2.6)+.0012*(i%3)):clear(p,.0062+.0012*(i%3)))}lock(P,rr(.0050,.0082),.0019,1)}
 // soft full fringe with uneven, feathered tips, longer at the sides
 if(o.fringe===1)for(let i=0;i<(bg?110:80);i++){const u=(i+rr(.2,.8))/(bg?110:80),v=u*2-1,P=[],a0=v*.30,a1=v*1.0+rr(-.05,.05),ye=1.7225-.046*Math.pow(Math.abs(v),2.8)+(o.fem?rr(-.013,.012):rr(-.004,.010))+(R()<.16?.010:0);for(let k=0;k<11;k++){const t=k/10,a=lerp(a0,a1,Math.pow(t,.85)),y=lerp(1.804,ye,Math.pow(t,1.2));P.push(snap([Math.sin(a)*.078,y,-.012+Math.cos(a)*lerp(.05,.1,Math.min(1,t*2))],-.005+.0075*smooth(t*4)+.0060*Math.sin(Math.min(1,t*1.35)*2.0)+.0014*(i%4)))}lock(P,rr(.0058,.0092),.0018,1)} // loose strands: thin ones that stray from the tail, and a few over the crown
 if(o.fem&&o.hair==='pony'){for(let i=0;i<46;i++){const a=rr(0,6.283),q=1.02+.55*R(),ye=len+rr(-.10,.10),ph=rr(0,6.3),P=[],n=13;for(let k=0;k<n;k++){const t=k/(n-1),arc=Math.sin(Math.min(1,t*3.2)*1.57),sp=(.010+.026*Math.sin(Math.min(1,t*1.5)*2.2))*q;let p=[Math.sin(a)*sp,J[17][1]+.018*Math.sin(Math.min(1,t*6)*3.14)-(J[17][1]-ye)*Math.pow(t,1.25),J[17][2]-.005-.045*arc+Math.cos(a)*sp];p=wave(p,k,ph,.005+.012*wv);P.push(k<2?p:clear(p,.005))}lock(P,rr(.0011,.0022),.0009)}
 }
 // hair pulled back: locks run from the hairline over the head to where it is tied
 if(o.fem&&(o.hair==='pony'||o.hair==='twin'||o.hair==='bun'||o.hair==='crop')){const C=[0,1.700,-.015];for(let L=0;L<2;L++)for(const s of[1,-1])for(let i=0;i<76;i++){const a=lerp(.0,o.hair==='crop'?1.75:3.12,(i+rr(.05,.95))/76),y0=o.fringe===1&&a<.95?lerp(1.800,tab(HL,a)+.004,smooth((a-.38)/.34)):Math.max(tab(HL,a),a>1.2&&a<1.98?1.732:0)+.004+L*.012,T=o.hair==='crop'?[s*(.006+.060*Math.pow(Math.min(1,a/2.1),.8)),lerp(1.700,1.655,Math.min(1,a/2.1)),-.110+.035*Math.min(1,a/2.1)]:o.hair==='twin'?[s*.064,1.772,-.050]:o.hair==='bun'?[s*.012,1.792,-.078]:[s*.008,J[17][1]+.004,J[17][2]+.016],A=V.norm(V.sub(snap([Math.sin(a)*.078*s,y0,-.012+Math.cos(a)*.095],.001),C)),B=V.norm(V.sub(T,C)),P=[],n=12,lift=rr(.0085,.0112)+L*.0010;for(let k=0;k<n;k++){const t=k/(n-1),d=V.norm(V.lerp(A,B,t));P.push(snap(V.mad(C,d,.108),lerp(-.004,lift,smooth(t*3.6))))}lock(P,rr(.0052,.0088),.0015,3)}}
}
const CN=32,CM=6; // cloth sheet: columns round the waist, rows down to the hem
function skirt(o,out,J,bf){const N=240,M=24,y0=o.sk0||1.045,y1=o.sk1||.80,base=out.p.length/3,KT=o.kit,tight=KT&&KT.bot===1,plain=tight||KT&&KT.bot===7,ruf=KT&&KT.bot===8,FLR=KT?(tight?(10-KT.bt)*.0050:KT.bot===7?.022+(10-KT.bt)*.014:ruf?.016+(10-KT.bt)*.008:.034*(.10+(10-KT.bt)*.30)):.034,W0=KT&&o.belt||o.fit===7&&o.thigh>1.2?-.0005:tight?.0025:.0055,W1=tight?.0050:.0125,hit=(a,y)=>{let r=.34;const s=Math.sin(a),c=Math.cos(a);for(let i=0;i<48;i++){const d=bf(r*s,y,r*c);if(d<.0015)break;r-=Math.max(d*.7,.001);if(r<.03)break}return r};
 const V0=[],R=[];for(let j=0;j<=M;j++){R[j]=[];for(let i=0;i<N;i++)R[j][i]=hit(i/N*6.2832,lerp(y0,y1,j/M))}
 for(let i=0;i<N;i++)for(let j=1;j<=M;j++)R[j][i]=Math.max(R[j][i],R[j-1][i]-(tight?.0024:0)); // hang straight from the widest point
 for(let j=0;j<=M;j++){const t=j/M;for(let k=0;k<2;k++)R[j]=R[j].map((v,i,a)=>{let s=0;for(let q=-9;q<=9;q++)s+=a[(i+q+N)%N];return Math.max(v,s/19)})}
 for(let k=0;k<30;k++)for(let i=0;i<N;i++){let p=R[0][i];for(let j=1;j<M;j++){const v=R[j][i];R[j][i]=Math.max(v-.0004,(p+2*v+R[j+1][i])/4);p=v}}
 out.skirt=[];for(let j=0;j<=CM;j++)for(let i=0;i<CN;i++){const t=j/CM,q=i/CN*N,q0=Math.floor(q),L=R[j*M/CM],a=i/CN*6.2832,r=lerp(L[q0],L[(q0+1)%N],q-q0)+lerp(W0,W1,smooth(t*5))+t*FLR;out.skirt.push(r*Math.sin(a),lerp(y0,y1,t),r*Math.cos(a))}
 for(let j=0;j<=M;j++)for(let i=0;i<N;i++){const t=j/M,a=i/N*6.2832,ph=(i%8)/8,pl=ph<.72?ph/.72:(1-ph)/.28,band=t<.12||plain?0:1,r=R[j][i]+lerp(W0,W1,smooth(t*5))+t*FLR+band*(.003+.012*t)*(pl-.4),y=lerp(y0,y1,t);V0.push([r*Math.sin(a),y,r*Math.cos(a)])}
 for(let j=0;j<=M;j++)for(let i=0;i<N;i++){const g=(a,b)=>V0[clamp(a,0,M)*N+(b+N)%N],p=g(j,i),n=V.norm(V.cross(V.sub(g(j+1,i),g(j-1,i)),V.sub(g(j,i+1),g(j,i-1)))),t=smooth((j/M-.05)/.95)*.84,l=smooth((p[0]+.12)/.24);
  const pt=j/M,pj=q=>{if(ruf){const f=(pt*3)%1||(pt?1:0);return pt<.04?0:.013*smooth(f*1.3)*(1+.45*Math.sin(((q+N)%N)*2*Math.PI*20/N+Math.floor(pt*2.999)*2))-.002}const ph=((q+N)%8)/8;return(pt<.12||plain?0:(.003+.012*pt)*((ph<.72?ph/.72:(1-ph)/.28)-.4))};out.p.push(...p);out.n.push(...n);out.b.push(0,0,0,0);out.w.push(i/N*CN,pt*CM,pj(i),(pj(i+1)-pj(i-1))/(2*CN/N));out.m.push(5)}
 for(let j=0;j<M;j++)for(let i=0;i<N;i++){const a=base+j*N+i,b=base+j*N+(i+1)%N;out.i.push(a,a+N,b,b,a+N,b+N)}}
// Loose cropped tank: hugs the shoulders and bust, then hangs straight down off them. The neckline, armholes and hem are cut in the shader.
function tank(o,push,bw,bf){const T=[...torsoF(o.bust),ell([0,o.bust?1.338:1.322,o.bust?.076:.058],[o.bust?.034:.040,o.bust?.036:.046,.0460],o.bust?.020:.030),ell([.070,1.375,-.066],[.054,.064,.027],.035)],yb=1.322,f=(x,y0,z)=>{const y=Math.max(y0,1.172)/* below here it falls straight */,ax=Math.abs(x),lo=clamp((yb-y)/.15,0,1),a=Math.atan2(x,z),ty=y>yb?y:yb-(yb-y)*lerp(.92,o.bust?.52:.62,lo);let d=sdf(T,ax,ty,z);if(ty>1.32&&ax<.175)d=smin(d,bf(ax,ty,z)+.03*(1-smooth((ty-1.335)/.075)),.02);if(y0<1.172&&ax<.175)d=smin(d,bf(ax,y0,z)+.012-.018*smooth((1.172-y0)/.05)+.0070+.0095,.015);
  return d-(.0070+.0095*smooth(lo)+smooth(lo)*(.0045*Math.sin(a*7+1.3)+.0030*Math.sin(a*12-y*9)))};
 const g=nets(f,[-.19,1.036,-.17],[.19,1.545,.20],.0062);push(f,g.P,g.I,7,p=>bw([p[0],p[1]<1.30?lerp(p[1],1.30,.5):p[1],p[2]]),null,.004)}
// the parts of a top that stand off the body in front: the knot of the tie-front (15), or the crossed laces and bow of the lace-up (16)
function topFront(T,push,bw,bf){const sf=(x,y)=>{let z=.20;for(let i=0;i<60;i++){const d=bf(x,y,z);if(d<.0004)break;z-=d*.8}return z},P=[],cap=(a,b,r0,r1,k=.004)=>P.push(rc(a,b,r0,r1,k)),p=(x,y,o)=>[x,y,sf(x,y)+o];
 if(T===15){const z=Math.max(sf(.020,1.268),sf(.026,1.262))-.002;P.push(ell([0,1.263,z+.003],[.0135,.0150,.0115],.004));
  for(const g of[1,-1]){cap([g*.008,1.265,z],p(g*.040,1.272,-.002),.0085,.0100,.007);const e=p(g*.036,1.196,.007);for(const q of[-1,0,1])cap([g*.005,1.256,z+.001],[e[0]+q*.0070,e[1]+(q===0?-.006:0),e[2]],.0052,.0042,.004)}}
 else{const Y=[1.250,1.274,1.298,1.322,1.346],e=y=>laceGap(y)+.0045,E=Y.map(y=>[p(e(y),y,.0024),p(-e(y),y,.0024)]);for(let i=0;i<4;i++)for(const s of[0,1])cap(E[i][s],E[i+1][1-s],.0021,.0021,.001);
  const t=E[4],z=(t[0][2]+t[1][2])/2+.001;cap(t[0],[0,1.353,z],.0021,.0021,.001);cap(t[1],[0,1.353,z],.0021,.0021,.001);P.push(ell([0,1.353,z+.001],[.0052,.0050,.0048],.002));
  for(const g of[1,-1]){const L=[[0,1.353],[.012,1.3635],[.0225,1.3600],[.0215,1.3510],[.010,1.3500],[0,1.353]].map(v=>[g*v[0],v[1],z+.0015]);for(let i=0;i<5;i++)cap(L[i],L[i+1],.0021,.0021,.001);cap([0,1.352,z+.001],[g*.013,1.326,z+.003],.0021,.0019,.001)}}
 const f=(x,y,z)=>sdf(P,x,y,z),g=nets(f,[-.056,1.180,.045],[.056,1.375,.190],T===15?.0026:.0018);push(f,g.P,g.I,8,bw,null,.0008)}
const laceGap=y=>.012+.018*smooth((y-1.250)/.11);
// without a skirt over them, wide hips need a smooth line from the waist down
const HIPS=loft([[1.215,.018,-.002,.016,.018,.016],[1.180,.024,-.002,.027,.030,.026],[1.145,.030,-.001,.039,.043,.037],[1.115,.036,-.001,.050,.054,.047],[1.075,.044,-.002,.066,.066,.060],[1.045,.053,-.003,.080,.072,.072],[1.015,.064,-.004,.093,.077,.082],[.98,.075,-.005,.104,.082,.091],[.94,.083,-.006,.110,.086,.096],[.87,.092,-.004,.098,.084,.090]],.045);
const SPORT=[rc([0,1.350,.088],[0,1.272,.086],.030,.030,.02)];
const KITPC=new Map();
function buildBody(o){const J=makeSkel(o),K=o.kit,SH=K&&SHOES[K.shoe];let out={p:[],n:[],b:[],w:[],m:[],i:[]};
 const push=(f,P,I,mat,bw,map,e=.0025)=>{const base=out.p.length/3;for(let k=0;k<P.length;k+=3){const x=P[k],y=P[k+1],z=P[k+2],c=f(x,y,z);
   let n=V.norm([f(x+e,y,z)-f(x-e,y,z),f(x,y+e,z)-f(x,y-e,z),f(x,y,z+e)-f(x,y,z-e)]),p=[x-n[0]*c*.8,y-n[1]*c*.8,z-n[2]*c*.8];
   if(map){p=map(p);n=V.norm(V.sub(map(n),map([0,0,0])))}
   const s=bw(p);out.p.push(...p);out.n.push(...n);out.b.push(...s[0]);out.w.push(...s[1]);out.m.push(mat)}for(const i of I)out.i.push(base+i)};
 // builds the left one of a pair and mirrors it
 const pair2=(f,lo,hi,st,mat,e)=>{const g=nets(f,lo,hi,st),n=g.I.length;push(f,g.P,g.I,mat,bw,null,e);const P=g.P.map((v,i)=>i%3?v:-v),I=new Array(n);for(let i=0;i<n;i+=3){I[i]=g.I[i];I[i+1]=g.I[i+2];I[i+2]=g.I[i+1]}push(f,P,I,mat,bw,null,e)};
 const mir=P=>(x,y,z)=>sdf(P,Math.abs(x),y,z);
 // skin weights
 const seg=(a,b,p)=>{const d=V.sub(b,a),l=V.dot(d,d)||1,t=clamp(V.dot(V.sub(p,a),d)/l,0,1);return V.dist(p,V.mad(a,d,t))};
 const segs=(sx)=>{const L=sx>0?'L':'R',g=(k)=>J[B[k+L]];return[
  [0,[-.06*1,.965,0],[.06,.965,0],.15],[1,[0,1.09,0],[0,1.14,0],.14],[2,[-.055,1.33,-.01],[.055,1.33,-.01],.165],[3,[0,1.5,-.02],[0,1.6,0],.07],
  [B['ua'+L],V.mad(g('ua'),ARMD,.03),V.mad(g('fa'),ARMD,-.02),.062],[B['fa'+L],V.mad(g('fa'),ARMD,.02),g('ha'),.05],
  [B['th'+L],V.add(g('th'),[0,-.07,0]),V.add(g('sh'),[0,.02,0]),.09],[B['sh'+L],V.add(g('sh'),[0,-.02,0]),V.add(g('ft'),[0,.04,0]),.062],[B['ft'+L],V.add(g('ft'),[0,-.02,-.01]),V.add(g('ft'),[0,-.045,.13]),.055]]};
 const wrist=(d,L,h)=>{const s=L?'L':'R',t=smooth((d+.20)/.14),u=smooth((d+.060)/.080),v=h?smooth(d/.042):0;return[[B['fa'+s],(1-t)*(1-u)],[B['tw'+s],t*(1-u)],[B['wr'+s],u*(1-v)],[h||0,v]].filter(x=>x[1]>1e-4)};
 const SL=segs(1),SR=segs(-1),bw=p=>{const L=p[0]>=0,ax=Math.abs(p[0]),W=new Map(),add=(k,w)=>w>1e-4&&W.set(k,(W.get(k)||0)+w),k=n=>B[n+(L?'L':'R')];
   // split a two-bone blend through a half-angle bone, which keeps the bend round
   const pair=(a,h,b,u,w)=>{if(u<.5){add(a,(1-2*u)*w);add(h,2*u*w)}else{add(h,(2-2*u)*w);add(b,(2*u-1)*w)}};
   const at=(ax-J[5][0])*ARMD[0]+(p[1]-J[5][1])*ARMD[1];
   // hip: the front of the thigh stays whole right up to the crease, so it folds against her belly at full thickness; the back stretches over a longer way
   const hipU=(y,z)=>lerp(smooth((1.035-y)/.32),o.kit?smooth((lerp(1.022,1.004,smooth((ax-.07)/.06))-y)/lerp(.180,.118,smooth((ax-.07)/.06))):smooth((1.000-y)/.105),o.kit?smooth((z+lerp(.045,.012,smooth((ax-.09)/.05)))/.075):smooth((z+.045)/.075))*(o.kit?lerp(smooth((ax+lerp(-.018,.006,smooth((z+.062)/.072)))/lerp(.105,.092,smooth((z+.062)/.072))),1,smooth((lerp(.858,.885,smooth((z+.062)/.072))-y)/lerp(.196,.130,smooth((z+.062)/.072)))):lerp(smooth(ax/.055),1,smooth((.865-y)/.05)));
   if(p[1]<.78&&p[1]>.66&&ax<.3){pair(0,k('hi'),k('th'),Math.max(o.kit?0:.5,hipU(p[1],p[2])),1)}
   else if(p[1]<.78&&ax<.3){const y=p[1];if(y>.3)pair(k('th'),k('kn'),k('sh'),o.kit?/* the back of the knee folds in one tight crease, the front stays round */lerp(smooth((.60-y)/.19),smooth((.565-y)/.122),smooth((.010-p[2])/.045)):smooth((.60-y)/.19),1);else pair(k('sh'),k('an'),k('ft'),smooth((.185-y)/.145),1)}
   // the lower forearm turns along with the hand, and the wrist bends in one smooth curve instead of at a joint
   else if(at>.34&&ax>.235)for(const[b,w]of wrist(at-.54,L,0))add(b,w);
   else if(at>.16&&ax>.235)pair(k('ua'),k('el'),k('fa'),smooth((at-.215)/.14),1);
   else{const a=(L?SL:SR).map(s=>[s[0],Math.pow(seg(s[1],s[2],p)/s[3]+.02,-6)]);const t=a.reduce((s,v)=>s+v[1],0);let hp=0,ht=0;for(const[b,v]of a){if(b===0)hp=v/t;else if(b===k('th'))ht=v/t;else add(b,v/t)}const s=hp+ht;if(s>1e-4)pair(0,k('hi'),k('th'),ax<.3&&p[1]<1.08?hipU(p[1],p[2]):smooth(ht/s),s)}
   const e=[...W].sort((x,y)=>y[1]-x[1]).slice(0,4),t=e.reduce((s,v)=>s+v[1],0);while(e.length<4)e.push([0,0]);return[e.map(v=>v[0]),e.map(v=>v[1]/t)]};
 const parts=[],fresh=()=>({p:[],n:[],b:[],w:[],m:[],i:[]});
 // with a kit, each piece of the mesh is kept, so changing the shoes does not rebuild her face
 const piece=(key,f)=>{if(!K){f();return}let c=KITPC.get(key);if(c)KITPC.delete(key);else{const keep=out;out=fresh();f();c={p:new Float32Array(out.p),n:new Float32Array(out.n),b:new Uint8Array(out.b),w:new Float32Array(out.w),m:new Float32Array(out.m),i:new Uint32Array(out.i),skirt:out.skirt,mo:out.mo,ht:out.ht,mrs:out.mrs,ga:out.ga};out=keep}KITPC.set(key,c);if(KITPC.size>26)KITPC.delete(KITPC.keys().next().value);if(c.skirt)out.skirt=c.skirt;parts.push(c)};
 const bp=bodyPrims(o,J).concat((o.fit===9||o.fit===7||K)&&(o.thigh||1)>1.2?[HIPS]:[]),step=(a,b,y)=>smooth((y-a)/(b-a)),fit=o.fit,
  bt=o.boot||.335,gear=(y,x)=>{if(K)return 0;if(wd&&y>.62&&!(o.belt&&y>1.0&&y<1.055&&wd[0]===4))return 0;if(y>1.0&&y<1.055&&o.belt)return .005*step(1.0,1.008,y)*(1-step(1.047,1.055,y));if(y>(fit===5||fit===8?.77:.62))return 0;let t=.0035*(1-step(bt-.008,bt+.002,y));if(!o.nopad&&fit!==2&&fit!==4&&fit!==5&&fit!==7&&fit!==8&&fit!==9)t+=.0065*step(.442,.456,y)*(1-step(.57,.584,y));if(fit===5||fit===8)t+=.0022*(1-step(.742,.75,y));return t}, // boots and knee pads sit proud of the skin
  // how far Dane's loose clothes hang off him
  wd=o.dk,cloth=(a,y,z)=>{const at=(a-J[5][0])*ARMD[0]+(y-J[5][1])*ARMD[1],w=Math.atan2(z,a),arm=a>.24&&y>.95||a>.205&&at>.03&&y>1.2;let t=0;if(wd[0]===1||wd[0]===3){const s=wd[0]===1?.170:.462;if(arm||at>-.03&&a>.17)t=Math.max(t,(.0105+(wd[0]===1?.006*smooth(at/.12):-.004*smooth((at-.38)/.08))+.0022*Math.sin(at*85+w*2))*(1-step(s-.004,s+.002,at)))}
   if(!arm&&wd[0]<4){const lo=.935,up=wd[0]===2?1.452:1.478;t=Math.max(t,(.0060+(wd[0]===2?.004:.010)*step(1.30,1.16,y)*(1+.22*Math.sin(w*5+y*24)+.12*Math.sin(y*58-w*4)))*step(lo-.002,lo+.004,y)*(1-step(up-.035,up,y)))}
   if(a<.26&&y<1.05){if(wd[1]===1){const cf=.345;t=Math.max(t,(.0085+.010*step(cf+.02,cf+.11,y)*(1+.25*Math.sin(y*43+w*3+Math.sin(y*17))+.10*Math.sin(y*76-w*5))*lerp(.25,1,step(1.03,.88,y)))*step(cf-.004,cf+.003,y)*(1-step(1.036,1.044,y)))}else if(wd[1]===3)t=Math.max(t,(.004+.016*step(1.02,.66,y)*(1+.18*Math.sin(w*4+y*20)))*step(.602,.608,y)*(1-step(1.036,1.044,y)));else t=Math.max(t,.0022*step(wd[1]===2?.33:.785,wd[1]===2?.336:.792,y)*(1-step(1.036,1.044,y)))}return t},
  tee=wd&&(wd[0]===1||wd[0]===3)?[ell([0,1.18,-.004],[.172,.235,.128],.03),ell([0,1.02,.002],[.166,.16,.126],.05)]:null,
  SKN=Skin.of(o),fig=K&&Skin.field(SKN,'bd'),/* her clothes are built on the figure itself */
  bf=(x,y,z)=>{if(fig&&y>.43)return fig(x,y,z);const a=Math.abs(x);let d0=sdf(bp,a,y,z)-(wd?cloth(a,y,z):0);if(tee&&y>.934&&y<1.44&&a<.24){const w=Math.atan2(z,a);d0=smin(d0,Math.max(sdf(tee,a,y,z)+.0022*Math.sin(w*7+y*19)*step(1.28,1.05,y)+.0016*Math.sin(y*47-w*5)*step(1.30,1.10,y),.937-y),.030)}return d0-(a<.24?gear(y,a):o.elbow&&y>.95?(at=>.005*step(.222,.236,at)*(1-step(.342,.356,at)))((a-J[5][0])*ARMD[0]+(y-J[5][1])*ARMD[1]):0)},xm=J[B.haL][0]+.05;const bridge=K&&!BARE.includes(K.top),bs=K?(x,y,z)=>bridge&&y>1.21&&y<1.42&&z>0&&Math.abs(x)<.075?smin(bf(x,y,z),sdf(SPORT,Math.abs(x),y,z),.030):bf(x,y,z):fit===9?(x,y,z)=>{const a=Math.abs(x);/* fabric thickness, a firm top that spans the middle instead of dipping in, and a waistband */return(y>1.21&&y<1.42&&a<.075&&z>0?smin(bf(x,y,z),sdf(SPORT,a,y,z),.030):bf(x,y,z))-(a<.235||y<1.0?.0022*step(1.222,1.230,y)*(1-step(1.40,1.43,y))+.0016*(1-step(1.040,1.046,y))*step(.118,.124,y):0)}:fit===5||fit===7||fit===8?(x,y,z)=>(fit===7&&o.bust&&y>1.21&&y<1.42&&Math.abs(x)<.075&&z>0?smin(bf(x,y,z),sdf(SPORT,Math.abs(x),y,z),.030):bf(x,y,z))+(fit===8&&y>1.19&&y<1.46&&Math.abs(x)<.17?.005*smooth((y-1.17)/.03)*(1-smooth((y-1.42)/.03)):0)+(y>.74&&y<1.05&&Math.abs(x)<.26?.006*smooth((y-(o.sk1||.8)+.012)/.13)*(1-smooth((y-.995)/.045)):0):bf;let g;const trim=keep=>{const I=[],P=g.P;for(let k=0;k<g.I.length;k+=3){const T=[0,1,2].map(q=>g.I[k+q]*3),R=T.map(a=>Math.hypot(P[a],P[a+2]+.02)),Y=T.map(a=>P[a+1]);if(keep(Math.min(...R),Math.max(...R),Math.min(...Y),Math.max(...Y)))I.push(g.I[k],g.I[k+1],g.I[k+2])}g.I=I};
 // the neck runs from the body into the head with one set of weights on both sides of the join
 const nw=p=>{const t=smooth((p[1]-1.545)/.065),[b,w]=bw([p[0],Math.min(p[1],1.56),p[2]]);if(t<=0)return[b,w];const s=w[0]+w[1]+w[2]||1;return[[4,b[0],b[1],b[2]],[t,(1-t)*w[0]/s,(1-t)*w[1]/s,(1-t)*w[2]/s]]};
 const bare=(x,y,z)=>sdf(bp,Math.abs(x),y,z);
 piece('core|'+(bridge?1:0),()=>{const on=K?(bridge?p=>{/* a firm top spans the middle instead of dipping in: the skin under it is brought straight forward to the cloth */const a=Math.abs(p[0]),w=smooth((.058-a)/.030)*smooth((p[1]-1.215)/.030)*smooth((1.425-p[1])/.045);if(w<.001)return p;let z=.20;for(let i=0;i<60;i++){const d=bs(p[0],p[1],z)+.0025;if(d<.0003)break;z-=d*.8}return z>p[2]?[p[0],p[1],lerp(p[2],z,w)]:p}:null):Skin.onto(bare,bf),mv=new Uint8Array(SKN.body.n);let q=0;const at=Skin.add(out,SKN.body,0,nw,{to:on&&(p=>{const i=q++;if(K?p[1]<1.20||p[1]>1.43||p[2]<0||Math.abs(p[0])>.11:p[1]>1.475)return null;let r=on(p);if(wd){/* loose trousers stay close at the top of the inside leg, where both legs meet */const a=Math.abs(p[0]),w=smooth((.050-a)/.028)*smooth((p[1]-.62)/.10)*smooth(((p[2]<-.02?.872:.945)-p[1])/.04);if(w>.001)r=V.lerp(r,p,w)}if(V.dist(r,p)<2e-4)return null;mv[i]=1;return r})});if(K&&bridge){const w=Skin.ease(out,at,SKN.body.n,(x,y,z)=>z>.02?smooth((.100-Math.abs(x))/.030)*smooth((y-1.185)/.020)*smooth((1.275-y)/.030):0,22);for(let i=0;i<w.length;i++)if(w[i]>.001)mv[i]=1}if(K)Skin.evenW(out,at,SKN.body.n,(a,y,z)=>smooth((.150-a)/.040)*smooth((y-.640)/.050)*smooth((.935-y)/.040)*smooth((.045-z)/.050),26);if(on)Skin.smooth(out,at,SKN.body.n,0,mv);
   // tight cloth spans the front between the thighs instead of following every dip, so the light runs over it evenly
   if(K)for(let i=at;i<at+SKN.body.n;i++){const a=i*3,x=Math.abs(out.p[a]),y=out.p[a+1],z=out.p[a+2],w=.72*smooth((.082-x)/.060)*smooth((y-.835)/.040)*smooth((1.0-y)/.06)*smooth((z+.030)/.055);if(w<.002)continue;const q=V.norm(V.lerp([out.n[a],out.n[a+1],out.n[a+2]],[out.n[a]*.5,.10,1],w));out.n[a]=q[0];out.n[a+1]=q[1];out.n[a+2]=q[2]}});
 piece('foot|'+(SH?(SH.flat?1:0)+'|'+K.shoe:''),()=>{if(!o.heel){g=nets(bf,[-.190,-.016,-.115],[.190,.262,.215],.0046);push(bf,g.P,g.I,0,bw,null,.0025);return}
  // inside a closed shoe there is no need for toes, or for a foot at all where a boot hides it
  const flat=SH&&SH.flat,top=SH&&SH.shell==='full'?SH.top-.022:-9,toe=SH&&!SH.toes;Skin.add(out,flat?SKN.footF:SKN.footA,0,bw,{keep:(P,a,b,c)=>Math.max(P[a+1],P[b+1],P[c+1])>top&&!(toe&&Math.min(P[a+2],P[b+2],P[c+2])>.088)})});
 const rig=k=>()=>[[k,0,0,0],[1,0,0,0]];
 const h0=Skin.field(SKN),hf=(x,y,z)=>{const t=smooth((y-1.530)/.030);return t>=1?h0(x,y,z):t<=0?bf(x,y,z):lerp(bf(x,y,z),h0(x,y,z),t)};
 const fc=o.fc||{},nth=(k,i)=>SKN[k+(i||'')];/* lash and brow styles: each is a set of hairs of its own */
 piece('head|'+[o.hair==='long'?1:0,fc.lash||0,fc.brow||0],()=>{out.mrs=[];const hairs=(m,mat,w,x)=>{if(m)out.mrs.push([Skin.add(out,m,mat,w,x),m.n,m.row||m.at||0])};out.mo=Skin.add(out,SKN.head,1,nw,{to:o.hair==='long'?p=>{/* long hair holds the ears flat */const a=Math.abs(p[0]),w=smooth((.030-p[2])/.016)*smooth((p[2]+.075)/.02)*smooth((p[1]-1.628)/.015)*smooth((1.738-p[1])/.015),x=lerp(a,Math.min(a,.0665+(a-.0665)*.22),w);return[p[0]<0?-x:x,p[1],p[2]]}:null});out.mrs.push([out.mo,SKN.head.n,0]);hairs(nth('lash',fc.lash),10,rig(4));hairs(nth('brow',fc.brow),12,rig(4));hairs(SKN.teeth,11,rig(4));if(o.beard)hairs(SKN.stache,12,rig(4));Skin.add(out,Skin.eyes(SKN),9,rig(4))
 });const sprout=on=>{/* hair only where it grows: the rest of the shell would lie hidden under the skin */const I=[],P=g.P,ok=new Uint8Array(P.length/3);for(let i=0;i<ok.length;i++)ok[i]=on([P[i*3],P[i*3+1],P[i*3+2]])?1:0;for(let i=0;i<g.I.length;i+=3)if(ok[g.I[i]]||ok[g.I[i+1]]||ok[g.I[i+2]])I.push(g.I[i],g.I[i+1],g.I[i+2]);g.I=I};
 piece('hair|'+(o.fc?o.fc.hair:''),()=>{
 if(o.hair&&o.hair!=='bald'){const f=hairField(o,hf);g=nets(f,[-.115,1.6,-.14],[.115,1.9,.13],o.fem?.004:.0052);sprout(v=>v[1]-tab(HL,az(v[0],v[2]))>-.012);push(f,g.P,g.I,3,rig(4),null,o.fem?.003:.0016)}
 if(o.beard){const L=o.beard===2?.013:.0042,f=(x,y,z)=>{const a=az(x,z),lip=Math.hypot(x/.0265,(y-1.6385)/.0098)-1,m=Math.min(tab(BL,a)-y,lip*.012,(y-bLow(a))*.8),g=smooth(m/.012);return hf(x,y,z)-g*(L*(.65+.7*smooth((1.632-y)/.03))+.0008*nz(x*300,y*170,z*300))+.0011};g=nets(f,[-.09,1.56,-.03],[.09,1.71,.125],.0042);sprout(v=>{if(v[1]<1.5745||v[1]>1.609&&Math.abs(v[0])<.032&&v[2]<.072)return false;/* not inside the mouth */const a=az(v[0],v[2]),lip=Math.hypot(v[0]/.0265,(v[1]-1.6385)/.0098)-1;return Math.min(tab(BL,a)-v[1],lip*.012-.0052,(v[1]-bLow(a))*.8)>-.004&&Math.hypot(v[0]/.030,(v[1]-1.6385)/.0108)>1.02});out.bd=[out.p.length/3];push(f,g.P,g.I,3,rig(4),null,.0014);out.bd.push(out.p.length/3)}
 if(o.hair==='long'||o.hair==='pony'||K||o.hair==='crop')hairLocks(o,out,J,hf,bf);
 const tp=tailPrims(o.hair,o.face&&o.face.real?-.095:-.122);if(tp){const f=mir(tp),r=(x,y,z)=>f(x,y,z)-(o.hair==='braids'?.0006*Math.sin((y+Math.abs(x))*900):.0013*Math.sin(Math.atan2(x,z+.16)*9+y*30));g=nets(r,[-.075,1.36,-.225],[.075,1.85,-.05],.0052);push(r,g.P,g.I,4,o.hair==='bun'?rig(4):p=>{const t=smooth((J[17][1]+.004-p[1])/.045);return[[17,4,0,0],[t,1-t,0,0]]},null,.0016)}
  });
  piece('shoe|'+(K?K.shoe+(K.tb&&hasToe(K)?'r':''):''),()=>{if(!o.heel||SH&&SH.shell==='bare')return;const mary=!SH||K.shoe===1,lw=Skin.field(SKN,SH&&SH.flat?'lF':'lA'),shut=mary||!SH.toes,cup=[ell([J[B.ftL][0],.034,-.049],[.0262,.027,.0285],.02)],
   // shoes are built around the skin itself. Closed ones run smoothly over the toes, and the back of the heel is filled out to the shape of the shoe
   lg=(x,y,z)=>{let d=lw(x,y,z);if(shut&&SH&&SH.flat&&y<.06&&z>.04)d=lerp(d,sdf(bp,x,y,z),smooth((z-.045)/.035)*smooth((.06-y)/.03));if(!SH||!SH.flat)if(y<.08&&z<0)d=smin(d,sdf(cup,x,y,z),.012);return y<.72?d:lerp(d,sdf(bp,x,y,z),smooth((y-.72)/.06))},f=mary?heelShoe(J[B.ftL][0],lg,K&&K.tb):makeShoe(J[B.ftL][0],lg,SH,K.tb),hi=SH&&SH.top?SH.top+.035:SH&&SH.lace?SH.lace+.025:SH&&SH.ank?.165:.122;pair2(f,[hi>.6?.004:.034,mary?-.09:SH.fl-.010,-.125],[hi>.6?.225:.188,Math.max(.122,hi),.190],hi>.6?.0056:hi>.35?.0050:SH&&SH.bands?.0024:.0026,6,.001)});
 if(K&&K.as&&!noStrap(K))piece('astrap|'+[SH.shell==='pump'?1:0,K.shoe].join(),()=>pair2(ankStrap(J[B.ftL][0],Skin.field(SKN,SH.flat?'lF':'lA'),SH.shell==='pump',.060),[.034,.055,-.125],[.188,.165,.090],.0030,6,.001));
 if(fit===5||fit===7||fit===8||K&&isSkirt(K))piece(K?'skirt|'+[K.bot,K.len,K.bt,o.belt,o.sk0,bridge?1:0].join():'',()=>skirt(o,out,J,bf));if(fit===8||K&&K.top===0)piece('tank',()=>tank(o,push,bw,bf));if(K&&(K.top===15||K.top===16))piece('front|'+K.top,()=>topFront(K.top,push,bw,bf));
 piece('hands'+(K?'|'+(K.nh||0):''),()=>{const hw=(l,r,fist)=>p=>{const s=p[0]>0,w=J[s?B.haL:B.haR],sg=s?1:-1,pz=(p[0]-w[0])*ARMD[1]*sg-(p[1]-w[1])*ARMD[0],d0=(p[0]-w[0])*ARMD[0]*sg+(p[1]-w[1])*ARMD[1]/* fingertips that curl back over the palm still belong to the hand */,a=wrist(fist?lerp(d0,Math.max(d0,.05),smooth((pz-.026)/.010)*smooth(d0/.014)):d0,s,s?l:r).sort((x,y)=>y[1]-x[1]);while(a.length<4)a.push([0,0]);const t=a.reduce((q,v)=>q+v[1],0);return[a.map(v=>v[0]),a.map(v=>v[1]/t)]};
  Skin.add(out,SKN.handF,2,hw(B.haL,B.haR,1));Skin.add(out,SKN.handO,2,hw(B.opL,B.opR));if(K){Gems.nails(out,K,J,SKN.handF,0,hw(B.haL,B.haR,1));Gems.nails(out,K,J,SKN.handO,1,hw(B.opL,B.opR))}});
 if(K&&/[1-9]/.test(Gems.key(K))){const sh=out.skirt;piece('gems|'+[Gems.key(K),K.waist>6&&isSkirt(K)?[K.bot,K.len,K.bt]:''].join(),()=>Gems.build(out,K,J,bf,nw,SKN.body,sh))};
 const nk=o.fem?.056:.012;J[3][1]-=nk*clamp((J[3][1]-1.47)/.115,0,1);for(const k of[4,17,18])J[k][1]-=nk; // the vertex shader shortens the neck the same way
 const HT=K?[]:out.ht||[],GA=[],MRS=K?[]:out.mrs;if(K){const N=(k,C)=>{const t=new C(parts.reduce((a,c)=>a+c[k].length,0));let q=0;for(const c of parts){t.set(c[k],q);q+=c[k].length}return t},I=new Uint32Array(parts.reduce((a,c)=>a+c.i.length,0));let q=0,v=0,mo;for(const c of parts){if(c.mo!==undefined)mo=v+c.mo;if(c.mrs)for(const[a,b,r]of c.mrs)MRS.push([a+v,b,r]);if(c.ga)for(let i=0;i<c.ga.length;i+=4)GA.push(c.ga[i]+v,c.ga[i+1],c.ga[i+2],c.ga[i+3]);if(c.ht)for(let i=0;i<c.ht.length;i+=4)HT.push(c.ht[i]+v,c.ht[i+1],c.ht[i+2],c.ht[i+3]);for(let i=0;i<c.i.length;i++)I[q+i]=c.i[i]+v;q+=c.i.length;v+=c.m.length}
  out={p:N('p',Float32Array),n:N('n',Float32Array),b:N('b',Uint8Array),w:N('w',Float32Array),m:N('m',Float32Array),i:I,skirt:out.skirt,mo}}
 const uv=new Float32Array(out.m.length*3);{const U=SKN.head.U;for(let i=0;i<SKN.head.n;i++){uv[(out.mo+i)*3]=U[i*2];uv[(out.mo+i)*3+1]=U[i*2+1]}}/* hair: how far along a lock, which lock, how far across it */for(let i=0;i<HT.length;i+=4){const a=HT[i]*3;uv[a]=HT[i+1];uv[a+1]=HT[i+2];uv[a+2]=HT[i+3]}
 // which row of the expression table moves each point: the face has its own, and a beard goes with the skin it grows from
 const mr=new Float32Array(out.m.length);for(const[a,n,r]of MRS)for(let i=0;i<n;i++)mr[a+i]=(typeof r==='number'?r+i:r[i])+1;
 if(out.bd){const H=SKN.head.P,C=[];for(let i=0;i<SKN.head.n;i++)if(H[i*3+1]>1.55&&H[i*3+1]<1.73&&H[i*3+2]>-.05)C.push(i);for(let v=out.bd[0];v<out.bd[1];v++){const x=out.p[v*3],y=out.p[v*3+1],z=out.p[v*3+2];let b=9,k=0;for(const i of C){const a=H[i*3]-x,c=H[i*3+1]-y,d=H[i*3+2]-z,e=a*a+c*c+d*d;if(e<b){b=e;k=i}}mr[v]=k+1}}
 return{J,uv,mr,ga:GA,skn:SKN,heel:K?-SH.fl:o.heel?.08:0,flat:!!(SH&&SH.flat),hs:o.fem?1.03:.935,nk,...out}}
