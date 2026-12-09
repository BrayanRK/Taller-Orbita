import {disposeGroup} from './dispose.js';
import {sceneBuilders} from './helpers.js';

export default {
 id:'oficina',
 name:'Oficina del contrato',
 hud:{tag:'EXPEDIENTE 27-B · LETRA PEQUEÑA',cmds:['sello','clausula','archivo','luz','pista']},
 sky:{background:'#1d2422',accent:'#e6aa53',mode:'gradiente'},
 anchors:{artist:[-1.2,-.4,.35],easel:[.67,.36,0],door:null,radio:null},
 ambient:'/tinta.mp3',
 intro:'Oficina del contrato. Aquí archivaron mi sentido común cuando firmé sin lentes.',
 lines:{
  sello:[
   'Sello de denegado otra vez. Al parecer respirar fuera de turno cuesta recargo.',
   'Estampo tinta roja sobre otro formulario. Nadie lo lee, pero suena muy oficial.',
   'Cada golpe del sello me recuerda por qué hay que leer la página cuarenta y ocho.'
  ],
  clausula:[
   'Cláusula nueve, inciso B: el residente no podrá salir hasta terminar de caer bien.',
   'Aquí dice en letra de dos píxeles que la gravedad es un servicio premium.',
   'Mira esa letra pequeña: literalmente ocupa más espacio que mi cama.'
  ],
  archivo:[
   'Archivadores llenos de solicitudes de vacaciones rechazadas en tres copias.',
   'Busco mi contrato original entre carpetas. Seguro está debajo de una multa orbital.',
   'Cajón A: quejas. Cajón B: más quejas. Cajón C: las llaves que nunca existieron.'
  ]
 },
 build({T,root,lights}){
  const {mesh,oval,box,labelPlane}=sceneBuilders(T,root);
  const bankerLight=new T.PointLight(0x98f0a4,4.2,9,1.5);
  bankerLight.position.set(1.85,.6,.85);
  root.add(bankerLight);

  // Bureaucratic desk & floor.
  box(0,-1.65,0,8,.24,3.8,0x6e4a38);
  box(0,-1.70,1.92,8,.04,.04,0xe6aa53);
  box(0,-3.46,0,8.2,.14,4.2,0x19201d);

  // Giant fine-print contract poster on back wall.
  const contractGroup=new T.Group();contractGroup.position.set(-1.38,1.55,-1.35);root.add(contractGroup);
  box(0,0,0,1.95,1.45,.05,0xf2ead7,contractGroup);
  const titleSign=labelPlane('CONTRATO',1.5,.28,'#f2ead7','#14121b','#14121b','800 26px sans-serif');
  titleSign.mesh.position.set(0,.46,.04);contractGroup.add(titleSign.mesh);
  for(let row=0;row<6;row++){
   box(0,.15-row*.12,.04,1.58,.032,.01,0x3c3742,contractGroup);
  }
  const stampBadge=labelPlane('DENEGADO',.86,.26,'#9b2c2c','#f2ead7','#f2ead7','800 22px monospace');
  stampBadge.mesh.position.set(.32,-.36,.05);
  stampBadge.mesh.rotation.z=-.18;
  contractGroup.add(stampBadge.mesh);

  // Filing cabinet on the left.
  const cabinet=new T.Group();cabinet.position.set(-2.45,-.65,-.85);root.add(cabinet);
  box(0,0,0,.92,1.95,.75,0x45534e,cabinet);
  for(const dy of [.55,0,-.55]){
   box(0,dy,.38,.78,.44,.03,0x586962,cabinet);
   box(0,dy,.41,.24,.04,.03,0xe6aa53,cabinet);
  }

  // Green banker's lamp & rubber stamp + paper stacks on desk.
  const deskLamp=new T.Group();deskLamp.position.set(2.15,-1.52,.35);root.add(deskLamp);
  mesh(new T.CylinderGeometry(.18,.22,.08,16),0x9a7538,0,.04,0,deskLamp);
  box(0,.55,0,.05,1.0,0.05,0xb89049,deskLamp);
  const greenShade=box(-.16,1.02,.08,.56,.20,.26,0x2b824d,deskLamp);
  greenShade.rotation.z=.15;

  const stampProp=new T.Group();stampProp.position.set(1.42,-1.38,1.18);root.add(stampProp);
  box(0,0,0,.38,.12,.22,0x8b2c3b,stampProp);
  mesh(new T.CylinderGeometry(.07,.05,.24,14),0x6e4a38,0,.16,0,stampProp);
  oval(0,.30,0,.09,.07,.09,0x6e4a38,stampProp);

  box(-.65,-1.44,1.25,.52,.18,.38,0xf2ead7);
  box(-.62,-1.28,1.25,.48,.12,.36,0xe6aa53);

  let stampBounce=0,lampOn=true,st1=false;

  const routines={
   sello(p,arc,r){
    r.troupe.position.x=.62*arc;
    r.head.rotation.y=.48*arc;
    r.tip.set(1.18*arc-.3*(1-arc),-.95*arc+.2*Math.abs(Math.sin(p*Math.PI*3)),.95*arc);
    stampBounce=Math.abs(Math.sin(p*Math.PI*3))*arc;
    if(p>.32 && !st1){st1=true;r.sfx?.('stamp');}
    if(p<=.05)st1=false;
   },
   clausula(p,arc,r){
    r.troupe.position.x=-.45*arc;
    r.head.rotation.y=-.45*arc;
    r.head.rotation.x=-.22*arc;
    r.tip.set(-1.1*arc,.55*arc,-.4);
   },
   archivo(p,arc,r){
    r.troupe.position.x=-.85*arc;
    r.head.rotation.y=-.65*arc;
    r.tip.set(-1.55*arc,-.2*arc,-.55);
   }
  };

  return {
   routines,
   onCommand(cmd,job,ctx){
    if(cmd==='luz'){lampOn=!lampOn;ctx.sfx('radio');return true;}
    if(cmd==='sello'){stampBounce=1;ctx.sfx('stamp');}
    return false;
   },
   onIdleEnd(){st1=false;},
   getCameraTarget(idleCurrent){
    if(idleCurrent==='clausula')return {zoom:1.14,look:[-.45,.35,0]};
    if(idleCurrent==='sello')return {zoom:1.15,look:[.48,-.35,0]};
    return null;
   },
   update(t,dt){
    stampBounce=Math.max(0,stampBounce-dt*1.8);
    stampProp.position.y=-1.38+stampBounce*.32;
    const target=lampOn?4.2:.4;
    bankerLight.intensity+=(target-bankerLight.intensity)*Math.min(1,dt*5);
    if(lights?.light)lights.light.intensity+=((lampOn?2.2:1.0)-lights.light.intensity)*Math.min(1,dt*5);
   },
   dispose(){
    disposeGroup(root);
    titleSign.tex.dispose();
    stampBadge.tex.dispose();
   }
  };
 }
};
