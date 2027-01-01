import {clamp,easeInOutCubic,easeOutCubic,easeOutBack,smoothstep,pulse} from './ease.js';

const tau=Math.PI*2;

export const TANDA1_ANIMS=[
 {id:'quieta',label:'Quieta',duration:0,loop:true},
 {id:'hablar',label:'Hablar',duration:0,loop:true},
 {id:'pintar',label:'Pintar',duration:4.2,loop:true},
 {id:'saludar',label:'Saludar',duration:2.6,loop:false},
 {id:'celebrar',label:'Celebrar regalo',duration:3.2,loop:false},
 {id:'dormir',label:'Dormir',duration:2.4,loop:false,hold:true},
 {id:'despertar',label:'Despertar',duration:2.3,loop:false}
];

function basePose(t,mood,dx,dy){
 const breath=Math.sin(t*mood.breath);
 const weight=Math.sin(t*.72);
 return {
  phase:'Acción',
  pelvisX:.028*weight,
  squat:.008*(1-breath),
  airY:0,
  pelvisRx:0,
  pelvisRz:-.014*weight,
  torsoRx:.012*breath,
  torsoRz:mood.sway*Math.sin(t*1.55)-mood.lean+.012*weight,
  turnY:.065,
  headRx:-.105-dy*.14-.018*breath,
  headRy:dx*.25+.045*Math.sin(t*1.15),
  headRz:.04*Math.sin(t*1.75)-.018*weight,
  leftRz:-.46+.042*breath-.03*weight,
  leftRx:-.31+.03*Math.sin(t*1.3),
  tipLocal:[1.12+.07*Math.sin(1.6*t),.97+.055*breath,.47],
  eyeOpen:mood.eyeOpen,
  eyeSquint:0,
  browY:.153,
  browRzL:-.06-.12*mood.lean,
  browRzR:.055+.12*mood.lean,
  mouthSx:1,
  mouthSy:.84,
  earPerk:0,
  tailWag:.10*Math.sin(t*1.9)
 };
}

export function evaluateTanda1(name,t,age,opts={}){
 const mood=opts.mood||{breath:2.1,sway:.019,bob:.012,eyeOpen:1,lean:0};
 const dx=opts.dx||0,dy=opts.dy||0;
 const out=basePose(t,mood,dx,dy);

 if(name==='quieta'){
  out.phase='Reposo vivo';
  return out;
 }

 if(name==='hablar'){
  const prep=smoothstep(0,.22,age);
  const energy=opts.speaking?opts.energy:(.42+.32*Math.sin(t*11)+.18*Math.sin(t*19));
  const width=opts.speaking?opts.width:(.45+.3*Math.cos(t*7));
  const beat=Math.sin(t*6.4);
  const gesture=Math.sin(t*3.8);
  out.phase=age<.25?'Preparación':'Acción';
  out.pelvisX+=.02*Math.sin(t*1.8)*prep;
  out.pelvisRx=.032*prep;
  out.torsoRx+=.025*energy;
  out.torsoRz+=.025*gesture*prep;
  out.turnY=.075;
  out.headRx+=.08*energy+.04*beat*prep;
  out.headRy+=.08*Math.sin(t*2.1)*prep;
  out.headRz+=.05*gesture*prep;
  out.leftRz=-.48+.08*gesture*prep;
  out.leftRx=-.38-.10*energy*prep;
  out.tipLocal=[
   1.06+.12*gesture*prep,
   1.02+.14*energy+.06*beat*prep,
   .56+.06*Math.sin(t*4.5)
  ];
  out.browY=.158+.028*energy;
  out.browRzL=-.04+.03*energy;
  out.browRzR=.04-.03*energy;
  out.mouthSx=1+.20*width;
  out.mouthSy=.82+1.65*Math.max(0,energy);
  out.earPerk=.08*energy;
  out.tailWag+=.08*Math.sin(t*3.2);
  return out;
 }

 if(name==='pintar'){
  const p=opts.progress!=null?clamp(opts.progress):clamp((age%4.2)/4.2);
  const inPrep=smoothstep(0,.16,p);
  const inAction=smoothstep(.12,.22,p)*(1-smoothstep(.82,.95,p));
  const settle=smoothstep(.82,1,p);
  out.phase=p<.16?'Preparación':p<.84?'Acción':'Remate';

  const turn=inPrep*(1-settle);
  out.turnY=.065+.185*turn;
  out.pelvisX=.028+.08*turn;
  out.squat=.035*inPrep*(1-settle);
  out.pelvisRx=.04*inAction;
  out.torsoRz=-.035*turn+.028*Math.sin(t*4.2)*inAction;
  out.leftRz=-.46-.06*turn;

  // Focused painterly brush arcs if loop.js isn't providing live canvas coordinates
  const strokePass=clamp((p-.14)/.68);
  const sweep=Math.sin(strokePass*tau*3.5);
  const lift=Math.max(0,Math.sin(strokePass*Math.PI*7));
  const paintX=1.22+.24*sweep;
  const paintY=1.42-.58*strokePass+.08*Math.cos(strokePass*tau*5);
  const paintZ=.42-.14*(1-lift);
  out.tipLocal=[
   1.12+(paintX-1.12)*inAction,
   .97+(paintY-.97)*inAction,
   .47+(paintZ-.47)*inAction
  ];
  out.headRy=.22*turn+.10*sweep*inAction;
  out.headRx=.06*turn+.12*strokePass*inAction-.05*pulse(p,.84,.96);
  out.headRz=.04*Math.sin(t*2.4)*inAction;
  out.browY=.146;
  out.browRzL=-.11*turn;
  out.browRzR=.11*turn;
  out.eyeSquint=.08*inAction;
  out.tailWag=.14*Math.sin(t*2.6);
  return out;
 }

 if(name==='saludar'){
  const p=clamp(age/2.6);
  const prep=pulse(p,0,.22);
  const raise=smoothstep(.12,.30,p)*(1-smoothstep(.74,.96,p));
  const waveWin=smoothstep(.24,.34,p)*(1-smoothstep(.72,.82,p));
  const settle=smoothstep(.76,1,p);
  const waveArm=Math.sin((p-.24)*Math.PI*7.5)*waveWin;
  out.phase=p<.20?'Preparación':p<.76?'Acción':'Remate';

  out.squat=.085*prep+.03*pulse(p,.76,.94);
  out.pelvisX=-.065*raise+.02*prep;
  out.pelvisRz=.05*raise-.02*prep;
  out.turnY=.065-.03*raise;
  out.torsoRz=-.045*raise+.03*waveArm;
  out.leftRz=-.48-.12*raise;
  out.leftRx=-.31+.08*raise;

  // Raise brush cleanly clear of head/ears and wave smoothly
  out.tipLocal=[
   1.12+.30*raise+.26*waveArm,
   .97-.08*prep+.92*raise+.08*Math.abs(waveArm),
   .47+.18*raise
  ];
  out.headRx=-.10+.06*prep-.06*raise;
  out.headRy=-.08*raise;
  out.headRz=-.12*raise+.05*waveArm;
  out.eyeSquint=.34*raise;
  out.browY=.153+.032*raise;
  out.browRzL=.04*raise;
  out.browRzR=-.04*raise;
  out.mouthSx=1+.18*raise;
  out.mouthSy=1.08+.48*raise;
  out.earPerk=.14*raise-.06*prep;
  out.tailWag=.20*Math.sin(t*5.5)*raise+.10*Math.sin(t*1.9)*(1-settle);
  return out;
 }

 if(name==='celebrar'){
  const p=clamp(age/3.2);
  const prep=pulse(p,0,.22);
  const airT=clamp((p-.18)/.46,0,1);
  const jump=p>.18 && p<.64?Math.sin(Math.PI*airT):0;
  const land=pulse(p,.62,.86);
  const joy=smoothstep(.15,.30,p)*(1-smoothstep(.76,.98,p));
  const flourish=Math.sin((p-.22)*Math.PI*5)*joy;
  out.phase=p<.18?'Preparación':p<.68?'Acción':'Remate';

  out.squat=.18*prep+.14*land;
  out.airY=.36*jump;
  out.pelvisRx=.08*prep-.04*jump+.06*land;
  out.pelvisRz=-.04*flourish;
  out.torsoRz=.06*flourish;
  out.turnY=.065-.05*joy;
  out.leftRz=-.48-1.45*joy+.18*prep+.18*flourish;
  out.leftRx=-.31-.52*joy;
  out.tipLocal=[
   1.12+.22*joy+.28*flourish,
   .97-.14*prep+1.05*joy+.14*Math.abs(flourish),
   .47+.22*joy
  ];
  out.headRx=-.12+.14*prep-.18*jump+.08*land;
  out.headRy=.08*flourish;
  out.headRz=.09*flourish;
  out.eyeOpen=mood.eyeOpen+.16*joy;
  out.browY=.153+.045*joy;
  out.browRzL=.06*joy;
  out.browRzR=-.06*joy;
  out.mouthSx=1+.14*joy;
  out.mouthSy=1.0+.82*joy;
  out.earPerk=.22*joy-.14*prep;
  out.tailWag=.32*Math.sin(t*8)*joy;
  return out;
 }

 if(name==='dormir'){
  const p=clamp(age/2.4);
  const settle=easeInOutCubic(smoothstep(.18,.95,p));
  const yawn=pulse(p,.08,.44);
  const breatheSlow=Math.sin(t*1.25);
  out.phase=p<.32?'Preparación (bostezo)':'Dormida';

  out.squat=.095*settle+.012*breatheSlow*settle;
  out.pelvisRx=.07*settle;
  out.torsoRx=.06*settle+.018*breatheSlow*settle;
  out.torsoRz=.025*settle;
  out.turnY=.065-.04*settle;
  out.leftRz=-.48+.08*settle;
  out.leftRx=-.31+.16*settle;
  out.tipLocal=[
   1.12-.14*settle,
   .97-.36*settle+.02*breatheSlow,
   .47+.05*settle
  ];
  out.headRx=-.08-.14*yawn+.42*settle+.035*breatheSlow*settle;
  out.headRy=.06*settle;
  out.headRz=.08*settle+.02*breatheSlow*settle;
  out.eyeOpen=Math.max(.055,mood.eyeOpen*(1-smoothstep(.14,.62,p)));
  out.browY=.153-.022*settle+.02*yawn;
  out.browRzL=-.08+.12*settle;
  out.browRzR=.08-.12*settle;
  out.mouthSx=1-.15*yawn-.12*settle;
  out.mouthSy=.82+1.25*yawn-.18*settle;
  out.earPerk=-.26*settle;
  out.tailWag=.035*Math.sin(t*.9);
  return out;
 }

 if(name==='despertar'){
  const p=clamp(age/2.3);
  const fromSleep=1-smoothstep(.08,.36,p);
  const startle=pulse(p,.18,.52);
  const shake=Math.sin((p-.34)*Math.PI*6)*smoothstep(.34,.44,p)*(1-smoothstep(.68,.78,p));
  const stretch=pulse(p,.52,.88);
  out.phase=p<.22?'Preparación':p<.72?'Acción':'Remate';

  out.squat=.095*fromSleep+.07*pulse(p,.16,.34);
  out.pelvisRx=.055*fromSleep-.04*stretch;
  out.torsoRx=.05*fromSleep-.04*stretch;
  out.torsoRz=.03*shake;
  out.leftRz=-.48+.08*fromSleep-.32*stretch;
  out.tipLocal=[
   1.12-.14*fromSleep+.18*stretch,
   .97-.36*fromSleep+.38*stretch,
   .47+.06*startle
  ];
  out.headRx=-.08+.42*fromSleep-.14*startle-.06*stretch;
  out.headRy=.22*shake;
  out.headRz=.10*shake;
  out.eyeOpen=Math.max(.055,mood.eyeOpen*(1-fromSleep)+.16*startle);
  out.browY=.153-.02*fromSleep+.04*startle+.02*stretch;
  out.browRzL=-.06+.08*startle;
  out.browRzR=.06-.08*startle;
  out.mouthSy=.84+.45*startle+.35*stretch;
  out.earPerk=-.24*fromSleep+.22*startle;
  out.tailWag=.14*Math.sin(t*4)*stretch;
  return out;
 }

 return out;
}
