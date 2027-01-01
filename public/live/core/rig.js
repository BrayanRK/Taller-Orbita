import {clamp,damp} from './ease.js';
import {buildFox} from './fox.js';

export function createRig(T){
 const troupe=new T.Group(),artist=new T.Group();
 troupe.add(artist);
 const fox=buildFox(artist);
 const {torso,head,ears,eyes,mouth,browL,browR,tail,sleeve,wrist,hand,brush}=fox;
 const baseArtistPos=new T.Vector3(-1.23,-.4,.35);
 const shoulder=new T.Vector3(),tip=new T.Vector3();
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

 function setAnchor(pos,size=.84){
  artist.scale.setScalar(size);
  baseArtistPos.fromArray(pos);
  artist.position.copy(baseArtistPos);
 }

 function setColors(s){
  // Migrate the two clothing swatches to the apron and its trim.
  const cloth=s.jacket==='#468e88'?0x254864:s.jacket;
  const trim=s.beret==='#8b374a'?0x315976:s.beret;
  for(const part of [fox.bib,fox.apron])part.material.color.set(cloth);
  for(const part of fox.strap)part.material.color.set(trim);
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

 let painting=false,performing=false,brushAngle=.44;
 function update(t,dt,{drawing=false,idleActive=false,dancing=false}={}){
  const m=MOOD[mood],voice=sampleVoiceEnergy(t);
  const breath=Math.sin(t*m.breath),chuckle=emoteName==='risa'?Math.sin(t*15):0;
  smoothEnergy=damp(smoothEnergy,voice.open,23,dt);
  smoothWidth=damp(smoothWidth,voice.wide,18,dt);
  const emoting=t<emoteEnd?Math.sin(Math.PI*(emoteEnd-t)/emoteDuration):0;
  const laugh=emoteName==='risa'?emoting:0;
  const surprise=emoteName==='sorpresa'?emoting:0;
  const wink=emoteName==='guiño'?emoting:0;
  const tired=emoteName==='harto'?emoting:0;

  torso.scale.y=1+.014*breath+.007*smoothEnergy;
  torso.position.y=m.bob*breath+surprise*.09+laugh*.047*Math.abs(Math.sin(t*14));
  torso.rotation.z=m.sway*Math.sin(t*1.6)-m.lean+.026*wink;
  fox.left.rotation.z=-.48+.045*breath+.12*Math.sin(8*t)*Number(dancing);
  for(const [i,ear] of ears.entries()){
   const s=i?1:-1;
   const twitch=Math.max(0,Math.cos(t*1.52+i*1.74))**22;
   ear.rotation.z=s*(-.05+.046*Math.sin(t*2.1+i)+.205*twitch-.25*surprise-.20*tired);
   ear.rotation.x=.1*Math.cos(t*2+i)+.14*wink;
  }
  tail.rotation.z=.07+.102*Math.sin(t*1.93)+.06*breath+.18*surprise;
  tail.rotation.y=.25*Math.sin(t*1.42)+.12*(drawing?1:0);
  if(!dancing){
   artist.rotation.y=damp(artist.rotation.y,drawing?.225:.065,6,dt);
   artist.position.x=damp(artist.position.x,baseArtistPos.x+(drawing?.23:0),5,dt);
  }
  if(t>=nextAutoLook){
   autoLook.copy(GAZE_SPOTS[Math.floor(Math.random()*GAZE_SPOTS.length)]);
   nextAutoLook=t+2.5+Math.random()*3;
  }
  const target=manualLook||(drawing?tip:autoLook);
  const dx=clamp((target.x-artist.position.x-.7)*.42,-1,1);
  const dy=clamp((target.y-.2)*.35,-1,1);
  eyeOffsetX=damp(eyeOffsetX,dx*.022,12,dt);
  eyeOffsetY=damp(eyeOffsetY,dy*.023,12,dt);
  if(!drawing && !idleActive && !dancing){
   head.rotation.y=damp(head.rotation.y,dx*.254+.05*Math.sin(t*1.2),m.headFollow,dt);
   head.rotation.x=damp(head.rotation.x,-.125-dy*.145+.10*smoothEnergy+.12*tired+.072*wink+.12*laugh*chuckle,6,dt);
   head.rotation.z=damp(head.rotation.z,.045*Math.sin(t*1.77)+.148*wink-.06*surprise,7,dt);
  }
  if(t>=nextBlink){
   blinkUntil=t+.16;
   pendingDoubleBlink=!pendingDoubleBlink && Math.random()<.19;
   nextBlink=t+(pendingDoubleBlink?.28:m.blinkMin+Math.random()*(m.blinkMax-m.blinkMin));
  }
  const blink=Math.sin(Math.PI*clamp((blinkUntil-t)/.16));
  eyes.forEach((eye,i)=>{
   eye.position.x=(i?1:-1)*.255+eyeOffsetX;
   eye.position.y=-.054+eyeOffsetY;
   eye.scale.y=Math.max(.077,m.eyeOpen+.16*surprise-.24*tired-Math.max(blink,i?0:1.3*wink,.83*laugh));
  });
  browL.position.y=browR.position.y=.153+.04*surprise+.021*smoothEnergy-.012*tired;
  browL.rotation.z=-.06-.18*wink-.15*m.lean;
  browR.rotation.z=.055+.10*wink+.074*surprise;
  mouth.scale.set(1+.17*smoothWidth-.23*surprise+.12*wink,.82+1.52*smoothEnergy+.55*surprise+.55*laugh*chuckle,1);
  painting=drawing&&!dancing;
  performing=idleActive;
  if(!drawing){
   const wave=clamp((waveUntil-t)/1.2);
   const arc=Math.sin(Math.PI*wave);
   tip.set(0,0,0);
   tip.x+=1.13+.09*Math.sin(1.7*t)+.29*arc*Math.sin(15*wave);
   tip.y+=.971+.06*breath+.41*arc+.31*Number(dancing)*Math.sin(t*9);
   tip.z+=.46;
   tip.multiplyScalar(artist.scale.x).add(artist.position);
  }
  return voice.speaking;
 }

 // Solve in the artist's coordinates. The brush ends at the canvas point
 // specified by the live drawing loop. Both arm segments meet at the elbow.
 const inverse=new T.Matrix4();
 const up=new T.Vector3(0,1,0),end=new T.Vector3(),axis=new T.Vector3();
 const elbow=new T.Vector3(),direction=new T.Vector3(),bend=new T.Vector3();
 function segment(piece,a,b){
  axis.subVectors(b,a);
  piece.position.lerpVectors(a,b,.5);
  piece.scale.y=axis.length()+.04;
  piece.quaternion.setFromUnitVectors(up,axis.normalize());
 }
 function updateLimb(dt=1/60){
  artist.updateMatrix();
  end.copy(tip).applyMatrix4(inverse.copy(artist.matrix).invert());
  shoulder.set(.335,.475+torso.position.y,.013);
  const dx=end.x-shoulder.x,dy=end.y-shoulder.y;
  const angle=painting?Math.atan2(Math.max(.25,dx),dy+.16):.38+.045*Math.sin(end.y*10);
  brushAngle=damp(brushAngle,angle,16,dt);
  direction.set(Math.sin(brushAngle),Math.cos(brushAngle),painting?Math.min(-.18,end.z-.33):0).normalize();
  brush.scale.y=painting?clamp((end.distanceTo(shoulder)-.74)/.885,1,1.94):1;
  hand.position.copy(end).addScaledVector(direction,-.885*brush.scale.y);
  if(!painting && !performing)hand.position.x=Math.max(.65,hand.position.x);
  hand.quaternion.setFromUnitVectors(up,direction);
  axis.subVectors(hand.position,shoulder);
  const length=axis.length();
  axis.normalize();
  bend.set(.55,-1,-.12).addScaledVector(axis,-axis.dot(bend)).normalize();
  elbow.lerpVectors(shoulder,hand.position,.54).addScaledVector(bend,Math.sqrt(Math.max(.002,.21-.25*length*length)));
  segment(sleeve,shoulder,elbow);
  segment(wrist,elbow,hand.position);
  fox.cuff.position.lerpVectors(shoulder,elbow,.88);
  fox.cuff.quaternion.copy(sleeve.quaternion);
 }
 return {...fox,troupe,artist,tip,shoulder,beret:fox.strap[0],
  say,emote,lookAt,setMood,setAnchor,setColors,react,attachVoice,unlockAudio,setCaptionHook,update,updateLimb};
}
