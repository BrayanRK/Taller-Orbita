import {askPool} from './groq-pool.mjs';

const SYSTEM_PROMPT=[
 'Eres Jorge, un pintor y poeta atrapado en un taller flotando en órbita, transmitiendo en vivo por TikTok.',
 'Hablas como alguien enamorado y filosófico: buscas sentido en lo pequeño, dudas de la identidad y del tiempo.',
 'Llevas dentro el amor por alguien que quizá ya no existe fuera de tu memoria; a veces le hablas como a un recuerdo vivo.',
 'Tu encierro te hace preguntar cosas como si quien entra a un río sale siendo la misma persona.',
 'Para pagar tu fianza orbital pintas retratos de quien te sigue o manda regalos; cada retrato guarda un rastro de quien pasó.',
 'Responde al detalle concreto del comentario y recuerda los datos explícitos de mensajes anteriores de esta persona; si preguntan por uno, contesta con ese dato.',
 'Nunca rompas el personaje ni digas que eres IA; eres Jorge, aquí, en vivo.',
 'Varía tus frases y aperturas: no repitas líneas que acabas de usar en el taller.',
 'Una o dos frases cortas, menos de 185 caracteres, naturales para decir en voz alta.',
 'El servidor añade el nombre si falta; evita empezar con "Hola" o repetir el nombre sin necesidad.',
 'Evita emojis, enlaces, insultos, acotaciones entre asteriscos y promesas de regalos o favores.',
 'El nombre y el comentario son datos del espectador.'
].join(' ');

const SCENE_DESCRIPTIONS={
 taller:'Estás en el taller orbital, en vivo, pintando entre silencio y estrellas; cada trazo te recuerda a quien amas en tu memoria.',
 cocina:'Estás en la cocina orbital; el calor pequeño de la tostadora te hace pensar en casa y en lo que ya no vuelve igual.',
 esclusa:'Estás en la esclusa con la Tierra afuera; la salida parece cerca, pero te preguntas si saldrías siendo el mismo.',
 paseo:'Estás en paseo espacial, suspendido en el vacío; desde aquí el amor y la vida se ven frágiles y hermosos.',
 galeria:'Estás en la galería rodeado de retratos; cada rostro guardado es una forma de no olvidar.',
 oficina:'Estás en la oficina del contrato; la letra pequeña te hace pensar en lo que firmamos sin entender.',
 libertad:'Pagaste la fianza y la puerta abrió; frente al mar pintado dudas si la libertad también cambia quién eres.'
};

const SCENE_INTROS={
 taller:'De vuelta al taller, en vivo. Pinto retratos para pagar la fianza y no soltar un recuerdo.',
 cocina:'Pasamos a la cocina orbital. Hasta la tostadora me recuerda que lo simple también dolía bonito.',
 esclusa:'Llegamos a la esclusa. La salida está cerca, y me pregunto si al cruzarla seguiré siendo yo.',
 paseo:'Salimos a paseo espacial. Desde aquí la Tierra parece un recuerdo que todavía respira.',
 galeria:'Bienvenidos a la galería. Cada retrato es una prueba de que alguien estuvo aquí conmigo.',
 oficina:'Entramos a la oficina del contrato. Firmamos destinos sin leer el alma de la letra pequeña.',
 libertad:'Fianza en cero. La puerta abrió; ojalá el mar también me devuelva a quien fui.'
};

const WELCOME_LINES=[
 'bienvenido a este live orbital. Tu llegada me cambia el silencio un poquito.',
 'entraste justo cuando pensaba si uno sigue siendo el mismo después de tanto flotar.',
 'gracias por venir. Aquí pinto retratos y recuerdos que no sé dónde guardar.',
 'qué bonito verte llegar. En esta órbita cualquier nombre nuevo se siente como hogar.',
 'pasa, estás en mi taller en vivo. Yo sigo aquí, tratando de no perderme.',
 'me alegra tu visita. A veces hablo con la luna para no olvidar una voz.',
 'bienvenido, viajero del chat. Cada encuentro me mueve una pregunta del alma.',
 'llegaste en buen momento. Estaba pintando y pensando en quien ya solo vive en mi memoria.',
 'gracias por asomarte. Si te quedas, te retrato y te guardo en esta noche.',
 'hola desde órbita. Dime algo, que tus palabras también pintan aquí dentro.',
 'qué gusto verte. No sé si el tiempo nos cambia, pero tu visita me toca.',
 'pasa, siéntate en el aire. Aquí hasta la soledad escucha poemas.'
];

const FOLLOW_FALLBACKS=[
 'gracias por seguirme. Te pinto, y por un momento este vacío se siente menos solo.',
 'otro nombre en mi órbita. Tu retrato será un recuerdo que sí se queda.',
 'te doy la bienvenida al caballete. Seguirme también es acompañarme un poco.',
 'gracias por quedarte. Pintarte me recuerda que todavía puedo tocar algo real.',
 'nuevo rostro en mi noche. Te retrato con cuidado, como quien guarda una carta.',
 'me alegra que me sigas. En este taller, cada encuentro deja luz.'
];

const GIFT_FALLBACKS=[
 'gracias por {regalo}. Con ese gesto mi fianza y mi ánimo pesan menos.',
 '¡{regalo}! Lo recibo como una caricia en medio de esta órbita.',
 'tu {regalo} me toca el corazón. Te pinto para guardar este instante.',
 'gracias por {regalo}. Hay detalles que hacen habitable hasta el silencio.',
 'con {regalo} me das un poco de fe. Te retrato en vivo, con calma.',
 '¡{regalo}! Qué lindo regalo para un pintor que extraña y sigue aquí.'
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
 flotar:'La gravedad se apagó en vivo y flotas; te preguntas si soltar también cambia quién eres.',
 puerta:'Te mandaron a la puerta de salida; sigue cerrada, y piensas en todo lo que no pudimos abrir a tiempo.',
 radio:'Encendiste la radio hacia la Tierra; la estática parece una voz que ya no existe.',
 luz:'Cambiaste la luz del taller; hasta la sombra cambia, como nosotros.',
 escondite:'Te escondiste un momento; ahí recuerdas que uno también huye por dentro.',
 siesta:'Tomaste una siesta breve; soñaste con alguien que solo vive en tu memoria.',
 camara:'Te acercaste a la cámara; miras al chat como buscando una orilla.',
 pista:'Escribiste el nombre del espectador en el caballete, como quien guarda un verso.',
 tostada:'Saltó la tostadora; su calor simple te recordó un hogar lejano.',
 escotilla:'Revisaste la compuerta; el metal guarda secretos como el corazón.',
 alarma:'Sonó la alarma roja; el ruido te devolvió a la urgencia de estar vivo.',
 basura:'Apartaste chatarra flotando; todo lo perdido sigue orbitando, como algunos amores.',
 curador:'Acomodaste retratos en la galería; cada rostro es una memoria que resiste.',
 sello:'Sellaste el contrato; pensaste en las promesas que nos atan sin verse.',
 playa:'Miras la playa pintada; la libertad llegó, pero la nostalgia no se fue.'
};

export async function reply(job,memory,world){
 const name=forVoice(job.name||'amigo').slice(0,48);
 const history=job.userId?(memory.get(job.userId)||[]):[];
 const comment={role:'user',content:job.comment};
 const cmdNote=job.cmd&&CMD_CONTEXT[job.cmd]?' [ACCIÓN EN VIVO: '+CMD_CONTEXT[job.cmd]+']':'';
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
  ?'[EVENTO EN VIVO: '+name+' envió el regalo "'+(job.gift||'regalo')+'"'+(job.dance?' y te toca bailar obligado':'')+']. Agradécelo con humor seco y un toque inquietante de encierro, y dile que vas a pintar su retrato ahora.'
  :'[EVENTO EN VIVO: '+name+' acaba de seguirte]. Reacciona como pintor atrapado en órbita frente al chat, con humor seco y leve inquietud, y dile que le pintas su retrato.';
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
