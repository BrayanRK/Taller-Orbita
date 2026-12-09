import {disposeGroup} from './dispose.js';

export const SCENE_IDS=['taller','cocina','esclusa','paseo','galeria','oficina','libertad'];

export function createSceneManager({T,threeScene,stage,lights,rig,onSwap}){
 const cache=new Map();
 let currentDef=null;
 let currentInstance=null;
 let currentRoot=null;
 let switching=false;
 let queuedId=null;

 // Capas de transición: filo ámbar (abajo), barrido oscuro y tarjeta con el nombre de la escena.
 const edge=document.createElement('div');edge.id='sceneEdge';
 const wipe=document.createElement('div');wipe.id='sceneWipe';
 const card=document.createElement('div');card.id='sceneCard';
 const cardTag=document.createElement('p');
 const cardName=document.createElement('h2');
 card.append(cardTag,cardName);
 for(const el of [edge,wipe,card])el.setAttribute('aria-hidden','true');
 stage.append(edge,wipe,card);

 const wait=ms=>new Promise(r=>setTimeout(r,ms));
 const frame=()=>new Promise(r=>requestAnimationFrame(()=>r()));

 function setWipe(state){
  for(const el of [edge,wipe]){el.classList.remove('cover','exit');if(state)el.classList.add(state);}
 }
 async function resetWipe(){
  for(const el of [edge,wipe])el.classList.add('snap');
  setWipe('');
  void wipe.offsetWidth;
  await frame();
  for(const el of [edge,wipe])el.classList.remove('snap');
 }

 async function load(id){
  const safeId=SCENE_IDS.includes(id)?id:'taller';
  if(cache.has(safeId))return cache.get(safeId);
  const mod=await import('/scenes/'+safeId+'.js');
  const def=mod.default;
  cache.set(safeId,def);
  return def;
 }

 function preload(id){
  void load(id).catch(()=>{});
 }

 function mount(nextDef){
  if(currentInstance){
   try{currentInstance.dispose?.();}catch{}
   currentInstance=null;
  }
  if(currentRoot){
   threeScene.remove(currentRoot);
   disposeGroup(currentRoot);
   currentRoot=null;
  }
  const root=new T.Group();
  root.name='scene:'+nextDef.id;
  threeScene.add(root);
  currentRoot=root;
  currentDef=nextDef;
  if(nextDef.anchors?.artist)rig.setAnchor(nextDef.anchors.artist);
  return root;
 }

 async function go(id,{instant=false,reason='panel'}={}){
  const safeId=SCENE_IDS.includes(id)?id:'taller';
  if(currentDef?.id===safeId && currentInstance)return currentDef;
  if(switching){queuedId=safeId;return null;}
  switching=true;
  try{
   const nextDef=await load(safeId);

   if(!instant){
    cardTag.textContent=(nextDef.hud?.tag||'').toUpperCase();
    cardName.textContent=nextDef.name||nextDef.id;
    stage.classList.add('switching');
    setWipe('cover');
    await wait(480);
    card.classList.add('show');
   }

   const root=mount(nextDef);
   try{currentInstance=nextDef.build({T,root,lights,rig});}
   catch(err){console.error('Escena '+nextDef.id+' falló al construirse',err);currentInstance=null;}
   onSwap?.(nextDef,currentInstance,reason);

   const nextIdx=(SCENE_IDS.indexOf(safeId)+1)%SCENE_IDS.length;
   preload(SCENE_IDS[nextIdx]);

   if(!instant){
    await wait(620);
    card.classList.remove('show');
    await wait(120);
    stage.classList.remove('switching');
    setWipe('exit');
    await wait(560);
    await resetWipe();
   }
   return nextDef;
  }finally{
   switching=false;
   if(queuedId && queuedId!==currentDef?.id){
    const next=queuedId;
    queuedId=null;
    void go(next,{instant:false,reason:'queued'});
   }else{
    queuedId=null;
   }
  }
 }

 return {
  go,
  preload,
  list:()=>[...SCENE_IDS],
  get current(){return currentDef;},
  get instance(){return currentInstance;},
  get root(){return currentRoot;},
  get busy(){return switching;}
 };
}
