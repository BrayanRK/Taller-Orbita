export function clamp(v,a=0,b=1){return v<a?a:v>b?b:v;}
export function lerp(a,b,t){return a+(b-a)*t;}
export function invLerp(a,b,v){return a===b?0:clamp((v-a)/(b-a));}
export function smoothstep(a,b,v){const t=invLerp(a,b,v);return t*t*(3-2*t);}
export function easeInOutCubic(t){t=clamp(t);return t<.5?4*t*t*t:1-Math.pow(-2*t+2,3)/2;}
export function easeOutCubic(t){t=clamp(t);return 1-Math.pow(1-t,3);}
export function easeInCubic(t){t=clamp(t);return t*t*t;}
export function easeOutBack(t){t=clamp(t);const c=1.70158;return 1+(c+1)*Math.pow(t-1,3)+c*Math.pow(t-1,2);}
export function easeOutElastic(t){t=clamp(t);if(t===0||t===1)return t;return Math.pow(2,-10*t)*Math.sin((t*10-.75)*(2*Math.PI)/3)+1;}
export function damp(current,target,lambda,dt){return lerp(current,target,1-Math.exp(-lambda*dt));}
export function spring(current,target,vel,stiffness,damping,dt){
 const disp=current-target;
 const acc=-stiffness*disp-damping*vel;
 vel+=acc*dt;
 current+=vel*dt;
 return [current,vel];
}
export function envelope(p,inEnd,holdEnd,outStart){
 if(p<=0)return 0;
 if(p<inEnd)return easeOutCubic(p/inEnd);
 if(p<holdEnd)return 1;
 if(p<outStart){
  const t=(p-holdEnd)/(outStart-holdEnd);
  return 1-.08*Math.sin(t*Math.PI);
 }
 if(p<1){
  const t=(p-outStart)/(1-outStart);
  return 1-easeInOutCubic(t);
 }
 return 0;
}
export function pulse(p,start,end){
 if(p<start||p>end)return 0;
 const t=(p-start)/(end-start);
 return Math.sin(Math.PI*t);
}
export function anticipate(p,start,peak,end,overshoot=.18){
 if(p<start||p>end)return 0;
 const t=(p-start)/(end-start);
 const mid=(peak-start)/(end-start);
 if(t<mid){
  const k=t/mid;
  return easeOutCubic(k)*(1+overshoot)-overshoot*easeInCubic(k);
 }
 const k=(t-mid)/(1-mid);
 return (1+overshoot)*(1-easeInOutCubic(k));
}
