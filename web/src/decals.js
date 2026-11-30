import * as T from 'three';
const cache=new Map();
export function applyDecal(car,index=0){
 car.children.filter(o=>o.userData.decal).forEach(o=>{car.remove(o);o.geometry.dispose();o.material.dispose();});
 if(index<0)return;
 if(!cache.has(index)){const tex=new T.TextureLoader().load(`./art/decal-${index}.webp`);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=2;cache.set(index,tex);}
 const material=new T.MeshBasicMaterial({map:cache.get(index),transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,side:T.DoubleSide,toneMapped:false});
 for(const side of [-1,1]){const mesh=new T.Mesh(new T.PlaneGeometry(.7,.65),material);mesh.position.set(side*(car.userData.sculpted?1.035:1.045),.85,-.1);mesh.rotation.y=side*Math.PI/2;mesh.userData.decal=true;car.add(mesh);}
 return material.map;
}
