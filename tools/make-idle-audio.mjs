import {synthesizeEdgeOgg} from '../live/edge-tts.mjs';
import {readFile,readdir,writeFile,access} from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';

const rootDir=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const idleDir=path.join(rootDir,'public','live','idle');
const idleJsonPath=path.join(rootDir,'public','live','idle-lines.json');
const scenesDir=path.join(rootDir,'public','live','scenes');

const dryRun=process.argv.includes('--dry-run');
const url=process.env.LOQUENDO_LIVE_URL;
const apiKey=process.env.LOQUENDO_LIVE_API_KEY||'';

async function exists(file){
 try{await access(file);return true;}catch{return false;}
}

const jobs=[];

// 1. Base taller lines from idle-lines.json -> fox-<routine>-<idx>.ogg
const baseLines=JSON.parse(await readFile(idleJsonPath,'utf8'));
for(const [routine,variants] of Object.entries(baseLines)){
 if(!Array.isArray(variants))continue;
 variants.forEach((text,idx)=>{
  jobs.push({scene:'taller',routine,idx,text,file:path.join(idleDir,`fox-${routine}-${idx}.ogg`)});
 });
}

// 2. Scene-specific lines from public/live/scenes/*.js -> <sceneId>-<routine>-<idx>.ogg
const sceneFiles=(await readdir(scenesDir)).filter(f=>f.endsWith('.js') && !['manager.js','dispose.js','helpers.js','oleo.js','taller.js'].includes(f));
for(const file of sceneFiles.sort()){
 const mod=await import(pathToFileURL(path.join(scenesDir,file)).href);
 const def=mod.default;
 if(!def?.id || !def.lines)continue;
 for(const [routine,variants] of Object.entries(def.lines)){
  if(!Array.isArray(variants))continue;
  variants.forEach((text,idx)=>{
   jobs.push({scene:def.id,routine,idx,text,file:path.join(idleDir,`${def.id}-${routine}-${idx}.ogg`)});
  });
 }
}

const sleep=ms=>new Promise(r=>setTimeout(r,ms));

async function fetchVoiceWithRetry(text){
 for(let attempt=0;attempt<3;attempt++){
  const r=await fetch(url,{
   method:'POST',
   headers:{'Content-Type':'application/json','x-api-key':apiKey},
   body:JSON.stringify({text,format:'ogg'}),
   signal:AbortSignal.timeout(12000)
  });
  if(r.status===429){
   const retrySec=Math.max(5,Number(r.headers.get('retry-after'))||62);
   console.log(`Rate limit (429): esperando ${retrySec}s...`);
   await sleep(retrySec*1000);
   continue;
  }
  if(!r.ok)throw Error(`HTTP ${r.status}`);
  return await r.json();
 }
 throw Error('HTTP 429 tras reintentos');
}

let missing=0,generated=0,failed=0;
for(const job of jobs){
 if(job.text.length>185){
  console.warn(`AVISO (${job.scene}/${job.routine}-${job.idx}): ${job.text.length} chars > 185`);
 }
 if(await exists(job.file))continue;
 missing++;
 if(dryRun){
  console.log(`[dry-run] faltante: ${path.relative(rootDir,job.file)} (${job.text.length} chars)`);
  continue;
 }
 if(job.scene==='taller'){
  try{
   const audio=await synthesizeEdgeOgg(job.text);
   await writeFile(job.file,Buffer.from(audio,'base64'));generated++;
  }catch{console.error('No se pudo grabar '+job.routine+'-'+job.idx);failed++;}
  continue;
 }
 if(!url){
  console.error('Falta LOQUENDO_LIVE_URL en el entorno (.env).');
  process.exit(1);
 }
 try{
  const data=await fetchVoiceWithRetry(job.text);
  if(!data?.audioBase64)throw Error('Respuesta sin audioBase64');
  await writeFile(job.file,Buffer.from(data.audioBase64,'base64'));
  generated++;
  console.log(`OK: ${path.relative(rootDir,job.file)}`);
  await sleep(3200);
 }catch(err){
  failed++;
  console.warn(`Error generando ${path.relative(rootDir,job.file)}: ${err.message}`);
 }
}

console.log(`Resumen: total=${jobs.length}, faltantes=${missing}, generados=${generated}, errores=${failed}`);
if(failed>0)process.exitCode=1;
