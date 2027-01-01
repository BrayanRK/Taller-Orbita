import {clamp,easeInOutCubic,easeOutCubic,pulse,envelope,smoothstep,damp} from './core/ease.js';

const defaultRoutines={
 salto:[],pincel:[],flotar:[],mirar:[],puerta:[],radio:[],escondite:[],borrar:[],camara:[],siesta:[]
};
const wave=Math.sin;
const pi=Math.PI;

const MOOD_SPEED={eufórico:.82,esperanzado:.96,aburrido:1.12,harto:1.22};
const MOOD_AMP={eufórico:1.12,esperanzado:1.0,aburrido:.88,harto:.82};

function shuffle(list){
 const a=[...list];
 for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]];}
 return a;
}

// Speech milestones follow chat activity independently of the pauses between gestures.
export function idleDirector(group,voice,hooks={},clock=()=>performance.now()/1000){
 let fallbackLines=defaultRoutines;
 let lines=defaultRoutines;
 let sceneRoutines={};
 let sceneId='taller';
 let mood='esperanzado';

 fetch('/idle-lines.json').then(r=>r.ok?r.json():null).then(data=>{
  if(data){
   fallbackLines=data;
   if(sceneId==='taller' && lines===defaultRoutines)lines=data;
  }
 }).catch(()=>{});

 let quietSince=clock(),started=0,current='',previous='',bag=[],spoke=false,forced=false,marks=new Set();
 let lastChat=quietSince,milestone=0,nextPause=pickPause(),silentTurn=false,afkReq=0;
 const variantBags=new Map(),lastVariant=new Map();

 function pickPause(min=15,max=40){
  return min+Math.random()*(max-min);
 }

 // Smooth blend state.
 let blend=null;
 const pose={gx:0,gy:0,gz:0,grx:0,gry:0,grz:0,gs:1,hx:0,hy:0,hz:0,tx:0,ty:0,tz:0};

 function capturePose(out){
  out.gx=group.position.x;out.gy=group.position.y;out.gz=group.position.z;
  out.grx=group.rotation.x;out.gry=group.rotation.y;out.grz=group.rotation.z;
  out.gs=group.scale.x;
  if(hooks.head){out.hx=hooks.head.rotation.x;out.hy=hooks.head.rotation.y;out.hz=hooks.head.rotation.z;}
  else{out.hx=out.hy=out.hz=0;}
  out.tx=out.ty=out.tz=0;
 }

 function applyPose(a,b,k){
  group.position.set(a.gx+(b.gx-a.gx)*k,a.gy+(b.gy-a.gy)*k,a.gz+(b.gz-a.gz)*k);
  group.rotation.set(a.grx+(b.grx-a.grx)*k,a.gry+(b.gry-a.gry)*k,a.grz+(b.grz-a.grz)*k);
  const s=a.gs+(b.gs-a.gs)*k;group.scale.setScalar(s);
  if(hooks.head){
   hooks.head.rotation.set(a.hx+(b.hx-a.hx)*k,a.hy+(b.hy-a.hy)*k,a.hz+(b.hz-a.hz)*k);
  }
 }

 function resetPoseTargets(){
  pose.gx=pose.gy=pose.gz=0;pose.grx=pose.gry=pose.grz=0;pose.gs=1;
  pose.hx=pose.hy=pose.hz=0;pose.tx=pose.ty=pose.tz=0;
 }

 function setScene({id='taller',routines={},lines:sceneLines}={}){
  interrupt(true);
  sceneId=id;
  sceneRoutines=routines||{};
  lines=sceneLines && Object.keys(sceneLines).length?sceneLines:fallbackLines;
  bag=[];
  previous='';
  variantBags.clear();
  lastVariant.clear();
 }

 function setMood(next){
  if(next && Object.hasOwn(MOOD_SPEED,next))mood=next;
 }

 function finishRoutine(){
  const from={};
  capturePose(from);
  blend={from,to:{gx:0,gy:0,gz:0,grx:0,gry:0,grz:0,gs:1,hx:0,hy:0,hz:0,tx:0,ty:0,tz:0},start:clock(),dur:.32,kind:'end'};
  quietSince=clock();
  nextPause=pickPause(15,40);
  spoke=false;forced=false;silentTurn=false;current='';marks.clear();
  if(hooks.onIdleEnd)hooks.onIdleEnd();
 }

 function interrupt(hard=false){
  const wasSleeping=current==='siesta';
  afkReq++;
  quietSince=clock();
  nextPause=pickPause(15,40);
  if(current && !wasSleeping){
   const from={};
   capturePose(from);
   blend={from,to:{gx:0,gy:0,gz:0,grx:0,gry:0,grz:0,gs:1,hx:0,hy:0,hz:0,tx:0,ty:0,tz:0},start:clock(),dur:hard?.18:.26,kind:'interrupt'};
  }
  if(spoke){voice.pause();if(hooks.onCaption)hooks.onCaption('');}
  spoke=false;forced=false;silentTurn=false;current='';marks.clear();
  if(hard && !wasSleeping){
   group.position.set(0,0,0);group.rotation.set(0,0,0);group.scale.setScalar(1);
   if(hooks.head)hooks.head.rotation.set(0,0,0);
   blend=null;
  }
  if(wasSleeping && hooks.onWake)hooks.onWake();
  if(hooks.onIdleEnd)hooks.onIdleEnd();
 }

 function activity(){
  interrupt();
  lastChat=quietSince;milestone=0;
 }
 function pickRoutine(){
  if(!bag.length){
   bag=shuffle(['pincel','mirar','cola','cubo','baila',...(milestone>=2?['publico']:[])]);
   if(bag.at(-1)===previous)bag.reverse();
  }
  return bag.pop();
 }

 function pickVariant(routine){
  const list=lines[routine]||fallbackLines[routine]||[];
  const count=Math.max(1,list.length);
  let vbag=variantBags.get(routine);
  if(!vbag || !vbag.length){
   const indices=Array.from({length:count},(_,i)=>i);
   vbag=shuffle(indices);
   if(count>1 && vbag.at(-1)===lastVariant.get(routine))[vbag[0],vbag[vbag.length-1]]=[vbag.at(-1),vbag[0]];
   variantBags.set(routine,vbag);
  }
  const idx=vbag.pop();
  lastVariant.set(routine,idx);
  return {idx,text:list[idx]||''};
 }

 function playRecordedBackup(routine,overrideIdx,overrideText){
  const picked=pickVariant(routine);
  const idx=Number.isInteger(overrideIdx)?overrideIdx:picked.idx;
  const text=overrideText||picked.text;
  const rate=(settingsRef?.voiceSpeed??120)/100;
  if(text && canSpeakRef && settingsRef?.idleMode==='voz' && (voice.paused || voice.ended)){
   const list=lines[routine]||fallbackLines[routine]||[];
   const hasVariants=list.length>0;
   const prefix=sceneId==='taller'?'fox-':sceneId+'-';
   voice.src='/idle/'+prefix+routine+(hasVariants?'-'+idx:'')+'.ogg';
   voice.defaultPlaybackRate=rate;voice.playbackRate=rate;voice.preservesPitch=true;
   spoke=true;
   if(hooks.onSpeak)hooks.onSpeak(voice,text);
   if(hooks.onCaption && text)hooks.onCaption(text,Math.max(5.5,7.2/rate));
   voice.play().catch(err=>{
    spoke=false;
    if(err?.name==='NotAllowedError' && hooks.onAudioBlocked)hooks.onAudioBlocked();
   });
  }else if(hooks.onCaption && text){
   hooks.onCaption(text,5.8);
  }
 }

 async function requestLiveAfkSpeech(routine,silence){
  const token=++afkReq;
  try{
   const res=await fetch('/idle/next',{
    method:'POST',
    headers:{'content-type':'application/json'},
    body:JSON.stringify({activity:routine||'en el taller',silenceSeconds:Math.round(silence),milestone})
   });
   if(!res.ok)throw Error('HTTP '+res.status);
   const data=await res.json();
   if(token!==afkReq || !current)return;
   if(data.evento && typeof sceneRoutines[data.evento]==='function'){
    current=data.evento;
    previous=data.evento;
    started=clock();
   }
   const rate=(settingsRef?.voiceSpeed??120)/100;
   if(data.audio && canSpeakRef && settingsRef?.idleMode==='voz' && (voice.paused || voice.ended)){
    voice.src='data:audio/ogg;base64,'+data.audio;
    voice.defaultPlaybackRate=rate;voice.playbackRate=rate;voice.preservesPitch=true;
    spoke=true;
    if(hooks.onSpeak)hooks.onSpeak(voice,data.texto);
    if(hooks.onCaption && data.texto)hooks.onCaption(data.texto,Math.max(6,data.texto.length*.068/rate+2.5));
    voice.play().catch(err=>{
     spoke=false;
     if(err?.name==='NotAllowedError' && hooks.onAudioBlocked)hooks.onAudioBlocked();
    });
   }else if(data.source==='fallback' && data.fallbackRoutine && canSpeakRef && settingsRef?.idleMode==='voz'){
    playRecordedBackup(data.fallbackRoutine,data.fallbackIdx,data.texto);
   }else if(hooks.onCaption && data.texto){
    hooks.onCaption(data.texto,6.4);
   }
  }catch{
   if(token===afkReq && current)playRecordedBackup(routine);
  }
 }

 function playRoutineVoice(routine,forceRecorded=false,silence=0){
  if(forceRecorded){
   playRecordedBackup(routine);
   return;
  }
  void requestLiveAfkSpeech(routine,silence);
 }

 let canSpeakRef=true,settingsRef=null;
 function trigger(routine,withVoice=false){
  if(!Object.hasOwn(lines,routine) && !Object.hasOwn(sceneRoutines,routine) && !Object.hasOwn(defaultRoutines,routine))return false;
  interrupt(true);
  current=previous=routine;started=clock();forced=true;marks.clear();
  if(withVoice)playRoutineVoice(routine,false,0);
  return true;
 }

 function once(id,cond,fn){if(cond && !marks.has(id)){marks.add(id);fn();}}

 function tick(settings,busy,canSpeak,tip,viewHeight,rig){
  canSpeakRef=canSpeak;settingsRef=settings;
  const now=clock();

  // Apply blend back to base pose.
  if(blend && !current){
   const t=clamp((now-blend.start)/blend.dur,0,1);
   const k=easeOutCubic(t);
   applyPose(blend.from,blend.to,k);
   if(t>=1)blend=null;
  }

  if(!settings || (!forced && (settings.idleMode==='off' || busy))){
   if(current)interrupt();
   else if(!blend){group.position.set(0,0,0);group.rotation.set(0,0,0);group.scale.setScalar(1);if(hooks.head)hooks.head.rotation.set(0,0,0);}
   return;
  }
  const silence=now-lastChat;
  const due=silence>=180?3:silence>=60?2:silence>=30?1:0;
  if(!forced && due>milestone){
   interrupt(true);
   milestone=due;
   current=['','publico','reto','siesta'][due];
   silentTurn=false;
  }else if(!current){
   const minPause=settings.idleSeconds>40?Math.max(nextPause,settings.idleSeconds):nextPause;
   if(now-quietSince<minPause)return;
   // Deliberate quiet gestures (~28% silent turns) so Fox does not talk nonstop.
   silentTurn=milestone<3 && Math.random()<.28;
   current=milestone===3?'siesta':pickRoutine();
  }else if(current==='siesta' && !forced){
   once('sleep',true,()=>{hooks.onSleep?.();});
  }
  once('start',true,()=>{
   previous=current;started=now;blend=null;
   if(!forced && !silentTurn)playRoutineVoice(current,false,silence);
   if(current==='baila' && settings.music!=='silencio' && canSpeak)hooks.onDance?.();
  });
  if(spoke && settings.idleMode!=='voz'){voice.pause();spoke=false;}
  const moodMul=MOOD_SPEED[mood]||1;
  const amp=MOOD_AMP[mood]||1;
  const sleeping=current==='siesta' && !forced;
  const dur=current==='baila'?13.7:(forced?5.4:6.8)*moodMul;
  const p=clamp((now-started)/dur,0,sleeping?.55:1);
  const head=hooks.head;

  resetPoseTargets();
  const baseTipX=tip.x,baseTipY=tip.y,baseTipZ=tip.z;

  if(current==='pincel')hooks.onSketch?.(p);
  if(current==='siesta' && !forced){
   // Tanda 1 dormir animation handles sleeping posture cleanly via rig.
  }else if(typeof sceneRoutines[current]==='function'){
   const r=rig||{troupe:group,head,tip};
   sceneRoutines[current](p,wave(pi*p),Object.assign({easeOutCubic,easeInOutCubic,pulse,envelope,smoothstep,amp,mood,dt:1/60,onAwful:hooks.onAwful},r));
  }else{
   runBuiltIn(current,p,amp,tip,baseTipX,baseTipY,baseTipZ,head,viewHeight);
   group.position.x=pose.gx;
   group.position.y=pose.gy;
   group.position.z=pose.gz;
   group.rotation.x=pose.grx;
   group.rotation.y=pose.gry;
   group.rotation.z=pose.grz;
   group.scale.setScalar(pose.gs);
   if(head){
    head.rotation.x=damp(head.rotation.x,pose.hx,10,1/60);
    head.rotation.y=damp(head.rotation.y,pose.hy,10,1/60);
    head.rotation.z=damp(head.rotation.z,pose.hz,10,1/60);
   }
   tip.x+=(pose.tx);
   tip.y+=(pose.ty);
   tip.z+=(pose.tz);
  }

  if(p>=1){
   const stillSpeaking=spoke && !voice.paused && !voice.ended;
   if(!stillSpeaking)finishRoutine();
  }
 }

 function runBuiltIn(name,p,amp,tip,baseTipX,baseTipY,baseTipZ,head,viewHeight){
  const eIO=easeInOutCubic;
  if(name==='salto'){
   const anticipate=smoothstep(.0,.14,p)*(1-smoothstep(.14,.22,p));
   const land=pulse(p,.72,.95);
   const airT=clamp((p-.18)/.62,0,1);
   const arc=Math.sin(pi*airT);
   const lookUp=smoothstep(.16,.35,p)*(1-smoothstep(.55,.8,p));
   pose.gy=-.18*anticipate + (1.35*arc - .08*land) * amp;
   pose.gx=-.22*arc*amp;
   pose.grz=.06*anticipate - .10*arc*amp + .04*land;
   pose.gs=1 - .06*anticipate + .04*arc - .05*land;
   if(head){pose.hx=.12*anticipate - .18*lookUp + .10*land; pose.hz=-.06*anticipate;}
   pose.ty=-.15*anticipate + .35*arc*amp;
   pose.tx=.12*arc*amp;
  }else if(name==='pincel'){
   const pass=clamp((p-.05)/.86);
   pose.hy=.36;
   pose.hx=.39*pass-.19;
   pose.hz=.055*wave(p*32);
   pose.tx=1.07-.91*Math.cos(pass*12*pi);
   pose.ty=1.54-2.45*pass;
   pose.tz=-.155;
  }else if(name==='publico' || name==='reto'){
   const arc=wave(pi*p);
   pose.gz=.6*arc;pose.gx=.26*arc;
   pose.hz=.17*arc*wave(p*10);pose.hx=.09*wave(p*14);
   pose.ty=.32*arc;pose.tx=.28*arc*wave(p*17);
  }else if(name==='flotar'){
   const up=eIO(smoothstep(0,.25,p));
   const down=1-eIO(smoothstep(.78,1,p));
   const float=up*down;
   const bob=wave(p*pi*2);
   const sway=wave(p*pi*2+.4);
   pose.gx=.55*float*sway*amp;
   pose.gy=1.15*float*amp + .08*float*wave(p*pi*4);
   pose.gz=.25*float;
   pose.grz=.22*float*sway*amp;
   pose.gry=.08*float*bob;
   if(head){pose.hx=-.12*float+.04*wave(p*pi*3); pose.hy=.08*sway*float; pose.hz=.06*sway*float;}
   pose.tx=.25*float*sway; pose.ty=.35*float; pose.tz=.1*float;
  }else if(name==='mirar'){
   const turn=eIO(smoothstep(0,.22,p))*(1-eIO(smoothstep(.78,1,p)));
   const lean=eIO(smoothstep(.18,.35,p))*(1-eIO(smoothstep(.7,.9,p)));
   const nod=pulse(p,.35,.65);
   pose.gry=-.22*turn*amp;
   pose.grz=.08*turn;
   pose.gx=.08*turn;
   if(head){pose.hy=-.55*turn*amp; pose.hx=-.16*lean+.06*nod; pose.hz=-.05*turn;}
   pose.tx=.45*turn*amp;
   pose.ty=.95*easeOutCubic(smoothstep(0,.22,p))*(1-smoothstep(.78,1,p))*amp - .15*nod;
  }else if(name==='puerta'){
   const approach=eIO(smoothstep(0,.18,p))*(1-eIO(smoothstep(.86,1,p)));
   const knock1=pulse(p,.20,.28);
   const knock2=pulse(p,.31,.39);
   const knock3=pulse(p,.42,.50);
   const knocks=knock1+knock2+knock3;
   const rattleWin=smoothstep(.54,.60,p)*(1-smoothstep(.74,.82,p));
   const rattle=wave(p*36*pi)*rattleWin;
   const slump=smoothstep(.76,.92,p)*(1-smoothstep(.94,1,p));
   pose.gx=-.72*approach*amp + .04*knocks;
   pose.grz=.04*approach;
   pose.gry=-.08*approach;
   if(head){
    pose.hy=-.55*approach;
    pose.hx=.06*knocks + .22*slump;
    pose.hz=.03*knock2;
   }
   pose.tx=-.55*approach - .18*knocks;
   pose.ty=-.05*approach + .08*rattle;
   pose.tz=-.75*approach;
   once('k1',p>.20,()=>{if(hooks.onKnock)hooks.onKnock();});
   once('k2',p>.31,()=>{if(hooks.onKnock)hooks.onKnock();});
   once('k3',p>.42,()=>{if(hooks.onKnock)hooks.onKnock();});
   if(rattleWin && hooks.onDoorRattle)hooks.onDoorRattle(rattle);
  }else if(name==='radio'){
   const approach=eIO(smoothstep(0,.2,p))*(1-eIO(smoothstep(.86,1,p)));
   const tap1=pulse(p,.24,.32);
   const tap2=pulse(p,.42,.50);
   const listen=smoothstep(.56,.68,p)*(1-smoothstep(.9,1,p));
   pose.gx=.58*approach*amp;
   pose.gry=.08*approach;
   if(head){
    pose.hy=.52*approach + .22*listen*wave(p*pi*10);
    pose.hx=-.05*listen;
    pose.hz=.08*listen*wave(p*pi*6);
   }
   pose.tx=.95*approach - .10*(tap1+tap2);
   pose.ty=-.78*approach + .12*(tap1+tap2);
   pose.tz=.72*approach;
   once('r1',p>.24,()=>{if(hooks.onRadioTap)hooks.onRadioTap();});
   once('r2',p>.42,()=>{if(hooks.onRadioTap)hooks.onRadioTap();});
  }else if(name==='escondite'){
   const duck=eIO(smoothstep(0,.18,p))*(1-eIO(smoothstep(.82,1,p)));
   const peek=wave(p*pi*3);
   pose.gy=-.88*duck*amp;
   pose.gz=-.12*duck;
   pose.grz=-.05*duck;
   if(head){pose.hy=.42*duck*peek; pose.hx=.16*duck; pose.hz=.06*duck*peek;}
   pose.ty=-.45*duck; pose.tx=.12*duck*peek;
  }else if(name==='borrar'){
   const inScrub=eIO(smoothstep(0,.12,p));
   const scrubWin=inScrub*(1-smoothstep(.72,.82,p));
   const inspect=smoothstep(.75,.88,p)*(1-smoothstep(.94,1,p));
   const scrub=wave(p*pi*12);
   pose.gz=.24*scrubWin;
   pose.gx=-.06*scrubWin;
   pose.grz=.08*scrub*scrubWin;
   if(head){pose.hx=.08*scrubWin-.18*inspect; pose.hy=.06*scrub*scrubWin; pose.hz=.04*scrub*scrubWin;}
   pose.tx=(.62*scrub*scrubWin + .05*inspect)*amp;
   pose.ty=(.55+.38*wave(p*pi*12+.5))*scrubWin + .2*inspect;
   pose.tz=-.45*scrubWin;
   if(p>.75)pose.gz-=.35*easeOutCubic(smoothstep(.75,.95,p));
  }else if(name==='camara'){
   const approach=eIO(smoothstep(0,.2,p))*(1-eIO(smoothstep(.82,1,p)));
   const squish=pulse(p,.35,.55);
   pose.gx=.95*approach*amp;
   pose.gy=-.16*approach;
   pose.gz=1.25*approach;
   pose.gs=1+.18*approach + .06*squish;
   pose.grz=.05*approach;
   if(head){pose.hz=.16*wave(p*pi*3)*approach; pose.hy=.14*wave(p*pi*2)*approach; pose.hx=.06*approach-.04*squish;}
   pose.ty=.25*approach; pose.tx=.2*approach;
  }else if(name==='siesta'){
   const down=eIO(smoothstep(0,.2,p))*(1-eIO(smoothstep(.84,1,p)));
   const nod1=pulse(p,.28,.45);
   const nod2=pulse(p,.55,.72);
   const wake=pulse(p,.78,.90);
   pose.gy=-.32*down*amp;
   pose.grx=.06*down;
   if(head){pose.hx=.42*down + .12*nod1 + .16*nod2 - .25*wake; pose.hy=.06*wave(p*pi*2)*down; pose.hz=.05*nod2;}
   pose.ty=-.35*down + .08*wake;
   pose.tx=.08*wave(p*pi*10)*down*amp;
  }
 }

 return {activity,interrupt,trigger,tick,setScene,setMood,get active(){return Boolean(current||blend);},get current(){return current;}};
}
