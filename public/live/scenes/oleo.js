// Small original paintings for the workshop. Brush marks are baked once, not per frame.
import {canvasMap} from '../core/facets.js';

const tau=2*Math.PI;
function paint(c,d,color){
 c.fillStyle=color;c.fill(new Path2D(d));
}
function disc(c,x,y,r,color){
 c.fillStyle=color;c.beginPath();c.arc(x,y,r,0,tau);c.fill();
}

function stars(c,x,y,r){
 c.save();c.translate(x,y);c.scale(r,r);
 paint(c,'M0 -1 Q.07 -.08 .8 0 Q.07 .08 0 1 Q-.07 .08 -.8 0 Q-.07 -.08 0 -1','#fff5b0');
 c.restore();
}

export function starryNight(compact=false){
 const size=compact?768:1280;
 const density=compact?.4:1;
 return canvasMap(size,size,c=>{
  c.scale(size/1280,size/1280);
  let seed=52;
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const colors=['#103786','#174396','#2c62af','#437fcd','#539dd8','#67b2d8','#98d6e3','#c7e0bd'];
  const wash=c.createLinearGradient(0,0,0,1280);
  wash.addColorStop(0,'#030d36');wash.addColorStop(.49,'#133d93');wash.addColorStop(1,'#337dbc');
  c.fillStyle=wash;c.fillRect(0,0,1280,1280);
  c.lineCap='round';
  function dab(x,y,a,l,w,color){
   c.strokeStyle=color;c.lineWidth=w;
   c.beginPath();c.moveTo(x,y);c.lineTo(x+l*Math.cos(a),y+l*Math.sin(a));c.stroke();
  }
  // The night is made of streams of broken, curved strokes around two vortices.
  const streamCount=Math.round(38500*density);
  for(let i=0;i<streamCount;i++){
   const x=rand()*1280,y=rand()*1280;
   const u=x-577,v=y-382,dist=Math.hypot(u,v);
   const a=.23*Math.cos(x*.013+y*.004)+1.6*Math.exp(-dist/230);
   const band=Math.sin(.055*y+3*Math.sin(.007*x)+.000024*dist*dist);
   c.globalAlpha=.07+rand()*.23;
   dab(x,y,a,rand()*33+5,rand()*6+1,colors[Math.floor(rand()*3.8+1.1+band)]);
  }
  function whirl(cx,cy,r,angle,dir,turns){
   const whirlCount=Math.round(8900*density);
   for(let i=0;i<whirlCount;i++){
    const phase=rand()*turns*tau,spread=(rand()+rand()-1);
    const a=angle+phase*dir;
    const radius=r*(1-phase/(turns*tau))*(1+spread*.31);
    const x=cx+radius*Math.cos(a),y=cy+radius*.68*Math.sin(a);
    const dx=-dir*Math.sin(a)-.12*Math.cos(a),dy=dir*Math.cos(a)-.12*Math.sin(a);
    c.globalAlpha=.24+rand()*.58;
    const light=.5+.46*Math.cos(spread*6+phase*.38);
    dab(x,y,Math.atan2(.68*dy,dx)+rand()*.16-.08,5+rand()*Math.min(32,radius*.25),1.4+rand()*4.2,colors[Math.floor(light*4.2+rand()*3.2)]);
   }
  }
  whirl(540,374,425,.13,1,1.69);
  whirl(850,535,326,3.12,-1,1.49);
  const speckCount=Math.round(245*(compact?.5:1));
  for(let i=0;i<speckCount;i++){
   const x=rand()*1280,y=rand()*1280;
   c.globalAlpha=.39+rand()*.6;
   disc(c,x,y,rand()*2.9+.65,'#ffedac');
  }
  const starStrokeCount=Math.round(460*density);
  for(const [x,y,r] of [[201,293,31],[378,180,48],[619,134,27],[737,262,31],[272,504,38],[1008,315,68],[881,148,26],[610,633,48],[963,779,35],[421,853,45],[211,706,18],[1185,512,24],[704,1014,54]]){
   const halo=c.createRadialGradient(x,y,0,x,y,r*2.4);
   halo.addColorStop(0,'#ffde63');halo.addColorStop(.38,'#ffcb39a1');halo.addColorStop(1,'#ffe78700');
   c.globalAlpha=1;disc(c,x,y,r*2.4,halo);
   for(let i=0;i<starStrokeCount;i++){
    const a=rand()*tau,len=.22+rand()*1.75;
    c.globalAlpha=(1-len*.44)*rand()*.94;
    dab(x+Math.cos(a)*r*len,y+Math.sin(a)*r*len,a+1.63,4+rand()*11,1+rand()*5,['#ffa408','#fce865','#b8e2dd','#fff39b'][i%4]);
   }
   c.globalAlpha=1;
   if(r===68){
    c.save();c.translate(x,y);
    paint(c,'M25 -55 C-74 -62 -75 61 8 56 Q51 51 58 7 C2 45 -43 -23 25 -55','#ffea82');
    c.restore();
   }else{
    disc(c,x,y,r*.47,'#ffbf2a');disc(c,x,y,r*.32,'#ffec87');
    disc(c,x,y,r*.157,'#fffcd1');stars(c,x,y,r*.66);
   }
  }
 });
}

function foxPortrait(c){
 // A sleeping fox painted with tapered strokes.
 const gradient=c.createLinearGradient(0,157,0,343);
 gradient.addColorStop(0,'#ffb42a');gradient.addColorStop(.52,'#ed5914');gradient.addColorStop(1,'#972306');
 paint(c,'M36 385 Q10 335 50 272 L96 228 Q53 198 63 108 Q139 131 149 176 Q186 157 219 174 Q271 111 306 100 Q333 167 287 224 Q305 247 319 249 L305 255 L329 264 L307 277 Q335 314 318 366 L287 387Z',gradient);
 for(let s of [-1,1]){
  c.save();c.translate(187,0);c.scale(s,1);
  paint(c,'M52 185 Q79 141 117 115 Q124 161 97 203Z','#633229');
  paint(c,'M67 190 L78 163 L86 174 L103 149 L99 179 L108 176 L94 204Z','#ffdf96');
  paint(c,'M0 278 Q21 257 46 254 Q109 253 129 230 L128 242 L139 246 Q115 286 93 289 L105 291 Q79 315 0 320Z','#ffe6b0');
  paint(c,'M20 286 Q86 284 115 263 Q65 308 20 301Z','#fff6d3');
  paint(c,'M26 228 Q52 248 78 220 Q58 261 26 228Z','#491d24');
  c.restore();
 }
 paint(c,'M172 268 Q187 261 202 268 Q198 280 187 282 Q175 278 172 268','#301525');
 const tail=c.createLinearGradient(126,298,116,421);
 tail.addColorStop(0,'#983118');tail.addColorStop(.38,'#db4815');tail.addColorStop(.91,'#fc9223');
 paint(c,'M48 379 Q11 296 123 310 C202 322 299 360 339 262 C372 357 281 412 175 399 Q70 402 48 379Z',tail);
 paint(c,'M258 324 L277 327 L274 314 L292 315 L289 304 L304 303 L302 290 L316 295 L342 256 Q369 336 278 381 L281 366 L266 368 L270 354 L258 351 L265 341Z','#ffe8b8');
 // Radial tufts follow the forehead, with lighter strands swept into the cheeks.
 for(let side of [-1,1]){
  c.save();c.translate(187,0);c.scale(side,1);
  for(let i=0;i<72;i++){
   const x=(i*29.311)%82,y=179+(i*37.821)%46;
   if(y<181+x*.27)continue;
   c.strokeStyle=i%3?'#ffce5c80':'#b03a1d5c';
   c.lineWidth=1+(i%4)*.47;
   c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(x+1,y+5,x+3+x*.12,y+9);c.stroke();
  }
  for(let i=0;i<44;i++){
   const x=22+(i*20.4)%81,y=267+(i*15.1)%32-.12*x;
   c.strokeStyle=i%3?'#fffde19e':'#eda5506b';c.lineWidth=1.8;
   c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(x+12,y-1,x+18,y-8);c.stroke();
  }
  c.restore();
 }
 c.lineCap='round';
 for(let i=0;i<37;i++){
  const x=60+(i*73.531)%166,y=327+((i*13.552)%44)+.054*x;
  c.strokeStyle=['#ffcb6445','#922e1529','#e84a1536'][i%3];c.lineWidth=1+(i%4);
  c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(x+14,y+7,x+22+(i%4)*7,y+4);c.stroke();
 }
 c.globalAlpha=1;
}

export function awfulDoodle(c){
 c.save();
 c.fillStyle='#fff2d9';c.fillRect(0,0,384,440);
 c.strokeStyle='#35212a';c.lineWidth=6;c.lineCap='round';c.lineJoin='round';
 // Lopsided potato head, uneven eyes, zig-zag mouth, scribbled hair
 c.beginPath();c.ellipse(196,210,88,108,.18,0,tau);c.stroke();
 c.fillStyle='#ffb27a';c.fill();c.stroke();
 c.fillStyle='#fff';
 c.beginPath();c.arc(152,182,24,0,tau);c.fill();c.stroke();
 c.beginPath();c.arc(236,164,14,0,tau);c.fill();c.stroke();
 c.fillStyle='#1f1018';
 c.beginPath();c.arc(146,188,6,0,tau);c.arc(241,160,5,0,tau);c.fill();
 c.strokeStyle='#b83226';c.lineWidth=7;
 c.beginPath();c.moveTo(138,266);c.lineTo(168,248);c.lineTo(192,275);c.lineTo(222,250);c.lineTo(256,272);c.stroke();
 c.strokeStyle='#ef5a18';c.lineWidth=8;
 c.beginPath();c.moveTo(96,170);c.lineTo(126,95);c.lineTo(174,116);c.lineTo(212,76);c.lineTo(258,128);c.lineTo(298,96);c.stroke();
 c.fillStyle='#785662';c.font='italic 22px Georgia';c.textAlign='center';
 c.fillText('¿¿qué hice??',192,388);
 c.restore();
}

export function paintStudy(c,sky,index){
 c.save();
 c.fillStyle='#ffdfa3';c.fillRect(0,0,384,440);
 c.beginPath();c.rect(8,8,368,424);c.clip();
 const k=sky.image.width/1280;
 c.drawImage(sky.image,136*k,40*k,1060*k,1210*k,8,8,368,424);
 if(index===0){
  // Give the portrait a quieter, darker ground than the sky behind the easel.
  const shade=c.createLinearGradient(0,0,0,320);
  shade.addColorStop(0,'#22134550');shade.addColorStop(.75,'#151638dc');
  c.fillStyle=shade;c.fillRect(8,8,368,424);
 }
 // Layered, receding hills.
 paint(c,'M0 307 Q67 276 157 319 Q272 268 384 287 V442 H0Z','#1b5398');
 paint(c,'M0 312 Q64 303 165 343 Q289 291 384 313 V442 H0Z','#13345e');
 paint(c,'M0 376 Q136 337 245 365 Q312 373 384 341 V442 H0Z','#0b2244');
 if(!index)foxPortrait(c);
 else{
  c.strokeStyle='#ffd26c';c.lineWidth=6;c.lineJoin='round';
  const exercises=[
   'M190 115 A83 83 0 1 0 192 115 M73 245 Q65 190 300 156 C365 160 174 285 73 245',
   'M120 316 L120 125 Q192 39 266 125 L266 316 Z M229 211 L244 211',
   'M130 145 V272 M170 145 V272 M210 145 V272 M250 145 V272 M96 256 L281 167',
   'M103 190 H253 V264 Q200 330 103 269Z M253 203 C316 173 320 259 253 248 M154 167 Q126 134 159 103 M198 167 Q162 129 197 113',
   'M192 86 L247 251 L138 251 Z M155 251 L113 304 L164 278 M220 278 L271 304 L229 251 M192 264 V337',
   'M192 132 A80 80 0 1 0 193 132 M192 158 A54 54 0 1 0 193 158'
  ];
  c.stroke(new Path2D(exercises[index-1]));
 }
 for(const [x,y,r] of [[50,151,11],[179,103,14],[255,72,8],[341,190,13],[327,361,9],[91,86,6]])stars(c,x,y,r);
 c.fillStyle='#ffdf94';c.font='italic bold 28px Georgia, serif';c.fillText('Fox',300,411);
 c.restore();
}
