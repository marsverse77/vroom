import * as T from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { sculptedCar } from './sculpt.js';
import { utilityCar } from './utility.js';
const white='#f4fbff',dark='#132c3f',rubber='#202a38',silver='#adc1cf';
export function builder(){
 const parts=[];
 function add(g,color,x=0,y=0,z=0,sx=1,sy=1,sz=1,rx=0,ry=0,rz=0){
   if(g.index)g=g.toNonIndexed();g.applyMatrix4(new T.Matrix4().compose(new T.Vector3(x,y,z),new T.Quaternion().setFromEuler(new T.Euler(rx,ry,rz)),new T.Vector3(sx,sy,sz)));
   const c=new T.Color(color),a=new Float32Array(g.attributes.position.count*3);for(let i=0;i<a.length;i+=3){a[i]=c.r;a[i+1]=c.g;a[i+2]=c.b;}g.setAttribute('color',new T.BufferAttribute(a,3));if(!g.attributes.uv){const p=g.attributes.position,uv=new Float32Array(p.count*2);for(let i=0;i<p.count;i++){uv[i*2]=p.getX(i)/4;uv[i*2+1]=p.getY(i)/4;}g.setAttribute('uv',new T.BufferAttribute(uv,2));}parts.push(g);
 }
 const box=(c,x,y,z,w,h,d,r=.12,rx=0,ry=0,rz=0)=>add(new RoundedBoxGeometry(w,h,d,2,Math.min(r,w/3,h/3,d/3)),c,x,y,z,1,1,1,rx,ry,rz);
 const ball=(c,x,y,z,w,h=w,d=w)=>add(new T.SphereGeometry(1,12,8),c,x,y,z,w,h,d);
 const cyl=(c,x,y,z,r1,r2,h,rx=0,rz=0,n=12)=>add(new T.CylinderGeometry(r1,r2,h,n),c,x,y,z,1,1,1,rx,0,rz);
 const tube=(c,points,r=.05)=>add(new T.TubeGeometry(new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p))),16,r,6,false),c);
 function geometry(){
   // Analytic object-space AO bake: neighboring part bounds occlude the vertex
   // hemisphere. Stored in vertex colors once, with no per-frame AO cost.
   const bounds=parts.map(p=>{p.computeBoundingBox();const box=p.boundingBox;return {center:box.getCenter(new T.Vector3()),radius:Math.min(1.8,box.getSize(new T.Vector3()).length()*.24)};});
   parts.forEach((part,source)=>{const p=part.attributes.position,n=part.attributes.normal,c=part.attributes.color;
     for(let i=0;i<p.count;i++){let occlusion=0;for(let j=0;j<bounds.length;j++){if(j===source)continue;const b=bounds[j],dx=b.center.x-p.getX(i),dy=b.center.y-p.getY(i),dz=b.center.z-p.getZ(i),d2=dx*dx+dy*dy+dz*dz;if(d2>16||d2<.0001)continue;const facing=Math.max(0,(dx*n.getX(i)+dy*n.getY(i)+dz*n.getZ(i))/Math.sqrt(d2));occlusion+=facing*b.radius*b.radius/(d2+b.radius*b.radius)*.22;}
       const shade=1-Math.min(.32,occlusion);c.setXYZ(i,c.getX(i)*shade,c.getY(i)*shade,c.getZ(i)*shade);
     }
   });const g=mergeGeometries(parts,false);parts.forEach(p=>p.dispose());g.computeBoundingSphere();return g;
 }
 return {add,box,ball,cyl,tube,geometry};
}
export function makeCar(def,paint=def.color){
 if(['sport','hyper','stock','scifi','rally','beetle','police'].includes(def.kind))return sculptedCar(builder,def,paint);
 return utilityCar(builder,def,paint);
}
export function disposeObject(root){const gs=new Set(),ms=new Set();root.traverse(o=>{if(o.isInstancedMesh)o.dispose();if(o.geometry)gs.add(o.geometry);if(o.material)(Array.isArray(o.material)?o.material:[o.material]).forEach(m=>ms.add(m));});gs.forEach(g=>g.dispose());ms.forEach(m=>m.dispose());}
