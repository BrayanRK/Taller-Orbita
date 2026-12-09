import {disposeGroup} from './dispose.js';
import {sceneBuilders} from './helpers.js';

export default {
 id:'esclusa',
 name:'Esclusa de salida',
 hud:{tag:'ESCLUSA 02 · PRESIÓN NOMINAL',cmds:['escotilla','alarma','tierra','flotar','pista']},
 sky:{background:'#181a2c',accent:'#ff6b57',mode:'estrellas'},
 anchors:{artist:[-1.2,-.4,.35],easel:[.67,.36,0],door:[-2.28,-.2,-.65],radio:null},
 ambient:'/tinta.mp3',
 intro:'Esclusa 02. Por fin una puerta de verdad, y claro, exige firma de tres directores.',
 lines:{
  escotilla:[
   'Esta escotilla sí es de acero real. Solo falta la contraseña de veinticuatro dígitos.',
   'Giro el volante a la izquierda y suena la alarma. Lo giro a la derecha y sube la fianza.',
   'Del otro lado está el vacío absoluto. De este lado, un contrato indefinido. Difícil elegir.'
  ],
  alarma:[
   'Luz roja activada. Tranquilos, no es emergencia, es el horario de cobranza.',
   'Cada vez que parpadea la sirena, alguien del departamento legal sonríe.',
   'Alarma de esclusa: ruido incluido sin costo adicional en la residencia.'
  ],
  tierra:[
   'Ahí abajo está la Tierra entera y yo aquí buscando un lápiz 2B.',
   'Desde la esclusa se ve todo el continente. Lástima que no alcance la señal del delivery.',
   'Tierra a la vista. Si alguien sube en cohete, que traiga café y tijeras para el contrato.'
  ],
  flotar:[
   'La gravedad de la esclusa es puramente decorativa. Igual que la salida.',
   'Flotando frente a la compuerta mientras espero que la fianza baje sola.',
   'Si abro la escotilla sin traje termino pintando cometas.'
  ]
 },
 build({T,root,lights}){
  const {mesh,oval,box,labelPlane}=sceneBuilders(T,root);
  const redLight=new T.PointLight(0xff493d,2.2,10,1.5);
  redLight.position.set(-2.1,1.7,.6);
  root.add(redLight);

  // Bulkhead floor & grating.
  box(0,-1.65,0,8,.24,3.8,0x373c4b);
  box(0,-1.70,1.92,8,.04,.04,0xff6b57);
  box(0,-3.46,0,8.2,.14,4.2,0x1d202b);

  // Real heavy airlock hatch on the left.
  const hatch=new T.Group();hatch.position.set(-2.25,-.25,-.65);root.add(hatch);
  box(0,0,0,1.35,2.45,.16,0x495062,hatch);
  mesh(new T.TorusGeometry(.42,.07,14,32),0x282d38,0,.05,.10,hatch);
  const wheel=new T.Group();wheel.position.set(0,.05,.18);hatch.add(wheel);
  mesh(new T.TorusGeometry(.24,.035,10,24),0xe6aa53,0,0,0,wheel);
  box(0,0,0,.46,.04,.03,0xe6aa53,wheel);
  box(0,0,0,.04,.46,.03,0xe6aa53,wheel);
  const sign=labelPlane('ESCLUSA 02',.78,.22,'#261419','#ff6b57','#fff1d4','700 22px monospace');
  sign.mesh.position.set(0,.88,.11);hatch.add(sign.mesh);

  // Emergency rotating beacon.
  const beacon=new T.Group();beacon.position.set(-2.25,1.25,-.55);root.add(beacon);
  mesh(new T.CylinderGeometry(.11,.13,.16,16),0x272a36,0,0,0,beacon);
  const beaconDome=oval(0,.10,0,.10,.12,.10,0xff4c4c,beacon,true);

  // Large panoramic airlock window with Earth & passing ship.
  const windowFrame=new T.Group();windowFrame.position.set(-.15,1.78,-1.45);root.add(windowFrame);
  mesh(new T.TorusGeometry(.96,.10,16,40),0x484f60,0,0,0,windowFrame);
  mesh(new T.TorusGeometry(.86,.03,12,40),0xe6aa53,0,0,.05,windowFrame);
  const earth=new T.Group();earth.position.set(-.08,-.05,-.38);windowFrame.add(earth);
  oval(0,0,0,.55,.55,.55,0x2878a0,earth);
  oval(.18,.14,.40,.24,.16,.14,0x5fb88c,earth);
  oval(-.16,-.14,.38,.20,.14,.14,0x72c99d,earth);
  oval(.04,.34,.40,.26,.06,.08,0xf7f5ef,earth);
  const probe=box(-.8,.22,-.45,.16,.04,.04,0xf2ead7,windowFrame);

  // Pressure lever & oxygen tank on the floor.
  const consoleBox=new T.Group();consoleBox.position.set(1.85,-1.28,1.1);root.add(consoleBox);
  box(0,0,0,.62,.54,.42,0x333847,consoleBox);
  const gaugeLed=oval(-.12,.12,.22,.06,.06,.03,0x67f0b8,consoleBox,true);
  const lever=box(.15,.22,.16,.05,.36,.05,0xff6b57,consoleBox);
  mesh(new T.CylinderGeometry(.18,.18,.78,16),0xd87353,2.38,-1.14,-.45);

  let alarmBoost=0,wheelSpin=0,zeroG=0,k1=false,k2=false;

  const routines={
   escotilla(p,arc,r){
    r.troupe.position.x=-.82*arc;
    r.head.rotation.y=-.58*arc;
    r.tip.set(-1.1-.35*arc,-.05+.15*Math.sin(p*Math.PI*4),-.35);
    wheelSpin=Math.sin(p*Math.PI*6)*2.4;
    if(p>.22 && !k1){k1=true;r.sfx?.('knock');}
    if(p>.45 && !k2){k2=true;alarmBoost=1;r.sfx?.('alarm');}
    if(p<=.05){k1=k2=false;}
   },
   alarma(p,arc,r){
    alarmBoost=Math.max(alarmBoost,arc);
    r.head.rotation.x=-.22*arc;
    r.head.rotation.y=.35*Math.sin(p*Math.PI*4);
    if(p>.2 && !k1){k1=true;r.sfx?.('alarm');}
    if(p<=.05)k1=false;
   },
   tierra(p,arc,r){
    r.troupe.rotation.y=-.18*arc;
    r.head.rotation.x=-.28*arc;
    r.head.rotation.y=.18*arc;
   },
   flotar(p,arc,r){
    zeroG=Math.max(zeroG,arc);
    r.troupe.position.set(.65*arc*Math.sin(2*Math.PI*p),1.32*arc,.3*arc);
    r.troupe.rotation.z=.3*Math.sin(2*Math.PI*p)*arc;
   }
  };

  return {
   routines,
   onCommand(cmd,job,ctx){
    if(cmd==='alarma'){alarmBoost=1.4;ctx.sfx('alarm');return true;}
    if(cmd==='escotilla'){wheelSpin=3;ctx.sfx('knock');}
    return false;
   },
   onIdleEnd(){k1=k2=false;wheelSpin=0;},
   getCameraTarget(idleCurrent){
    if(idleCurrent==='escotilla')return {zoom:1.14,look:[-.62,.02,0]};
    if(idleCurrent==='tierra')return {zoom:1.10,look:[0,.45,0]};
    return null;
   },
   update(t,dt){
    earth.rotation.y=t*.12;
    const cycle=(t*.05)%1;
    probe.visible=cycle<.4;
    if(probe.visible)probe.position.x=-.85+(cycle/.4)*1.7;

    alarmBoost=Math.max(0,alarmBoost-dt*.45);
    const pulse=.5+.5*Math.sin(t*(alarmBoost>.1?10:2.8));
    redLight.intensity=1.2+pulse*(2.2+alarmBoost*4.0);
    beaconDome.material.color.setHex(pulse>.5?0xff4c4c:0x7c1d1d);
    gaugeLed.material.color.setHex(alarmBoost>.2?0xff6b57:0x67f0b8);

    wheel.rotation.z+=wheelSpin*dt;
    wheelSpin*=.94;
    lever.rotation.x=-.25+.35*alarmBoost;

    zeroG=Math.max(0,zeroG-dt*1.5);
    if(lights?.light)lights.light.intensity=2.1+pulse*.3;
   },
   dispose(){
    disposeGroup(root);
    sign.tex.dispose();
   }
  };
 }
};
