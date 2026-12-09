/**
 * Jorge 3D character rig with continuous life, real AnalyserNode lip-sync,
 * autonomous gaze, variable blinking, emotes, and mood modulation.
 */
import {clamp,damp,easeOutCubic} from './ease.js';

export function createRig(T){
 const troupe=new T.Group();
 const artist=new T.Group();
 const baseArtistPos=new T.Vector3(-1.23,-.4,.35);
 artist.position.copy(baseArtistPos);
 troupe.add(artist);

 function part(geometry,color,x,y,z,parent=artist,basic=false){
  const mat=basic?new T.MeshBasicMaterial({color}):new T.MeshStandardMaterial({color,roughness:.58,metalness:.06});
  const m=new T.Mesh(geometry,mat);
  m.position.set(x,y,z);
  parent.add(m);
  return m;
 }
 function oval(x,y,z,a,b,c,color,parent=artist,basic=false){
  const m=part(new T.SphereGeometry(1,28,20),color,x,y,z,parent,basic);
  m.scale.set(a,b,c);
  return m;
 }
 function box(x,y,z,w,h,d,color,parent=artist){
  return part(new T.BoxGeometry(w,h,d),color,x,y,z,parent,false);
 }

 const jacket=oval(0,-.3,0,.62,.88,.49,0x468e88,artist);
 const collar=oval(0,.44,.04,.38,.12,.33,0xd87353,artist);
 collar.rotation.x=.12;

 const head=new T.Group();
 head.position.set(0,.45,0);
 artist.add(head);

 oval(0,.38,0,.59,.67,.53,0xd9976c,head);
 const beret=oval(-.07,.92,0,.69,.28,.61,0x8b374a,head);
 beret.rotation.z=.14;
 oval(.12,1.19,0,.08,.13,.08,0x5c3544,head);

 const eyeBaseX=[-.18,.23];
 const eyes=eyeBaseX.map(x=>oval(x,.49,.48,.056,.073,.048,0x352534,head));
 const catchBaseX=[-.16,.25];
 const catchlights=eyeBaseX.map((_,i)=>oval(catchBaseX[i],.52,.52,.018,.020,.015,0xfff6e5,head,true));

 for(const x of [-.30,.33])oval(x,.31,.45,.09,.045,.04,0xd97d6c,head);
 const browL=box(-.18,.61,.50,.15,.03,.04,0x4c2d38,head);
 browL.rotation.z=-.14;
 const browR=box(.23,.61,.50,.15,.03,.04,0x4c2d38,head);
 browR.rotation.z=.12;
 oval(.04,.32,.53,.1,.09,.1,0xc67c56,head);

 const mouth=oval(.06,.16,.46,.1,.029,.05,0x633440,head);

 const arm=oval(0,0,0,.14,.14,1,0x468e88,troupe);
 const hand=oval(0,0,0,.14,.14,.14,0xd9976c,troupe);
 const brush=box(0,0,0,.045,.045,.62,0x332237,troupe);

 const shoulder=new T.Vector3(-.85,-.12,.4);
 const tip=new T.Vector3(-.4,.05,.3);
 const tipTarget=new T.Vector3(-.4,.05,.3);
 const tipVel=new T.Vector3();
 const brushWobble=new T.Vector3();

 // Audio lip-sync state (single MediaElementSource per audio element).
 // Never call createMediaElementSource while AudioContext is suspended,
 // otherwise the browser mutes the <audio> element until a user gesture.
 const attachedVoices=new WeakMap();
 let pendingAudio=null,activeAudio=null,activeCtx=null,activeAnalyser=null,timeData=null,freqData=null;

 function attachVoice(audioEl,fromGesture=false){
  if(!audioEl)return null;
  activeAudio=audioEl;
  pendingAudio=audioEl;
  let entry=attachedVoices.get(audioEl);
  if(!entry){
   try{
    const Ctx=window.AudioContext||window.webkitAudioContext;
    if(!Ctx)return null;
    const ctx=new Ctx();
    if(ctx.state==='suspended' && !fromGesture){
     ctx.close().catch(()=>{});
     return null;
    }
    const src=ctx.createMediaElementSource(audioEl);
    const analyser=ctx.createAnalyser();
    analyser.fftSize=256;
    analyser.smoothingTimeConstant=0.45;
    src.connect(analyser);
    analyser.connect(ctx.destination);
    entry={ctx,analyser,timeData:new Uint8Array(analyser.fftSize),freqData:new Uint8Array(analyser.frequencyBinCount)};
    attachedVoices.set(audioEl,entry);
   }catch{
    return null;
   }
  }
  activeCtx=entry.ctx;
  activeAnalyser=entry.analyser;
  timeData=entry.timeData;
  freqData=entry.freqData;
  if(activeCtx.state==='suspended')activeCtx.resume().catch(()=>{});
  return entry;
 }

 function unlockAudio(){
  if(pendingAudio)attachVoice(pendingAudio,true);
  if(activeCtx && activeCtx.state==='suspended')activeCtx.resume().catch(()=>{});
 }

 let captionHook=null;
 function setCaptionHook(fn){captionHook=fn;}

 function say(audioEl,text){
  if(audioEl)attachVoice(audioEl);
  if(text && captionHook)captionHook(text);
 }

 // Emote, gaze, blink, mood state.
 let emoteName=null,emoteEnd=0,emoteDuration=1;
 let manualLook=null;
 let autoLook=new T.Vector3(0,.15,3);
 let nextAutoLook=2.5;
 let eyeOffsetX=0,eyeOffsetY=0;
 let nextBlink=3.2,blinkUntil=0,pendingDoubleBlink=false;
 let mood='esperanzado';
 let smoothEnergy=0,smoothWidth=0;
 let waveUntil=0;

 // Follow-through state.
 let headLagX=0,headLagY=0,headLagZ=0;
 let bodyLagZ=0,bodyLagY=0;
 let beretLagZ=0,beretLagX=0;
 let wasIdleActive=false,settle=0;
 let prevTipX=0,prevTipY=0;

 const GAZE_SPOTS=[
  new T.Vector3(0,.18,4.2),     // camera / viewer
  new T.Vector3(0,-1.45,3.5),   // viewerCard
  new T.Vector3(0,-2.45,3.5),   // caption
  new T.Vector3(.67,.36,.5),    // easel
  new T.Vector3(-1.4,1.3,-1.0)  // porthole / corkboard
 ];

 const MOOD={
  aburrido:{breath:1.65,sway:.012,bob:.008,blinkMin:2.8,blinkMax:5.2,headFollow:3.2,eyeOpen:.92,lean:.03},
  esperanzado:{breath:2.1,sway:.019,bob:.012,blinkMin:2.2,blinkMax:4.0,headFollow:4.8,eyeOpen:1.0,lean:0},
  harto:{breath:1.45,sway:.01,bob:.006,blinkMin:1.8,blinkMax:3.2,headFollow:2.8,eyeOpen:.84,lean:.05},
  eufórico:{breath:2.9,sway:.028,bob:.018,blinkMin:1.6,blinkMax:3.0,headFollow:6.2,eyeOpen:1.08,lean:-.01}
 };

 function emote(kind){
  const now=performance.now()/1000;
  emoteName=kind;
  emoteDuration=kind==='guiño'?.85:kind==='risa'?1.45:kind==='harto'?1.5:1.1;
  emoteEnd=now+emoteDuration;
 }

 function lookAt(vec3){
  if(!vec3){manualLook=null;return;}
  manualLook=vec3.clone?vec3.clone():new T.Vector3(vec3.x||0,vec3.y||0,vec3.z||0);
 }

 function setMood(next){
  if(next && Object.hasOwn(MOOD,next))mood=next;
 }

 function setAnchor(pos){
  if(!Array.isArray(pos)||pos.length<3)return;
  baseArtistPos.set(pos[0],pos[1],pos[2]);
  artist.position.copy(baseArtistPos);
  shoulder.set(pos[0]+.38,pos[1]+.28,pos[2]+.05);
  tip.set(pos[0]+.83,pos[1]+.45,pos[2]-.05);
  tipTarget.copy(tip);
 }

 function setColors(s){
  if(!s)return;
  if(s.jacket){jacket.material.color.set(s.jacket);arm.material.color.set(s.jacket);}
  if(s.beret)beret.material.color.set(s.beret);
 }

 function react(type){
  if(type==='join'){
   waveUntil=performance.now()/1000+1.2;
   lookAt(GAZE_SPOTS[1]);
   setTimeout(()=>{if(manualLook && manualLook.equals(GAZE_SPOTS[1]))lookAt(null);},1700);
  }else if(type==='follow'){
   emote('guiño');
   lookAt(GAZE_SPOTS[1]);
   setTimeout(()=>lookAt(null),1800);
  }else if(type==='gift'){
   emote('sorpresa');
   lookAt(GAZE_SPOTS[0]);
   setTimeout(()=>lookAt(null),2000);
  }else if(type==='laugh'){
   emote('risa');
  }
 }

 function sampleVoiceEnergy(t){
  const speaking=Boolean(activeAudio && !activeAudio.paused && !activeAudio.ended);
  if(!speaking)return {speaking:false,open:0,wide:0};
  if(activeAnalyser && activeCtx?.state==='running'){
   activeAnalyser.getByteTimeDomainData(timeData);
   activeAnalyser.getByteFrequencyData(freqData);
   let sumSq=0;
   for(let i=0;i<timeData.length;i++){
    const v=(timeData[i]-128)/128;
    sumSq+=v*v;
   }
   const rms=Math.sqrt(sumSq/timeData.length);
   // Low vs mid-high spectral balance helps vary mouth width (vowels vs consonants).
   let low=0,high=0;
   for(let i=1;i<12;i++)low+=freqData[i];
   for(let i=12;i<36;i++)high+=freqData[i];
   const open=Math.min(1,rms*4.4);
   const ratio=high/(low+high+1);
   if(open>0.015)return {speaking:true,open,wide:ratio};
  }
  // Fallback envelope only if WebAudio is suspended/blocked while audio plays.
  const open=.32+.28*Math.sin(t*17)+.18*Math.sin(t*29);
  return {speaking:true,open:Math.max(0,open),wide:.4+.25*Math.cos(t*13)};
 }

 function update(t,dt,{drawing=false,idleActive=false,dancing=false}={}){
  const m=MOOD[mood]||MOOD.esperanzado;
  if(idleActive!==wasIdleActive){
   settle=.28;
   wasIdleActive=idleActive;
  }
  settle=Math.max(0,settle-dt);

  // 1. Breathing & micro-sway (continuous base layer).
  const breath=Math.sin(t*m.breath);
  const breath2=Math.sin(t*m.breath*.5+.4);
  const speakBoost=vSpeakingBoost();
  jacket.scale.y=.88*(1+.020*breath+.006*speakBoost);
  jacket.scale.x=.62*(1-.010*breath-.004*speakBoost);
  jacket.scale.z=.49*(1+.012*breath);

  if(!dancing){
   const sway=m.sway*Math.sin(t*1.35)+.006*Math.cos(t*.62);
   const targetZ=sway+(mood==='harto'?-.035:0);
   const targetY=baseArtistPos.y+m.bob*breath+.006*breath2;
   bodyLagZ=damp(bodyLagZ,targetZ,8,dt);
   bodyLagY=damp(bodyLagY,targetY,7,dt);
   artist.rotation.z=bodyLagZ;
   artist.rotation.y=.018*Math.sin(t*.52)+.006*Math.sin(t*.21);
   artist.position.x=baseArtistPos.x+.01*Math.sin(t*.8);
   artist.position.z=baseArtistPos.z;
   artist.position.y=bodyLagY;
  }

  // 2. Real AnalyserNode lip-sync.
  const v=sampleVoiceEnergy(t);
  const targetOpen=v.speaking?v.open:0;
  const targetWide=v.speaking?v.wide:0;
  const lerpRate=Math.min(1,dt*22);
  smoothEnergy+=(targetOpen-smoothEnergy)*lerpRate;
  smoothWidth+=(targetWide-smoothWidth)*lerpRate;

  let mouthScaleY=.026+smoothEnergy*.082;
  let mouthScaleX=.096+smoothWidth*.036-smoothEnergy*.012;

  // 3. Variable blinking with occasional double-blink.
  if(t>blinkUntil && t>nextBlink){
   blinkUntil=t+.11;
   if(!pendingDoubleBlink && Math.random()<.22){
    pendingDoubleBlink=true;
    nextBlink=t+.22;
   }else{
    pendingDoubleBlink=false;
    nextBlink=t+m.blinkMin+Math.random()*(m.blinkMax-m.blinkMin);
   }
  }
  const blinking=t<=blinkUntil;

  // 4. Autonomous wandering gaze.
  if(t>nextAutoLook){
   nextAutoLook=t+2.4+Math.random()*3.4;
   autoLook.copy(GAZE_SPOTS[Math.floor(Math.random()*GAZE_SPOTS.length)]);
  }
  const activeTarget=manualLook||(drawing?GAZE_SPOTS[3]:autoLook);
  const dx=clamp((activeTarget.x-baseArtistPos.x)*.24,-1,1);
  const dy=clamp((activeTarget.y-baseArtistPos.y)*.20,-1,1);

  eyeOffsetX=damp(eyeOffsetX,dx*.032,7,dt);
  eyeOffsetY=damp(eyeOffsetY,dy*.022,7,dt);

  // 5. Base head + brow posture.
  let eyeScaleY=[.073*m.eyeOpen,.073*m.eyeOpen];
  let browLRot=-.14,browRRot=.12,browHeight=.61;
  let mouthLift=0;
  if(mood==='harto'){browLRot=-.23;browRRot=.23;browHeight=.585;mouthLift=-.006;}
  else if(mood==='eufórico'){browLRot=-.06;browRRot=.05;browHeight=.635;mouthLift=.004;}
  else if(mood==='aburrido'){browLRot=-.18;browRRot=.17;browHeight=.595;}

  if(!drawing && !idleActive){
   const speakNod=v.speaking?.055*smoothEnergy*Math.sin(t*9):0;
   const speakTilt=v.speaking?.05*Math.sin(t*3.1):0;
   const settleNudge=settle>0?Math.sin(settle*40)*.02*settle:0;
   const targetHeadY=dx*.22+speakTilt+settleNudge;
   const targetHeadX=-dy*.14+speakNod+(mood==='harto'?.08:mood==='aburrido'?.04:0);
   const follow=m.headFollow;
   headLagY=damp(headLagY,targetHeadY,follow,dt);
   headLagX=damp(headLagX,targetHeadX,follow,dt);
   headLagZ=damp(headLagZ,(mood==='harto'?-.03:0)+.01*Math.sin(t*.7),5,dt);
   head.rotation.y=headLagY;
   head.rotation.x=headLagX;
   head.rotation.z=headLagZ;
   if(v.speaking){browLRot=-.05;browRRot=.05;browHeight+=.01*smoothEnergy;}
  }else{
   // keep lag in sync so release is smooth
   headLagY=damp(headLagY,head.rotation.y,10,dt);
   headLagX=damp(headLagX,head.rotation.x,10,dt);
   headLagZ=damp(headLagZ,head.rotation.z,10,dt);
  }

  // 6. Emote overlay.
  const now=performance.now()/1000;
  if(emoteName && now<emoteEnd){
   const p=1-clamp((emoteEnd-now)/emoteDuration,0,1);
   const k=Math.sin(Math.PI*p);
   const pop=easeOutCubic(Math.min(1,p*3));
   if(emoteName==='sorpresa'){
    eyeScaleY=[.073*m.eyeOpen+.03*k,.073*m.eyeOpen+.03*k];
    browHeight+=.055*k;browLRot+=.2*k;browRRot-=.2*k;
    mouthScaleX=.075-.01*k;mouthScaleY=Math.max(mouthScaleY,.078*k);
    head.rotation.x-=.04*k;
    head.scale.y=1+.06*k;head.scale.x=1-.025*k;
    if(!dancing && !idleActive)artist.position.y+=.085*pop*(1-p*.35);
   }else if(emoteName==='risa'){
    eyeScaleY=[Math.max(.012,.03*(1-k)),Math.max(.012,.03*(1-k))];
    mouthScaleX=.145;mouthScaleY=Math.max(mouthScaleY,.05+.03*Math.abs(Math.sin(t*18))*k);
    head.rotation.x+=.08*Math.sin(t*16)*k;
    head.rotation.z+=.06*Math.sin(t*8)*k;
    head.scale.y=1+.03*Math.abs(Math.sin(t*16))*k;head.scale.x=1-.015*Math.abs(Math.sin(t*16))*k;
    if(!dancing && !idleActive)artist.position.y+=.045*Math.abs(Math.sin(t*16))*k;
    browHeight+=.01*k;
   }else if(emoteName==='guiño'){
    eyeScaleY=[.012,.073*m.eyeOpen+.014*k];
    browLRot-=.14*k;browRRot-=.12*k;
    head.rotation.z+=.14*k;head.rotation.y+=.05*k;
    mouthScaleX=.122;mouthScaleY=Math.max(mouthScaleY,.038);
    mouthLift=.006*k;
    head.scale.y=1+.02*k;head.scale.x=1-.01*k;
   }else if(emoteName==='harto'){
    eyeScaleY=[.042,.042];
    browHeight-=.025*k;browLRot=-.24-.04*k;browRRot=.24+.04*k;
    head.rotation.y+=.18*Math.sin(t*4.5)*k;
    head.rotation.x+=.11*k;
    mouthScaleX=.11;mouthScaleY=.022;
    mouthLift=-.01*k;
    if(!dancing && !idleActive)artist.position.y-=.015*k;
   }
  }else{
   if(emoteName && now>=emoteEnd)emoteName=null;
   head.scale.x=damp(head.scale.x,1,10,dt);
   head.scale.y=damp(head.scale.y,1,10,dt);
  }

  // Friendly wave on viewer join.
  if(now<waveUntil && !drawing && !idleActive){
   const p=1-(waveUntil-now)/1.2;
   const waveArc=Math.sin(Math.PI*clamp(p,0,1));
   tip.x+=.16*waveArc+.24*Math.sin(p*Math.PI*5)*waveArc;
   tip.y+=.58*waveArc+.04*Math.sin(p*Math.PI*10)*waveArc;
   head.rotation.z+=.08*waveArc;
  }

  // Apply eye positions, blink & catchlights.
  for(let i=0;i<2;i++){
   const closed=blinking || eyeScaleY[i]<=.018;
   eyes[i].position.x=eyeBaseX[i]+eyeOffsetX;
   eyes[i].position.y=.49+eyeOffsetY;
   eyes[i].scale.y=closed?.012:eyeScaleY[i];
   catchlights[i].position.x=catchBaseX[i]+eyeOffsetX;
   catchlights[i].position.y=.52+eyeOffsetY;
   catchlights[i].visible=!closed;
  }

  browL.position.y=browHeight;browR.position.y=browHeight;
  if(!drawing){browL.rotation.z=browLRot;browR.rotation.z=browRRot;}
  mouth.position.y=.16+mouthLift;
  mouth.scale.set(mouthScaleX,mouthScaleY,.05);

  // Beret follow-through.
  const headMotionY=head.rotation.y-headLagY*.0;
  beretLagZ=damp(beretLagZ,head.rotation.z*-.35+headMotionY*-.15,6,dt);
  beretLagX=damp(beretLagX,head.rotation.x*-.25,6,dt);
  beret.rotation.z=.14+beretLagZ;
  beret.rotation.x=beretLagX;
  beret.position.y=.92+Math.abs(beretLagZ)*.02;

  return v.speaking;
 }

 function vSpeakingBoost(){return smoothEnergy;}

 function updateLimb(dt=1/60){
  // Smooth tip follow-through so brush has weight.
  tipTarget.copy(tip);
  const dx=tip.x-prevTipX;const dy=tip.y-prevTipY;
  prevTipX=tip.x;prevTipY=tip.y;
  brushWobble.x=damp(brushWobble.x,-dx*1.8,10,dt);
  brushWobble.y=damp(brushWobble.y,-dy*1.2,10,dt);

  hand.position.copy(tip);
  brush.position.copy(tip);
  brush.position.x+=brushWobble.x;
  brush.position.y+=brushWobble.y*.3;
  brush.rotation.x=.8+clamp(brushWobble.y*2,-.25,.25);
  brush.rotation.z=clamp(brushWobble.x*2,-.35,.35);

  arm.position.copy(shoulder).lerp(hand.position,.5);
  arm.scale.z=shoulder.distanceTo(hand.position)/2;
  arm.lookAt(hand.position);
 }

 return {
  troupe,artist,head,eyes,catchlights,browL,browR,mouth,jacket,beret,arm,hand,brush,tip,shoulder,
  say,emote,lookAt,setMood,setAnchor,setColors,react,attachVoice,unlockAudio,setCaptionHook,update,updateLimb
 };
}
