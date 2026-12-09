import {disposeGroup} from './dispose.js';
import {sceneBuilders} from './helpers.js';

export default {
 id:'libertad',
 name:'Final «Libertad»',
 hud:{tag:'FIANZA SALDADA · PUERTA ABIERTA',cmds:['playa','brindis','salida','flotar','pista']},
 sky:{background:'#3a2d4c',accent:'#ffd27a',mode:'aurora'},
 anchors:{artist:[-1.15,-.4,.35],easel:[.67,.36,0],door:[-2.3,-.35,-.65],radio:null},
 ambient:'/tinta.mp3',
 intro:'Cero créditos de deuda. Por fin se abrió la puerta... y al fondo pinté mi playa.',
 lines:{
  playa:[
   'Fianza en cero y una playa pintada en la pared. No será Cancún, pero la vista la hice yo.',
   'Las olas no mojan y la arena no quema. Técnicamente es mejor que las vacaciones reales.',
   'Gracias a todos los testigos de la órbita. Sin ustedes seguiría negociando con la tostadora.'
  ],
  brindis:[
   'Brindo con café recalentado por el fin de este encierro artístico.',
   'A su salud, cómplices del chat. Me llevo la boina, el pincel y cero deudas.',
   'Contrato cumplido, retratos entregados y ni una multa pendiente en el expediente.'
  ],
  salida:[
   'La puerta por fin está abierta de par en par. Solo me falta recordar dónde dejé las llaves.',
   'Un pie afuera del taller, aunque seguro mañana me extrañan y vuelvo a pintar.',
   'Se acabó la residencia orbital. Prometo leer la letra pequeña la próxima vez.'
  ]
 },
 build({T,root,lights}){
  const {mesh,oval,box,labelPlane}=sceneBuilders(T,root);
  const sunLight=new T.PointLight(0xffda8b,5.2,12,1.3);
  sunLight.position.set(-2.1,1.1,.8);
  root.add(sunLight);

  // Warm wooden floor & desk.
  box(0,-1.65,0,8,.23,3.8,0xb87b56);
  box(0,-1.70,1.92,8,.04,.04,0xffd27a);
  box(0,-3.46,0,8.2,.14,4.2,0x34263b);

  // Open exit door glowing with warm golden light.
  const openDoor=new T.Group();openDoor.position.set(-2.3,-.35,-.65);root.add(openDoor);
  box(0,0,0,1.12,2.38,.10,0x7d5240,openDoor);
  box(0,0,.02,.92,2.16,.06,0xffe29a,openDoor,true);
  const doorLeaf=box(-.46,0,.35,.08,2.16,.72,0x8d5f4a,openDoor);
  doorLeaf.rotation.y=-.45;
  const freeSign=labelPlane('LIBERTAD',.64,.20,'#274d3d','#ffd27a','#fff6de','800 22px monospace');
  freeSign.mesh.position.set(0,1.35,.06);openDoor.add(freeSign.mesh);

  // Painted beach mural on the back wall (sand, ocean, sun, palm tree).
  const mural=new T.Group();mural.position.set(-.15,1.55,-1.4);root.add(mural);
  box(0,0,0,2.85,1.55,.06,0x89d2ea,mural,true);
  box(0,-.35,.04,2.85,.45,.02,0x2a8fb3,mural,true);
  box(0,-.62,.05,2.85,.32,.02,0xf4d38c,mural,true);
  const muralSun=oval(.75,.32,.05,.28,.28,.03,0xffe478,mural,true);
  // Palm tree painted in 3D relief.
  box(-.85,-.15,.06,.09,.82,.04,0x6e4736,mural);
  for(const ang of [-.8,-.35,.2,.75]){
   const leaf=oval(-.85+Math.sin(ang)*.25,.28+Math.cos(ang)*.08,.08,.34,.08,.03,0x45a365,mural);
   leaf.rotation.z=ang;
  }

  // Packed suitcase & celebratory mug on desk.
  const suitcase=new T.Group();suitcase.position.set(1.65,-1.28,1.08);root.add(suitcase);
  box(0,0,0,.78,.52,.32,0x8b374a,suitcase);
  box(0,.30,0,.22,.08,.06,0xe6aa53,suitcase);
  box(-.22,0,.17,.14,.52,.02,0xe6aa53,suitcase);
  box(.22,0,.17,.14,.52,.02,0xe6aa53,suitcase);

  const cup=mesh(new T.CylinderGeometry(.11,.09,.24,14),0xfff1d4,-.62,-1.41,1.25);

  const routines={
   playa(p,arc,r){
    r.troupe.position.y=.18*Math.abs(Math.sin(p*Math.PI*4))*arc;
    r.head.rotation.y=-.35*arc;
    r.tip.set(-.15,.95*arc,.2);
   },
   brindis(p,arc,r){
    r.troupe.rotation.z=.15*Math.sin(p*Math.PI*3)*arc;
    r.tip.set(-.55,.65*arc,.95);
    cup.position.y=-1.41+.65*arc;
   },
   salida(p,arc,r){
    r.troupe.position.x=-.85*arc;
    r.head.rotation.y=-.5*arc;
    r.tip.set(-1.35,.25*arc,-.2);
   }
  };

  return {
   routines,
   getCameraTarget(idleCurrent){
    if(idleCurrent==='salida')return {zoom:1.10,look:[-.65,.05,0]};
    return null;
   },
   update(t){
    muralSun.scale.setScalar(1+.05*Math.sin(t*1.8));
    if(lights?.light)lights.light.intensity=2.65+.2*Math.sin(t*1.2);
   },
   dispose(){
    disposeGroup(root);
    freeSign.tex.dispose();
   }
  };
 }
};
