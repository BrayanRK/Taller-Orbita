export function disposeMaterial(mat){
 if(!mat)return;
 if(Array.isArray(mat)){mat.forEach(disposeMaterial);return;}
 for(const key of ['map','alphaMap','aoMap','bumpMap','displacementMap','emissiveMap','envMap','lightMap','metalnessMap','normalMap','roughnessMap','specularMap']){
  if(mat[key] && typeof mat[key].dispose==='function')mat[key].dispose();
 }
 if(typeof mat.dispose==='function')mat.dispose();
}

export function disposeGroup(root){
 if(!root)return;
 root.traverse(obj=>{
  if(obj.geometry && typeof obj.geometry.dispose==='function')obj.geometry.dispose();
  if(obj.material)disposeMaterial(obj.material);
 });
 root.clear();
}
