import * as T from 'three';
import { propGeometry } from './scenery.js';
import { makeCar,disposeObject,builder } from './models.js';
import { mod } from './track.js';
import { CARS } from './content.js';
import { applyDecal } from './decals.js';
const dummy=new T.Object3D();
const mat=(color,extra={})=>new T.MeshStandardMaterial({color,roughness:.85,...extra});
export class World {
 constructor(canvas){
  this.canvas=canvas;this.renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:false,powerPreference:'high-performance'});this.renderer.outputColorSpace=T.SRGBColorSpace;this.renderer.toneMapping=T.ACESFilmicToneMapping;this.renderer.toneMappingExposure=1.2;this.renderer.shadowMap.enabled=true;this.renderer.shadowMap.type=T.PCFSoftShadowMap;
  this.scene=new T.Scene();this.camera=new T.PerspectiveCamera(56,1,.2,1400);this.scene.add(new T.HemisphereLight('#dff4ff','#b5a08f',2.5));
  this.sun=new T.DirectionalLight('#ffefce',3);this.sun.position.set(-30,70,30);this.sun.castShadow=true;this.sun.shadow.mapSize.set(1024,1024);Object.assign(this.sun.shadow.camera,{left:-30,right:30,top:30,bottom:-30,near:1,far:150});this.sun.shadow.bias=-.001;this.sun.shadow.normalBias=.12;this.scene.add(this.sun,this.sun.target);
  this.root=new T.Group();this.scene.add(this.root);this.chunks=new Map();this.propCache=new Map();this.quality=1.15;this.preset='auto';this.mode='garage';this.samples=[];this.metrics={fps:0,frameMs:0,drawCalls:0,triangles:0,chunks:0,pixelRatio:1};this.frame={p:new T.Vector3(),t:new T.Vector3(),right:new T.Vector3()};this.look=new T.Vector3();this.camTarget=new T.Vector3();this.lastChunk=-1;this.post=null;this.ao=false;this.cinema=0;this.decal=0;
  this.garageTexture=new T.TextureLoader().load('./art/garage.webp');this.garageTexture.colorSpace=T.SRGBColorSpace;
  this.roadTexture=new T.TextureLoader().load('./art/asphalt.webp');this.roadTexture.colorSpace=T.SRGBColorSpace;this.roadTexture.wrapS=this.roadTexture.wrapT=T.RepeatWrapping;this.roadTexture.anisotropy=Math.min(4,this.renderer.capabilities.getMaxAnisotropy());this.resize();
 }
 resize(){const w=this.canvas.clientWidth||innerWidth,h=this.canvas.clientHeight||innerHeight;this.renderer.setPixelRatio(Math.min(devicePixelRatio||1,this.quality));this.renderer.setSize(w,h,false);this.camera.aspect=w/h;this.camera.updateProjectionMatrix();if(this.garageTexture){const ratio=w/h,asset=16/9;this.garageTexture.repeat.set(Math.min(1,ratio/asset),Math.min(1,asset/ratio));this.garageTexture.offset.set((1-this.garageTexture.repeat.x)/2,(1-this.garageTexture.repeat.y)/2);}if(this.post)this.post.setSize(w,h);}
 setQuality(preset){this.preset=preset;this.quality={eco:.85,auto:1.15,high:1.5}[preset]||1.15;this.renderer.shadowMap.enabled=preset!=='eco';this.resize();}
 async setAO(enabled){
  this.ao=enabled;
  if(enabled&&!this.post){const [{EffectComposer},{RenderPass},{SSAOPass},{OutputPass}]=await Promise.all([import('three/addons/postprocessing/EffectComposer.js'),import('three/addons/postprocessing/RenderPass.js'),import('three/addons/postprocessing/SSAOPass.js'),import('three/addons/postprocessing/OutputPass.js')]);
   const target=new T.WebGLRenderTarget(this.canvas.width,this.canvas.height,{samples:4});this.post=new EffectComposer(this.renderer,target);this.post.addPass(new RenderPass(this.scene,this.camera));this.ssao=new SSAOPass(this.scene,this.camera,this.canvas.width,this.canvas.height,8);this.ssao.kernelRadius=2;this.ssao.minDistance=.002;this.ssao.maxDistance=.08;this.post.addPass(this.ssao);this.post.addPass(new OutputPass());this.resize();
  }
 }
 clear(){
  this.root.clear();this.chunks.forEach(c=>{c.traverse(o=>{if(o.userData.ownedGeometry)o.geometry.dispose();if(o.isInstancedMesh)o.dispose();});});this.chunks.clear();
  if(this.player)disposeObject(this.player);this.buddies?.forEach(disposeObject);this.player=null;this.buddies=[];
  this.garageObjects?.forEach(disposeObject);this.garageObjects=[];this.propCache.forEach(x=>{x.near.dispose();x.far.dispose();});this.propCache.clear();this.sharedGeometries?.forEach(g=>g.dispose());this.sharedMaterials?.forEach(m=>m.dispose());this.sharedGeometries=[];this.sharedMaterials=[];this.lastChunk=-1;
 }
 garage(def,paint){this.clear();this.mode='garage';this.scene.background=this.garageTexture;this.scene.fog=null;this.sun.intensity=2.2;this.sun.position.set(-10,18,14);this.sun.target.position.set(0,0,0);
  const ground=new T.Mesh(new T.PlaneGeometry(150,150),new T.ShadowMaterial({opacity:.2}));ground.rotation.x=-Math.PI/2;ground.position.y=-.12;ground.receiveShadow=true;this.root.add(ground);
  const podium=new T.Mesh(new T.CylinderGeometry(3.1,3.25,.15,64),mat('#86bcbc'));podium.receiveShadow=true;podium.position.y=-.03;this.root.add(podium);this.garageObjects=[ground,podium];
  this.player=makeCar(def,paint);applyDecal(this.player,this.decal);this.root.add(this.player);this.camera.position.set(5.5,3.2,7.4);this.camera.lookAt(0,.9,0);
 }
 createShared(){
  const th=this.track.theme;
  this.materials={road:mat('#d0d2e5',{map:this.roadTexture}),terrain:mat(th.ground),curb:mat('#ffffff',{vertexColors:true}),rail:mat(th.night?th.accent:'#f2eddd',{emissive:th.night?th.accent:'#000000',emissiveIntensity:.4}),props:mat('#ffffff',{vertexColors:true}),dash:mat('#f6efd9'),pad:mat('#63eeef',{emissive:'#37c5e5',emissiveIntensity:1.5}),ramp:mat('#f3c05b'),star:mat('#ffd65b',{emissive:'#ffce57',emissiveIntensity:.5})};
  this.geos={rail:new T.BoxGeometry(.34,.65,1),dash:new T.BoxGeometry(.17,.025,3.2),pad:new T.BoxGeometry(5,.06,6),ramp:new T.BoxGeometry(th.width-1,.22,5),star:new T.OctahedronGeometry(.65,0)};
  this.surfaceMaterials={lane:this.materials.road,wood:mat('#bf966b'),dirt:mat('#b89e71'),stone:mat('#a0a4aa'),ice:mat('#91c6df'),pink:mat('#d992bf'),neon:mat('#505177',{emissive:'#25234f',emissiveIntensity:.25})};this.materials.cliff=mat(th.id==='beach'?'#cfbb98':th.ground,{side:T.DoubleSide});this.sharedMaterials=[...Object.values(this.materials),...Object.values(this.surfaceMaterials)];this.sharedGeometries=Object.values(this.geos);
  const types=new Set(['arch',...th.props,...this.track.zones.flatMap(z=>z.props)]);types.forEach(p=>this.propCache.set(p,{near:propGeometry(p,false),far:propGeometry(p,true)}));
 }
 race(track,def,paint){this.clear();this.mode='race';this.track=track;const th=track.theme;this.scene.background=new T.Color(th.sky);this.scene.fog=new T.Fog(th.sky,160,550);this.sun.intensity=th.night?1.3:3;this.createShared();
  const floor=new T.Mesh(new T.PlaneGeometry(12000,12000),mat(th.water?'#50b9d1':th.ground));floor.rotation.x=-Math.PI/2;floor.position.y=-9;this.root.add(floor);this.garageObjects=[floor];
  // Distant backdrop is constant-cost and follows the camera, never streamed in view.
  const hills=new T.InstancedMesh(new T.ConeGeometry(1,1,7),mat(th.night?'#41416d':th.water?'#93b6b0':'#a1bd9c'),24);for(let i=0;i<24;i++){const a=i/24*Math.PI*2;dummy.position.set(Math.sin(a)*900,10,Math.cos(a)*900);dummy.scale.set(140+(i%3)*60,120+(i%4)*55,160);dummy.rotation.set(0,a,0);dummy.updateMatrix();hills.setMatrixAt(i,dummy.matrix);}this.root.add(hills);this.garageObjects.push(hills);
  this.player=makeCar(def,paint);applyDecal(this.player,this.decal);this.root.add(this.player);this.buddies=[0,1,2].map(i=>{const spec=CARS[(CARS.indexOf(def)+i+1)%CARS.length],high=makeCar(spec),low=this.lowCar(spec),c=new T.LOD();c.addLevel(high,0);c.addLevel(low,55);c.scale.setScalar(.96);this.root.add(c);return c;});
  this.makeParticles();this.stream(0,true);this.placeCar(this.player,0,0,0,0);const f=track.sample(0);this.camera.position.copy(f.p).addScaledVector(f.t,-11);this.camera.position.y+=6;this.look.copy(f.p).addScaledVector(f.t,12);this.camera.lookAt(this.look);
 }
 ribbon(start,end,left,right,height,color=false){
  const pos=[],colors=[],norm=[],uv=[],n=Math.max(2,Math.ceil((end-start)/5));
  for(let i=0;i<n;i++){const f1=this.track.sample(start+(end-start)*i/n),f2=this.track.sample(start+(end-start)*(i+1)/n);const a=f1.p.clone().addScaledVector(f1.right,left),b=f1.p.clone().addScaledVector(f1.right,right),c=f2.p.clone().addScaledVector(f2.right,left),d=f2.p.clone().addScaledVector(f2.right,right);const col=new T.Color((Math.floor((start+i*(end-start)/n)/6)%2)?'#faf6e9':this.track.theme.accent);for(const p of [a,c,b,b,c,d]){pos.push(p.x,p.y+height,p.z);norm.push(0,1,0);if(color)colors.push(col.r,col.g,col.b);}}
  for(let i=0;i<n;i++){const a=(start+(end-start)*i/n)/9,b=(start+(end-start)*(i+1)/n)/9;uv.push(left/9,a,left/9,b,right/9,a,right/9,a,left/9,b,right/9,b);}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('normal',new T.Float32BufferAttribute(norm,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));if(color)g.setAttribute('color',new T.Float32BufferAttribute(colors,3));g.computeBoundingSphere();return g;
 }
 instances(geo,material,items,group){const m=new T.InstancedMesh(geo,material,items.length);items.forEach((v,i)=>{dummy.position.copy(v.p);dummy.rotation.set(v.rx||0,v.angle||0,v.rz||0);dummy.scale.set(v.sx||1,v.sy||1,v.sz||1);dummy.updateMatrix();m.setMatrixAt(i,dummy.matrix);});m.computeBoundingSphere();group.add(m);return m;}
 lowCar(def){const b=builder(),tall=['monster','tow','van','bus','camper','firetruck','icecream'].includes(def.kind);b.box(def.color,0,.7,0,2,.65,4,.15);b.box(def.color,0,tall?1.5:1.2,-.3,1.7,tall?1.3:.8,tall?2.8:1.8,.15);for(const x of [-1,1])for(const z of [-1.35,1.35])b.cyl('#263440',x,.48,z,.48,.48,.28,0,Math.PI/2,8);return new T.Mesh(b.geometry(),mat('#ffffff',{vertexColors:true}));}
 cliffWall(start,end,offset){const p=[],indices=[],steps=Math.ceil((end-start)/6);for(let i=0;i<=steps;i++){const f=this.track.sample(start+(end-start)*i/steps),v=f.p.clone().addScaledVector(f.right,offset);p.push(v.x,v.y-.1,v.z,v.x,-9,v.z);if(i<steps){const n=i*2;indices.push(n,n+1,n+2,n+1,n+3,n+2);}}const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setIndex(indices);g.computeVertexNormals();return g;}
 makeChunk(index){
  const group=new T.Group(),len=this.chunkLength,start=index*len,end=Math.min(this.track.length,start+len),w=this.track.theme.width/2;
  const mesh=(g,m)=>{const o=new T.Mesh(g,m);o.userData.ownedGeometry=true;o.receiveShadow=true;group.add(o);};
  const boundaries=[start,end,...this.track.zones.flatMap(z=>[z.start,z.end]),...this.track.gaps.flatMap(g=>[g.start,g.end])].filter(s=>s>=start&&s<=end).sort((a,b)=>a-b);
  for(let n=0;n<boundaries.length-1;n++){const a=boundaries[n],b=boundaries[n+1];if(b-a<.01||this.track.isGap((a+b)/2))continue;const zone=this.track.zone((a+b)/2);
   mesh(this.ribbon(a,b,-w,w,.04),this.surfaceMaterials[zone.surface]);mesh(this.ribbon(a,b,-w-1,-w,.07,true),this.materials.curb);mesh(this.ribbon(a,b,w,w+1,.07,true),this.materials.curb);
   if(zone.terrain==='bridge'){mesh(this.ribbon(a,b,-w-1,w+1,-.25),this.materials.cliff);}
   else if(zone.terrain==='cliff'||zone.terrain==='coast'){mesh(this.ribbon(a,b,-w-3,-w-1,-.1),this.materials.terrain);mesh(this.ribbon(a,b,w+1,55,-.1),this.materials.terrain);mesh(this.cliffWall(a,b,-w-3),this.materials.cliff);}
   else{mesh(this.ribbon(a,b,-58,-w-1,-.1),this.materials.terrain);mesh(this.ribbon(a,b,w+1,58,-.1),this.materials.terrain);}
  }
  const zone=this.track.zone((start+end)/2);
  const rails=[],dash=[],props=[[],[],[]];
  for(let s=start;s<end;s+=6){if(this.track.isGap(s))continue;const f=this.track.sample(s+3);for(const sign of [-1,1]){const p=f.p.clone().addScaledVector(f.right,sign*(w+1));p.y+=.45;rails.push({p,angle:f.angle,sz:6.2});}if(Math.floor(s/6)%2===0){const p=f.p.clone();p.y+=.065;dash.push({p,angle:f.angle});}}
  this.instances(this.geos.rail,this.materials.rail,rails,group);this.instances(this.geos.dash,this.materials.dash,dash,group);
  for(let j=0,s=start+8;s<end;s+=13,j++){const f=this.track.sample(s),hash=Math.sin(s*12.9898)*43758.5453,rand=hash-Math.floor(hash);for(const side of [-1,1]){if((zone.terrain==='cliff'||zone.terrain==='bridge')&&side<0)continue;const p=f.p.clone().addScaledVector(f.right,side*(w+8+rand*24));p.y-=.1;const size=.65+rand*.8;props[j%3].push({p,angle:rand*6.28,sx:size,sy:size,sz:size});}}
  group.userData.propMeshes=[];
  zone.props.forEach((type,i)=>{const cache=this.propCache.get(type),m=this.instances(cache.near,this.materials.props,props[i],group);m.userData.type=type;group.userData.propMeshes.push(m);});
  if(zone.terrain==='tunnel'){for(let s=start+10;s<end;s+=28){const f=this.track.sample(s);const arch=new T.Mesh(this.propCache.get('arch')?.near||this.propCache.values().next().value.near,this.materials.props);arch.scale.set((w+3)/3.5,1.2,1.2);arch.position.copy(f.p);arch.rotation.y=f.angle;group.add(arch);}}
  if(zone.terrain==='bridge'){const supports=[];for(let s=start;s<end;s+=22){const f=this.track.sample(s);for(const sign of [-1,1]){const p=f.p.clone().addScaledVector(f.right,sign*w);const h=Math.max(4,p.y+8);p.y-=h/2;supports.push({p,angle:f.angle,sx:1.2,sy:h/.65,sz:1.2});}}this.instances(this.geos.rail,this.materials.cliff,supports,group);}
  for(const [kind,list] of [['pad',this.track.pads],['ramp',this.track.jumps]]){const items=list.filter(p=>p.s>=start&&p.s<end).map(p=>{const f=this.track.sample(p.s);return {p:f.p.clone().addScaledVector(f.right,p.lane||0).add(new T.Vector3(0,kind==='ramp'?.19:.09,0)),angle:f.angle,rx:kind==='ramp'?-.07:0};});if(items.length)this.instances(this.geos[kind],this.materials[kind],items,group);}
  const stars=this.track.stars.map((p,i)=>({...p,index:i})).filter(p=>p.s>=start&&p.s<end);if(stars.length){group.userData.stars=stars;group.userData.starMesh=this.instances(this.geos.star,this.materials.star,stars.map(p=>{const f=this.track.sample(p.s);return{p:f.p.clone().addScaledVector(f.right,p.lane).add(new T.Vector3(0,1.3,0))};}),group);}
  if(index===0){const f=this.track.sample(4);const arch=new T.Group();const material=this.materials.rail;for(const x of [-w,w]){const p=new T.Mesh(new T.BoxGeometry(.45,7,.45),material);p.position.set(x,3.5,0);p.userData.ownedGeometry=true;arch.add(p);}const top=new T.Mesh(new T.BoxGeometry(w*2+.5,1.3,.5),this.materials.dash);top.position.y=7;top.userData.ownedGeometry=true;arch.add(top);for(let x=-w;x<w;x+=1)for(let y=0;y<2;y++)if((Math.floor(x+w)+y)%2===0){const p=new T.Mesh(new T.BoxGeometry(1,.6,.03),this.materials.road);p.position.set(x+.5,6.7+y*.6,-.27);p.userData.ownedGeometry=true;arch.add(p);}arch.position.copy(f.p);arch.rotation.y=f.angle;group.add(arch);}
  this.root.add(group);this.chunks.set(index,group);return group;
 }
 stream(s,immediate=false){
  const count=Math.ceil(this.track.length/125);this.chunkLength=this.track.length/count;const current=Math.floor(mod(s,this.track.length)/this.chunkLength),wanted=new Set();for(let i=-2;i<=5;i++)wanted.add(mod(current+i,count));
  for(const [i,g] of this.chunks)if(!wanted.has(i)){this.root.remove(g);g.traverse(o=>{if(o.userData.ownedGeometry)o.geometry.dispose();if(o.isInstancedMesh)o.dispose();});this.chunks.delete(i);}
  // Build the immediate road first; subsequent updates add at most one chunk per frame.
  let added=0;for(const offset of [0,1,2,-1,3,-2,4,5]){const i=mod(current+offset,count);if(!this.chunks.has(i)&&(immediate||added<1)){this.makeChunk(i);added++;}}
  for(const [i,g] of this.chunks){const delta=mod(i-current+count/2,count)-count/2;for(const mesh of g.userData.propMeshes){const cache=this.propCache.get(mesh.userData.type);mesh.geometry=delta>1||delta<0?cache.far:cache.near;}g.visible=delta>=-2&&delta<=5;}
 }
 makeParticles(){this.particlePositions=new Float32Array(80*3);this.particleLife=new Float32Array(80);this.particleVelocity=new Float32Array(80*3);this.particleIndex=0;const geo=new T.BufferGeometry();geo.setAttribute('position',new T.BufferAttribute(this.particlePositions,3));const material=new T.PointsMaterial({color:'#b2f7ff',size:.22,transparent:true,opacity:.8,depthWrite:false});this.particles=new T.Points(geo,material);this.particles.frustumCulled=false;this.root.add(this.particles);this.garageObjects.push(this.particles);}
 placeCar(car,s,lateral,jump,heading){const f=this.track.sample(s,this.frame);car.position.copy(f.p).addScaledVector(f.right,lateral);car.position.y+=.12+jump;car.rotation.set(-Math.asin(f.t.y),f.angle+heading,-heading*.3);}
 update(race,dt,time,reduced=false){
  if(this.mode==='garage'){if(this.player)this.player.rotation.y=Math.sin(time*.25)*.15+.32;return;}
  this.stream(race.s);this.placeCar(this.player,race.s,race.lateral,race.jump,race.heading);if(race.spinning&&race.jump>0){const t=Math.min(1,(race.airTime-race.spinStart)/Math.max(.2,race.jumpDuration-race.spinStart-.12));this.player.rotation.y+=t*t*(3-2*t)*Math.PI*2;}
  this.player.userData.wheels.forEach(w=>w.rotation.x-=race.speed*dt*1.4);this.player.userData.flames.forEach(f=>{f.visible=race.boosting;f.scale.y=1+Math.sin(time*35)*.2;});
  this.buddies.forEach((car,i)=>{const ds=race.buddies[i]-race.s;car.visible=ds>-45&&ds<210;this.placeCar(car,race.buddies[i],Math.sin(i*2.1)*4,0,0);});
  const f=this.track.sample(race.s);this.cinema+=((!reduced&&race.jump>.4?1:0)-this.cinema)*(1-Math.exp(-dt*4));const back=(this.camera.aspect<.8?14:10.8)-this.cinema*4;
  this.camTarget.copy(f.p).addScaledVector(f.t,-back).addScaledVector(f.right,race.lateral*.45+this.cinema*6);this.camTarget.y+=5.1+race.jump*.55-this.cinema*1.4;
  this.camera.position.lerp(this.camTarget,1-Math.exp(-dt*7));const target=this.track.sample(race.s+19-this.cinema*15).p;target.y+=1.2+race.jump*this.cinema*.6;target.addScaledVector(f.right,race.lateral*.2);this.look.lerp(target,1-Math.exp(-dt*8));this.camera.lookAt(this.look);
  const fov=56+(race.boosting&&!reduced?9:0)-this.cinema*3;if(Math.abs(this.camera.fov-fov)>.05){this.camera.fov+=(fov-this.camera.fov)*dt*4;this.camera.updateProjectionMatrix();}
  this.sun.position.copy(f.p).add(new T.Vector3(-30,70,30));this.sun.target.position.copy(f.p);
  for(const group of this.chunks.values())if(group.userData.stars){const mesh=group.userData.starMesh;group.userData.stars.forEach((p,i)=>{const sf=this.track.sample(p.s);dummy.position.copy(sf.p).addScaledVector(sf.right,p.lane);dummy.position.y+=1.3+Math.sin(time*3+p.index)*.18;dummy.rotation.set(0,time*1.5,Math.PI/4);dummy.scale.setScalar(race.collected.has(p.index)?0:1);dummy.updateMatrix();mesh.setMatrixAt(i,dummy.matrix);});mesh.instanceMatrix.needsUpdate=true;}
  if(race.boosting&&!reduced){for(let n=0;n<2;n++){const i=this.particleIndex++%80,j=i*3,p=this.player.position;this.particlePositions[j]=p.x+(Math.random()-.5)*1.5;this.particlePositions[j+1]=p.y+.5;this.particlePositions[j+2]=p.z;this.particleLife[i]=.6;this.particleVelocity[j]=-f.t.x*8;this.particleVelocity[j+1]=.7;this.particleVelocity[j+2]=-f.t.z*8;}}
  for(let i=0;i<80;i++){const j=i*3;this.particleLife[i]-=dt;if(this.particleLife[i]>0)for(let k=0;k<3;k++)this.particlePositions[j+k]+=this.particleVelocity[j+k]*dt;else this.particlePositions[j+1]=-100;}
  this.particles.geometry.attributes.position.needsUpdate=true;
 }
 render(dt){
  if(this.ao&&this.post&&this.preset!=='eco')this.post.render();else this.renderer.render(this.scene,this.camera);
  const info=this.renderer.info;this.metrics={fps:Math.round(1/Math.max(.001,dt)),frameMs:+(dt*1000).toFixed(2),drawCalls:info.render.calls,triangles:info.render.triangles,chunks:this.chunks.size,pixelRatio:this.renderer.getPixelRatio(),geometries:info.memory.geometries,textures:info.memory.textures,ssao:!!(this.ao&&this.post&&this.preset!=='eco')};
  if(this.mode==='race'&&dt<.15){this.samples.push(dt*1000);if(this.samples.length>=180){const avg=this.samples.reduce((a,b)=>a+b,0)/this.samples.length;this.samples=[];if(this.preset==='auto'){let next=this.quality;if(avg>23)next=Math.max(.7,this.quality-.15);else if(avg<17)next=Math.min(1.3,this.quality+.05);if(next!==this.quality){this.quality=next;this.resize();}this.renderer.shadowMap.enabled=this.quality>.8;if(avg>30)this.ao=false;}}}
 }
 screenshotCar(def){this.garage(def,def.color);this.player.rotation.y=-.35;const size=this.renderer.getSize(new T.Vector2()),ratio=this.renderer.getPixelRatio();this.renderer.setPixelRatio(1);this.renderer.setSize(320,200,false);this.camera.aspect=1.6;this.camera.updateProjectionMatrix();this.renderer.render(this.scene,this.camera);const data=this.canvas.toDataURL('image/webp',.82);this.renderer.setPixelRatio(ratio);this.renderer.setSize(size.x,size.y,false);this.camera.aspect=size.x/size.y;this.camera.updateProjectionMatrix();return data;}
}
