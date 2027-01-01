import * as T from '/three.js';
import {group,solid,block,patch,tuft,canvasMap,decal} from './facets.js';

const fur=0xf45a12, copper=0xd23a09, ivory=0xfff1d9, skin=0xffb27a;
const blue=0x254864, denim=0x315976, brass=0xe99617, boot=0x552f27;
const sides=[-1,1];

// The facial features are individually articulated on the front bevel of the head.
function ink(context,path,color){
 context.fillStyle=color;
 context.fill(new Path2D(path));
}
function drawEye(c){
 const shape='M16 58 Q64 10 137 44 L151 30 Q153 43 147 57 L163 50 L149 79 Q154 110 123 145 L40 145 Q16 112 16 58';
 ink(c,shape,'#431b18');
 c.save();c.clip(new Path2D(shape));
 ink(c,'M10 80 Q61 28 151 74 L160 160 L15 160','#fff2dd');
 const iris=c.createLinearGradient(0,56,0,147);
 ['#30130d','#773310','#eb7306','#ffce32'].forEach((v,i)=>iris.addColorStop(i/3,v));
 c.lineWidth=7;c.strokeStyle='#31121a';c.fillStyle=iris;
 c.beginPath();c.ellipse(80,91,51,65,0,0,Math.PI*2);c.fill();c.stroke();
 ink(c,'M57 49 L108 49 L102 105 L78 125 L58 101Z','#351419');
 ink(c,'M38 114 L59 131 L99 128 L122 105 L110 146 L56 146Z','#ffc02e');
 c.restore();
 ink(c,'M10 86 Q22 21 106 25 Q136 30 142 38 L154 21 L151 52 L166 44 L149 78 Q96 39 43 65Z','#25121a');
 c.fillStyle='#ffffff';c.fillRect(49,54,25,24);
 c.beginPath();c.arc(108,106,7,0,7);c.fill();
}

function face(head){
 block(head,skin,0,0,0,1.24,1.06,.98,.075);
 const eyes=[],brows=[];
 for(const s of sides){
  const eye=decal(head,canvasMap(176,170,drawEye),s*.255,-.054,.501,.418,.40);
  eye.scale.x=s;eyes.push(eye);
  const brow=group(head,s*.26,.153,.506);
  patch(brow,0x4a220e,[[-.142,-.018],[-.028,.038],[.083,.032],[.141,.006],[.028,.01],[-.14,-.045]].map(([x,y])=>[s*x,y]),0);
  brows.push(brow);
  for(const points of [
   [[.28,-.242],[.494,-.204],[.488,-.268]],
   [[.303,-.272],[.457,-.306],[.411,-.36]]
  ])patch(head,0xe91f1a,points.map(([x,y])=>[s*x,y]),.496);
 }
 const mouth=decal(head,canvasMap(180,96,c=>{
  ink(c,'M9 32 Q61 50 151 9 Q171 0 166 23 C150 94 48 95 9 32','#812d20');
  ink(c,'M25 38 Q81 49 154 15 Q140 42 89 49 Q42 52 25 38','#fff7df');
  ink(c,'M64 61 Q101 40 138 48 Q110 74 64 61','#ff927e');
 }),0,-.323,.501,.347,.163);
 return {eyes,browL:brows[0],browR:brows[1],mouth,catchlights:eyes};
}

function hair(head){
 const ears=[],hairSides=[],earrings=[];
 const hairBack=group(head,0,.48,-.13);
 tuft(hairBack,copper,[[0,.12,.01,.25,.26],[0,-.08,0,.738,.65],[0,-.85,-.07,.80,.54],[0,-1.32,-.14,.82,.39],[0,-1.62,-.17,.49,.24]],10);

 for(const s of sides){
  const hairSide=group(head,s*.52,.35,.02);
  hairSides.push(hairSide);
  const lock=(color,points,n=7)=>tuft(hairSide,color,points.map(([x,y,z,...rest])=>[s*x-s*.52,y-.35,z-.02,...rest]),n);
  // Broad curls behind the cheeks and two smaller locks framing the face.
  lock(fur,[[.29,.50,-.12,.20,.24],[.58,.20,-.1,.30,.4],[.67,-.26,-.12,.26,.42],[.80,-.57,-.16,.23,.35],[.71,-.9,-.18,.22,.32],[.95,-1.18,-.2,.018,.018]]);
  lock(copper,[[.54,-.04,-.23,.21,.31],[.62,-.56,-.25,.26,.36],[.45,-.97,-.27,.27,.33],[.60,-1.31,-.27,.01,.01]]);
  lock(0xff6717,[[.66,-.09,.05,.18,.25],[.75,-.43,.1,.14,.23],[.77,-.69,.08,.16,.2],[1.01,-.9,.05,.105,.14],[1.05,-1.06,.06,.008,.015]]);
  lock(0xdf470b,[[.54,.32,.27,.16,.18],[.598,.08,.30,.13,.18],[.605,-.25,.32,.09,.145],[.55,-.475,.32,.014,.015]]);
  lock(0xeb500b,[[.006,.514,.12,.089,.22],[.29,.413,.17,.235,.43],[.56,.187,.22,.186,.36],[.826,-.062,.234,.129,.27],[.774,-.286,.24,.01,.016]]);

  const ear=group(head,s*.474,.423,-.02);ears.push(ear);
  const side=points=>points.map(([x,y])=>[s*x,y]);
  tuft(ear,fur,[[s*.111,.642,-.09,.016,.02],[s*.085,.41,-.05,.169,.129],[0,.11,0,.309,.194],[0,-.14,0,.254,.173]],6);
  patch(ear,0x9c3111,side([[-.224,.088],[.098,.562],[.259,.09],[.13,-.02]]),.174);
  patch(ear,0xffad81,side([[-.186,.079],[.096,.485],[.225,.055]]),.181);
  tuft(ear,ivory,[[s*.081,.34,.18,.024,.01],[0,.19,.187,.135,.064],[0,.042,.185,.178,.074],[0,-.045,.185,.123,.041]],5);
  for(const i of [-1,1])patch(ear,ivory,[[-.09,.047],[.175*i,.26],[.090,.058]],.212);

  // Gold fox-star earrings hung from top of wire for natural swing.
  const earring=group(head,s*.619,-.29,.394);
  earrings.push(earring);
  block(earring,brass,0,-.081,0,.022,.17,.022);
  const star=group(earring,0,-.19,.006);
  for(const scale of [1,-1])tuft(star,brass,[[0,.11*scale,0,.006,.008],[0,0,0,.073,.046],[0,-.018*scale,0,.057,.042]],5);
  block(star,brass,0,.014,0,.145,.06,.067,.018).rotation.z=.7;
 }
 tuft(head,0xff701a,[[.023,.571,.32,.075,.19],[.235,.38,.471,.15,.169],[.484,.15,.5,.106,.144],[.699,-.011,.45,.014,.01]]);
 const fringeGroup=group(head,-.025,.55,.32);
 const fringe=tuft(fringeGroup,0xfff4e9,[[0,.021,0,.076,.205],[-.18,-.155,.173,.149,.164],[-.366,-.407,.229,.156,.145],[-.624,-.556,.21,.102,.113],[-.9,-.586,.113,.009,.012]]);
 return {ears,hairBack,hairSides,earrings,fringe:fringeGroup,fringeMesh:fringe};
}

function splat(parent,x,y,z,r,color){
 patch(parent,color,[[0,.75],[.52,1.1],[.45,.57],[1,.28],[.56,-.05],[.86,-.23],[.39,-.52],[-.11,-.46],[-.76,-.89],[-.71,-.49],[-1,-.18],[-.6,.23],[-.76,.76]].map(([a,b])=>[x+a*r,y+b*r]),z);
 block(parent,color,x+r,y-r*.7,z,.34*r,.31*r,.005).rotation.z=.38;
}

export function buildFox(artist){
 // Pelvis pivot lets Fox squat/lean/shift weight while boots stay planted on the floor.
 const pelvis=group(artist,0,-.55,0);
 const torso=group(pelvis,0,.55,0),head=group(torso,0,1.25,0);
 const features=face(head),locks=hair(head);
 const jacket=block(torso,ivory,0,.337,0,.745,.701,.568,.064);
 block(torso,skin,0,.687,.018,.33,.24,.421,.028);
 const bib=block(torso,blue,0,.166,.275,.64,.498,.093,.022);
 const apron=tuft(pelvis,blue,[[0,.593,0,.38,.339],[0,.30,0,.508,.374],[0,-.191,0,.65,.42]],10);
 block(pelvis,0x193646,0,.552,0,.816,.096,.715,.026);
 const strap=[],thighs=[],boots=[];
 for(const s of sides){
  const strip=block(torso,blue,s*.243,.49,.279,.078,.382,.061,.014);
  strip.rotation.z=-s*.19;strap.push(strip);
  block(torso,brass,s*.214,.383,.33,.14,.118,.04,.01);
  block(torso,blue,s*.214,.383,.355,.092,.066,.012);
  patch(torso,0xfff6df,[[0,.554],[s*.154,.696],[s*.18,.535],[s*.074,.461]],.316);
  block(pelvis,denim,s*.328,.033,.348,.267,.302,.071,.02).rotation.z=-s*.07;
  block(pelvis,0x49718a,s*.328,.152,.388,.28,.04,.013).rotation.z=-s*.07;
  block(pelvis,denim,s*.118,.534,.401,.183,.094,.057,.017).rotation.z=-s*.32;
  block(pelvis,denim,s*.065,.427,.403,.071,.206,.048,.011).rotation.z=s*.21;

  const thigh=group(artist,s*.316,-.75,0);
  block(thigh,0x432e2d,0,-.128,0,.536,.74,.508,.078);
  block(thigh,0x593f35,s*.252,-.163,.05,.063,.31,.354,.02);
  splat(thigh,s*.064,-.295,.259,.068,s>0?0x1556f6:0xfa9d05);
  thighs.push(thigh);

  const footwear=group(artist,s*.316,-.75,0);
  block(footwear,boot,0,-.581,.032,.468,.28,.474,.04);
  block(footwear,boot,0,-.733,.109,.539,.282,.723,.053);
  block(footwear,0x301f24,0,-.875,.109,.584,.098,.742,.024);
  for(const i of sides)block(footwear,0xe5ad69,0,-.565,.31,.237,.031,.034).rotation.z=i*.46;
  boots.push(footwear);
 }
 block(pelvis,0x3c6076,0,.535,.445,.12,.123,.083,.023);
 splat(torso,-.09,.244,.328,.104,0xffb006);splat(torso,.111,.166,.329,.094,0x1855ed);
 splat(pelvis,-.343,.002,.392,.111,0xffad00);splat(pelvis,.311,.009,.393,.111,0xff3120);

 const tail=group(pelvis,-.18,.16,-.22);
 tuft(tail,fur,[[0,-.12,-.086,.123,.113],[-.53,.002,-.202,.278,.231],[-.868,.082,-.117,.356,.328],[-1.032,-.171,.054,.414,.37],[-1.035,-.488,.137,.405,.351]],8);
 tuft(tail,ivory,[[-1.035,-.488,.137,.405,.351],[-1.037,-.76,.177,.342,.303],[-.945,-1,.211,.198,.144],[-.776,-1.13,.22,.009,.009]],8);

 const left=group(torso,-.386,.514,0);
 left.rotation.z=-.48;left.rotation.x=-.31;
 block(left,ivory,0,-.199,0,.32,.48,.37,.051);
 block(left,0xffe7c8,0,-.406,0,.392,.166,.398,.037);
 block(left,skin,0,-.62,.008,.231,.277,.253,.041);
 block(left,skin,0,-.79,.019,.269,.283,.279,.051);

 const arm=group(artist);
 const sleeve=block(arm,ivory,0,0,0,.339,1,.372,.052);
 const cuff=block(arm,0xffe7c8,0,0,0,.382,.153,.393,.035);
 const wrist=block(arm,skin,0,0,0,.218,1,.237,.043);
 const hand=group(arm);
 block(hand,skin,0,0,0,.254,.277,.287,.052);
 block(hand,skin,-.116,.045,.043,.109,.167,.159,.035);
 const brush=group(hand);
 const ferrule=(y,h,r1,r2,color)=>solid(brush,new T.CylinderGeometry(r1,r2,h,8),color,0,y,0);
 ferrule(.111,.76,.066,.037,0x66301b);
 ferrule(.51,.154,.094,.068,brass);
 ferrule(.674,.191,.118,.084,0x864121);
 tuft(brush,0x1644fa,[[0,.885,0,.015,.018],[0,.819,0,.103,.103],[0,.755,0,.125,.125],[0,.711,0,.118,.118]],8);
 return {pelvis,head,torso,tail,thighs,boots,left,arm,sleeve,cuff,wrist,hand,brush,jacket,bib,apron,strap,...features,...locks};
}
