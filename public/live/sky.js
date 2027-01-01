import * as T from '/three.js';

// A single background plane keeps the aurora independent of scene geometry.
export function buildSky(scene){
 const uniforms={time:{value:0},base:{value:new T.Color('#44354b')},accent:{value:new T.Color('#e6aa53')},mode:{value:2},pulse:{value:0},shift:{value:0}};
 const material=new T.ShaderMaterial({uniforms,depthWrite:false,depthTest:false,
 vertexShader:'varying vec2 v; void main(){v=uv; gl_Position=vec4(position.xy,0.999,1.);}',
 fragmentShader:`varying vec2 v; uniform float time,mode,pulse,shift;uniform vec3 base,accent;
 float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
 void main(){
 vec3 orbitTint=vec3(.04+.03*sin(shift),.025+.02*cos(shift*.7),.06+.03*sin(shift*.5));
 vec3 deep=base*.14+orbitTint*.6;
 vec3 horizon=base*.82+orbitTint;
 vec3 col=mix(deep,horizon,smoothstep(0.,1.,v.y));
 float nebula=exp(-4.5*length((v-vec2(.52,.52))*vec2(1.,1.35)));
 col+=mix(base,vec3(.22+.08*sin(shift),.16,.36+.08*cos(shift)),.45)*.24*nebula;
 if(mode>.5){
  vec2 p=v*vec2(42.,67.);vec2 cell=floor(p);float seed=hash(cell);
  float star=1.-smoothstep(.010,.065,length(fract(p)-vec2(.18+.64*seed,.18+.64*hash(cell+7.))));
  col+=vec3(.92,.86,.74)*star*step(.80,seed)*(.55+.40*sin(time*1.3+seed*23.));
  float cycle=fract(time*.085);
  if(cycle<.22){
   float t=cycle/.22;
   vec2 head=vec2(1.05-t*1.2,.88-t*.28);
   vec2 dir=normalize(vec2(-1.2,-.28));
   vec2 rel=v-head;
   float proj=dot(rel,-dir);
   float dist=length(rel-clamp(proj,0.,.18)*(-dir));
   float trail=smoothstep(.012,.0,dist)*(1.-proj/.18)*smoothstep(0.,.03,t)*smoothstep(1.,.65,t);
   col+=mix(accent,vec3(1.,.96,.88),.7)*trail*.6;
  }
 }
 if(mode>1.5){
  float ridge=.64+.09*sin(v.x*4.+time*.13)+.07*sin(v.x*7.-time*.09);
  float band=exp(-6.5*abs(v.y-ridge))*smoothstep(.12,1.,v.x);
  vec3 tint=mix(accent,vec3(.28+.12*sin(shift),.72,.70),.4);
  col+=tint*(.20+.22*pulse)*band+vec3(.05,.15,.16)*exp(-17.*abs(v.y-ridge+.09));
 }
 gl_FragColor=vec4(col,1.);
 #include <colorspace_fragment>
 }`});
 const sky=new T.Mesh(new T.PlaneGeometry(2,2),material);
 sky.frustumCulled=false;sky.renderOrder=-100;scene.add(sky);
 let speed=1,last=0,glow=0;
 return {
  apply(s){uniforms.base.value.set(s.background);uniforms.accent.value.set(s.accent);uniforms.mode.value=['gradiente','estrellas','aurora'].indexOf(s.sky);speed=s.motion/100;},
  pulse(){glow=1;},
  tick(t){const dt=Math.min(.1,Math.max(0,t-last));uniforms.time.value+=dt*speed;uniforms.shift.value+=dt*.035*speed;glow=Math.max(0,glow-dt*.45);uniforms.pulse.value=glow;last=t;}
 };
}
