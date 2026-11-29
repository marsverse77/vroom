// Bake three racing distances from the same colored shells used in the garage.
// Clustering preserves separate painted details, windshield eyes and wheel hubs.
import { writeFileSync } from 'node:fs';
import { Color, Vector3 } from 'three';
import { CARS } from '../web/src/content.js';
import { makeCar, disposeObject } from '../web/src/models.js';
import { RIVAL_KINDS } from '../web/src/rivals.js';

const gltf={asset:{version:'2.0',generator:'Vroom Buddies'},scene:0,scenes:[{nodes:[]}],nodes:[],meshes:[],materials:[{doubleSided:true,pbrMetallicRoughness:{metallicFactor:0,roughnessFactor:.85}}],accessors:[],bufferViews:[],buffers:[{byteLength:0}]};
const pieces=[];
let byteLength=0;
function append(array,type,componentType,target,extras={}){
  const size={SCALAR:1,VEC3:3,VEC4:4}[type];
  const data=Buffer.from(array.buffer,array.byteOffset,array.byteLength);
  const view=gltf.bufferViews.push({buffer:0,byteOffset:byteLength,byteLength:data.length,target})-1;
  const pad=(4-data.length%4)%4;
  pieces.push(data,Buffer.alloc(pad));byteLength+=data.length+pad;
  return gltf.accessors.push({bufferView:view,type,componentType,count:array.length/size,...extras})-1;
}
const color=new Color(),v=new Vector3(),n=new Vector3();
function bake(car,cell){
  const clusters=new Map(),points=[],indices=[],triangles=new Set();
  car.updateMatrixWorld(true);
  car.traverseVisible(mesh=>{
    if(!mesh.isMesh)return;
    const {position,normal,color:paint,uv}=mesh.geometry.attributes;
    const remap=[];
    for(let i=0;i<position.count;i++){
      v.fromBufferAttribute(position,i).applyMatrix4(mesh.matrixWorld);
      n.fromBufferAttribute(normal,i).transformDirection(mesh.matrixWorld);
      if(paint)color.fromBufferAttribute(paint,i);
      else{
        const x=uv.getX(i),y=uv.getY(i);
        const dx=Math.min(Math.abs(x-.29),Math.abs(x-.71)),dy=y-.41;
        color.set((dx/.055)**2+(dy/.16)**2<1?'#163242':(dx/.084)**2+(dy/.24)**2<1?'#37838a':'#fff5d8');
      }
      const key=[v.x,v.y,v.z].map(a=>Math.round(a/cell)).concat([color.r,color.g,color.b].map(a=>Math.round(a*4))).join(',');
      let index=clusters.get(key);
      if(index===undefined){index=points.length;clusters.set(key,index);points.push({p:new Vector3(),n:new Vector3(),c:new Vector3(),count:0});}
      const o=points[index];o.p.add(v);o.n.add(n);o.c.x+=color.r;o.c.y+=color.g;o.c.z+=color.b;o.count++;remap.push(index);
    }
    const source=mesh.geometry.index?.array;
    for(let i=0;i<(source?.length??position.count);i+=3){
      const a=remap[source?source[i]:i],b=remap[source?source[i+1]:i+1],c=remap[source?source[i+2]:i+2];
      if(a===b||a===c||b===c)continue;
      const key=[a,b,c].sort((l,r)=>l-r).join(',');
      if(triangles.has(key))continue;
      triangles.add(key);indices.push(a,b,c);
    }
  });
  const positions=[],normals=[],colors=[],min=[Infinity,Infinity,Infinity],max=[-Infinity,-Infinity,-Infinity];
  for(const o of points){
    o.p.divideScalar(o.count);o.n.normalize();o.c.divideScalar(o.count);
    positions.push(...o.p.toArray());normals.push(...o.n.toArray());
    colors.push(...o.c.toArray().map(v=>Math.round(v*255)),255);
    o.p.toArray().forEach((a,i)=>{min[i]=Math.min(min[i],a);max[i]=Math.max(max[i],a);});
  }
  return {attributes:{POSITION:append(new Float32Array(positions),'VEC3',5126,34962,{min,max}),NORMAL:append(new Float32Array(normals),'VEC3',5126,34962),COLOR_0:append(new Uint8Array(colors),'VEC4',5121,34962,{normalized:true})},indices:append(new Uint16Array(indices),'SCALAR',5123,34963),material:0};
}
for(const kind of RIVAL_KINDS){
  const def=CARS.find(car=>car.kind===kind),car=makeCar(def);
  for(const [tier,cell] of [['near',.13],['mid',.25],['far',.48]]){
    const name=def.id+'_'+tier,mesh=gltf.meshes.push({name,primitives:[bake(car,cell)]})-1;
    gltf.scenes[0].nodes.push(gltf.nodes.push({name,mesh})-1);
  }
  disposeObject(car);
}
gltf.buffers[0].byteLength=byteLength;
const json=Buffer.from(JSON.stringify(gltf)),padding=Buffer.alloc((4-json.length%4)%4,32);
const header=Buffer.alloc(20),binHeader=Buffer.alloc(8);
header.write('glTF');header.writeUInt32LE(2,4);header.writeUInt32LE(28+json.length+padding.length+byteLength,8);
header.writeUInt32LE(json.length+padding.length,12);header.write('JSON',16);
binHeader.writeUInt32LE(byteLength);binHeader.write('BIN\0',4);
const buffer=Buffer.concat([header,json,padding,binHeader,...pieces]);
writeFileSync(new URL('../web/public/cars/rivals.glb',import.meta.url),buffer);
console.log('Baked',gltf.meshes.length,'rival meshes,',buffer.length,'bytes.');
