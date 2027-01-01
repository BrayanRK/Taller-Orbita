import {clamp,damp,spring} from './ease.js';
import {buildFox} from './fox.js';
import {evaluateTanda1,TANDA1_ANIMS} from './tanda1.js';

export {TANDA1_ANIMS};

export function createRig(T){
 const troupe=new T.Group(),artist=new T.Group();
 troupe.add(artist);
 const fox=buildFox(artist);
 const {pelvis,torso,head,ears,eyes,mouth,browL,browR,tail,thighs,boots,
  hairBack,hairSides,earrings,fringe,sleeve,wrist,hand,brush}=fox;
 const baseArtistPos=new T.Vector3(-1.23,-.4,.35);
 const shoulder=new T.Vector3(),tip=new T.Vector3();

 // Audio lip-sync state (single MediaElementSource per audio element).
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

 // Tanda 1 animation mixer state (zero-snap damped transitions).
 let animName='quieta',animStart=0,animMeta=TANDA1_ANIMS[0],animHold=false,animPhase='Reposo vivo';
 let animProgressOverride=null;
 const cur={
  pelvisX:0,squat:0,airY:0,pelvisRx:0,pelvisRz:0,
  torsoRx:0,torsoRz:0,turnY:.065,
  headRx:-.105,headRy:0,headRz:0,
  leftRz:-.46,leftRx:-.31,
  tipX:1.12,tipY:.97,tipZ:.47,
  eyeOpen:1,eyeSquint:0,browY:.153,browRzL:-.06,browRzR:.055,
  mouthSx:1,mouthSy:.84,earPerk:0
 };

 // Secondary spring physics for weighted ears, hair, fringe, earrings & tail.
 let prevHeadRx=0,prevHeadRy=0,prevHeadRz=0,prevPelvisY=-.55,prevPelvisX=0;
 const spr={
  hairBx:0,hairBvx:0,hairBz:0,hairBvz:0,
  hairLx:0,hairLvx:0,hairLz:0,hairLvz:0,
  hairRx:0,hairRvx:0,hairRz:0,hairRvz:0,
  fringeZ:0,fringeVz:0,fringeX:0,fringeVx:0,
  earLx:0,earLvx:0,earLz:0,earLvz:0,
  earRx:0,earRvx:0,earRz:0,earRvz:0,
  ringZ:0,ringVz:0,ringX:0,ringVx:0,
  tailZ:0,tailVz:0,tailY:0,tailVy:0
 };

 function playAnim(name,opts={}){
  const def=TANDA1_ANIMS.find(a=>a.id===name)||TANDA1_ANIMS[0];
  animName=def.id;
  animStart=opts.now??performance.now()/1000;
  animMeta=def;
  animHold=Boolean(opts.hold??def.hold);
  animProgressOverride=opts.progress??null;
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
  const cloth=s.jacket==='#468e88'?0x254864:s.jacket;
  const trim=s.beret==='#8b374a'?0x315976:s.beret;
  for(const part of [fox.bib,fox.apron])part.material.color.set(cloth);
  for(const part of fox.strap)part.material.color.set(trim);
 }

 function react(type){
  if(type==='join'){
   playAnim('saludar');
   lookAt(GAZE_SPOTS[0]);
   setTimeout(()=>{if(manualLook && manualLook.equals(GAZE_SPOTS[0]))lookAt(null);},2600);
  }else if(type==='follow'){
   emote('guiño');
   lookAt(GAZE_SPOTS[1]);
   setTimeout(()=>lookAt(null),1800);
  }else if(type==='gift'){
   emote('sorpresa');
   playAnim('celebrar');
   lookAt(GAZE_SPOTS[0]);
   setTimeout(()=>lookAt(null),3200);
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
   let low=0,high=0;
   for(let i=1;i<12;i++)low+=freqData[i];
   for(let i=12;i<36;i++)high+=freqData[i];
   const open=Math.min(1,rms*4.4);
   const ratio=high/(low+high+1);
   if(open>0.015)return {speaking:true,open,wide:ratio};
  }
  const open=.32+.28*Math.sin(t*17)+.18*Math.sin(t*29);
  return {speaking:true,open:Math.max(0,open),wide:.4+.25*Math.cos(t*13)};
 }

 let painting=false,performing=false,brushAngle=.44;
 function update(t,dt,{drawing=false,idleActive=false,dancing=false,forceAnim=null,paintProgress=null}={}){
  const stepDt=clamp(dt,1/240,.05);
  const m=MOOD[mood],voice=sampleVoiceEnergy(t);
  const chuckle=emoteName==='risa'?Math.sin(t*15):0;
  smoothEnergy=damp(smoothEnergy,voice.open,23,stepDt);
  smoothWidth=damp(smoothWidth,voice.wide,18,stepDt);

  const emoting=t<emoteEnd?Math.sin(Math.PI*(emoteEnd-t)/emoteDuration):0;
  const laugh=emoteName==='risa'?emoting:0;
  const surprise=emoteName==='sorpresa'?emoting:0;
  const wink=emoteName==='guiño'?emoting:0;
  const tired=emoteName==='harto'?emoting:0;

  // Auto-return timed one-shot animations cleanly back to quieta.
  if(!forceAnim && animMeta.duration>0 && !animMeta.loop && !animHold && (t-animStart)>=animMeta.duration){
   playAnim('quieta',{now:t});
  }

  let activeClip=forceAnim||animName;
  if(!forceAnim && !idleActive && !dancing){
   if(drawing)activeClip='pintar';
   else if(voice.speaking && animName==='quieta')activeClip='hablar';
  }

  if(t>=nextAutoLook){
   autoLook.copy(GAZE_SPOTS[Math.floor(Math.random()*GAZE_SPOTS.length)]);
   nextAutoLook=t+2.5+Math.random()*3;
  }
  const targetLook=manualLook||(drawing?tip:autoLook);
  const dx=clamp((targetLook.x-artist.position.x-.7)*.42,-1,1);
  const dy=clamp((targetLook.y-.2)*.35,-1,1);
  eyeOffsetX=damp(eyeOffsetX,dx*.022,12,stepDt);
  eyeOffsetY=damp(eyeOffsetY,dy*.023,12,stepDt);

  const age=forceAnim?Math.max(0,t-animStart):Math.max(0,t-animStart);
  const evalOut=evaluateTanda1(activeClip,t,age,{
   mood:m,dx,dy,
   speaking:voice.speaking,energy:smoothEnergy,width:smoothWidth,
   progress:paintProgress??animProgressOverride
  });
  animPhase=evalOut.phase;

  // Crossfade damping rate (faster during quick actions, smooth everywhere -> zero pops).
  const k=activeClip==='celebrar'||activeClip==='despertar'?12:9.5;
  cur.pelvisX=damp(cur.pelvisX,evalOut.pelvisX,k,stepDt);
  cur.squat=damp(cur.squat,evalOut.squat,13,stepDt);
  cur.airY=damp(cur.airY,evalOut.airY,16,stepDt);
  cur.pelvisRx=damp(cur.pelvisRx,evalOut.pelvisRx,k,stepDt);
  cur.pelvisRz=damp(cur.pelvisRz,evalOut.pelvisRz,k,stepDt);
  cur.torsoRx=damp(cur.torsoRx,evalOut.torsoRx,k,stepDt);
  cur.torsoRz=damp(cur.torsoRz,evalOut.torsoRz,k,stepDt);
  cur.turnY=damp(cur.turnY,evalOut.turnY,8.5,stepDt);
  cur.headRx=damp(cur.headRx,evalOut.headRx,10,stepDt);
  cur.headRy=damp(cur.headRy,evalOut.headRy,10,stepDt);
  cur.headRz=damp(cur.headRz,evalOut.headRz,10,stepDt);
  cur.leftRz=damp(cur.leftRz,evalOut.leftRz,11,stepDt);
  cur.leftRx=damp(cur.leftRx,evalOut.leftRx,11,stepDt);
  cur.tipX=damp(cur.tipX,evalOut.tipLocal[0],12,stepDt);
  cur.tipY=damp(cur.tipY,evalOut.tipLocal[1],12,stepDt);
  cur.tipZ=damp(cur.tipZ,evalOut.tipLocal[2],12,stepDt);
  cur.eyeOpen=damp(cur.eyeOpen,evalOut.eyeOpen,14,stepDt);
  cur.eyeSquint=damp(cur.eyeSquint,evalOut.eyeSquint,14,stepDt);
  cur.browY=damp(cur.browY,evalOut.browY,14,stepDt);
  cur.browRzL=damp(cur.browRzL,evalOut.browRzL,14,stepDt);
  cur.browRzR=damp(cur.browRzR,evalOut.browRzR,14,stepDt);
  cur.mouthSx=damp(cur.mouthSx,evalOut.mouthSx,18,stepDt);
  cur.mouthSy=damp(cur.mouthSy,evalOut.mouthSy,18,stepDt);
  cur.earPerk=damp(cur.earPerk,evalOut.earPerk,12,stepDt);

  const breath=Math.sin(t*m.breath);
  torso.scale.y=1+.014*breath+.007*smoothEnergy;
  torso.position.y=.55+surprise*.04+laugh*.03*Math.abs(Math.sin(t*14));

  if(!idleActive && !dancing){
   // Grounded pelvis + thigh + boot solver (boots NEVER float or sink unless airY > 0).
   pelvis.position.set(cur.pelvisX,-.55-cur.squat+cur.airY,0);
   pelvis.rotation.set(cur.pelvisRx,0,cur.pelvisRz);
   torso.rotation.set(cur.torsoRx,0,cur.torsoRz+m.sway*.25*Math.sin(t*1.6)+.026*wink);
   fox.left.rotation.z=Math.min(-.32,cur.leftRz+.04*breath);
   fox.left.rotation.x=clamp(cur.leftRx,-.85,.25);

   for(const [i,s] of [-1,1].entries()){
    const bootY=-.75+cur.airY;
    boots[i].position.set(s*.316,bootY,0);
    boots[i].rotation.set(cur.airY>.02?-.18*Math.min(1,cur.airY*3):0,0,0);
    thighs[i].position.set(s*.316+cur.pelvisX*.45,bootY-cur.squat*.48,0);
    thighs[i].scale.y=Math.max(.72,1-cur.squat*.75);
    thighs[i].rotation.z=-cur.pelvisX*.38;
   }
  }else{
   // Keep thighs & boots synchronized when idle/dance drives troupe/artist directly.
   pelvis.position.set(0,-.55,0);
   pelvis.rotation.set(0,0,0);
   torso.rotation.z=m.sway*Math.sin(t*1.6)-m.lean+.026*wink;
   fox.left.rotation.z=Math.min(-.32,-.48+.045*breath+.12*Math.sin(8*t)*Number(dancing));
   for(const [i,s] of [-1,1].entries()){
    boots[i].position.set(s*.316,-.75,0);boots[i].rotation.set(0,0,0);
    thighs[i].position.set(s*.316,-.75,0);thighs[i].scale.y=1;thighs[i].rotation.set(0,0,0);
   }
  }

  if(!dancing && !idleActive){
   artist.rotation.y=damp(artist.rotation.y,drawing?.24:cur.turnY,7.5,stepDt);
   artist.position.x=damp(artist.position.x,baseArtistPos.x+(drawing?.23:0),6,stepDt);
  }

  if(!drawing && !idleActive && !dancing){
   head.rotation.set(
    cur.headRx+.10*smoothEnergy+.12*tired+.072*wink+.12*laugh*chuckle,
    cur.headRy,
    cur.headRz+.148*wink-.06*surprise
   );
  }

  // Secondary weighted spring physics on ears, hair, fringe, earrings & tail.
  const velHeadRx=(head.rotation.x-prevHeadRx)/stepDt;
  const velHeadRy=(head.rotation.y-prevHeadRy)/stepDt;
  const velHeadRz=(head.rotation.z-prevHeadRz)/stepDt;
  const velPelvisY=(pelvis.position.y-prevPelvisY)/stepDt;
  const velPelvisX=(pelvis.position.x-prevPelvisX)/stepDt;
  prevHeadRx=head.rotation.x;prevHeadRy=head.rotation.y;prevHeadRz=head.rotation.z;
  prevPelvisY=pelvis.position.y;prevPelvisX=pelvis.position.x;

  [spr.hairBx,spr.hairBvx]=spring(spr.hairBx,clamp(.12*velHeadRx-.08*velPelvisY-.18*head.rotation.x,-.28,.35),spr.hairBvx,75,8.5,stepDt);
  [spr.hairBz,spr.hairBvz]=spring(spr.hairBz,clamp(-.10*velHeadRy-.14*velHeadRz-.12*velPelvisX,-.28,.28),spr.hairBvz,72,8.0,stepDt);
  hairBack.rotation.set(spr.hairBx,0,spr.hairBz);

  for(const [i,s] of [-1,1].entries()){
   const tx=clamp(.08*velHeadRx-.09*velPelvisY-.08*head.rotation.x,-.22,.26);
   const tz=clamp(s*.08*Math.max(0,-velPelvisY)-.10*velHeadRz-.08*velPelvisX,-.24,.24);
   if(i===0){
    [spr.hairLx,spr.hairLvx]=spring(spr.hairLx,tx,spr.hairLvx,82,8.8,stepDt);
    [spr.hairLz,spr.hairLvz]=spring(spr.hairLz,tz,spr.hairLvz,82,8.8,stepDt);
    hairSides[0].rotation.set(spr.hairLx,0,spr.hairLz);
   }else{
    [spr.hairRx,spr.hairRvx]=spring(spr.hairRx,tx,spr.hairRvx,82,8.8,stepDt);
    [spr.hairRz,spr.hairRvz]=spring(spr.hairRz,tz,spr.hairRvz,82,8.8,stepDt);
    hairSides[1].rotation.set(spr.hairRx,0,spr.hairRz);
   }
  }

  [spr.fringeX,spr.fringeVx]=spring(spr.fringeX,clamp(.06*velHeadRx-.06*velPelvisY,-.14,.18),spr.fringeVx,95,9.5,stepDt);
  [spr.fringeZ,spr.fringeVz]=spring(spr.fringeZ,clamp(-.07*velHeadRz-.05*velHeadRy,-.16,.16),spr.fringeVz,95,9.5,stepDt);
  fringe.rotation.set(spr.fringeX,0,spr.fringeZ);

  [spr.ringX,spr.ringVx]=spring(spr.ringX,clamp(.10*velHeadRx-.08*velPelvisY,-.32,.32),spr.ringVx,65,6.0,stepDt);
  [spr.ringZ,spr.ringVz]=spring(spr.ringZ,clamp(-.14*velHeadRz-.12*velHeadRy-.12*velPelvisX,-.35,.35),spr.ringVz,65,6.0,stepDt);
  for(const er of earrings)er.rotation.set(spr.ringX,0,spr.ringZ);

  for(const [i,ear] of ears.entries()){
   const s=i?1:-1;
   const twitch=Math.max(0,Math.cos(t*1.52+i*1.74))**22;
   const targetEz=s*(-.05+.04*Math.sin(t*2.1+i)+.18*twitch+cur.earPerk-.22*surprise-.20*tired)-.08*velHeadRz;
   const targetEx=.08*Math.cos(t*2+i)+.14*wink-.08*velPelvisY+.06*velHeadRx;
   if(i===0){
    [spr.earLx,spr.earLvx]=spring(spr.earLx,targetEx,spr.earLvx,115,10.5,stepDt);
    [spr.earLz,spr.earLvz]=spring(spr.earLz,targetEz,spr.earLvz,115,10.5,stepDt);
    ear.rotation.set(spr.earLx,0,spr.earLz);
   }else{
    [spr.earRx,spr.earRvx]=spring(spr.earRx,targetEx,spr.earRvx,115,10.5,stepDt);
    [spr.earRz,spr.earRvz]=spring(spr.earRz,targetEz,spr.earRvz,115,10.5,stepDt);
    ear.rotation.set(spr.earRx,0,spr.earRz);
   }
  }

  const tailTargetZ=.07+evalOut.tailWag+.05*breath+.18*surprise-.10*velPelvisY;
  const tailTargetY=.22*Math.sin(t*1.42)+.12*(drawing?1:0)-.12*velPelvisX;
  [spr.tailZ,spr.tailVz]=spring(spr.tailZ,tailTargetZ,spr.tailVz,60,7.2,stepDt);
  [spr.tailY,spr.tailVy]=spring(spr.tailY,tailTargetY,spr.tailVy,58,7.0,stepDt);
  if(!idleActive){
   tail.rotation.z=spr.tailZ;
   tail.rotation.y=spr.tailY;
  }

  // Facial coordination: blink + squint + brows + mouth.
  if(t>=nextBlink){
   blinkUntil=t+.16;
   pendingDoubleBlink=!pendingDoubleBlink && Math.random()<.19;
   nextBlink=t+(pendingDoubleBlink?.28:m.blinkMin+Math.random()*(m.blinkMax-m.blinkMin));
  }
  const blink=Math.sin(Math.PI*clamp((blinkUntil-t)/.16));
  eyes.forEach((eye,i)=>{
   eye.position.x=(i?1:-1)*.255+eyeOffsetX;
   eye.position.y=-.054+eyeOffsetY;
   const closed=Math.max(blink,i?0:1.3*wink,.83*laugh,cur.eyeSquint);
   eye.scale.y=Math.max(.055,cur.eyeOpen+.16*surprise-.24*tired-closed);
  });
  browL.position.y=browR.position.y=cur.browY+.04*surprise+.021*smoothEnergy-.012*tired;
  browL.rotation.z=cur.browRzL-.18*wink;
  browR.rotation.z=cur.browRzR+.10*wink+.074*surprise;
  mouth.scale.set(
   cur.mouthSx+.17*smoothWidth-.23*surprise+.12*wink,
   Math.max(.45,cur.mouthSy+1.42*smoothEnergy+.55*surprise+.55*laugh*chuckle),
   1
  );

  painting=drawing&&!dancing;
  performing=idleActive;
  if(!drawing && !idleActive){
   tip.set(cur.tipX,cur.tipY,cur.tipZ);
   tip.y+=.31*Number(dancing)*Math.sin(t*9);
   tip.multiplyScalar(artist.scale.x).add(artist.position);
  }
  return voice.speaking;
 }

 // Solve in the artist's coordinates. Both arm segments meet at the elbow.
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
  shoulder.set(.335,pelvis.position.y+torso.position.y+.475,.013);
  const dx=end.x-shoulder.x,dy=end.y-shoulder.y;
  const angle=painting?Math.atan2(Math.max(.25,dx),dy+.16):.38+.045*Math.sin(end.y*10);
  brushAngle=damp(brushAngle,angle,16,dt);
  direction.set(Math.sin(brushAngle),Math.cos(brushAngle),painting?Math.min(-.18,end.z-.33):0).normalize();
  brush.scale.y=painting?clamp((end.distanceTo(shoulder)-.74)/.885,1,1.94):1;
  hand.position.copy(end).addScaledVector(direction,-.885*brush.scale.y);
  if(!painting && !performing){
   hand.position.x=Math.max(.56,hand.position.x);
   hand.position.z=Math.max(.18,hand.position.z);
   hand.position.y=Math.max(-.62,hand.position.y);
  }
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
  say,emote,lookAt,setMood,setAnchor,setColors,react,attachVoice,unlockAudio,setCaptionHook,
  playAnim,getAnimState:()=>({name:animName,phase:animPhase}),update,updateLimb};
}
