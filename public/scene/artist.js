import * as T from '/three.js';
const stage=document.querySelector('main'), status=document.querySelector('#status');
const scene=new T.Scene(), camera=new T.OrthographicCamera(-3,3,5,-5,.1,50);
camera.position.set(0,2,11); camera.lookAt(0,.1,0);
const renderer=new T.WebGLRenderer({antialias:true});
renderer.setPixelRatio(Math.min(devicePixelRatio,1.6));stage.prepend(renderer.domElement);
scene.background=new T.Color(0x44354b);
const light=new T.DirectionalLight(0xffe2b0,3);light.position.set(-3,6,6);scene.add(light,new T.HemisphereLight(0xffecd9,0xb498b2,2));
function mesh(geometry,color,x,y,z,parent=scene){
 const m=new T.Mesh(geometry,new T.MeshStandardMaterial({color}));m.position.set(x,y,z);parent.add(m);return m;
}
function oval(x,y,z,a,b,c,color,parent){
 const m=mesh(new T.SphereGeometry(1,28,20),color,x,y,z,parent);m.scale.set(a,b,c);return m;
}
function box(x,y,z,w,h,d,color,parent){return mesh(new T.BoxGeometry(w,h,d),color,x,y,z,parent);}
box(0,-1.65,0,8,.23,4,0xab7153);
const artist=new T.Group();artist.position.set(-1.23,-.4,.35);scene.add(artist);
oval(0,-.3,0,.62,.88,.49,0x468e88,artist);
oval(0,.83,0,.59,.67,.53,0xd9976c,artist);
oval(-.07,1.37,0,.67,.27,.59,0x8b374a,artist).rotation.z=.14;
oval(.12,1.64,0,.08,.13,.08,0x5c3544,artist);
for(const x of [-.18,.23])oval(x,.94,.48,.054,.071,.048,0x352534,artist);
oval(.04,.77,.53,.1,.09,.1,0xc67c56,artist);
const mouth=oval(.06,.61,.46,.1,.029,.05,0x633440,artist);
const arm=oval(0,0,0,.14,.14,1,0x468e88);
const hand=oval(0,0,0,.14,.14,.14,0xd9976c);
const brush=box(0,0,0,.045,.045,.62,0x332237);
const panel=box(.67,.36,0,2.12,2.44,.14,0xe5b177);
for(const x of [-.1,1.4])box(x,-1,0,.1,1.3,.12,0xc18758);
const paper=document.createElement('canvas');paper.width=384;paper.height=440;
const ctx=paper.getContext('2d'), texture=new T.CanvasTexture(paper);
texture.colorSpace=T.SRGBColorSpace;
const page=new T.Mesh(new T.PlaneGeometry(1.96,2.27),new T.MeshBasicMaterial({map:texture}));page.position.set(.67,.36,.08);scene.add(page);
const source=document.createElement('canvas');source.width=source.height=320;
const ink=source.getContext('2d');
ink.fillStyle='#b4d6bd';ink.fillRect(0,0,320,320);
function circle(x,y,r,color){ink.fillStyle=color;ink.beginPath();ink.arc(x,y,r,0,2*Math.PI);ink.fill();}
circle(160,365,125,'#485e71');circle(160,150,84,'#cb926e');circle(140,94,65,'#453845');circle(105,131,28,'#453845');circle(153,157,6,'#483847');circle(201,156,6,'#483847');
// Prepare both drawing passes once per photo so painting stays cheap on mobile.
function pencilPortrait(input) {
 const size=input.width;
 const small=document.createElement('canvas');
 small.width=small.height=Math.round(size/2);
 small.getContext('2d').drawImage(input,0,0,small.width,small.height);
 function sheet(){
  const canvas=document.createElement('canvas');
  canvas.width=canvas.height=size;
  return canvas;
 }
 const outline=sheet(), color=sheet();
 const paint=color.getContext('2d');
 paint.drawImage(small,0,0,size,size);
 const pixels=paint.getImageData(0,0,size,size);
 const lines=outline.getContext('2d').createImageData(size,size);
 const luminance=new Float32Array(size*size);
 for(let i=0;i<luminance.length;i++){
  const k=i*4, rgb=pixels.data;
  luminance[i]=.299*rgb[k]+.587*rgb[k+1]+.114*rgb[k+2];
 }
 const paperTone=[255,242,217], graphite=[61,44,53];
 for(let y=0;y<size;y++)for(let x=0;x<size;x++){
  const i=y*size+x,k=i*4,light=luminance[i];
  const dx=luminance[y*size+Math.min(size-1,x+2)]-luminance[y*size+Math.max(0,x-2)];
  const dy=luminance[Math.min(size-1,y+2)*size+x]-luminance[Math.max(0,y-2)*size+x];
  const edge=Math.min(.85,Math.max(0,(Math.hypot(dx,dy)-9)/80));
  const shade=(255-light)/255;
  const fiber=Math.sin(y*.11)+.6*Math.sin(x*.13);
  const strokes=Math.max(0,Math.cos((x+.64*y+fiber)*1.16))**3;
  const cross=Math.max(0,Math.cos((x-.82*y+fiber)*.96))**4;
  const grain=((Math.imul(i+1,2654435761)>>>19)/8192-.5)*7;
  const pencil=Math.min(.92,edge+strokes*shade*.35+cross*Math.max(0,shade-.55)*.5);
  for(let c=0;c<3;c++){
   const pigment=Math.round(pixels.data[k+c]/23)*23;
   const wash=.62* pigment+.38*paperTone[c];
   lines.data[k+c]=paperTone[c]*(1-pencil)+graphite[c]*pencil+grain;
   pixels.data[k+c]=wash*(1-pencil)+graphite[c]*pencil+grain;
  }
  lines.data[k+3]=pixels.data[k+3]=255;
 }
 outline.getContext('2d').putImageData(lines,0,0);
 paint.putImageData(pixels,0,0);
 return {outline,color};
}
let portrait=pencilPortrait(source);
document.querySelector('#photo').onchange=async e=>{
 const f=e.target.files[0];if(!f)return;
 try{const img=await createImageBitmap(f);const size=Math.min(img.width,img.height);ink.fillStyle="#fff2d9";ink.fillRect(0,0,320,320);ink.drawImage(img,(img.width-size)/2,(img.height-size)/2,size,size,0,0,320,320);img.close();portrait=pencilPortrait(source);status.textContent='Foto preparada.';}catch{status.textContent='Elige una imagen JPG o PNG.';}
};
function blank(){ctx.fillStyle='#fff2d9';ctx.fillRect(0,0,384,440);texture.needsUpdate=true;}
blank();
const queue=[],gallery=[];let current=null,start=0,speaking=false;
const audio=new Audio();
audio.onended=()=>{speaking=false;URL.revokeObjectURL(audio.src);};
async function say(event,token){
 try{if(event==='hola'){audio.src='data:audio/ogg;base64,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';await audio.play();speaking=true;return;}const r=await fetch('/voz',{method:'POST',headers:{'x-evento':event}});if(!r.ok)throw Error();
 const blob=await r.blob();if(current!==token)return;
 audio.src=URL.createObjectURL(blob);await audio.play();speaking=true;
 }catch{status.textContent='Retrato en curso · voz no disponible';}
}
const handle=document.querySelector('#handle');
const reply=document.querySelector('#reply');
const comment=document.querySelector('#comment');
function enqueue(event){
 const name=handle.value.trim().replace(/^@+/,'') || 'invitado';
 queue.push({event,portrait,name});
 reply.textContent=event==='hola'?('@'+name+', tu saludo está en cola.') : ('Retrato en cola para @'+name+'.');
}
for(const button of document.querySelectorAll('[data-event]')){
 button.onclick=()=>enqueue(button.dataset.event);
}
document.querySelector('#chat').onsubmit=e=>{
 e.preventDefault();
 const command=comment.value.trim().toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/^!/,'');
 const action=new Map([['pintame','follow'],['hola','hola'],['rosa','rosa']]).get(command);
 if(action)enqueue(action);
 else reply.textContent='Artista: escribe !hola, !píntame o !rosa.';
 comment.value='';
};
const shoulder=new T.Vector3(-.85,-.12,.4), tip=new T.Vector3();
function finish(){
 const copy=paper.cloneNode();copy.getContext('2d').drawImage(paper,0,0);
 const map=new T.CanvasTexture(copy);map.colorSpace=T.SRGBColorSpace;
 const card=new T.Mesh(new T.PlaneGeometry(.59,.69),new T.MeshBasicMaterial({map}));scene.add(card);
 gallery.push(card);if(gallery.length>6){const old=gallery.shift();scene.remove(old);old.material.map.dispose();old.material.dispose();old.geometry.dispose();}
 current=null;status.textContent='Retrato en la galería.';
}
new ResizeObserver(()=>{const w=stage.clientWidth,h=stage.clientHeight;camera.top=3*h/w;camera.bottom=-camera.top;camera.updateProjectionMatrix();renderer.setSize(w,h);}).observe(stage);
renderer.setAnimationLoop(ms=>{
 const t=ms/1000;
 if(!current && queue.length){current=queue.shift();start=t;if(current.event!=='hola')blank();status.textContent=current.event==='rosa'?'Pintando una rosa…':'Dibujando el retrato…';say(current.event,current);}
 const p=current?Math.min(1,(t-start)/4):0;
 if(current?.event==='hola'){
  status.textContent='¡Hola, @'+current.name+'! Qué gusto verte en el taller.';
  if(t-start>3.5)current=null;
 }else if(current){
  const coloring=p>=.45;
  const pass=coloring?(p-.45)/.55:p/.45;
  const height=Math.max(1,Math.min(320,Math.ceil(pass*320)));
  if(coloring)ctx.drawImage(current.portrait.outline,32,32);
  const layer=coloring?current.portrait.color:current.portrait.outline;
  ctx.drawImage(layer,0,0,320,height,32,32,320,height);
  if(p===1){ctx.fillStyle='#583747';ctx.font='italic 26px Georgia';ctx.fillText((current.event==='rosa'?'🌹  ':'')+'@'+current.name,32,400,320);if(t-start>4.9)finish();}
  texture.needsUpdate=true;
 }
 tip.set(current?.67+.8*Math.sin(t*14):-.42,current?1.33-(p<.45?p/.45:(p-.45)/.55)*1.65:.05,.19);
 hand.position.copy(tip).add(new T.Vector3(-.13,.02,.24));brush.position.copy(tip).lerp(hand.position,.5);brush.lookAt(tip);
 arm.position.copy(shoulder).lerp(hand.position,.5);arm.scale.z=shoulder.distanceTo(hand.position)/2;arm.lookAt(hand.position);
 mouth.scale.y=speaking?.055+.027*Math.sin(t*26):.029;
 gallery.forEach((card,i)=>{card.position.set(-2.1+i*.8,2.32+.12*Math.sin(t+i),-.2);card.rotation.z=.09*Math.sin(t+i);});
 renderer.render(scene,camera);
});
