import {disposeGroup} from './dispose.js';
import {sceneBuilders} from './helpers.js';

export default {
 id:'galeria',
 name:'Galería de retratos',
 hud:{tag:'GALERÍA · COLECCIÓN TESTIGOS',cmds:['curador','foco','firma','flotar','pista']},
 sky:{background:'#23192b',accent:'#f0c975',mode:'gradiente'},
 anchors:{artist:[-1.25,-.4,.35],easel:[.67,.36,0],door:null,radio:null},
 ambient:'/tinta.mp3',
 intro:'Galería orbital. Mis retratos colgados con foco de museo y cero entrada vendida.',
 lines:{
  curador:[
   'Acomodo los marcos al milímetro para que parezca museo y no evidencia judicial.',
   'Esta exposición se llama "Páguenme la fianza en órbita". Entrada libre.',
   'Si enderezo ese cuadro tres veces seguidas igual me dan diploma de curador.'
  ],
  foco:[
   'Luz dramática de galería. Ahora hasta mis bocetos nerviosos parecen arte serio.',
   'Enciendo los reflectores para los testigos de hoy. Que se note el grafo en papel.',
   'Con este foco hasta una mancha de café parece retrato existencial.'
  ],
  firma:[
   'Firmo abajo a la derecha por si algún día subastan este encierro.',
   'Un buen trazo final y al archivo permanente de la estación.',
   'Todos mis testigos tienen marco dorado. Yo sigo con la misma silla.'
  ]
 },
 build({T,root,lights}){
  const {mesh,oval,box,labelPlane}=sceneBuilders(T,root);
  const spotA=new T.PointLight(0xffe0a8,4.6,11,1.4);
  spotA.position.set(-1.5,2.1,.8);
  const spotB=new T.PointLight(0xffd28a,3.8,11,1.4);
  spotB.position.set(1.6,2.1,.8);
  root.add(spotA,spotB);

  // Gallery pedestal floor & velvet rope.
  box(0,-1.65,0,8,.22,3.8,0x352538);
  box(0,-1.70,1.92,8,.04,.04,0xf0c975);
  box(0,-3.46,0,8.2,.14,4.2,0x1d1421);

  for(const px of [-2.25,2.25]){
   mesh(new T.CylinderGeometry(.06,.07,1.0,12),0xf0c975,px,-1.15,1.45);
   oval(px,-.62,1.45,.09,.09,.09,0xf0c975);
  }
  for(let i=0;i<9;i++){
   const k=i/8,x=-2.25+k*4.5,sag=-.22*Math.sin(Math.PI*k);
   oval(x,-.74+sag,1.45,.07,.045,.045,0x8b2c3b);
  }

  // Framed portraits on the back gallery wall.
  const frames=[];
  const frameColors=[0x468e88,0xd87353,0x6e598c,0x5fb88c];
  const frameCoords=[[-1.95,1.55,-1.35],[.05,1.88,-1.35],[2.0,1.52,-1.35],[-2.15,.15,-1.25]];
  frameCoords.forEach(([fx,fy,fz],i)=>{
   const f=new T.Group();f.position.set(fx,fy,fz);root.add(f);
   box(0,0,0,.98,1.12,.08,0xe6aa53,f);
   box(0,0,.045,.82,.96,.02,0xf2ead7,f);
   oval(0,.08,.07,.24,.28,.04,frameColors[i%frameColors.length],f);
   box(0,-.28,.07,.48,.12,.02,0x352534,f);
   frames.push(f);
  });

  const plaque=labelPlane('EXPO TESTIGOS',.96,.26,'#1c1422','#f0c975','#f2ead7','700 20px monospace');
  plaque.mesh.position.set(0,.98,-1.32);root.add(plaque.mesh);

  let spotlightOn=true;

  const routines={
   curador(p,arc,r){
    r.troupe.position.x=-.65*arc;
    r.head.rotation.y=-.4*arc;
    r.tip.set(-1.35,.45+.2*Math.sin(p*Math.PI*4),-.5);
    frames[3].rotation.z=.08*Math.sin(p*Math.PI*6)*arc;
   },
   foco(p,arc,r){
    r.head.rotation.x=-.25*arc;
    r.tip.set(.2*Math.sin(p*Math.PI*2),1.2*arc,.3);
   },
   firma(p,arc,r){
    r.tip.set(.75+.4*Math.sin(p*Math.PI*6)*arc,.05+.2*arc,.2);
    r.head.rotation.y=.28*arc;
   }
  };

  return {
   routines,
   onCommand(cmd,job,ctx){
    if(cmd==='luz' || cmd==='foco'){spotlightOn=!spotlightOn;ctx.sfx('radio');return true;}
    return false;
   },
   update(t,dt){
    const target=spotlightOn?4.6:.6;
    spotA.intensity+=(target-spotA.intensity)*Math.min(1,dt*5);
    spotB.intensity+=(target*.85-spotB.intensity)*Math.min(1,dt*5);
    if(lights?.light)lights.light.intensity+=((spotlightOn?2.4:1.1)-lights.light.intensity)*Math.min(1,dt*5);
    frames.forEach((f,i)=>{
     if(i<3)f.rotation.z=.015*Math.sin(t*.7+i);
    });
   },
   dispose(){
    disposeGroup(root);
    plaque.tex.dispose();
   }
  };
 }
};
