'use strict';
/* Body sliders for Mila. The finished mesh is reshaped in its resting pose, so it is instant and whatever she wears stretches with her.
   Every slider runs from -10 to 10 with 0 as her own body. */
const SLIDE=[['hand','Hand size',.5,2.5],['foot','Foot size',.6,2.1],['leg','Leg thickness',.62,1.75],['rear','Rear size',-1,2.4],['waist','Waist size',.66,1.9],['bust','Bust size',.6,1.75],['chest','Chest size',.76,1.7],['arm','Arm size',.6,2.6]];
const Shape={v:()=>Save.d.body||(Save.d.body={}),
 // slider values as factors. The rear is an amount instead: 0 is unchanged
 k(v=this.v()){const o={};for(const[id,,lo,hi]of SLIDE){const x=clamp(+v[id]||0,-10,10)/10,m=id==='rear'?0:1;o[id]=x>=0?m+x*(hi-m):m+x*(m-lo)}return o},
 plain:k=>SLIDE.every(([id])=>Math.abs(k[id]-(id==='rear'?0:1))<1e-4),
 out:[0,0,0],
 // moves one point of the resting body. m = which part of the mesh it belongs to
 warp(x,y,z,m,k,J){const O=this.out,sg=x<0?-1:1,ax=x*sg,e=ARMD,S=J[5],W=J[7];let X=ax,Y=y,Z=z;const at=(ax-S[0])*e[0]+(y-S[1])*e[1],dx=(k.chest-1)*.10;
  if(m===2){const u=ax-W[0],v=y-W[1],w=z-W[2];X=W[0]+u*k.hand+dx;Y=W[1]+v*k.hand;Z=W[2]+w*k.hand;O[0]=X*sg;O[1]=Y;O[2]=Z;return}
  // arms: thicker around their own line, from the shoulder to the wrist
  {const px=ax-S[0]-at*e[0],py=y-S[1]-at*e[1],pz=z-S[2],r=Math.sqrt(px*px+py*py+pz*pz),w=(k.arm-1)*smooth((at-.005)/.12)*(1-.45*smooth((at-.36)/.13))*(1-smooth((r-.058)/.035))*lerp(.044,.031,clamp(at/.5,0,1))/Math.max(r,.012);X+=px*w;Y+=py*w;Z+=pz*w}
  // ribcage and shoulders
  const arm=smooth((ax-.20)/.05),up=smooth((y-1.17)/.16);X+=dx*Math.max(arm,up*smooth(ax/.15));
  const body=1-smooth((ax-.14)/.06);Z+=(z+.01)*(k.chest-1)*.75*smooth((y-1.16)/.12)*(1-smooth((y-1.40)/.09))*body;
  // waist
  {const t=(y-1.115)/.072,w=(k.waist-1)*Math.exp(-t*t)*(1-smooth((ax-.22)/.06));X+=ax*w;Z+=(z+.002)*w}
  // bust: grows out from the ribs
  if(z>-.02&&y>1.15&&y<1.47){const u=ax-.056,v=y-1.312,w=z-.012,q=(u*u+v*v)/.0072,g=(k.bust-1)*Math.exp(-q*q*.55)*smooth((z-.005)/.05);X+=u*g*.72;Y+=(v-.012*(k.bust-1))*g*.72;Z+=w*g}
  // legs: thicken outwards from the inside of the thigh, and fade out at the ankle strap
  if(y<1.08&&ax<.32){const w=(k.leg-1)*smooth((1.075-y)/.25)*smooth((y-.115)/.13),pin=y>.5?lerp(.088,.012,smooth((y-.5)/.33))*(1+1.2*smooth((y-.93)/.12)):lerp(.106,.088,smooth((y-.3)/.2));if(ax>pin)X+=(ax-pin)*w;Z+=(z+.002)*w}
  // rear
  if(z<.03&&y>.74&&y<1.10){const u=(ax-.072)/.090,v=(y-.925)/.088,g=k.rear*Math.exp(-u*u-v*v)*smooth((.012-z)/.075);Z-=g*.066;X+=(ax-.05)*g*.20;Y+=(y-.915)*g*.18}
  // feet and shoes: longer and wider on the same heel, with a deeper toe
  if(y<.17&&ax<.3){const w=(k.foot-1)*(1-smooth((y-.045)/.11));X+=(ax-.112)*w*.92;Z+=(z+.028)*w;Y+=(y-FLOOR)*w*.42*smooth((z-.01)/.07)}
  O[0]=X*sg;O[1]=Y;O[2]=Z},
 // new points, normals, joints and skirt for a finished body
 body(b,k,look=MILA.look){const n=b.p.length/3,P=new Float32Array(n*3),N=new Float32Array(n*3),J=b.J,O=this.out,h=.0012,y0=look.sk0||1.045,y1=look.sk1||.80,w=(x,y,z,m)=>this.warp(x,y,z,m,k,J);
  for(let i=0;i<n;i++){const a=i*3,m=b.m[i],x=b.p[a],y=b.p[a+1],z=b.p[a+2],nx=b.n[a],ny=b.n[a+1],nz=b.n[a+2];if(m===1||m===3||m===4||m===5){N[a]=nx;N[a+1]=ny;N[a+2]=nz;continue}
   w(x,y,z,m);const X=O[0],Y=O[1],Z=O[2];P[a]=X-x;P[a+1]=Y-y;P[a+2]=Z-z;w(x+h,y,z,m);const A=O[0]-X,B=O[1]-Y,C=O[2]-Z;w(x,y+h,z,m);const D=O[0]-X,E=O[1]-Y,F=O[2]-Z;w(x,y,z+h,m);const G=O[0]-X,H=O[1]-Y,I=O[2]-Z;
   const r=(E*I-F*H)*nx+(H*C-I*B)*ny+(B*F-C*E)*nz,s=(F*G-D*I)*nx+(I*A-G*C)*ny+(C*D-A*F)*nz,t=(D*H-E*G)*nx+(G*B-H*A)*ny+(A*E-B*D)*nz,l=Math.sqrt(r*r+s*s+t*t)||1;// hips hidden by a skirt grow less than the skirt over them, so they never show through it
   if(b.skirt&&m===0&&y>y1&&y<y0&&Math.abs(x)<.26&&Math.hypot(X,Z)>Math.hypot(x,z)){const q=1-.6*smooth((y-y1-.012)/.05)*(1-smooth((y-y0+.045)/.035));P[a]*=q;P[a+2]*=q}
   N[a]=r/l;N[a+1]=s/l;N[a+2]=t/l}
  const dx=(k.chest-1)*.10,J2=J.map((v,i)=>[5,6,7,21,25].includes(i)?[v[0]+dx,v[1],v[2]]:[8,9,10,22,26].includes(i)?[v[0]-dx,v[1],v[2]]:[...v]);
  let sk=null;if(b.skirt){sk=[];for(let i=0;i<b.skirt.length;i+=3){w(b.skirt[i],b.skirt[i+1],b.skirt[i+2],5);sk.push(O[0],O[1],O[2])}
   // a skirt hangs from its widest point: no row may be narrower than the one above it
   for(let c=0;c<32;c++)for(let j=1;j<7;j++){const a=(j*32+c)*3,u=a-96,r0=Math.hypot(sk[u],sk[u+2]),r1=Math.hypot(sk[a],sk[a+2]),q=Math.max(1,(r0+.002)/r1);sk[a]*=q;sk[a+2]*=q}}
  return{P,N,b:{...b,J:J2,J0:J,skirt:sk||b.skirt}}},
 // puts the current sliders on one of her actors
 apply(f){const k=this.k(),base=getBody(f.def),key=JSON.stringify(k),M=f.mesh;if(this.plain(k)){f.body=base;f.look.shape=null;if(M.shape){f.R.reshape(M,null,base.n);M.shape=''}}
  else{const c=M.shape===key&&M.sb?M.sb:(()=>{const r=this.body(base,k);f.R.reshape(M,r.P,r.N);M.shape=key;return M.sb=r.b})();f.body=c;f.look.shape=k}
  const o=f.rig;f.rig=new Rig(f.body,f.def.h/1.8);f.rig.look=f.look;if(o){f.rig.w=o.w;f.rig.q=o.q;f.rig.tp=null}if(f.body.skirt)f.cloth=new Cloth(f.body.skirt,f.rig,f.look.thigh)}};
