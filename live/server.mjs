import dns from 'node:dns';
dns.setDefaultResultOrder('ipv4first');
import {reply,welcomeLine,detectCommand,detectSceneCommand,sceneAnnouncement,safe} from './fox.mjs';
import {synthesizeEdgeOgg} from './edge-tts.mjs';
import {openFollowHistory} from './follow-history.mjs';
import {openChatHistory} from './chat-history.mjs';
import {randomUUID} from 'node:crypto';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {readFile,writeFile,rename,stat} from 'node:fs/promises';
import {defaults,valid,LiveSession,SCENE_IDS} from './session.mjs';

const root=new URL('../',import.meta.url);
const rootDir=fileURLToPath(root);
const livePublicDir=path.join(rootDir,'public','live');
const vendorThreePath=path.join(rootDir,'vendor','three.js');
const config=new URL('live/settings.json',root);
const worldFile=new URL('live/state.json',root);

let settings=structuredClone(defaults);
try{
 settings={...defaults,...JSON.parse(await readFile(config,'utf8'))};
 if(!valid(settings))throw Error('Configuración inválida');
}catch(e){
 if(e.code!=='ENOENT')throw e;
}
let activeTikTokUsername=String(settings.tiktokUsername||process.env.TIKTOK_LIVE_USERNAME||'').trim().replace(/^@/,'');

const defaultWorld={fianza:100,portraits:0,mood:'esperanzado',scene:settings.scene||'taller',witnesses:[]};
let world=structuredClone(defaultWorld);
try{
 const savedWorld=JSON.parse(await readFile(worldFile,'utf8'));
 if(savedWorld && typeof savedWorld==='object'){
  world={
   fianza:Number.isFinite(Number(savedWorld.fianza))?Math.max(0,Math.min(1000,Math.round(Number(savedWorld.fianza)))):100,
   portraits:Number.isFinite(Number(savedWorld.portraits))?Math.max(0,Math.round(Number(savedWorld.portraits))):0,
   mood:['aburrido','esperanzado','harto','eufórico'].includes(savedWorld.mood)?savedWorld.mood:'esperanzado',
   scene:SCENE_IDS.includes(savedWorld.scene)?savedWorld.scene:(settings.scene||'taller'),
   witnesses:Array.isArray(savedWorld.witnesses)?savedWorld.witnesses.slice(-8).map(w=>String(w).slice(0,48)):[]
  };
 }
}catch(e){
 if(e.code!=='ENOENT')console.warn('No se pudo leer state.json, usando estado inicial');
}
settings.scene=world.scene;

let writingWorld=false;
async function saveWorld(){
 if(writingWorld)return;
 writingWorld=true;
 try{
  const temp=new URL('live/state.tmp',root);
  await writeFile(temp,JSON.stringify(world,null,2));
  await rename(temp,worldFile);
 }catch{}finally{writingWorld=false;}
}

let firstFollow=await openFollowHistory(new URL('live/greeted.ids',root),activeTikTokUsername);
const session=new LiveSession();
const clients=new Set();
const viewers=new Set();
let activity=0;
let connection=process.env.ORBITA_PROVIDER_MODULE?'Buscando el LIVE de @'+activeTikTokUsername:'Sin integración LIVE autorizada';
let generation=randomUUID(),firstComment;
let lastActivityAt=Date.now();
let lastGiftAt=0;
let lastPortraitAt=0;
let lastSceneChangeAt=Date.now();
let lastChatSceneAt=0;
let witnessSeq=0;

const MIME_TYPES={
 '.html':'text/html; charset=utf-8',
 '.js':'text/javascript; charset=utf-8',
 '.mjs':'text/javascript; charset=utf-8',
 '.css':'text/css; charset=utf-8',
 '.json':'application/json; charset=utf-8',
 '.ogg':'audio/ogg',
 '.mp3':'audio/mpeg',
 '.png':'image/png',
 '.jpg':'image/jpeg',
 '.jpeg':'image/jpeg',
 '.webp':'image/webp',
 '.svg':'image/svg+xml; charset=utf-8',
 '.webmanifest':'application/manifest+json; charset=utf-8'
};

const ALIAS_FILES=new Map([
 ['/obs',path.join(livePublicDir,'obs.html')],
 ['/control',path.join(livePublicDir,'control.html')],
 ['/artist-live.js',path.join(livePublicDir,'artist.js')],
 ['/three.js',vendorThreePath],
 ['/favicon.ico',path.join(livePublicDir,'orbita-192.png')]
]);

function resolveStaticFile(pathname){
 if(ALIAS_FILES.has(pathname))return ALIAS_FILES.get(pathname);
 let decoded;
 try{decoded=decodeURIComponent(pathname);}catch{return null;}
 const clean=decoded.replace(/^\/+/,'');
 if(!clean || clean.includes('\0'))return null;
 const full=path.resolve(livePublicDir,clean);
 if(full!==livePublicDir && !full.startsWith(livePublicDir+path.sep))return null;
 return full;
}

const state=()=>({
 generation,activity,connection,
 entries:session.entries,comments:session.comments,follows:session.follows,missingAvatar:session.missingAvatar,
 settings,world
});
const emit=(res)=>res.write('event: state\ndata: '+JSON.stringify(state())+'\n\n');
const emitWorld=(res)=>res.write('event: world\ndata: '+JSON.stringify(world)+'\n\n');
const broadcastWorld=()=>{for(const c of clients)emitWorld(c);};
const broadcastScene=(id,reason,phrase)=>{
 const payload=JSON.stringify({id,reason,phrase:phrase||sceneAnnouncement(id)});
 for(const v of viewers)v.write('event: scene\ndata: '+payload+'\n\n');
};
const broadcastReaction=(type)=>{
 const payload=JSON.stringify({type});
 for(const v of viewers)v.write('event: reaction\ndata: '+payload+'\n\n');
};

function computeMood(now=Date.now()){
 if(now-lastGiftAt<90000)return 'eufórico';
 if(now-lastActivityAt>120000)return 'aburrido';
 if(world.fianza>70 && now-lastActivityAt<45000)return 'harto';
 return 'esperanzado';
}

function updateMood(){
 const next=computeMood();
 if(next!==world.mood){
  world.mood=next;
  broadcastWorld();
  void saveWorld();
 }
}

async function changeScene(nextId,reason='panel',phrase){
 if(!SCENE_IDS.includes(nextId))return false;
 if(world.scene===nextId && reason!=='init')return false;
 world.scene=nextId;
 settings.scene=nextId;
 lastSceneChangeAt=Date.now();
 broadcastScene(nextId,reason,phrase);
 broadcastWorld();
 for(const c of clients)emit(c);
 await saveWorld();
 return true;
}

function filterEvent(ev){
 ev.name=safe(ev.name,'Artista')||'Artista';
 if(ev.handle)ev.handle=safe(ev.handle,'Artista');
 if(ev.giftName)ev.giftName=safe(ev.giftName,'regalo');
 if(ev.type==='comment')ev.text=safe(ev.text,'');
 return ev;
}

function applyWorldEvent(ev){
 const now=Date.now();
 lastActivityAt=now;
 if(ev.type==='join'){
  broadcastReaction('join');
 }else if(ev.type==='comment'){
  if(/\b(jaja+|jeje+|xd+|lol)\b/i.test(String(ev.text||'')))broadcastReaction('laugh');
 }else if(ev.type==='follow' || ev.type==='gift'){
  const prevFianza=world.fianza;
  const delta=ev.type==='gift'
   ?Math.max(3,Math.min(35,Math.ceil((Number(ev.coins)||1)/2)))
   :2;
  world.fianza=Math.max(0,world.fianza-delta);
  world.portraits++;
  if(ev.type==='gift')lastGiftAt=now;
  lastPortraitAt=now;
  if(ev.name){
   const label='@'+String(ev.name).replace(/^@/,'').slice(0,24);
   world.witnesses=[...world.witnesses.filter(w=>w!==label),label].slice(-8);
  }
  broadcastReaction(ev.type);
  world.mood=computeMood(now);
  broadcastWorld();
  void saveWorld();
  if(prevFianza>0 && world.fianza===0 && world.scene!=='libertad'){
   void changeScene('libertad','historia',sceneAnnouncement('libertad'));
  }else if(ev.type==='gift' && (Number(ev.coins)||0)>=settings.largeGiftCoins){
   const requested=detectSceneCommand(ev.giftName||'');
   if(requested && requested!==world.scene)void changeScene(requested,'regalo');
  }
 }
 updateMood();
}

let writing=false;
let draining=false;

async function dispatch(){
 if(draining || !viewers.size)return;
 draining=true;
 try{
  while(viewers.size && session.queue.length){
   session.pruneExpired();
   if(!session.queue.length)break;
   const job=session.queue.shift();
   if(job.avatar?.startsWith('https://')){
    // Inline provider images so a cross-origin canvas can read their pixels.
    try{
     const url=new URL(job.avatar);
     if(/\.(tiktokcdn(?:-us|-eu)?\.com|tiktokcdn\.us|tiktokv\.com|byteoversea\.com)$/.test(url.hostname)){
      const r=await fetch(url,{signal:AbortSignal.timeout(5000),redirect:'error'});
      const mime=r.headers.get('content-type')?.split(';')[0];
      if(r.ok && ['image/jpeg','image/png','image/webp','image/avif'].includes(mime)){
       const parts=[];let size=0;
       for await(const chunk of r.body){size+=chunk.length;if(size>2097152)throw Error('Avatar grande');parts.push(chunk);}
       job.avatar='data:'+mime+';base64,'+Buffer.concat(parts).toString('base64');
      }
     }
    }catch{/* Keep the original provider URL for a direct browser load. */}
   }
   const template=job.type==='gift'?settings.thanks:settings.greeting;
   const customTemplate=job.type==='gift'?settings.thanks!==defaults.thanks:settings.greeting!==defaults.greeting;
   const memory=session.memory;
   let phrase=safe(template.replaceAll('{nombre}',()=>String(job.name||'')).replaceAll('{regalo}',()=>String(job.gift||'')));
   if(job.comment){
    job.cmd=detectCommand(job.comment);
    const wantedScene=detectSceneCommand(job.comment);
    if(wantedScene && wantedScene!==world.scene && session.participants.has(job.userId)){
     const now=Date.now();
     if(now-lastChatSceneAt>=90000){
      lastChatSceneAt=now;
      void changeScene(wantedScene,'chat');
     }
    }else if(job.cmd==='puerta' && world.scene==='taller'){
     void changeScene('esclusa','historia');
    }
    phrase=await reply(job,memory,world);
   }else if((job.type==='follow' || job.type==='gift') && !customTemplate){
    phrase=await reply(job,memory,world);
   }else if(!customTemplate){
    phrase=welcomeLine(job.name);
   }
   phrase=safe(phrase,'¿Qué pintamos hoy?')||'¿Qué pintamos hoy?';
   if(session.memory!==memory)continue;
   if(phrase && (process.env.ORBITA_VOICE || !process.env.LOQUENDO_LIVE_URL)){
    try{job.audio=await synthesizeEdgeOgg(phrase);}
    catch{console.warn('Edge TTS no disponible: mostrando texto sin voz');}
   }else if(phrase && process.env.LOQUENDO_LIVE_URL){
    try{
     const r=await fetch(process.env.LOQUENDO_LIVE_URL,{method:'POST',headers:{'Content-Type':'application/json','x-api-key':process.env.LOQUENDO_LIVE_API_KEY},body:JSON.stringify({text:phrase,format:'ogg'}),signal:AbortSignal.timeout(8000)});
     if(r.ok){const voice=await r.json();job.audio=voice.audioBase64;}
    }catch{console.warn('Voz temporalmente no disponible');}
   }
   if(session.memory!==memory)continue;
   if(!viewers.size){session.enqueue(job);break;}
   if(job.type==='follow' || job.type==='gift' || job.type==='join' || job.type==='welcome')lastPortraitAt=Date.now();
   witnessSeq++;
   for(const v of viewers)v.write('event: portrait\ndata: '+JSON.stringify({type:job.type,name:job.name,avatar:job.avatar,priority:job.priority,dance:job.dance,audio:job.audio,phrase,cmd:job.cmd||null,comment:job.comment||'',gift:job.type==='gift'?job.gift:'',witness:witnessSeq})+'\n\n');
  }
 }finally{draining=false;}
}

let providerAbort;
let providerRun=0;

async function restartProvider(username){
 const handle=String(username||'').trim().replace(/^@/,'');
 const run=++providerRun;
 if(providerAbort)providerAbort.abort();
 let nextFirstFollow;
 try{
  nextFirstFollow=await openFollowHistory(new URL('live/greeted.ids',root),handle);
 }catch(e){
  if(run!==providerRun)return;
  console.error('No se pudo abrir historial de follows',e?.message||e);
  connection='Error abriendo historial de follows';
  for(const c of clients)emit(c);
  return;
 }
 if(run!==providerRun)return;
 activeTikTokUsername=handle;
 settings.tiktokUsername=handle;
 firstFollow=nextFirstFollow;
 session.startRoom(null);
 firstComment=undefined;
 generation=randomUUID();
 if(!process.env.ORBITA_PROVIDER_MODULE){
  connection='Sin integración LIVE autorizada';
  for(const c of clients)emit(c);
  return;
 }
 if(!handle){
  connection='Falta el usuario de TikTok';
  for(const c of clients)emit(c);
  return;
 }
 connection='Buscando el LIVE de @'+handle;
 for(const c of clients)emit(c);
 const abort=new AbortController();
 providerAbort=abort;
 try{
  const provider=await import(process.env.ORBITA_PROVIDER_MODULE);
  for await(const event of provider.events({username:handle,signal:abort.signal})){
   if(run!==providerRun || abort.signal.aborted)break;
   if(event.type==='status'){connection=event.message;}
   else if(event.type==='sessionStart'){
    const nextFirstComment=await openChatHistory(new URL('live/chat.ids',root),event.roomId);
    if(run!==providerRun || abort.signal.aborted)break;
    firstComment=nextFirstComment;generation=randomUUID();session.startRoom(event.roomId);connection='Sesión abierta por el adaptador';
   }
   else if(event.type==='sessionEnd'){session.reset();connection='Sesión finalizada';}
   else if(connection==='Sesión abierta por el adaptador'){
    if(event.type==='comment'){
     if(typeof firstComment!=='function')continue;
     const ok=await firstComment(event.id);
     if(run!==providerRun || abort.signal.aborted)break;
     if(!ok)continue;
    }
    if(event.type==='follow'){
     const ok=await firstFollow(event.userId);
     if(run!==providerRun || abort.signal.aborted)break;
     if(!ok)continue;
    }
    activity++;
    const accepted=session.receive(filterEvent(event),settings);
    if(accepted)applyWorldEvent(event);
    void dispatch();
   }
   for(const c of clients)emit(c);
  }
 }catch(e){
  if(!abort.signal.aborted && run===providerRun){
   console.error('El adaptador LIVE se detuvo',e?.message||e);
   session.reset();connection='Adaptador desconectado';for(const c of clients)emit(c);
  }
 }
}
void restartProvider(activeTikTokUsername);

// Periodic mood check & auto-rotation between scenes (never mid-portrait).
setInterval(()=>{
 updateMood();
 const mins=Number(settings.sceneAutoMinutes)||0;
 if(mins<=0 || draining || session.queue.length>0)return;
 const now=Date.now();
 if(now-lastPortraitAt<(settings.drawingSeconds+3)*1000)return;
 if(now-lastSceneChangeAt<mins*60000)return;
 const pool=SCENE_IDS.filter(id=>id!==world.scene && id!=='libertad');
 if(!pool.length)return;
 const next=settings.sceneOrder==='random'
  ?pool[Math.floor(Math.random()*pool.length)]
  :pool[(SCENE_IDS.indexOf(world.scene)+1)%pool.length];
 void changeScene(next,'auto');
},10000).unref();

const PORT=Number(process.env.ORBITA_PORT)||4175;
const HOST=process.env.ORBITA_HOST||'0.0.0.0';
const ALLOWED_HOSTS=new Set(['127.0.0.1:'+PORT,'localhost:'+PORT]);

function isLanHost(host){
 if(!host)return false;
 if(ALLOWED_HOSTS.has(host))return true;
 const m=host.match(/^(\d{1,3}(?:\.\d{1,3}){3}):(\d+)$/);
 if(!m || Number(m[2])!==PORT)return false;
 const [a,b]=m[1].split('.').map(Number);
 return a===10 || (a===172 && b>=16 && b<=31) || (a===192 && b===168);
}

function lanAddresses(){
 const ips=[];
 for(const list of Object.values(os.networkInterfaces())){
  for(const info of list||[]){
   if(info.family==='IPv4' && !info.internal)ips.push(info.address);
  }
 }
 return ips;
}

const server=http.createServer(async(req,res)=>{
 try{
  if(!isLanHost(req.headers.host)){res.writeHead(403).end();return;}
  const pathname=new URL(req.url,'http://localhost').pathname;
  if(req.method==='GET'){
   if(pathname==='/state'){res.writeHead(200,{'Content-Type':'application/json'}).end(JSON.stringify(state()));return;}
   if(pathname==='/stream'){
    res.writeHead(200,{'Content-Type':'text/event-stream','Cache-Control':'no-store'});
    clients.add(res);viewers.add(res);
    emit(res);emitWorld(res);
    res.write('event: scene\ndata: '+JSON.stringify({id:world.scene,reason:'init'})+'\n\n');
    void dispatch();
    res.on('close',()=>{clients.delete(res);viewers.delete(res);});
    return;
   }
   const filePath=resolveStaticFile(pathname);
   if(filePath){
    try{
     const info=await stat(filePath);
     if(info.isFile()){
      const data=await readFile(filePath);
      const ext=path.extname(filePath).toLowerCase();
      res.writeHead(200,{'Content-Type':MIME_TYPES[ext]||'application/octet-stream'}).end(data);
      return;
     }
    }catch{}
   }
  }
  if(req.method==='POST' && pathname==='/scene'){
   if(req.headers.origin!=='http://'+req.headers.host || req.headers['content-type']!=='application/json'){res.writeHead(403).end();return;}
   let body='';for await(const part of req){body+=part;if(body.length>16384){res.writeHead(413).end();return;}}
   let ev;try{ev=JSON.parse(body);}catch{res.writeHead(400).end();return;}
   const id=String(ev?.id||'');
   if(!SCENE_IDS.includes(id)){res.writeHead(400).end();return;}
   await changeScene(id,ev?.reason||'panel');
   res.writeHead(200,{'Content-Type':'application/json'}).end(JSON.stringify({ok:true,scene:world.scene}));return;
  }
  if(req.method==='POST' && pathname==='/world'){
   if(req.headers.origin!=='http://'+req.headers.host || req.headers['content-type']!=='application/json'){res.writeHead(403).end();return;}
   let body='';for await(const part of req){body+=part;if(body.length>16384){res.writeHead(413).end();return;}}
   let ev;try{ev=JSON.parse(body);}catch{res.writeHead(400).end();return;}
   if(ev?.action==='resetFianza'){
    world.fianza=100;
    if(world.scene==='libertad')await changeScene('taller','panel');
   }else if(ev?.action==='setFianza'){
    const val=Math.max(0,Math.min(1000,Math.round(Number(ev.fianza)||0)));
    const prev=world.fianza;
    world.fianza=val;
    if(prev>0 && val===0)await changeScene('libertad','historia');
   }else{res.writeHead(400).end();return;}
   broadcastWorld();for(const c of clients)emit(c);await saveWorld();
   res.writeHead(200,{'Content-Type':'application/json'}).end(JSON.stringify({ok:true,world}));return;
  }
  if(req.method==='POST' && pathname==='/simulate'){
   if(req.headers.origin!=='http://'+req.headers.host || req.headers['content-type']!=='application/json'){res.writeHead(403).end();return;}
   let body='';for await(const part of req){body+=part;if(body.length>655360){res.writeHead(413).end();return;}}
   let ev;try{ev=JSON.parse(body);}catch{res.writeHead(400).end();return;}
   if(!ev || typeof ev!=='object'){res.writeHead(400).end();return;}
   if(ev.type==='idle'){
    const routine=String(ev.routine||'').slice(0,24);
    if(!/^[a-z]+$/.test(routine)){res.writeHead(400).end();return;}
    for(const v of viewers)v.write('event: idle\ndata: '+JSON.stringify({routine})+'\n\n');
    res.writeHead(200,{'Content-Type':'application/json'}).end(JSON.stringify({ok:true,routine}));return;
   }
   if(!['comment','follow','gift','join'].includes(ev.type)){res.writeHead(400).end();return;}
   const name=String(ev.name||'Invitado').trim().slice(0,48)||'Invitado';
   const userId='sim-'+name.toLowerCase().replace(/[^a-z0-9_-]/g,'')+'-'+Date.now();
   const avatar=typeof ev.avatar==='string' && (/^\/orbita-(192|512)\.png$/.test(ev.avatar) || /^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(ev.avatar))?ev.avatar:'';
   const item={type:ev.type,id:'sim-'+randomUUID(),userId:ev.type==='comment'?'sim-chat-'+name.toLowerCase():userId,name,handle:name};
   if(ev.type==='comment')item.text=String(ev.text||'').trim().slice(0,500);
   if(ev.type==='follow' || ev.type==='gift')item.avatar=avatar;
   if(ev.type==='gift'){
    item.giftId=String(ev.giftId||'sim-gift').slice(0,100);
    item.giftName=String(ev.giftName||'Rosa espacial').trim().slice(0,80)||'Rosa espacial';
    item.coins=Math.max(1,Math.min(1000000,Number(ev.coins)||1));
   }
   const before=session.queue.length;
   activity++;
   const accepted=session.receive(filterEvent(item),settings);
   if(accepted)applyWorldEvent(item);
   for(const c of clients)emit(c);
   void dispatch();
   res.writeHead(200,{'Content-Type':'application/json'}).end(JSON.stringify({ok:true,queued:session.queue.length>before || Boolean(draining)}));return;
  }
  if(['PUT','PATCH'].includes(req.method) && pathname==='/settings'){
   if(req.headers.origin!=='http://'+req.headers.host || req.headers['content-type']!=='application/json'){res.writeHead(403).end();return;}
   let body='';for await(const part of req){body+=part;if(body.length>32768){res.writeHead(413).end();return;}}
   let next;try{next=JSON.parse(body);}catch{res.writeHead(400).end();return;}
   if(req.method==='PATCH'){
    if(!next || Object.keys(next).some(k=>!Object.hasOwn(defaults,k))){res.writeHead(400).end();return;}
    next={...settings,...next};
   }
   if(!valid(next)){res.writeHead(400).end();return;}
   if(writing){res.writeHead(409).end();return;}
   writing=true;
   const prevScene=settings.scene;
   try{
    const temp=new URL('live/settings.tmp',root);
    await writeFile(temp,JSON.stringify(next,null,2));
    await rename(temp,config);
    settings=next;
   }finally{writing=false;}
   if(settings.scene!==prevScene)await changeScene(settings.scene,'panel');
   if(String(settings.tiktokUsername||'').trim().replace(/^@/,'')!==activeTikTokUsername){
    void restartProvider(settings.tiktokUsername);
   }
   for(const c of clients)emit(c);
   res.writeHead(204).end();return;
  }
  res.writeHead(404).end();
 }catch{if(!res.headersSent)res.writeHead(500);res.end();}
}).listen(PORT,HOST,()=>{
 console.log('Taller Órbita · http://127.0.0.1:'+PORT+'/control');
 for(const ip of lanAddresses()){
  console.log('Red local (celular) · http://'+ip+':'+PORT+'/obs?movil=1  |  http://'+ip+':'+PORT+'/control');
 }
});

for(const sig of ['SIGINT','SIGTERM']){
 process.on(sig,()=>{for(const c of clients)c.end();server.close(()=>process.exit(0));setTimeout(()=>process.exit(0),500).unref();});
}
