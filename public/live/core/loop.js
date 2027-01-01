import * as T from '/three.js';
import {idleDirector} from '/idle.js';
import {buildSky} from '/sky.js';
import {createRig} from '/core/rig.js';
import {createSceneManager} from '/scenes/manager.js';

const stage=document.querySelector('main');
const caption=document.querySelector('#caption');
const viewerCard=document.querySelector('#viewerCard');
const telemetry=document.querySelector('#telemetry');

const scene=new T.Scene();
const camera=new T.OrthographicCamera(-3,3,5,-5,.1,50);
camera.position.set(0,2,11);
camera.lookAt(0,.1,0);

const mobile=new URLSearchParams(location.search).has('movil');

function createRenderer(){
 const attempts=mobile?[
  ()=>new T.WebGLRenderer({antialias:false,precision:'mediump',powerPreference:'default'}),
  ()=>new T.WebGLRenderer({antialias:false,precision:'mediump',failIfMajorPerformanceCaveat:false}),
  ()=>new T.WebGL1Renderer({antialias:false,precision:'mediump',failIfMajorPerformanceCaveat:false})
 ]:[
  ()=>new T.WebGLRenderer({antialias:true,powerPreference:'high-performance'}),
  ()=>new T.WebGLRenderer({antialias:false,powerPreference:'default'}),
  ()=>new T.WebGLRenderer({antialias:false,failIfMajorPerformanceCaveat:false}),
  ()=>new T.WebGL1Renderer({antialias:false,failIfMajorPerformanceCaveat:false})
 ];
 for(const make of attempts){
  try{return make();}catch{}
 }
 return null;
}

const renderer=createRenderer();
if(!renderer){
 if(caption){
  caption.textContent='No se pudo iniciar WebGL en este navegador. Cierra otras pestañas o activa la aceleración gráfica.';
  caption.classList.add('show');
 }
 throw Error('No se pudo crear ningún contexto WebGL');
}
renderer.setPixelRatio(Math.min(devicePixelRatio,mobile?1:1.6));
renderer.toneMapping=T.ACESFilmicToneMapping;
renderer.toneMappingExposure=1.06;
let contextLost=false,contextLostTimer=null;
renderer.domElement.addEventListener('webglcontextlost',e=>{
 e.preventDefault();
 contextLost=true;
 renderer.domElement.style.visibility='hidden';
 if(caption){
  caption.textContent='Reconectando gráficos 3D...';
  caption.classList.add('show');
 }
 clearTimeout(contextLostTimer);
 contextLostTimer=setTimeout(()=>{
  const now=Date.now();
  let last=0;
  try{last=Number(sessionStorage.getItem('fox-gl-reload')||0);}catch{}
  if(now-last>15000){
   try{sessionStorage.setItem('fox-gl-reload',String(now));}catch{}
   location.reload();
  }else if(caption){
   caption.textContent='El navegador cerró los gráficos 3D. Cierra otras pestañas y recarga.';
   caption.classList.add('show');
  }
 },1800);
},false);
renderer.domElement.addEventListener('webglcontextrestored',()=>{
 clearTimeout(contextLostTimer);
 contextLost=false;
 renderer.domElement.style.visibility='visible';
 caption?.classList.remove('show');
},false);
addEventListener('pagehide',e=>{if(!e.persisted){try{renderer.dispose();renderer.forceContextLoss();}catch{}}},{once:true});
stage.prepend(renderer.domElement);
scene.background=new T.Color(0x44354b);

const light=new T.DirectionalLight(0xffe5bc,2.5);
light.position.set(-3,6,6);
const rim=new T.DirectionalLight(0x7fb0ff,1.0);
rim.position.set(4,3,-4);
const hemi=new T.HemisphereLight(0xffecd9,0x6e5977,1.45);
const party=new T.PointLight(0xff4fd8,0,10,2);
party.position.set(0,2.5,2.2);
scene.add(light,rim,hemi,party);
const lights={light,rim,hemi,party};

const sky=buildSky(scene);
const rig=createRig(T);
scene.add(rig.troupe);

// Shared easel group so every scene supports portrait drawing & clues.
const easelGroup=new T.Group();
scene.add(easelGroup);
function easelBox(x,y,z,w,h,d,color){
 const m=new T.Mesh(new T.BoxGeometry(w,h,d),new T.MeshStandardMaterial({color,roughness:.58,metalness:.06}));
 m.position.set(x,y,z);
 easelGroup.add(m);
 return m;
}
easelBox(0,0,0,2.12,2.44,.14,0xe5b177);
for(const x of [-.77,.73])easelBox(x,-1.36,0,.1,1.3,.12,0xc18758);
const sticky=easelBox(.85,1.02,.085,.34,.34,.012,0xf6da73);
sticky.rotation.z=-.09;
easelGroup.position.set(.67,.36,0);

const paper=document.createElement('canvas');
paper.width=384;paper.height=440;
const ctx=paper.getContext('2d');
const texture=new T.CanvasTexture(paper);
texture.colorSpace=T.SRGBColorSpace;
const page=new T.Mesh(new T.PlaneGeometry(1.96,2.27),new T.MeshBasicMaterial({map:texture}));
page.position.set(0,0,.08);
easelGroup.add(page);

function pencilPortrait(input){
 const size=input.width;
 const small=document.createElement('canvas');
 small.width=small.height=Math.round(size/2);
 small.getContext('2d').drawImage(input,0,0,small.width,small.height);
 function sheet(){
  const canvas=document.createElement('canvas');
  canvas.width=canvas.height=size;
  return canvas;
 }
 const outline=sheet(),color=sheet();
 const paint=color.getContext('2d');
 paint.drawImage(small,0,0,size,size);
 const pixels=paint.getImageData(0,0,size,size);
 const lines=outline.getContext('2d').createImageData(size,size);
 const luminance=new Float32Array(size*size);
 for(let i=0;i<luminance.length;i++){
  const k=i*4,rgb=pixels.data;
  luminance[i]=.299*rgb[k]+.587*rgb[k+1]+.114*rgb[k+2];
 }
 const paperTone=[255,242,217],graphite=[61,44,53];
 for(let y=0;y<size;y++)for(let x=0;x<size;x++){
  const i=y*size+x,k=i*4,lum=luminance[i];
  const dx=luminance[y*size+Math.min(size-1,x+2)]-luminance[y*size+Math.max(0,x-2)];
  const dy=luminance[Math.min(size-1,y+2)*size+x]-luminance[Math.max(0,y-2)*size+x];
  const edge=Math.min(.85,Math.max(0,(Math.hypot(dx,dy)-9)/80));
  const shade=(255-lum)/255;
  const fiber=Math.sin(y*.11)+.6*Math.sin(x*.13);
  const strokes=Math.max(0,Math.cos((x+.64*y+fiber)*1.16))**3;
  const cross=Math.max(0,Math.cos((x-.82*y+fiber)*.96))**4;
  const grain=((Math.imul(i+1,2654435761)>>>19)/8192-.5)*7;
  const pencil=Math.min(.92,edge+strokes*shade*.35+cross*Math.max(0,shade-.55)*.5);
  for(let c=0;c<3;c++){
   const pigment=Math.round(pixels.data[k+c]/23)*23;
   const wash=.62*pigment+.38*paperTone[c];
   lines.data[k+c]=paperTone[c]*(1-pencil)+graphite[c]*pencil+grain;
   pixels.data[k+c]=wash*(1-pencil)+graphite[c]*pencil+grain;
  }
  lines.data[k+3]=pixels.data[k+3]=255;
 }
 outline.getContext('2d').putImageData(lines,0,0);
 paint.putImageData(pixels,0,0);
 return {outline,color};
}

let sketchIndex=0;
function drawSketch(index){
 ctx.fillStyle='#fff2d9';ctx.fillRect(0,0,384,440);
 ctx.strokeStyle='#9b745d';ctx.fillStyle='#7e5848';ctx.lineWidth=2.4;
 ctx.font='italic 20px Georgia';ctx.textAlign='center';
 const s=index%6;
 if(s===0){
  ctx.beginPath();ctx.arc(192,205,60,0,Math.PI*2);ctx.stroke();
  ctx.beginPath();ctx.ellipse(192,205,104,21,-.35,0,Math.PI*2);ctx.stroke();
  ctx.beginPath();ctx.moveTo(192,145);ctx.lineTo(192,110);ctx.lineTo(222,120);ctx.lineTo(192,130);ctx.stroke();
  ctx.fillText('S.O.S.',192,310);
 }else if(s===1){
  ctx.strokeRect(128,118,128,196);
  ctx.beginPath();ctx.arc(236,216,6,0,Math.PI*2);ctx.stroke();
  ctx.beginPath();ctx.moveTo(76,216);ctx.lineTo(118,216);ctx.lineTo(106,206);ctx.moveTo(118,216);ctx.lineTo(106,226);ctx.stroke();
  ctx.fillText('¿PUERTA?',192,348);
 }else if(s===2){
  for(let g=0;g<3;g++){
   const bx=92+g*72;
   for(let i=0;i<4;i++){ctx.beginPath();ctx.moveTo(bx+i*12,175);ctx.lineTo(bx+i*12,225);ctx.stroke();}
   ctx.beginPath();ctx.moveTo(bx-6,218);ctx.lineTo(bx+44,182);ctx.stroke();
  }
  ctx.fillText('DÍAS EN ÓRBITA',192,276);
 }else if(s===3){
  ctx.beginPath();ctx.roundRect(142,190,88,80,10);ctx.stroke();
  ctx.beginPath();ctx.arc(230,228,18,-Math.PI/2,Math.PI/2);ctx.stroke();
  for(let i=0;i<3;i++){ctx.beginPath();ctx.moveTo(164+i*22,176);ctx.quadraticCurveTo(156+i*22,155,170+i*22,138);ctx.stroke();}
  ctx.fillText('EXTRAÑO LA TIERRA',192,315);
 }else if(s===4){
  ctx.beginPath();ctx.moveTo(192,110);ctx.lineTo(220,245);ctx.lineTo(164,245);ctx.closePath();ctx.stroke();
  ctx.beginPath();ctx.moveTo(174,245);ctx.lineTo(162,275);ctx.lineTo(192,245);ctx.moveTo(192,245);ctx.lineTo(192,282);ctx.moveTo(210,245);ctx.lineTo(222,275);ctx.stroke();
  ctx.fillText('PLAN B: PINCEL COHETE',192,324);
 }else{
  ctx.beginPath();ctx.arc(192,205,46,0,Math.PI*2);ctx.stroke();
  ctx.beginPath();ctx.arc(192,205,28,0,Math.PI*2);ctx.stroke();
  ctx.fillText('NO TOCAR',192,288);
 }
 for(const [x,y,r] of [[95,95,5],[289,102,4],[298,350,6],[84,335,3]]){
  ctx.beginPath();ctx.moveTo(x-r,y);ctx.lineTo(x+r,y);ctx.moveTo(x,y-r);ctx.lineTo(x,y+r);ctx.stroke();
 }
 ctx.textAlign='start';
 texture.needsUpdate=true;
}
function idlePaper(advance=false){
 const study=sceneManager.instance?.study;
 if(advance)sketchIndex=(sketchIndex+1)%(study?7:6);
 if(study){
  study(ctx,sketchIndex);
  texture.needsUpdate=true;
 }else drawSketch(sketchIndex%6);
}
function drawClue(viewerName,commentText){
 ctx.fillStyle='#fff2d9';ctx.fillRect(0,0,384,440);
 ctx.strokeStyle='#8e6451';ctx.fillStyle='#5c3932';ctx.lineWidth=2.5;
 ctx.font='italic 22px Georgia';ctx.textAlign='center';
 ctx.fillText('PISTA DEL CHAT',192,90);
 ctx.strokeRect(48,122,288,180);
 ctx.font='600 22px system-ui';
 ctx.fillText('@'+String(viewerName||'amigo').slice(0,22),192,165);
 ctx.font='italic 19px Georgia';
 const snippet=String(commentText||'').slice(0,26);
 ctx.fillText(snippet,192,225,250);
 ctx.beginPath();ctx.arc(192,350,24,0,Math.PI*2);ctx.stroke();
 ctx.fillText('?',192,357);
 ctx.textAlign='start';
 texture.needsUpdate=true;
}

let captionTimer,viewerTimer,witnessCounter=0,chunkTimers=[];
function chunkCaption(text,max=58){
 const clean=String(text).replace(/\s+/g,' ').trim();
 const parts=clean.match(/[^.!?…]+[.!?…]*\s*/g)||[clean];
 const out=[];
 let cur='';
 for(const p of parts){
  const piece=p.trim();
  if(!piece)continue;
  const joined=(cur+' '+piece).trim();
  if(joined.length<=max)cur=joined;
  else{if(cur)out.push(cur);cur=piece;}
 }
 if(cur)out.push(cur);
 const final=[];
 for(const c of out){
  if(c.length<=max*1.35){final.push(c);continue;}
  let line='';
  for(const w of c.split(' ')){
   if(line && (line+' '+w).length>max){final.push(line);line=w;}
   else line=(line+' '+w).trim();
  }
  if(line)final.push(line);
 }
 return final;
}
function clearCaptionTimers(){
 clearTimeout(captionTimer);
 chunkTimers.forEach(clearTimeout);
 chunkTimers=[];
}
// Muestra el texto de a un fragmento corto a la vez, al ritmo del habla.
function showCaption(text,seconds=6){
 if(!caption)return;
 clearCaptionTimers();
 if(!text){caption.classList.remove('show');return;}
 const rate=(settings?.voiceSpeed??120)/100;
 const chunks=chunkCaption(text);
 let at=0;
 chunks.forEach(c=>{
  const when=at;
  chunkTimers.push(setTimeout(()=>{
   caption.textContent=c;
   caption.classList.add('show');
   caption.classList.remove('pop');
   void caption.offsetWidth;
   caption.classList.add('pop');
  },when));
  at+=Math.max(1300,c.length*58/rate);
 });
 captionTimer=setTimeout(()=>caption.classList.remove('show'),Math.max(at+900,seconds*1000*.5));
}

function celebrate(){
 sky.pulse();
 const shower=document.createElement('div');
 shower.className='celebration';
 stage.append(shower);
 const at=(x,y,angle)=>'translate('+x+'px,'+y+'px) rotate('+angle+'deg)';
 const w=shower.clientWidth,h=shower.clientHeight;
 for(let i=0;i<80;i++){
  const spark=document.createElement('span');
  shower.append(spark);
  spark.textContent=i%4?'✦':'★';
  spark.style.color=['#ffd263','#ff955c','#fffacd','#87faff'][i%4];
  spark.style.fontSize=w*(.02+Math.random()*.036)+'px';
  const x=w*Math.random();
  spark.animate([
   {transform:at(w*(i%2?.03:.94),h*.86,0),opacity:0},
   {transform:at(x,h*Math.random()*.36,180),opacity:1,offset:.38},
   {transform:at(x+.1*w*Math.sin(i),h,440),opacity:0}
  ],{duration:2550+Math.random()*1600,delay:Math.random()*950});
 }
 setTimeout(()=>shower.remove(),5200);
}

function showViewer(job){
 if(!viewerCard || !job?.name)return;
 clearTimeout(viewerTimer);
 witnessCounter++;
 viewerCard.replaceChildren();
 const stamp=document.createElement('span');
 stamp.className='stamp';
 if(job.avatar){
  const photo=new Image();photo.alt='';photo.src=job.avatar;
  photo.onerror=()=>photo.remove();
  viewerCard.append(photo);
 }
 viewerCard.classList.toggle('gift',job.type==='gift');
 stamp.textContent=job.type==='gift'?'★ ¡Gracias!':job.cmd==='pintame'?'RETRATO':'TESTIGO #'+(job.witness||witnessCounter);
 viewerCard.append(stamp);
 const info=document.createElement('span');
 info.className='vtext';
 const b=document.createElement('b');
 b.textContent='@'+String(job.name).replace(/^@/,'').slice(0,24);
 info.append(b);
 const detail=job.type==='gift'?(' · '+(job.gift||'regalo'))
  :job.type==='request'?' · en el lienzo'
  :job.type==='follow'?' · follow'
  :job.comment?(': '+String(job.comment).slice(0,34)+(job.comment.length>34?'…':''))
  :' · entró';
 info.append(document.createTextNode(detail));
 viewerCard.append(info);
 viewerCard.classList.add('show');
 viewerTimer=setTimeout(()=>viewerCard.classList.remove('show'),5200);
}

let portraitCount=0,commandCount=0,worldState={fianza:100,mood:'esperanzado',scene:'taller',portraits:0};
const sessionStart=Date.now();
const hint=stage.querySelector('#hint b');
const prompts=['píntame','baila','cubo','café','estrella','susto'];
function updateTelemetry(){
 if(!telemetry)return;
 const s=Math.floor((Date.now()-sessionStart)/1000);
 const prompt=prompts[Math.floor(s/7)%prompts.length];
 if(hint.textContent!==prompt){
  hint.textContent=prompt;
  hint.animate([{opacity:0},{opacity:1}],350);
 }
 const mm=String(Math.floor(s/60)).padStart(2,'0');
 const ss=String(s%60).padStart(2,'0');
 const fianza=worldState.fianza??100;
 telemetry.textContent='FIANZA '+fianza+' · '+mm+':'+ss;
}
setInterval(updateTelemetry,1000);
updateTelemetry();

function visibleGold(hex){
 const n=parseInt(String(hex||'').replace('#',''),16);
 if(Number.isNaN(n))return '#edbf75';
 const r=(n>>16)&255,g=(n>>8)&255,b=n&255;
 return (0.299*r+0.587*g+0.114*b)>70?hex:'#edbf75';
}

let generation,settings,activity;
const voice=new Audio();
voice.preservesPitch=true;
rig.attachVoice(voice);

const ambient=new Audio('/tinta.mp3');
ambient.loop=true;
ambient.preload='auto';
let currentAmbientSrc='/tinta.mp3';
ambient.addEventListener('error',()=>{
 if(currentAmbientSrc!=='/tinta.mp3'){
  currentAmbientSrc='/tinta.mp3';
  ambient.src='/tinta.mp3';
  syncAmbient();
 }
});
function syncAmbient(){
 const level=(settings?.ambientVolume??0)/100;
 ambient.volume=level*(voice.paused || voice.ended?1:.20);
 if(!level || document.hidden){ambient.pause();return;}
 if(ambient.paused)ambient.play().catch(()=>{});
}
document.addEventListener('visibilitychange',syncAmbient);

let music;
function sfx(kind){
 if(!soundReady || !(settings?.ambientVolume>0))return;
 try{
  music??=new AudioContext();
  music.resume().catch(()=>{});
  const now=music.currentTime,osc=music.createOscillator(),gain=music.createGain();
  if(kind==='knock'){
   osc.type='triangle';osc.frequency.setValueAtTime(145,now);osc.frequency.exponentialRampToValueAtTime(62,now+.065);
   gain.gain.setValueAtTime(.07,now);gain.gain.exponentialRampToValueAtTime(.001,now+.07);
   osc.connect(gain).connect(music.destination);osc.start(now);osc.stop(now+.08);
  }else if(kind==='radio'){
   osc.type='sine';osc.frequency.setValueAtTime(1180,now);osc.frequency.setValueAtTime(860,now+.05);
   gain.gain.setValueAtTime(.04,now);gain.gain.exponentialRampToValueAtTime(.001,now+.12);
   osc.connect(gain).connect(music.destination);osc.start(now);osc.stop(now+.13);
  }else if(kind==='whoosh'){
   osc.type='sine';osc.frequency.setValueAtTime(340,now);osc.frequency.exponentialRampToValueAtTime(680,now+.22);
   gain.gain.setValueAtTime(.045,now);gain.gain.exponentialRampToValueAtTime(.001,now+.24);
   osc.connect(gain).connect(music.destination);osc.start(now);osc.stop(now+.25);
  }else if(kind==='stamp'){
   osc.type='square';osc.frequency.setValueAtTime(180,now);osc.frequency.exponentialRampToValueAtTime(55,now+.08);
   gain.gain.setValueAtTime(.06,now);gain.gain.exponentialRampToValueAtTime(.001,now+.09);
   osc.connect(gain).connect(music.destination);osc.start(now);osc.stop(now+.1);
  }else if(kind==='alarm'){
   osc.type='sawtooth';osc.frequency.setValueAtTime(540,now);osc.frequency.setValueAtTime(420,now+.12);
   gain.gain.setValueAtTime(.035,now);gain.gain.exponentialRampToValueAtTime(.001,now+.25);
   osc.connect(gain).connect(music.destination);osc.start(now);osc.stop(now+.26);
  }
 }catch{}
}
rig.sfx=sfx;

const dubstep=new Audio('/fox-dubstep.ogg');
const sketch=paper.cloneNode();
let sketching=false;
const idle=idleDirector(rig.troupe,voice,{
 head:rig.head,
 sfx,
 onSpeak:(audioEl,text)=>rig.say(audioEl,text),
 onCaption:showCaption,
 onDance(){
  dubstep.currentTime=0;dubstep.volume=.36;
  dubstep.play().catch(()=>showAudioUnlock());
 },
 onSketch(p){
  if(!sketching){
   sketching=true;
   sketchIndex=(sketchIndex+1)%7;
   sceneManager.instance.study(sketch.getContext('2d'),sketchIndex);
   ctx.fillStyle='#ffedc9';ctx.fillRect(0,0,384,440);
  }
  const h=Math.max(1,Math.min(440,Math.ceil((p-.05)/.86*440)));
  ctx.drawImage(sketch,0,0,384,h,0,0,384,h);
  texture.needsUpdate=true;
 },
 onIdleEnd(){
  dubstep.pause();
  if(sketching){sketching=false;idlePaper();}
  sceneManager.instance?.onIdleEnd?.();
 },
 onAudioBlocked:()=>showAudioUnlock()
});

function applySceneVisuals(sceneDef,sceneInst){
 if(!sceneDef)return;
 // Update HUD tag & commands without removing #telemetry or changing IDs.
 const tagEl=stage.querySelector('header .meta .tag:not(#telemetry)');
 if(tagEl && sceneDef.hud?.tag){
  let dot=tagEl.querySelector('.dot');
  tagEl.replaceChildren();
  if(dot)tagEl.append(dot);
  else{dot=document.createElement('span');dot.className='dot';tagEl.append(dot);}
  tagEl.append(document.createTextNode(sceneDef.hud.tag));
 }
 const workshop=sceneDef.id==='taller';
 stage.classList.toggle('workshop',workshop);
 const shadows=workshop && !mobile;
 if(renderer.shadowMap.enabled!==shadows){
  renderer.shadowMap.enabled=shadows;
  renderer.shadowMap.type=T.PCFSoftShadowMap;
  rig.artist.traverse(o=>{if(o.isMesh&&!o.material.transparent)o.castShadow=o.receiveShadow=shadows;});
 }
 if(settings){
  stage.querySelector('h1').textContent=workshop&&settings.title==='Taller Órbita'?'El taller de Fox':settings.title;
  stage.querySelector('header p').textContent=workshop&&settings.subtitle==='Residencia artística involuntaria · Fianza activa'?'Pintura en órbita':settings.subtitle;
 }
 if(workshop && tagEl?.lastChild)tagEl.lastChild.textContent='En vivo';
 // Keep the same paper texture and event pipeline in the custom workshop frame.
 easelGroup.scale.setScalar(sceneInst?.easelScale||1);
 for(const part of easelGroup.children)if(part!==page)part.visible=!workshop;
 // Easel placement per scene anchor.
 const ea=sceneDef.anchors?.easel;
 if(ea===null){easelGroup.visible=false;}
 else if(Array.isArray(ea)){easelGroup.visible=true;easelGroup.position.set(ea[0],ea[1],ea[2]);}

 // Apply sky: taller respects settings completely; other scenes use their sky palette with settings.motion.
 if(settings){
  const effectiveSky=sceneDef.id==='taller'
   ?settings
   :{...settings,background:sceneDef.sky?.background||settings.background,accent:sceneDef.sky?.accent||settings.accent,sky:sceneDef.sky?.mode||settings.sky};
  sky.apply(effectiveSky);
  const gold=visibleGold(effectiveSky.accent);
  sceneInst?.applySettings?.(settings,gold);
 }
}

const sceneManager=createSceneManager({
 T,threeScene:scene,stage,lights,rig,
 onSwap:(sceneDef,sceneInst,reason)=>{
  showCaption('');
  if(reason!=='init')camera.zoom=1.14;
  idle.setScene({id:sceneDef.id,routines:sceneInst?.routines||{},lines:sceneDef.lines});
  const wasWorkshop=stage.classList.contains('workshop');
  applySceneVisuals(sceneDef,sceneInst);
  if(!drawing && (wasWorkshop||sceneInst?.study)){
   sketchIndex=0;idlePaper();
  }
  if(sceneDef.ambient && sceneDef.ambient!==currentAmbientSrc){
   currentAmbientSrc=sceneDef.ambient;
   ambient.src=sceneDef.ambient;
   syncAmbient();
  }
  if(reason!=='init' && sceneDef.intro){
   showCaption(sceneDef.intro,5.5);
  }
 }
});

void sceneManager.go('taller',{instant:true,reason:'init'});

const stream=new EventSource('/stream');
stream.addEventListener('state',e=>{
 const state=JSON.parse(e.data);
 if(activity!==state.activity || generation!==state.generation)idle.activity();
 activity=state.activity;
 if(generation && state.generation!==generation){
  waiting.length=0;voice.pause();showCaption('');
 }
 generation=state.generation;settings=state.settings;syncAmbient();
 const rate=(settings?.voiceSpeed??120)/100;
 voice.defaultPlaybackRate=rate;voice.playbackRate=rate;voice.preservesPitch=true;

 const header=stage.querySelector('header');
 header.querySelector('h1').textContent=settings.title;
 header.querySelector('p').textContent=settings.subtitle;
 header.classList.toggle('modern',settings.typography==='modern');
 header.classList.toggle('center',settings.align==='center');
 const gold=visibleGold(settings.accent);
 stage.style.setProperty('--ink',settings.ink);
 stage.style.setProperty('--gold',gold);
 rig.setColors(settings);

 applySceneVisuals(sceneManager.current,sceneManager.instance);
});

stream.addEventListener('world',e=>{
 const w=JSON.parse(e.data);
 worldState={...worldState,...w};
 if(w.mood){rig.setMood(w.mood);idle.setMood(w.mood);}
 if(typeof w.portraits==='number')portraitCount=w.portraits;
 updateTelemetry();
});

stream.addEventListener('reaction',e=>{
 const r=JSON.parse(e.data);
 if(r.type==='libertad'){celebrate();showCaption('¡Fianza pagada! Hoy pintamos libres.',5);rig.react('gift');}
 else if(r?.type)rig.react(r.type);
});

const resize=new ResizeObserver(()=>{
 const w=stage.clientWidth,h=stage.clientHeight;
 if(!w || !h)return;
 camera.top=3*h/w;camera.bottom=-camera.top;camera.updateProjectionMatrix();renderer.setSize(w,h);
});
resize.observe(stage);
idlePaper(false);

const flight=new T.Mesh(page.geometry.clone(),page.material.clone());
scene.add(flight);
flight.visible=false;
const gallery=[];
const galleryCapacity=12;
let nextSlot=0;
const targetPosition=new T.Vector3();

function orbit(slot,t,out){
 const phase=slot*2.399963;
 const angle=t*(.066+.006*(slot%3))+phase;
 if(sceneManager.current?.id==='taller'){
  // Keep the orbit in front of the window and clear of the lower chat area.
  return out.set(2.21*Math.sin(angle),3.13+.47*Math.cos(angle),-.56+.19*Math.cos(angle));
 }
 const x=.80*Math.sin(angle);
 const y=.78*Math.cos(angle*.83+phase*.48)+.055*Math.sin(angle*2.1);
 out.set(camera.right*x,camera.top*y,-17.5-(slot%3)*1.15);
 return camera.localToWorld(out);
}
function cardScale(slot){return [.44,.38,.32][slot%3];}
function floatPortrait(card,slot,t){
 orbit(slot,t,card.position);
 card.quaternion.copy(camera.quaternion);
 card.rotateZ(.09*Math.sin(t*.28+slot));
 card.rotateY(.16*Math.sin(t*.22+slot));
}
function framePortrait(slot,t){
 const canvas=paper.cloneNode();canvas.getContext('2d').drawImage(paper,0,0);
 const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;
 const card=new T.Mesh(flight.geometry,new T.MeshBasicMaterial({map}));
 card.scale.setScalar(cardScale(slot));
 const previous=gallery[slot];
 if(previous){scene.remove(previous);previous.material.map.dispose();previous.material.dispose();}
 gallery[slot]=card;scene.add(card);floatPortrait(card,slot,t);
}

let drawing=null;
async function draw(job){
 const src=document.createElement('canvas');src.width=src.height=320;
 const c=src.getContext('2d');
 try{
  if(!job.avatar)throw Error('Sin foto');
  const image=new Image();image.crossOrigin='anonymous';image.src=job.avatar;await image.decode();
  const size=Math.min(image.width,image.height);
  c.drawImage(image,(image.width-size)/2,(image.height-size)/2,size,size,0,0,320,320);
 }catch{
  const letters=Array.from(job.name||'Fox');
  const seed=letters.reduce((a,b)=>(a*31+b.codePointAt(0))>>>0,0);
  c.fillStyle='#14204c';c.fillRect(0,0,320,320);
  c.translate(160,160);
  const petals=7+seed%9;
  for(let i=0;i<petals;i++){
   c.rotate(2*Math.PI/petals);
   c.fillStyle='hsl('+((seed+i*6)%360)+' 86% 60%)';
   c.beginPath();c.ellipse(0,91,22,56,.18,0,2*Math.PI);c.fill();
  }
  c.resetTransform();c.fillStyle='#ffdf87';c.font='bold 90px Georgia';c.textAlign='center';
  c.fillText(letters[0].toUpperCase(),160,190,105);
 }
 drawing={job,slot:nextSlot++%galleryCapacity,framed:false,whooshed:false,portrait:pencilPortrait(src),start:performance.now()/1000,config:{...settings}};
 portraitCount++;updateTelemetry();
}

const waiting=[];
let preparing=false;

document.addEventListener('visibilitychange',()=>idle.interrupt());
for(const event of ['playing','ended','pause'])voice.addEventListener(event,syncAmbient);
voice.addEventListener('error',()=>{voice.pause();});
voice.addEventListener('ended',()=>{clearCaptionTimers();captionTimer=setTimeout(()=>caption?.classList.remove('show'),1300);});

let soundReady=!mobile;
let audioUnlockBtn=null;
function showAudioUnlock(){
 if(mobile || audioUnlockBtn)return;
 audioUnlockBtn=document.createElement('button');
 audioUnlockBtn.textContent='Tocar para activar voz';
 audioUnlockBtn.style.cssText='position:fixed;bottom:14px;right:14px;padding:10px 16px;border:2px solid #e6aa53;border-radius:2px;background:#14121b;color:#f2ead7;font:600 13px "IBM Plex Mono",monospace;z-index:25;cursor:pointer';
 document.body.append(audioUnlockBtn);
 audioUnlockBtn.onclick=()=>{
  syncAmbient();
  rig.unlockAudio();
  try{music??=new AudioContext();music.resume().catch(()=>{});}catch{}
  voice.play().catch(()=>{});
  audioUnlockBtn.remove();
  audioUnlockBtn=null;
 };
}
stage.addEventListener('pointerdown',()=>{
 syncAmbient();
 rig.unlockAudio();
 try{music??=new AudioContext();music.resume().catch(()=>{});}catch{}
 if(audioUnlockBtn){audioUnlockBtn.remove();audioUnlockBtn=null;}
});

if(mobile){
 const activate=document.createElement('button');
 activate.style.cssText='position:fixed;bottom:8%;left:50%;transform:translateX(-50%);padding:14px 22px;border:0;border-radius:20px;background:#fff0d5;color:#312737;font:600 16px system-ui;z-index:20';
 document.body.append(activate);
 const immersive=()=>Boolean(document.fullscreenElement)||matchMedia('(display-mode: fullscreen)').matches;
 function updateButton(){
  activate.hidden=immersive() && soundReady;
  activate.textContent=soundReady?'Pantalla completa':immersive()?'Activar voz':'Pantalla completa y voz';
 }
 updateButton();
 document.addEventListener('fullscreenchange',updateButton);
 activate.onclick=async()=>{
  syncAmbient();
  rig.unlockAudio();
  try{music??=new AudioContext();await music.resume();}catch{}
  const attempts=[];
  if(!soundReady){
   voice.src='data:audio/wav;base64,UklGRkQDAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YSADAACAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgA==';
   attempts.push(voice.play().then(()=>{soundReady=true;}));
  }
  if(!immersive() && document.fullscreenEnabled){
   attempts.push(document.documentElement.requestFullscreen({navigationUI:'hide'}));
  }
  await Promise.allSettled(attempts);
  updateButton();
 };
}

stream.addEventListener('portrait',e=>{
 idle.interrupt();
 const job=JSON.parse(e.data);
 waiting.push(job);
 waiting.sort((a,b)=>b.priority-a.priority);
});

stream.addEventListener('idle',e=>{
 const d=JSON.parse(e.data);
 if(d?.routine && !drawing && !preparing && !waiting.length && (voice.paused || voice.ended))idle.trigger(d.routine,true);
});

function runChatCommand(job){
 if(!job.cmd)return;
 commandCount++;updateTelemetry();
 const handled=sceneManager.instance?.onCommand?.(job.cmd,job,{sfx,rig,drawClue});
 if(handled)return;
 if(job.cmd==='pintame')return;
 if(job.cmd==='pista'){
  drawClue(job.name,job.comment);
  sfx('whoosh');
 }else{
  idle.trigger(job.cmd);
 }
}

async function nextJob(){
 preparing=true;
 const job=waiting.shift();
 const startedIn=generation;
 try{
  showViewer(job);
  if(job.type==='follow')rig.react('follow');
  else if(job.type==='gift'){rig.react('gift');celebrate();}
  else if(job.comment && /\b(jaja+|jeje+|xd+|lol)\b/i.test(job.comment))rig.react('laugh');

  if(job.cmd)runChatCommand(job);
  if(['request','follow','gift','join'].includes(job.type))await draw(job);
  if(job.phrase && startedIn===generation){
   const sec=job.audio?14/((settings?.voiceSpeed??120)/100):6;
   showCaption(job.phrase,sec);
  }
  if(job.audio && startedIn===generation){
   const rate=(settings?.voiceSpeed??120)/100;
   voice.src='data:audio/ogg;base64,'+job.audio;
   voice.defaultPlaybackRate=rate;voice.playbackRate=rate;voice.preservesPitch=true;
   rig.say(voice,job.phrase);
   await voice.play();
  }
 }catch(err){if(err.name==='NotAllowedError')showAudioUnlock();else console.warn('No se pudo reproducir el saludo');}
 finally{preparing=false;}
}

function playMusic(style,duration){
 if(style==='silencio')return;
 music??=new AudioContext();
 music.resume().catch(()=>{});
 const dance=style!=='campanas';
 const notes=dance?[220,277.18,329.63,440,329.63,277.18,440,392,349.23,440,523.25,440]:[261.63,329.63,392,523.25,440,392,329.63,293.66];
 const step=dance?.18:.25;
 const total=Math.ceil(duration/step);
 for(let n=0;n<total;n++){
  const time=music.currentTime+n*step;
  const freq=notes[n%notes.length];
  if(dance){
   const kick=music.createOscillator(),kg=music.createGain();
   kick.type='sine';kick.frequency.setValueAtTime(130,time);kick.frequency.exponentialRampToValueAtTime(45,time+.12);
   kg.gain.setValueAtTime(.001,time);kg.gain.exponentialRampToValueAtTime(.16,time+.008);kg.gain.exponentialRampToValueAtTime(.001,time+.16);
   kick.connect(kg).connect(music.destination);kick.start(time);kick.stop(time+.17);
   if(n%2===0){
    const bass=music.createOscillator(),bg=music.createGain(),bf=music.createBiquadFilter();
    bass.type='sawtooth';bass.frequency.value=freq/2;bf.type='lowpass';bf.frequency.value=900;
    bg.gain.setValueAtTime(.001,time);bg.gain.exponentialRampToValueAtTime(.055,time+.01);bg.gain.exponentialRampToValueAtTime(.001,time+step*.9);
    bass.connect(bf).connect(bg).connect(music.destination);bass.start(time);bass.stop(time+step);
   }
   if(n%2===1){
    const hat=music.createOscillator(),hg=music.createGain(),hf=music.createBiquadFilter();
    hat.type='square';hat.frequency.value=5200;hf.type='highpass';hf.frequency.value=3500;
    hg.gain.setValueAtTime(.001,time);hg.gain.exponentialRampToValueAtTime(.03,time+.005);hg.gain.exponentialRampToValueAtTime(.001,time+.05);
    hat.connect(hf).connect(hg).connect(music.destination);hat.start(time);hat.stop(time+.06);
   }
   const lead=music.createOscillator(),lg=music.createGain();
   lead.type='square';lead.frequency.value=freq;
   lg.gain.setValueAtTime(.001,time);lg.gain.exponentialRampToValueAtTime(.035,time+.01);lg.gain.exponentialRampToValueAtTime(.001,time+step*.8);
   lead.connect(lg).connect(music.destination);lead.start(time);lead.stop(time+step*.85);
  }else{
   for(const [mult,vol] of [[1,.085],[.5,.04]]){
    const osc=music.createOscillator(),gain=music.createGain();
    osc.type='sine';osc.frequency.value=freq*mult;
    gain.gain.setValueAtTime(.001,time);gain.gain.exponentialRampToValueAtTime(vol,time+.015);
    gain.gain.exponentialRampToValueAtTime(.001,time+.23);osc.connect(gain).connect(music.destination);osc.start(time);osc.stop(time+.24);
   }
  }
 }
}

let lastMs=0;
const camLook=new T.Vector3(0,.1,0),camLookTarget=new T.Vector3(0,.1,0);
const wave=Math.sin;

renderer.setAnimationLoop(ms=>{
 if(contextLost)return;
 const dt=Math.min(.1,(ms-(lastMs||ms))/1000);
 lastMs=ms;
 if(soundReady && waiting.length && !drawing && !preparing && (!voice || voice.paused || voice.ended))void nextJob();
 const t=ms/1000;
 sky.tick(t);

 const easelPos=sceneManager.current?.anchors?.easel||[.67,.36,0];
 rig.tip.set(easelPos[0]-1.07,easelPos[1]-.31,easelPos[2]+.3);

 const dancing=Boolean(drawing && (t-drawing.start)>drawing.config.drawingSeconds+1.65 && drawing.job.dance);
 rig.update(t,dt,{drawing:Boolean(drawing)||idle.current==='pincel',idleActive:idle.active,dancing});

 // Disco lights during dance moment.
 if(dancing || idle.current==='baila'){
  const beat=Math.floor(t*8);
  const pulse=.5+.5*Math.sin(t*8);
  const colors=[0xff4fd8,0x5ee0ff,0xffe06b,0x7dff7a,0xff7a5c,0xb48cff];
  party.color.setHex(colors[beat%colors.length]);
  party.intensity=2.8+2.2*pulse;
  party.position.set(Math.sin(t*2.2)*1.2,2.4+Math.sin(t*5)*.2,2.2);
  light.intensity=1.5+.6*Math.sin(t*16);
  rim.intensity=1.4+.8*Math.sin(t*8+1.2);
  hemi.intensity=1.1+.25*pulse;
  sky.pulse();
 }else{
  party.intensity+=(0-party.intensity)*Math.min(1,dt*6);
  light.intensity+=(2.5-light.intensity)*Math.min(1,dt*4);
  rim.intensity+=(1.0-rim.intensity)*Math.min(1,dt*4);
  hemi.intensity+=(1.45-hemi.intensity)*Math.min(1,dt*4);
 }

 sceneManager.instance?.update?.(t,dt,worldState);

 gallery.forEach((card,slot)=>floatPortrait(card,slot,t));

 if(drawing){
  const d=drawing,age=t-d.start,p=Math.max(0,Math.min(1,age/d.config.drawingSeconds));
  const ex=easelPos[0],ey=easelPos[1],ez=easelPos[2],size=easelGroup.scale.x;
  if(age<=d.config.drawingSeconds){
   ctx.fillStyle='#fff2d9';ctx.fillRect(0,0,384,440);
   const color=p>.45,pass=color?(p-.45)/.55:p/.45,h=Math.max(1,Math.floor(320*pass));
   if(color)ctx.drawImage(d.portrait.outline,32,32);
   ctx.drawImage(color?d.portrait.color:d.portrait.outline,0,0,320,h,32,32,320,h);texture.needsUpdate=true;
   const stroke=.8*Math.sin(t*14)*(.6+.4*Math.sin(t*2.3));
   const nib=ey+.97-pass*1.65+.03*Math.sin(t*28);
   rig.tip.set(ex+stroke*size,ey+(nib-ey)*size,ez+(size===1?.19:.115*size));
   rig.head.rotation.y=.24+.04*Math.sin(t*1.8);rig.head.rotation.x=.07+.02*Math.sin(t*2.2);
   rig.browL.rotation.z=-.08+.03*Math.sin(t*3.2);rig.browR.rotation.z=.08-.02*Math.sin(t*3.2);
  }else{
   const a=age-d.config.drawingSeconds;
   rig.head.rotation.y=0;rig.head.rotation.x=0;
   if(!d.framed && !flight.visible){
    ctx.drawImage(d.portrait.color,32,32);
    if(d.job.type==='gift'){
     ctx.save();
     ctx.strokeStyle='#8e4c15';ctx.lineWidth=17;ctx.strokeRect(24,24,336,392);
     ctx.strokeStyle='#ffc53b';ctx.lineWidth=11;ctx.strokeRect(24,24,336,392);
     ctx.fillStyle='#fff3a1';ctx.font='36px Georgia';ctx.textAlign='center';
     for(const x of [24,360])for(const y of [24,416])ctx.fillText('✦',x,y+11);
     ctx.restore();
    }
    ctx.fillStyle='#583747';ctx.font='italic 26px Georgia';ctx.fillText('@'+d.job.name,32,400,320);
    texture.needsUpdate=true;flight.visible=true;page.visible=false;
   }
   if(a>.65 && !d.whooshed){d.whooshed=true;sfx('whoosh');}
   const lift=Math.min(1,a/.65),throwTime=Math.min(1,Math.max(0,a-.65));
   flight.position.set(ex-.75*lift,ey+.2*lift,ez+.18+.25*lift).lerp(orbit(d.slot,t,targetPosition),throwTime);
   flight.position.y+=1.65*Math.sin(Math.PI*throwTime);
   flight.scale.setScalar(size+(cardScale(d.slot)-size)*throwTime);
   flight.rotation.copy(camera.rotation);
   flight.rotation.z=-.12*lift*(1-throwTime)+.09*Math.sin(t*.28+d.slot)*throwTime;
   flight.rotateY(.16*Math.sin(t*.22+d.slot)*throwTime);
   if(a<.75)rig.tip.copy(flight.position);
   if(throwTime===1 && !d.framed){framePortrait(d.slot,t);d.framed=true;flight.visible=false;}
   if(a>1.65 && d.job.dance){
    if(!d.music){d.music=true;sky.pulse();playMusic(d.config.music,d.config.danceSeconds);}
    const baseY=sceneManager.current?.anchors?.artist?.[1]??-.4;
    const beat=wave(t*9);
    rig.artist.rotation.z=.22*beat;
    rig.artist.rotation.y=.08*wave(t*4.5);
    rig.artist.position.y=baseY+.16*Math.abs(Math.sin(t*7));
    rig.artist.position.x=(sceneManager.current?.anchors?.artist?.[0]??-1.23)+.05*wave(t*4.5);
    rig.head.rotation.z=.12*wave(t*9);
    rig.head.rotation.y=.10*wave(t*4.5);
    rig.browL.rotation.z=.12+.06*Math.sin(t*9);rig.browR.rotation.z=-.12-.06*Math.sin(t*9);
   }
   if(a>1.65+(d.job.dance?d.config.danceSeconds:0)){
    const baseY=sceneManager.current?.anchors?.artist?.[1]??-.4;
    const baseX=sceneManager.current?.anchors?.artist?.[0]??-1.23;
    drawing=null;rig.artist.position.y=baseY;rig.artist.position.x=baseX;rig.artist.rotation.z=0;rig.artist.rotation.y=0;page.visible=true;flight.visible=false;idlePaper(true);
   }
  }
 }

 const speaking=Boolean(voice && !voice.paused && !voice.ended);
 if(!dubstep.paused)dubstep.volume=settings.music==='silencio'?0:speaking?.08:.36;
 const busy=document.hidden || drawing || preparing || waiting.length || (!idle.active && speaking);
 idle.tick(settings,busy,soundReady,rig.tip,camera.top,rig);
 if(sceneManager.current?.id==='taller' && drawing && !dancing){
  rig.head.rotation.y=.36+.05*Math.sin(t*2);
  rig.head.rotation.x=.16-.205*rig.tip.y;
  rig.head.rotation.z=.043*Math.sin(t*6);
 }

 let targetZoom=1.0;
 const sceneCam=sceneManager.instance?.getCameraTarget?.(idle.current,t);
 if(drawing){
  const age=t-drawing.start;
  if(age<=drawing.config.drawingSeconds){
   const studio=sceneManager.current?.id==='taller';
   targetZoom=studio?1.023:1.22;
   camLookTarget.set(studio?.08:.22,studio?.09:.28,0);
  }
  else{targetZoom=.96;camLookTarget.set(0,.22,0);}
 }else if(sceneCam){
  targetZoom=sceneCam.zoom??1.0;
  camLookTarget.set(sceneCam.look[0],sceneCam.look[1],sceneCam.look[2]);
 }else{
  targetZoom=1+.025*Math.sin(t*.35);
  camLookTarget.set(.12*Math.sin(t*.22),.1+.08*Math.cos(t*.18),0);
 }
 camera.zoom+=(targetZoom-camera.zoom)*Math.min(1,dt*2.8);
 camera.position.x+=(.22*Math.sin(t*.25)-camera.position.x)*Math.min(1,dt*2.2);
 camera.position.y+=(2+.08*Math.cos(t*.21)-camera.position.y)*Math.min(1,dt*2.2);
 camLook.lerp(camLookTarget,Math.min(1,dt*2.8));
 camera.lookAt(camLook);
 camera.updateProjectionMatrix();

 rig.updateLimb(dt);
 renderer.render(scene,camera);
});
