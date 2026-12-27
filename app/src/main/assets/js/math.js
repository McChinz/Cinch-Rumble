'use strict';
// Tiny vector / quaternion library. Vectors are plain arrays, quaternions [x,y,z,w].
const V={
 add:(a,b)=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]], sub:(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],
 mul:(a,s)=>[a[0]*s,a[1]*s,a[2]*s], mad:(a,b,s)=>[a[0]+b[0]*s,a[1]+b[1]*s,a[2]+b[2]*s],
 dot:(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],
 cross:(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],
 len:a=>Math.hypot(a[0],a[1],a[2]), dist:(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2]),
 norm:a=>{const l=Math.hypot(a[0],a[1],a[2])||1;return[a[0]/l,a[1]/l,a[2]/l]},
 lerp:(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t]};
const clamp=(x,a,b)=>x<a?a:x>b?b:x, lerp=(a,b,t)=>a+(b-a)*t, D2R=Math.PI/180;
const smooth=t=>{t=clamp(t,0,1);return t*t*(3-2*t)}, rnd=(a=1,b)=>b===undefined?Math.random()*a:a+Math.random()*(b-a);
const pick=a=>a[Math.random()*a.length|0];
const Q={
 axis:(a,r)=>{const s=Math.sin(r/2);return[a[0]*s,a[1]*s,a[2]*s,Math.cos(r/2)]},
 mul:(a,b)=>[a[3]*b[0]+a[0]*b[3]+a[1]*b[2]-a[2]*b[1],a[3]*b[1]-a[0]*b[2]+a[1]*b[3]+a[2]*b[0],
  a[3]*b[2]+a[0]*b[1]-a[1]*b[0]+a[2]*b[3],a[3]*b[3]-a[0]*b[0]-a[1]*b[1]-a[2]*b[2]],
 rot:(q,v)=>{const t=V.mul(V.cross(q,v),2),c=V.cross(q,t);return[v[0]+q[3]*t[0]+c[0],v[1]+q[3]*t[1]+c[1],v[2]+q[3]*t[2]+c[2]]},
 // columns -> quaternion
 fromCols:(x,y,z)=>{const t=x[0]+y[1]+z[2];let s,q;
  if(t>0){s=Math.sqrt(t+1)*2;q=[(y[2]-z[1])/s,(z[0]-x[2])/s,(x[1]-y[0])/s,s/4]}
  else if(x[0]>y[1]&&x[0]>z[2]){s=Math.sqrt(1+x[0]-y[1]-z[2])*2;q=[s/4,(y[0]+x[1])/s,(z[0]+x[2])/s,(y[2]-z[1])/s]}
  else if(y[1]>z[2]){s=Math.sqrt(1+y[1]-x[0]-z[2])*2;q=[(y[0]+x[1])/s,s/4,(z[1]+y[2])/s,(z[0]-x[2])/s]}
  else{s=Math.sqrt(1+z[2]-x[0]-y[1])*2;q=[(z[0]+x[2])/s,(z[1]+y[2])/s,s/4,(x[1]-y[0])/s]}return q},
 // head direction u, belly direction f
 look:(u,f)=>{const y=V.norm(u),x=V.norm(V.cross(y,f)),z=V.cross(x,y);return Q.fromCols(x,y,z)},
 slerp:(a,b,t)=>{let d=a[0]*b[0]+a[1]*b[1]+a[2]*b[2]+a[3]*b[3],s=1;if(d<0){d=-d;s=-1}let x,y;
  if(d>.9995){x=1-t;y=t*s}else{const o=Math.acos(d),n=Math.sin(o);x=Math.sin((1-t)*o)/n;y=Math.sin(t*o)/n*s}
  const q=[0,1,2,3].map(i=>a[i]*x+b[i]*y),l=Math.hypot(...q);return q.map(v=>v/l)},
 conj:q=>[-q[0],-q[1],-q[2],q[3]]};
const M4={
 mul:(a,b)=>{const o=new Float32Array(16);for(let c=0;c<4;c++)for(let r=0;r<4;r++)o[c*4+r]=a[r]*b[c*4]+a[4+r]*b[c*4+1]+a[8+r]*b[c*4+2]+a[12+r]*b[c*4+3];return o},
 persp:(f,a,n,r)=>{const t=1/Math.tan(f/2);return new Float32Array([t/a,0,0,0,0,t,0,0,0,0,(r+n)/(n-r),-1,0,0,2*r*n/(n-r),0])},
 ortho:(w,h,n,r)=>new Float32Array([1/w,0,0,0,0,1/h,0,0,0,0,-2/(r-n),0,0,0,-(r+n)/(r-n),1]),
 view:(e,t,up=[0,1,0])=>{const z=V.norm(V.sub(e,t)),x=V.norm(V.cross(up,z)),y=V.cross(z,x);
  return new Float32Array([x[0],y[0],z[0],0,x[1],y[1],z[1],0,x[2],y[2],z[2],0,-V.dot(x,e),-V.dot(y,e),-V.dot(z,e),1])}};
