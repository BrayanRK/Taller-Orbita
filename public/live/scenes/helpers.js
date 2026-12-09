export function sceneBuilders(T,root){
 function mesh(geometry,color,x,y,z,parent=root,basic=false){
  const mat=basic
   ?new T.MeshBasicMaterial({color})
   :new T.MeshStandardMaterial({color,roughness:.58,metalness:.06});
  const m=new T.Mesh(geometry,mat);
  m.position.set(x,y,z);
  parent.add(m);
  return m;
 }
 function oval(x,y,z,a,b,c,color,parent=root,basic=false){
  const m=mesh(new T.SphereGeometry(1,24,18),color,x,y,z,parent,basic);
  m.scale.set(a,b,c);
  return m;
 }
 function box(x,y,z,w,h,d,color,parent=root,basic=false){
  return mesh(new T.BoxGeometry(w,h,d),color,x,y,z,parent,basic);
 }
 function labelPlane(text,w,h,bg='#1b1824',border='#e6aa53',fg='#f2ead7',font='700 26px monospace'){
  const c=document.createElement('canvas');
  c.width=256;c.height=96;
  const x=c.getContext('2d');
  x.fillStyle=bg;x.fillRect(0,0,256,96);
  x.strokeStyle=border;x.lineWidth=6;x.strokeRect(5,5,246,86);
  x.fillStyle=fg;x.font=font;x.textAlign='center';x.textBaseline='middle';
  x.fillText(text,128,48,224);
  const tex=new T.CanvasTexture(c);
  tex.colorSpace=T.SRGBColorSpace;
  const m=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:tex}));
  return {mesh:m,tex};
 }
 return {mesh,oval,box,labelPlane};
}
