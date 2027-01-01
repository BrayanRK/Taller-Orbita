import {block,canvasMap,group,solid} from '../core/facets.js';
import {starryNight,paintStudy,awfulDoodle} from './oleo.js';

const night=0x172546,wood=0x9e4825,oak=0xcd7434,gold=0xffae32,cream=0xffdeb0;
const scale=1.204,board=[1.345,.65,.01],anchor=[-1.065,.092,.56];
const tau=Math.PI*2;

export default {
 id:'taller',name:'El taller de Fox',
 hud:{tag:'Taller de Fox'},
 sky:{background:'#122451',accent:'#ffae32',mode:'aurora'},
 anchors:{artist:anchor,easel:board,door:[-2.54,-.38,-.65],radio:[2.41,-1.11,1.18]},
 ambient:'/tinta.mp3',
 build({T,root,rig,lights}){
  rig.artist.scale.setScalar(1.055);
  const compact=new URLSearchParams(location.search).has('movil');
  const key=new T.DirectionalLight(0xffcb86,2.16);
  key.position.set(3.42,5.61,4.5);
  if(!compact){
   key.castShadow=true;
   key.shadow.mapSize.set(1024,1024);
   Object.assign(key.shadow.camera,{left:-4,right:4,bottom:-4,top:4,near:.2,far:16});
   key.shadow.camera.updateProjectionMatrix();
   key.shadow.bias=-.00037;
   key.shadow.normalBias=.018;
  }
  root.add(key);
  const sky=starryNight(compact);
  const still=canvasMap(16,256,c=>{
   const gradient=c.createLinearGradient(0,0,0,256);
   gradient.addColorStop(0,'#252f56');gradient.addColorStop(1,'#e1edff');
   c.fillStyle=gradient;c.fillRect(0,0,16,256);
  });
  const windowTint=new T.Color();
  const initialLighting=[lights.light.intensity,lights.hemi.intensity,lights.rim.intensity];
  const basic=(color,map=null)=>new T.MeshBasicMaterial({color,map,toneMapped:false});
  function disk(parent,material,x,y,z,r,n=48){
   return solid(parent,new T.CircleGeometry(r,n),material,x,y,z);
  }
  function cylinder(parent,material,x,y,z,top,base,h,sides=12){
   return solid(parent,new T.CylinderGeometry(top,base,h,sides),material,x,y,z);
  }
  function ring(parent,color,x,y,z,r,thickness,sides=48){
   return solid(parent,new T.TorusGeometry(r,thickness,6,sides),color,x,y,z);
  }
  function rod(parent,color,a,b,r){
   const from=new T.Vector3(...a),to=new T.Vector3(...b);
   const stick=cylinder(parent,color,0,0,0,r,r,from.distanceTo(to),7);
   stick.position.lerpVectors(from,to,.5);
   stick.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),to.sub(from).normalize());
   return stick;
  }
  const soft=canvasMap(128,128,c=>{
   const gradient=c.createRadialGradient(64,64,0,64,64,64);
   gradient.addColorStop(0,'white');gradient.addColorStop(.27,'#ffffff88');gradient.addColorStop(1,'#ffffff00');
   c.fillStyle=gradient;c.fillRect(0,0,128,128);
  });
  function glow(parent,x,y,z,size,color,intensity){
   const light=new T.Sprite(new T.SpriteMaterial({map:soft,color,opacity:intensity,transparent:true,depthWrite:false,blending:T.AdditiveBlending,toneMapped:false}));
   parent.add(light);light.position.set(x,y,z);light.scale.setScalar(size);
   return light;
  }
  function shadow(x,y,z,w,d){
   const mat=basic(0x080719,soft);
   Object.assign(mat,{transparent:true,depthWrite:false,opacity:.91});
   const mesh=solid(root,new T.PlaneGeometry(w,d),mat,x,y,z);
   mesh.rotation.x=-Math.PI/2;
   return mesh;
  }

  // The bay window lives behind the easel; only its painted sky turns.
  block(root,night,0,1.73,-2.24,12,9,.28);
  for(let i=-8;i<=8;i++){
   block(root,i%2?0x16203e:0x172642,i*.53,1.55,-2.026,.521,8,.14,.014);
  }
  const windowFrame=group(root,-.032,1.86,-1.74);
  const orbit=disk(windowFrame,basic(0xffffff,sky),0,0,0,2.38,96);
  const rim=ring(windowFrame,0x512d28,0,0,.006,2.416,.137,72);
  ring(windowFrame,gold,0,0,.11,2.322,.032,72);
  ring(windowFrame,oak,0,0,.038,2.55,.036,72);
  ring(windowFrame,0x18264c,0,0,.09,2.278,.032,72);
  for(let i=0;i<36;i++){
   const a=tau*i/36;
   disk(windowFrame,gold,2.425*Math.cos(a),2.425*Math.sin(a),.15,.028,7);
  }
  for(const s of [-1,1]){
   block(windowFrame,0x392638,s*1.633,0,.098,.051,3.31,.068);
   block(windowFrame,oak,s*1.606,0,.131,.012,3.27,.016);
  }
  block(windowFrame,0x3f2c3c,0,-.48,.095,4.54,.067,.083);
  const meteor=group(windowFrame,0,0,.049);
  meteor.rotation.z=.41;
  const trail=canvasMap(128,8,c=>{
   const fade=c.createLinearGradient(0,0,128,0);
   fade.addColorStop(0,'#fffdca');fade.addColorStop(1,'#ffa43d00');
   c.fillStyle=fade;c.beginPath();c.moveTo(0,0);c.lineTo(128,4);c.lineTo(0,8);c.fill();
  });
  const streak=basic(0xffffff,trail);
  streak.transparent=true;streak.depthWrite=false;
  solid(meteor,new T.PlaneGeometry(.77,.047),streak,.385,0,0);
  disk(meteor,basic(0xffffd8),0,0,0,.037,8);
  glow(meteor,0,0,0,.46,0xffca5a,1);
  let meteorAt=-1;
  const planet=group(windowFrame,-.73,-.95,.083);
  disk(planet,basic(0x359fc7),0,0,0,.305,24);
  ring(planet,basic(0x92ceef),0,0,.01,.305,.012);
  const shuttle=group(windowFrame,0,0,.092);
  block(shuttle,basic(cream),0,0,0,.119,.027,.018);
  glow(shuttle,-.07,0,0,.15,0x76caff,.84);
  // Floating deck, subdued at the bottom to leave the chat readable.
  const floorY=-1.663;
  for(let i=-7;i<=7;i++){
   block(root,[0x523331,0x482d2d,0x4c3438][Math.abs(i)%3],i*.68,floorY-.115,8,.671,.224,21,.012);
  }
  block(root,wood,0,-1.49,-1.78,9,.32,.22,.04);
  block(root,oak,0,-1.3,-1.69,9,.066,.21,.012);
  const footShade=shadow(-1.06,floorY,.78,3.51,2.29);
  for(const x of [-1.38,-.746])shadow(x,floorY+.001,.75,1.08,1.37);
  shadow(1.33,floorY,.28,3.03,2.46);

  // Two hanging miniature paintings, independent of the live gallery.
  function frame(x,y,w,h,rot,kind){
   const g=group(root,x,y,-1.15);
   g.rotation.z=rot;
   rod(g,0x9a6b43,[-w*.38,h*.43,-.04],[0,h*.88,-.04],.012);
   rod(g,0x9a6b43,[w*.38,h*.43,-.04],[0,h*.88,-.04],.012);
   disk(g,gold,0,h*.88,0,.038,8);
   block(g,wood,0,0,0,w,h,.095,.033);
   block(g,gold,0,0,.057,w-.089,h-.089,.042,.012);
   const art=canvasMap(220,270,c=>{
    if(kind==='mountain'){
     c.fillStyle='#f68947';c.fillRect(0,0,220,270);
     c.fillStyle='#ffdb80';c.beginPath();c.arc(81,87,42,0,tau);c.fill();
     ['#bf4c3c','#573752','#1a2952'].forEach((color,i)=>{
      c.fillStyle=color;c.beginPath();c.moveTo(0,270);
      for(let j=0;j<8;j++)c.lineTo(j*34,134+i*42+33*Math.sin(j*2+i*2));
      c.lineTo(220,270);c.fill();
     });
    }else{
     c.fillStyle='#174477';c.fillRect(0,0,220,270);
     for(const [cx,cy] of [[58,106],[154,83],[107,154]]){
      c.fillStyle='#62864b';c.fillRect(cx-5,cy,10,180);
      c.save();c.translate(cx,cy);
      for(let i=0;i<14;i++){
       c.rotate(tau/14);c.fillStyle=i%2?'#ffb218':'#fcda51';
       c.beginPath();c.ellipse(0,32,10,25,0,0,tau);c.fill();
      }
      c.fillStyle='#8a3926';c.beginPath();c.arc(0,0,21,0,tau);c.fill();c.restore();
     }
    }
   });
   solid(g,new T.PlaneGeometry(w-.155,h-.155),basic(0xffffff,art),0,0,.085);
  }
  frame(-2.568,2.84,.82,1.02,.1,'sunflowers');
  frame(2.61,3.055,.731,.865,-.072,'mountain');

  // String lights and their reflections on the rim.
  const bulbs=[];
  for(const s of [-1,1]){
   let point=[s*3.37,4.77,-.78];
   for(let i=1;i<=9;i++){
    const p=i/9,here=[s*(3.37-3.37*p),4.63-.636*Math.sin(Math.PI*p)-.09*p,-.78];
    rod(root,0x281b24,point,here,.016);
    const [x,y,z]=here;
    if(i!==9){
     cylinder(root,0x4a2921,x,y-.068,z,.032,.026,.135);
     const bulb=solid(root,new T.IcosahedronGeometry(.061,1),basic(0xffed9e),x,y-.163,z);
     bulb.scale.y=1.34;
     bulbs.push(glow(root,x,y-.152,z,.73,0xff9d25,.84));
    }
    point=here;
   }
  }
  // Door, notes and shelf retain their positions as targets for idle actions.
  const door=group(root,-2.54,-.021,-.795);
  block(door,0x492622,0,0,0,1.077,3.19,.179,.047);
  block(door,0x1b2945,0,0,.089,.916,3,.098,.03);
  disk(door,basic(0x245492),0,.813,.16,.318);
  ring(door,oak,0,.813,.177,.32,.049);
  block(door,gold,-.258,-.16,.215,.197,.073,.139,.02);
  const led=disk(door,basic(0xff502a),-.234,.13,.163,.044);
  const notes=group(root,-2.63,1.8,-1.14);
  for(let i=0;i<3;i++){
   block(notes,[cream,gold,0xff8177][i],i*.176-.176,.041*i,.016*i,.203,.259,.01).rotation.z=.29-.31*i;
   disk(notes,wood,i*.176-.176,.083+.041*i,.055,.019,6);
  }
  // A wooden A-frame. The paper itself is shared with the portrait loop.
  const stand=group(root,...board);
  for(const s of [-1,1]){
   block(stand,wood,.939*s,-1.137,-.162,.143,2.51,.153,.023).rotation.z=.16*s;
   block(stand,gold,1.11*s,-2.222,-.162,.154,.135,.17,.012);
  }
  block(stand,oak,0,-.322,-.266,.196,4.047,.161,.027);
  block(stand,wood,0,0,-.108,2.508,2.906,.266,.033);
  block(stand,cream,0,0,.043,2.428,2.808,.065,.012);
  block(stand,oak,0,1.426,.134,.657,.118,.317,.026);
  block(stand,wood,0,1.548,.034,.216,.196,.213,.019);
  disk(stand,gold,0,1.425,.298,.047,12);
  const tray=block(stand,oak,0,-1.438,.151,2.752,.145,.481,.021);
  block(stand,wood,0,-1.528,.111,2.586,.058,.394,.011);
  for(const s of [-1,1])disk(stand,gold,1.22*s,-1.431,.398,.027,8);

  // Brass task lamp: hinged arm, enamel shade and a warm pool of light.
  const lamp=group(root,2.818,-1.53,-.08);
  rod(lamp,gold,[0,0,0],[0,3.914,0],.043);
  rod(lamp,wood,[.036,0,0],[.036,3.914,0],.023);
  rod(lamp,gold,[0,3.91,0],[-.711,4.158,.32],.042);
  disk(lamp,wood,0,3.91,.045,.095,12);
  disk(lamp,gold,0,3.91,.06,.052,12);
  const shade=group(lamp,-.789,4.06,.374);
  shade.rotation.z=-.45;
  cylinder(shade,0xd66b18,0,0,0,.093,.367,.292);
  cylinder(shade,gold,0,.158,0,.093,.106,.146);
  cylinder(shade,gold,0,-.14,0,.362,.384,.062);
  const bulb=cylinder(shade,basic(0xffeeae),0,-.179,0,.364,.348,.04);
  const light=new T.PointLight(0xffaf56,4.1,6,1.6);
  light.position.set(1.747,2.125,.96);root.add(light);
  const halo=glow(shade,0,-.236,.086,1.53,0xffac36,.95);
  const fill=new T.PointLight(0xff8c39,1.63,4,1.7);
  fill.position.set(-2.49,-.32,1.86);root.add(fill);
  const back=new T.PointLight(0x69adff,4.6,5,1.6);
  back.position.set(-.28,2.6,-.71);root.add(back);

  // Tools, ceramic pots and paint on the workbench.
  const floaters=[];
  function floats(obj){floaters.push([obj,obj.position.y,obj.rotation.z]);return obj;}
  const table=block(root,wood,1.516,-1.325,1.05,3.133,.18,1.016,.034);
  block(root,oak,1.516,-1.402,1.56,3.125,.037,.039);
  for(const x of [.206,2.757])block(root,wood,x,-1.53,1.205,.17,.27,.54);
  function pot(x,y,z,color,paint,h,r){
   const g=group(root,x,y,z);
   cylinder(g,color,0,h*.46,0,r,r*.86,h);
   cylinder(g,gold,0,h-.033,0,r*1.09,r*1.09,.053);
   cylinder(g,basic(paint),0,h-.001,0,r*.938,r*.938,.018);
   cylinder(g,paint,0,h*.53,0,r*1.02,r*1.02,.128);
   return g;
  }
  const jar=floats(pot(.489,-1.233,1.007,0x1a596b,0x102944,.451,.182));
  for(let i=0;i<5;i++){
   const paint=[0xff920b,0xe32f15,0xd29434,0x2449ed,0xffc942][i];
   const brush=group(jar,(i-2)*.04,.38,.027*(i%2));
   brush.rotation.z=(2-i)*.216;
   const len=.495+.071*Math.sin(i*5);
   cylinder(brush,oak,0,len/2,0,.025,.021,len);
   cylinder(brush,gold,0,len,0,.034,.029,.13);
   cylinder(brush,paint,0,len+.12,0,.01,.048,.13,7);
  }
  const paintPots=[];
  for(const [i,c] of [0x1949d1,0xfeab09,0xe33423].entries()){
   const p=pot(.943+i*.34,-1.235,1.221,cream,c,.27+.083*(i%2),.142);
   paintPots.push(p);floats(p);
  }
  const puddle=disk(root,basic(0x1949d1),.96,-1.224,1.38,.26,18);
  puddle.rotation.x=-Math.PI/2;puddle.visible=false;puddle.scale.setScalar(.01);
  const palette=floats(cylinder(root,oak,1.98,-1.194,1.218,.31,.31,.055,14));
  palette.scale.z=.72;
  for(let i=0;i<4;i++)cylinder(palette,[cream,0xfc3926,0x1458df,gold][i],.19*Math.sin(1.7*i),.044,.184*Math.cos(1.7*i),.048,.061,.034,7);
  const radio=group(root,2.59,-1.064,1.093);
  block(radio,0x78402a,0,0,0,.54,.348,.283,.049);
  block(radio,0xf7bf6a,0,.014,.149,.451,.256,.025,.006);
  for(let i=0;i<5;i++)block(radio,0x412630,-.172+.037*i,.012,.166,.017,.17,.01);
  disk(radio,wood,.125,.011,.172,.08,12);
  const antenna=group(radio,.128,.165,0);
  antenna.rotation.z=-.33;
  cylinder(antenna,gold,0,.229,0,.01,.013,.468);
  const signal=disk(antenna,basic(0xff6447),0,.472,0,.033,7);
  // A secondary work shelf for the remaining weightless props.
  block(root,wood,2.742,.629,-.44,.57,.107,.601,.02);
  floats(pot(2.735,.7,-.474,0x6db6b9,cream,.313,.125));
  const books=floats(group(root,2.683,.754,-.29));
  for(const i of [0,1])block(books,i?0x263453:0xbb3825,0,.09*i,0,.33,.083,.22,.014);
  for(const i of [0,1]){
   const tube=floats(group(root,1.42+i*.25,-.742,.21));
   block(tube,cream,0,0,0,.209,.071,.068,.012);
   block(tube,i?0x2484c2:0xd73b29,.047,0,0,.066,.075,.071);
  }
  const dust=[];
  for(let i=0;i<26;i++)dust.push(glow(root,Math.sin(i*21)*2.86,0,.254+i%3*.21,.035+.044*(i%4)/4,0xffcb55,.8));

  let lampOn=true,gravity=0,doorPulse=0,radioPulse=0,knocks=0,taps=0,rate=1;
  // Three stacked rows, each with its own pivot and coloured tiles.
  const cube=group(root,-1.065,.135,1.47);
  cube.visible=false;
  const rows=[-1,0,1].map(y=>{
   const row=group(cube,0,y*.212,0);
   block(row,0x101731,0,0,0,.64,.21,.64,.012);
   const colors=[0xff3322,0x007bed,0xffbd00,0x13b269,0xf9f5dc,0xff6811];
   for(let f=0;f<4;f++){
    const face=group(row);face.rotation.y=f*tau/4;
    for(let i=-1;i<=1;i++)block(face,colors[(f+i+y*2+6)%6],i*.212,0,.323,.185,.185,.018,.006);
   }
   if(y===1)for(let k=0;k<9;k++)block(row,colors[k%6],(k%3-1)*.212,.11,(Math.floor(k/3)-1)*.212,.185,.018,.185);
   return row;
  });
  const mug=group(root,.134,-1.056,1.36);
  const rest=mug.position.clone(),sipAt=new T.Vector3(-.94,.77,1.65),grip=new T.Vector3(.53,.84,0);
  cylinder(mug,0x17abb2,0,0,0,.171,.139,.326);
  cylinder(mug,cream,0,.16,0,.178,.174,.041);
  cylinder(mug,0x431d22,0,.181,0,.153,.153,.01);
  ring(mug,0x17abb2,.178,.012,0,.088,.029,12);
  const steam=Array.from({length:7},()=>glow(mug,0,.2,0,.16,0xfff0cd,.42));
  const star=group(root);star.visible=false;
  for(let i=0;i<4;i++)block(star,basic(0xfff4ac),0,0,0,.043,i%2?.24:.49,.03).rotation.z=i*tau/8;
  glow(star,0,0,0,.99,0xffba21,.95);
  const butterfly=group(root,0,1.4,.9);butterfly.visible=false;
  const wingL=block(butterfly,basic(0x7be8ff),-.08,0,0,.15,.19,.01,.003);
  const wingR=block(butterfly,basic(0x7be8ff),.08,0,0,.15,.19,.01,.003);
  block(butterfly,basic(0xffe484),0,0,0,.03,.16,.03);
  glow(butterfly,0,0,0,.65,0x8ce8ff,.88);
  const envelope=group(root,.48,-1.21,1.32);envelope.visible=false;
  block(envelope,cream,0,0,0,.38,.035,.26,.008);
  disk(envelope,basic(0xd7332b),0,.025,.03,.05,12).rotation.x=-Math.PI/2;
  const letterSheet=block(envelope,0xfff8e6,0,.05,0,.30,.02,.20,.004);letterSheet.visible=false;
  const letterGlow=glow(envelope,0,.12,0,.6,0xffcf64,.85);letterGlow.visible=false;
  let blackoutActive=false,lampBeforeBlackout=true,awfulDrawn=false,cometFired=false;
  const routines={
   cafe(p,arc,r){
    const sip=r.smoothstep(.04,.34,p)*(1-r.smoothstep(.63,.96,p));
    mug.position.copy(rest).lerp(sipAt,sip);
    mug.rotation.z=.26*sip;r.brush.visible=false;
    r.tip.copy(mug.position).add(grip);
    r.head.rotation.set(.28-.21*sip,.24*(1-sip),-.09*sip);
   },
   estrella(p,arc,r){
    if(!star.visible)meteorAt=performance.now()/1000+1;
    star.visible=true;star.scale.setScalar(arc);
    r.tip.set(.03,1.06+1.25*arc,1.01);
    star.position.copy(r.tip);
    r.head.rotation.set(-.42*arc,.55*arc,.07*arc);
   },
   susto(p,arc,r){
    const jump=Math.sin(Math.PI*Math.min(1,p*3));
    r.troupe.position.set(-.33*arc,.73*jump,.08*arc);
    r.head.rotation.z=.15*arc*Math.sin(35*p);
    r.left.rotation.z=-.48-1.8*jump;r.tip.y+=.84*jump;
   },
   cubo(p,arc,r){
    cube.visible=true;r.brush.visible=false;
    cube.scale.setScalar(Math.min(1,arc*4));
    cube.rotation.set(.28+.12*Math.sin(p*19),.46+.35*Math.sin(p*10),.12*Math.sin(p*13));
    rows.forEach((row,i)=>row.rotation.y=(i===1?-1:1)*tau/4*r.smoothstep(.1+i*.23,.29+i*.23,p));
    r.head.rotation.set(.37*arc,.12*Math.sin(p*16),.08*Math.cos(p*14));
    r.left.rotation.set(-1.1,.04,0);
    r.tip.set(-.37,1,.56+.8*arc);
   },
   baila(p,arc,r){
    const beat=p*32*Math.PI,swing=Math.sin(beat);
    r.troupe.position.set(.21*swing,.32*Math.abs(swing),.12*arc);
    r.artist.rotation.y=.5*swing;
    r.torso.rotation.z=.17*swing;r.head.rotation.z=-.23*swing;
    r.left.rotation.z=-1.4+.85*Math.cos(beat);
    r.tip.set(.13+.27*swing,1.31+.46*Math.cos(beat),1.12);
   },
   cola(p,arc,r){
    const angle=-2*tau*r.smoothstep(.07,.93,p);
    r.artist.rotation.y=angle;
    r.troupe.position.set(.24*(Math.cos(angle)-1),.19*Math.abs(Math.sin(angle*2)),.34*Math.sin(angle));
    r.head.rotation.set(.27*arc,-.74*arc,.11*arc);
    r.tail.rotation.y=.75*arc;r.tail.rotation.z=-.51*arc;
    r.tip.set(.79,1.1,.48).applyEuler(r.artist.rotation).add(r.artist.position);
   },
   mirar(p,arc,r){
    const lean=r.smoothstep(0,.3,p)*(1-r.smoothstep(.72,1,p));
    r.troupe.position.set(-.26*lean,.09*arc,-.78*lean);
    r.artist.rotation.y=-1.71*lean;
    r.head.rotation.set(-.38*lean,-.56*lean,.14*Math.sin(p*10));
    r.tip.set(.93,1,.54).applyEuler(r.artist.rotation).add(r.artist.position);
   },
   puerta(p,arc,r){
    const amount=Math.min(3,Math.max(0,Math.floor((p-.2)/.118)+1));
    if(amount>knocks){knocks=amount;doorPulse=1;r.sfx('knock');}
    r.troupe.position.x=-.47*arc;
    r.head.rotation.y=-.64*arc;
    r.tip.set(-.08-1.951*arc,.96-.462*arc+.086*Math.sin(53*p),.94-1.4*arc);
    door.rotation.z=p>.56 && p<.79?.026*Math.sin(p*110):0;
   },
   radio(p,arc,r){
    const amount=Number(p>.24)+Number(p>.48);
    if(amount>taps){taps=amount;radioPulse=1;r.sfx('radio');}
    r.troupe.position.x=.95*arc;
    r.head.rotation.set(.23*arc,.642*arc,.086*Math.sin(16*p));
    r.tip.set(.05+1.316*arc,.9-1.6*arc,.8);
    antenna.rotation.z=-.33+.14*arc*Math.sin(p*28);
   },
   flotar(p,arc,r){
    gravity=arc;
    r.troupe.position.set(.15*arc*Math.sin(tau*p),.963*arc,.16*arc);
    r.troupe.rotation.z=.121*arc*Math.sin(tau*p);
    r.head.rotation.x=-.227*arc;
   },
   riego_pintura(p,arc,r){
    const spill=r.smoothstep(.1,.26,p)*(1-r.smoothstep(.82,.98,p));
    paintPots[0].rotation.z=-1.35*spill;
    paintPots[0].position.y=-1.235+.08*spill;
    puddle.visible=spill>.02;
    puddle.scale.setScalar(Math.max(.01,spill));
    r.troupe.position.x=.35*spill;
    r.head.rotation.set(.32*spill,.35*spill,.08*Math.sin(p*24)*spill);
    r.tip.set(.68,1.02-.65*spill,1.35);
    if(p>.16 && p<.22)r.sfx('stamp');
   },
   mariposa(p,arc,r){
    butterfly.visible=true;
    const bx=-.2+.95*Math.sin(p*tau*1.4),by=1.25+.55*Math.sin(p*tau*2.5),bz=1.05+.35*Math.cos(p*tau*1.5);
    butterfly.position.set(bx,by,bz);
    butterfly.rotation.y=Math.cos(p*tau*1.4)*.8;
    const flap=Math.sin(p*48*Math.PI)*.7;
    wingL.rotation.y=flap;wingR.rotation.y=-flap;
    r.troupe.position.x=.22*Math.sin(p*tau);
    r.head.rotation.set(-.18*Math.sin(p*tau*2),.45*Math.sin(p*tau*1.4),.06*arc);
    r.tip.set(bx*.7,by-.15,bz*.85);
   },
   apagon(p,arc,r){
    if(!blackoutActive){blackoutActive=true;lampBeforeBlackout=lampOn;lampOn=false;r.sfx('radio');}
    if(p>.84 && blackoutActive){lampOn=lampBeforeBlackout;blackoutActive=false;}
    r.head.rotation.set(-.14*arc,.48*Math.sin(p*Math.PI*3)*arc,.06*Math.sin(p*22));
    r.tip.set(.1,.95+.25*arc,.9);
   },
   carta(p,arc,r){
    envelope.visible=true;
    const drop=r.smoothstep(0,.24,p)*(1-r.smoothstep(.88,1,p));
    envelope.position.set(.48,-1.21+(1-drop)*.65,1.32);
    envelope.rotation.y=.22*Math.sin(p*12);
    r.troupe.position.x=.32*arc;
    r.head.rotation.set(.34*arc,.38*arc,.10*Math.sin(p*Math.PI*2));
    r.tip.set(.45,1.02-.52*arc,1.28);
   },
   abrir_carta(p,arc,r){
    envelope.visible=true;
    const open=r.smoothstep(.12,.5,p)*(1-r.smoothstep(.88,1,p));
    letterSheet.visible=open>.1;
    letterSheet.position.y=.05+.18*open;
    letterGlow.visible=open>.2;
    envelope.position.set(.38,-1.18+.42*open,1.35);
    r.head.rotation.set(.18*open,.32*open,-.08*open);
    r.tip.set(.38,.72+.3*open,1.32);
   },
   cubo_falla(p,arc,r){
    cube.visible=true;r.brush.visible=false;
    cube.scale.setScalar(Math.min(1,arc*4));
    cube.rotation.set(.35,.46+.5*Math.sin(p*14),.28*Math.sin(p*22));
    rows.forEach((row,i)=>row.rotation.y=(i===1?1:-1)*tau/3*r.smoothstep(.1+i*.18,.45+i*.15,p));
    r.head.rotation.set(.28*arc,.34*Math.sin(p*26)*(p>.55?1:.2),.14*arc);
    r.left.rotation.set(-1.1,.04,0);
    r.tip.set(-.37,1,.56+.8*arc);
   },
   cometa(p,arc,r){
    if(!cometFired){cometFired=true;meteorAt=performance.now()/1000;}
    const lean=r.smoothstep(0,.25,p)*(1-r.smoothstep(.76,1,p));
    r.artist.rotation.y=-1.45*lean;
    r.head.rotation.set(-.36*lean,-.48*lean,.05*lean);
    r.tip.set(-.25*lean,1.35+.4*lean,-.2);
   },
   pide_cafe(p,arc,r){
    const lift=r.smoothstep(.08,.28,p)*(1-r.smoothstep(.78,.96,p));
    mug.position.copy(rest).lerp(new T.Vector3(-.38,.42,1.62),lift);
    mug.rotation.z=.45*lift+.18*Math.sin(p*24)*lift;
    r.brush.visible=false;
    r.tip.copy(mug.position).add(grip);
    r.head.rotation.set(.12*lift,.15*lift,.08*Math.sin(p*14)*lift);
   },
   retrato_horrible(p,arc,r){
    if(!awfulDrawn && r.onAwful){awfulDrawn=true;r.onAwful(awfulDoodle);}
    const shock=r.smoothstep(.35,.55,p)*(1-r.smoothstep(.88,1,p));
    r.troupe.position.x=-.42*shock;
    r.head.rotation.set(-.12*shock,.26*shock+.24*Math.sin(p*22)*shock,-.1*shock);
    r.left.rotation.z=-.48-1.15*shock;
    r.tip.set(.25-.5*shock,1.05+.35*shock,.85);
   }
  };
  if(!compact){
   root.traverse(obj=>{
    if(!obj.isMesh || !obj.material.isMeshStandardMaterial)return;
    obj.receiveShadow=true;
    obj.castShadow=true;
   });
  }
  return {
   routines,easelScale:scale,
   study:(ctx,index)=>paintStudy(ctx,sky,index),
   applySettings(s,accent){
    rate=s.motion/100;
    table.material.color.set(s.wood);
    tray.material.color.set(s.wood);
    rim.material.color.set(accent).multiplyScalar(.4);
    const map=s.sky==='gradiente'?still:sky;
    if(orbit.material.map!==map){
     orbit.material.map=map;
     orbit.material.needsUpdate=true;
    }
    const tint=windowTint.set(s.background);
    orbit.material.color.set(s.sky==='gradiente'?s.background:s.sky==='estrellas'?0xbacfff:0xffffff);
    if(s.background!=='#44354b' && map===sky)orbit.material.color.lerp(tint,.36);
   },
   onCommand(cmd,job,ctx){
    if(cmd==='susto')rig.emote('sorpresa');
    if(cmd!=='luz')return false;
    lampOn=!lampOn;ctx.sfx('radio');return true;
   },
   onIdleEnd(){
    star.visible=cube.visible=butterfly.visible=envelope.visible=letterSheet.visible=letterGlow.visible=puddle.visible=false;
    rig.brush.visible=true;
    paintPots[0].rotation.z=0;paintPots[0].position.set(.943,-1.235,1.221);
    if(blackoutActive){lampOn=lampBeforeBlackout;blackoutActive=false;}
    awfulDrawn=cometFired=false;
    mug.position.copy(rest);mug.rotation.z=0;
    rig.left.rotation.set(-.31,0,-.48);rig.artist.rotation.y=.065;
    knocks=taps=0;door.rotation.z=0;antenna.rotation.z=-.33;},
   getCameraTarget(id){
    if(id==='puerta')return {zoom:1.055,look:[-.181,0,0]};
    if(id==='radio')return {zoom:1.05,look:[.24,.07,0]};
    if(id==='camara')return {zoom:1.12,look:[-.23,.25,0]};
    return {zoom:1,look:[0,.035,0]};
   },
   update(t,dt){
    if(orbit.material.map===sky)orbit.rotation.z+=rate*dt*.009;
    else orbit.rotation.z=0;
    if(meteorAt<0 || t>meteorAt+1.4)meteorAt=t+(meteorAt<0?2:6+Math.random()*8);
    const flight=(t-meteorAt)/1.4;
    meteor.visible=flight>0 && flight<1;
    if(meteor.visible){
     meteor.position.set(1.14-2.86*flight,1.47-1.24*flight,.049);
     meteor.scale.setScalar(Math.min(1,Math.sin(Math.PI*flight)*2));
    }
    steam.forEach((wisp,i)=>{
     const rise=(t*.54+i/steam.length)%1;
     wisp.position.set(.063*Math.sin(8*rise+3*t),.19+.52*rise,.018);
     wisp.scale.setScalar(.104+.127*rise);
     wisp.material.opacity=.45*Math.sin(Math.PI*rise);
    });
    planet.rotation.z=t*.13;
    shuttle.position.set((t*.3)%7-3.5,.384+.19*Math.sin(t*.4),.092);
    shuttle.visible=Math.abs(shuttle.position.x)<2.15;
    if(lights.party.intensity<.2){
     lights.light.intensity=blackoutActive?.24:(lampOn?1.21:.72);
     lights.hemi.intensity=blackoutActive?.38:(lampOn?1.08:.92);
     lights.rim.intensity=blackoutActive?1.15:1.81;
    }
    key.intensity=blackoutActive?.15:(lampOn?2.13:.31);
    const warmth=4.13+.29*Math.sin(t*2.7)+.1*Math.sin(t*7.4);
    shade.rotation.z=-.45+.034*rate*Math.sin(t*1.53);
    light.intensity+=((lampOn?warmth:.12)-light.intensity)*Math.min(1,dt*6);
    halo.material.opacity=light.intensity*.183;
    bulb.material.color.setHex(lampOn?0xffeca4:0x835034);
    bulbs.forEach((b,i)=>b.material.opacity=.68+.125*Math.sin(i+t*1.48));
    dust.forEach((b,i)=>{
     b.position.y=1.522+2.5*Math.sin(i*7.41+t*.265);
     b.material.opacity=.65+.32*Math.sin(i*4+t*1.912);
    });
    gravity=Math.max(0,gravity-dt*1.6);
    floaters.forEach(([obj,y,angle],i)=>{
     obj.position.y=y+gravity*(.305+.131*Math.sin(i+t*3));
     obj.rotation.z=angle+gravity*.25*Math.sin(i*2+t);
    });
    footShade.material.opacity=.92-.64*gravity;
    doorPulse=Math.max(0,doorPulse-dt*2.3);radioPulse=Math.max(0,radioPulse-dt*2.5);
    led.material.color.setHex(doorPulse>.2?0xffff96:0xff5433);
    signal.material.color.setHex(radioPulse>.2?0xfffead:0xff5747);
   },
   dispose(){
    [lights.light.intensity,lights.hemi.intensity,lights.rim.intensity]=initialLighting;
    key.shadow.dispose();trail.dispose();sky.dispose();still.dispose();soft.dispose();
   }
  };
 }
};
