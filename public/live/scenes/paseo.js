import {disposeGroup} from './dispose.js';
import {sceneBuilders} from './helpers.js';

export default {
 id:'paseo',
 name:'Paseo espacial',
 hud:{tag:'EVA-03 · CABLE UMBILICAL TENSO',cmds:['basura','cable','deriva','flotar','pista']},
 sky:{background:'#0b1024',accent:'#79d2e6',mode:'estrellas'},
 anchors:{artist:[-1.15,-.15,.35],easel:[.75,.28,0],door:null,radio:null},
 ambient:'/tinta.mp3',
 intro:'Paseo espacial sin permiso sindical. El cable aguanta cien kilos o tres reclamos.',
 lines:{
  cable:[
   'Diez metros de cable umbilical y cero metros de seguro médico.',
   'Si jalo mucho del cable desconecto la cafetera de adentro. Mejor pinto quieto.',
   'Afuera hace menos doscientos grados, pero la boina conserva la dignidad.'
  ],
  basura:[
   'Otro satélite viejo y una espátula del turno pasado. La órbita parece mi mesa.',
   'Esquivando chatarra espacial mientras sigo cobrando fianza en vivo.',
   'Si atrapo esa tuerca flotante la declaro arte moderno y subo la tarifa.'
  ],
  deriva:[
   'Flotando en el vacío con un caballete magnético. Lo normal en una residencia artística.',
   'La gravedad aquí es opcional, la entrega de retratos lamentablemente no.',
   'Si me suelto del todo igual aterrizo en la playa dentro de cuatro siglos.'
  ]
 },
 build({T,root}){
  const {mesh,oval,box,labelPlane}=sceneBuilders(T,root);
  const rimSun=new T.PointLight(0xd9f4ff,3.4,14,1.2);
  rimSun.position.set(-2.5,2.4,2.8);
  root.add(rimSun);

  // Curved Earth horizon below (leaving bottom 30% visually clean for HUD).
  const horizon=oval(0,-4.6,-2.8,5.6,3.2,2.4,0x1d6896,root);
  oval(-1.2,-2.2,-1.1,1.6,.45,.6,0x58b888,root);
  oval(1.4,-2.4,-1.0,1.4,.35,.6,0xf4f0e4,root);

  // Station solar wing & truss at side.
  const truss=box(-2.45,.2,-1.1,.28,3.6,.28,0x596275);
  const solar=box(-2.6,1.2,-1.35,1.2,1.9,.05,0x234475);
  solar.rotation.y=.35;
  const hullSign=labelPlane('SECTOR EVA',.82,.22,'#141b2b','#79d2e6','#f2ead7','700 20px monospace');
  hullSign.mesh.position.set(-2.25,-.9,-.9);root.add(hullSign.mesh);

  // Space helmet glass ring around Jorge's head (attached inside root near anchor).
  const helmet=new T.Group();helmet.position.set(-1.15,.22,.35);root.add(helmet);
  const visor=new T.Mesh(
   new T.SphereGeometry(.76,24,18),
   new T.MeshStandardMaterial({color:0xbcefff,transparent:true,opacity:.22,roughness:.12,metalness:.2})
  );
  helmet.add(visor);
  mesh(new T.TorusGeometry(.55,.06,12,28),0xe6aa53,0,-.45,0,helmet).rotation.x=Math.PI/2;

  // Umbilical cable segments connecting Jorge to station truss.
  const cableNodes=[];
  for(let i=0;i<7;i++){
   const seg=oval(-2.25+i*.17,-.42,.15,.07,.04,.04,0xe6aa53);
   cableNodes.push(seg);
  }

  // Floating space debris.
  const debris=[];
  const sat=new T.Group();sat.position.set(1.9,1.8,-1.1);root.add(sat);
  box(0,0,0,.38,.26,.26,0x93a0b3,sat);
  box(-.42,0,0,.38,.20,.03,0x274d82,sat);
  box(.42,0,0,.38,.20,.03,0x274d82,sat);
  debris.push({obj:sat,bx:1.9,by:1.8,spd:.35,amp:.25});

  const strayMug=mesh(new T.CylinderGeometry(.09,.08,.20,12),0xf2ead7,-1.6,1.65,-.4);
  debris.push({obj:strayMug,bx:-1.6,by:1.65,spd:.55,amp:.22});

  const bolt=box(2.1,-.9,.4,.16,.08,.08,0xd87353);
  debris.push({obj:bolt,bx:2.1,by:-.9,spd:.7,amp:.18});

  const routines={
   cable(p,arc,r){
    r.troupe.position.x=.45*Math.sin(2*Math.PI*p);
    r.troupe.position.y=.35*arc;
    r.head.rotation.y=-.45*arc;
    r.tip.set(-1.35,.15+.2*arc,.2);
   },
   basura(p,arc,r){
    r.troupe.position.y=.48*arc;
    r.tip.set(.3+.7*Math.sin(p*Math.PI*3),.45*arc,.6);
    r.head.rotation.z=.2*Math.sin(p*Math.PI*4);
   },
   deriva(p,arc,r){
    r.troupe.position.set(.55*arc*Math.sin(2*Math.PI*p),.95*arc,.25*arc);
    r.troupe.rotation.z=.26*Math.sin(2*Math.PI*p)*arc;
   },
   flotar(p,arc,r){
    r.troupe.position.set(.7*arc*Math.sin(2*Math.PI*p),1.15*arc,.3*arc);
    r.troupe.rotation.z=.32*Math.sin(2*Math.PI*p)*arc;
   }
  };

  return {
   routines,
   getCameraTarget(idleCurrent){
    if(idleCurrent==='cable')return {zoom:1.08,look:[-.45,.05,0]};
    return null;
   },
   update(t){
    horizon.rotation.y=t*.02;
    for(const d of debris){
     d.obj.position.y=d.by+d.amp*Math.sin(t*d.spd+d.bx);
     d.obj.rotation.x=t*d.spd*.8;
     d.obj.rotation.z=t*d.spd*.5;
    }
    helmet.position.y=.22+.05*Math.sin(t*1.6);
    cableNodes.forEach((n,i)=>{
     const k=i/6;
     n.position.y=-.45-.18*Math.sin(Math.PI*k)+.05*Math.sin(t*2+i);
    });
   },
   dispose(){
    disposeGroup(root);
    hullSign.tex.dispose();
   }
  };
 }
};
