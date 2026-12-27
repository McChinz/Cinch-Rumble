shader_type spatial;
render_mode unshaded, blend_add, cull_disabled, depth_draw_never, shadows_disabled;
varying vec2 u;
void vertex(){u=CUSTOM0.xy;}
void fragment(){vec3 c;if(u.x>5.0){vec2 q=vec2(u.x-10.0,u.y);float d=length(q);c=vec3(0.95,0.86,1.15)*(exp(-d*d*26.0)*2.6+exp(-d*d*5.0)*0.34*(1.0-smoothstep(0.7,1.0,d)));}
 else c=vec3(0.92,0.78,1.15)*pow(clamp(1.0-abs(u.x*2.0-1.0),0.0,1.0),2.0)*pow(clamp(1.0-u.y,0.0,1.0),1.6)*0.062;ALBEDO=c;ALPHA=1.0;}
