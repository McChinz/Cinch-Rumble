'use strict';
const HDR='#version 300 es\nprecision highp float;precision highp int;\n';
const SKIN=`layout(location=0)in vec3 aP;layout(location=1)in vec3 aN;layout(location=2)in vec4 aB;layout(location=3)in vec4 aW;layout(location=4)in float aM;layout(location=5)in vec3 aD;
uniform vec4 uB[99];uniform float uNk;uniform vec4 uJg[8];uniform vec4 uQ[32];uniform float uSo[3];uniform vec4 uHv;
uniform highp sampler2D uCl;uniform float uClS;
vec3 cp(int i,int j){i=(i+64)&31;if(j<0)return 2.*texelFetch(uCl,ivec2(i,0),0).xyz-texelFetch(uCl,ivec2(i,1),0).xyz;if(j>6)return 2.*texelFetch(uCl,ivec2(i,6),0).xyz-texelFetch(uCl,ivec2(i,5),0).xyz;return texelFetch(uCl,ivec2(i,j),0).xyz;}
vec4 cr(float t){return .5*vec4(((2.-t)*t-1.)*t,(3.*t-5.)*t*t+2.,((4.-3.*t)*t+1.)*t,(t-1.)*t*t);}
vec4 cd(float t){return .5*vec4((4.-3.*t)*t-1.,(9.*t-10.)*t,(8.-9.*t)*t+1.,(3.*t-2.)*t);}
vec3 clothAt(vec4 c,out vec3 n){int i=int(floor(c.x)),j=min(int(floor(c.y)),5);float b=c.y-float(j);vec4 A=cr(fract(c.x)),D=cd(fract(c.x)),E=cr(b),F=cd(b);vec3 p=vec3(0.),U=p,W=p;
 for(int y=0;y<4;y++){vec3 q=vec3(0.),d=q;for(int x=0;x<4;x++){vec3 k=cp(i+x-1,j+y-1);q+=k*A[x];d+=k*D[x];}p+=q*E[y];U+=d*E[y];W+=q*F[y];}
 n=normalize(cross(W,U)+1e-9);p+=n*(c.z+.004)*uClS;n=normalize(cross(W,U+n*c.w*uClS)+1e-9);return p;}
mat3x4 bone(){ivec4 b=ivec4(aB+.5);mat3x4 m=mat3x4(0.);for(int i=0;i<4;i++){int k=b[i]*3;m+=aW[i]*mat3x4(uB[k],uB[k+1],uB[k+2]);}return m;}
// where the other wrestler presses in: the skin gives way under the limb, swells a little beside it, and c says how close the contact is
uniform int uCn;uniform vec4 uCa[10],uCb[10];
// how soft a leg is here: 1 = flesh, 0 = bone and tight muscle. The shin and the kneecap are hard, the calf is soft, the front of the thigh is firmer than its sides and back
float give(){if(aP.y>1.02||abs(aP.x)>.26||aM>.5&&aM<6.5)return 1.;float z=aP.z-mix(-.012,.005,clamp(aP.y/.5,0.,1.)),f=smoothstep(-.030,.006,z),k=smoothstep(.55,.66,aP.y);float low=mix(1.,.04,f)*smoothstep(.10,.24,aP.y),up=mix(1.,.42,smoothstep(-.005,.055,aP.z));return mix(low,mix(up,1.,smoothstep(.90,1.0,aP.y)),k);}
void press(inout vec3 p,inout vec3 n,float sf,out float c){c=0.;if(uCn==0||(aM>.5&&aM<6.5))return;vec3 o=vec3(0.),m=vec3(0.),nn=normalize(n);for(int i=0;i<uCn;i++){vec3 a=uCa[i].xyz,d=uCb[i].xyz-a;float t=clamp(dot(p-a,d)/max(dot(d,d),1e-6),0.,1.);vec3 q=p-a-d*t;float l=length(q),e=l-mix(uCa[i].w,uCb[i].w,t);if(e>.05)continue;vec3 g=q/max(l,1e-4);float f=smoothstep(.35,-.30,dot(nn,g)),in_=.5*(sqrt(e*e+.00016)-e);
 o+=g*f*min(in_*mix(.62,.86,sf),mix(.026,.055,sf))+nn*mix(.0070,.0125,sf)*smoothstep(.042,.014,e)*smoothstep(-.012,.008,e)*(1.-.75*f);m-=g*smoothstep(.45,-.2,dot(nn,g))*smoothstep(.042,.006,e);c=max(c,smoothstep(.038,.002,e)*f);}float gv=mix(.22,1.,give());p+=o*gv;n=normalize(nn+m*.60*gv)*length(n);}
// soft parts lag behind the bones: bust, rear and thighs, left then right. uJg holds how far each one has swung, in the world; w of the first two is the skirt's hem and waist
vec3 jig(){if(aM>.5&&aM<5.5)return vec3(0.);vec3 o=vec3(0.);for(int g=0;g<2;g++){float s=g==0?1.:-1.;vec3 d=aP-vec3(s*.0618,1.318,.080),e=(aP-vec3(s*.078,.915,-.085))/vec3(.075,.080,.072),f=(aP-vec3(s*.114,.735,.0))/vec3(.095,.130,.110);float k=aP.y>uJg[0].w&&aP.y<uJg[1].w?.45:1.;o+=uJg[g].xyz*exp(-dot(d,d)/.0042)+k*(uJg[2+g].xyz*exp(-dot(e,e))+uJg[4+g].xyz*exp(-dot(f,f))*give());vec3 h=(aP-vec3(s*.112,.375,-.045))/vec3(.070,.105,.055);o+=uJg[6+g].xyz*exp(-dot(h,h))*give();}return o;}
/* Squish. Eight places can be under pressure: chest left and right, rear left and right, and two on each thigh (the other body, and the mat).
   uQ holds four vectors for each: [point the flesh is held by, how much it flattens], [towards whatever presses, how much it spreads],
   [how far it is shoved aside, 1 for a thigh], [along the thigh, how long the pressed stretch is]. Flattening one way pushes the same flesh out the other way. */
void squish(inout vec3 p,inout vec3 n,out float sf){sf=0.;if(aM>.5&&aM<6.5)return;
 for(int i=0;i<8;i++){float s=(i&1)==0?1.:-1.;vec3 e;float w;
  if(i<2){e=(aP-vec3(s*.0600,1.314,.078))/vec3(.066,.074,.080);w=exp(-dot(e,e))*smoothstep(-.02,.05,aP.z);sf=max(sf,w*uSo[0]);}
  else if(i<4){e=(aP-vec3(s*.078,.905,-.078))/vec3(.096,.104,.098);w=exp(-dot(e,e))*smoothstep(-.012,.030,aP.x*s+.02);sf=max(sf,w*uSo[1]);}
  else{w=smoothstep(.50,.62,aP.y)*smoothstep(1.00,.88,aP.y)*smoothstep(.0,.012,aP.x*s)*give();if(i<6)sf=max(sf,w*uSo[2]);}
  vec4 A=uQ[i*4],B=uQ[i*4+1],C=uQ[i*4+2],D=uQ[i*4+3];if(w<.004||A.w+B.w+dot(C.xyz,C.xyz)<1e-5)continue;
  vec3 q=p-A.xyz;if(C.w>.5){float t=dot(q,D.xyz);q-=D.xyz*t;t/=D.w;w*=exp(-t*t);}
  float a=dot(q,B.xyz),b=.5*(a+sqrt(a*a+.0003));vec3 u=q-B.xyz*a;float sd=.45+.55*smoothstep(-.05,.05,a);
  p+=w*(u*B.w*sd-B.xyz*b*A.w+C.xyz);float l=length(n);n/=max(l,1e-6);n+=w*(B.xyz*dot(n,B.xyz)*A.w*1.1-u/max(length(u),.02)*dot(n,u)/max(length(u),.02)*B.w*.45);n=normalize(n)*l;}
 if(aP.y<.52&&aP.y>.12)sf=max(sf,.75*uSo[2]*give()*smoothstep(.52,.44,aP.y));}
\n`;
// hairline and beard line: height by angle round the head, the same tables as in body.js
const HLINE=`const vec2 HL[12]=vec2[12](vec2(0.0,1.764),vec2(0.35,1.768),vec2(0.62,1.774),vec2(0.9,1.752),vec2(1.12,1.722),vec2(1.3,1.682),vec2(1.45,1.676),vec2(1.52,1.708),vec2(1.9,1.712),vec2(2.1,1.675),vec2(2.4,1.648),vec2(3.15,1.636));const vec2 BL[11]=vec2[11](vec2(0.0,1.6525),vec2(0.18,1.6515),vec2(0.34,1.644),vec2(0.55,1.636),vec2(0.85,1.642),vec2(1.15,1.662),vec2(1.32,1.688),vec2(1.45,1.7),vec2(1.55,1.6),vec2(1.7,1.4),vec2(3.15,1.4));
float tH(float a){for(int i=0;i<11;i++)if(a<=HL[i+1].x)return mix(HL[i].y,HL[i+1].y,(a-HL[i].x)/(HL[i+1].x-HL[i].x));return 1.636;}
float tB(float a){for(int i=0;i<10;i++)if(a<=BL[i+1].x)return mix(BL[i].y,BL[i+1].y,(a-BL[i].x)/(BL[i+1].x-BL[i].x));return 1.4;}
`;
const MUSCLE=`
// muscles under the skin, as height in metres over the resting body. uTn = how far each group stands out: arms, legs, core (0 = soft)
uniform float uTn[5];uniform vec3 uJt;
float gg(float x,float c,float w){x=(x-c)/w;return exp(-x*x);}
float lob(vec2 d,vec2 c,float k){return pow(clamp(dot(d,normalize(c)),0.,1.),k);}
float mus(vec3 q){float ax=abs(q.x),o=0.;bool L=q.x>0.;vec2 rl=vec2(ax,q.y)-uJt.xy;float at=rl.x*.722-rl.y*.692,pe=rl.x*.692+rl.y*.722;
 if(q.y>.95&&(ax>.235||(ax>.150&&at>-.02))){vec2 d=normalize(vec2(pe,q.z+.02)+1e-5);float t=L?uTn[0]:uTn[1];
  o+=.0070*gg(at,.150,.055)*lob(d,vec2(-.05,1.),3.)+.0058*gg(at,.110,.055)*lob(d,vec2(.45,-.9),3.)+.0034*gg(at,.135,.050)*lob(d,vec2(-.6,-.8),4.)+.0055*gg(at,.022,.040)*lob(d,vec2(1.,.1),2.);
  o-=.0026*gg(at,.140,.060)*gg(d.y,.08,.22)+.0022*gg(at,.082,.014)*lob(d,vec2(1.,.15),1.5);
  o+=.0042*gg(at,.325,.040)*lob(d,vec2(.75,.65),3.)+.0036*gg(at,.340,.045)*lob(d,vec2(-.6,.8),3.)+.0026*gg(at,.345,.05)*lob(d,vec2(.2,-1.),4.)-.0016*gg(at,.355,.06)*(gg(d.x,.12,.16)*step(0.,d.y)+gg(d.y,-.15,.18));return o*t*smoothstep(.150,.215,ax);}
 if(q.y<.90&&ax<.26){vec2 d=normalize(vec2(ax-uJt.z,q.z+(q.y<.45?.012:.0))+1e-5);float t=L?uTn[2]:uTn[3],y=q.y;
  o+=.0040*gg(y,.70,.105)*lob(d,vec2(.08,1.),7.)+.0050*gg(y,.655,.095)*lob(d,vec2(.85,.52),5.)+.0078*gg(y,.578,.036)*lob(d,vec2(-.70,.71),5.)+.0036*gg(y,.590,.034)*lob(d,vec2(.72,.69),7.);
  o-=.0024*gg(y,.66,.10)*(gg(d.x,.42,.13)*step(0.,d.y)+gg(d.x,-.36,.13)*step(0.,d.y))+.0026*gg(y,.70,.12)*gg(d.y,-.18,.16)*step(0.,d.x);
  o+=.0040*gg(y,.69,.095)*(lob(d,vec2(.42,-1.),5.)+lob(d,vec2(-.42,-1.),5.))-.0016*gg(y,.66,.10)*gg(d.x,0.,.10)*step(d.y,0.);
  o+=.0080*gg(y,.385,.046)*lob(d,vec2(-.62,-.80),4.)+.0066*gg(y,.402,.042)*lob(d,vec2(.66,-.76),4.)-.0022*gg(y,.385,.06)*gg(d.x,.02,.12)*step(d.y,0.)-.0016*gg(y,.315,.020)*lob(d,vec2(0.,-1.),2.)+.0022*gg(y,.375,.070)*lob(d,vec2(.55,.84),7.);
  return o*t*smoothstep(.90,.82,y)*(1.-smoothstep(.215,.165,y)*.999);}
 if(q.y>1.0&&q.y<1.47&&ax<.24){float t=uTn[4],y=q.y;if(q.z>0.){float zz=smoothstep(.0,.05,q.z),r=smoothstep(1.02,1.07,y)*smoothstep(1.275,1.250,y),w=(y-1.045)/.0625,c=pow(abs(sin(w*3.14159)),.75);
   o+=zz*r*(.0050*gg(ax,.031,.0185)*(.18+.82*c)-.0034*gg(ax,0.,.0065)-.0032*gg(ax,.0655,.0080));float s=sin((y+ax*.75)*118.);o+=zz*.0009*s*gg(ax,.112,.022)*gg(y,1.215,.05);}
  else{float zz=smoothstep(.0,-.05,q.z);o+=zz*(.0052*gg(ax,.030,.017)*gg(y,1.11,.085)-.0042*gg(ax,0.,.0085)*smoothstep(1.03,1.07,y)*smoothstep(1.45,1.38,y)+.0050*gg(ax,.120,.036)*gg(y,1.265,.060)+.0044*gg(ax,.060,.030)*gg(y,1.385,.040)+.0040*gg(ax,.120,.026)*gg(y,1.370,.030)-.0026*gg(ax-.098-(y-1.33)*.30,0.,.012)*gg(y,1.325,.055));}
  return o*t;}
 return 0.;}
`;
const LIGHT=`
uniform vec3 uEye;uniform highp sampler2DShadow uSh;uniform mat4 uSM;uniform float uFlash;uniform int uHi;
const vec3 KEY=normalize(vec3(.28,1.,.34));
float shadow(vec3 p,vec3 n){vec4 q=uSM*vec4(p+n*.012,1.);vec3 s=q.xyz*.5+.5;if(any(lessThan(s,vec3(0.)))||any(greaterThan(s,vec3(1.))))return 1.;
 s.z-=.0012;float r=0.;if(uHi==0)return texture(uSh,s);float a=fract(sin(dot(floor(gl_FragCoord.xy),vec2(12.9898,78.233)))*43758.5)*6.2832;mat2 R=mat2(cos(a),sin(a),-sin(a),cos(a));for(int i=11;i>=0;i--){float f=(float(i)+.5)/12.,b=float(i)*2.39996;r+=texture(uSh,s+vec3(R*vec2(cos(b),sin(b))*sqrt(f)*.0021,0.));/* the four outermost samples agree almost everywhere: fully lit or fully dark needs no more */if(i==8&&(r<.01||r>3.99))return r*.25;}return r/12.;}
// on a body: a wide, soft edge, and never fully dark. A hard edge that ends in the middle of a leg looks like a dent in it
float shadowS(vec3 p,vec3 n){vec4 q=uSM*vec4(p+n*.026,1.);vec3 s=q.xyz*.5+.5;if(any(lessThan(s,vec3(0.)))||any(greaterThan(s,vec3(1.))))return 1.;s.z-=.0022;if(uHi==0)return mix(.30,1.,texture(uSh,s));
 float a=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))*6.2832,r=0.;mat2 R=mat2(cos(a),sin(a),-sin(a),cos(a));for(int i=19;i>=0;i--){float f=(float(i)+.5)/20.,b=float(i)*2.39996;r+=texture(uSh,s+vec3(R*vec2(cos(b),sin(b))*sqrt(f)*.0100,0.));if(i==14&&(r<.01||r>5.99))return mix(.30,1.,r/6.);}return mix(.30,1.,smoothstep(0.,1.,r/20.));}
/* Creases: how closed-in every spot of the picture is, worked out from the depth of what is on screen. x = tight creases, where a hand or a thigh presses in,
   y = wider ones, between two bodies. Four neighbours are weighed by depth, so a crease never leaks over an edge */
uniform sampler2D uSA;uniform vec4 uSz;
vec2 crease(){if(uSz.z<.5)return vec2(1.);vec2 q=gl_FragCoord.xy*uSz.xy*uSz.zw-.5;ivec2 b=ivec2(floor(q)),m=ivec2(uSz.zw)-1;vec2 f=q-vec2(b),a=vec2(0.);float z=1./gl_FragCoord.w,w=1e-4;a+=w;
 for(int i=0;i<4;i++){ivec2 o=ivec2(i&1,i>>1);vec4 t=texelFetch(uSA,clamp(b+o,ivec2(0),m),0);float d=(t.b+t.a/255.)*16.,k=(o.x>0?f.x:1.-f.x)*(o.y>0?f.y:1.-f.y)/(1e-3+pow(abs(d-z)/z*24.,2.)*.05);a+=t.rg*k;w+=k;}return a/w;}
// colours are stored squeezed into 0..1, so bright edges come out of the anti-aliasing smooth
vec4 pack(vec3 c){c=max(c,0.);return vec4(sqrt(c/(1.+max(c.r,max(c.g,c.b)))),1.);}
vec3 amb(vec3 n){return mix(vec3(.25,.15,.29),vec3(.35,.33,.49),n.y*.5+.5);}
vec3 halo(vec3 p,vec3 n,vec3 v){vec3 b=normalize(vec3(-v.x,.55,-v.z)+vec3(v.z,0.,-v.x)*.45),c=normalize(vec3(-v.x,.25,-v.z)-vec3(v.z,0.,-v.x)*.8);float e=pow(clamp(1.-dot(n,v),0.,1.),2.2);return (vec3(1.05,.92,1.25)*max(dot(n,b),0.)+vec3(.85,.35,.95)*.55*max(dot(n,c),0.))*e;}
float ggx(float nh,float a){float a2=a*a,d=nh*nh*(a2-1.)+1.;return a2/(3.14159*d*d);}
`;
const FS_F=HDR+`in vec3 vP,vN,vR;const float vMs=PART;in float vCt;in float vAo;in float vWe;in float vSf;out vec4 o;
uniform vec3 uSkin,uC1,uC2,uC3,uHair,uEyeC,uSha,uLipC;uniform int uA2;uniform float uWg,uFx[5];uniform float uBelt,uGlove,uElbow,uMetal,uBoot,uShine,uNoPad;uniform vec2 uSk;const int uFit=FIT;const float uFem=FEM;uniform vec4 uFace,uMake;uniform float uSweat,uRed,uShave,uStub,uLines,uFreck,uJaw,uBlink,uStrain,uHasHair;uniform vec4 uArm;uniform mat3 uHead;uniform ivec4 uK,uK2;uniform vec4 uKh;uniform vec4 uKb;uniform vec3 uKc[15];uniform int uUn;uniform ivec2 uKm[7];uniform vec4 uKp[7];uniform vec4 uMk,uTip;uniform vec2 uMg;uniform vec3 uMc[4];uniform vec4 uEx;uniform vec3 uGz; // uEx: inner brows, whole brows, narrowed eyes, mouth pulled wide. uGz: where the eyes point, smile
`+LIGHT+`
`+HLINE+`float h3(vec3 p){p=fract(p*.3183+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
uniform lowp sampler3D uN3;
float ns(vec3 x){vec3 i=floor(x),f=x-i;f=f*f*(3.-2.*f);ivec3 c=ivec3(i)&31;vec4 a=texelFetch(uN3,c,0),b=texelFetch(uN3,ivec3(c.xy,(c.z+1)&31),0),m=mix(a,b,f.z);vec2 q=mix(m.xz,m.yw,f.x);return mix(q.x,q.y,f.y);}
float g(float x,float c,float w){float t=(x-c)/w;return exp(-t*t);}
float wv(vec3 r,float px){return sin(r.y*2600.)*sin((r.x+r.z)*2600.)*clamp(1.4-px*2600.,0.,1.);}
// diamond net: q = position round and up the leg, w = thread width, a = pixel size in cells
float netl(vec2 q,float w,float a){vec2 k=abs(fract(vec2(q.x+q.y,q.x-q.y))-.5);float l=.5-max(k.x,k.y);return mix(1.-smoothstep(w-a*.5,w+a,l),w*4.2,smoothstep(.16,.42,a));}
// lace: rows of five-petalled flowers with open centres on a fine mesh
float lacep(vec2 u,float a){float m=netl(u*vec2(2.,2.6),.10,a*2.6)*.75;u.x+=.5*mod(floor(u.y),2.);vec2 c=fract(u)-.5;float l=length(c),t=atan(c.y,c.x),f=l-(.27+.09*cos(5.*t));float p=smoothstep(.03+a,-.01-a,f)*smoothstep(.055,.085+a,l)*(1.-.55*smoothstep(.05,.0,abs(sin(2.5*t))*l)*step(.1,l));vec2 d=abs(fract(u+vec2(.5,.5))-.5);float s=smoothstep(.10+a,.07-a,length(d));return clamp(mix(max(m,max(p,s)),.62,smoothstep(.10,.30,a)),0.,1.);}
// prints: u counts pattern repeats, a = pixel size in repeats
float pat(int p,vec2 u,float a,vec3 r){vec2 k=u;k.x+=.5*mod(floor(k.y),2.);vec2 c=fract(k)-.5;float o=0.,m=.35;
 if(p==1){o=smoothstep(.29+a,.29-a,length(c));m=.26;}
 else if(p==2){vec2 q=c*2.75;q.y+=.05;float f=q.x*q.x+pow(q.y*1.18-sqrt(abs(q.x)+.002)*.72,2.)-.80;o=smoothstep(a*3.4,-a*3.4,f);m=.34;}
 else if(p==3){float t=abs(fract(u.y)-.5);o=smoothstep(.25+a,.25-a,t);m=.5;}
 else if(p==4){float t=abs(fract(u.x*1.6)-.5);o=smoothstep(.07+a*1.6,.07-a*1.6,t);m=.14;}
 else if(p==5){vec2 t=smoothstep(vec2(.25+a),vec2(.25-a),abs(fract(u)-.5));o=(t.x+t.y)*.5;m=.5;}
 else if(p==6){vec2 q=abs(fract(u*.5)-.5),t=smoothstep(vec2(.13+a*.5),vec2(.13-a*.5),q),l=smoothstep(vec2(.018+a*.5),vec2(.018-a*.5),abs(q-.32));o=clamp((t.x+t.y)*.38+max(l.x,l.y)*.75,0.,1.);m=.24;}
 else if(p==7){float w=1.256637,t=atan(c.x,c.y),b=abs(mod(t+w*.5,w)-w*.5),l=length(c);vec2 q=l*vec2(cos(b),sin(b)),e=vec2(.158*cos(.628319),.158*sin(.628319))-vec2(.415,0.);float f=(q.x-.415)*e.y-q.y*e.x;o=smoothstep(a,-a,f/length(e));m=.26;}
 else if(p==8){float t=atan(c.y,c.x),l=length(c),f=l-(.24+.10*cos(5.*t));o=smoothstep(a,-a,f)*smoothstep(.055-a,.055+a,l);m=.24;}
 else if(p==9){vec2 w=u*1.7;float d=9.,e=9.,id=0.,an=0.;vec2 g0=floor(w),f0=fract(w);for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 q=vec2(x,y);float h1=h3(vec3(g0+q,1.7)),h2=h3(vec3(g0+q,8.3));vec2 z=q+.22+.56*vec2(h1,h2)-f0;float l=length(z);if(l<d){e=d;d=l;id=h1*6.28+h2*9.;an=atan(z.y,z.x);}else e=min(e,l);}float b=a*1.7,rr=.31+.035*sin(an*3.+id);float ring=smoothstep(rr+b,rr-b,d)*smoothstep(.17-b,.17+b,d)*smoothstep(-.92,-.70,sin(an+id))*smoothstep(-.96,-.80,sin(an*2.+id*1.7));o=max(ring,.45*smoothstep(.17+b,.17-b,d))*smoothstep(0.,.06,e-d);m=.30;}
 else if(p==10){float w=u.y*1.2+1.1*ns(r*9.)+.55*sin(u.x*1.2+r.y*9.);o=smoothstep(.24+a,.24-a,abs(fract(w)-.5));m=.48;}
 else if(p==11){float w=ns(vec3(u*.75,2.))*.7+ns(vec3(u*1.7,7.))*.3;o=smoothstep(.50,.51,w)*.55+.45*smoothstep(.60,.61,w);m=.4;}
 else if(p==12){vec2 q=fract(u)-.5,t=smoothstep(vec2(-a),vec2(a),.25-abs(q));o=mix(t.x,1.-t.x,t.y);m=.5;}
 else if(p==13){vec2 f=fract(u),q=abs(f-.27),l=min(abs(f-.64),abs(f-.76)),t=smoothstep(vec2(.17+a),vec2(.17-a),q),n=smoothstep(vec2(.022+a),vec2(.022-a),l),w=smoothstep(vec2(.016+a),vec2(.016-a),q);o=clamp((t.x+t.y)*.47*(1.-.55*max(w.x,w.y))+max(n.x,n.y)*.80,0.,1.);m=.42;}
 return mix(o,m,smoothstep(.28,.70,a));}
// puts the chosen print and finish on a part. ang = way round it (0 to 1), y = height, circ = size round, bare = 1 where lace and mesh may show skin
// stretched patterns and finishes that are part of a garment itself
void fabric(int i,float ang,float y,float circ,float bare,vec3 skin,vec3 r,float ndv,float px,float near,inout vec3 al,inout float ro,inout float shn,inout float h,inout float met){
 ivec2 k=uKm[i];vec4 P=uKp[i];float N=max(1.,floor(circ/P.w+.5));if(k.y>0)al=mix(al,P.rgb*(.92+.12*ns(r*40.)),pat(k.y,vec2(ang*N,y/P.w),px/P.w,r));
 int m=k.x;if(m==0)return;
 if(m==1){ro=.82;shn=.02;h+=sin(y*2100.)*sin(ang*circ*2100.)*.00006*near;}
 else if(m==2){ro=.27;shn=.60;}
 else if(m==3){ro=.33;shn=.95;al*=1.04;h+=(ns(vec3(r.x*9.,r.y*22.+r.x*7.,r.z*9.))-.5)*.0030;}
 else if(m==4){ro=.34;shn=.65;h+=(ns(r*260.)-.5)*.00055*near+(ns(r*120.)-.5)*.0004;}
 else if(m==5){ro=.11;shn=1.;h+=(ns(vec3(r.x*14.,r.y*34.,r.z*14.))-.5)*.0016;}
 else if(m==6){float tw=sin((y*1.1+ang*circ)*1500.)*clamp(1.4-px*1500.,0.,1.);al=al*(.82+.12*tw+.24*ns(r*22.));ro=.87;shn=0.;h+=tw*.0001;}
 else if(m==7){float n2=floor(circ/.0085),cx=ang*n2,z=abs(fract(cx)-.5),s=sin((y*430.+(fract(cx)<.5?1.:-1.)*z*5.));float f=clamp(1.3-px*160.,0.,1.);al*=1.-.30*f*(smoothstep(.30,.5,.5-z)+.35*(.5-.5*s));h+=(z*.0016+s*.00035)*f;ro=.9;shn=0.;}
 else if(m==8){al*=.55+1.5*pow(1.-ndv,1.6)+.18*ns(r*14.);ro=.95;shn=0.;}
 else if(m==9||m==10){float o;if(m==9){float n2=floor(circ/.034);o=lacep(vec2(ang*n2,y/.034),clamp(px/.032,.01,.6));}else{float n2=floor(circ/.0085);o=netl(vec2(ang*n2,y/.0085),.10,clamp(px/.0085,.02,.5));}
  vec3 base=mix(al*.42,mix(skin,al,.22),bare);al=mix(base,al*1.08,o);h+=o*.0004*near;ro=.6;shn=.15;}
 else if(m==11){met=.85;ro=.26;al=al*1.15+.05;}
 else if(m==13){ro=.12;shn=1.;met=-1.;al*=.92;h*=.35;h+=(ns(vec3(r.x*9.,r.y*20.,r.z*9.))-.5)*.0011;}
 else if(m==12){float g1=h3(floor(r*430.)),g2=h3(floor(r*430.)+9.);al=al*(.75+.35*g2)+step(.90,g1)*(al*1.6+.35)*smoothstep(0.,1.,near*.6+.4)*(.4+.6*g2);ro=.42;shn=.4;}}
in float vPw;uniform int uPu;
void main(){float alp=1.,hs=.5,pO=-1.,snug=0.;/* 1 = stretched so tight that it can't fold: leggings, tights, pantyhose, spandex */vec3 pC=vec3(0.);/* see-through cloth hands over softly from the skin to the piece that stands off it */float kv=uPu==1?smoothstep(.006,.050,vPw):0.;
#define KP(o) ((o)*(1.-kv)/max(1.-(o)*kv,.02))
if(uPu==2&&vPw<=.006)discard;vec3 hr0=uHair;vec3 r=vR,n=normalize(vN),v=normalize(uEye-vP);float ax=abs(r.x),px=length(fwidth(r))+1e-5;vec3 rn=normalize(cross(dFdx(r),dFdy(r))+vec3(0.,0.,1e-12));vec3 al=uSkin;float ro=.5,cloth=0.,h=0.,eyeS=0.,cav=1.,met=0.,ES=mix(1.03,1.17,uFem);
 vec2 ad=vec2(.722,-.692);float at=dot(vec2(ax,r.y)-uArm.xy,ad);bool arm=ax>.235&&r.y>.95;float near=clamp(1.6-px*900.,0.,1.);
 // skin: mottling, pores, flush
 float shn=uShine;float mot=ns(r*34.)*.6+ns(r*85.)*.4;al*=mix(.94,.975,uFem)+mix(.1,.045,uFem)*mot;al=mix(al,al*vec3(1.1,.84,.80),clamp(uRed*.7*smoothstep(1.2,1.5,r.y)+.22*ns(r*11.),0.,1.));al=mix(vec3(dot(al,vec3(.33))),al,.82);
 float pore=(ns(r*900.)-.5)*near,grn=(ns(r*vec3(430.,300.,430.))-.5)*clamp(1.8-px*500.,0.,1.);h=pore*mix(.00020,.00010,uFem)+grn*mix(.00017,.00012,uFem);/* skin is never one colour: blood nearer the surface in places, a cooler tone in others */{float bl=ns(r*21.+7.)*.55+ns(r*9.)*.45;al*=mix(vec3(.965,1.01,1.045),vec3(1.05,.955,.93),smoothstep(.28,.74,bl));al*=1.-.06*smoothstep(.60,.80,ns(r*150.))*near;}
 vec3 gC=uFit==10?uKc[8]:uC3*.8+.004,gT=uFit==10?uKc[9]:uC2;
 if(uFit==10&&vMs<.5){ // clothes from the kit: each layer covers the one under it
  float t=ax/.064,t4=t*t*t*t,fr=smoothstep(-.03,.0,r.z),hemB=uKh.x,hemT=uKh.y,sy=uKh.w;vec2 rl=vec2(ax,r.y)-uArm.xy;float pa=length(vec2(rl.x*.692+rl.y*.722,r.z+.02));bool onA=arm||(ax>.155&&pa<.060&&at>.0);bool leg=ax<.24&&!arm;
  float w1=ns(vec3(r.x*20.,r.y*75.+r.x*18.,r.z*20.)),w2=ns(vec3(r.x*28.,r.y*110.,r.z*28.)+4.),ndv=abs(dot(n,v)),tA=atan(r.x,r.z)/6.28318+.5,lA=atan(r.z,r.x-sign(r.x)*mix(uArm.w,.095,smoothstep(.55,.85,r.y)))/6.28318+.5,aA=atan(rl.x*.692+rl.y*.722,r.z+.02)/6.28318+.5;bool skirt=uK.y<2||uK.y==7||uK.y==8;vec3 skn=al;
  // ---- legwear
  if(uK.z>0&&leg&&r.y<sy&&(uK.z!=7||r.y>.138)&&(uK.z!=8||r.y>.098||(r.z>-.022&&r.z<.030))&&(uK.z!=10||r.y>.165)&&(uK.z!=12||r.y>.170)&&(uK.z!=13||r.y>.425)&&(uK.z!=15||r.x>0.)){float e=sy-r.y,cx=mix(uArm.w,.095,smoothstep(.55,.85,r.y)),an=atan(r.z,r.x-sign(r.x)*cx)/6.28318,hue=0.;vec3 c=uKc[4];int m=uK2.x;bool full=uK.z==6||uK.z==8||uK.z==10;if(full||uK.z==5||uK.z==14||uK.z==15||m==7||m==8||m>11)snug=1.;bool knit=m<4||(m>8&&m<12);if(uK.z==13){m=0;knit=true;}
   float band=full?0.:1.,scal=.006*abs(sin(an*50.));
   if(knit){bool in1=(e>.012&&e<.026)||(e>.036&&e<.050);if(m==1&&in1&&!full)c=uKc[5];if(m==2)c=mix(c,uKc[5],step(.5,fract(r.y/.056)));if(!full&&e<.008&&m!=1)c=mix(c,uKc[5],0.);
    if(m==9){vec2 q=vec2(an*9.,r.y/.062),k=abs(fract(q)-.5);float dm=k.x+k.y;c=mix(c,uKc[5],smoothstep(.5+.02,.5-.02,dm)*.85);vec2 k2=abs(fract(q+.5)-.5);float ln=min(abs(k2.x-k2.y),abs(k2.x+k2.y-1.));c=mix(c,uKc[4]*1.7+.05,smoothstep(.035,.015,ln)*.6);}
    if(m==11)c=mix(c,uKc[5],smoothstep(-.12,.12,sin(an*6.28318*11.)));
    al=c;cloth=1.;ro=.74;shn=.05;h=(ns(vec3(r.x*26.,r.y*95.,r.z*26.))-.5)*.0009*(g(r.y,.5,.035)*.6+.25)*(1.-snug);
    if(m==10){float cx1=fract(an*8.)-.5,tw=sin(r.y*120.),w0=smoothstep(.17,.10,abs(cx1-.11*tw))+smoothstep(.17,.10,abs(cx1+.11*tw));h+=.0016*min(w0,1.3)*near;al*=.78+.22*min(w0,1.2);ro=.85;}
    if(uK.z==13){float rb=.5+.5*sin((r.y-.505)*170.);float fr=smoothstep(-.02,.03,r.z);h+=.0018*rb*fr*g(r.y,.505,.055);al*=mix(1.,.80+.20*rb,fr*g(r.y,.505,.055));if(min(.585-r.y,r.y-.425)<.013)al=uKc[5];ro=.66;}h+=sin(an*(m==3?300.:430.))*(m==3?.00045:.00020)*near;if(m==3)al*=.86+.14*smoothstep(-.6,.5,sin(an*300.));if(!full)h-=.001*g(e,.0,.003)+.0005*g(e,.030,.0012)*step(.5,float(m==3));}
   else if(m==4){if(e>scal||full){float a=clamp(px/.032,.01,.6);vec2 u=vec2(an*13.,r.y/.034);float o=lacep(u,a);if(!full&&e<.052){o=max(o,.80*smoothstep(.0,.004,e-scal));o=max(o,smoothstep(.0022,.0008,abs(e-.052)));}al=mix(al,c,KP(mix(.30,.94,o)));pO=mix(.30,.94,o);pC=c;h+=o*.0004*near;if(o>.55){cloth=1.;ro=.55;shn=.25;}}}
   else if(m<7||m==15){float sc=m==5?.023:m==15?.0115:.046,cnt=m==5?17.:m==15?34.:8.;float a=clamp(px/sc,.02,.5);float o=netl(vec2(an*cnt,r.y/sc),m==5?.055:m==15?.075:.045,a);if(m!=6)o=max(o,.40*smoothstep(.16,.42,a));if(!full&&e<.020)o=1.;if(full&&e<.014)o=1.;al=mix(al,c,KP(o*.95));pO=o;pC=c;h+=o*.0004*near;if(e<(full?.014:.020)){cloth=1.;ro=.6;}}
   else if(m==7||m==13){al=c*(.92+.12*w1);cloth=1.;ro=.30;shn=.75;h=(w1*.7+w2*.3-.5)*.0010*(g(r.y,.5,.04)+.25);if(!full)h-=.0008*g(e,.012,.0012);if(m==13){ro=.12;shn=1.;met=-1.;h*=.5;}}
   else{float v0=1.-abs(dot(n,v));float o=mix(.50,.93,pow(v0,1.4));if(!full&&e<.045)o=max(o,.88);if(full&&r.y>.86)o=max(o,.80);if(m==12){float bk=smoothstep(.0034,.0020,abs(r.x-sign(r.x)*cx))*step(r.z,0.);o=max(o,bk*.97);}if(m==14){vec2 q=vec2(an*24.,r.y/.016);q.x+=.5*mod(floor(q.y),2.);o=max(o*.8,.95*smoothstep(.20,.15,length(fract(q)-.5)));}al=mix(al,c,KP(o));pO=o;pC=c;shn=.4;ro=.42;if(KP(o)>.75)cloth=1.;h*=.4;}
   if(uK.z==14&&e<.058){float o=lacep(vec2(an*13.,r.y/.034),clamp(px/.032,.01,.6));o=max(o,smoothstep(.0030,.0014,abs(e-.056)));o=max(o,smoothstep(.0030,.0014,e-.003*abs(sin(an*50.))));al=mix(skn,c,mix(.28,.95,o));h=o*.0005*near;cloth=o>.5?1.:0.;ro=.55;shn=.2;met=0.;}
   if(uK.z==9&&e<.012)al=mix(al,uKc[5],.9);if((knit||m==7)&&!(uK.z==14&&e<.058))fabric(2,lA,r.y,.42,0.,skn,r,ndv,px,near,al,ro,shn,h,met);}
  // ---- bottoms, or the lining of a skirt
  float cut=.842+max(ax-.02,0.)*mix(.66,.86,smoothstep(-.05,.05,r.z));
  if(skirt)cut=min(clamp(uSk.x+.020,.790,.900),.842+max(ax-.02,0.)*.22); // a fitted lining in the skirt's own colour, so the hip always runs into the thigh
  float d2=skirt?min(1.043-r.y,r.y-cut):min(1.043-r.y,r.y-hemB);if(uK.y==5||(skirt&&uUn==2)){float yt=.984+.10*max(ax-.05,0.);d2=min(yt-r.y,r.y-(.842+max(ax-.02,0.)*mix(.74,.98,smoothstep(-.05,.05,r.z))));d2=max(d2,min(.0062-abs(r.y-.990-.05*(ax-.14)),ax-.120));}if(skirt&&uUn==1)d2=min(1.043-r.y,r.y-.785);if(skirt&&uUn>2){cut=.842+max(ax-.02,0.)*mix(.60,.78,smoothstep(-.05,.05,r.z));d2=min((uUn==3?1.074:1.030)-r.y,r.y-cut);}if(skirt&&uUn==5)d2=min(1.000-r.y,r.y-(.815+max(ax-.02,0.)*.12));if(skirt&&uUn==6)d2=min(1.000-r.y,r.y-cut);if(skirt&&uUn==7)d2=min(1.043-r.y,r.y-cut);if(uK.y==6)d2=min(1.074-r.y,r.y-cut);
  if(uK.y==11)d2=min(1.000-r.y,r.y-(.815+max(ax-.02,0.)*.12));if(uK.y==12)d2=min(1.000-r.y+.002*abs(sin(tA*150.)),r.y-cut-.0025*abs(sin(ax*170.+r.z*170.)));if(uK.y==16)d2=min(1.043-r.y,r.y-cut);if(uK.y==17)d2=-1.;
  float bow=-1.;if(uK.y==13){float yt=.990+.06*max(ax-.05,0.);d2=min(yt-r.y,r.y-(.842+max(ax-.02,0.)*mix(.72,.92,smoothstep(-.05,.05,r.z))));if(ax>.118){vec2 q=vec2(r.z+.002,r.y-.996);float lp=.0042-abs(length((vec2(abs(q.x),q.y)-vec2(.017,.006))*vec2(.62,1.))-.0095),kn=.0075-length(q),st=r.y<.996&&r.y>.925?.0026-abs(abs(q.x)-.006-(.996-r.y)*.16):-1.;bow=max(max(lp,kn),st);d2=max(d2,max(bow,.0050-abs(q.y)));}}if(uK.y==3)d2=min(1.043-r.y,r.y-hemB-.004*ns(vec3(r.x*260.,1.,r.z*260.)));if(!leg)d2=-1.;
  if(leg&&!skirt&&d2<0.&&d2>-.016&&r.y<.95)al*=1.-.45*uKb.y*smoothstep(-.016,0.,d2)-.18*smoothstep(-.004,0.,d2);
  if(d2>0.){cloth=1.;pO=-1.;snug=uK.y==2||uK.y==4||uK.y==9||uK.y==14||(skirt&&uUn==1)?1.:0.;vec3 c=uKc[2],sk2=al;
   if(uK.y==12||(skirt&&uUn==6)){vec3 c1=skirt?uKc[11]:c,t1=skirt?uKc[12]:uKc[3];float o=lacep(vec2(tA*34.,r.y/.030),clamp(px/.03,.01,.6)),pn=smoothstep(.060,.052,ax-(r.y-.86)*.25);al=mix(c1*.45,mix(c1,t1,.35)*1.05,o*(1.-.55*pn));al=mix(al,c1*(.92+.1*w1),pn);al=mix(al,t1,smoothstep(.0060+px,.0060-px,d2));h=o*.0005*near*(1.-pn);ro=.58;shn=.18;}
   else if(skirt&&uUn>0){shn=uUn==1?.35:.14;ro=mix(.62,.26,shn);al=uKc[11]*(.9+.1*w1+.05*wv(r,px));h=(w1*.7+w2*.3-.5)*.0012*(1.-snug)+wv(r,px)*.00006;float w=uUn==2?.0050:.0085;al=mix(al,uKc[12],1.-smoothstep(w-px,w+px,d2));fabric(6,tA,r.y,1.05,0.,sk2,r,ndv,px,near,al,ro,shn,h,met);}
   else if(skirt){al=uKc[2]*(.74+.10*w1);ro=.7;shn=.05;h=wv(r,px)*.00006;fabric(1,tA,r.y,1.25,0.,sk2,r,ndv,px,near,al,ro,shn,h,met);}
   else if(uK.y==3){ // denim: twill, faded thighs, seams, fly, pockets, belt loops and a frayed hem
    float tw=sin((r.y*1.1+ax*.9+r.z*.9)*1500.)*clamp(1.4-px*1500.,0.,1.),fd=.5*g(ax,.10,.05)*smoothstep(.0,.06,r.z)*g(r.y,.88,.07);al=c*(.80+.10*tw+.26*w1+.5*fd)+.018*w2;ro=.86;shn=0.;h=tw*.00010+(w1*.7+w2*.3-.5)*.0018*(.5+g(r.y,.90,.05));
    vec3 st=uKc[3];float sm=0.,ln=0.;sm=max(sm,g(r.y,1.006,.0011));ln=max(ln,g(r.y,1.0025,.0008)+g(r.y,1.0395,.0008));
    if(r.z>.0){float fx=r.x-.0;if(r.y<1.006&&r.y>.90){sm=max(sm,g(fx,.0,.0011));float fy=max(.922-r.y,0.);ln=max(ln,g(fx,.018-fy*fy*28.,.0009)*step(.905,r.y));}
     float pk=length(vec2((ax-.150)*.9,r.y-1.012))-.062;if(r.y<1.004){sm=max(sm,g(pk,0.,.0011));ln=max(ln,g(pk,.004,.0008));if(pk<0.)al*=.93;}}
    else{float yk=r.y-(.985-ax*.22);sm=max(sm,g(yk,0.,.0011));ln=max(ln,g(yk,.004,.0008));sm=max(sm,g(r.x,0.,.0011)*step(r.y,.99));vec2 q=abs(vec2(ax-.078,r.y-.925))-vec2(.034,.036);float bx=max(q.x,q.y+max(0.,.0-(r.y-.925))*.0);sm=max(sm,g(bx,0.,.0010));ln=max(ln,g(bx,-.0035,.0008));}
    float sd=r.z+.004;sm=max(sm,g(sd,0.,.0012)*step(uArm.w-.02,ax)*step(r.y,1.0));
    al=mix(al,al*.45,clamp(sm,0.,1.)*.75);al=mix(al,st,clamp(ln,0.,1.)*.85*(.4+.6*step(.35,fract((r.y+r.x+r.z)*230.))));h-=.0010*sm;h+=.0003*ln;
    float lp=min(abs(ax-.062),min(abs(ax-.128),9.))-.0050;if(r.y>1.0&&lp<0.){h+=.0010;al*=.94;}
    if(r.z>.03&&length(vec2(r.x,r.y-1.0225))<.0085){al=vec3(.72,.55,.32);met=1.;ro=.28;h=.0010;}
    if(d2<.010&&r.y<.95)al=mix(al,vec3(.60,.62,.63),.75*smoothstep(.010,.001,d2+.005*ns(vec3(r.x*420.,r.y*60.,r.z*420.))));}
   else if(uK.y==15){ // joggers: soft jersey, ribbed cuffs and waistband, a drawstring, side pockets
    float fl2=ns(vec3(r.x*16.,r.y*34.+r.x*12.,r.z*16.)),wb=smoothstep(1.004-px,1.004+px,r.y),cf=1.-smoothstep(hemB+.032-px,hemB+.032+px,r.y),rb=sin((wb>.5?tA*150.:lA*110.)*6.28318);al=c*(.86+.10*w1+.06*fl2);ro=.86;shn=.0;h=(fl2-.5)*.0036*(.35+g(r.y,.50,.07)+g(r.y,.17,.05))+(w1-.5)*.0014;
    al=mix(al,uKc[3]*(.86+.14*rb),max(cf,wb*.0));if(max(cf,wb)>.5)h=rb*.00035*near;if(wb>.5)al=c*(.84+.14*rb);h-=.0009*(g(r.y,1.004,.0013)+g(r.y,hemB+.032,.0013));
    float sd=abs(r.z+.004)-.0075;if(ax>uArm.w-.02&&r.y<1.0&&r.y>hemB+.032)al=mix(al,uKc[3],1.-smoothstep(-px,px,sd));
    if(r.z>.0&&r.y<1.022&&r.y>.945){float ds=abs(ax-.010-(1.022-r.y)*.10);float o=smoothstep(.0030,.0020,ds);al=mix(al,uKc[3]*.95,o);h+=.0013*o;}float pk=abs(ax-.118-(1.0-r.y)*.22);if(r.z>.0&&r.y<.995&&r.y>.885){h-=.0010*g(pk,0.,.0016);al*=1.-.25*g(pk,0.,.0016);}}
   else{ // leggings and spandex shorts
    float fold=(g(r.y,1.035,.04)*.7+g(r.y,.86,.05)*.9+.18+g(r.y,.5,.035)*.6+g(r.y,.155,.03)*.7)*.45*(1.+2.5*uKb.y)*(1.-snug);if(snug>.5)w1=.5;shn=uK.y==4||uK.y==14||uK.y==11||uK.y==16?.35:.14;ro=mix(.62,.26,shn);al=c*(.9+.1*w1+.05*wv(r,px));h=(w1*.7+w2*.3-.5)*.0026*fold+wv(r,px)*.00006;h-=.0006*(g(r.y,1.004,.0011)+g(d2,.0095,.0011)*step(r.y,.95))*near;
    if(uK.y==14){float sd=abs(r.z+.004)-.014;if(ax>.10&&r.y<1.004){float p1=1.-smoothstep(-px,px,sd);al=mix(al,uKc[3]*(.9+.1*w1),p1);h-=.0006*g(sd,0.,.0013);}}if(uK.y==16&&r.y>1.019){al=uKc[3]*(.92+.08*sin(tA*900.));h-=.0008*g(r.y,1.019,.0012);}{int an=(int(uKb.w+.5)>>2)&3,ft=int(uKb.w+.5)>>4;
     if(ft>0&&r.z>0.&&r.y>.965&&r.y<1.036){float q=ax-.030-(r.y-.965)*.10,o=ft==2?smoothstep(px,-px,abs(q)-.0032):pat(12,vec2(q/.0100+.5,r.y/.0100),min(px/.0085,.5),r)*step(abs(q),.0050);al=mix(al,uKc[3],o);h+=.0006*smoothstep(.0055,.0035,abs(q));}
     if(an>0&&(uK.y==2||uK.y==9||uK.y==10)){float e=r.y-hemB-.021;if(an==2)al=mix(al,uKc[3],1.-smoothstep(.0068-px,.0068+px,abs(e-.0015)));else{vec2 u=vec2(lA*(uK.y==10?60.:uK.y==9?44.:32.),e/.0110+.5);float o=pat(12,u,min(px/.0085,.5),r)*step(abs(e),.0055);al=mix(al,uKc[3],o);h-=.0005*g(abs(e),.0062,.0010);}}}if(bow>0.){al=uKc[3];h+=.0012*smoothstep(0.,.002,bow);}
    if(uK.y==4||uK.y==5||uK.y==6||uK.y==11||uK.y==13||uK.y==16){float w=uK.y==5||uK.y==13?.0050:.0085;al=mix(al,uKc[3],1.-smoothstep(w-px,w+px,d2));}}
   if(!skirt){float lg=smoothstep(.905,.885,r.y);fabric(1,lg>.5?lA:tA,r.y,lg>.5?.46:1.05,uK.y==5||uK.y==6||(uK.y>10&&uK.y!=14&&uK.y!=15)?0.:step(r.y,cut-.01),sk2,r,ndv,px,near,al,ro,shn,h,met);}
   }
  // ---- garter belt: a band on the hips and four straps down to the stocking tops
  if(uK.w==2&&leg&&(skirt||d2<0.)){float b=min(1.034-r.y,r.y-.984),lx=r.z>0.?.108:.104,q=abs(ax-lx-(r.y-.86)*(-.10))-.0052;bool on=b>0.||(q<0.&&r.y<.99&&r.y>max(sy-.022,.70)&&abs(r.z-.005)>.02);if(on){al=uKc[10]*(.9+.15*ns(r*160.));cloth=1.;ro=.5;shn=.3;if(b>0.)fabric(5,tA,r.y,1.,0.,skn,r,ndv,px,near,al,ro,shn,h,met);h=b>0.?lacep(vec2(atan(r.z,r.x)*6.,r.y/.026),.05)*.0005-.0007*g(b,.004,.0011):.0006;if(b<0.&&r.y<sy-.004){vec2 k=vec2((ax-lx-(r.y-.86)*(-.10))/.0052,(r.y-sy+.013)/.009);if(max(abs(k.x),abs(k.y))<1.){al=vec3(.70,.70,.72);met=1.;ro=.25;}}}}
  // ---- tops
  // the crease between her breasts
  if(r.z>.035&&!onA&&r.y>1.25&&r.y<1.42){float cl=smoothstep(1.415,1.365,r.y)*smoothstep(1.250,1.280,r.y);al*=mix(vec3(1.),vec3(.46,.29,.25),cl*(.78*exp(-ax*ax/.000028)+.30*exp(-ax*ax/.00030)));}
  int T=uK.x;float d=-1.,yn=0.,trim=0.;bool brk=false;
  bool suit=T>16&&T<20;float cutS=.842+max(ax-.02,0.)*mix(.74,.94,smoothstep(-.05,.05,r.z)),mesh=0.;
  float nkR=length(vec2(ax,r.z+.022))-.066;
  float slv=T==4?.105:T==12?.150:T==13?.080:T==15?.088:T==29?.165:.468;
  if(T==0){if(!arm)d=min(min(1.338-r.y,r.y-1.285),(.150-ax)*.8);}
  else if(T==1||T==2){bool s1=T==1;yn=s1?mix(1.425,1.388,fr)+t4*mix(.055,.10,fr):mix(1.405,1.392,fr)+t4*mix(.10,.12,fr);float xa=(s1?.118:.124)+.105*(1.-smoothstep(1.275,1.40,r.y));if(!arm)d=min(min((yn-r.y)/sqrt(1.+pow(4.*t*t*t*.11/.064,2.)),(xa-ax)*.8),r.y-hemT);}
  else if(T==3||T==10){if(!onA){bool lc=T==10;float in1=.012+.022*smoothstep(1.262,1.300,r.y)+.050*pow(clamp((r.y-1.324)/.052,0.,1.),1.5),cup=r.z>.0?min((ax-in1)*.85,.0690-length(vec2(ax-.0690,(r.y-1.306)*(r.y>1.306?.86:1.04)))):-1.;if(lc)cup-=.0024*abs(sin(r.y*150.+ax*60.));
    float wing=ax>.080?min(r.y-hemT,(mix(1.264,1.353,smoothstep(-.08,.05,r.z))-r.y)*.85):-1.,band=min(r.y-hemT-(lc?.004*abs(sin(tA*110.)):0.),(lc?1.262:hemT+.019)-r.y),sx=mix(.086,.103,smoothstep(1.375,1.455,r.y)),stp=r.y>1.25?(lc?.0046:.0060)-abs(ax-(r.z>.0?sx:mix(.080,.103,smoothstep(1.25,1.45,r.y)))):-1.;if(r.z>.0&&r.y<1.362)stp=-1.;d=max(cup,wing);if(d>0.)d/=mix(1.,clamp(sqrt(1.-min(rn.y*rn.y,1.)),.22,1.),smoothstep(.078,.100,ax));d=max(d,max(band,stp));}}
  else if(T==4||T==5){yn=mix(1.462,1.420,fr)+t4*mix(.03,.055,fr);d=onA?min(slv-at,(yn-r.y)*(arm?0.:1.)+(arm?1.:0.)):min((yn-r.y)/sqrt(1.+pow(4.*t*t*t*.055/.064,2.)),r.y-hemT);}
  else if(T==6){if(!onA)d=min(1.386+.006*cos(r.x*60.)*fr-r.y,r.y-hemT);}
  else if(T==7){float xa=mix(.170,.046+.125*(1.-smoothstep(1.26,1.452,r.y)),fr);if(!onA)d=min(min((xa-ax)*.85,mix(1.285,1.520,fr)-r.y),r.y-hemT);if(r.y>1.455&&r.y<1.480&&length(vec2(ax,r.z+.022))<.064&&!arm)d=max(d,min(1.480-r.y,r.y-1.455));}
  else if(T==9){if(!arm){float k=clamp((r.y-1.250)/.140,0.,1.),hw=.0625*pow(1.-k,.60);float cup=r.z>.0?min(r.y-1.250,(hw-abs(ax-.0735+.006*k))*.85):-1.;float bnd=.0045-abs(r.y-1.2535),nk=r.y>1.375&&r.z>-.02?.0036-abs(ax-mix(.0675,.046,smoothstep(1.38,1.50,r.y))):-1.;if(r.z<-.0&&r.y>1.462&&r.y<1.486&&ax<.075)nk=max(nk,.0045-abs(r.y-1.474));d=max(cup,max(bnd,nk));}}
  else if(T==11){if(!onA)d=min(1.368+.004*cos(r.x*50.)*fr-r.y,r.y-hemT);}
  else if(T==12){d=onA?min(at-.048,slv-at):min(1.396-r.y,r.y-hemT);if(!onA&&ax>.135)d=min(d,1.385-r.y);}
  else if(T==13){yn=mix(1.455,1.300+ax*1.55,fr)+t4*mix(.03,.0,fr);d=onA?slv-at:min((yn-r.y)*mix(1.,.55,fr),r.y-hemT);}
  else if(T==14){yn=mix(1.418,1.396,fr)+t4*mix(.05,.10,fr);float xa=mix(.050+.085*(1.-smoothstep(1.27,1.36,r.y)),.106+.112*(1.-smoothstep(1.275,1.40,r.y)),fr);if(!arm)d=min(min((yn-r.y)/sqrt(1.+pow(4.*t*t*t*.10/.064,2.)),(xa-ax)*.8),r.y-hemT);}
  else if(T==15){float in1=r.y>1.264?.010+.025*smoothstep(1.264,1.300,r.y)+.046*smoothstep(1.330,1.460,r.y):.004+(1.264-r.y)*.55;yn=1.452+t4*.03;d=onA?slv-at:min(r.z>-.012?(ax-in1)*.85:yn-r.y,r.y-hemT-.010*(1.-fr));}
  else if(T==17||T==18){bool z=T==18;yn=z?mix(1.522,1.514,fr):mix(1.418,1.386,fr)+t4*mix(.06,.10,fr);float xa=z?mix(.225,.058,smoothstep(1.27,1.452,r.y)):.120+.105*(1.-smoothstep(1.275,1.40,r.y));if(z&&r.y>1.440&&nkR<.0)xa=.2;if(!arm)d=min(min(z?yn-r.y:(yn-r.y)/sqrt(1.+pow(4.*t*t*t*.10/.064,2.)),(xa-ax)*.8),leg||r.y>.95?r.y-cutS:-1.);}
  else if(T==19){yn=mix(1.462,1.432,fr)+t4*mix(.03,.055,fr);d=onA?slv-at:min((yn-r.y)/sqrt(1.+pow(4.*t*t*t*.055/.064,2.)),leg||r.y>.95?r.y-cutS:-1.);}
  else if(T==20){d=onA?slv-at:min(1.545-r.y,r.y-hemT);}
  else if(T==21){if(!onA){float bk=1.-fr,xa=.118+.105*(1.-smoothstep(1.275,1.40,r.y));yn=1.384+t4*.10;float f1=min(min((yn-r.y)/sqrt(1.+pow(4.*t*t*t*.10/.064,2.)),(xa-ax)*.8),r.y-hemT),b1=max(min(1.276-r.y,r.y-hemT),r.y>1.26&&r.y<1.475?(.0075-abs(ax-abs(r.y-1.360)*1.02))*.7:-1.);d=r.z>-.012?f1:b1;if(r.y>1.43&&ax>.080&&ax<.112&&bk>.2)d=max(d,.016-abs(ax-.096));}}
  else if(T==22||T==23){if(!onA){bool lg=T==22;float in1=.010+.018*smoothstep(1.262,1.300,r.y)+(lg?.045:.0)*pow(clamp((r.y-1.324)/.052,0.,1.),1.5),top1=lg?1.374-.10*max(.05-ax,0.):1.352+.010*smoothstep(.02,.075,ax)-.006*smoothstep(.10,.13,ax),cup=r.z>.0?min(min((ax-in1)*.85,top1-r.y),min(r.y-1.244,.0745-length(vec2(ax-.0690,(r.y-1.306)*(r.y>1.306?.80:1.04))))):-1.;
    float wing=ax>.080?min(r.y-hemT,(mix(1.268,1.350,smoothstep(-.08,.05,r.z))-r.y)*.85):-1.,band=min(r.y-hemT,(lg?1.264:1.263)-r.y),sx=mix(lg?.088:.100,.105,smoothstep(1.36,1.455,r.y)),stp=r.y>1.25?.0062-abs(ax-(r.z>.0?sx:mix(.080,.105,smoothstep(1.25,1.45,r.y)))):-1.;if(r.z>.0&&r.y<1.345)stp=-1.;d=max(cup,wing);d=max(d,max(band,stp));}}
  else if(T==24){yn=mix(1.455,1.402,fr)+t4*mix(.03,.075,fr);float xa=.140+.080*(1.-smoothstep(1.22,1.40,r.y));if(!arm)d=min(min((yn-r.y)/sqrt(1.+pow(4.*t*t*t*.075/.064,2.)),(xa-ax)*.8),r.y-hemT);}
  else if(T==25){yn=mix(1.462,1.440,fr)+t4*.04;d=onA?slv-at:min((yn-r.y)/sqrt(1.+pow(4.*t*t*t*.04/.064,2.)),r.y-hemT);mesh=onA||r.y>1.378+.004*cos(r.x*50.)*fr||r.y<1.222?1.:0.;}
  else if(T==27){if(!onA){/* two crossed panels, tight, cut just above the bottom of the bust, on halter straps */float bk=smoothstep(.02,-.05,r.z),in2=(.001+.024*smoothstep(1.322,1.392,r.y)),top2=mix(1.396-.10*max(ax-.085,0.),1.340,bk),low=mix(1.2705-.0030*g(ax,.069,.040),1.262,bk);d=min(top2-r.y,r.y-low);if(r.z>.02&&r.y>1.322)d=min(d,(ax-in2)*.9);float sx=mix(.078,.046,smoothstep(1.37,1.49,r.y)),stp=r.y>1.355&&r.z>-.03?.0085-abs(ax-sx):-1.;if(r.z<.0&&r.y>1.458&&r.y<1.486&&ax<.075)stp=max(stp,.0085-abs(r.y-1.472));d=max(d,stp);}}
  else if(T==28){if(!onA){/* a fitted band over the bust; the frill that hangs from it is real cloth (class Frill) */float bk=smoothstep(.02,-.05,r.z);d=min(mix(1.392-.012*g(ax,0.,.020)+.004*cos(ax*70.),1.336,bk)-r.y,r.y-mix(1.282,1.285,bk));float sx=mix(.080,.103,smoothstep(1.375,1.455,r.y)),stp=r.y>1.34?.0068-abs(ax-(r.z>.0?sx:mix(.080,.103,smoothstep(1.25,1.45,r.y)))):-1.;d=max(d,stp);}}
  else if(T==29){yn=mix(1.480,1.456,fr)+t4*mix(.03,.035,fr);d=onA?slv-at:min((yn-r.y)/sqrt(1.+pow(4.*t*t*t*.035/.064,2.)),r.y-hemT);}
  else if(T==26){d=onA?slv-at:min(1.522-r.y,r.y-hemT);}
  else if(T==16){if(!onA){float in1=.012+.018*smoothstep(1.250,1.360,r.y),sx=mix(.082,.103,smoothstep(1.37,1.455,r.y)),stp=r.y>1.30?.0085-abs(ax-(r.z>.0?sx:mix(.080,.103,smoothstep(1.25,1.45,r.y)))):-1.;yn=mix(1.330,1.366+.012*smoothstep(.03,.08,ax)-.020*smoothstep(.095,.14,ax),fr);d=min(yn-r.y,r.y-hemT);if(r.z>.02&&r.y>1.243)d=min(d,(ax-in1)*.9);d=max(d,stp);}}
  else{yn=mix(1.335,1.372-.014*g(ax,0.,.016)+.010*g(ax,.066,.034),fr);if(!onA)d=min(yn-r.y,r.y-hemT);}
  if(!onA&&T>0&&!suit&&d<0.&&d>-.016&&r.y<hemT+.001)al*=1.-.50*uKb.x*smoothstep(-.016,0.,d);
  if(d>0.){vec3 c=uKc[0],sk2=al;cloth=1.;shn=.12;ro=.62;float fold=(g(r.y,1.12,.05)*.8+g(r.y,1.23,.03)*.5+.22+(onA?g(at,.27,.05):0.))*(1.+2.2*uKb.x);
   if(T==0){c*=.6;shn=0.;ro=.8;}
   if(T==1){float sm=g(r.y,1.246,.0011)+g(d,.0075,.0011);h=-.0007*sm*near;c*=1.-.35*sm*near;c=mix(c,uKc[1],1.-smoothstep(.0030-px,.0030+px,abs(r.y-1.236)));fold*=.5;}
   else{h=0.;float pip=T==2?.011:T==3||T==9?.0034:T==10?.0028:T==16?.0044:T==8?.0075:.0060;if((T==3||T==10)&&!onA)pip*=1.-.8*smoothstep(.092,.106,ax)*smoothstep(1.312,1.325,r.y);if(T==2){float sd=abs(r.z+.004)-.02;if(r.y<1.39&&r.y>hemT&&ax>mix(uArm.w,.05,smoothstep(.90,.96,r.y)))c=mix(c,uKc[1],1.-smoothstep(-px,px,sd));shn=.85;ro=.30;}
    float edge=(T==4||T==5||T==13||T==15||T==19||T==20||T==25||T==26)&&onA?slv-at:d;if(T==21||T==22||T==23)pip=.0040;if(T==20||T==25)pip=.0;c=mix(c,uKc[1],1.-smoothstep(pip-px,pip+px,edge));h-=.0008*g(edge,pip+.002,.0014)*near;if(T==3){shn=.06;ro=.60;fold*=.3;if(r.z>.02&&r.y>1.262){float sm=abs(ax-.074-.10*(r.y-1.31));h-=.0006*g(sm,0.,.0012)*near*smoothstep(1.352,1.335,r.y);h+=.0008*g(length(vec2(ax-.0690,(r.y-1.306)*1.04)),.0635,.0016)*smoothstep(1.312,1.296,r.y);}}if(T==15&&!onA&&r.z>.0){float q=length(vec2(ax,r.y-1.264));h+=.0022*sin(atan(r.y-1.264,ax)*26.)*smoothstep(.085,.02,q);shn=.06;ro=.75;}if(T==16){shn=.30;ro=.48;fold*=.4;if(r.z>.02&&r.y>1.243&&r.y<1.366){float ey=length(vec2(ax-(.012+.018*smoothstep(1.250,1.360,r.y))-.0045,(fract((r.y-1.250)/.024+.5)-.5)*.024));c=mix(c,vec3(.55),smoothstep(.0036,.0026,ey));}h-=.0005*g(abs(ax-.074),0.,.0012)*step(r.y,1.36)*step(.0,r.z);}if(T==4||T==5||T==12||T==13){shn=.04;ro=.78;}if(T==9){shn=.10;ro=.52;fold*=.3;}if(T==13&&!onA&&r.z>.0){float w=(r.y-1.300)-r.x*1.55;h-=.0012*g(w,.0,.003)*step(r.y,1.36);if(r.y<hemT+.03)h+=.0016*sin((ax*1.2+(r.y-hemT))*260.)*g(ax,0.,.05);}if(T==11&&r.z>.0)h-=.0022*g(ax,0.,.012)*(.6+.4*sin(r.y*300.));if(T==6||T==7||T==11||T==14){shn=.25;ro=.5;}
    if(suit){fold*=.45;shn=.5;ro=.34;if(uKm[0].x==0){shn=1.;ro=.12;met=-1.;fold*=.6;}h-=.0006*(g(ax,mix(.074,.060,smoothstep(1.2,1.0,r.y)),.0011)*step(r.y,1.36))*near;
     if(T==18&&r.z>.0&&r.y>1.12){float zp=abs(r.x),tt=step(.5,fract(r.y*230.+step(0.,r.x)*.5));if(zp<.0062){c=mix(c*.6,vec3(.62,.63,.66),step(zp,.0030)*(.55+.45*tt));if(zp<.0030){met=1.;ro=.28;}h-=.0007*g(zp,.0062,.0010);}float pl=max(abs(r.x)-.0042,abs(r.y-1.462)-.0085);if(pl<0.){c=vec3(.70,.71,.74);met=1.;ro=.22;h+=.0016;}}}
    if(T==20){shn=.05;ro=.78;h+=sin((onA?aA*60.:tA*150.)*6.28318)*.00022*near;h-=.0009*g(r.y,1.462,.0016);}
    if(T==21){shn=.30;ro=.45;c=mix(c,uKc[1],(1.-smoothstep(.009-px,.009+px,r.y-hemT))*.9);h-=.0008*g(r.y,hemT+.009,.0011)*near;}
    if(T==22||T==23){shn=.35;ro=.42;fold*=.3;if(r.z>.02&&r.y>1.244){h-=.0007*g(length(vec2(ax-.0690,(r.y-1.306)*1.04)),.0665,.0014)*smoothstep(1.318,1.298,r.y);h-=.0005*g(ax,.074+.10*(r.y-1.31),.0012)*step(r.y,1.35)*near;}if(T==22&&r.y<1.244){float bn=abs(fract(tA*13.)-.5);h+=.0007*(1.-smoothstep(.05,.09,bn));}if(r.z>.03&&length(vec2(ax*.8,r.y-(T==22?1.300:1.306)))<.0052){c=uKc[1];h+=.0010;}}
    if(T==24){shn=.03;ro=.80;}
    if(T==28){shn=.10;ro=.62;fold*=.4;pip=.0045;float ga=sin(tA*620.);if(r.y>1.300&&r.y<1.336&&r.z>-.2)h+=ga*.0007*near;c=mix(c,uKc[1],1.-smoothstep(pip-px,pip+px,d));}
    if(T==27){shn=.35;ro=.42;fold*=.5;pip=.0050;if(r.z>.0){float w=(r.y-1.318)-r.x*.62;h-=.0014*g(w,.0,.0022)*step(r.y,1.37);float s2=w>0.?-r.x:r.x;h+=.0022*(ns(vec3((r.y+s2*.62)*95.,s2*9.,3.))-.5);c*=1.-.25*g(w,0.,.0020)*step(r.y,1.37);}c=mix(c,uKc[1],1.-smoothstep(.0045-px,.0045+px,d));}
    if(T==26){shn=.10;ro=.62;float cu=onA?step(at,.468)*step(.436,at):step(r.y,hemT+.024)+step(1.440,r.y)*step(nkR,.004);if(cu>.5){c=uKc[1];h+=sin((onA?aA*46.:tA*120.)*6.28318)*.00032*near;}if(onA){float q=abs(rl.x*.722-rl.y*.692*0.+r.z*0.);float s1=min(abs(aA-.5),1.-abs(aA-.5));if(s1<.030&&s1>.014)c=uKc[1];}if(r.z>.0&&!onA){float zp=abs(r.x),tt=step(.5,fract(r.y*230.+step(0.,r.x)*.5));if(zp<.0065){c=mix(c*.5,vec3(.66,.67,.70),step(zp,.0028)*(.55+.45*tt));if(zp<.0028)met=1.;h-=.0008*g(zp,.0065,.0011);}}}}
   al=c*(.9+.1*w1+.05*wv(r,px));h+=(w1*.7+w2*.3-.5)*.0026*fold+wv(r,px)*.00006;
   if(T!=0&&T!=3&&T!=9&&T!=10&&T!=11&&T!=16&&!suit&&T<20){float st=smoothstep(.0011,.0004,abs(d-.0135))*step(.38,fract((r.x*.8+r.y+r.z)*175.))*near;al=mix(al,al*1.55+.035,st*.5);h+=st*.00035-.0005*g(d,.0135,.0016)*near;}
    if(T==8){shn=.45;ro=.42;float an=atan(r.x,r.z),bn=abs(fract(an*3.2)-.5);float b1=1.-smoothstep(.030,.045,abs(bn-.25));h+=.0009*b1-.0006*g(abs(bn-.25),.045,.012);al*=.92+.12*b1;if(r.z>.0&&ax<.020){float y=fract(r.y*46.),X=ax/.017,k=min(abs(y-X*.5),abs(y-1.+X*.5));float la=smoothstep(.13,.07,k)*step(X,1.);al=mix(al*.6,uKc[1],la);h+=la*.0010;float ey=length(vec2(ax-.0178,(fract(r.y*46.)-.5)/46.));al=mix(al,vec3(.62),smoothstep(.0028,.0020,ey));}}
   if(T==10&&d>.0028){float o=lacep(vec2(tA*30.,r.y/.030),clamp(px/.03,.01,.6));al=mix(al*.40,al*1.1,max(o,.0));h+=o*.0005*near;}
   if(mesh>.5){float o=netl(vec2(onA?aA*26.:tA*84.,(onA?at:r.y)/.0085),.10,clamp(px/.0085,.02,.5));bool ed2=(onA?slv-at:d)<.006;o=ed2?1.:o;al=mix(mix(sk2,c,.16),al,o);h=o*.0003*near;if(!ed2&&o<.5)cloth=0.;ro=.55;}
   if(T>0)fabric(0,onA?aA:T==29?atan(r.x,(r.z<-.022?-1.:1.)*max(abs(r.z+.022),.115*smoothstep(1.34,1.42,r.y)))/6.28318+.5:tA,onA?at:r.y,onA?.25:.80,onA?1.:(T==9||T==10||T==3||T==11||T==1||suit||T==21||T==22||T==23||T==25||T==27||T==28)?0.:clamp(smoothstep(1.232,1.215,r.y)+smoothstep(1.400,1.415,r.y),0.,1.),sk2,r,ndv,px,near,al,ro,shn,h,met);
   if(T==29){ // gathered into ribbed cuffs and a ribbed band at the waist
    float e=onA?slv-at-.028:r.y-hemT-.034,sw=max(px*1.5,.0012),rb=1.-smoothstep(-sw,sw,e),nb=onA?0.:(1.-smoothstep(.010-sw,.010+sw,yn-r.y))*step(1.40,r.y),ga=onA?smoothstep(.040,.0,e)+smoothstep(.004,.016,at)*smoothstep(.050,.020,at)*.7:smoothstep(.045,.0,e),q=onA?aA*17.:tA*46.,ri=sin((onA?aA*62.:tA*190.)*6.28318)*near;
    ro=.80;shn=.02;h+=(ns(vec3(q*2.,(onA?at:r.y)*22.,1.))-.5)*.0040*ga*(1.-rb)*near;al*=1.-.30*g(e,.002,.004)*(1.-rb);al=mix(al,uKc[1]*(.93+.07*ri*rb),max(rb,nb));h=mix(h,ri*.00030,rb);h*=1.-nb;}
  }
  // ---- choker: 1 = stretchy woven loops, 2 = a ribbon
  {int ck=int(uKb.w+.5)&3;if(ck>0&&d<0.&&!arm&&r.y>1.44&&r.y<1.60&&nkR<.02){float th=atan(r.x,r.z+.022)/6.28318+.5,y=r.y-1.536+.10*(r.z+.022)*.5,o;if(ck==1){float u=th*24.*6.28318,k=.45*(.35+.65*abs(cos(u))),s1=abs(y-.0052*sin(u))*(1.-k),s2=abs(y+.0052*sin(u))*(1.-k),s3=abs(abs(y)-.0052)+.0040*step(.0,-1.);o=smoothstep(.0017+px*.5,.0017-px*.5,min(min(s1,s2),s3+.0002));}else o=smoothstep(-px,px,.0062-abs(y));al=mix(al,uKc[13],o);cloth=max(cloth,step(.5,o));ro=mix(ro,.6,o);shn=mix(shn,.15,o);h+=.0009*o;}}
  if(d<0.&&d>-.007&&cloth<.5)al*=1.-.28*smoothstep(-.007,0.,d);}
 else if(vMs<.5&&uFit==11){ // Dane's own clothes: uK = top, bottoms
  float t=ax/.064,t4=t*t*t*t,fr=smoothstep(-.03,.0,r.z),tA=atan(r.x,r.z)/6.28318+.5,w1=ns(vec3(r.x*18.,r.y*60.+r.x*14.,r.z*18.)),w2=ns(vec3(r.x*9.,r.y*22.+r.x*9.,r.z*9.));bool onA=arm||(ax>.205&&at>.03&&r.y>1.2),leg=ax<.26&&!onA;int T=uK.x,Bt=uK.y;
  float lo=Bt==1?.345:Bt==2?.33:Bt==3?.605:.79+max(ax-.02,0.)*.30,d2=leg?min(1.043-r.y,r.y-lo):-1.;
  if(d2>0.){vec3 c=uKc[2];float sd=abs(r.z+.004)-(Bt==1?.009:.016);cloth=1.;shn=Bt==1||Bt==3?.02:.5;ro=Bt==1||Bt==3?.86:.36;if(ax>.115&&r.y<1.0){c=mix(c,uKc[3],1.-smoothstep(-px,px,sd));h-=.0006*g(sd,0.,.0014);}
   if(Bt==1){float rb=sin(atan(r.z,ax-uArm.w)*56.),cf=1.-smoothstep(.375-px,.375+px,r.y);if(cf>.5)c=uKc[3]*(.88+.12*rb);h=cf*rb*.0004*near+(w2-.5)*.0040+(w1-.5)*.0012;if(r.z>.0&&r.y<1.02&&r.y>.93){float o=smoothstep(.0034,.0022,abs(ax-.012-(1.02-r.y)*.11));c=mix(c,uKc[3],o);h+=.0014*o;}float pk=abs(ax-.128-(1.0-r.y)*.20);if(r.z>.0&&r.y<.99&&r.y>.86){h-=.0011*g(pk,0.,.0018);c*=1.-.25*g(pk,0.,.0018);}}
   else{h=(w1-.5)*.0020+(w2-.5)*(Bt==3?.0035:.0012);if(Bt!=3)c=mix(c,uKc[3],1.-smoothstep(.010-px,.010+px,d2));else c=mix(c,uKc[3],1.-smoothstep(.012-px,.012+px,r.y-lo));}
   if(r.y>1.006)h+=sin(tA*900.)*.0002*near-.0009*g(r.y,1.006,.0014);al=c*(.88+.10*w1+.05*wv(r,px));}
  float slv=T==1?.170:.462,yn=T==2?mix(1.448,1.400,fr)+t4*mix(.03,.06,fr):mix(1.488,1.464,fr)+t4*mix(.02,.026,fr),d=-1.;
  if(T==1||T==3)d=onA?slv-at:min((yn-r.y)/sqrt(1.+pow(4.*t*t*t*.05/.064,2.)),r.y-.937);if(T==2&&!onA){float xa=.150+.085*(1.-smoothstep(1.25,1.42,r.y));d=min(min((yn-r.y)/sqrt(1.+pow(4.*t*t*t*.06/.064,2.)),(xa-ax)*.8),r.y-.937);}
  if(d>0.){cloth=1.;shn=.02;ro=.84;vec3 c=uKc[0];float e=onA?slv-at:d;bool rib=(!onA&&yn-r.y<.016&&ax<.10)||(T==3&&onA&&e<.026)||(T==2&&d<.009&&r.y>1.0);if(rib)c=uKc[1];h=(w2-.5)*.0052*(onA?.7:.6+.6*g(r.y,1.10,.10))+(w1-.5)*.0016;h-=.0008*(g(e,.014,.0014)+g(r.y,.950,.0014)*step(ax,.24))*near;if(rib)h+=sin((onA?at:tA)*(onA?1.:900.))*.0002*near;al=c*(.87+.11*w1+.05*wv(r,px));}
  else if(d>-.007)al*=1.-.25*smoothstep(-.007,0.,d);}
 else if(vMs<.5){
  float d=-1.;vec3 c=uC1;float pip=.011;
  if(uFit==0)d=min(1.062-r.y,r.y-.80);
  float cut=.842+max(ax-.02,0.)*(uFit==8?mix(.66,.86,smoothstep(-.05,.05,r.z)):.5); // leg line of the brief that is built into the skirts
  if(uFit==1||uFit==4||uFit==7){float lo=uFit==1?.72:uFit==7?cut:.13,t=ax/.064,front=smoothstep(-.03,.0,r.z);float yn=mix(1.405,mix(1.352,1.392,uFem),front)+t*t*t*t*mix(.10,.12,front);
   float xa=.124+.105*(1.-smoothstep(1.275,1.40,r.y));float dn=(yn-r.y)/sqrt(1.+pow(4.*t*t*t*.12/.064,2.));d=arm?-1.:min(min(dn,(xa-ax)*.8),r.y-lo);}
  if(uFit==6){float t=ax/.064,front=smoothstep(-.03,.0,r.z);float yn=mix(1.415,1.398,front)+t*t*t*t*.11;float xa=.124+.105*(1.-smoothstep(1.275,1.40,r.y));
   float dt=arm?-1.:min(min((yn-r.y)/sqrt(1.+pow(4.*t*t*t*.11/.064,2.)),(xa-ax)*.8),r.y-1.225),db=min(1.05-r.y,r.y-.80);d=max(dt,db);if(r.y<1.1&&ax<.235)c=mix(uC3*1.6,uC1,.0);}
  if(uFit==2)d=min(1.06-r.y,r.y-.13);
  if(uFit==3){float rad=length(vec2(ax,r.z+.022))-mix(.071,.062,uFem);d=max(rad,1.452-.5*max(r.z,0.)-r.y);if(at>.02&&ax>.2)d=uArm.z-at;d=min(d,r.y-.70);bool low=r.y<1.0&&ax<.235;if(low)c=uC2;if(ax<.235&&abs(r.y-1.006)<.02){c=vec3(.025);}}
  // training set: a sports top with wide straps, and high-waisted leggings down to the ankle
  if(uFit==9){float t=ax/.064,front=smoothstep(-.03,.0,r.z);float yn=mix(1.425,1.388,front)+t*t*t*t*mix(.055,.10,front);float xa=.118+.105*(1.-smoothstep(1.275,1.40,r.y));
   float dt=arm?-1.:min(min((yn-r.y)/sqrt(1.+pow(4.*t*t*t*.10/.064,2.)),(xa-ax)*.8),r.y-1.226),db=min(1.043-r.y,r.y-.121);d=max(dt,db);c=uC1;}
  bool sock=false;
  if(uFit==8){d=arm?-1.:max(min(min(1.338-r.y,r.y-1.285),(.150-ax)*.8),min(1.043-r.y,r.y-cut));c=vec3(.016,.016,.019);if(r.y<1.1)shn=0.;}
  if(uFit==5||uFit==8){if(uFit==5){float rad=length(vec2(ax,r.z+.022))-.062;d=max(rad,1.452-.5*max(r.z,0.)-r.y);if(at>.02&&ax>.2)d=uArm.z-at;d=min(d,r.y-cut);}
   if(r.y<.745&&ax<.24&&r.y>=uBoot){sock=true;d=-1.;float e=.745-r.y;cloth=1.;ro=.72;al=vec3(.70,.69,.66);if((e>.012&&e<.026)||(e>.036&&e<.050))al=uC2;h=sin(atan(r.x-sign(r.x)*uArm.w,r.z)*70.)*.00022*near+(ns(vec3(r.x*26.,r.y*95.,r.z*26.))-.5)*.0009*(g(r.y,.5,.035)*.6+g(r.y,uBoot+.02,.025));h-=.001*g(e,.0,.003);}}
  if(d>0.){bool belt=uFit==3&&ax<.235&&r.y<1.026;
   if(!belt){float sd=abs(r.z+.004)-.02;if(r.y<1.39&&((uFit!=5&&uFit!=7)||r.y>1.02)&&uFit!=8&&uFit!=9&&ax<.235&&ax>mix(uArm.w,.05,smoothstep(.90,.96,r.y))){float pp=1.-smoothstep(-px,px,sd);c=mix(c,uC2,pp);met=max(met,pp*uMetal);h-=.0006*g(sd,0.,.0016)*near;}{float pp=(1.-smoothstep(pip-px,pip+px,d))*((uFit==8||uFit==9||((uFit==5||uFit==7)&&r.y<1.02))?0.:1.);c=mix(c,uC2,pp);met=max(met,pp*uMetal);}h-=.0008*g(d,pip+.002,.0016)*near;}
   if(uFit==9&&!arm){ // stitched seams: waistband, under-bust band, bound edges, and a teal line down the outside of each leg
    float sm=g(r.y,1.004,.0011)*step(r.y,1.1)+g(r.y,1.246,.0011)+g(d,.0075,.0011);h-=.0007*sm*near;c*=1.-.35*sm*near;
    if(r.y<1.1){float ph=r.z+.004,ed=abs(ph)-.0032,pp=(1.-smoothstep(-px,px,ed))*step(uArm.w-.02,ax)*step(r.y,.998);c=mix(c,uC2*.85,pp);}
    else{float pp=1.-smoothstep(.0030-px,.0030+px,abs(r.y-1.236));c=mix(c,uC2*.85,pp);}}
   else if(r.y<.985)h-=.0007*g(r.y,.716,.0018)*near;
   float weave=sin(r.y*2600.)*sin((r.x+r.z)*2600.)*clamp(1.4-px*2600.,0.,1.);
   // stretch folds where the body bends
   float w1=ns(vec3(r.x*20.,r.y*75.+r.x*18.,r.z*20.)),w2=ns(vec3(r.x*28.,r.y*110.,r.z*28.)+4.);float fold=g(r.y,1.055,.05)*.9+g(r.y,.86,.05)*1.1+.18;if(r.y<.80&&ax<.24)fold*=.35;if(uFit==4||uFit==2)fold+=g(r.y,.5,.04)*.35;if(uFit==9){fold*=.45;fold+=g(r.y,.5,.035)*.30+g(r.y,.155,.03)*.35;}if(ax>.2)fold=.5+g(at,.27,.05);
   {float a1=atan(r.y-.90,ax-.012),rr=length(vec2(ax-.012,r.y-.90)),ray=1.-abs(2.*ns(vec3(a1*7.,rr*16.,sign(r.x)*3.+r.z*4.))-1.),rg=1.-abs(2.*ns(vec3(r.x*17.+r.y*9.,r.y*52.,r.z*17.))-1.);float pull=smoothstep(.17,.03,rr)*step(ax,.2);h+=uShine*(pow(ray,3.)*.0*pull+pow(rg,3.)*.0024*fold);}
   h+=(w1*.7+w2*.3-.5)*.0026*fold*(1.-.5*uShine)+weave*.00007*(1.-uShine);al=c*(.9+.1*w1+.05*weave);cloth=1.;ro=mix(.62,.24,shn);if(ax>.2&&!arm)met*=.0;}
  else if(uFit==7&&r.y<1.&&ax<.24){ // fishnets: a seamless diamond net wrapped around each leg
   float an=atan(r.z,r.x-sign(r.x)*mix(uArm.w,.095,smoothstep(.55,.85,r.y)))/6.28318,v=r.y/.023;vec2 q=abs(fract(vec2(an*17.+v,an*17.-v))-.5);float ln=.5-max(q.x,q.y),w=.055,aa=clamp(px/.023,.02,.5);
   float net=1.-smoothstep(w-aa*.5,w+aa,ln);net=mix(net,.40,smoothstep(.16,.42,aa));al=mix(al,vec3(.012,.011,.014),net*.93);h+=net*.0004*near;}
  else if(!sock)al*=1.-.3*smoothstep(-.007,0.,d);
 }
 if(vMs<.5){
  if(uBelt>.5&&r.y>1.004&&r.y<1.051&&ax<.235){float by=r.y-1.0275;vec3 le=uFit==10?uKc[10]:mix(vec3(.03,.026,.024),uC3*.6,.3);al=le;cloth=1.;ro=.36;met=0.;h=(ns(r*210.)-.5)*.0004*near-.0009*g(abs(by),.0175,.0012);if(uFit==10)fabric(5,atan(r.x,r.z)/6.28318+.5,r.y,.9,0.,al,r,abs(dot(n,v)),px,near,al,ro,shn,h,met);
   float stud=length(vec2(fract(ax*26.)-.5,by*26.))/26.;if(ax>.05&&stud<.0068){al=vec3(.72,.55,.25);met=1.;h+=.002*(1.-stud/.0068);}
   if(r.z>.0&&ax<.046){vec2 b=vec2(ax/.042,by/.0265);float bd=pow(pow(b.x,4.)+pow(abs(b.y),4.),.25);if(bd<1.){al=mix(vec3(.78,.58,.22),vec3(.70,.72,.76),step(.62,bd)*step(bd,.8));met=1.;ro=.24;h=.0022*smoothstep(1.,.86,bd)-.0011*g(bd,.72,.05)+.0009*smoothstep(.36,.2,length(vec2(r.x*30.,by*48.)));}}}
  if(r.y<uBoot&&ax<.24){float e=uBoot-r.y;vec3 le=uC3*.9+.004;cloth=1.;ro=.34;h=(ns(r*190.)-.5)*.0005*near;al=le;
   float bx=ax-uArm.w-.012*smoothstep(.1,.0,r.y),fz=r.z;
   if(e<.02){al=uC2;met=uMetal;h-=.0007*g(e,.02,.002);}
   if(fz>.0&&r.y>.06){float tg=smoothstep(.021,.019,abs(bx));al=mix(al,le*.55,tg);float y=fract(r.y*42.),X=abs(bx)/.017;float cr=min(abs(y-X*.5),abs(y-1.+X*.5));float la=smoothstep(.13,.08,cr)*step(X,1.);al=mix(al,uC2,la);h+=la*.0011;float ey=length(vec2(abs(bx)-.0185,(fract(r.y*42.)-.5)/42.));al=mix(al,vec3(.45),smoothstep(.0028,.002,ey));}
   if(r.y<.075){float cap=r.z-.118;h-=.0009*g(cap,0.,.0022);if(cap>0.)al*=1.25;}
   if(r.y<.021){al=vec3(.62,.61,.58);ro=.7;}h-=.0012*g(r.y,.0225,.002);}
  else if(uNoPad<.5&&uFit!=2&&uFit!=4&&uFit!=5&&uFit!=7&&uFit!=8&&uFit!=9&&r.y>.443&&r.y<.584&&ax<.24){al=vec3(.04);cloth=1.;ro=.62;float e=min(r.y-.443,.584-r.y);if(e<.012)al=uC2;h=-.0011*g(e,.013,.002)+(ns(r*vec3(60.,60.,60.))-.5)*.0009+sin(r.y*900.)*.00012*near;if(r.z>.02){h-=.0014*(g(r.y,.49,.003)+g(r.y,.537,.003))*smoothstep(.05,.03,abs(ax-uArm.w));}}
  if(uElbow>.5&&arm&&at>.23&&at<.348){float e=min(at-.23,.348-at);al=vec3(.035);if(e<.009)al=uC2;cloth=1.;ro=.6;h=-.0011*g(e,.0095,.002)+(ns(r*60.)-.5)*.0009;}
  float gA=uGlove>1.5&&uFit==10?.175:.455;
  if(uGlove>.5&&(uFit!=10||uGlove<2.5)&&arm&&at>gA){float e=at-gA;al=gC;cloth=1.;ro=.46;shn=uShine*.3;h=(ns(r*200.)-.5)*.0005*near;if(e<.009){al=gT;if(uFit!=10)met=uMetal;h-=.0008*g(e,.009,.0015);}if(gA<.4)h+=(ns(vec3(r.x*30.,r.y*60.,r.z*30.))-.5)*.0012*g(at,.285,.05);if(uFit==10&&e>=.009){vec2 q=vec2(ax,r.y)-uArm.xy;fabric(4,atan(q.x*.692+q.y*.722,r.z+.02)/6.28318+.5,at,.21,1.,uSkin,r,abs(dot(n,v)),px,near,al,ro,shn,h,met);}float st=at-.505+step(gA,.4);float sw=max(px,.0006);al*=mix(1.,.58,smoothstep(.0110+sw,.0110-sw,abs(st)));h+=.0006*smoothstep(.0130,.0085,abs(st));}
  else if((uFit!=10||uGlove>2.5)&&arm&&at>.475){float wr=fract(at*62.+atan(r.z,.01+r.y)*.0+r.z*7.);al=(uFit==10?gC:vec3(.74,.72,.67))*(.86+.14*smoothstep(0.,.18,wr));h=.0009*smoothstep(0.,.3,wr)+(ns(r*500.)-.5)*.0002*near;cloth=1.;ro=.85;}
  if(cloth<.5){
   if(uFem<.5&&r.z>.05){float q=length(vec2(ax-.096,r.y-1.338));al=mix(al,al*vec3(.68,.47,.44),smoothstep(.0118,.0085,q));}
   if(r.z>.05){float q=length(vec2(ax*1.4,r.y-1.074));cav*=1.-.6*smoothstep(.0085,.003,q);h-=.002*smoothstep(.009,.003,q);}
   if(r.z>.03&&r.y>1.0&&r.y<1.44)cav*=1.-mix(.13,.02,uFem)*g(ax,0.,.012);if(r.z<-.05&&r.y>1.0)cav*=1.-mix(.16,.07,uFem)*g(ax,0.,.013);
   if(arm&&at>.27){float ve=abs(ns(vec3(at*26.,r.z*26.,1.))-.5);h+=.0006*smoothstep(.06,.0,ve)*(1.-uFem*.6);}
   al=mix(al,al*vec3(1.1,.85,.8),g(at,.285,.03)*step(.235,ax)*.6);}
 }else if(vMs<1.5){
  float a=atan(ax,r.z+.012),mh=r.y-tH(a);vec2 e=vec2(ax-.0315,r.y-1.6915);
  if(r.y>1.56){
   al=mix(al,al*vec3(1.13,.82,.77),.3*g(ax,.043,.017)*g(r.y,1.668,.016)+.34*uFem*g(ax,.047-(r.y-1.674)*-.5,.017)*g(r.y,1.674,.013)*step(.02,r.z)+mix(.6,.16,uFem)*g(ax,0.,.011)*g(r.y,1.663,.01)+.5*smoothstep(.069,.077,ax)*step(r.y,1.72));
   cav*=1.-mix(.35,.12,uFem)*g(ax,.0315,.017)*g(r.y,1.7045,.0055)*step(.04,r.z)-mix(.2,.0,uFem)*g(ax,.0315,.017)*g(r.y,1.679,.004)*step(.04,r.z);
   // smile lines, forehead and eye creases with age and strain
   if(r.z>.03){float nl=abs(ax-(.0185+(1.662-r.y)*.55));float am=(1.-uFem)*smoothstep(1.632,1.642,r.y)*smoothstep(1.665,1.655,r.y)*clamp(.25+uLines*.6+uStrain*.8,0.,1.2);h-=.0011*smoothstep(.004,.0,nl)*am;cav*=1.-.14*smoothstep(.004,.0,nl)*am;
    float fl=(g(r.y,1.733+.05*ax,.0012)+g(r.y,1.742+.05*ax,.0012)+g(r.y,1.751+.05*ax,.0012))*smoothstep(.045,.02,ax);h-=.0006*fl*(uLines+mix(.5,.10,uFem)*uStrain);cav*=1.-.12*fl*uLines;
    h-=.0012*g(ax,.006,.0015)*g(r.y,1.712,.008)*uStrain*(1.-.65*uFem);}
   if(uFreck>.5){vec2 fp=r.xy*230.;vec2 fc=floor(fp);vec2 fo=vec2(h3(vec3(fc,1.7)),h3(vec3(fc,5.3)));float fs=h3(vec3(fc,9.1));float fr=smoothstep(.10+.16*fs,.03,length(fract(fp)-.2-.6*fo))*step(.45,fs)*g(r.y,1.674,.017)*g(ax,.02,.035)*step(.03,r.z);al=mix(al,al*vec3(.80,.58,.46),fr*.55);}
   if(uFem>.5){
   // eyes: almond opening, same curves as the lids in body.js
   float es=uFace.x,ex=e.x/(.0172*es),q1=max(0.,1.-ex*ex),ty=e.y/es-ex*.0014*uFace.y,eT=.0053*pow(q1,.80)*(1.-.12*ex),op=1.-uBlink,up=ty-mix(-.0046*q1,eT+uGz.y*.45*q1,op*(1.-.24*uEx.z)),dn=-.0043*pow(q1,.95)*(1.+.18*ex)*(1.-.55*uEx.z)-ty,in_=max(max(up,dn),(abs(ex)-1.)*.004),pe=px*.7/es;
   if(r.z>.04&&abs(ex)<1.6&&abs(e.y)<.022){
    float sx=sign(r.x),sd=smoothstep(1.55,.7,abs(ex));
    // shadow: soft colour on the lid, deeper at the crease and outer corner, light on the brow bone and inner corner
    float lidA=smoothstep(.0095,.0022,up)*smoothstep(-.0004,.0006,up)*sd;al=mix(al,mix(al*vec3(.62,.50,.46),uSha*.55,.45),lidA*(.50+.35*smoothstep(-.5,1.0,ex)));al*=1.-.55*smoothstep(.0042,.0002,up)*smoothstep(-.0004,.0002,up)*smoothstep(-1.0,.5,ex)*smoothstep(1.25,.95,ex);
    al*=1.-.30*g(up,.0052*mix(.4,1.,op),.0013)*smoothstep(1.25,.75,abs(ex));al*=1.-.16*g(up,.0070,.0040)*smoothstep(-.2,.9,ex)*sd;
    al=mix(al,al*1.10+.012,.6*g(ex,-1.12,.16)*g(ty,-.0012,.0022)+.35*g(up,.0125,.0030)*g(ex,.45,.6));al*=1.-.10*g(dn,.0040,.0024)*g(ex,-.3,.8);
    float ins=1.-smoothstep(-pe,pe,in_);
    vec3 en=normalize(vec3((r.x-sx*.0315)/.0150,(r.y-1.6915)/.0150,.9));vec2 iq=vec2(r.x-sx*.0310,r.y-1.6922)/es,ip=iq-uGz.xy/es;float ir=length(ip);
    vec3 ec=vec3(.50,.485,.475)*(1.-.30*ex*ex);ec=mix(ec,vec3(.52,.27,.25),smoothstep(.86,1.,-ex)*.8);
    float an=atan(ip.y,ip.x),fib=.62+.75*ns(vec3(an*9.,ir*260.,2.))+.25*ns(vec3(an*21.,ir*90.,7.));
    vec3 ic=uEyeC*fib*(.50+.75*smoothstep(.0020,-.0062,ip.y));ic+=uEyeC*.35*g(ir,.0036,.0011);ic=mix(ic,uEyeC*.10,smoothstep(.0053,.0070,ir));
    ec=mix(ec,ic,smoothstep(.0073,.0067,ir));ec=mix(ec,vec3(.003),smoothstep(.0033,.0027,ir));
    ec*=1.-.62*smoothstep(-.0040,.0004,up);
    vec2 hl=mix(iq,ip,.45)-vec2(.0021,.0026);ec+=vec3(1.05)*smoothstep(.0016,.0010,length(hl*vec2(1.,.85)))+vec3(.35)*smoothstep(.0009,.0004,length(ip-vec2(-.0022,-.0024)));
    ec+=vec3(.10)*g(dn,-.0004,.0004)*(1.-smoothstep(.8,1.,abs(ex)));
    // lashes: a tapering liner, then separate curved hairs fanning outwards
    float ln=smoothstep(.0006+.0011*smoothstep(-.9,.9,ex),.0,abs(up-.0003))*smoothstep(1.06,.98,abs(ex));
    float wg=ex-1.,wy=e.y/es-.0014*uFace.y-wg*.0085;ln=max(ln,smoothstep(.0008,.0001,abs(wy-.0004)-.0006*(1.-wg/.24))*smoothstep(.24,.20,wg)*step(-.06,wg));
    if(uFit==10&&uMk.x>0.){float q=lidA*(.55+.45*smoothstep(-1.,.9,ex)),o2=smoothstep(.0150,.0050,up)*smoothstep(-.0004,.0006,up)*smoothstep(1.5,.6,abs(ex));vec3 sc=uMc[1];al=mix(al,sc*(.85+.3*ns(r*300.)),clamp(uMk.x*(.85*q+.45*o2),0.,.95));al=mix(al,sc,uMk.x*.45*smoothstep(.0045,.0,dn)*step(-.0004,dn)*smoothstep(-.6,.6,ex)*smoothstep(1.3,1.,ex));if(uMg.x>0.){float gl=step(.80,h3(floor(r*2100.)))*max(q,o2);al+=gl*(sc*1.2+.45)*uMg.x;}}
    if(uMake.x>0.){ // heavy liner: thick upper line with a longer wing, full lower line, smoked edges
     float th=.0011+.0013*smoothstep(-.9,.9,ex),up2=smoothstep(th+pe+.0002,th-pe,up)*smoothstep(-.0006,-.0001,up)*smoothstep(1.06,.99,abs(ex));
     float w2=e.y/es-.0014*uFace.y-wg*.0115,wt=.0015*(1.-wg/.40),win=smoothstep(wt+pe,wt-pe,abs(w2-.0008))*smoothstep(.40,.36,wg)*step(-.08,wg);
     float lt=.0004+.0007*smoothstep(-1.,.8,ex),lo=smoothstep(lt+pe+.0002,lt-pe,dn)*smoothstep(-.0006,-.0001,dn)*smoothstep(1.06,.99,abs(ex));
     float smk=max(smoothstep(.0105,.0010,up)*step(-.0004,up)*smoothstep(-1.25,-.2,ex)*smoothstep(1.5,1.05,ex),smoothstep(.0044,.0,dn)*step(-.0004,dn)*smoothstep(-1.1,.3,ex)*smoothstep(1.35,1.,ex)*.7);al=mix(al,uFit==10?mix(uMc[2]*1.6,uMc[1],.35):vec3(.030,.021,.028),uMake.x*(uFit==10?.70:.82)*smk);
     ln=max(ln,uMake.x*max(up2,max(win,lo)));}
    float lh=up,fa=ex*(1.+0.*lh)-lh*mix(-8.,46.,smoothstep(-1.,1.,ex)),hr=abs(fract(fa*8.5)-.5)*2.,len=mix(.0014,.0052,smoothstep(-.9,.95,ex))*(.75+.5*h3(vec3(floor(fa*8.5),3.,1.)));
    float ls=smoothstep(.38,.10,hr*(.55+.75*lh/len)*.62)*smoothstep(len,len*.55,lh)*step(0.,lh)*smoothstep(-1.05,-.7,fa)*smoothstep(1.12,1.0,fa);
    float fl=dn,fb=ex-fl*mix(-20.,40.,smoothstep(-1.,1.,ex)),hb=abs(fract(fb*7.)-.5)*2.;float lb=smoothstep(.34,.08,hb*.7)*smoothstep(.0019,.0008,fl)*step(0.,fl)*smoothstep(-.3,.2,fb)*smoothstep(1.02,.9,fb)*.55;
    lb=max(lb,.5*smoothstep(.0007,.0,abs(dn-.0002))*smoothstep(-.4,.7,ex)*smoothstep(1.04,.96,ex));
    float lash=max(ln,max(ls*.9,lb));al=mix(al,al*vec3(.86,.62,.58),smoothstep(.0022,.0,dn)*step(-.0002,dn)*.65*step(abs(ex),1.05));
    if(ins>.5){al=ec;cloth=1.;eyeS=1.;ro=.05;h=0.;n=normalize(uHead*en);}al=mix(al,uFit==10?mix(vec3(.010,.007,.006),uMc[2],clamp(ln*1.2,0.,1.)*step(.01,uMake.x)):vec3(.010,.007,.006),lash*.95);if(lash>.4&&ins<.5){ro=.6;}}
   // brows: full at the start, arched two thirds out, tapering to a fine tail
   if(r.z>.02){float bu=(ax-.0125)/.0375,by=1.7098+uFace.w+.0068*sin(clamp(bu/.68,0.,1.)*1.5708)-.0058*smoothstep(.66,1.05,bu)-.0045*uStrain*(uEx.x>0.?.15:1.)*(1.-smoothstep(.01,.035,ax))+uEx.y*.0042+uEx.x*(.0050*(1.-smoothstep(-.05,.60,bu))-.0014*smoothstep(.45,1.,bu)),th=.0031*smoothstep(-.06,.16,bu)*(1.-.72*smoothstep(.45,1.,bu))+.0004;
    float sl=mix(2.4,.35,smoothstep(0.,.55,bu)),st=ns(vec3((ax-(r.y-by)*(1./sl)*.55)*1500.,r.y*120.,1.)),ed=(abs(r.y-by)-th)+(st-.5)*.0011;float bm=smoothstep(.0007,-.0011,ed)*smoothstep(-.05,.10,bu)*smoothstep(1.04,.93,bu)*(.62+.38*st);
    al=mix(al,clamp(uHair*.30,vec3(.014,.009,.007),vec3(.12,.070,.038)),bm*.92);al=mix(al,al*.42,bm*uMake.x);h+=bm*(st-.4)*.0003;}
   if(uMake.x>0.&&ax>.066&&r.z<.02)al*=1.-.55*smoothstep(1.,.35,length(vec2((r.z+.0035)/.0088,(r.y-1.6885)/.0160)));
   if(uFit==10&&uMk.w>0.&&r.z>.0)al=mix(al,uMc[3]*.9+al*.15,uMk.w*.55*exp(-pow((ax-.047-(r.y-1.672)*.55)/.0165,2.)-pow((r.y-1.670-(ax-.045)*.45)/.0115,2.)));
   // nostrils, and a soft sheen down the nose and on the cheekbones
   al*=1.-(uMake.w<.8?.42:.80)*smoothstep(1.,.45,length(vec2((ax-.0050*uMake.w)/(.0029*uMake.w),(r.y-1.6568-uMake.z)/.0017)))*step(mix(.085-uMake.z*2.,.076,step(.001,uMake.x)),r.z);
   // lips
   if(r.z>.05&&r.y<1.655&&r.y>1.61){float X=ax/(.0232*(1.+.17*uEx.w)),q2=max(0.,1.-X*X),lf=uFace.z*(1.-.14*uEx.w),Y=r.y-1.6335-(.0017+.0036*uGz.z)*X*X,ut=.0080*lf*pow(q2,.85)*(1.-.20*g(ax,0.,.0030))+.0006*g(ax,.0058,.0030),lb=.0098*lf*pow(q2,.75);
    float ld=max(Y-ut,-lb-Y),lp=smoothstep(px*.6+.0003,-px*.6-.0004,ld)*step(X,1.);
    vec3 lc=mix(al*vec3(.86,.50,.50),uLipC,.30);lc*=Y>0.?.80:1.02;lc*=.90+.20*ns(vec3(r.x*1100.,r.y*70.,1.));lc=mix(lc,lc*.62,smoothstep(-.0012,.0,ld)*.55);lc*=1.-.45*g(Y,0.,.0016);lc=mix(lc,uFit==10?uMc[0]*(Y>0.?.80:1.08)*(.92+.16*ns(vec3(r.x*1100.,r.y*70.,1.)))*(1.-.45*g(Y,0.,.0016)):vec3(.0025,.0028,.0045)*(Y>0.?.8:1.3),uMake.y*.97);
    al=mix(al,lc,lp*mix(.94,1.,uMake.y));ro=mix(ro,uFit==10?mix(.42,.13,uMk.z):mix(.25,.34,uMake.y),lp);eyeS=max(eyeS,uFit==10?.9*lp*uMk.z:.9*lp*uMake.y);h=mix(h,(ns(vec3(r.x*900.,r.y*60.,1.))-.5)*.00008,lp);
    al=mix(al,al*1.10+.01,.5*0.*smoothstep(.0014,.0004,abs(Y-ut-.0008))*step(X,.55)*step(.0,Y));al*=1.-.20*g(r.y,1.6212,.0022)*g(ax,0.,.013);
    float gap=.00045+(.0024*smoothstep(.05,.7,uJaw)+.0017*smoothstep(.45,1.,uEx.w))*(1.-X*X);float mo=smoothstep(gap+px*.6,gap-px*.4,abs(Y))*smoothstep(1.03,.85,X);
    vec3 mc=vec3(.045,.010,.010);if((uJaw>.18||uEx.w>.55)&&Y>mix(gap*.12,-.0026,smoothstep(.55,.9,uEx.w))){mc=vec3(.50,.47,.43)*smoothstep(1.,.45,X)*(1.-.30*smoothstep(.45,.5,abs(fract(r.x*145.)-.5)))*(1.-.6*X*X);}al=mix(al,mc,mo*.92);if(mo>.6){cloth=1.;ro=.3;h=0.;}}
   }else{
   // eyes
   e/=ES;float ex=e.x/.0148,top=(mix(.0047,.0046,uFem)+uGz.y*.45)*(1.-ex*ex)*(1.-.12*ex)*(1.-uBlink)*(1.-.24*uEx.z),bot=-.0041*(1.-ex*ex)*(1.-.5*uEx.z);float ty=e.y-ex*mix(.0006,.0013,uFem);
   if(r.z>.045&&abs(ex)<1.25){float up=ty-top,dn=bot-ty,in_=max(max(up,dn),(abs(ex)-1.)*.004);
    float ins=1.-smoothstep(-px*.6,px*.6,in_);
    vec3 en=normalize(vec3((r.x-sign(r.x)*.0315)/.0135,(r.y-1.6915)/.0135,.75*ES));vec2 iq=vec2(r.x-sign(r.x)*.0308,r.y-1.6918),ip=iq-uGz.xy*.9;float ir=length(ip)/mix(1.,1.38,uFem);iq=mix(iq,ip,.45);
    vec3 ec=vec3(.53,.51,.495)*(1.-.45*ex*ex);ec=mix(ec,ec*vec3(1.05,.72,.68),smoothstep(.55,1.,abs(ex))*.6);float fib=.75+.5*ns(vec3(atan(ip.y,ip.x)*7.,ir*500.,2.));
    vec3 ic=uEyeC*fib*(.8+.8*smoothstep(.002,-.005,ip.y));ic=mix(ic,uEyeC*.18,smoothstep(.0043,.0058,ir));ec=mix(ec,ic,smoothstep(.0062,.0055,ir));ec=mix(ec,vec3(.004),smoothstep(.0027,.0021,ir));ec+=vec3(.95)*smoothstep(.00135,.0007,length(iq-vec2(.0019,.0021)))+vec3(.16)*smoothstep(.0011,.0004,length(iq+vec2(.0018,.0021)));
    ec*=1.-.5*smoothstep(-.0026,.0002,up);float wing=uFem*smoothstep(.95,1.18,ex)*.0;float lash=smoothstep(.0013+uFem*(.0010+.0013*smoothstep(-.4,1.,ex)),.0002,abs(up-.0004*uFem))*smoothstep(1.16,.94,abs(ex));lash=max(lash,uFem*.75*smoothstep(.0011,.0002,abs(dn))*smoothstep(-.3,.8,ex)*smoothstep(1.1,.9,ex));
    al=mix(al,mix(al*uSha*3.2,uSha,.45),uFem*.62*smoothstep(.0085,.0012,up)*smoothstep(-.0003,.0004,up)*smoothstep(1.22,.75,abs(ex)));
    al*=1.-mix(.25,.34,uFem)*smoothstep(.0028,.0,abs(up-.0036))*smoothstep(1.2,.8,abs(ex));h-=.0009*smoothstep(.0016,.0,abs(up-.0034))*smoothstep(1.2,.8,abs(ex));
    al=mix(al,al*vec3(1.05,.74,.7),smoothstep(.0022,.0,abs(dn))*.6);
    if(ins>.5){al=ec;cloth=1.;eyeS=1.;ro=.06;h=0.;n=normalize(uHead*en);}al=mix(al,vec3(.012,.009,.008),lash*(.72+.25*uFem));}
   // brows
   if(r.z>.03){float by=1.7118+.0022*uFem+mix(.0034,.0048,uFem)*sin(clamp((ax-.012)/.036,0.,1.)*mix(2.5,2.25,uFem))-.0045*uStrain*(uEx.x>0.?.15:1.)*(1.-smoothstep(.01,.035,ax))+uEx.y*.0040+uEx.x*(.0050*(1.-smoothstep(.010,.034,ax))-.0014*smoothstep(.03,.05,ax)),th=mix(.0036,.0024,uFem)*(1.-.55*smoothstep(.03,.052,ax)),hs=ns(vec3(ax*900.-r.y*700.,r.y*260.,1.));
    float bm=smoothstep(th,th*.35,abs(r.y-by)+(hs-.5)*mix(.0018,.0007,uFem))*smoothstep(.0085,.0135,ax)*smoothstep(.053,.046,ax);al=mix(al,min(uHair*.5,vec3(.13,.09,.06)),bm*.9);h+=bm*(hs-.4)*.0005;}
   // lips and mouth
   if(r.z>.055){float X=ax/(mix(.0250,.0226,uFem)*(1.+.17*uEx.w)),ut=mix(.0070,.0078,uFem)*(1.-X*X)*(1.-.26*g(ax,0.,.0035)),lb=-mix(.0084,.0096,uFem)*(1.-X*X);float cu=.0036*uGz.z*X*X,y=r.y-1.6325-.0011*uFem*X*X-cu;float lp=smoothstep(.0009,-.0006,max(y-ut,lb-y))*step(X,1.);
    vec3 lc=mix(al*vec3(.90,.62,.60),mix(al*vec3(.9,.5,.48),uLipC,.34),uFem);al=mix(al,lc*(.93+.14*ns(vec3(r.x*900.,r.y*90.,1.))),lp*.9);ro=mix(ro,mix(.36,.2,uFem),lp);h*=1.-.8*lp;
    float gap=.0007+(.0024*smoothstep(.05,.7,uJaw)+.0018*smoothstep(.45,1.,uEx.w))*(1.-X*X);float mo=smoothstep(gap+px*.5,gap-px*.5,abs(r.y-1.6322-cu))*smoothstep(1.0,.80,X);
    vec3 mc=vec3(.03,.008,.008);if((uJaw>.18||uEx.w>.55)&&r.y>1.6318-.0008-.0016*uEx.w){mc=vec3(.55,.52,.46)*(1.-.35*smoothstep(.45,.5,abs(fract(r.x*145.)-.5)))*(1.-.6*X*X);}al=mix(al,mc,mo);if(mo>.5){cloth=1.;ro=.3;h=0.;}}
   }
   // shaved scalp and stubble
   float sp=.62+.38*ns(r*820.)*near+.12*(1.-near);float sh=smoothstep(-.006,.010,mh+(ns(r*240.)-.5)*.008);al=mix(al,uHair*.7+al*.18,sh*(uShave*.62+uHasHair*.8)*sp);
   float bd=smoothstep(-.004,.008,tB(a)-r.y+(ns(r*200.)-.5)*.006)*smoothstep(1.57,1.6,r.y)*(1.-smoothstep(1.15,.95,length(vec2(ax/.0235,(r.y-1.6315)/.0098))));al=mix(al,uHair*.7+al*.25,bd*uStub*sp);}
 }else if(vMs<2.5){if(uGlove>.5&&(uFit!=10||uGlove<2.5)){float e=(uFit==10&&uGlove>1.5?.9:.612)-at;if(e>0.){al=gC;cloth=1.;ro=.46;shn=uShine*.3;h=(ns(r*200.)-.5)*.0005*near-.0008*g(e,.004,.0012);if(uFit==10)fabric(4,r.z*4.,at,.25,1.,uSkin,r,abs(dot(n,v)),px,near,al,ro,shn,h,met);if(e<.0035){al=gT;if(uFit!=10)met=uMetal;}}}
  if(cloth<.5)al=mix(al,al*vec3(1.08,.84,.8),.35*ns(r*60.)*smoothstep(.545,.60,at));}
 else if(vMs>7.5){al=(uK.x==16?uKc[1]:uKc[0])*(.86+.25*ns(r*70.));cloth=1.;ro=.7;shn=.08;if(uK.x==15){fabric(0,atan(r.x,r.z)/6.28318+.5,r.y,.80,0.,al,r,abs(dot(n,v)),px,near,al,ro,shn,h,met);h+=.0009*sin(atan(r.x,r.y-1.263)*22.);}} // knot or laces on the front of a top
 else if(vMs>6.5){ // loose cropped tank: cut the neck, armholes and hem out of the cloth
  bool inside=dot(n,v)<0.;if(inside)n=-n;float fr=smoothstep(-.03,.0,r.z),q=ax/.066,yn=mix(1.440,1.366,fr)+q*q*q*q*mix(.05,.10,fr),xa=.110+.055*(1.-smoothstep(1.325,1.425,r.y)),dn=(yn-r.y)/sqrt(1.+pow(4.*q*q*q*mix(.05,.10,fr)/.066,2.)),da=(xa-ax)*.75,dh=r.y-(uKb.z+.004*sin(atan(r.x,r.z)*3.));
  float e=min(min(dn,da),dh);if(e<0.)discard;al=(uFit==10?uKc[0]:vec3(.026,.026,.029))*(.85+.3*ns(r*70.));if(uFit==10){float s0=.05;ro=.66;fabric(0,atan(r.x,r.z)/6.28318+.5,r.y,.95,0.,al,r,abs(dot(n,v)),px,near,al,ro,s0,h,met);if(min(dn,da)<.0085)al=mix(al,uKc[1],.9);}cloth=.51;if(uFit!=10)ro=.66;shn=.10;
  h=(ns(vec3(r.x*24.,r.y*9.,r.z*24.))-.5)*.0040*smoothstep(1.36,1.24,r.y)+(ns(vec3(r.x*16.+r.y*22.,r.y*30.,r.z*16.))-.5)*.0016;h-=.0006*g(e,.0085,.0010);h+=.0005*smoothstep(.0085,.0070,e);if(inside)al*=.5;}
 else if(vMs>5.5&&uFit==10){ // shoes from the kit
  float bx=ax-uArm.w,FL=uKh.z,so=r.y-FL;int S=uK2.z;int F=uK2.w;bool fl=(F&2)>0;al=uKc[6];cloth=1.;ro=fl||S==5?.36:.15;float sole=fl?smoothstep(.030,.027,so-.004*smoothstep(.09,.14,r.z)):max(smoothstep(.012,.010,so),smoothstep(.022,.018,r.y)*smoothstep(-.012,-.022,r.z)*step(so,.015-FL-.012));
  float hl=!fl&&r.z<-.018&&r.y<.006?1.:0.;al=mix(al,uKc[7],clamp(max(sole,hl),0.,1.));ro=mix(ro,.5,sole);if(!fl)h-=.0008*g(so,.0135,.0010)*step(.01,r.z);
  if((F&32)>0&&uKm[3].y>0){al=uKc[6];ro=.34;float ab=abs(bx),zz=r.z>.07?.07+atan((r.z-.07)/.09,ab/.045)*.069:r.z<-.045?-.045-atan(-(r.z+.045),ab)*.028:r.z;vec2 u=r.y<-.046&&r.z>.02?vec2(zz,r.y):r.z<.02&&r.y<-.012?(abs(rn.z)>abs(rn.x)?vec2(bx,r.y):vec2(r.z,r.y)):r.z<.0?vec2(zz,r.y):vec2(0.);if(r.y>=-.046&&r.z>=.0){float fz=clamp((r.z-.112)/.049,0.,.999),yt=-.0165+max(.112-r.z,0.)*.62-.0235*(1.-sqrt(1.-fz*fz)),sv=ab*smoothstep(.0,.04,r.z)+max(yt-r.y-.003,0.)*smoothstep(.008,.026,ab);u=vec2(sign(bx)*sv,r.z<.112?r.z*1.12:mix(.1254+(r.z-.112)*.75+max(-.0165-r.y,0.)*.95,.1254+asin(fz)*.040,smoothstep(.006,.030,ab)));}if((F&64)>0&&r.y>.100)u=(r.y>.1345?vec2(atan(bx,r.z+.020)*.036,r.y-.141-r.z*.06):vec2(bx,r.y-.141))*2.;if(r.y<FL+.0012)al=uKc[7]*.25;else fabric(3,u.x*4.,u.y,.25,0.,al,r,abs(dot(n,v)),px,near,al,ro,shn,h,met);}
  else if(sole<.5&&hl<.5)fabric(3,r.z*4.,r.y+abs(bx)*.6,.25,0.,al,r,abs(dot(n,v)),px,near,al,ro,shn,h,met);
  if((F&4)>0){float ys=r.y-.101-r.z*.10,m=max(abs(ys),abs(r.z+.004));if(bx>.012&&m<.0092&&r.y>.08){float f2=step(.0050,m);al=mix(al,vec3(.74,.76,.80),f2);met=f2;ro=mix(ro,.24,f2);}}
  if((F&16)>0)h-=.0007*g(so,.026,.0010)+.0007*g(so,.040,.0010)*step(.0,r.z);
  if((F&8)>0){h+=(ns(vec3(r.x*30.,r.y*42.,r.z*30.))-.5)*.0022*(g(r.y,.10,.045)+.15);if(bx<-.012&&abs(r.z+.004)<.0022&&r.y>.045){al=vec3(.55);met=1.;ro=.3;h-=.0006;}h-=.0007*g(r.y,uSk.x*0.+(S==5?.195:S==6?.445:.690),.0012);}
  if(S==8||S==15){float cap=r.z-.118;h-=.0010*g(cap,0.,.0018);if(cap>0.&&so>.028)al=mix(al,uKc[7],.85);h+=(ns(r*300.)-.5)*.0002;}
  if(fl&&abs(bx-.004)<.024&&r.y>.050&&r.z>-.005&&so>.03){float Y=S==8||S==15&&r.z>.02?(r.z*.8-r.y*.6)*52.:r.y*40.,y=fract(Y),X=abs(bx-.004)/.0175,k=min(abs(y-X*.5),abs(y-1.+X*.5));float tg=smoothstep(.0225,.0205,abs(bx-.004));al=mix(al,al*.72,tg);float la=smoothstep(.14,.08,k)*step(X,1.);al=mix(al,S==8||S==15?vec3(.80):uKc[7],la);h+=la*.0011;ro=.7;}
  if(S==9&&r.y>.292)al=uKc[7];int ks=F>>7;if(ks>0&&r.y>((F&10)>0?.1345:(F&4)>0?.1125:.085)){al=uKc[14];ro=.34;shn=.3;h=0.;met=0.;if(ks==2){vec2 u=(r.y>.1345?vec2(atan(bx,r.z+.020)*.036,r.y-.141-r.z*.06):vec2(bx,r.y-.141))/.0100;al=mix(al,vec3(.86,.83,.76),pat(12,u+.5,min(px/.0085,.5),r));}}}
 else if(vMs>5.5){ // patent Mary Janes
  float bx=ax-uArm.w;al=vec3(.011,.010,.012);cloth=1.;ro=.15;float so=smoothstep(-.069,-.079,r.y);al=mix(al,vec3(.024),so);ro=mix(ro,.55,so);ro=mix(ro,.5,smoothstep(.015,-.015,r.y)*smoothstep(.0,-.015,r.z));
  h-=.0011*g(r.y,-.0545,.0012)*smoothstep(.02,.04,r.z);h-=.0006*g(r.y,-.0735,.0008)*step(.02,r.z);
  float ys=r.y-.101-r.z*.10;float m=max(abs(ys),abs(r.z+.004));if(bx>.012&&m<.0092&&r.y>.08){float fr=step(.0050,m);al=mix(al,mix(vec3(.74,.76,.80),vec3(.78,.58,.22),uMetal),fr);met=fr;ro=mix(ro,.24,fr);}}
 else if(vMs>4.5){if(!gl_FrontFacing)n=-n;float e=r.y-uSk.x;al=(uFit==10?uKc[2]:uC1)*(.88+.2*ns(r*60.));if(uFit==10?(uK.y==0?(e<.024&&e>.010)||(r.y>uSk.y-.025&&uBelt<.5):uK.y==8?fract((uSk.y-r.y)/(uSk.y-uSk.x)*3.)>.93&&r.y<uSk.y-.02:uK.y==7?e<.008:e<.0045):(e<.024&&e>.010)||(r.y>uSk.y-.025&&uBelt<.5))al=uFit==10?uKc[3]:uC2;h=(ns(r*vec3(30.,12.,30.))-.5)*.0016;ro=.68;cloth=1.;shn=uShine*.12;if(uFit==10&&uK.y>0){shn=.10;ro=.58;h=(ns(vec3(r.x*18.,r.y*60.,r.z*18.))-.5)*.0014-.0007*g(e,.012,.0012);if(uK.y==8)al*=.72+.28*smoothstep(0.,.35,fract((uSk.y-r.y)/(uSk.y-uSk.x)*3.));}if(uFit==10)fabric(1,atan(r.x,r.z)/6.28318+.5,r.y,1.25,0.,al,r,abs(dot(n,v)),px,near,al,ro,shn,h,met);{float st=smoothstep(.0012,.0004,abs(e-(uK.y==0?.0285:.0135)))*step(.38,fract(atan(r.x,r.z)*46.))*near;al=mix(al,al*1.6+.03,st*.5);h+=st*.0003;}if(!gl_FrontFacing)al*=.55;}
 else{float tl=step(3.5,vMs);vec3 f=vec3(r.x*420.,r.y*34.,r.z*(tl>.5?300.:42.));float nf=clamp(1.35-px*420.,0.,1.),s1=mix(.5,ns(f),nf),s2=mix(.5,ns(f*2.3+5.),nf);vec3 hr=uHair;if(uFit==10&&uTip.w>0.)hr=mix(hr,uTip.rgb,clamp(uTip.w*1.15,0.,1.)*smoothstep(1.70-.10*uTip.w,1.42-.06*uTip.w,r.y+.02*s1));float cl=ns(vec3(r.x*95.,r.y*5.,r.z*95.)+9.);if(uFem<.5)hr*=.58;hr0=hr;al=hr*(.30+.70*s1+.34*s2+.36*cl)*mix(1.,.72,smoothstep(1.70,1.77,r.y)*(1.-tl)*uFem*.6);h=(s1*.60+s2*.40)*.0013+cl*.0016;ro=.38;cloth=2.;hs=s1*.55+cl*.45;
  // the outline breaks up into strands instead of ending in a hard edge
  if(uFem>.5){float nv=abs(dot(n,v))+(s2-.5)*.62*max(nf,.35)+(cl-.5)*.22;alp=smoothstep(.0,.34,nv);if(uA2==0&&alp<.5)discard;}
  if(tl>.5&&r.y>1.755&&uFem>.5&&r.z<-.105&&r.y<1.782&&uArm.w>0.&&length(vec2(r.x,(r.y-1.768)*1.2))<.024)al=mix(al,uC2,.0);}
 /* Folds in tight cloth. Their height is worked out over skin and cloth alike, so there is never a step at a hem, and only the cloth shows it */
 float hq=0.,inC=(vMs<.5||vMs>6.5)&&cloth>.4&&cloth<1.5?1.:0.;if(vMs<.5||vMs>6.5){int sd=r.x>0.?0:1;float fr=smoothstep(-.05,.05,r.z),up=smoothstep(.30,.36,r.y)*smoothstep(1.46,1.40,r.y)*(1.-smoothstep(.02,.06,at)*smoothstep(.150,.215,ax)*step(1.02,r.y));
  float wa=g(r.y,1.115,.075)*uFx[0],hp=g(r.y,.915-.10*(ax-.10),.060)*uFx[1+sd]*(.35+.65*fr),kn=g(r.y,.500,.065)*uFx[3+sd]*(1.1-.7*fr),ed=4.*vCt*(1.-vCt)*smoothstep(.0,.10,vCt),sn=1.-snug,bn=clamp(wa+hp+kn,0.,1.25)*(1.-.75*vCt)*up*sn;ed*=sn;up*=sn;
  float w=r.y*78.+ax*13.+2.2*ns(vec3(r.x*11.,r.y*9.,r.z*11.)),c1=.5+.5*cos(w*2.),c2=ns(vec3(r.x*13.+r.y*20.,r.y*62.,r.z*13.)),cr=c1*c1*.65+c2*.55;hq+=(cr-.5)*.0044*bn;
  /* pressed cloth: folds run out from where an arm or a leg squeezes it, and it is pulled smooth right underneath */float a1=ed>.0?ns(vec3(r.x*24.,r.y*46.+c2*1.6,r.z*24.))*2.-1.:0.,f1=1.-a1*a1,c3=f1*f1*(.70+.30*c2);hq+=(c3-.4)*.0085*ed;
  /* light tension folds everywhere, so tight cloth never looks painted on */float t1=ns(vec3(r.x*10.+r.y*7.,r.y*21.-ax*12.,r.z*10.)+7.)*2.-1.;t1=1.-t1*t1;t1*=t1;hq+=t1*.0024*(1.-vCt)*up;
  if(inC>.5){cav*=1.-.30*bn*(1.-cr);cav*=1.-.42*ed*(1.-smoothstep(.0,.55,c3));cav*=1.-.10*(1.-t1)*up;h*=1.-.65*vCt;shn=mix(shn,min(1.,shn+.18),vCt);}}
 al*=mix(1.,cav,1.);
 /* deep in the crook of a bent knee no light gets in */if(vMs<.5){float ck=g(r.y,.505,.050)*smoothstep(.012,-.030,r.z)*smoothstep(.45,1.0,uFx[r.x>0.?3:4])*step(ax,.26);al*=1.-mix(.42,.80,smoothstep(.45,.10,dot(al,vec3(.333))))*ck;shn*=1.-ck;ro=mix(ro,.9,ck);}
 vec3 dx=dFdx(vP),dy=dFdy(vP);if(eyeS<.5){vec3 r1=cross(dy,n),r2=cross(n,dx);float dt=dot(dx,r1);float hx=dFdx(hq)*inC,hy=dFdy(hq)*inC;vec3 gr=sign(dt)*((dFdx(h)+hx)*r1+(dFdy(h)+hy)*r2);vec3 bn=abs(dt)*n-gr;if(dot(bn,bn)>1e-20)n=normalize(mix(n,normalize(bn),.85));}
 if(uPu==2){/* the stretched piece itself: thinner and shinier the further it is pulled */if(pO<0.)pO=cloth>.5?1.:0.;else{al=pC;pO*=1.-.22*vPw;}pO*=smoothstep(.006,.050,vPw);if(pO<.02)discard;{/* pictures are blended after the brightness curve, so how much shows through depends on which is lighter, the cloth or her skin */const vec3 Y=vec3(.3,.6,.1);float b=dot(uSkin,Y),c=dot(al,Y),sb=sqrt(max(b,0.)),sc=sqrt(max(c,0.)),d=sc-sb;alp=abs(d)<.03?pO:clamp((sqrt(max(mix(b,c,pO),0.))-sb)/d,0.,1.);}cloth=1.;al=al*(1.+.30*vPw)+.012*vPw;shn=min(1.,shn+.25*vPw);}
 float sk=cloth<.5?1.:0.;al=mix(al,al*vec3(1.03,.80,.75),sk*vCt*.70); // pressed skin flushes
 {float w0=vWe*sk*(vMs>.5&&vMs<1.5?.45:1.);if(w0>.02){float bl=smoothstep(.25,.80,ns(r*17.)*.6+ns(r*43.)*.4+w0*.40-.08);al=mix(al,al*vec3(1.05,.70,.65),min(1.,w0*(.30+.80*bl))*.72);float sc=smoothstep(.935,.99,1.-abs(2.*ns(vec3(r.x*62.+r.y*34.,r.y*13.,r.z*62.))-1.))*smoothstep(.40,.90,w0)*smoothstep(.35,.6,ns(r*8.+3.));al=mix(al,al*vec3(.95,.46,.40),sc*.60);h-=sc*.00012;}}
 if(sk>.5){float q=ns(r*vec3(95.,70.,95.));ro=mix(ro,mix(.40,.62,q),.75);}
 float sw=uSweat*sk;{float wet=smoothstep(.30,1.05,uSweat)*sk,pt=smoothstep(.40,.70,ns(r*vec3(30.,17.,30.)))*wet;ro=mix(ro,.3,sw*(.35+.65*smoothstep(.35,.75,ns(r*48.))));ro=mix(ro,.19,pt*.75);al*=1.-.07*pt;
  // beads of sweat once a match gets hard, more of them where skin faces up
  if(wet>.15&&near>0.){vec3 q=r*vec3(150.,120.,150.),c=floor(q);float b1=h3(c+3.),b2=h3(c+17.);float d=length(fract(q)-.5-.3*vec3(b1-.5,b2-.5,b1*b2-.25)),bd=smoothstep(.22+.14*b1,.10,d)*step(1.-.42*wet,b2)*near;ro=mix(ro,.10,bd);n=normalize(n+(vec3(b1,.6,b2)-.5)*bd*.55);al*=1.-.06*bd;}}
 vec2 cr2=uPu==2?mix(crease(),vec2(1.),smoothstep(.05,.30,vPw)):crease();if(cloth>1.5)cr2=mix(vec2(1.),cr2,.35);else if(cloth<.5)cr2=max(cr2,vec2(.45,.62));float s=shadowS(vP,n)*mix(1.,cr2.x,.60);float ao=cr2.x*cr2.y*vAo*(.55+.45*clamp(vP.y*2.5+.6+n.y,0.,1.))*mix(1.,cav,.5);
 float nl=dot(n,KEY);vec3 wrap=sk>.5?vec3(clamp((nl+.30)/1.30,0.,1.),clamp((nl+.12)/1.12,0.,1.),clamp((nl+.07)/1.07,0.,1.)):vec3(max(nl,0.));
 vec3 sh=mix(vec3(s),pow(vec3(s),vec3(.6,1.,1.1)),sk);ao*=1.-.62*vCt*(1.-.5*clamp(cloth,0.,1.));vec3 col=al*(wrap*sh*(1.-.46*vCt*vCt)*mix(vec3(1.30,1.10,.95),vec3(1.13,.965,.85),sk)+amb(n)*(sk>.5?pow(vec3(ao),vec3(.72,1.,1.08)):vec3(ao))*1.0);
 vec3 fl=normalize(uEye-vP+vec3(0,.8,0));col+=al*max(dot(n,fl),0.)*.17*ao;
 vec3 hv=normalize(KEY+v),hf=normalize(fl+v);float nh=max(dot(n,hv),0.),f0=.04+.96*pow(clamp(1.-dot(hv,v),0.,1.),5.);
 if(cloth>1.5){vec3 t=normalize(dFdx(vP)*dFdy(r.y)-dFdy(vP)*dFdx(r.y)+1e-9);t=normalize(cross(n,t));float th=dot(t,hv),tf=dot(t,hf);float q1=hs-.5;/* two bands of shine, as on real hair: a thin pale one nearer the root and a wide one in the hair's own colour */vec3 ta=normalize(t+n*(.10+.30*q1)),tb=normalize(t-n*(.13-.30*q1));float ha=dot(ta,hv),hb=dot(tb,hv);float k1=pow(max(1.-ha*ha,0.),110.),k3=pow(max(1.-hb*hb,0.),26.),k2=pow(max(1.-tf*tf,0.),20.);float lt=max(nl+.25,0.)*s;col+=(vec3(.034,.030,.028)+hr0*.5)*k1*lt*(.3+1.4*hs)+(hr0*1.1+.004)*k3*lt*.62*(.5+hs)+(hr0*.8+.03)*k2*.14*ao;}
 else{if(met>.01){vec3 rf=reflect(-v,n);float env=.25+1.5*smoothstep(.1,.95,rf.y)+.5*smoothstep(.55,.9,abs(rf.x))+.35*smoothstep(-.1,.1,sin(rf.y*9.+rf.x*5.));col=mix(col,al*(env*(.45+.55*s)*ao+ggx(nh,.07)*.22*s*max(nl,0.)),met*.85);}
  if(met<-.5){vec3 rf=reflect(-v,n);float e1=smoothstep(.30,.92,rf.y)*.55+.95*smoothstep(.86,.97,rf.y)+.60*smoothstep(.55,.93,abs(rf.x))*smoothstep(-.35,.25,rf.y)+.35*smoothstep(.80,.97,abs(rf.z));float f1=.055+.80*pow(clamp(1.-dot(n,v),0.,1.),4.);col+=vec3(1.,.93,1.10)*e1*f1*(.35+.65*s)*ao;}
  float sp=(ggx(nh,ro*ro)*.75+ggx(nh,ro*ro*2.2)*.6)*f0*.2*max(nl,0.)*s;col+=sp*vec3(1.35)*(1.+sw*1.35)*(1.+cloth*shn*1.6);col+=min(ggx(max(dot(n,hf),0.),ro*ro),30.)*mix(mix(.012,.05,cloth*shn),.03,eyeS)*ao;}
 vec3 L1=normalize(vec3(-.9,.35,-.6)),L2=normalize(vec3(.9,.3,-.5));float fr=pow(clamp(1.-dot(n,v),0.,1.),3.);
 col+=(vec3(.55,.45,1.)*max(dot(n,L1),0.)+vec3(.9,.4,.8)*max(dot(n,L2),0.))*(al*.30+fr*(cloth>1.5?.03:.22))*ao*(1.-eyeS)+halo(vP,n,v)*(al*(cloth>1.5?.45:sk>.5?.68:.9)+(cloth>1.5?.012:.16+.25*cloth*shn))*ao*(1.-eyeS);col+=al*uFlash*.6;
 o=pack(col);o.a=alp;}`;
const FS_S=HDR+`in vec3 vP,vN,vC;flat in float vT;in vec2 vU;out vec4 o;uniform sampler2D uMat,uScr,uAO;uniform float uTime;uniform vec2 uMid;`+LIGHT+`
void main(){if(vT>3.5){vec2 e=uEye.xz*sign(vP.xz),q=abs(vP.xz);if((q.x>2.93&&e.x>2.5)||(q.y>2.93&&e.y>2.5)||length(uEye-vP)<1.2)discard;}vec3 n=normalize(vN),v=normalize(uEye-vP),al=vC;float ro=.6,sp=.04;vec3 em=vec3(0.);float ringM=(vT>.5&&vT<1.5)?1.:0.;
 if(vT>.5&&vT<1.5){al=texture(uMat,vU).rgb;al*=al*.60;float w=sin(vP.x*500.)*sin(vP.z*500.);al*=.96+.05*w*clamp(1.6-length(fwidth(vP.xz))*330.,0.,1.);ro=.62;}
 if(vT>1.5&&vT<2.5){em=vC*1.6;}
 if(vT>2.5&&vT<3.5){vec3 t=texture(uScr,vU).rgb;em=t*t*(1.1+.1*sin(uTime*2.+vU.x*6.));al=vec3(0.);}
 if(vT>3.5){ro=.3;sp=.3;if(vU.x>.001){float tw=vU.x*105.+vU.y,k=sin(tw);al*=.55+.45*smoothstep(-.9,.5,k);vec3 ax=abs(vP.x)>abs(vP.z)?vec3(0,0,1):vec3(1,0,0);n=normalize(n+ax*cos(tw)*.55);}}
 bool ring=length(vP.xz)<7.;float s=ring?shadow(vP,n):.5;float ao=ringM>.5?texture(uAO,vP.xz/6.5+.5).r:1.;if(ringM>.5||ring){vec2 c=crease();ao*=c.x*c.y;s*=mix(1.,c.x*c.y,.5);}float spot=ring?smoothstep(8.5,3.,length(vP.xz)):.0;if(ringM>.5)spot*=mix(.42,1.,smoothstep(3.7,.7,length(vP.xz-uMid)));
 vec3 col=al*(max(dot(n,KEY),0.)*s*mix(vec3(1.24,1.10,.96),vec3(1.50,1.35,1.30),ringM)*spot+amb(n)*ao*(ring?1.:.4));vec3 h=normalize(KEY+v);
 col+=ggx(max(dot(n,h),0.),ro*ro)*sp*.3*s*spot*max(dot(n,KEY),0.);
 vec3 L1=normalize(vec3(-.9,.35,-.6)),L2=normalize(vec3(.9,.3,-.5));col+=al*(vec3(.35,.55,1.)*max(dot(n,L1),0.)+vec3(.9,.4,.8)*max(dot(n,L2),0.))*.18;if(vT>3.5)col+=halo(vP,n,v)*.45;
 col+=em;float f=smoothstep(9.,26.,length(uEye-vP));col=mix(col,vec3(.030,.018,.046),f*.8*(1.-min(1.,length(em))));o=pack(col);}`;
const SQ0=new Float32Array(128),SO0=new Float32Array(3),WR0=new Float32Array(36),KF0=new Float32Array(16),HV0=[0,0,0,0],FX0=new Float32Array(5),EX0=new Float32Array(4),GZ0=new Float32Array(3),TN0=new Float32Array(5),DF=[0,0,0,0,0];
// how much muscle there is to see on this body. Mila's comes from her Muscle slider alone, so a thicker build stays soft. Loose clothes hide it
function defOf(f){const o=f.look;let a,l,c;if(o.fem)a=l=c=clamp((o.shape&&o.shape.mus||0),0,1.25)*.92;else{a=l=1;c=1;const d=o.dk;if(d){if(d[0]===1||d[0]===3)c=0;if(d[0]===2)c=.4;if(d[0]===3)a=0;if(d[1]===1||d[1]===3)l=d[1]===3?0:0}}DF[0]=DF[1]=a;DF[2]=DF[3]=l;DF[4]=c;return DF}
class Renderer{
 constructor(cv){this.cv=cv;const gl=this.gl=cv.getContext('webgl2',{antialias:false,alpha:false,powerPreference:'high-performance',preserveDrawingBuffer:!!window.__shot});if(!gl)throw Error('WebGL2 is not available on this device');
  this.hdr=!!gl.getExtension('EXT_color_buffer_float')||!!gl.getExtension('EXT_color_buffer_half_float');gl.getExtension('OES_texture_float_linear');this.quality=2;this.aa=1;this.occ=new Float32Array(96);this.flash=0;
  // step 1: pose, squish and press every point once, and keep the result on the graphics chip
  this.pT=this.prog(HDR+SKIN+`uniform float uJaw;uniform vec4 uOcc[24];uniform int uMe,uBob;uniform vec3 uBb[32];uniform vec4 uGr[2];uniform float uCv;uniform vec4 uRp,uRv;uniform float uHz;uniform vec4 uWr[9],uKf[4];out vec3 tP;flat out uvec3 tQ;
float occl(vec3 p,vec3 n,int a,int b){float o=1.;for(int i=a;i<b;i++){vec3 d=uOcc[i].xyz-p;float l2=dot(d,d),r=uOcc[i].w;if(l2>1.4)continue;float l=sqrt(l2);
 float c=dot(n,d)/l;o*=1.-clamp(c*.6+.4,0.,1.)*clamp(r*r/l2,0.,1.)*.8;}return o;}
`+MUSCLE+`vec2 oct(vec3 n){n/=abs(n.x)+abs(n.y)+abs(n.z);vec2 e=n.xy;if(n.z<0.)e=(1.-abs(e.yx))*vec2(e.x<0.?-1.:1.,e.y<0.?-1.:1.);return e;}
void main(){mat3x4 m=bone();vec3 q=aP+aD;q.y-=uNk*(abs(aM-3.5)<.6?1.:clamp((q.y-1.47)/.115,0.,1.));if((aM==1.||aM==3.)&&aP.z>-.02&&aP.y<1.64)q.y-=uJaw*.0125*smoothstep(1.6345,1.6295,aP.y)*smoothstep(-.02,.06,aP.z)*smoothstep(1.55,1.585,aP.y);
 vec3 aN1=aN;
 // the front of a bent knee (see knees() in rig.js)
 if(aM<.5&&aP.y>.35&&aP.y<.80&&abs(aP.x)<.3){int g=aP.x>0.?0:8;float yk=(q.y-.505)/.05,t=clamp(3.+1.6*asinh(yk),0.,6.999);int i=int(t);float f=t-float(i);
  #define KV(j) uKf[(g+clamp(j,0,7))>>2][(g+clamp(j,0,7))&3]
  float a=KV(i-1),b=KV(i),c=KV(i+1),d=KV(i+2),v=b+.5*f*(c-a+f*(2.*a-5.*b+4.*c-d+f*(3.*(b-c)+d-a))),dv=.5*(c-a+2.*f*(2.*a-5.*b+4.*c-d)+3.*f*f*(3.*(b-c)+d-a))*1.6/(.05*sqrt(yk*yk+1.)),sl=smoothstep(-.75,.90,aN.z)*smoothstep(-.035,.035,aP.z);q.z+=v*sl;aN1=normalize(aN1-vec3(0.,dv*sl*aN.z,0.));}
 // a hand that takes hold: the open hand curls its fingers and thumb round what it grabs
 {int h=int(aB.x+.5)-25;if(h>=0&&h<2&&uGr[h].w>.01){float K=uGr[h].w,S=h==0?1.:-1.;vec3 F=vec3(.72197*S,-.69189,0.),N=vec3(-.69189*S,-.72197,0.),d=q-uGr[h].xyz;N.y=-F.x*S;N.x=F.y*S;vec3 l=vec3(dot(d,F),d.z,dot(d,N)),nl=vec3(dot(aN,F),aN.z,dot(aN,N));
  // each finger has three joints of its own, and they close up as they bend. The thumb swings across the palm
  float hz=uHz,G=clamp(K*.105,0.,2.75),z0=-.002*hz;vec2 r0=vec2(l.x/hz+.012,l.y/hz);bool th=r0.y>.0445&&r0.x<.0955&&r0.y-.0445>(r0.x-.078)*.55;
  if(th||r0.y>.036&&r0.x<.066){float a=min(K*.062,1.15);for(int j=1;j>=0;j--){float yh=(j==0?.040:.064)*hz,zh=.007*hz,g=a*(j==0?1.:.55)*smoothstep(-.010,.010,l.y/hz-(j==0?.040:.064)),c=cos(g),s=sin(g);vec2 v=vec2(l.y-yh,l.z-zh);l.y=yh+v.x*c-v.y*s;l.z=zh+v.x*s+v.y*c;nl.yz=vec2(nl.y*c-nl.z*s,nl.y*s+nl.z*c);}}
  else if(r0.x>.068){float x=r0.x-.080,b=9.,sp=0.,L=.07,y0=0.;for(int i=0;i<4;i++){float yi=.029-.0195*float(i),si=i==0?.20:i==1?.05:i==2?-.09:-.26,d=abs(r0.y-yi-si*max(x,0.));if(d<b){b=d;sp=si;y0=yi;L=i==0?.074:i==1?.083:i==2?.077:.060;}}
   {float g=-atan(sp)*.85*min(1.,G)*smoothstep(-.008,.010,x),c=cos(g),s=sin(g);vec2 v=vec2(l.x-.068*hz,l.y-y0*hz);l.xy=vec2(.068,y0)*hz+vec2(v.x*c-v.y*s,v.x*s+v.y*c);nl.xy=vec2(nl.x*c-nl.y*s,nl.x*s+nl.y*c);}
   for(int j=2;j>=0;j--){float xj=j==0?0.:j==1?.48*L:.76*L,g=G*(j==0?.40:j==1?.38:.22)*smoothstep(-.0085,.0085,x-xj),c=cos(g),s=sin(g);vec2 v=vec2(l.x-(.068+xj)*hz,l.z-z0);l.x=(.068+xj)*hz+v.x*c-v.y*s;l.z=z0+v.x*s+v.y*c;nl.xz=vec2(nl.x*c-nl.z*s,nl.x*s+nl.z*c);}}
  q=uGr[h].xyz+F*l.x+vec3(0.,0.,l.y)+N*l.z;aN1=F*nl.x+vec3(0.,0.,nl.y)+N*nl.z;}}
 if(aM<.5&&uTn[0]+uTn[1]+uTn[2]+uTn[3]+uTn[4]>.01){float h0=mus(aP),e=.0035;vec3 gr=vec3(mus(aP+vec3(e,0.,0.)),mus(aP+vec3(0.,e,0.)),mus(aP+vec3(0.,0.,e)))-h0;gr/=e;q+=aN*h0;gr-=aN*dot(gr,aN);aN1=normalize(aN1-gr*1.7);}
 vec3 p=vec4(q,1.)*m+jig(),n=aN1*mat3x3(m[0].xyz,m[1].xyz,m[2].xyz);float ct,sf;squish(p,n,sf);press(p,n,sf,ct);
 /* cloth has slapped back here: a ring runs out through the flesh and dies away */if(uRv.y>0.&&aM<.5){int id=aP.y<.95&&abs(aP.x)<.26?(aP.x>0.?0:1):abs(aP.x)>.2?(aP.x>0.?2:3):9;if(id==int(uRv.w+.5)){vec3 d=p-uRp.xyz;float l=max(length(d),1e-4),s2=uRp.w*uRp.w,w=uRv.y*exp(-l*l/s2)*give(),a=uRv.x-l*uRv.z,dh=w*(uRv.z*sin(a)-2.*l/s2*cos(a));d/=l;p+=n*w*cos(a);n=normalize(n-(d-n*dot(d,n))*dh);}}
 /* hair that lies under a skirt is pressed flat */if(uCv>0.&&abs(aM-3.)<.1&&aP.y>1.66)p-=normalize(n)*.006*uCv;
 // loose hair trails behind the swing, the ends most of all, and fans out a little
 if(uBob>0&&abs(aM-3.5)<.6&&aP.y<1.72){float a=atan(aP.x,aP.z+.012),f=fract(a/6.2831853+1.)*16.,s=clamp((1.70-aP.y)/.155,0.,1.12),fw=aM>3.5?1.:smoothstep(.50,.85,abs(a))*(1.-smoothstep(1.35,1.65,abs(a)));int i=int(f)%16,j=(i+1)%16;float u=f-floor(f);vec3 g=mix(uBb[i*2],uBb[j*2],u),e=mix(uBb[i*2+1],uBb[j*2+1],u);p+=(g*4.*s*(1.-s)+e*s*(2.*s-1.))*fw;}
 else if(aM>3.5&&aM<4.5){float t=clamp((1.74-aP.y)/.42,0.,1.),h=fract(sin(dot(floor(aP.xz*140.),vec2(12.99,78.23)))*43758.5);p-=uHv.xyz*t*t*(.6+.8*h);p+=vec3(h-.5,0.,fract(h*7.3)-.5)*uHv.w*t*t;}
 if(abs(aM-5.)<.1){vec3 c;p=clothAt(aW,c);n=c;}else if(aM<.5||aM>6.5){float f=.004+.004*fract(aP.x*311.);if(p.y<f+.004)p.y=f+.004*exp((p.y-f-.004)/.004);}
 float we=0.;ivec4 b=ivec4(aB+.5);if(abs(aM-5.)>.1)for(int i=0;i<4;i++)we+=aW[i]*uWr[b[i]>>2][b[i]&3];
 vec3 nn=normalize(n);int a=uMe==0?12:0;tP=p;tQ=uvec3(packSnorm2x16(oct(nn)),packUnorm2x16(vec2(ct,clamp(we,0.,1.))),packUnorm2x16(vec2(occl(p,nn,a,a+12),sf)));gl_Position=vec4(0.);gl_PointSize=1.;}`,HDR+'out vec4 o;void main(){o=vec4(0.);}',['tP','tQ']);
  const V2=`layout(location=0)in vec3 aP;layout(location=1)in vec2 aO;layout(location=2)in vec2 aX;layout(location=3)in vec2 aY;layout(location=4)in float aM;layout(location=5)in vec3 aR;uniform mat4 uVP;uniform vec3 uEye;invariant gl_Position;
   vec3 deo(vec2 e){vec3 n=vec3(e,1.-abs(e.x)-abs(e.y));if(n.z<0.)n.xy=(1.-abs(n.yx))*vec2(n.x<0.?-1.:1.,n.y<0.?-1.:1.);return normalize(n);}
   vec4 place(vec3 n){vec3 p=aP;if(abs(aM-5.)<.1){vec3 te=uEye-p;p+=normalize(te)*.012*step(0.,dot(n,te));}return uVP*vec4(p,1.);}`;
  // one small program for each part of each kind of body, made when first needed
  this.fv=HDR+V2+`out vec3 vP,vN,vR;out float vCt,vAo,vWe,vSf,vPw;uniform int uPu;uniform vec4 uPg[2],uPv[2];
/* stretchy clothes that somebody pulls at stand off the body like a tent: highest where the fingers are, with folds running down from there */
float tent(vec3 P,int i){vec3 d=P-uPg[i].xyz,O=normalize(uPv[i].xyz),e=normalize(cross(O,abs(O.y)<.8?vec3(0.,1.,0.):vec3(1.,0.,0.))),f=cross(O,e);float l=max(length(d-O*dot(d,O)*.35)-.016,0.),t=clamp(1.-l/uPg[i].w,0.,1.),a=atan(dot(d,f),dot(d,e));return t*t*(1.6-.6*t)*(1.+.03*cos(a*6.+1.3)*smoothstep(0.,.25,1.-t)*smoothstep(0.,.5,t));}
void main(){vN=deo(aO);vP=aP;vR=aR;vPw=0.;if(uPu>0){int id=aR.y<.95&&abs(aR.x)<.26?(aR.x>0.?0:1):abs(aR.x)>.2?(aR.x>0.?2:3):9;vec3 n0=vN;bool far=true;for(int i=0;i<2;i++){if(int(uPv[i].w+.5)-1!=id)continue;float l=length(aP-uPg[i].xyz);if(l<uPg[i].w*1.3+.03)far=false;vec3 O=normalize(uPv[i].xyz);float fc=smoothstep(-.25,.35,dot(n0,O)),w=tent(aP,i)*fc;vPw=max(vPw,w);if(uPu==2&&w>0.){float e=.004;vec3 g=(vec3(tent(aP+vec3(e,0.,0.),i),tent(aP+vec3(0.,e,0.),i),tent(aP+vec3(0.,0.,e),i))*fc-w)/e;g-=n0*dot(g,n0);{vec3 d=aP-uPg[i].xyz;d-=O*dot(d,O);vP+=uPv[i].xyz*w-d*.62*w*w+n0*.0016*min(1.,w*12.);}vN=normalize(vN-g*dot(uPv[i].xyz,n0));}}if(uPu==2&&far){gl_Position=vec4(0.,0.,-3.,1.);return;}}vCt=aX.x;vWe=aX.y;vAo=aY.x;vSf=aY.y;gl_Position=uPu==2?uVP*vec4(vP,1.):place(vN);if(uPu==2){/* the stretched piece always wins from the skin right under it, but not from his fingers */vec4 q=uVP*vec4(vP+normalize(uEye-vP)*.008*(1.-smoothstep(.10,.32,vPw)),1.);gl_Position.z=q.z/q.w*gl_Position.w;}}`;this.pFs={};
  /* short hair and beards: the same surface drawn again in thin layers, each a little further out and combed along. What is left of a layer are the cross-sections of
     single hairs, so together they stand up as strands */
  this.NH=14;this.pHr=this.prog(HDR+V2+`uniform mat3 uHead;uniform float uS,uLn,uNL;out vec3 vP,vN,vR,vT;out float vK,vBd,vAo;
void main(){vec3 n=deo(aO),r=aR;float k=(float(gl_InstanceID)+1.)/uNL;vec3 d=normalize(r-vec3(0.,1.700,-.005));float bd=smoothstep(1.695,1.675,r.y)*smoothstep(-.035,-.010,r.z),sd=smoothstep(.72,.38,d.y);
 vec3 c=mix(mix(vec3(d.x*.5,.55,-.95),vec3(d.x*.1,-1.,-.55),sd),vec3(d.x*.35,-1.,.30),bd);c=uHead*c;c=c-n*dot(c,n);float l=length(c);c/=max(l,.2);
 float L=mix(mix(.0115,.0062,sd),.0092,bd)*uLn*uS*(1.-.97*smoothstep(.02,.22,aX.x))*smoothstep(.20,.62,aY.x),q=k*k;vec3 p=aP+n*L*k*mix(.52,.62,bd)+c*L*(.35*k+.95*q);vP=p;vN=n;vR=r;vT=normalize(c*(.4+1.6*k)+n*.62);vK=k;vBd=bd;vAo=aY.x;gl_Position=uVP*vec4(p,1.);}`,HDR+`in vec3 vP,vN,vR,vT;in float vK,vBd,vAo;out vec4 o;uniform vec3 uHair;uniform int uA2;`+LIGHT+HLINE+`
float h2(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x*7.13);}
void main(){vec3 d=normalize(vR-vec3(0.,1.700,-.005));vec3 a=abs(d);vec2 u;float f;if(a.y>a.x&&a.y>a.z){u=d.xz/a.y;f=0.;}else if(a.x>a.z){u=d.zy/a.x;f=17.;}else{u=d.xy/a.z;f=41.;}
 vec2 g=u*mix(74.,62.,vBd)+f;vec2 i=floor(g);float px=length(fwidth(g)),id=0.;float al=0.;float ax=abs(vR.x),an=atan(ax,vR.z+.012),rg=(h2(floor(u*30.)+3.)-.5)*.010;float hm=vR.y-tH(an)+rg*.7,lp=(length(vec2(ax/.0245,(vR.y-1.6315)/.0098))-1.)*.012,bm=min(min(tB(an)-vR.y,lp),(vR.y-1.578)*.8)+rg*.5;float mk=max(smoothstep(-.002,.014,hm),smoothstep(-.002,.010,bm));if(ax>.0785&&vR.y<1.732&&vR.y>1.645&&vR.z<.020)mk=0.;if(mk<.02||vK>mk)discard;
 vec2 i0=floor(g-.5);for(int y=0;y<=1;y++)for(int x=0;x<=1;x++){vec2 c=i0+vec2(x,y);float h=h2(c),h3=h2(c+91.7);vec2 w=(vec2(h,h3)-.5)*.62;float tuft=h2(floor(c/5.)+7.);float ln=mix(.45,1.,h3)*mix(.72,1.,tuft)*mk;if(vK>ln)continue;vec2 q=g-c-.5-w-(vec2(h3,h)-.5)*vK*.35;float r=.56*sqrt(1.-vK/ln*.86),e=length(q)-r;float t=smoothstep(max(px*.7,.05),-max(px*.7,.05),e);if(t>al){al=t;id=h;}}
 float far=smoothstep(.7,2.2,px);al=mix(al,(1.-vK)*.95,far);if(al<(uA2>0?.04:.5))discard;
 vec3 n=normalize(vN),v=normalize(uEye-vP),t=normalize(vT);vec3 hr=uHair*mix(.62,1.42,id)*mix(.55,1.18,smoothstep(0.,.9,vK));hr=mix(hr,hr*vec3(1.16,.95,.80),vBd*.7);
 float s=shadow(vP,n)*mix(1.,crease().x,.5),ao=vAo*mix(.55,1.,vK),nl=dot(n,KEY),tl=dot(t,KEY),df=sqrt(max(1.-tl*tl,0.));vec3 hv=normalize(KEY+v);float th=dot(t,hv),k1=pow(max(1.-th*th,0.),70.),k2=pow(max(1.-th*th,0.),14.);
 float lt=clamp(nl*.75+.30,0.,1.)*s;vec3 col=hr*(lt*df*vec3(1.75,1.5,1.3)+amb(n)*ao*1.25)+(vec3(.05,.045,.04)+hr*.6)*k1*lt*(.4+id)+hr*k2*lt*.5;vec3 fl=normalize(uEye-vP+vec3(0.,.8,0.));col+=hr*max(dot(n,fl),0.)*.25*ao;col+=halo(vP,n,v)*(hr*1.1+.012)*ao*(.4+.6*vK);col+=hr*uFlash*.6;o=pack(col);o.a=al;}`);
  // step 2: depth only, so nothing hidden is ever shaded. Hair and cut-out cloth draw themselves
  this.pZ=this.prog(HDR+V2+`void main(){gl_Position=place(deo(aO));}`,HDR+'void main(){}');
  this.pFD=this.prog(HDR+`layout(location=0)in vec3 aP;uniform mat4 uVP;void main(){gl_Position=uVP*vec4(aP,1.);}`,HDR+'void main(){}');
  // soft shading of the bodies on the mat, worked out once in a small picture seen from above
  this.pA=this.prog(HDR+`out vec2 vU;void main(){vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);vU=p;gl_Position=vec4(p*2.-1.,0,1);}`,HDR+`in vec2 vU;out vec4 o;uniform vec4 uOcc[24];
float occl(vec3 p,vec3 n,int a,int b){float o=1.;for(int i=a;i<b;i++){vec3 d=uOcc[i].xyz-p;float l2=dot(d,d),r=uOcc[i].w;if(l2>1.4)continue;float l=sqrt(l2);
 float c=dot(n,d)/l;o*=1.-clamp(c*.6+.4,0.,1.)*clamp(r*r/l2,0.,1.)*.8;}return o;}
void main(){vec2 q=(vU-.5)*6.5;o=vec4(occl(vec3(q.x,0.,q.y),vec3(0.,1.,0.),0,24));}`);
  const VS=`layout(location=0)in vec3 aP;layout(location=1)in vec3 aN;layout(location=2)in vec3 aC;layout(location=3)in vec3 aU;uniform mat4 uVP;`;
  this.pS=this.prog(HDR+VS+`out vec3 vP,vN,vC;flat out float vT;out vec2 vU;void main(){vP=aP;vN=aN;vC=aC;vT=aU.z;vU=aU.xy;gl_Position=uVP*vec4(aP,1.);}`,FS_S);
  this.pSD=this.prog(HDR+VS+`void main(){gl_Position=uVP*vec4(aP,1.);}`,HDR+'void main(){}');
  this.pC=this.prog(HDR+`layout(location=0)in vec2 aQ;layout(location=1)in vec4 aI;layout(location=2)in vec4 aK;uniform mat4 uVP;uniform vec3 uR;uniform float uTime,uHype;out vec2 vU;out vec3 vC;out float vF;
   void main(){float b=max(0.,sin(uTime*(3.+aI.w*4.)+aI.w*60.))*(.02+.16*uHype*step(.35,fract(aI.w*7.)));vec3 p=aI.xyz+uR*(aQ.x-.5)*.85+vec3(0,aQ.y*1.25+b,0);float up=step(.62,fract(aI.w*13.)+uHype*.3)*step(.25,uHype);
   vU=vec2((aQ.x+floor(aK.w*4.))/4.,(1.-aQ.y)*.5+up*.5);vC=aK.rgb;vF=length(aI.xz);gl_Position=uVP*vec4(p,1.);}`,
   HDR+`in vec2 vU;in vec3 vC;in float vF;out vec4 o;uniform sampler2D uT;uniform float uFlash;void main(){vec4 t=texture(uT,vU,1.6);if(t.a<.45)discard;vec3 c=mix(vC,vec3(.5,.34,.26),t.r)*(.35+t.g*.9);float f=smoothstep(17.,7.,vF);float l=dot(c,vec3(.33));c=mix(vec3(l),c,.22);float top=smoothstep(.35,.0,fract(vU.y*2.));o=vec4(c*vec3(.95,.78,1.2)*(.018+.075*f)+vec3(.20,.12,.30)*top*l*(.25+.5*f)+c*uFlash*.3,1.);o.rgb=sqrt(o.rgb/(1.+max(o.r,max(o.g,o.b))));}`);
  this.pB=this.prog(HDR+`layout(location=0)in vec3 aP;layout(location=1)in vec2 aU;uniform mat4 uVP;out vec2 vU;void main(){vU=aU;gl_Position=uVP*vec4(aP,1.);}`,HDR+`in vec2 vU;out vec4 o;uniform float uK;void main(){if(vU.x>5.){vec2 q=vec2(vU.x-10.,vU.y);float d=length(q),a=exp(-d*d*26.)*2.6+exp(-d*d*5.)*.34*(1.-smoothstep(.7,1.,d));a=a/(1.+a);o=vec4(sqrt(vec3(.88,.80,1.)*a*.92)*sqrt(a),0.);return;}float k=vU.y;float a=pow(clamp(1.-abs(vU.x*2.-1.),0.,1.),2.)*pow(clamp(1.-k,0.,1.),1.6);o=vec4(vec3(.92,.78,1.15)*a*uK*1.9,0.);}`);
  // props: one mesh for each shape, sized and placed here so round edges stay round
  const PV=`layout(location=0)in vec3 aC;layout(location=1)in vec3 aQ;layout(location=2)in vec3 aN;uniform mat4 uVP;uniform vec3 uO,uD,uR,uS;uniform mat3 uM;vec3 at(){return uO+uM*(aC*(uD*.5-uR)+aQ*uR);}`;
  this.pO=this.prog(HDR+PV+`out vec3 vP,vN,vL;void main(){vL=aC*(uD*.5-uR)+aQ*uR;vP=at();vN=uM*normalize(aN*uS);gl_Position=uVP*vec4(vP,1.);}`,HDR+`in vec3 vP,vN,vL;out vec4 o;uniform vec3 uC;uniform float uA;uniform int uF;`+LIGHT+`
void main(){float al=uA*(uF==5?.55:1.);if(al<.995){vec2 q=gl_FragCoord.xy;float b=fract(52.9829189*fract(dot(floor(q),vec2(.06711056,.00583715))));if(b>al)discard;}
 vec3 n=normalize(vN),v=normalize(uEye-vP);if(dot(n,v)<0.)n=-n;vec3 al0=uC;float s=shadow(vP,n),nl=dot(n,KEY),ro=uF==0?.75:uF==1?.18:uF==2?.25:uF==3?.48:uF==5?.10:.6;float ao=.55+.45*clamp(vP.y*2.5+.6+n.y,0.,1.);
 vec3 col=al0*(max(nl,0.)*s*vec3(1.30,1.10,.95)+amb(n)*ao*1.15);vec3 fl=normalize(v+vec3(0,.3,0)),hv=normalize(KEY+v),hf=normalize(fl+v);col+=al0*max(dot(n,fl),0.)*.30*ao;float f0=.04+.96*pow(clamp(1.-dot(hv,v),0.,1.),5.);
 if(uF==2){vec3 rf=reflect(-v,n);float e=.25+1.5*smoothstep(.1,.95,rf.y)+.5*smoothstep(.55,.9,abs(rf.x))+.35*smoothstep(-.1,.1,sin(rf.y*9.+rf.x*5.));col=mix(col,al0*(e*(.45+.55*s)*ao+ggx(max(dot(n,hv),0.),.07)*.22*s*max(nl,0.)),.88);}
 else{col+=ggx(max(dot(n,hv),0.),ro*ro)*f0*.27*max(nl,0.)*s*(uF==0?.35:1.6);col+=min(ggx(max(dot(n,hf),0.),ro*ro),30.)*(uF==0?.006:uF==3?.02:.05)*ao;if(uF==1||uF==5){vec3 rf=reflect(-v,n);col+=vec3(1.,.93,1.1)*(smoothstep(.3,.95,rf.y)*.6+.5*smoothstep(.55,.93,abs(rf.x)))*(.045+.6*pow(clamp(1.-dot(n,v),0.,1.),4.))*(.4+.6*s)*ao;}}
 col+=halo(vP,n,v)*(al0*.7+.05)*ao;if(uF==4)col=al0*(1.35+.5*pow(max(dot(n,v),0.),2.));col+=al0*uFlash*.6;o=pack(col);}`);
  this.pFr=this.prog(HDR+`layout(location=0)in vec3 aP;layout(location=1)in vec3 aN;layout(location=2)in vec2 aU;uniform mat4 uVP;out vec3 vP,vN;out vec2 vU;void main(){vP=aP;vN=aN;vU=aU;gl_Position=uVP*vec4(aP,1.);}`,HDR+`in vec3 vP,vN;in vec2 vU;out vec4 o;uniform vec3 uC,uT;uniform vec3 uS;`+LIGHT+`
void main(){vec3 n=normalize(vN),v=normalize(uEye-vP);bool back=dot(n,v)<0.;if(back)n=-n;float px=fwidth(vU.y)+1e-4,ed=(1.-vU.y)*uS.z;px*=uS.z;vec3 al=mix(uC,uT,1.-smoothstep(.085-px,.085+px,ed));al*=.90+.10*sin(vU.x*900.)*sin(vU.y*60.);al*=1.-.35*exp(-pow((ed-.10)/.02,2.))-.45*exp(-pow(vU.y*uS.z/.10,2.));if(back)al*=.55;float s=shadow(vP,n),nl=dot(n,KEY),ro=uS.x;
 float ao=(.55+.45*clamp(vP.y*2.5+.6+n.y,0.,1.));vec3 col=al*(max(nl,0.)*s*vec3(1.30,1.10,.95)+amb(n)*ao*1.15);vec3 fl=normalize(v+vec3(0,.3,0)),hv=normalize(KEY+v),hf=normalize(fl+v);col+=al*max(dot(n,fl),0.)*.30*ao;float f0=.04+.96*pow(clamp(1.-dot(hv,v),0.,1.),5.);
 col+=ggx(max(dot(n,hv),0.),ro*ro)*f0*.25*max(nl,0.)*s*(1.+uS.y);col+=min(ggx(max(dot(n,hf),0.),ro*ro),30.)*(.006+.04*uS.y)*ao;col+=halo(vP,n,v)*(al*.8+.04)*ao;col+=al*uFlash*.6;o=pack(col);}`);
  this.pOD=this.prog(HDR+PV+`uniform float uA;void main(){gl_Position=uVP*vec4(at(),1.);}`,HDR+'void main(){}');this.shp=[];
  // effects: small pictures that face the camera, stretched along their flight, or lying on the mat once they land
  this.pX=this.prog(HDR+`layout(location=0)in vec2 aQ;layout(location=1)in vec4 aA;layout(location=2)in vec4 aB;layout(location=3)in vec4 aC;layout(location=4)in vec4 aD;uniform mat4 uVP;uniform vec3 uEye;out vec2 vU;out vec4 vC;flat out float vK;flat out float vG;
   void main(){vec2 q=aQ*2.-1.;vec3 v=normalize(uEye-aA.xyz),p;vU=q;vC=aC;vK=aB.w;vG=aD.y;float cs=cos(aD.x),sn=sin(aD.x);if(aD.y>.5){vec2 r=vec2(q.x*cs-q.y*sn,q.x*sn+q.y*cs)*aA.w;p=aA.xyz+vec3(r.x,0.,r.y);}
    else if(aB.w>2.5){vec3 a=vec3(cs,sn*.6,sn*.8),b=normalize(cross(a,vec3(sn,cs,.4)));p=aA.xyz+(normalize(a)*q.x*.6+b*q.y)*aA.w;}
    else{vec3 d=aB.xyz;float l=length(d);vec3 y=l>.05?d/l:normalize(cross(v,vec3(1.,0.,.2)));y=normalize(y-v*dot(y,v)*.98);vec3 x=normalize(cross(y,v));float st=1.+min(l*1.1,5.);p=aA.xyz+(x*q.x+y*q.y*st)*aA.w*(l>.05&&aB.w!=1.?.8:1.);}gl_Position=uVP*vec4(p,1.);}`,
   HDR+`in vec2 vU;in vec4 vC;flat in float vK;flat in float vG;out vec4 o;uniform float uFlash;vec3 pk(vec3 c){return sqrt(c/(1.+max(c.r,max(c.g,c.b))));}
   void main(){float d=dot(vU,vU);if(d>1.&&vK<2.5)discard;vec3 c=vC.rgb;float a;if(vK<.5){a=smoothstep(1.,.62,d);float z=sqrt(max(0.,1.-d));vec3 n=vec3(vU,z);float l=.35+.75*max(dot(n,normalize(vec3(-.35,.75,.55))),0.),hl=pow(max(dot(n,normalize(vec3(-.3,.6,.75))),0.),vG>.5?70.:26.);c=c*l*(vG>.5?.85:1.05)+vec3(.55)*hl*(vG>.5?.35:.8);}
    else if(vK<1.5){a=exp(-d*3.2)*(1.-d);c=c*.85+.02;}else if(vK<2.5){a=smoothstep(1.,.0,d);c=c*2.6+vec3(1.4)*smoothstep(.35,.0,d);}else if(vK<3.5){a=1.;c=c*.9;}else{if(d>.8+.2*sin(atan(vU.y,vU.x)*5.))discard;a=1.;c=c*(.7+.5*vU.y);}
    a*=vC.a;c+=c*uFlash*.4;o=vec4(pk(c)*a,a);}`);
  {const v=gl.createVertexArray(),b=gl.createBuffer(),A=(i,n,st,o,dv)=>{gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,n,gl.FLOAT,false,st,o);gl.vertexAttribDivisor(i,dv)};gl.bindVertexArray(v);gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([0,0,1,0,0,1,1,1]),gl.STATIC_DRAW);A(0,2,0,0,0);gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,FX.MAX*64,gl.DYNAMIC_DRAW);for(let i=0;i<4;i++)A(i+1,4,64,i*16,1);gl.bindVertexArray(null);this.xv={v,b}}
  const FQ=HDR+`out vec2 vU;void main(){vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);vU=p;gl_Position=vec4(p*2.-1.,0,1);}`;
  this.pBr=this.prog(FQ,HDR+`in vec2 vU;out vec4 o;uniform sampler2D uT;uniform vec2 uS;vec3 un(vec3 t){t*=t;return t/max(1.-max(t.r,max(t.g,t.b)),.12);}void main(){vec3 c=min(un(texture(uT,vU*uS).rgb),vec3(6.));float l=max(c.r,max(c.g,c.b));o=vec4(c*(smoothstep(1.05,2.,l)+.085*smoothstep(.12,.9,l)),1.);}`);
  this.pBl=this.prog(FQ,HDR+`in vec2 vU;out vec4 o;uniform sampler2D uT;uniform vec2 uD;void main(){vec3 c=texture(uT,vU).rgb*.227;float w[4]=float[](.194,.121,.054,.016);for(int i=0;i<4;i++){vec2 d=uD*(float(i)*1.6+1.);c+=(texture(uT,vU+d).rgb+texture(uT,vU-d).rgb)*w[i];}o=vec4(c,1.);}`);
  // final picture: smooths leftover jagged edges, sharpens when drawn below full size, blurs the far background in finish shots
  this.pP=this.prog(FQ,HDR+`in vec2 vU;out vec4 o;uniform sampler2D uT,uG,uC;uniform float uTime,uHurt,uDim,uFx,uShp,uDof;uniform vec2 uS,uPx;vec3 aces(vec3 x){return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}
   vec3 un(vec3 t){t*=t;return t/max(1.-max(t.r,max(t.g,t.b)),.12);}
   vec3 T(vec2 p){return textureLod(uT,clamp(p,uPx*.5,uS-uPx*.5),0.).rgb;}float L(vec3 c){return dot(c,vec3(.299,.587,.114));}
   void main(){vec2 p=vU*uS;vec3 m=T(p),t=m;if(uFx>.5){vec3 a=T(p+vec2(-.75,-.75)*uPx),b=T(p+vec2(.75,-.75)*uPx),c=T(p+vec2(-.75,.75)*uPx),d=T(p+vec2(.75,.75)*uPx);float la=L(a),lb=L(b),lc=L(c),ld=L(d),lm=L(m),lo=min(lm,min(min(la,lb),min(lc,ld))),hi=max(lm,max(max(la,lb),max(lc,ld)));
     if(hi-lo>max(.035,hi*.115)){vec2 g=vec2(-((la+lb)-(lc+ld)),(la+lc)-(lb+ld));float k=max((la+lb+lc+ld)*.03125,.0078);g=clamp(g/(min(abs(g.x),abs(g.y))+k),-6.,6.)*uPx;vec3 u=.5*(T(p+g*(1./3.-.5))+T(p+g*(2./3.-.5))),w=u*.5+.25*(T(p-g*.5)+T(p+g*.5));float lw=L(w);t=lw<lo||lw>hi?u:w;}
     else if(uShp>0.){vec3 av=(a+b+c+d)*.25;t=clamp(m+(m-av)*uShp,min(m,min(min(a,b),min(c,d))),max(m,max(max(a,b),max(c,d))));}}
    vec3 bl=texture(uG,vU).rgb;vec3 c=un(t);if(uDof>0.){float f0=texture(uC,vU).r,f=smoothstep(.55,1.,f0)*uDof;vec2 z=uPx*mix(1.,9.,f);vec3 q=c*.02;float ww=.02;for(int i=0;i<10;i++){float k=float(i)*2.39996,rr=sqrt((float(i)+.5)/10.);vec2 e=vec2(cos(k),sin(k))*rr*z;float cf=smoothstep(.75,1.,texture(uC,vU+e/uS).r)+.002;q+=un(T(p+e))*cf;ww+=cf;}c=mix(c,q/ww,smoothstep(.02,.35,f));}
    c+=bl*vec3(.66,.60,.74);vec2 q=vU-.5;float d=dot(q,q);c*=1.-d*.9;c=aces(c*.84);c=pow(c,vec3(1./2.2));float lm=dot(c,vec3(.3,.6,.1));c=mix(vec3(lm),c,1.04);c+=vec3(.030,.004,.052)*(1.-lm)*(1.-lm);c=mix(c,c*c*(3.-2.*c),.22);c=mix(c,c*vec3(1.,.35,.3),uHurt*smoothstep(.08,.5,d));c*=1.-uDim;
    c+=(fract(sin(dot(vU*917.,vec2(12.98,78.2))+uTime)*43758.5)-.5)*.018;o=vec4(c,1.);}`);
  // creases: a small picture of the depth, from that how closed-in each spot is, then smoothed without crossing edges
  const LZ='uniform vec4 uPj;float lz(float d){return 2.*uPj.z*uPj.w/(uPj.w+uPj.z-(d*2.-1.)*(uPj.w-uPj.z));}vec2 pz(float z){z=clamp(z/16.,0.,.9999)*255.;return vec2(floor(z)/255.,fract(z));}';
  this.pSA=this.prog(FQ,HDR+`in vec2 vU;out vec4 o;uniform highp sampler2D uT;uniform vec2 uPx,uUs;`+LZ+`
vec3 at(vec2 u){float z=lz(textureLod(uT,clamp(u,uPx,1.-uPx)*uUs,0.).r);return vec3((u*2.-1.)*uPj.xy*z,-z);}
void main(){vec3 P=at(vU);float z=-P.z;if(z>11.){o=vec4(1.,1.,pz(z));return;}vec3 a=at(vU+vec2(uPx.x,0.))-P,b=P-at(vU-vec2(uPx.x,0.)),c=at(vU+vec2(0.,uPx.y))-P,d=P-at(vU-vec2(0.,uPx.y));vec3 N=normalize(cross(abs(a.z)<abs(b.z)?a:b,abs(c.z)<abs(d.z)?c:d));
 float r0=fract(52.9829189*fract(dot(floor(gl_FragCoord.xy),vec2(.06711056,.00583715))))*6.2831853;vec2 A=vec2(0.);
 for(int k=0;k<2;k++){float R=k==0?.034:.17,S=min(R/(z*uPj.y*2.),.16);if(S<uPx.y*1.5&&k==0){continue;}float su=0.;const int NS=11;for(int i=0;i<NS;i++){float f=(float(i)+.5)/float(NS),t=r0+float(i)*2.39996+float(k);vec2 e=vec2(cos(t)*uPj.y/uPj.x,sin(t))*sqrt(f)*S;vec3 v=at(vU+e)-P;float vv=dot(v,v),q=max(1.-vv/(R*R),0.);su+=q*max((dot(v,N)-.0022*z-(k==1?.004:.0008))/(sqrt(vv)+.003),0.);}A[k]=su/float(NS);}
 o=vec4(clamp(1.-A.x*4.6,.20,1.),clamp(1.-A.y*4.0,.25,1.),pz(z));}`);
  this.pSB=this.prog(FQ,HDR+`in vec2 vU;out vec4 o;uniform sampler2D uT;uniform vec2 uD,uUs;void main(){vec4 m=textureLod(uT,vU*uUs,0.);float z=m.b+m.a/255.,w=1.;vec2 a=m.rg;for(int i=1;i<4;i++)for(int j=-1;j<2;j+=2){vec4 t=textureLod(uT,clamp(vU+uD*float(i*j),0.,1.)*uUs,0.);float k=max(0.,1.-abs(t.b+t.a/255.-z)/z*30.);a+=t.rg*k;w+=k;}o=vec4(a/w,m.ba);}`);
  // how far out of focus everything is, in a small picture
  this.pCf=this.prog(HDR+`layout(location=0)in vec3 aP;uniform mat4 uVP;out float vW;void main(){gl_Position=uVP*vec4(aP,1.);vW=gl_Position.w;}`,HDR+`in float vW;out vec4 o;uniform vec2 uR;void main(){o=vec4(smoothstep(uR.x,uR.y,vW));}`);
  {const T=gl.createTexture(),n=32,h=(x,y,z)=>{const f=v=>v-Math.floor(v);x=f(x*.3183+.1)*17;y=f(y*.3183+.1)*17;z=f(z*.3183+.1)*17;return f(x*y*z*(x+y+z))},d=new Uint8Array(n*n*n*4),g=new Float32Array(n*n*n);for(let z=0;z<n;z++)for(let y=0;y<n;y++)for(let x=0;x<n;x++)g[x+n*(y+n*z)]=h(x,y,z);
   for(let z=0;z<n;z++)for(let y=0;y<n;y++)for(let x=0;x<n;x++)for(let k=0;k<4;k++)d[(x+n*(y+n*z))*4+k]=Math.round(255*g[(x+(k&1))%n+n*((y+(k>>1))%n+n*z)]);gl.activeTexture(gl.TEXTURE5);gl.bindTexture(gl.TEXTURE_3D,T);gl.texImage3D(gl.TEXTURE_3D,0,gl.RGBA8,n,n,n,0,gl.RGBA,gl.UNSIGNED_BYTE,d);for(const k of[gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_3D,k,gl.NEAREST);this.tN=T}
  this.tfo=gl.createTransformFeedback();
  this.vao0=gl.createVertexArray();this.shadowInit();this.arena();}
 prog(v,f,tf){const gl=this.gl,p=gl.createProgram();for(const[t,s]of[[gl.VERTEX_SHADER,v],[gl.FRAGMENT_SHADER,f]]){const x=gl.createShader(t);gl.shaderSource(x,s);gl.compileShader(x);if(!gl.getShaderParameter(x,gl.COMPILE_STATUS))throw Error('Shader: '+gl.getShaderInfoLog(x));gl.attachShader(p,x)}
  if(tf)gl.transformFeedbackVaryings(p,tf,gl.INTERLEAVED_ATTRIBS);gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error('Link: '+gl.getProgramInfoLog(p));const u={};const n=gl.getProgramParameter(p,gl.ACTIVE_UNIFORMS);for(let i=0;i<n;i++){const k=gl.getActiveUniform(p,i).name;u[k.replace('[0]','')]=gl.getUniformLocation(p,k)}return{p,u}}
 vbo(arrs,idx){const gl=this.gl,v=gl.createVertexArray(),bufs=[],B=()=>{const b=gl.createBuffer();bufs.push(b);return b};gl.bindVertexArray(v);arrs.forEach(([d,n,t],i)=>{gl.bindBuffer(gl.ARRAY_BUFFER,B());gl.bufferData(gl.ARRAY_BUFFER,d,gl.STATIC_DRAW);gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,n,t||gl.FLOAT,false,0,0)});
  if(idx){gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,B());gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint32Array(idx),gl.STATIC_DRAW)}gl.bindVertexArray(null);return{v,bufs,n:idx?idx.length:0}}
 part(k,o){const id=k+'|'+o.fit+'|'+(o.fem?1:0);return this.pFs[id]||(this.pFs[id]=this.prog(this.fv,FS_F.replace('=PART;','='+k+'.;').replace('=FIT;','='+o.fit+';').replace('=FEM;','='+(o.fem?1:0)+'.;')))}
 // frees a mesh that will not be used again
 drop(m){const gl=this.gl;for(const b of[...(m.bufs||[]),m.nb,m.db,m.tb,m.li])if(b)gl.deleteBuffer(b);for(const v of[m.v,m.dv,m.lv,m.sv])if(v)gl.deleteVertexArray(v)}
 // new offsets and normals for a body that is already on the graphics card. No offsets = back to the original
 reshape(m,d,n){const gl=this.gl;gl.bindVertexArray(m.v);m.nb=m.nb||gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,m.nb);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(n),gl.DYNAMIC_DRAW);gl.enableVertexAttribArray(1);gl.vertexAttribPointer(1,3,gl.FLOAT,false,0,0);
  if(d){m.db=m.db||gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,m.db);gl.bufferData(gl.ARRAY_BUFFER,d,gl.DYNAMIC_DRAW);gl.enableVertexAttribArray(5);gl.vertexAttribPointer(5,3,gl.FLOAT,false,0,0)}else{gl.disableVertexAttribArray(5);gl.vertexAttrib3f(5,0,0,0)}gl.bindVertexArray(null)}
 fighter(b0){const gl=this.gl,li0=this.coarse(b0),[ix,rg]=this.byPart(b0.i,b0.m),[li,lr]=this.byPart(li0,b0.m),h1=this.hairTris(ix,rg,b0.p),h2=this.hairTris(li,lr,b0.p),b={...b0,i:ix},m=this.vbo([[new Float32Array(b.p),3],[new Float32Array(b.n),3],[new Uint8Array(b.b),4,gl.UNSIGNED_BYTE],[new Float32Array(b.w),4],[new Float32Array(b.m),1]],b.i);m.nv=b.m.length;m.h1=h1;m.h2=h2;
  // 24 bytes a point: place, packed normal, contact and wear, soft shade and softness
  m.tb=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,m.tb);gl.bufferData(gl.ARRAY_BUFFER,m.nv*24,gl.DYNAMIC_COPY);m.rg=rg;m.lr=lr;m.li=gl.createBuffer();m.ln=li.length;
  const vao=(ib,full)=>{const v=gl.createVertexArray(),A=(i,buf,n,t,nm,st,o)=>{gl.bindBuffer(gl.ARRAY_BUFFER,buf);gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,n,t,nm,st,o)};gl.bindVertexArray(v);A(0,m.tb,3,gl.FLOAT,false,24,0);if(full){A(1,m.tb,2,gl.SHORT,true,24,12);A(2,m.tb,2,gl.UNSIGNED_SHORT,true,24,16);A(3,m.tb,2,gl.UNSIGNED_SHORT,true,24,20);A(4,m.bufs[4],1,gl.FLOAT,false,0,0);A(5,m.bufs[0],3,gl.FLOAT,false,0,0)}gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,ib);return v};
  m.dv=vao(m.bufs[5],true);m.lv=vao(m.li,true);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,li,gl.STATIC_DRAW);m.sv=vao(m.li,false);gl.bindVertexArray(null);gl.bindBuffer(gl.ARRAY_BUFFER,null);return m}
 // triangles sorted by the part they belong to: [the new list, [part, first, how many]...]
 // the hair surface goes on under the face. The triangles that really carry hair are put first, so only those get strands: [where they start in bytes, how many corners]
 hairTris(I,R,P){const g=R.find(r=>r[0]===3);if(!g)return null;const yes=[],no=[],on=v=>{const x=P[v*3],y=P[v*3+1],a=az(x,P[v*3+2]);return y>tab(HL,a)-.004||y<tab(BL,a)+.004&&y>1.574};for(let i=g[1];i<g[1]+g[2];i+=3){const t=[I[i],I[i+1],I[i+2]];(on(t[0])||on(t[1])||on(t[2])?yes:no).push(...t)}I.set(yes,g[1]);I.set(no,g[1]+yes.length);return[g[1]*4,yes.length]}
 byPart(I,M){const n=new Uint32Array(9);for(let i=0;i<I.length;i+=3)n[M[I[i]]]+=3;const at=[],rg=[];let q=0;[0,1,2,6,8,5,7,3,4].forEach(k=>{at[k]=q;if(n[k])rg.push([k,q,n[k]]);q+=n[k]});const o=new Uint32Array(I.length);for(let i=0;i<I.length;i+=3){const k=M[I[i]];o[at[k]++]=I[i];o[at[k]++]=I[i+1];o[at[k]++]=I[i+2]}return[o,rg]}
 // a lighter set of triangles over the same points, for shadows and for when the body is small on screen: points that share a small cell become one
 coarse(b){const P=b.p,M=b.m,n=M.length,to=new Uint32Array(n),C=new Map(),sz=m=>m<.5?.0125:m<1.5?.0062:m<2.5?.0078:m<5.5?0:.0085;for(let i=0;i<n;i++){const s=sz(M[i]);if(!s){to[i]=i;continue}const a=i*3,k=((Math.floor(P[a]/s)+512)*1024+Math.floor(P[a+1]/s)+256)*1024+Math.floor(P[a+2]/s)+512+M[i]*2**31*0,q=k+'|'+M[i]+(b.n?((b.n[a]>0)+2*(b.n[a+1]>0)+4*(b.n[a+2]>0)):'');const v=C.get(q);if(v===undefined){C.set(q,i);to[i]=i}else to[i]=v}
  const I=b.i,o=[];for(let i=0;i<I.length;i+=3){const x=to[I[i]],y=to[I[i+1]],z=to[I[i+2]];if(x!==y&&y!==z&&x!==z)o.push(x,y,z)}return new Uint32Array(o)}
 shadowInit(){const gl=this.gl,S=this.SS=2048;this.sT=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,this.sT);gl.texStorage2D(gl.TEXTURE_2D,1,gl.DEPTH_COMPONENT24,S,S);
  for(const[k,v]of[[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_COMPARE_MODE,gl.COMPARE_REF_TO_TEXTURE],[gl.TEXTURE_COMPARE_FUNC,gl.LEQUAL],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]])gl.texParameteri(gl.TEXTURE_2D,k,v);
  this.sF=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,this.sF);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.TEXTURE_2D,this.sT,0);gl.drawBuffers([gl.NONE]);gl.bindFramebuffer(gl.FRAMEBUFFER,null)}
 resize(w,h){if(this.W===w&&this.H===h&&this.tq===this.quality)return;const gl=this.gl;this.W=w;this.H=h;this.tq=this.quality;this.cv.width=w;this.cv.height=h;const f=gl.RGB10_A2,fb=this.hdr?gl.RGBA16F:gl.RGBA8;
  for(const t of(this.rt||[]).slice(0,5)){gl.deleteFramebuffer(t.f);t.t&&gl.deleteTexture(t.t);(t.r||[]).forEach(r=>gl.deleteRenderbuffer(r))}
  const tx=(W,H,f)=>{const t=gl.createTexture(),F=gl.createFramebuffer();gl.bindTexture(gl.TEXTURE_2D,t);gl.texStorage2D(gl.TEXTURE_2D,1,f,W,H);for(const[k,v]of[[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]])gl.texParameteri(gl.TEXTURE_2D,k,v);
   gl.bindFramebuffer(gl.FRAMEBUFFER,F);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,t,0);return{t,f:F,w:W,h:H}};
  const F=gl.createFramebuffer(),rb=[gl.createRenderbuffer(),gl.createRenderbuffer()],mx=gl.getInternalformatParameter(gl.RENDERBUFFER,f,gl.SAMPLES),ns=this.quality||this.aa?Math.min(this.quality?4:2,(mx&&mx[0])||0):0;gl.bindFramebuffer(gl.FRAMEBUFFER,F);
  gl.bindRenderbuffer(gl.RENDERBUFFER,rb[0]);gl.renderbufferStorageMultisample(gl.RENDERBUFFER,ns,f,w,h);gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.RENDERBUFFER,rb[0]);
  gl.bindRenderbuffer(gl.RENDERBUFFER,rb[1]);gl.renderbufferStorageMultisample(gl.RENDERBUFFER,ns,gl.DEPTH_COMPONENT24,w,h);gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.RENDERBUFFER,rb[1]);
  if(this.sa){for(const t of this.sa){gl.deleteFramebuffer(t.f);gl.deleteTexture(t.t)}}{const A=[w>>1||1,h>>1||1],D=tx(1,1,gl.RGBA8);gl.deleteTexture(D.t);D.t=gl.createTexture();D.w=A[0];D.h=A[1];gl.bindTexture(gl.TEXTURE_2D,D.t);gl.texStorage2D(gl.TEXTURE_2D,1,gl.DEPTH_COMPONENT24,...A);for(const[k,v]of[[gl.TEXTURE_MIN_FILTER,gl.NEAREST],[gl.TEXTURE_MAG_FILTER,gl.NEAREST],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]])gl.texParameteri(gl.TEXTURE_2D,k,v);gl.bindFramebuffer(gl.FRAMEBUFFER,D.f);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,null,0);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.TEXTURE_2D,D.t,0);gl.drawBuffers([gl.NONE]);const nr=t=>{gl.bindTexture(gl.TEXTURE_2D,t.t);for(const k of[gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,k,gl.NEAREST);return t};this.sa=[D,nr(tx(...A,gl.RGBA8)),nr(tx(...A,gl.RGBA8))]}
  const q=[w>>2||1,h>>2||1];this.ns=ns;this.rt=[{f:F,r:rb},tx(w,h,f),tx(...q,fb),tx(...q,fb),tx(...q,gl.R8),this.rt&&this.rt[5]||tx(256,256,gl.R8)];if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE&&this.hdr){this.hdr=false;this.W=0;this.resize(w,h)}}
 tex(cv,mip=true){const gl=this.gl,t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,cv);gl.generateMipmap(gl.TEXTURE_2D);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
  const a=gl.getExtension('EXT_texture_filter_anisotropic');a&&gl.texParameterf(gl.TEXTURE_2D,a.TEXTURE_MAX_ANISOTROPY_EXT,8);return t}
 arena(){const p=[],n=[],c=[],u=[],I=[];let sd=7;const R=()=>(sd=(sd*16807)%2147483647)/2147483647;
  const quad=(a,b,d,e,col,t=0,uv=[[0,1],[1,1],[1,0],[0,0]])=>{const k=p.length/3,N=V.norm(V.cross(V.sub(b,a),V.sub(d,a)));[a,b,d,e].forEach((q,i)=>{p.push(...q);n.push(...N);c.push(...col);u.push(...uv[i],t)});I.push(k,k+1,k+2,k,k+2,k+3)};
  const box=(x0,y0,z0,x1,y1,z1,col,t=0,top)=>{quad([x0,y1,z1],[x1,y1,z1],[x1,y1,z0],[x0,y1,z0],top||col,t);quad([x0,y0,z1],[x1,y0,z1],[x1,y1,z1],[x0,y1,z1],col,t);quad([x1,y0,z0],[x0,y0,z0],[x0,y1,z0],[x1,y1,z0],col,t);quad([x1,y0,z1],[x1,y0,z0],[x1,y1,z0],[x1,y1,z1],col,t);quad([x0,y0,z0],[x0,y0,z1],[x0,y1,z1],[x0,y1,z0],col,t)};
  const tube=(a,b,r,col,t=0,S=10,sag=0,seg=1)=>{const d=V.norm(V.sub(b,a)),x=V.norm(V.cross(d,Math.abs(d[1])>.9?[1,0,0]:[0,1,0])),y=V.cross(x,d),k=p.length/3;for(let j=0;j<=seg;j++){const f=j/seg,q=V.lerp(a,b,f);q[1]-=sag*4*f*(1-f);for(let i=0;i<=S;i++){const A=i/S*6.2832,m=V.add(V.mul(x,Math.cos(A)),V.mul(y,Math.sin(A)));p.push(...V.mad(q,m,r));n.push(...m);c.push(...col);u.push(t===4&&seg>1?f*V.dist(a,b)+.002:0,A,t)}}
   for(let j=0;j<seg;j++)for(let i=0;i<S;i++){const q=k+j*(S+1)+i;I.push(q,q+S+1,q+1,q+1,q+S+1,q+S+2)}};
  const E=3.25;quad([-E,0,E],[E,0,E],[E,0,-E],[-E,0,-E],[1,1,1],1);
  for(let s=0;s<4;s++){const r=(x,y,z)=>{for(let i=0;i<s;i++)[x,z]=[z,-x];return[x,y,z]};
   quad(r(-E,-1,E),r(E,-1,E),r(E,-.06,E),r(-E,-.06,E),[.035,.04,.055]);quad(r(-E,-.06,E+.01),r(E,-.06,E+.01),r(E,.0,E+.01),r(-E,0,E+.01),[.42,.33,.14]);
   for(let i=0;i<3;i++)tube(r(-3.02,.45+i*.4,3.02),r(3.02,.45+i*.4,3.02),.026,[.66,.60,.70],4,8,.012,12);
   tube(r(-1.0,.44,3.02),r(-1.0,1.26,3.02),.008,[.05,.05,.05],4,5);tube(r(1.0,.44,3.02),r(1.0,1.26,3.02),.008,[.05,.05,.05],4,5);
   const q=r(3.14,0,3.14);tube([q[0],-1,q[2]],[q[0],1.42,q[2]],.055,[.12,.12,.13],4,14);
   for(let i=0;i<3;i++){const a=r(2.98,.45+i*.4,2.98);const l=s%2?[.40,.03,.10]:[.16,.09,.30];tube([a[0],a[1]-.13,a[2]],[a[0],a[1]+.13,a[2]],.075,l,4,12);quad([a[0]-.07,a[1]+.13,a[2]+.07],[a[0]+.07,a[1]+.13,a[2]+.07],[a[0]+.07,a[1]+.13,a[2]-.07],[a[0]-.07,a[1]+.13,a[2]-.07],l,4)}
   // barricade, stands
   quad(r(-6.4,-1,6.4),r(6.4,-1,6.4),r(6.4,.05,6.4),r(-6.4,.05,6.4),[.04,.04,.05]);quad(r(6.4,-1,6.4),r(-6.4,-1,6.4),r(-6.4,.05,6.4),r(6.4,.05,6.4),[.07,.07,.09]);quad(r(6.4,.05,6.4),r(-6.4,.05,6.4),r(-6.4,.11,6.3),r(6.4,.11,6.3),[.34,.20,.52],2);
   for(let i=0;i<9;i++){const z=7.4+i*1.0,y=-.9+i*.55,w=z+1;quad(r(-w,y-.55,z-.5),r(-w,y,z-.5),r(w,y,z-.5),r(w,y-.55,z-.5),[.02,.02,.026]);quad(r(-w,y,z-.5),r(-w,y,z+.5),r(w,y,z+.5),r(w,y,z-.5),[.03,.03,.036])}}
  quad([-30,-1,30],[30,-1,30],[30,-1,-30],[-30,-1,-30],[.05,.05,.06]);
  for(const x of[-3.2,3.2])quad([x-2.3,4.9,-11.9],[x+2.3,4.9,-11.9],[x+2.3,7.5,-12.3],[x-2.3,7.5,-12.3],[1,1,1],3);
  quad([-3.2,5.2,12],[-7.8,5.2,12],[-7.8,7.8,12.3],[-3.2,7.8,12.3],[1,1,1],3);quad([7.8,5.2,12],[3.2,5.2,12],[3.2,7.8,12.3],[7.8,7.8,12.3],[1,1,1],3);
  // lighting truss
  const T=3.6,Y=6.2;for(let s=0;s<4;s++){const r=(x,y,z)=>{for(let i=0;i<s;i++)[x,z]=[z,-x];return[x,y,z]};for(const[o,h]of[[0,0],[.3,0],[.15,.3]])tube(r(-T,Y+h,T+o),r(T,Y+h,T+o),.03,[.2,.2,.22],4,6);
   for(let i=-2;i<=2;i++){const a=r(i*1.5,Y-.2,T+.15),b=r(i*1.45,Y-.5,T-.02);tube(a,b,.13,[.03,.03,.03],0,10);const k=p.length/3;const d=V.norm(V.sub(b,a));p.push(...V.mad(b,d,.005));n.push(...d);c.push(1.6,1.5,1.35);u.push(0,0,2);const x=V.norm(V.cross(d,[1,0,.2])),y=V.cross(d,x);for(let j=0;j<=10;j++){const A=j/10*6.2832;p.push(...V.mad(V.add(V.mad(b,x,Math.cos(A)*.12),V.mul(y,Math.sin(A)*.12)),d,.005));n.push(...d);c.push(1.6,1.5,1.35);u.push(0,0,2);if(j)I.push(k,k+j,k+j+1)}}}
  this.st=this.vbo([[new Float32Array(p),3],[new Float32Array(n),3],[new Float32Array(c),3],[new Float32Array(u),3]],I);
  // crowd
  const inst=[],col=[],PAL=[[.5,.08,.07],[.1,.16,.4],[.6,.6,.6],[.08,.08,.09],[.65,.45,.08],[.1,.3,.2],[.35,.36,.42],[.4,.2,.1]];
  for(let s=0;s<4;s++)for(let i=0;i<9;i++){const z=7.45+i,y=-.9+i*.55,w=z+.3;for(let x=-w;x<w;x+=.5){if(R()<.05)continue;if(s==2&&Math.abs(x)<1.1)continue;let a=x+(R()-.5)*.2,b=z+(R()-.5)*.2;for(let k=0;k<s;k++)[a,b]=[b,-a];inst.push(a,y,b,R());col.push(...PAL[R()*PAL.length|0],R())}}
  const gl=this.gl,v=gl.createVertexArray();gl.bindVertexArray(v);const A=(d,i,s,dv)=>{gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(d),gl.STATIC_DRAW);gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,s,gl.FLOAT,false,0,0);gl.vertexAttribDivisor(i,dv)};
  A([0,0,1,0,0,1,1,1],0,2,0);A(inst,1,4,1);A(col,2,4,1);gl.bindVertexArray(null);this.cr={v,n:inst.length/4};
  const bp=[],bu=[];for(let s=0;s<4;s++)for(let i=-1;i<=1;i++){let x=i*2.9,z=T;const tx=x*.35,tz=z*.2;for(let k=0;k<s;k++)[x,z]=[z,-x];let a=tx,b=tz;for(let k=0;k<s;k++)[a,b]=[b,-a];for(const q of[[1,0],[0,1]]){const w=.12,W=1.0,P=[[x-q[0]*w,Y-.5,z-q[1]*w],[x+q[0]*w,Y-.5,z+q[1]*w],[a+q[0]*W,.6,b+q[1]*W],[a-q[0]*W,.6,b-q[1]*W]],U=[[0,0],[1,0],[1,1],[0,1]];for(const j of[0,1,2,0,2,3]){bp.push(...P[j]);bu.push(...U[j])}}}
  // arena floodlights: a glare disc and a leaning shaft from each
  for(let i=0;i<14;i++){const a=(i+.5)/14*6.2832,rd=12.6,y=3.1+(i%3)*.75,c=[Math.sin(a)*rd,y,Math.cos(a)*rd],s=[Math.cos(a),0,-Math.sin(a)],R1=1.7;const Pq=[[-1,-1],[1,-1],[1,1],[-1,1]];for(const j of[0,1,2,0,2,3]){const[x,z]=Pq[j];bp.push(...V.add(c,V.add(V.mul(s,x*R1),[0,z*R1,0])));bu.push(10+x,z)}
   const ln=(i%2?1:-1)*(1.6+(i%3)*.7),e=V.add(V.mul(c,.72),[0,-3.6,0]),e2=V.mad(e,s,ln),w0=.10,w1=.85,Q4=[V.mad(c,s,-w0),V.mad(c,s,w0),V.mad(e2,s,w1),V.mad(e2,s,-w1)],U=[[0,-.6],[1,-.6],[1,1],[0,1]];for(let r=0;r<4;r++)for(const j of[0,1,2,0,2,3]){bp.push(...Q4[j]);bu.push(...U[j])}}
  this.bm=this.vbo([[new Float32Array(bp),3],[new Float32Array(bu),2]]);this.bmN=bp.length/3;
  // painted canvas
  const cv=(w,h)=>{const e=document.createElement('canvas');e.width=w;e.height=h;return[e,e.getContext('2d')]};
  let[m,g]=cv(1024,1024);g.fillStyle='#dcd8de';g.fillRect(0,0,1024,1024);for(let i=0;i<260;i++){g.fillStyle=`rgba(${R()<.5?'90,75,60':'255,250,235'},${R()*.045})`;g.beginPath();g.ellipse(R()*1024,R()*1024,20+R()*110,10+R()*60,R()*3,0,7);g.fill()}
  g.strokeStyle='rgba(60,45,35,.10)';for(let i=0;i<120;i++){g.lineWidth=1+R()*3;g.beginPath();const x=R()*1024,y=R()*1024;g.moveTo(x,y);g.lineTo(x+R()*90-45,y+R()*90-45);g.stroke()}
  {const T=(w,f)=>{g.lineWidth=w;g.strokeStyle=f;g.stroke()};g.save();g.translate(512,512);
  // original emblem: interlocking hold rings on a gold sunburst border
  for(let k=0;k<4;k++){g.save();g.rotate(k*Math.PI/2);g.beginPath();g.arc(0,-690,400,.62,Math.PI-.62);T(34,'#b79a45');g.beginPath();g.arc(0,-690,400,.62,Math.PI-.62);T(10,'#efe3b0');g.fillStyle='#4b3a63';for(let i=-3;i<=3;i++){g.save();g.translate(0,-690);g.rotate(i*.17);g.beginPath();g.moveTo(-13,424);g.lineTo(13,424);g.lineTo(0,470);g.fill();g.restore()}g.restore()}
  for(let k=0;k<3;k++){g.save();g.rotate(k*2.0944);g.beginPath();g.ellipse(0,-78,150,196,0,0,7);T(30,'rgba(62,46,84,.92)');g.beginPath();g.ellipse(0,-78,150,196,0,0,7);T(11,'#c9b8dc');g.restore()}
  g.beginPath();g.arc(0,0,322,0,7);T(6,'#6d5a86');g.textAlign='center';g.textBaseline='middle';g.font='italic 900 124px Impact,"Arial Black","sans-serif-condensed",sans-serif';g.lineJoin='round';g.lineWidth=34;g.strokeStyle='#dcd8de';g.strokeText('CINCH',0,2,372);g.fillStyle='#8a1430';g.fillText('CINCH',0,2,372);g.restore()}this.tM=this.tex(m);
  [m,g]=cv(1024,576);let G=g.createLinearGradient(0,0,1024,576);G.addColorStop(0,'#2a0605');G.addColorStop(1,'#a11c12');g.fillStyle=G;g.fillRect(0,0,1024,576);g.fillStyle='rgba(255,190,40,.10)';for(let i=-6;i<14;i++){g.beginPath();g.moveTo(i*110,576);g.lineTo(i*110+50,576);g.lineTo(i*110+350,0);g.lineTo(i*110+300,0);g.fill()}
  g.fillStyle='#ffd35a';g.textAlign='center';g.textBaseline='middle';g.font='900 300px Impact,"Arial Black","sans-serif-condensed",sans-serif';g.fillText('CINCH',512,300,860);this.tS=this.tex(m);
  [m,g]=cv(512,512);for(let i=0;i<4;i++)for(let up=0;up<2;up++){g.save();g.translate(i*128,up*256);g.lineCap='round';const X=64,S='#008000',F='#ff9000';g.fillStyle=S;g.strokeStyle=S;g.beginPath();g.ellipse(X,215,34-i*2,88,0,Math.PI,0);g.fill();g.fillRect(X-34+i*2,212,68-i*4,50);g.fillStyle='#00b000';g.beginPath();g.ellipse(X,200,22,66,0,Math.PI,0);g.fill();
   g.lineWidth=17;g.beginPath();if(up){g.moveTo(X-28,150);g.lineTo(X-46,95);g.moveTo(X+28,150);g.lineTo(X+46,90+i*6)}else{g.moveTo(X-30,160);g.lineTo(X-34,222);g.moveTo(X+30,160);g.lineTo(X+34,222)}g.stroke();g.strokeStyle=F;g.lineWidth=13;g.beginPath();if(up){g.moveTo(X-46,95);g.lineTo(X-42,40);g.moveTo(X+46,90+i*6);g.lineTo(X+38,38)}else{g.moveTo(X-34,222);g.lineTo(X-12,232)}g.stroke();
   g.fillStyle=F;g.fillRect(X-8,108,16,24);g.beginPath();g.ellipse(X,90,20,26,0,0,7);g.fill();g.fillStyle='#003000';g.beginPath();g.ellipse(X,i==1?82:76,22,i==1?22:16,0,Math.PI,0);g.fill();if(i==2)g.fillRect(X-22,76,8,50),g.fillRect(X+14,76,8,50);g.restore()}
  this.tC=this.tex(m)}
 // the cloth sheet reaches the vertex shader as a small float texture
 clothTex(f,u){const gl=this.gl,c=f.cloth;gl.uniform1i(u.uCl,4);gl.activeTexture(gl.TEXTURE4);if(!c){gl.bindTexture(gl.TEXTURE_2D,this.clNone||(this.clNone=this.clNew()));return}
  if(c.tR!==this){c.tR=this;c.tex=this.clNew()}gl.bindTexture(gl.TEXTURE_2D,c.tex);gl.uniform1f(u.uClS,f.rig.s);const d=c.img;for(let i=0;i<224;i++){d[i*4]=c.p[i*3];d[i*4+1]=c.p[i*3+1];d[i*4+2]=c.p[i*3+2]}gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,32,7,gl.RGBA,gl.FLOAT,d)}
 clNew(){const gl=this.gl,t=gl.createTexture();gl.activeTexture(gl.TEXTURE4);gl.bindTexture(gl.TEXTURE_2D,t);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA32F,32,7,0,gl.RGBA,gl.FLOAT,null);for(const k of[gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,k,gl.NEAREST);return t}
 // the limbs of the other wrestler (and test pads) that are close enough to press in, at most ten each
 contacts(fs){const T=this.ct||(this.ct=[0,1].map(()=>({n:0,a:new Float32Array(40),b:new Float32Array(40)})));T[0].n=T[1].n=0;const near=fs.length>1&&fs[0].rig.look&&V.dist(fs[0].rig.w[0],fs[1].rig.w[0])<2.2,C=fs.map(f=>near?Solid.skin(f.rig,f.caps&&f.capT===f.rig?f.caps:Solid.caps(f.rig)):[]);
  const L=this.cl||(this.cl=[[],[]]);L[0].length=L[1].length=0;if(near){const n=C[0].length,D0=this.d0||(this.d0=new Float32Array(32)),D1=this.d1||(this.d1=new Float32Array(32));D0.fill(9);D1.fill(9);for(let i=0;i<n;i++)for(let j=0;j<n;j++){const g=Solid.gap(C[0][i],C[1][j]);if(g<D0[i])D0[i]=g;if(g<D1[j])D1[j]=g}for(let i=0;i<n;i++){if(D1[i]<.045)L[0].push([D1[i],C[1][i]]);if(D0[i]<.045)L[1].push([D0[i],C[0][i]])}}
  fs.forEach((f,k)=>{for(const c of f.props||[])L[k].push([-1,c]);const l=L[k].sort((a,b)=>a[0]-b[0]).slice(0,10),t=T[k];t.n=l.length;l.forEach(([,c],i)=>{const z=c.l&&c.l[1]==='l'&&c.n<2?1.07:c.l===undefined&&c.pad?1:1.02;t.a[i*4]=c.p[0];t.a[i*4+1]=c.p[1];t.a[i*4+2]=c.p[2];t.a[i*4+3]=c.a*z;t.b[i*4]=c.q[0];t.b[i*4+1]=c.q[1];t.b[i*4+2]=c.q[2];t.b[i*4+3]=c.b*z})})}
 touch(u,i){const gl=this.gl,t=this.ct&&this.ct[i];gl.uniform1i(u.uCn,t?t.n:0);if(t&&t.n){gl.uniform4fv(u.uCa,t.a);gl.uniform4fv(u.uCb,t.b)}}
 // test pads: rounded rollers drawn like the ring
 padMesh(L){const p=[],n=[],c=[],u=[],I=[];for(const k of L){const d=V.norm(V.sub(k.q,k.p)),x=V.norm(V.cross(d,Math.abs(d[1])>.9?[1,0,0]:[0,1,0])),y=V.cross(x,d),o=p.length/3,R=12,S=20;for(let j=0;j<=R;j++){const e=j<=R/2?k.p:k.q,h=(j<=R/2?j/(R/2)*90-90:(j-R/2-1)/(R/2-1)*90)*D2R,r=j<=R/2?k.a:k.b;for(let i=0;i<=S;i++){const A=i/S*6.28318,m=V.add(V.mul(V.add(V.mul(x,Math.cos(A)),V.mul(y,Math.sin(A))),Math.cos(h)),V.mul(d,Math.sin(h)));p.push(...V.mad(e,m,r));n.push(...m);c.push(...(j>1&&j<R-1&&i%5?[.10,.11,.14]:[.16,.17,.21]));u.push(0,0,0)}}for(let j=0;j<R;j++)for(let i=0;i<S;i++){const q=o+j*(S+1)+i;I.push(q,q+S+1,q+1,q+1,q+S+1,q+S+2)}}return this.vbo([[new Float32Array(p),3],[new Float32Array(n),3],[new Float32Array(c),3],[new Float32Array(u),3]],I)}
 // the frill's points go to the graphics chip once a frame
 frillBuf(q){const gl=this.gl;if(!q.gl||q.gl.R!==this){const v=gl.createVertexArray(),b=gl.createBuffer(),i=gl.createBuffer();gl.bindVertexArray(v);gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,q.V.byteLength,gl.DYNAMIC_DRAW);[[0,3,0],[1,3,12],[2,2,24]].forEach(([l,n,o])=>{gl.enableVertexAttribArray(l);gl.vertexAttribPointer(l,n,gl.FLOAT,false,32,o)});gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,i);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,q.I,gl.STATIC_DRAW);gl.bindVertexArray(null);q.gl={v,b,n:q.I.length,R:this}}gl.bindBuffer(gl.ARRAY_BUFFER,q.gl.b);gl.bufferSubData(gl.ARRAY_BUFFER,0,q.V);gl.bindBuffer(gl.ARRAY_BUFFER,null)}
 // draws the props with one program, for the picture or for shadows
 shape(h){if(this.shp[h])return this.shp[h];const g=SHAPES[h].g();return this.shp[h]=this.vbo([[new Float32Array(g.c),3],[new Float32Array(g.q),3],[new Float32Array(g.n),3]],g.i)}
 things(P,L){const gl=this.gl,u=P.u;for(const t of L){const m=this.shape(t.h),X=Q.rot(t.q,[1,0,0]),Y=Q.rot(t.q,[0,1,0]),Z=Q.rot(t.q,[0,0,1]);gl.uniform3fv(u.uO,t.p);gl.uniform3fv(u.uD,t.d);gl.uniform3fv(u.uR,t.rr);if(u.uS){gl.uniform3fv(u.uS,t.n);gl.uniform3fv(u.uC,t.c);gl.uniform1i(u.uF,t.f)}if(u.uA)gl.uniform1f(u.uA,t.al);gl.uniformMatrix3fv(u.uM,false,[...X,...Y,...Z]);gl.bindVertexArray(m.v);gl.drawElements(gl.TRIANGLES,m.n,gl.UNSIGNED_INT,0)}}
 draw(S){const gl=this.gl,{cam,fs,time}=S;gl.enable(gl.DEPTH_TEST);gl.disable(gl.BLEND);gl.disable(gl.CULL_FACE);gl.activeTexture(gl.TEXTURE5);gl.bindTexture(gl.TEXTURE_3D,this.tN);
  // drawn a little smaller when the device is falling behind. Nothing is rebuilt, so it can change on any frame
  const sc=clamp(this.sc||1,.5,1),W=Math.max(2,Math.round(this.W*sc)),H=Math.max(2,Math.round(this.H*sc));
  const c=V.mul(V.add(fs[0].rig.w[2],fs[1].rig.w[2]),.5);const L=V.norm([.28,1,.34]),ct=[c[0],.4,c[2]],SM=M4.mul(M4.ortho(3.1,3.1,1,12),M4.view(V.mad(ct,L,6),ct)),VP=M4.mul(M4.persp(cam.fov,this.W/this.H,.08,60),M4.view(cam.e,cam.t));
  fs.forEach((f,i)=>{f.rig.matrices();f.rig.spheres().forEach((s,k)=>this.occ.set(s,(i*12+k)*4))});
  const TH=Props.scene(fs);this.contacts(fs);const T=(i,t)=>{gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(gl.TEXTURE_2D,t)};
  // pose both bodies
  {const u=this.pT.u;gl.useProgram(this.pT.p);gl.enable(gl.RASTERIZER_DISCARD);gl.uniform4fv(u.uOcc,this.occ);gl.bindTransformFeedback(gl.TRANSFORM_FEEDBACK,this.tfo);
   fs.forEach((f,i)=>{const hv=f.rig.hv||HV0;gl.uniform4fv(u.uB,f.rig.mat);gl.uniform4fv(u.uJg,f.rig.jig||JG0);gl.uniform4fv(u.uQ,f.rig.sq||SQ0);gl.uniform1fv(u.uSo,f.rig.soft||SO0);gl.uniform4fv(u.uWr,f.wr||WR0);gl.uniform4f(u.uHv,hv[0],hv[1],hv[2],hv[3]);{const bo=f.rig.bobOn&&f.rig.bb;gl.uniform1i(u.uBob,bo?1:0);if(bo)gl.uniform3fv(u.uBb,bo.off)}this.touch(u,i);gl.uniform1f(u.uNk,f.body.nk||0);gl.uniform1f(u.uJaw,f.jaw||0);gl.uniform1i(u.uMe,i);{const w=f.wob;if(w&&w.g){/* more jiggle: bigger, wider and longer */gl.uniform4f(u.uRp,w.g[0],w.g[1],w.g[2],lerp(.055,.105,w.j));gl.uniform4f(u.uRv,w.t*lerp(58,40,w.j)+1.57,lerp(.003,.019,w.j)*w.a*Math.exp(-w.t*lerp(10,3.6,w.j))*Math.min(1,w.t*30),lerp(46,30,w.j),w.id)}else gl.uniform4f(u.uRv,0,0,0,0)}{const o=fs[1-i],q=o&&o!==f&&o.cloth&&!f.look.fem?1-smooth((V.dist(f.rig.pt(4,[0,.10,0]),o.rig.w[0])/f.rig.s-.24)/.10)*(1-(o.cloth.wg?o.cloth.wg.w:0)):0;f.cov=q;gl.uniform1f(u.uCv,q)}{const T=f.rig.tn||TN0,J=f.body.J0||f.body.J,k=defOf(f);if(!this.tn5)this.tn5=new Float32Array(5);for(let q=0;q<5;q++)this.tn5[q]=k[q]*(q>3?.30+.75*T[q]:.26+1.34*T[q]);gl.uniform1fv(u.uTn,this.tn5);gl.uniform3f(u.uJt,J[5][0],J[5][1],J[12][0])}{const G=this.gr||(this.gr=new Float32Array(8)),o=f.rig.op||[0,0];for(const h of[0,1]){G.set(f.rig.J[h?10:7],h*4);G[h*4+3]=Math.max(0,o[h]-1)*24}gl.uniform4fv(u.uGr,G);gl.uniform4fv(u.uKf,f.rig.kf||KF0);gl.uniform1f(u.uHz,(f.look.fem?.92:1.06)*((f.look.shape&&f.look.shape.hand)||1))}this.clothTex(f,u);
    gl.bindVertexArray(f.mesh.v);gl.bindBufferBase(gl.TRANSFORM_FEEDBACK_BUFFER,0,f.mesh.tb);gl.beginTransformFeedback(gl.POINTS);gl.drawArrays(gl.POINTS,0,f.mesh.nv);gl.endTransformFeedback()});
   gl.bindBufferBase(gl.TRANSFORM_FEEDBACK_BUFFER,0,null);gl.bindTransformFeedback(gl.TRANSFORM_FEEDBACK,null);gl.disable(gl.RASTERIZER_DISCARD)}
  const pads=fs.flatMap(f=>f.props||[]);if(this.pm){this.drop(this.pm);this.pm=null}if(pads.length)this.pm=this.padMesh(pads);
  // shadows
  gl.bindFramebuffer(gl.FRAMEBUFFER,this.sF);gl.viewport(0,0,this.SS,this.SS);gl.clear(gl.DEPTH_BUFFER_BIT);gl.useProgram(this.pFD.p);gl.uniformMatrix4fv(this.pFD.u.uVP,false,SM);for(const f of fs){gl.bindVertexArray(f.mesh.sv);gl.drawElements(gl.TRIANGLES,f.mesh.ln,gl.UNSIGNED_INT,0)}if(this.pm){gl.bindVertexArray(this.pm.v);gl.drawElements(gl.TRIANGLES,this.pm.n,gl.UNSIGNED_INT,0)}
  for(const f of fs)if(f.frill&&f.frill.on){this.frillBuf(f.frill);gl.useProgram(this.pFD.p);gl.uniformMatrix4fv(this.pFD.u.uVP,false,SM);gl.bindVertexArray(f.frill.gl.v);gl.drawElements(gl.TRIANGLES,f.frill.gl.n,gl.UNSIGNED_SHORT,0)}
  if(TH.length){gl.useProgram(this.pOD.p);gl.uniformMatrix4fv(this.pOD.u.uVP,false,SM);this.things(this.pOD,TH.filter(t=>t.al>.5&&t.f!==4))}
  gl.disable(gl.DEPTH_TEST);gl.bindFramebuffer(gl.FRAMEBUFFER,this.rt[5].f);gl.viewport(0,0,256,256);gl.useProgram(this.pA.p);gl.uniform4fv(this.pA.u.uOcc,this.occ);gl.bindVertexArray(this.vao0);gl.drawArrays(gl.TRIANGLES,0,3);gl.enable(gl.DEPTH_TEST);
  // from far away the lighter set of triangles looks the same
  const mesh=f=>{const px=H*.0085/(V.dist(cam.e,V.lerp(f.rig.w[0],f.rig.w[2],.5))*2*Math.tan(cam.fov/2));return px<3.7?[f.mesh.lv,f.mesh.lr]:[f.mesh.dv,f.mesh.rg]},M=fs.map(mesh);
  const solid=()=>{gl.useProgram(this.pZ.p);gl.uniformMatrix4fv(this.pZ.u.uVP,false,VP);gl.uniform3fv(this.pZ.u.uEye,cam.e);for(const[v,g]of M){gl.bindVertexArray(v);const n=g.reduce((s,[k,,c])=>k<3||k===6||k===8||k===5?s+c:s,0);gl.drawElements(gl.TRIANGLES,n,gl.UNSIGNED_INT,0)}};
  const cz=this.quality>0?1:0,[SD,S1,S2]=this.sa,aw=Math.max(2,W>>1),ah=Math.max(2,H>>1);
  if(cz){const FV=(P)=>{gl.useProgram(P.p);gl.uniformMatrix4fv(P.u.uVP,false,VP)};gl.bindFramebuffer(gl.FRAMEBUFFER,SD.f);gl.viewport(0,0,aw,ah);gl.clear(gl.DEPTH_BUFFER_BIT);gl.depthFunc(gl.LEQUAL);solid();FV(this.pFD);if(this.pm){gl.bindVertexArray(this.pm.v);gl.drawElements(gl.TRIANGLES,this.pm.n,gl.UNSIGNED_INT,0)}for(const f of fs)if(f.frill&&f.frill.on){gl.bindVertexArray(f.frill.gl.v);gl.drawElements(gl.TRIANGLES,f.frill.gl.n,gl.UNSIGNED_SHORT,0)}
   FV(this.pSD);gl.bindVertexArray(this.st.v);gl.drawElements(gl.TRIANGLES,this.st.n,gl.UNSIGNED_INT,0);if(TH.length){FV(this.pOD);this.things(this.pOD,TH.filter(t=>t.al>.5&&t.f!==4))}
   gl.disable(gl.DEPTH_TEST);gl.bindVertexArray(this.vao0);const ty=Math.tan(cam.fov/2),px=[1/aw,1/ah],pj=P=>P.u.uPj&&gl.uniform4f(P.u.uPj,ty*this.W/this.H,ty,.08,60),ps=(P,src,dst,fn)=>{gl.bindFramebuffer(gl.FRAMEBUFFER,dst.f);gl.viewport(0,0,aw,ah);gl.useProgram(P.p);T(0,src.t);gl.uniform1i(P.u.uT,0);pj(P);gl.uniform2f(P.u.uUs,aw/SD.w,ah/SD.h);fn(P.u);gl.drawArrays(gl.TRIANGLES,0,3)};
   ps(this.pSA,SD,S1,u=>gl.uniform2f(u.uPx,...px));ps(this.pSB,S1,S2,u=>gl.uniform2f(u.uD,px[0],0));ps(this.pSB,S2,S1,u=>gl.uniform2f(u.uD,0,px[1]));gl.enable(gl.DEPTH_TEST)}
  gl.bindFramebuffer(gl.FRAMEBUFFER,this.rt[0].f);gl.viewport(0,0,W,H);gl.clearColor(.09,.095,.118,1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
  T(0,this.sT);T(1,this.tM);T(2,this.tS);T(3,this.tC);T(6,this.rt[5].t);T(7,S1.t);
  const com=P=>{const u=P.u;gl.useProgram(P.p);gl.uniformMatrix4fv(u.uVP,false,VP);gl.uniform3fv(u.uEye,cam.e);gl.uniform1i(u.uSh,0);gl.uniformMatrix4fv(u.uSM,false,SM);gl.uniform1f(u.uFlash,this.flash);gl.uniform1i(u.uHi,this.quality>1?1:0);if(u.uN3)gl.uniform1i(u.uN3,5);gl.uniform1i(u.uSA,7);gl.uniform4f(u.uSz,1/W,1/H,cz?aw:0,ah)};
  gl.colorMask(false,false,false,false);solid();gl.colorMask(true,true,true,true);gl.depthFunc(gl.LEQUAL);
  const a2=this.ns>1;
  let u;for(const hair of[0,1]){if(a2)hair?gl.enable(gl.SAMPLE_ALPHA_TO_COVERAGE):gl.disable(gl.SAMPLE_ALPHA_TO_COVERAGE);fs.forEach((f,i)=>{const o=f.look;gl.bindVertexArray(M[i][0]);for(const[k,at,n]of M[i][1]){if((k===3||k===4||k===7)!==!!hair)continue;const P=this.part(k,o);u=P.u;com(P);gl.uniform1i(u.uA2,a2?1:0);gl.uniform1f(u.uWg,f.wrm||0);gl.uniform1fv(u.uFx,f.rig.flex||FX0);gl.uniform3fv(u.uSkin,o.skin);if(o.fem){const w=faceOf(o);gl.uniform4f(u.uFace,w.es,w.tilt,w.lp,w.brow);gl.uniform4f(u.uMake,w.ln,w.bl,w.nl+(1-w.np)*.0036,w.nw*(w.np<1?1:0)+(w.np<1?0:1))}else gl.uniform4f(u.uFace,1,1,1,0);gl.uniform3fv(u.uC1,o.c1);gl.uniform3fv(u.uC2,o.c2);gl.uniform3fv(u.uHair,o.hc);gl.uniform3fv(u.uEyeC,o.eye);gl.uniform1i(u.uFit,o.fit);gl.uniform1f(u.uSweat,f.sweat||.3);gl.uniform4fv(u.uEx,f.ex||EX0);gl.uniform3fv(u.uGz,f.gz||GZ0);gl.uniform1f(u.uRed,f.red||0);gl.uniform1f(u.uFem,o.fem?1:0);gl.uniform1f(u.uShave,o.hair==='bald'?.55:o.hair==='mohawk'?1:0);gl.uniform1f(u.uHasHair,o.hair==='bald'||o.hair==='mohawk'?0:1);gl.uniform1f(u.uStub,o.beard?.8:o.stub);gl.uniform1f(u.uLines,o.lines);gl.uniform3fv(u.uC3,o.c3);gl.uniform3fv(u.uSha,o.sha);gl.uniform3fv(u.uLipC,o.lipc);gl.uniform1f(u.uBelt,o.belt||0);gl.uniform1f(u.uGlove,o.kit?o.kit.glove:o.glove||0);gl.uniform1f(u.uElbow,o.elbow||0);gl.uniform1f(u.uMetal,o.metal||0);gl.uniform1f(u.uBoot,o.boot||.335);gl.uniform1f(u.uShine,o.shine||0);gl.uniform1f(u.uNoPad,o.nopad||0);gl.uniform2f(u.uSk,o.sk1||.80,o.sk0||1.045);if(o.kit){const k=o.kit;gl.uniform4i(u.uK,k.top,k.bot,k.sock,k.waist);{const S=SHOES[k.shoe];gl.uniform4i(u.uK2,k.sm,k.glove,k.shoe,(S.flat?2:0)|(S.strap?4:0)|(S.shell==='full'&&!S.flat?8:0)|(S.thick?16:0)|(S.cover?32:0)|(S.ank?64:0)|(!noStrap(k)?(k.as||0)*128:0))}gl.uniform1i(u.uUn,k.un||0);gl.uniform2iv(u.uKm,o.pm);gl.uniform4fv(u.uKp,o.pc);gl.uniform4f(u.uMk,o.mk[3],o.mk[1],o.mk[2],o.mk[4]);gl.uniform2f(u.uMg,o.mk[5],0);gl.uniform3fv(u.uMc,o.mc.subarray(0,12));gl.uniform4f(u.uTip,o.mc[12],o.mc[13],o.mc[14],o.tip);gl.uniform4f(u.uKh,botHem(k),topHem(k),o.fl,SOCKY[k.sock]);gl.uniform4f(u.uKb,(10-k.tt)/10,(10-k.bt)/10,cropHem(k),(k.ch||0)+4*(k.an||0)+16*(k.ft||0));gl.uniform3fv(u.uKc,o.kc)}else if(o.dk){gl.uniform4i(u.uK,o.dk[0],o.dk[1],0,0);gl.uniform3fv(u.uKc,o.kc)}gl.uniform1f(u.uFreck,o.freck);gl.uniform1f(u.uJaw,f.jaw||0);gl.uniform1f(u.uBlink,f.blink||0);gl.uniform1f(u.uStrain,f.strain||0);{const q=f.rig.q[4];gl.uniformMatrix3fv(u.uHead,false,[...Q.rot(q,[1,0,0]),...Q.rot(q,[0,1,0]),...Q.rot(q,[0,0,1])])}
   gl.uniform4f(u.uArm,(f.body.J0||f.body.J)[5][0],(f.body.J0||f.body.J)[5][1],o.sleeve||.2,f.body.J[12][0]);{const q=k===0?f.pull:null;gl.uniform1i(u.uPu,q?1:0);if(q){const g=this.pg||(this.pg=new Float32Array(8)),v=this.pv||(this.pv=new Float32Array(8));g.fill(0);v.fill(0);q.slice(0,2).forEach((e,i)=>{g.set([...e.g,e.R],i*4);v.set([...e.v,e.id+1],i*4)});gl.uniform4fv(u.uPg,g);gl.uniform4fv(u.uPv,v)}gl.drawElements(gl.TRIANGLES,n,gl.UNSIGNED_INT,at*4);if(q){gl.uniform1i(u.uPu,2);gl.enable(gl.BLEND);gl.blendFuncSeparate(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA,gl.ZERO,gl.ONE);gl.drawElements(gl.TRIANGLES,n,gl.UNSIGNED_INT,at*4);gl.disable(gl.BLEND)}}}})}
  fs.forEach((f,i)=>{const o=f.look;if(o.fem)return;const g=M[i][1].find(q=>q[0]===3);if(!g)return;com(this.pHr);const u=this.pHr.u;gl.uniform3fv(u.uHair,o.hc);gl.uniform1i(u.uA2,a2?1:0);gl.uniform1f(u.uS,f.rig.s);gl.uniform1f(u.uLn,1-.96*(f.cov||0));{const q=f.rig.q[4];gl.uniformMatrix3fv(u.uHead,false,[...Q.rot(q,[1,0,0]),...Q.rot(q,[0,1,0]),...Q.rot(q,[0,0,1])])}
   gl.bindVertexArray(M[i][0]);const n=this.quality?Math.round(clamp(this.NH*1.25/Math.max(.2,V.dist(cam.e,f.rig.w[4])),4,this.quality>1?this.NH:9)):0;gl.uniform1f(u.uNL,n||1);const hr=M[i][0]===f.mesh.lv?f.mesh.h2:f.mesh.h1;if(n&&hr&&hr[1])gl.drawElementsInstanced(gl.TRIANGLES,hr[1],gl.UNSIGNED_INT,hr[0],n)});
  if(a2)gl.disable(gl.SAMPLE_ALPHA_TO_COVERAGE);u=this.pS.u;com(this.pS);gl.uniform1i(u.uAO,6);gl.uniform2f(u.uMid,c[0],c[2]);gl.uniform1i(u.uMat,1);gl.uniform1i(u.uScr,2);gl.uniform1f(u.uTime,time);gl.bindVertexArray(this.st.v);gl.drawElements(gl.TRIANGLES,this.st.n,gl.UNSIGNED_INT,0);if(this.pm){gl.bindVertexArray(this.pm.v);gl.drawElements(gl.TRIANGLES,this.pm.n,gl.UNSIGNED_INT,0)}
  for(const f of fs)if(f.frill&&f.frill.on){com(this.pFr);const u=this.pFr.u,q=f.frill,k=f.look.kc,m=f.look.pm[0];gl.uniform3f(u.uC,k[0],k[1],k[2]);gl.uniform3f(u.uT,k[3],k[4],k[5]);gl.uniform3f(u.uS,[.62,.8,.30,.36,.36,.16,.85,.9,.9,.6,.6,.3,.45,.14][m]||.62,[.2,0,.7,1.1,.7,1.4,0,0,0,.1,.1,1.2,.5,1.5][m]||0,q.ratio);gl.bindVertexArray(q.gl.v);gl.drawElements(gl.TRIANGLES,q.gl.n,gl.UNSIGNED_SHORT,0)}
  if(TH.length){com(this.pO);this.things(this.pO,TH)}
  u=this.pC.u;gl.useProgram(this.pC.p);gl.uniformMatrix4fv(u.uVP,false,VP);const d=V.norm([cam.t[0]-cam.e[0],0,cam.t[2]-cam.e[2]]);gl.uniform3f(u.uR,-d[2],0,d[0]);gl.uniform1f(u.uTime,time);gl.uniform1f(u.uHype,S.hype);gl.uniform1f(u.uFlash,this.flash);gl.uniform1i(u.uT,3);gl.bindVertexArray(this.cr.v);gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,4,this.cr.n);
  if(FX.L.length){const[d,n]=FX.data();gl.bindBuffer(gl.ARRAY_BUFFER,this.xv.b);gl.bufferSubData(gl.ARRAY_BUFFER,0,d.subarray(0,n*16));gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);gl.depthMask(false);gl.useProgram(this.pX.p);gl.uniformMatrix4fv(this.pX.u.uVP,false,VP);gl.uniform3fv(this.pX.u.uEye,cam.e);gl.uniform1f(this.pX.u.uFlash,this.flash);gl.bindVertexArray(this.xv.v);gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,4,n);gl.depthMask(true)}
  gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE);gl.depthMask(false);gl.useProgram(this.pB.p);gl.uniformMatrix4fv(this.pB.u.uVP,false,VP);gl.uniform1f(this.pB.u.uK,.062);gl.bindVertexArray(this.bm.v);gl.drawArrays(gl.TRIANGLES,0,this.bmN);gl.depthMask(true);gl.disable(gl.BLEND);
  gl.bindFramebuffer(gl.READ_FRAMEBUFFER,this.rt[0].f);gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER,this.rt[1].f);gl.blitFramebuffer(0,0,W,H,0,0,W,H,gl.COLOR_BUFFER_BIT,gl.NEAREST);gl.invalidateFramebuffer(gl.READ_FRAMEBUFFER,[gl.COLOR_ATTACHMENT0,gl.DEPTH_ATTACHMENT]);
  const[,a,b,q,cf]=this.rt,uS=[W/this.W,H/this.H],dof=S.dof||0;
  if(dof>0){const u=this.pCf.u,d=V.dist(cam.e,cam.t);gl.bindFramebuffer(gl.FRAMEBUFFER,cf.f);gl.viewport(0,0,cf.w,cf.h);gl.clearColor(1,1,1,1);gl.disable(gl.DEPTH_TEST);gl.clear(gl.COLOR_BUFFER_BIT);gl.useProgram(this.pCf.p);gl.uniformMatrix4fv(u.uVP,false,VP);gl.uniform2f(u.uR,d+1.1,d+4.5);gl.bindVertexArray(this.st.v);gl.drawElements(gl.TRIANGLES,6,gl.UNSIGNED_INT,0);for(const f of fs){gl.bindVertexArray(f.mesh.sv);gl.drawElements(gl.TRIANGLES,f.mesh.ln,gl.UNSIGNED_INT,0)}}
  gl.disable(gl.DEPTH_TEST);gl.bindVertexArray(this.vao0);const pass=(P,src,dst,fn)=>{gl.bindFramebuffer(gl.FRAMEBUFFER,dst?dst.f:null);gl.viewport(0,0,dst?dst.w:this.W,dst?dst.h:this.H);gl.useProgram(P.p);T(0,src.t);gl.uniform1i(P.u.uT,0);fn&&fn(P.u);gl.drawArrays(gl.TRIANGLES,0,3)};
  pass(this.pBr,a,b,u=>gl.uniform2f(u.uS,...uS));for(const k of[1,2.4,4.2]){pass(this.pBl,b,q,u=>gl.uniform2f(u.uD,k/b.w,0));pass(this.pBl,q,b,u=>gl.uniform2f(u.uD,0,k/b.h))}
  T(1,b.t);T(3,cf.t);pass(this.pP,a,null,u=>{gl.uniform1i(u.uG,1);gl.uniform1i(u.uC,3);gl.uniform2f(u.uS,...uS);gl.uniform2f(u.uPx,1/this.W,1/this.H);gl.uniform1f(u.uFx,1);gl.uniform1f(u.uShp,sc<.97?.55:.18);gl.uniform1f(u.uDof,dof);gl.uniform1f(u.uTime,time%10);gl.uniform1f(u.uHurt,S.hurt||0);gl.uniform1f(u.uDim,S.dim||0)})}
}
