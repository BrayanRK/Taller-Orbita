import {disposeGroup} from './dispose.js';

export default {
 id:'taller',
 name:'Taller orbital',
 hud:{tag:'EN ÓRBITA · SIN SALIDA',cmds:['gravedad','puerta','radio','luz','pista']},
 sky:{background:'#44354b',accent:'#edbf75',mode:'aurora'},
 anchors:{artist:[-1.23,-.4,.35],easel:[.67,.36,0],door:[-2.3,-.38,-.65],radio:[1.62,-1.36,1.18]},
 ambient:'/tinta.mp3',
 lines:{
  salto:[
   'La salida de emergencia queda abajo. Lo raro es que siempre caigo en el mismo taburete.',
   'Si vuelvo a aparecer aquí, bórrenme el suelo del dibujo.',
   'El contrato decía vista panorámica, no caída libre con rebote automático.'
  ],
  pincel:[
   'Quieto, pincel. Tú puedes cruzar el marco. Yo tengo preguntas.',
   'Te cambio mi puesto por el tuyo, pincel. Incluyo la boina.',
   'Oye, pincel, llevamos horas juntos. ¿Seguro que no sabes abrir una escotilla?'
  ],
  flotar:[
   'Me soltaron la gravedad, pero el turno sigue fichado.',
   'Por fin voy subiendo en la empresa. Literalmente.',
   'Si floto más alto igual choco con el título del directo. Qué vergüenza.'
  ],
  mirar:[
   'Allá está la Tierra. Dejé una empanada en el horno.',
   'Esa ventana tiene una pincelada en la esquina. También es pintada.',
   'Desde aquí arriba no se ve mi alquiler, pero tampoco la puerta de salida.'
  ],
  puerta:[
   'Tres golpes y abre. Uno, dos, tres. Qué buena acústica tiene mi problema.',
   'La puerta dice empuje. La pinté yo. Ahí estuvo el error.',
   'A ver si girando el picaporte al revés... nada. Ni el cerrajero sube hasta esta órbita.'
  ],
  radio:[
   'Tierra, ¿me copian? Si viene alguien, que traiga disolvente.',
   'Control, solicito vacaciones. Otra vez me contesta la tostadora.',
   'Señal de auxilio en frecuencia de acrílico. Cambio y sigo igual de atrapado.'
  ],
  escondite:[
   'Si pregunta el dueño del marco, hoy vine con pintura invisible.',
   'A ver si el cambio de turno funciona cuando no me encuentra.',
   'Si me agacho detrás del caballete pensarán que ya renuncié. Ojalá colara.'
  ],
  borrar:[
   'Si pinto un agujero negro en la pared, técnicamente debería poder cruzarlo. En teoría.',
   'Voy a raspar el fondo con la espátula. A ver si detrás hay una escalera.',
   'Esto es pintura espacial certificada. Ni el aguarrás le hace cosquillas al muro.'
  ],
  camara:[
   'A ver... ¿ustedes están afuera mirando o también los dejaron encerrados del otro lado?',
   'Oigan, si ven a alguien con las llaves del taller, díganle que ya cumplí con el turno.',
   'No me miren así, que no estoy en un zoológico espacial. Bueno, un poco sí.'
  ],
  siesta:[
   'Cinco minutos con la frente en la mesa. Si llega alguien con un regalo, finjan que trabajaba.',
   'Qué duro es el turno infinito. Ni una almohada pusieron en la cláusula del contrato.',
   'Dormir en órbita no descansa, pero al menos dejo de contar las estrellas del fondo.'
  ]
 },
 build({T,root,lights,rig}){
  function mesh(geometry,color,x,y,z,parent=root,basic=false){
   const mat=basic?new T.MeshBasicMaterial({color}):new T.MeshStandardMaterial({color,roughness:.58,metalness:.06});
   const m=new T.Mesh(geometry,mat);
   m.position.set(x,y,z);
   parent.add(m);
   return m;
  }
  function oval(x,y,z,a,b,c,color,parent=root,basic=false){
   const m=mesh(new T.SphereGeometry(1,28,20),color,x,y,z,parent,basic);
   m.scale.set(a,b,c);
   return m;
  }
  function box(x,y,z,w,h,d,color,parent=root){
   return mesh(new T.BoxGeometry(w,h,d),color,x,y,z,parent,false);
  }

  const lampLight=new T.PointLight(0xffcb82,4.8,9,1.5);
  lampLight.position.set(1.75,.35,.8);
  root.add(lampLight);

  // Studio architecture: desk, legs, floor platform, under-desk props, wall board, porthole, shelf & tiny lights.
  const desk=box(0,-1.65,0,8,.23,4,0xab7153);
  const trim=box(0,-1.69,2.01,8,.032,.032,0xedbf75);
  for(const lx of [-2.35,2.35])box(lx,-2.58,0,.16,1.65,3.2,0x5a3c31);
  box(0,-3.46,0,8.2,.14,4.2,0x272133);
  box(0,-3.38,.25,5.6,.03,2.6,0x3a2f4a);
  box(0,-2.15,-1.25,6.4,.08,.08,0x37475a);
  const gauge=oval(1.15,-2.15,-1.18,.11,.11,.04,0x5ee0b8,root,true);

  const stool=new T.Group();stool.position.set(-1.23,-2.52,.22);root.add(stool);
  mesh(new T.CylinderGeometry(.42,.42,.09,22),0x8f5d47,0,.48,0,stool);
  mesh(new T.CylinderGeometry(.06,.08,1.36,12),0x2d2e3d,0,-.18,0,stool);
  mesh(new T.TorusGeometry(.24,.025,10,24),0x484a5e,0,-.22,0,stool).rotation.x=Math.PI/2;

  const trash=new T.Group();trash.position.set(-.12,-3.11,.58);root.add(trash);
  mesh(new T.CylinderGeometry(.25,.20,.56,16,1,false),0x303647,0,0,0,trash);
  for(const [px,py,pz,s] of [[-.07,.31,.04,.09],[.08,.30,-.03,.085],[0,.35,.06,.08],[-.04,.29,-.07,.075],[.06,.34,.05,.07]]){
   oval(px,py,pz,s,s*.85,s*.95,0xf7ebd2,trash);
  }

  const crate=new T.Group();crate.position.set(1.52,-3.08,.42);root.add(crate);
  box(0,0,0,.92,.62,.68,0x79503d,crate);
  box(0,.02,.345,.86,.05,.02,0x553629,crate);
  box(0,-.14,.345,.86,.05,.02,0x553629,crate);

  const corkboard=new T.Group();corkboard.position.set(-1.58,1.62,-1.35);root.add(corkboard);
  box(0,0,0,1.42,.96,.06,0x7c503e,corkboard);
  box(0,0,.025,1.28,.82,.03,0xc79263,corkboard);
  for(const [nx,ny,nc,nr] of [[-.36,.18,0xf6da73,.08],[.04,.16,0xf29f8d,-.06],[.38,.12,0x9be0c8,.05],[-.22,-.18,0xfff1d4,-.09],[.22,-.16,0xf6da73,.1]]){
   const note=box(nx,ny,.048,.24,.22,.01,nc,corkboard);note.rotation.z=nr;
   oval(nx,ny+.07,.058,.025,.025,.025,0xd94848,corkboard,true);
  }
  const thread=box(0,.02,.052,.78,.015,.01,0xd94848,corkboard);thread.rotation.z=-.22;

  const porthole=new T.Group();porthole.position.set(.85,1.98,-1.45);root.add(porthole);
  mesh(new T.TorusGeometry(.68,.08,16,36),0x5a4654,0,0,0,porthole);
  mesh(new T.TorusGeometry(.60,.025,12,36),0xedbf75,0,0,.04,porthole);
  const earth=new T.Group();earth.position.set(-.15,-.06,-.35);porthole.add(earth);
  oval(0,0,0,.34,.34,.34,0x2f7ea3,earth);
  oval(.12,.08,.26,.15,.10,.08,0x5fb88c,earth);
  oval(-.10,-.10,.24,.13,.09,.08,0x72c99d,earth);
  oval(.02,.20,.26,.17,.04,.05,0xf7f5ef,earth);
  // Occasional passing spacecraft outside the porthole.
  const shuttle=new T.Group();shuttle.position.set(-.9,.18,-.42);porthole.add(shuttle);
  box(0,0,0,.12,.035,.04,0xfff1d4,shuttle);
  oval(.07,0,0,.04,.025,.025,0xedbf75,shuttle,true);

  const shelf=new T.Group();shelf.position.set(2.20,1.18,-1.08);root.add(shelf);
  box(0,0,0,.98,.07,.36,0x7d5342,shelf);
  for(const [jx,jc] of [[-.28,0x468e88],[-.06,0xd87353],[.16,0xedc76d]]){
   mesh(new T.CylinderGeometry(.075,.075,.22,14),jc,jx,.14,0,shelf);
   mesh(new T.CylinderGeometry(.06,.06,.04,14),0x2f2938,jx,.26,0,shelf);
  }
  mesh(new T.CylinderGeometry(.08,.06,.16,12),0xb86d52,.35,.11,0,shelf);
  oval(.35,.24,0,.07,.11,.07,0x4e9a6b,shelf);

  const garlands=[];
  for(let i=0;i<7;i++){
   const gx=-2.6+i*.86,gy=2.55-.18*Math.sin((i/6)*Math.PI);
   const bulb=mesh(new T.SphereGeometry(.045,14,10),i%2?0xffe092:0xff9c7a,gx,gy,-1.15,root,true);
   garlands.push(bulb);
  }

  const door=new T.Group();door.position.set(-2.3,-.38,-.65);root.add(door);
  box(0,0,0,1.12,2.38,.10,0x6d473a,door);
  box(0,0,.03,.94,2.18,.08,0x272136,door);
  box(0,.52,.08,.48,.22,.02,0x1d1828,door);
  const signCanvas=document.createElement('canvas');signCanvas.width=192;signCanvas.height=64;
  const sctx=signCanvas.getContext('2d');
  sctx.fillStyle='#5c2734';sctx.fillRect(0,0,192,64);
  sctx.strokeStyle='#edbf75';sctx.lineWidth=4;sctx.strokeRect(4,4,184,56);
  sctx.fillStyle='#fff1d4';sctx.font='700 28px system-ui';sctx.textAlign='center';sctx.textBaseline='middle';sctx.fillText('SALIDA',96,34);
  const signTex=new T.CanvasTexture(signCanvas);signTex.colorSpace=T.SRGBColorSpace;
  const sign=new T.Mesh(new T.PlaneGeometry(.46,.15),new T.MeshBasicMaterial({map:signTex}));
  sign.position.set(0,.52,.095);door.add(sign);
  const doorKnob=oval(.34,-.08,.09,.065,.065,.065,0xedbf75,door);
  const doorLed=oval(.34,.18,.09,.045,.045,.045,0xc94a4a,door,true);

  const floatables=[];
  const palette=oval(-1.48,-1.44,1.24,.55,.06,.31,0xce9962);
  floatables.push({obj:palette,baseY:-1.44,phase:.2});
  for(const [i,c] of [0x386d75,0xd87353,0xedc76d,0x704664].entries()){
   oval(palette.position.x-.29+i*.18,-1.377,1.22+.065*Math.sin(i*1.4),.083,.026,.067,c);
  }
  const waterJar=mesh(new T.CylinderGeometry(.12,.11,.24,14),0x6fa6ab,-2.05,-1.41,1.02);
  floatables.push({obj:waterJar,baseY:-1.41,phase:1.4});
  for(const [tx,tz,tc,tr] of [[-.98,1.35,0xd87353,.4],[-.82,1.18,0x468e88,-.3]]){
   const tube=box(tx,-1.50,tz,.20,.055,.055,tc);tube.rotation.y=tr;
   floatables.push({obj:tube,baseY:-1.50,phase:tx});
  }
  const sketchbooks=new T.Group();sketchbooks.position.set(.48,-1.47,1.32);root.add(sketchbooks);
  box(0,0,0,.52,.08,.38,0x5d4966,sketchbooks);
  box(.02,.07,0,.48,.06,.34,0x8b374a,sketchbooks).rotation.y=.14;
  floatables.push({obj:sketchbooks,baseY:-1.47,phase:2.1});

  const mug=new T.Group();mug.position.set(-.62,-1.41,1.28);root.add(mug);
  mesh(new T.CylinderGeometry(.11,.095,.24,16),0xfff1d4,0,0,0,mug);
  box(.11,0,0,.07,.12,.035,0xfff1d4,mug);
  mesh(new T.CylinderGeometry(.095,.095,.01,16),0x4b2f24,0,.12,0,mug);
  floatables.push({obj:mug,baseY:-1.41,phase:3.0});

  const radio=new T.Group();radio.position.set(1.62,-1.36,1.18);root.add(radio);
  box(0,0,0,.50,.32,.26,0x3b4858,radio);
  box(-.09,0,.135,.22,.17,.02,0x252c38,radio);
  const radioDial=oval(.13,-.02,.14,.06,.06,.025,0xedbf75,radio);
  const antenna=new T.Group();antenna.position.set(.16,.16,0);radio.add(antenna);
  box(0,.22,0,.022,.44,.022,0xc8c3be,antenna);
  const radioLed=oval(0,.45,0,.038,.038,.038,0xff7e67,antenna,true);

  const lamp=new T.Group();lamp.position.set(2.38,-1.52,-.32);root.add(lamp);
  mesh(new T.CylinderGeometry(.18,.21,.07,18),0x2d2e3d,0,.03,0,lamp);
  const lampStem=box(-.05,.72,0,.045,1.42,.045,0x3d4054,lamp);lampStem.rotation.z=.12;
  const lampArm=box(-.36,1.38,.18,.68,.04,.04,0x3d4054,lamp);lampArm.rotation.z=-.18;lampArm.rotation.y=-.25;
  const lampShade=mesh(new T.ConeGeometry(.24,.30,20),0xedbf75,-.68,1.26,.34,lamp);lampShade.rotation.z=.45;
  const lampBulb=oval(-.68,1.16,.34,.09,.09,.09,0xfff1c4,lamp,true);

  const pot=mesh(new T.CylinderGeometry(.15,.12,.31,20),0x56817c,2.22,-1.38,.66);
  for(let i=0;i<4;i++){
   const stem=box(pot.position.x+.045*(i-1.5),-1.10,.66,.023,.5+i*.04,.023,0x60404a);
   stem.rotation.z=(i-1.5)*.12;
  }

  const moteCanvas=document.createElement('canvas');moteCanvas.width=moteCanvas.height=32;
  const mctx=moteCanvas.getContext('2d');
  const mgrad=mctx.createRadialGradient(16,16,0,16,16,16);
  mgrad.addColorStop(0,'rgba(255,241,212,1)');mgrad.addColorStop(1,'rgba(255,241,212,0)');
  mctx.fillStyle=mgrad;mctx.fillRect(0,0,32,32);
  const moteTex=new T.CanvasTexture(moteCanvas);
  const moteCount=55,motePositions=new Float32Array(moteCount*3),moteSeeds=[];
  for(let i=0;i<moteCount;i++){
   const x=(Math.random()-.5)*6.2,y=(Math.random()-.35)*7.5,z=-2.5+Math.random()*3.8;
   motePositions[i*3]=x;motePositions[i*3+1]=y;motePositions[i*3+2]=z;
   moteSeeds.push([x,y,z,Math.random()*6.28,.25+Math.random()*.45]);
  }
  const moteGeo=new T.BufferGeometry();
  moteGeo.setAttribute('position',new T.BufferAttribute(motePositions,3));
  const motes=new T.Points(moteGeo,new T.PointsMaterial({map:moteTex,size:.14,transparent:true,opacity:.55,depthWrite:false,blending:T.AdditiveBlending}));
  root.add(motes);

  let doorFlash=0,radioFlash=0,lampOn=true,zeroG=0;
  let lastTap1=false,lastTap2=false,lastK1=false,lastK2=false,lastK3=false;
  const smooth=(a,b,v)=>a+(b-a)*v;
  const clamp01=v=>Math.max(0,Math.min(1,v));
  const easeOut=t=>1-Math.pow(1-clamp01(t),3);
  const easeIO=t=>{t=clamp01(t);return t<.5?4*t*t*t:1-Math.pow(-2*t+2,3)/2;};
  const pulse=(p,a,b)=>{if(p<a||p>b)return 0;const t=(p-a)/(b-a);return Math.sin(Math.PI*t);};

  const routines={
   puerta(p,arc,r){
    const approach=easeIO(clamp01(p/.22))*(1-easeIO(clamp01((p-.86)/.14)));
    const knock1=pulse(p,.20,.28);
    const knock2=pulse(p,.31,.39);
    const knock3=pulse(p,.42,.50);
    const knocks=knock1*.9+knock2*1.0+knock3*1.1;
    const rattleWin=clamp01((p-.54)/.06)*(1-clamp01((p-.74)/.08));
    const rattle=Math.sin(p*36*Math.PI)*rattleWin;
    const slump=clamp01((p-.78)/.12)*(1-clamp01((p-.96)/.04));
    r.troupe.position.x=-.72*approach + .03*knocks;
    r.troupe.rotation.z=.03*approach - .015*knocks;
    r.troupe.rotation.y=-.06*approach;
    r.head.rotation.y=-.55*approach + .04*knock2;
    r.head.rotation.x=.07*knocks + .22*slump;
    r.head.rotation.z=.04*knock1 - .03*knock3;
    r.tip.set(-.85-.35*approach-.10*knocks,-.14*approach+.08*rattle,-.52*approach);
    if(p>.20 && !lastK1){lastK1=true;doorFlash=1;r.sfx?.('knock');}
    if(p>.31 && !lastK2){lastK2=true;doorFlash=1;r.sfx?.('knock');}
    if(p>.42 && !lastK3){lastK3=true;doorFlash=1;r.sfx?.('knock');}
    if(p<=.05){lastK1=lastK2=lastK3=false;}
    if(rattleWin){
     door.rotation.z=.03*rattle;
     doorFlash=Math.max(doorFlash,.7);
    }else{
     door.rotation.z*=(1-Math.min(1,(r.dt||1/60)*10));
    }
   },
   radio(p,arc,r){
    const approach=easeIO(clamp01(p/.2))*(1-easeIO(clamp01((p-.86)/.14)));
    const tap1=pulse(p,.24,.32);
    const tap2=pulse(p,.42,.50);
    const listen=clamp01((p-.56)/.1)*(1-clamp01((p-.9)/.1));
    r.troupe.position.x=.58*approach;
    r.troupe.rotation.y=.08*approach;
    r.troupe.rotation.z=-.02*approach;
    r.head.rotation.y=.52*approach + .22*listen*Math.sin(p*Math.PI*10);
    r.head.rotation.x=-.05*listen + .03*tap1;
    r.head.rotation.z=.08*listen*Math.sin(p*Math.PI*6);
    r.tip.set(.95*approach-.12*(tap1+tap2),-.78*approach+.14*(tap1+tap2),.72*approach);
    antenna.rotation.z=smooth(antenna.rotation.z,.12*listen*Math.sin(p*Math.PI*8),.25);
    if(p>.24 && !lastTap1){lastTap1=true;radioFlash=1;r.sfx?.('radio');}
    if(p>.42 && !lastTap2){lastTap2=true;radioFlash=1;r.sfx?.('radio');}
    if(p<=.05){lastTap1=lastTap2=false;}
   },
   flotar(p,arc,r){
    const up=easeIO(clamp01(p/.25));
    const down=1-easeIO(clamp01((p-.78)/.22));
    const float=up*down;
    const bob=Math.sin(p*Math.PI*2);
    const sway=Math.sin(p*Math.PI*2+.4);
    zeroG=Math.max(zeroG,float);
    r.troupe.position.set(.58*float*sway,1.18*float+.06*float*Math.sin(p*Math.PI*4),.28*float);
    r.troupe.rotation.z=.2*float*sway;
    r.troupe.rotation.x=-.05*float;
    r.head.rotation.x=-.12*float+.04*Math.sin(p*Math.PI*3);
    r.head.rotation.y=.08*float*bob;
    r.head.rotation.z=.06*float*sway;
    r.tip.y+=.35*float;
    r.tip.x+=.18*float*sway;
   }
  };

  return {
   routines,
   applySettings(s,gold){
    if(s.wood)desk.material.color.set(s.wood);
    if(gold){
     trim.material.color.set(gold);
     doorKnob.material.color.set(gold);
     radioDial.material.color.set(gold);
     lampShade.material.color.set(gold);
    }
   },
   onCommand(cmd,job,ctx){
    if(cmd==='luz'){lampOn=!lampOn;ctx.sfx('radio');return true;}
    return false;
   },
   onIdleEnd(){door.rotation.z=0;antenna.rotation.z=0;lastK1=lastK2=lastK3=lastTap1=lastTap2=false;},
   getCameraTarget(idleCurrent){
    if(idleCurrent==='puerta')return {zoom:1.12,look:[-.58,-.05,0]};
    if(idleCurrent==='radio')return {zoom:1.15,look:[.48,-.35,0]};
    if(idleCurrent==='camara')return {zoom:1.08,look:[-.15,.08,0]};
    return null;
   },
   update(t,dt){
    // Subtle orbital sunrise light shift + passing ship.
    const sunOrbit=.5+.5*Math.sin(t*.07);
    if(lights?.light){
     const targetLight=lampOn?2.5+sunOrbit*.35:1.1+sunOrbit*.25;
     lights.light.intensity+=(targetLight-lights.light.intensity)*Math.min(1,dt*5);
    }
    earth.rotation.y=t*.15;
    earth.position.x=-.18+.16*Math.sin(t*.12);
    const shipCycle=(t*.06)%1;
    shuttle.visible=shipCycle<.35;
    if(shuttle.visible){
     const sp=shipCycle/.35;
     shuttle.position.x=-.75+sp*1.5;
     shuttle.position.y=.18+.12*Math.sin(sp*Math.PI);
    }

    garlands.forEach((b,i)=>b.scale.setScalar(.92+.12*Math.sin(t*2.2+i*1.3)));

    const targetLamp=lampOn?4.8:.25;
    lampLight.intensity+=(targetLamp-lampLight.intensity)*Math.min(1,dt*6);
    lampBulb.material.color.setHex(lampOn?0xfff1c4:0x444055);

    const pos=moteGeo.attributes.position.array;
    for(let i=0;i<moteCount;i++){
     const [x,y,z,phase,spd]=moteSeeds[i];
     pos[i*3]=x+.18*Math.sin(t*spd+phase);
     pos[i*3+1]=y+.24*Math.cos(t*spd*.8+phase);
     pos[i*3+2]=z;
    }
    moteGeo.attributes.position.needsUpdate=true;

    // Objects gently float when zero-gravity is triggered.
    zeroG=Math.max(0,zeroG-dt*1.8);
    for(const f of floatables){
     f.obj.position.y=f.baseY+zeroG*(.35+.14*Math.sin(t*3.2+f.phase));
     f.obj.rotation.z=zeroG*.14*Math.sin(t*2.4+f.phase);
    }

    doorFlash=Math.max(0,doorFlash-dt*2.2);
    radioFlash=Math.max(0,radioFlash-dt*2.5);
    const doorPulse=.5+.5*Math.sin(t*2.4);
    doorLed.material.color.setRGB(.78+doorFlash*.22+.12*doorPulse*(1-doorFlash),.25+doorFlash*.35,.25);
    radioLed.material.color.setHex(radioFlash>.2?0xfff1c4:0xff7e67);
    antenna.rotation.z+=(0-antenna.rotation.z)*Math.min(1,dt*2.5);
   },
   dispose(){
    signTex.dispose();
    moteTex.dispose();
    moteGeo.dispose();
    motes.material.dispose();
    disposeGroup(root);
   }
  };
 }
};
