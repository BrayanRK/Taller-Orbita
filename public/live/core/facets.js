// Small modelling vocabulary for painted wood and vinyl. All dimensions in scene units.
import * as T from '/three.js';

export function group(parent,x=0,y=0,z=0){
 const g=new T.Group();
 parent.add(g);
 g.position.set(x,y,z);
 return g;
}

export function solid(parent,geometry,color,x=0,y=0,z=0){
 const material=color?.isMaterial?color:new T.MeshStandardMaterial({color,flatShading:true,roughness:.78});
 const piece=new T.Mesh(geometry,material);
 piece.position.set(x,y,z);
 parent.add(piece);
 return piece;
}

export function block(parent,color,x,y,z,w,h,d,b=0){
 b=Math.min(b,w*.22,h*.22,d*.32);
 if(!b)return solid(parent,new T.BoxGeometry(w,h,d),color,x,y,z);
 const a=w/2-b,c=h/2-b,k=b*.6;
 const shape=new T.Shape();
 shape.moveTo(-a+k,-c);
 for(const [u,v] of [[a-k,-c],[a,-c+k],[a,c-k],[a-k,c],[-a+k,c],[-a,c-k],[-a,-c+k]])shape.lineTo(u,v);
 shape.closePath();
 const geo=new T.ExtrudeGeometry(shape,{depth:d-2*b,bevelThickness:b,bevelSize:b,bevelSegments:1});
 geo.translate(0,0,-d/2+b);
 return solid(parent,geo,color,x,y,z);
}

export function patch(parent,color,coords,z){
 const shape=new T.Shape(coords.map(([x,y])=>new T.Vector2(x,y)));
 const obj=solid(parent,new T.ShapeGeometry(shape),color,0,0,z);
 obj.material.side=T.DoubleSide;
 return obj;
}

// Each section specifies centre x,y,z, width radius and depth radius.
// The section normal follows the centre line, so angular locks can taper and curl.
export function tuft(parent,color,sections,sides=7){
 const vertices=[],indices=[];
 sections.forEach(([x,y,z,w,d],i)=>{
  const a=sections[Math.max(0,i-1)],b=sections[Math.min(i+1,sections.length-1)];
  const turn=Math.atan2(b[0]-a[0],a[1]-b[1]);
  for(let j=0;j<sides;j++){
   const angle=2*Math.PI*j/sides;
   const off=Math.sin(angle)*w;
   vertices.push(x+off*Math.cos(turn),y+off*Math.sin(turn),z+Math.cos(angle)*d);
   if(i){
    const p=(i-1)*sides+j,q=(i-1)*sides+(j+1)%sides;
    indices.push(p,p+sides,q,q,p+sides,q+sides);
   }
  }
 });
 const last=(sections.length-1)*sides;
 for(let j=1;j<sides-1;j++)indices.push(0,j,j+1,last,last+j+1,last+j);
 const geo=new T.BufferGeometry();
 geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
 geo.setIndex(indices);
 geo.computeVertexNormals();
 return solid(parent,geo,color);
}

export function canvasMap(w,h,draw){
 const c=document.createElement('canvas');
 c.width=w;c.height=h;
 draw(c.getContext('2d'),w,h);
 const tex=new T.CanvasTexture(c);
 tex.colorSpace=T.SRGBColorSpace;
 tex.anisotropy=4;
 return tex;
}

export function decal(parent,map,x,y,z,w,h){
 return solid(parent,new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({
  map,transparent:true,depthWrite:false,toneMapped:false,side:T.DoubleSide
 }),x,y,z);
}
