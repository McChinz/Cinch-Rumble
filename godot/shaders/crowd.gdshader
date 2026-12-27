shader_type spatial;
render_mode unshaded, cull_disabled, shadows_disabled;
uniform sampler2D atlas:filter_linear_mipmap,repeat_disable;uniform float hype=0.3;
varying vec3 v_c;varying float v_f;varying vec2 v_u;
void vertex(){vec4 I=INSTANCE_CUSTOM;vec4 K=COLOR;vec3 o=MODEL_MATRIX[3].xyz;float w=I.x;
 float b=max(0.0,sin(TIME*(3.0+w*4.0)+w*60.0))*(0.02+0.16*hype*step(0.35,fract(w*7.0)));vec3 to=CAMERA_POSITION_WORLD-o;vec3 r=normalize(vec3(to.z,0.0,-to.x));
 vec2 q=UV;vec3 p=o+r*(q.x-0.5)*0.85+vec3(0.0,q.y*1.25+b,0.0);float up=step(0.62,fract(w*13.0)+hype*0.3)*step(0.25,hype);
 v_u=vec2((q.x+floor(I.y*4.0))/4.0,(1.0-q.y)*0.5+up*0.5);v_c=K.rgb;v_f=length(o.xz);VERTEX=(inverse(MODEL_MATRIX)*vec4(p,1.0)).xyz;}
void fragment(){vec4 t=texture(atlas,v_u);if(t.a<0.45)discard;vec3 c=mix(v_c,vec3(0.5,0.34,0.26),t.r)*(0.35+t.g*0.9);float f=smoothstep(17.0,7.0,v_f);float l=dot(c,vec3(0.33));c=mix(vec3(l),c,0.22);
 float top=smoothstep(0.35,0.0,fract(v_u.y*2.0));ALBEDO=c*vec3(0.95,0.78,1.2)*(0.018+0.075*f)+vec3(0.20,0.12,0.30)*top*l*(0.25+0.5*f);}
