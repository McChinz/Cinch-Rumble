shader_type spatial;
render_mode cull_disabled, ambient_light_disabled;
uniform sampler2D mat_tex:filter_linear_mipmap_anisotropic,repeat_disable;uniform sampler2D screen_tex:filter_linear_mipmap,repeat_disable;uniform vec4 uOcc[24];
varying vec3 v_pos;varying vec3 v_nrm;varying vec3 v_col;varying vec3 v_uv;varying float v_ring;
void vertex(){v_pos=VERTEX;v_nrm=NORMAL;v_col=CUSTOM0.xyz;v_uv=CUSTOM1.xyz;}
float occl(vec3 p,vec3 n){float o=1.0;for(int i=0;i<24;i++){vec3 d=uOcc[i].xyz-p;float l2=dot(d,d);float r=uOcc[i].w;if(l2>1.4)continue;float c=dot(n,d)/sqrt(l2);o*=1.0-clamp(c*0.6+0.4,0.0,1.0)*clamp(r*r/l2,0.0,1.0)*0.8;}return o;}
vec3 amb(vec3 n){return mix(vec3(0.27,0.17,0.33),vec3(0.40,0.36,0.50),n.y*0.5+0.5);}
vec3 halo(vec3 n,vec3 v){vec3 b=normalize(vec3(-v.x,0.55,-v.z)+vec3(v.z,0.0,-v.x)*0.45);vec3 c=normalize(vec3(-v.x,0.25,-v.z)-vec3(v.z,0.0,-v.x)*0.8);float e=pow(clamp(1.0-dot(n,v),0.0,1.0),2.2);return (vec3(1.05,0.92,1.25)*max(dot(n,b),0.0)+vec3(0.85,0.35,0.95)*0.55*max(dot(n,c),0.0))*e;}
void fragment(){
 float t=v_uv.z;vec3 eye=CAMERA_POSITION_WORLD;
 // hide the ropes and posts on the camera's side of the ring
 if(t>3.5){vec2 e=eye.xz*sign(v_pos.xz);vec2 q=abs(v_pos.xz);if((q.x>2.93&&e.x>2.5)||(q.y>2.93&&e.y>2.5)||length(eye-v_pos)<1.2)discard;}
 vec3 n=normalize(v_nrm);vec3 v=normalize(eye-v_pos);vec3 al=v_col;float ro=0.6;float sp=0.04;vec3 em=vec3(0.0);float mt=(t>0.5&&t<1.5)?1.0:0.0;
 if(mt>0.5){al=texture(mat_tex,v_uv.xy).rgb;al*=al;}
 if(t>1.5&&t<2.5)em=v_col*1.6;
 if(t>2.5&&t<3.5){vec3 s=texture(screen_tex,v_uv.xy).rgb;em=s*s*1.1;al=vec3(0.0);}
 if(t>3.5){ro=0.3;sp=0.3;if(v_uv.x>0.001){float tw=v_uv.x*105.0+v_uv.y;al*=0.55+0.45*smoothstep(-0.9,0.5,sin(tw));vec3 ax=abs(v_pos.x)>abs(v_pos.z)?vec3(0.0,0.0,1.0):vec3(1.0,0.0,0.0);n=normalize(n+ax*cos(tw)*0.55);}}
 float d=length(v_pos.xz);bool ring=d<7.0;float ao=(ring&&v_pos.y<0.4)?occl(v_pos,n):1.0;float spot=ring?smoothstep(8.5,3.0,d):0.0;
 vec3 col=al*amb(n)*ao*(ring?1.0:0.4);vec3 L1=normalize(vec3(-0.9,0.35,-0.6));vec3 L2=normalize(vec3(0.9,0.3,-0.5));
 col+=al*(vec3(0.35,0.55,1.0)*max(dot(n,L1),0.0)+vec3(0.9,0.4,0.8)*max(dot(n,L2),0.0))*0.18;if(t>3.5)col+=halo(n,v)*0.45;col+=em;
 float f=smoothstep(9.0,26.0,length(eye-v_pos))*0.8*(1.0-min(1.0,length(em)));
 EMISSION=mix(col,vec3(0.030,0.018,0.046),f);v_ring=spot*(1.0-f)*mix(1.0,1.27,mt);
 ALBEDO=al;ROUGHNESS=ro;SPECULAR=sp;NORMAL=normalize((VIEW_MATRIX*vec4(n,0.0)).xyz);
}
void light(){DIFFUSE_LIGHT+=max(dot(NORMAL,LIGHT),0.0)*ATTENUATION*LIGHT_COLOR/PI*v_ring;}
