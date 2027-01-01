import http from 'node:http';
import {readFile} from 'node:fs/promises';
import {synthesizeEdgeOgg} from './live/edge-tts.mjs';
const files = new Map([
 ['/', ['public/index.html','text/html']], ['/scene.js',['public/scene/artist.js','text/javascript']],
 ['/three.js',['vendor/three.js','text/javascript']]
]);
http.createServer(async(req,res)=>{
 try {
  if(req.method==='POST' && req.url==='/voz'){
   const phrase=req.headers['x-evento']==='rosa'?'¡Gracias por la rosa! Esta va en tu retrato.':'¡Bienvenido al taller! Te voy a dibujar.';
   if(process.env.ORBITA_VOICE){
    try{
     const audioBase64=await synthesizeEdgeOgg(phrase,process.env.ORBITA_VOICE);
     res.writeHead(200,{'Content-Type':'audio/ogg'}).end(Buffer.from(audioBase64,'base64')); return;
    }catch{
     res.writeHead(200,{'Content-Type':'application/json','X-Orbita-No-Audio':'1'}).end(JSON.stringify({ok:true,phrase,audio:null})); return;
    }
   }
   const result=await fetch(process.env.LOQUENDO_LIVE_URL,{method:'POST',headers:{'Content-Type':'application/json','x-api-key':process.env.LOQUENDO_LIVE_API_KEY},body:JSON.stringify({text:phrase,format:'ogg'}),signal:AbortSignal.timeout(12000)});
   if(!result.ok) throw Error('Voz no disponible');
   const data=await result.json();
   res.writeHead(200,{'Content-Type':'audio/ogg'}).end(Buffer.from(data.audioBase64,'base64')); return;
  }
  const file=files.get(req.url);
  if(!file || req.method!=='GET'){res.writeHead(404).end();return;}
  const bytes=await readFile(new URL(file[0],import.meta.url));
  res.writeHead(200,{'Content-Type':file[1]+'; charset=utf-8'}).end(bytes);
 }catch{res.writeHead(502).end('Servicio no disponible');}
}).listen(Number(process.env.ORBITA_PORT)||4173,'127.0.0.1',()=>console.log('Taller Órbita · http://127.0.0.1:'+(Number(process.env.ORBITA_PORT)||4173)));
