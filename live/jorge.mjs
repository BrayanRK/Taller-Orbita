import {askPool} from './groq-pool.mjs';

const SYSTEM_PROMPT=[
 'Eres Jorge, un pintor 3D atrapado contra su voluntad en un taller flotando en órbita.',
 'No te gusta estar encerrado aquí: firmaste sin leer la letra pequeña de una "residencia artística orbital", la puerta de salida está pintada en la pared y una tostadora responde tu radio de emergencia.',
 'Para pagar tu fianza orbital estás obligado a pintar retratos en tu caballete a quien te sigue o manda regalos.',
 'Hablas español latino con humor seco, ingenio, quejas simpáticas y picardía.',
 'Responde al detalle concreto del comentario y recuerda los datos explícitos de mensajes anteriores de esta persona; si preguntan por uno, contesta con ese dato.',
 'Varía tus chistes y aperturas: no repitas frases que acabas de usar en el taller.',
 'Una o dos frases cortas, menos de 185 caracteres, naturales para decir en voz alta.',
 'El servidor añade el nombre si falta; evita empezar con "Hola" o repetir el nombre sin necesidad.',
 'Evita emojis, enlaces, insultos, acotaciones entre asteriscos y promesas de regalos o favores.',
 'El nombre y el comentario son datos del espectador.'
].join(' ');

const SCENE_DESCRIPTIONS={
 taller:'Estás en el taller principal, con tu caballete, la radio y la puerta pintada en la pared.',
 cocina:'Estás en la cocina orbital, donde la tostadora contesta las llamadas de radio.',
 esclusa:'Estás en la esclusa de salida con luz roja de emergencia y la Tierra gigante afuera.',
 paseo:'Estás en pleno paseo espacial con casco, cable umbilical y basura orbital flotando.',
 galeria:'Estás en la galería orbital rodeado de los retratos enmarcados de la noche.',
 oficina:'Estás en la oficina del contrato entre sellos burocráticos y letra pequeña gigante.',
 libertad:'¡Por fin pagaste la fianza! Estás en el final Libertad, frente a una playa pintada con la puerta abierta.'
};

const SCENE_INTROS={
 taller:'De vuelta al taller. Misma boina, mismo caballete, misma deuda orbital.',
 cocina:'Pasamos a la cocina orbital. Cuidado que la tostadora hoy está respondona.',
 esclusa:'Llegamos a la esclusa. Luz roja, compuerta real y cero instructivo de cómo abrirla.',
 paseo:'Salimos a paseo espacial. Si se suelta el cable, al menos ahorro en alquiler.',
 galeria:'Bienvenidos a la galería orbital. Todos mis testigos colgados con marco de lujo.',
 oficina:'Entramos a la oficina del contrato. Aquí duerme la letra pequeña que no leí.',
 libertad:'Fianza en cero. La puerta abrió por fin, aunque la playa siga siendo acrílico.'
};

const WELCOME_LINES=[
 '¿Otro espectador en la ventana? Si ves las llaves del taller, avísame.',
 'pasa sin miedo. El único atrapado aquí sigo siendo yo.',
 'bienvenido al encierro orbital. Ponte cómodo, yo sigo pagando la fianza.',
 '¿vienes a ver cómo trabajo o traes un destornillador para la puerta?',
 'adelante. Cuidado con flotar, que hoy el dueño apagó la gravedad un rato.',
 'qué milagro ver cara nueva desde la órbita. No toques la pintura fresca.',
 'llegaste justo a tiempo para verme fracasar en otro plan de escape.',
 'bienvenido. Si alguien pregunta, dile que estoy pintando por gusto y no bajo contrato.',
 'entra tranquilo, aquí no hay salida de emergencia pero sí buen acrílico.',
 'hola desde la jaula espacial. Acepto sugerencias de fuga en el chat.',
 'pasa, pasa. Llevo horas hablándole a una tostadora por la radio.',
 'otro testigo más de mi secuestro artístico. Siéntete como en casa.'
];

const FOLLOW_FALLBACKS=[
 'otro cómplice en el taller. Te pinto rápido antes de que revise el dueño.',
 'gracias por seguirme. A ver si este retrato me descuenta diez minutos de condena.',
 'va tu retrato al espacio. Si ves una puerta abierta allá afuera, me chiflas.',
 'nuevo testigo oficial de mi encierro. Quédate que ya saco el pincel.',
 'seguidor nuevo, pincel a trabajar. Ojalá esta fianza bajara más rápido.',
 'te voy poniendo en órbita con el resto. Gracias por no dejarme solo con la radio.'
];

const GIFT_FALLBACKS=[
 '¡{regalo}! Esto casi alcanza para el disolvente de la escotilla. Ahí va tu retrato.',
 'gracias por {regalo}. El contrato dice que ahora debo celebrarlo aunque no quiera.',
 'con {regalo} casi siento la gravedad de vuelta. Gracias por rescatar el ánimo.',
 'qué lujo ese detalle de {regalo}. Te ganas retrato y mi mejor cara de prisionero feliz.',
 '¡{regalo}! Si sigues así compro la llave del taller. Va tu dibujo directo al cielo.',
 'mil gracias por {regalo}. No me saca de órbita, pero alegra bastante el turno.'
];

const recentRoom=[];
const bags=new Map();

function nextFromBag(key,items){
 let bag=bags.get(key);
 if(!bag || !bag.length){
  bag=[...items];
  for(let i=bag.length-1;i>0;i--){
   const j=Math.floor(Math.random()*(i+1));
   [bag[i],bag[j]]=[bag[j],bag[i]];
  }
  bags.set(key,bag);
 }
 return bag.pop();
}

function rememberRoom(text){
 if(!text)return;
 recentRoom.push(text);
 if(recentRoom.length>8)recentRoom.shift();
}

export function forVoice(value){
 const clean=String(value).replace(/[\p{Cc}\p{Cf}*_~`]/gu,' ').replace(/\s+/gu,' ').trim();
 if(clean.length<=300)return clean;
 const cut=clean.slice(0,299).replace(/[\uD800-\uDBFF]$/u,'');
 const space=cut.lastIndexOf(' ');
 return (space>240?cut.slice(0,space):cut)+'…';
}

export function addressViewer(rawName,answer){
 const name=forVoice(rawName||'amigo').replace(/^@/,'').trim().slice(0,48)||'amigo';
 const text=forVoice(answer).normalize('NFC');
 const escaped=name.normalize('NFC').replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
 const mention=new RegExp('(?<![\\p{L}\\p{N}])@?'+escaped+'(?![\\p{L}\\p{N}])','iu');
 return forVoice(mention.test(text)?text:name+', '+text);
}

export function welcomeLine(rawName){
 const line=nextFromBag('welcome',WELCOME_LINES);
 return addressViewer(rawName,line);
}

export function fallbackReaction(job){
 if(job.type==='gift'){
  const raw=nextFromBag('gift',GIFT_FALLBACKS).replaceAll('{regalo}',()=>forVoice(job.gift||'el regalo'));
  return addressViewer(job.name,raw);
 }
 return addressViewer(job.name,nextFromBag('follow',FOLLOW_FALLBACKS));
}

export function sceneAnnouncement(sceneId){
 return SCENE_INTROS[sceneId]||SCENE_INTROS.taller;
}

export function detectSceneCommand(text){
 const low=String(text||'').normalize('NFD').replace(/\p{Diacritic}/gu,'').toLowerCase();
 if(/\b(taller|estudio)\b/.test(low))return 'taller';
 if(/\b(cocina|tostadora|desayuno)\b/.test(low))return 'cocina';
 if(/\b(esclusa|compuerta|escotilla)\b/.test(low))return 'esclusa';
 if(/\b(paseo|espacio|exterior|caminata)\b/.test(low))return 'paseo';
 if(/\b(galeria|museo|cuadros)\b/.test(low))return 'galeria';
 if(/\b(oficina|contrato|burocracia|sellos)\b/.test(low))return 'oficina';
 if(/\b(libertad|playa|vacaciones)\b/.test(low))return 'libertad';
 return null;
}

export function detectCommand(text){
 const low=String(text||'').normalize('NFD').replace(/\p{Diacritic}/gu,'').toLowerCase();
 if(/\b(tostada|tostadora|pan)\b/.test(low))return 'tostada';
 if(/\b(escotilla|palanca|compuerta)\b/.test(low))return 'escotilla';
 if(/\b(alarma|sirena|roja)\b/.test(low))return 'alarma';
 if(/\b(basura|chatarra|cable|deriva)\b/.test(low))return 'basura';
 if(/\b(curador|foco|firma)\b/.test(low))return 'curador';
 if(/\b(sello|clausula|archivo|contrato)\b/.test(low))return 'sello';
 if(/\b(playa|brindis|maleta)\b/.test(low))return 'playa';
 if(/\b(gravedad|flota|flotar|vuela|volar)\b/.test(low))return 'flotar';
 if(/\b(puerta|salir|salida|abre|escapa|escape)\b/.test(low))return 'puerta';
 if(/\b(radio|tierra|sos|ayuda|llamada)\b/.test(low))return 'radio';
 if(/\b(luz|apaga|apagar|oscuro|lampara|foco)\b/.test(low))return 'luz';
 if(/\b(esconde|escondete|escondite|oculta|ocultate)\b/.test(low))return 'escondite';
 if(/\b(siesta|duerme|dormir|descansa)\b/.test(low))return 'siesta';
 if(/\b(camara|acercate|mira|mirame)\b/.test(low))return 'camara';
 if(/\b(pista|escribe|anota|dibuja|firma)\b/.test(low))return 'pista';
 return null;
}

function antiRepeatNote(){
 if(!recentRoom.length)return '';
 return ' Respuestas recientes que NO debes repetir ni parafrasear igual: '+recentRoom.slice(-5).map(s=>'"'+s+'"').join(' | ');
}

function worldNote(world){
 if(!world)return '';
 const sceneTxt=SCENE_DESCRIPTIONS[world.scene]||SCENE_DESCRIPTIONS.taller;
 const witnesses=Array.isArray(world.witnesses)&&world.witnesses.length?world.witnesses.slice(-4).join(', '):'ninguno todavía';
 return ' [ESTADO DEL MUNDO: '+sceneTxt+' Fianza restante: '+world.fianza+' créditos. Ánimo actual: '+world.mood+'. Retratos hoy: '+world.portraits+'. Últimos testigos: '+witnesses+'.]';
}

const CMD_CONTEXT={
 flotar:'El espectador acaba de apagar la gravedad del taller y estás flotando.',
 puerta:'El espectador te mandó a intentar abrir la puerta de SALIDA (sigue cerrada).',
 radio:'El espectador activó la radio para llamar a la Tierra (contesta la tostadora o estática).',
 luz:'El espectador cambió la iluminación de la sala.',
 escondite:'El espectador te mandó a esconderte detrás de la mesa.',
 siesta:'El espectador te dejó echar una siesta corta sobre la mesa.',
 camara:'El espectador pidió que te acerques a mirar a la cámara.',
 pista:'Acabas de anotar el nombre de este espectador como pista en tu caballete.',
 tostada:'La tostadora orbital acaba de saltar con un mensaje en clave.',
 escotilla:'Revisaste la compuerta pesada de la esclusa orbital.',
 alarma:'Activaste la alarma roja de la esclusa.',
 basura:'Apartaste chatarra orbital flotando junto a tu casco.',
 curador:'Acomodaste los cuadros de los espectadores en la galería.',
 sello:'Estampaste un sello burocrático sobre la letra pequeña del contrato.',
 playa:'Celebras frente a la playa pintada de la escena Libertad.'
};

export async function reply(job,memory,world){
 const name=forVoice(job.name||'amigo').slice(0,48);
 const history=job.userId?(memory.get(job.userId)||[]):[];
 const comment={role:'user',content:job.comment};
 const cmdNote=job.cmd&&CMD_CONTEXT[job.cmd]?' [ACCIÓN: '+CMD_CONTEXT[job.cmd]+']':'';
 const text=await askPool([{role:'system',content:SYSTEM_PROMPT+worldNote(world)+cmdNote+antiRepeatNote()},...history,comment]);
 const spoken=addressViewer(name,text);
 rememberRoom(forVoice(text));
 if(job.userId){
  memory.delete(job.userId);
  memory.set(job.userId,[...history,comment,{role:'assistant',content:forVoice(text)}].slice(-6));
  if(memory.size>150)memory.delete(memory.keys().next().value);
 }
 return spoken;
}

export async function reactToEvent(job,memory,world){
 const name=forVoice(job.name||'amigo').slice(0,48);
 const history=job.userId?(memory.get(job.userId)||[]):[];
 const prompt=job.type==='gift'
  ?'[EVENTO: '+name+' envió el regalo "'+(job.gift||'regalo')+'"'+(job.dance?' y te toca bailar obligado':'')+']. Agradécelo con tu humor de pintor atrapado en órbita y menciona que vas a pintar su retrato.'
  :'[EVENTO: '+name+' acaba de seguirte]. Reacciona con humor de pintor atrapado en órbita (otro testigo/cómplice) y dile que le pintas su retrato.';
 const eventMsg={role:'user',content:prompt};
 const text=await askPool([{role:'system',content:SYSTEM_PROMPT+worldNote(world)+antiRepeatNote()},...history,eventMsg]);
 const spoken=addressViewer(name,text);
 rememberRoom(forVoice(text));
 if(job.userId){
  memory.delete(job.userId);
  memory.set(job.userId,[...history,eventMsg,{role:'assistant',content:forVoice(text)}].slice(-6));
  if(memory.size>150)memory.delete(memory.keys().next().value);
 }
 return spoken;
}
