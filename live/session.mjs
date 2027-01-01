import {workshopCommand} from './fox.mjs';
export const SCENE_IDS=['taller','cocina','esclusa','paseo','galeria','oficina','libertad'];
export const MAX_QUEUE=15;
export const COMMENT_TTL_MS=20000;

// Only a verified, server-side provider adapter should call receive().
export const defaults={
 title:'Taller Órbita', subtitle:'Residencia artística involuntaria · Fianza activa', typography:'editorial', align:'left',
 ink:'#f2ead7', accent:'#e6aa53', jacket:'#468e88', beret:'#8b374a', wood:'#ab7153', sky:'aurora', motion:65,
 background:'#44354b', drawingSeconds:4, danceSeconds:5, largeGiftCoins:100,
 idleMode:'voz', idleSeconds:30, ambientVolume:22, voiceSpeed:120, welcomeMode:'on',
 greeting:'¡Hola, {nombre}! Bienvenido al taller.', thanks:'¡Gracias por {regalo}, {nombre}!',
 music:'campanas', greetingMode:'all', giftRules:[],
 scene:'taller', sceneAutoMinutes:0, sceneOrder:'seq',
 tiktokUsername:process.env.TIKTOK_LIVE_USERNAME||'',
 paintJoins:'off'
};

export function valid(s){
 return s && ['voz','silencio','off'].includes(s.idleMode) && Number.isInteger(s.idleSeconds) && s.idleSeconds>=10 && s.idleSeconds<=600 &&
 Number.isInteger(s.ambientVolume) && s.ambientVolume>=0 && s.ambientVolume<=100 &&
 Number.isInteger(s.voiceSpeed) && s.voiceSpeed>=70 && s.voiceSpeed<=200 &&
 ['background','ink','accent','jacket','beret','wood'].every(k=>/^#[0-9a-f]{6}$/i.test(s[k])) &&
 typeof s.title==='string' && s.title.length<=64 && typeof s.subtitle==='string' && s.subtitle.length<=96 &&
 ['editorial','modern'].includes(s.typography) && ['left','center'].includes(s.align) &&
 ['aurora','estrellas','gradiente'].includes(s.sky) && Number.isInteger(s.motion) && s.motion>=0 && s.motion<=100 &&
 ['drawingSeconds','danceSeconds','largeGiftCoins'].every((k,i)=>Number.isInteger(s[k]) && s[k]>=1 && s[k]<=[60,30,1000000][i]) &&
 ['greeting','thanks'].every(k=>typeof s[k]==='string' && s[k].length<=200) &&
 ['on','off'].includes(s.welcomeMode) && ['on','off'].includes(s.paintJoins||'off') && ['all','keyword'].includes(s.greetingMode) &&
 ['campanas','sintetizador','silencio'].includes(s.music) &&
 SCENE_IDS.includes(s.scene) && Number.isInteger(s.sceneAutoMinutes) && s.sceneAutoMinutes>=0 && s.sceneAutoMinutes<=120 &&
 ['seq','random'].includes(s.sceneOrder) &&
 typeof s.tiktokUsername==='string' && s.tiktokUsername.length<=32 && /^[a-zA-Z0-9_.]*$/.test(s.tiktokUsername) &&
 Array.isArray(s.giftRules) && s.giftRules.length<=100 &&
 s.giftRules.every(r=>r && typeof r.id==='string' && r.id.length>0 && r.id.length<=100 && Number.isInteger(r.priority) && r.priority>=1 && r.priority<=100 && ['retrato','baile'].includes(r.animation)) &&
 new Set(s.giftRules.map(r=>r.id)).size===s.giftRules.length;
}

export class LiveSession{
 constructor(){this.welcomed=new Set();this.roomId=null;this.reset();}
 startRoom(id){if(!id || id!==this.roomId)this.welcomed.clear();this.roomId=id;this.reset();}
 reset(){
  this.memory=new Map();this.comments=0;this.follows=0;this.missingAvatar=0;
  this.participants=new Set();this.seen=new Set();this.queue=[];this.entries=0;
 }
 pruneExpired(now=Date.now()){
  this.queue=this.queue.filter(job=>{
   if((job.type==='greeting' || job.type==='welcome') && job.enqueuedAt && now-job.enqueuedAt>COMMENT_TTL_MS)return false;
   return true;
  });
 }
 enqueue(job){
  job.enqueuedAt=Date.now();
  this.pruneExpired(job.enqueuedAt);
  this.queue.push(job);
  this.queue.sort((a,b)=>b.priority-a.priority);
  if(this.queue.length>MAX_QUEUE)this.queue.length=MAX_QUEUE;
 }
 receive(e,s){
  if(!e?.id || !e.userId || this.seen.has(e.id))return null;
  this.seen.add(e.id);
  if(e.type==='join'){
   this.entries++;
   if(!this.welcomed.has(e.userId) && (s.welcomeMode==='on' || s.paintJoins==='on')){
    this.welcomed.add(e.userId);
    if(s.paintJoins==='on'){
     this.enqueue({type:'join',name:e.name,userId:e.userId,avatar:e.avatar,priority:-1});
    }else{
     this.enqueue({type:'welcome',name:e.name,userId:e.userId,avatar:e.avatar,priority:-1});
    }
   }
   return {type:'join',name:e.name,userId:e.userId};
  }
  if(e.type==='comment'){
   const text=String(e.text??'').trim();
   if(!text)return null;
   this.comments++;
   const norm=text.normalize('NFC').toLowerCase().trim();
   const cmd=workshopCommand(text),paint=cmd==='pintame';
   const optedIn=paint||norm==='quiéreme'||norm==='quiereme';
   if(optedIn)this.participants.add(e.userId);
   if(s.greetingMode==='keyword' && !cmd && !(optedIn || this.participants.has(e.userId)))return null;
   const job={type:paint?'request':'greeting',cmd,avatar:e.avatar,name:e.handle||e.name,userId:e.userId,comment:text.slice(0,500),optedIn,priority:0};
   this.enqueue(job);
   return job;
  }
  if(e.type==='gift' || e.type==='follow'){
   this.participants.add(e.userId);
   if(e.type==='follow'){this.follows++;if(!e.avatar)this.missingAvatar++;}
   const gift=e.type==='gift',rule=gift && s.giftRules.find(r=>r.id===e.giftId);
   const job={
    type:e.type,name:e.name,userId:e.userId,avatar:e.avatar,
    gift:e.giftName||'el regalo',coins:gift?(Number(e.coins)||1):0,
    dance:gift && (rule?rule.animation==='baile':e.coins>=s.largeGiftCoins),
    priority:gift?(rule?.priority||1):0
   };
   this.enqueue(job);
   return job;
  }
  return null;
 }
}
