import { EventEmitter, on } from 'node:events';
import { createHash, randomUUID } from 'node:crypto';
import { setTimeout as pause } from 'node:timers/promises';
import { TikTokLiveConnection, WebcastEvent, ControlEvent, UserOfflineError } from 'tiktok-live-connector';

function avatarOf(u){
 const photos=[u.avatarMedium,u.avatarLarge,u.avatarThumb,u.profilePicture];
 return photos.flatMap(p=>p?.urlList||[]).find(url=>url.startsWith('https://'));
}

function visibleNameOf(u){
 const handle=String(u?.displayId||u?.uniqueId||'').trim();
 const nick=String(u?.nickname||'').trim();
 // Prefer the visible display name when it contains readable letters or numbers.
 return /[\p{L}\p{N}]/u.test(nick)?nick:(handle||nick);
}

export function commentEvent(message, since=0) {
 const user=message.user;
 const text=message.content || message.comment;
 if(!text || !user || message.visibleToSender)return;
 const handle=user.uniqueId || user.displayId;
 const userId=user.id || user.userId || handle;
 if(!userId)return;
 const raw=Number(message.common?.createTime);
 const timestamp=raw>1e12?raw:raw*1000;
 if(timestamp>0 && timestamp<Math.floor(since/1000)*1000)return;
 const msgId=String(message.common?.msgId||'');
 const id=msgId && msgId!=='0'?msgId:timestamp>0?createHash('sha256').update(JSON.stringify([userId,timestamp,text])).digest('hex'):null;
 if(!id)return;
 return {type:'comment',id,userId:String(userId),handle,name:visibleNameOf(user)||handle,text,avatar:avatarOf(user)};
}

export function joinEvent(msg){
 const u=msg.user;
 const key=msg.common?.displayText?.key||'';
 if(msg.action!==1 && !(Number(msg.action||0)===0 && /enter|join/i.test(key)))return;
 const name=visibleNameOf(u);
 if(!name)return;
 const avatar=avatarOf(u);
 return {type:'join',id:msg.common?.msgId||randomUUID(),userId:String(u.id||msg.userId||name),name,avatar};
}

export function followEvent(message){
 const u=message.user;
 const name=visibleNameOf(u);
 if(!name)return;
 const avatar=avatarOf(u);
 return {type:'follow',id:message.common?.msgId||randomUUID(),userId:String(u.id||name),name,avatar};
}

export function giftEvent(msg){
 const g=msg.giftDetails||msg.gift||msg.extendedGiftInfo||{};
 // A streak also emits a final event for a single gift.
 if(Number(g.giftType??g.type??msg.giftType)===1 && !Number(msg.repeatEnd))return;
 const sender=followEvent(msg);
 if(!sender)return;
 const count=Math.max(1,Number(msg.repeatCount)||1);
 const value=Math.max(1,Number(g.diamondCount??msg.diamondCount)||1);
 return {...sender,type:'gift',giftId:String(msg.giftId??g.id??''),
  giftName:g.giftName||g.name||msg.giftName||'tu regalo',coins:value*count};
}

export async function* events(opts={}){
 const handle=String(opts.username||process.env.TIKTOK_LIVE_USERNAME||'').trim().replace(/^@/,'');
 const signal=opts.signal;
 if(!handle)throw Error('Falta el usuario de TikTok');
 let delay=15000;
 const aborted=()=>Boolean(signal?.aborted);
 while(!aborted()){
  const since=Date.now();
  const client=new TikTokLiveConnection(handle,{processInitialData:false});
  const bus=new EventEmitter();
  const stream=on(bus,'item');
  const onAbort=()=>{bus.emit('item',{type:'sessionEnd',_abort:true}); try{client.disconnect();}catch{}};
  if(signal)signal.addEventListener('abort',onAbort,{once:true});
  client.on(ControlEvent.ERROR,()=>{}); // connect() reports connection errors; disconnect ends this iteration.
  client.on(ControlEvent.DISCONNECTED,()=>bus.emit('item',{type:'sessionEnd'}));
  client.on(WebcastEvent.STREAM_END,()=>bus.emit('item',{type:'sessionEnd'}));
  client.on(WebcastEvent.CHAT,msg=>{const event=commentEvent(msg,since);if(event)bus.emit('item',event);});
  client.on(WebcastEvent.MEMBER,msg=>{const e=joinEvent(msg);if(e)bus.emit('item',e);});
  client.on(WebcastEvent.GIFT,msg=>{const gift=giftEvent(msg);if(gift)bus.emit('item',gift);});
  client.on(WebcastEvent.FOLLOW,msg=>{const event=followEvent(msg);if(event)bus.emit('item',event);});
  try{
   const state=await client.connect();
   delay=15000;
   yield {type:'sessionStart',roomId:state.roomId};
   for await(const [event] of stream){
    if(event?._abort || aborted())break;
    yield event;
    if(event.type==='sessionEnd')break;
   }
  }catch(err){
   if(aborted())break;
   const offline=err instanceof UserOfflineError;
   delay=offline?30000:Math.min(delay*2,180000);
   const cause=offline?'Fuera de LIVE':('Conexión pendiente ('+err.constructor.name+')');
   yield {type:'status',message:cause+' · @'+handle+' · reintento en '+delay/1000+' s'};
  }finally{
   if(signal)signal.removeEventListener('abort',onAbort);
   await stream.return(); try{await client.disconnect();}catch{} client.removeAllListeners();
  }
  if(aborted())break;
  await pause(delay,null,{signal}).catch(()=>{});
 }
}
