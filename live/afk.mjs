import {askPool,hasAiProvider} from './groq-pool.mjs';

export const AFK_TYPES=[
 'chisme',
 'pregunta',
 'reto',
 'adivinanza',
 'trivia',
 'queja',
 'historia'
];

export const AFK_EVENTS=[
 'riego_pintura',
 'mariposa',
 'apagon',
 'carta',
 'cubo_falla',
 'cometa',
 'pide_cafe',
 'retrato_horrible'
];

const CHOICE_EVENTS=new Set(['carta','pide_cafe','cubo_falla','retrato_horrible','mariposa']);

const EVENT_HINTS={
 riego_pintura:'Se te acaba de regar un tarro de pintura sobre la mesa. Reacciona con humor.',
 mariposa:'Apareció una mariposa luminosa en el taller y la estás persiguiendo con el pincel.',
 apagon:'Se acaba de ir la luz del taller y solo alumbran las estrellas del ventanal.',
 carta:'Acaba de llegar una carta misteriosa sin remitente a tu mesa. Invita al chat a decidir si la abres.',
 cubo_falla:'Intentaste armar el cubo Rubik y te volvió a quedar mal una esquina.',
 cometa:'Un cometa dorado acaba de cruzar lento por el ventanal estrellado.',
 pide_cafe:'Sacudes tu taza vacía pidiendo otro tintico y puedes preguntar si el chat te acompaña.',
 retrato_horrible:'Pintaste un retrato horrible sin mirar y te ofendiste sola con el resultado.'
};

const TYPE_DESCRIPTIONS={
 chisme:'chisme corto e inventado sobre ti misma o tu taller',
 pregunta:'pregunta directa y curiosa al público del chat',
 reto:'reto divertido y rápido para que el chat escriba algo',
 adivinanza:'adivinanza corta (sin dar la respuesta todavía)',
 trivia:'trivia rápida y curiosa de arte o pintura',
 queja:'queja graciosa y dramática de artista nocturna',
 historia:'siguiente capítulo breve de tu historia seriada nocturna en órbita'
};

const FALLBACK_POOL={
 chisme:[
  'Confesión rápida: ayer pinté una nube con sombra de oreja y fingí que era vanguardismo.',
  'Chisme del taller: mi radio viejo solo sintoniza suspiros de asteroides los jueves.'
 ],
 pregunta:[
  '¿De qué color pintarían la noche si se acabara el azul en toda la órbita?',
  'Si tuvieran un pincel mágico por cinco minutos, ¿qué borrarían primero?'
 ],
 reto:[
  'Reto relámpago: escriban cubo y miren si por fin no hago trampa.',
  'A que nadie se atreve a escribir susto mientras sostengo el pincel.'
 ],
 adivinanza:[
  'Adivinen pues: no tiene manos, deja huella de colores y si lo dejas seco se enoja. ¿Qué es?',
  'Adivinanza nocturna: siempre brilla cuando todo se apaga, pero no gasta un peso de luz.'
 ],
 trivia:[
  'Dato pintor: Van Gogh pintó La noche estrellada mirando por la ventana antes del amanecer.',
  'Trivia rápida: el azul ultramar antiguo valía más que el oro porque venía de piedra molida.'
 ],
 queja:[
  'Qué vida tan dura: diez pinceles en el vaso y siempre agarro el que tiene pelo rebelde.',
  '¿Por qué las estrellas nunca se quedan quietas cuando les quiero sacar el boceto?'
 ],
 historia:[
  'Capítulo uno: encontré una mancha dorada en la puerta que nadie puso ahí.',
  'Capítulo dos: la mancha empezó a zumbar cada vez que acerco la paleta.'
 ]
};

const EVENT_FALLBACKS={
 riego_pintura:{routine:'borrar',idx:0,text:'¡Ay no, se me regó la pintura por toda la mesa!'},
 mariposa:{routine:'salto',idx:0,text:'¡Quieta, mariposa! Déjate pintar esas alas.'},
 apagon:{routine:'luz',idx:0,text:'¿Quién apagó la luz? Bueno, tocó pintar a pura estrella.'},
 carta:{routine:'puerta',idx:0,text:'Llegó una carta rara sin firma. ¿La abro o mejor la dejo ahí?',invitaChat:true},
 cubo_falla:{routine:'cubo',idx:0,text:'Otra vez me ganó este cubo malgeniado. ¿Lo sigo intentando?',invitaChat:true},
 cometa:{routine:'mirar',idx:2,text:'Miren ese cometa cruzando el ventanal, pidan un deseo ya.'},
 pide_cafe:{routine:'cafe',idx:0,text:'Taza vacía otra vez... ¿me acompañan con otro tintico?',invitaChat:true},
 retrato_horrible:{routine:'borrar',idx:2,text:'Pinté esto sin mirar y me quedó espantoso. ¿Lo borro o lo firmo así?',invitaChat:true}
};

function formatClock(nowMs){
 const d=new Date(nowMs);
 const hh=String(d.getHours()).padStart(2,'0');
 const mm=String(d.getMinutes()).padStart(2,'0');
 const h=d.getHours();
 const tramo=h<6?'madrugada':h<12?'mañana':h<19?'tarde':'noche';
 return `${hh}:${mm} (${tramo})`;
}

function normPhrase(s){
 return String(s||'').toLowerCase().normalize('NFD').replace(/\p{Diacritic}/gu,'').replace(/[^\p{L}\p{N}\s]/gu,'').replace(/\s+/g,' ').trim();
}

function extractJsonArray(raw){
 const clean=String(raw||'').replace(/```json\s*/gi,'').replace(/```/g,'').trim();
 const start=clean.indexOf('[');
 const end=clean.lastIndexOf(']');
 if(start<0 || end<=start)return null;
 try{
  const parsed=JSON.parse(clean.slice(start,end+1));
  return Array.isArray(parsed)?parsed:null;
 }catch{return null;}
}

export class AfkDirector{
 constructor({safe,ask=askPool,hasProvider=hasAiProvider,now=()=>Date.now()}={}){
  this.safe=safe||(s=>String(s||'').trim());
  this.ask=ask;
  this.hasProvider=hasProvider;
  this.now=now;
  this.queue=[];
  this.recentPhrases=[];
  this.recentEvents=[];
  this.recentComments=[];
  this.typeIndex=0;
  this.storyChapter=1;
  this.lastStoryLine='';
  this.pendingChoice=null;
  this.inflight=null;
  this.fallbackIdx=0;
 }

 recordPhrase(phrase){
  const clean=this.safe(phrase);
  if(!clean)return;
  this.recentPhrases=[...this.recentPhrases.filter(p=>normPhrase(p)!==normPhrase(clean)),clean].slice(-30);
 }

 recordComment(name,text){
  const cleanText=this.safe(text);
  const cleanName=this.safe(name,'Artista');
  if(!cleanText)return;
  this.recentComments=[...this.recentComments,{name:cleanName,text:cleanText.slice(0,140)}].slice(-10);
 }

 pickNextEvent(){
  const blocked=new Set(this.recentEvents.slice(-5));
  const pool=AFK_EVENTS.filter(ev=>!blocked.has(ev));
  const chosen=pool[Math.floor(Math.random()*pool.length)]||AFK_EVENTS[0];
  this.recentEvents=[...this.recentEvents,chosen].slice(-5);
  return chosen;
 }

 buildSlotPlan(count=10){
  const slots=[];
  const simulatedEvents=[...this.recentEvents.slice(-5)];
  for(let i=0;i<count;i++){
   const tipo=AFK_TYPES[(this.typeIndex+i)%AFK_TYPES.length];
   // Keep adivinanza & trivia pure; attach physical AFK events to the remaining turns without repeating the last 5.
   let evento=null;
   if(tipo!=='adivinanza' && tipo!=='trivia' && (i%2===0 || i%5===3)){
    const blocked=new Set(simulatedEvents.slice(-5));
    const pool=AFK_EVENTS.filter(ev=>!blocked.has(ev));
    evento=pool[Math.floor(Math.random()*pool.length)]||AFK_EVENTS[0];
    simulatedEvents.push(evento);
   }
   slots.push({slot:i+1,tipo,evento});
  }
  this.typeIndex=(this.typeIndex+count)%AFK_TYPES.length;
  return slots;
 }

 async generateBatch({activity='en el taller',world={}}={}){
  if(this.inflight)return this.inflight;
  this.inflight=(async()=>{
   const slots=this.buildSlotPlan(10);
   const nowMs=this.now();
   if(!this.hasProvider())return this.buildFallbackBatch(slots);

   const recentStarts=[...new Set(this.recentPhrases.slice(-15).map(p=>p.split(/\s+/).slice(0,3).join(' ')))];
   const promptPayload={
    hora:formatClock(nowMs),
    actividadActual:String(activity||'pintando en su taller nocturno').slice(0,120),
    estadoTaller:{humor:world.mood||'esperanzado',fianza:world.fianza??100,retratos:world.portraits??0},
    ultimosComentarios:this.recentComments.slice(-8),
    frasesRecientes30:this.recentPhrases.slice(-30),
    evitarInicios:recentStarts,
    historiaAnterior:this.lastStoryLine?{capituloAnterior:this.storyChapter-1,resumen:this.lastStoryLine}:null,
    turnos:slots.map(s=>({
     slot:s.slot,
     tipo:s.tipo,
     guiaTipo:TYPE_DESCRIPTIONS[s.tipo],
     evento:s.evento,
     guiaEvento:s.evento?EVENT_HINTS[s.evento]:null,
     invitarDecisionChat:s.evento?CHOICE_EVENTS.has(s.evento):false
    }))
   };

   const system='Eres Fox, chica zorro pintora colombiana en un taller bajo las estrellas. Genera EXACTAMENTE 10 frases breves para momentos AFK cuando el chat está quieto. '
    +'Reglas estrictas: 1) Máximo 155 caracteres por frase, en español colombiano natural (usa "ustedes" o "vos", NUNCA "vosotros", "usáis" ni "creéis"), directo, curioso y burlón sin groserías ni emojis. '
    +'2) NO repitas ideas, remates ni empieces parecido a ninguna frase de frasesRecientes30 ni evitarInicios. '
    +'3) Si hay ultimosComentarios, al menos 2 frases deben mencionarlos o retomarlos con naturalidad. '
    +'4) Respeta guiaTipo al pie de la letra (si es adivinanza haz una adivinanza real sin dar la respuesta; si es trivia da un dato curioso de arte). Para tipo "historia", continúa el relato desde historiaAnterior (capítulo '+this.storyChapter+' en adelante). '
    +'5) Si invitarDecisionChat es true, termina invitando al chat a decidir (ej. "¿la abro?", "¿lo borro?"). '
    +'Responde ÚNICAMENTE un JSON array compacto en una línea (sin Markdown ni saltos innecesarios) de 10 objetos: [{"slot":1,"tipo":"...","evento":"...|null","invitaChat":true|false,"texto":"..."}].';

   try{
    let raw=await this.ask([
     {role:'system',content:system},
     {role:'user',content:JSON.stringify(promptPayload)}
    ],{maxTokens:1600,timeoutMs:15000,temperature:0.9});
    let arr=extractJsonArray(raw);
    if(!arr || !arr.length){
     raw=await this.ask([
      {role:'system',content:system},
      {role:'user',content:JSON.stringify(promptPayload)}
     ],{maxTokens:1600,timeoutMs:15000,temperature:0.85});
     arr=extractJsonArray(raw);
    }
    if(!arr || !arr.length)return this.buildFallbackBatch(slots);

    const seenNorm=new Set(this.recentPhrases.map(normPhrase));
    const parsed=[];
    for(let i=0;i<slots.length;i++){
     const slot=slots[i];
     const row=arr.find(r=>Number(r?.slot)===slot.slot)||arr[i];
     const text=this.safe(row?.texto||'');
     const key=normPhrase(text);
     if(!text || text.length>210 || seenNorm.has(key))continue;
     seenNorm.add(key);
     const evento=AFK_EVENTS.includes(slot.evento)?slot.evento:null;
     const invitaChat=Boolean(row?.invitaChat ?? (evento && CHOICE_EVENTS.has(evento)));
     if(slot.tipo==='historia'){
      this.storyChapter++;
      this.lastStoryLine=text;
     }
     parsed.push({
      tipo:slot.tipo,
      evento,
      invitaChat,
      texto:text,
      source:'groq',
      createdAt:nowMs
     });
    }
    if(!parsed.length)return this.buildFallbackBatch(slots);
    return parsed;
   }catch{
    return this.buildFallbackBatch(slots);
   }
  })();

  try{
   const batch=await this.inflight;
   this.queue.push(...batch);
   return batch;
  }finally{
   this.inflight=null;
  }
 }

 buildFallbackBatch(slots){
  return slots.map(s=>{
   if(s.evento && EVENT_FALLBACKS[s.evento]){
    const fb=EVENT_FALLBACKS[s.evento];
    return {
     tipo:s.tipo,
     evento:s.evento,
     invitaChat:Boolean(fb.invitaChat),
     texto:fb.text,
     fallbackRoutine:fb.routine,
     fallbackIdx:fb.idx,
     source:'fallback',
     createdAt:this.now()
    };
   }
   const pool=FALLBACK_POOL[s.tipo]||FALLBACK_POOL.pregunta;
   const text=pool[this.fallbackIdx++%pool.length];
   return {
    tipo:s.tipo,
    evento:null,
    invitaChat:s.tipo==='pregunta'||s.tipo==='reto',
    texto:text,
    fallbackRoutine:s.tipo==='reto'?'reto':'publico',
    fallbackIdx:0,
    source:'fallback',
    createdAt:this.now()
   };
  });
 }

 async next({activity='en el taller',world={}}={}){
  if(this.queue.length<=1){
   await this.generateBatch({activity,world});
  }
  const item=this.queue.shift()||this.buildFallbackBatch(this.buildSlotPlan(1))[0];
  if(item.evento){
   // Enforce non-repeat of last 5 events even if queue crossed resets.
   if(this.recentEvents.slice(-5).includes(item.evento)){
    item.evento=this.pickNextEvent();
   }else{
    this.recentEvents=[...this.recentEvents,item.evento].slice(-5);
   }
  }
  this.recordPhrase(item.texto);
  if(item.invitaChat && item.evento){
   this.pendingChoice={
    evento:item.evento,
    pregunta:item.texto,
    expiresAt:this.now()+90000
   };
  }
  return item;
 }

 activeChoice(){
  if(!this.pendingChoice)return null;
  if(this.now()>this.pendingChoice.expiresAt){
   this.pendingChoice=null;
   return null;
  }
  return this.pendingChoice;
 }

 matchChatDecision(text){
  const choice=this.activeChoice();
  if(!choice)return null;
  const low=String(text||'').normalize('NFD').replace(/\p{Diacritic}/gu,'').toLowerCase();
  const yes=/\b(si|dale|abre|abro|abrela|mira|lee|borra|borrar|toma|intenta|hazlo|claro|obvio|porfa|va|bueno)\b/.test(low);
  const no=/\b(no|nunca|deja|dejalo|dejala|quema|quemala|guarda|guardala|aguanta|olvida|firma|firmalo|asi)\b/.test(low);
  if(!yes && !no)return null;
  const decision=yes && !no?'aceptar':'rechazar';
  this.pendingChoice=null;
  let action='publico';
  if(choice.evento==='carta')action=decision==='aceptar'?'abrir_carta':'borrar';
  else if(choice.evento==='retrato_horrible')action=decision==='aceptar'?'borrar':'mirar';
  else if(choice.evento==='pide_cafe')action=decision==='aceptar'?'cafe':'pincel';
  else if(choice.evento==='cubo_falla')action=decision==='aceptar'?'cubo':'borrar';
  else if(choice.evento==='mariposa')action=decision==='aceptar'?'mariposa':'mirar';
  return {evento:choice.evento,pregunta:choice.pregunta,decision,action};
 }

 clearSession(){
  this.queue=[];
  this.recentComments=[];
  this.pendingChoice=null;
 }
}
