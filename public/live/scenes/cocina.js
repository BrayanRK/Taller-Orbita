import {disposeGroup} from './dispose.js';
import {sceneBuilders} from './helpers.js';

export default {
 id:'cocina',
 name:'Cocina orbital',
 hud:{tag:'COCINA · TOSTADORA EN LÍNEA',cmds:['tostada','radio','luz','flotar','pista']},
 sky:{background:'#2a1d3a',accent:'#edbf75',mode:'estrellas'},
 anchors:{artist:[-1.2,-.4,.35],easel:[.67,.36,0],door:null,radio:[1.65,-1.28,1.15]},
 ambient:'/tinta.mp3',
 intro:'Cocina orbital en línea. Aquí la tostadora tiene más autoridad que el supervisor.',
 lines:{
  tostada:[
   'Otra vez saltó la tostada en clave morse. Dice que tampoco tiene llaves de salida.',
   'El contrato prometía catering espacial. Nadie aclaró que el pan venía pegado al techo.',
   'Si quemo otra rebanada igual se activa la alarma y alguien nos abre por error.'
  ],
  radio:[
   'Llamo a la Tierra y me responde la tostadora. Al menos contesta más rápido que soporte.',
   'Cambio y corto desde la cocina. Sigo atrapado, pero ahora huele a pan quemado.',
   'La radio y la tostadora comparten frecuencia. Eso explica bastante sobre mi contrato.'
  ],
  luz:[
   'Bajo la luz de la cocina para ver si así disimulo la falta de presupuesto.',
   'Foco de cocina orbital: sirve para ver el café flotar y poco más.',
   'Modo cena romántica con mi propio reflejo en el microondas.'
  ],
  flotar:[
   'Se apagó la gravedad justo cuando servía el café. Ahora tengo nubes de espresso.',
   'Flotando entre tazas y migas. El sueño de cualquier artista bajo fianza.',
   'Si atrapo una tostada en el aire cuenta como deporte olímpico orbital.'
  ]
 },
 build({T,root,lights}){
  const {mesh,oval,box,labelPlane}=sceneBuilders(T,root);
  const kitchenLight=new T.PointLight(0xffcf87,4.2,9,1.5);
  kitchenLight.position.set(-1.35,1.25,.85);
  root.add(kitchenLight);

  // Countertop & cabinets leaving top 25% & bottom 30% open.
  const counter=box(0,-1.65,0,8,.24,3.8,0x495668);
  box(0,-1.70,1.92,8,.04,.04,0xedbf75);
  box(0,-2.65,0,7.6,1.76,3.4,0x2f3545);
  box(0,-3.55,0,8.2,.14,4.0,0x221c2d);

  // Upper wall cabinets + clock/menu sign.
  const wallCab=new T.Group();wallCab.position.set(-1.68,1.55,-1.25);root.add(wallCab);
  box(0,0,0,1.56,.88,.45,0x3c4a5c,wallCab);
  box(-.38,0,.24,.66,.74,.03,0x587185,wallCab);
  box(.38,0,.24,.66,.74,.03,0x587185,wallCab);
  const menu=labelPlane('MENU: PAN',.92,.30,'#1f2430','#edbf75','#fff1d4','700 22px monospace');
  menu.mesh.position.set(1.65,1.72,-1.3);
  root.add(menu.mesh);

  // Chrome toaster that answers the radio.
  const toaster=new T.Group();toaster.position.set(1.65,-1.28,1.15);root.add(toaster);
  box(0,0,0,.62,.42,.38,0x9aa4b2,toaster);
  box(0,.21,0,.48,.03,.24,0x252834,toaster);
  const toastA=box(-.11,.24,0,.16,.24,.06,0xd79b55,toaster);
  const toastB=box(.11,.24,0,.16,.24,.06,0xd79b55,toaster);
  const toasterLed=oval(.22,.05,.20,.04,.04,.04,0x67f0b8,toaster,true);
  const lever=box(.33,.04,.04,.08,.04,.04,0xe6aa53,toaster);

  // Microwave & coffee pot.
  const micro=new T.Group();micro.position.set(-2.15,-1.18,-.55);root.add(micro);
  box(0,0,0,1.02,.66,.64,0x383e4e,micro);
  box(-.12,0,.33,.62,.44,.02,0x19232c,micro);
  oval(.30,.12,.33,.04,.04,.02,0x7cf5c4,micro,true);

  const pot=new T.Group();pot.position.set(-.62,-1.35,1.25);root.add(pot);
  mesh(new T.CylinderGeometry(.16,.18,.34,16),0x6fa6ab,0,0,0,pot);
  box(0,.20,0,.34,.06,.34,0x2b2835,pot);
  const mug=mesh(new T.CylinderGeometry(.11,.095,.22,14),0xf2ead7,-.42,-.06,.05,pot);

  // Floating bread crumbs / steam motes.
  const crumbs=[];
  for(let i=0;i<8;i++){
   const c=oval((Math.random()-.5)*4.5,-.8+Math.random()*2.5,-0.5+Math.random()*1.5,.045,.035,.035,0xe6b46b);
   crumbs.push({obj:c,bx:c.position.x,by:c.position.y,ph:i*.9});
  }

  let toastPop=0,toasterFlash=0,lampOn=true,zeroG=0,tap1=false,tap2=false;

  const routines={
   tostada(p,arc,r){
    r.troupe.position.x=.68*arc;
    r.head.rotation.y=.52*arc;
    r.tip.set(1.15*arc-.3*(1-arc),-.95*arc,.95*arc+.2*(1-arc));
    if(p>.25 && p<.62){
     toastPop=Math.sin(Math.PI*(p-.25)/.37);
     if(p>.30 && !tap1){tap1=true;toasterFlash=1;r.sfx?.('radio');}
    }else if(p<=.05){tap1=false;}
    if(p>.62)r.head.rotation.z=-.12*Math.sin(8*Math.PI*(p-.62));
   },
   radio(p,arc,r){
    r.troupe.position.x=.55*arc;
    r.head.rotation.y=.48*arc;
    r.tip.set(.9*arc,-.8*arc,.9*arc);
    if(p>.24 && !tap1){tap1=true;toasterFlash=1;r.sfx?.('radio');}
    if(p>.48 && !tap2){tap2=true;toasterFlash=1;toastPop=.7;r.sfx?.('radio');}
    if(p<=.05){tap1=tap2=false;}
   },
   flotar(p,arc,r){
    zeroG=Math.max(zeroG,arc);
    r.troupe.position.set(.6*arc*Math.sin(2*Math.PI*p),1.25*arc,.3*arc);
    r.troupe.rotation.z=.28*Math.sin(2*Math.PI*p)*arc;
   }
  };

  return {
   routines,
   applySettings(s,gold){
    if(gold)lever.material.color.set(gold);
   },
   onCommand(cmd,job,ctx){
    if(cmd==='luz'){lampOn=!lampOn;ctx.sfx('radio');return true;}
    if(cmd==='tostada'){toastPop=1;toasterFlash=1;ctx.sfx('radio');}
    return false;
   },
   onIdleEnd(){tap1=tap2=false;},
   getCameraTarget(idleCurrent){
    if(idleCurrent==='tostada' || idleCurrent==='radio')return {zoom:1.15,look:[.52,-.35,0]};
    return null;
   },
   update(t,dt){
    toastPop=Math.max(0,toastPop-dt*1.3);
    const popY=.24+toastPop*.38;
    toastA.position.y=popY;
    toastB.position.y=popY-.04*toastPop;
    lever.position.y=.04-toastPop*.14;

    toasterFlash=Math.max(0,toasterFlash-dt*1.8);
    toasterLed.material.color.setHex(toasterFlash>.1||Math.sin(t*4)>.82?0xff6e5a:0x67f0b8);

    zeroG=Math.max(0,zeroG-dt*1.6);
    pot.position.y=-1.35+zeroG*.42+.04*Math.sin(t*1.6);
    mug.rotation.z=zeroG*.25*Math.sin(t*2.4);

    for(const c of crumbs){
     c.obj.position.y=c.by+(.08+zeroG*.35)*Math.sin(t*1.4+c.ph);
     c.obj.position.x=c.bx+.06*Math.cos(t*1.1+c.ph);
    }

    const targetLamp=lampOn?4.2:.35;
    kitchenLight.intensity+=(targetLamp-kitchenLight.intensity)*Math.min(1,dt*6);
    if(lights?.light){
     lights.light.intensity+=((lampOn?2.4:1.0)-lights.light.intensity)*Math.min(1,dt*5);
    }
    counter.rotation.z=0;
   },
   dispose(){
    disposeGroup(root);
    menu.tex.dispose();
   }
  };
 }
};
