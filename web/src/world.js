import { roadGameMarkers } from './road-game-props.js';
import * as T from 'three';
import { propGeometry } from './scenery.js';
import { scenicLandmarks, sceneryAnchor } from './scenery-placement.js';
import { TOUR_BY_ID } from './tour-expansion.js';
import { breakableModel, breakableMaterial } from './breakables.js';
import { makeCar,disposeObject } from './models.js';
import { rivalRoster } from './rivals.js';
import { mod } from './track.js';
import { CRUISE_SPEED, BOOST_SPEED, roadGap } from './sim.js';
import { applyDecal } from './decals.js';
import { WORLD_STYLE,projectUV,landmarkGeometry,skyGeometry,skyMaterial } from './environment.js';
import { momentGeometry } from './moments.js';
import { passageGeometry, passageMaterial } from './passage-mesh.js';
import { rewardStar } from './scenic-mesh.js';
import { terrainMesh } from './terrain.js';
import { launchMesh } from './launch-mesh.js';
import { flightHeight } from './jump-physics.js';
import { Atmosphere,LIGHTING } from './atmosphere.js';
import { makeContactFlash } from './contact-flash.js';
const dummy=new T.Object3D();
const nextFrame=()=>new Promise(resolve=>requestAnimationFrame(resolve));
const mat=(color,extra={})=>new T.MeshStandardMaterial({color,roughness:.85,...extra});
// Generated glow atlases can retain faint alpha at the cell edge. Feather the
// sprite boundary in the shader so a burst never reveals a rectangular card.
function softEffect(material){material.onBeforeCompile=shader=>{shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>','#include <map_fragment>\n float edge = min(min(vMapUv.x, 1.0-vMapUv.x), min(vMapUv.y, 1.0-vMapUv.y));\n diffuseColor.a = opacity * max(0.0, sampledDiffuseColor.a-0.1) / 0.9 * smoothstep(0.0, 0.14, edge);');};material.customProgramCacheKey=()=> 'soft-effect-edge-v1';return material;}
export class World {
 constructor(canvas){
  this.canvas=canvas;this.renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:false,powerPreference:'high-performance'});this.renderer.debug.checkShaderErrors=import.meta.env.DEV;this.renderer.outputColorSpace=T.SRGBColorSpace;this.renderer.toneMapping=T.NeutralToneMapping;this.renderer.toneMappingExposure=1.05;this.renderer.shadowMap.enabled=true;this.renderer.shadowMap.type=T.PCFSoftShadowMap;this.renderer.info.autoReset=false;const gl=this.renderer.getContext();this.canvasMSAA=gl.getContextAttributes().antialias;this.hdr=!!gl.getExtension('EXT_color_buffer_float');
  this.scene=new T.Scene();this.camera=new T.PerspectiveCamera(56,1,.2,1400);this.hemi=new T.HemisphereLight('#d9f1ff','#7b8068',1.65);this.scene.add(this.hemi);
  this.sun=new T.DirectionalLight('#fff2da',2.3);this.sun.position.set(-30,70,30);this.sun.castShadow=true;this.sun.shadow.mapSize.set(1024,1024);Object.assign(this.sun.shadow.camera,{left:-42,right:42,top:42,bottom:-42,near:1,far:180});this.sun.shadow.bias=-.0003;this.sun.shadow.normalBias=.04;this.scene.add(this.sun,this.sun.target);
  this.root=new T.Group();this.scene.add(this.root);this.chunks=new Map();this.propCache=new Map();this.quality=1.15;this.preset='auto';this.mode='garage';this.samples=[];this.metrics={fps:0,frameMs:0,drawCalls:0,triangles:0,chunks:0,pixelRatio:1};this.frame={p:new T.Vector3(),t:new T.Vector3(),right:new T.Vector3()};this.cameraFrame={p:new T.Vector3(),t:new T.Vector3(),right:new T.Vector3()};this.lookFrame={p:new T.Vector3(),t:new T.Vector3(),right:new T.Vector3()};this.effectFrame={p:new T.Vector3(),t:new T.Vector3(),right:new T.Vector3()};this.trailVertices=Array.from({length:4},()=>new T.Vector3());this.look=new T.Vector3();this.camTarget=new T.Vector3();this.lastChunk=-1;this.post=null;this.ao=false;this.cinema=0;this.decal=0;this.photoTime=0;this.paused=false;this.pauseRendered=false;this.effectsBudget=true;this.sunOffset=new T.Vector3(-48,65,25);this.focusPoint=new T.Vector3();
  this.chaseAnchor=new T.Vector3();this.cameraTravel=new T.Vector3();
  this.textureCache=new Map();this.textureLoads=new Set();this.garageTexture=new T.TextureLoader().load('./art/garage.webp',()=>{this.pickerDrawn=false;});this.garageTexture.colorSpace=T.SRGBColorSpace;
  this.resize();
 }
 texture(path){
  if(this.textureCache.has(path))return this.textureCache.get(path);
  let resolve;
  const ready=new Promise(done=>{resolve=done;});
  this.textureLoads.add(ready);
  const loaded=()=>{this.textureLoads.delete(ready);this.pickerDrawn=false;resolve();};
  const texture=new T.TextureLoader().load(path,loaded,undefined,loaded);
  texture.colorSpace=T.SRGBColorSpace;texture.wrapS=texture.wrapT=T.RepeatWrapping;
  texture.anisotropy=Math.min(4,this.renderer.capabilities.getMaxAnisotropy());
  this.textureCache.set(path,texture);return texture;
 }
 resize(){this.pauseRendered=false;const w=this.canvas.clientWidth||innerWidth,h=this.canvas.clientHeight||innerHeight;this.renderer.setPixelRatio(Math.min(devicePixelRatio||1,this.quality));this.renderer.setSize(w,h,false);this.camera.aspect=w/h;this.camera.updateProjectionMatrix();if(this.mode==='garage'&&this.garageStage)this.frameGarage();if(this.garageTexture){const ratio=w/h,asset=16/9;this.garageTexture.repeat.set(Math.min(1,ratio/asset),Math.min(1,asset/ratio));this.garageTexture.offset.set((1-this.garageTexture.repeat.x)/2,(1-this.garageTexture.repeat.y)/2);}if(this.post){this.post.setPixelRatio(this.renderer.getPixelRatio());this.post.setSize(w,h);}}
 setQuality(preset){this.preset=preset;this.autoShade=true;this.quality={eco:.85,auto:1.15,high:1.5}[preset]||1.15;this.effectsBudget=true;this.renderer.shadowMap.enabled=preset!=='eco';this.resize();if(preset!=='eco')this.ensurePresentation().catch(()=>{this.effectsBudget=false;});}
 async ensurePresentation(){if(this.post||!this.hdr)return;if(!this.postLoading)this.postLoading=import('./presentation.js').then(({createPresentation})=>{const p=createPresentation(this.renderer,this.scene,this.camera);this.post=p.post;this.sceneTarget=p.sceneTarget;this.ssao=p.ao;this.bloom=p.bloom;this.focus=p.focus;this.postSamples=p.samples;this.resize();}).finally(()=>{this.postLoading=null;});return this.postLoading;}
 async setAO(enabled){this.ao=enabled;this.pauseRendered=false;if(enabled)await this.ensurePresentation();}
 snapshot(){this.photoTime=.72;}
 setPaused(value){this.paused=value;this.pauseRendered=false;}
 clear(){
  this.photoTime=0;this.inPhoto=false;this.paused=false;this.pauseRendered=false;this.atmosphere=null;this.roadMarkers=null;
  this.root.clear();
  // Three polls shader programs asynchronously. A canceled launch detaches
  // its scene immediately but lets that poll finish before freeing its assets.
  const {chunks,player,buddies,garageObjects,propCache,sharedGeometries,sharedMaterials}=this;
  const release=()=>{
   chunks.forEach(c=>c.traverse(o=>{if(o.userData.ownedGeometry)o.geometry.dispose();if(o.isInstancedMesh)o.dispose();}));
   if(player)disposeObject(player);
   buddies?.forEach(car=>car.material.dispose());
   garageObjects?.forEach(disposeObject);
   propCache.forEach(x=>{x.near.dispose();x.far.dispose();});
   sharedGeometries?.forEach(g=>g.dispose());
   sharedMaterials?.forEach(m=>m.dispose());
  };
  if(this.pendingCompile)this.pendingCompile.then(release,release);else release();
  this.chunks=new Map();this.player=null;this.buddies=[];
  this.breakables?.clear();this.debrisPool=[];
  this.garageObjects=[];this.propCache=new Map();this.sharedGeometries=[];this.sharedMaterials=[];this.lastChunk=-1;
 }
 preparePodium(){
  if(this.podiumTexture)return;
  this.podiumTexture=new T.TextureLoader().load('./art/podium.webp',texture=>{
   if(this.mode==='garage'&&this.garageStage==='podium')this.scene.background=texture;
  });
  this.podiumTexture.colorSpace=T.SRGBColorSpace;
 }
 garage(def,paint,stage='home'){this.clear();this.mode='garage';this.garageStage=stage;
  if(stage==='podium'){
   this.preparePodium();
   this.scene.background=this.podiumTexture.image?this.podiumTexture:new T.Color('#18437a');
  }else this.scene.background=this.garageTexture;this.scene.fog=null;this.hemi.color.set('#d9f1ff');this.hemi.groundColor.set('#697d8b');this.hemi.intensity=1.1;this.sun.color.set('#fff2da');this.sun.intensity=2.8;this.renderer.toneMappingExposure=1.05;this.sun.position.set(-10,18,14);this.sun.target.position.set(0,0,0);
  const ground=new T.Mesh(new T.PlaneGeometry(150,150),new T.ShadowMaterial({opacity:.2}));ground.rotation.x=-Math.PI/2;ground.position.y=-.12;ground.receiveShadow=true;this.root.add(ground);
  const podium=new T.Mesh(new T.CylinderGeometry(3.1,3.25,.22,64),mat('#ffffff',{map:this.texture('./art/materials/prop-13.webp')}));podium.receiveShadow=true;podium.position.y=-.03;this.root.add(podium);const ring=new T.Mesh(new T.TorusGeometry(3.15,.055,8,64),mat('#ffe6a0',{emissive:'#e4b84d',emissiveIntensity:.25}));ring.rotation.x=Math.PI/2;ring.position.y=.1;this.root.add(ring);this.garageObjects=[ground,podium,ring];
  if(stage==='podium'){
   podium.visible=false;ring.visible=false;ground.material.opacity=.22;
   if(!this.podiumShade){
    const pixels=document.createElement('canvas'); pixels.width=pixels.height=64;
    const ctx=pixels.getContext('2d'), fade=ctx.createRadialGradient(32,32,5,32,32,32);
    fade.addColorStop(0,'rgba(9,31,47,.65)');fade.addColorStop(.58,'rgba(9,31,47,.38)');fade.addColorStop(1,'rgba(9,31,47,0)');
    ctx.fillStyle=fade;ctx.fillRect(0,0,64,64);
    this.podiumShade=new T.CanvasTexture(pixels);this.podiumShade.colorSpace=T.SRGBColorSpace;
   }
   const shade=new T.Mesh(new T.PlaneGeometry(3.8,5.9),new T.MeshBasicMaterial({map:this.podiumShade,transparent:true,depthWrite:false}));
   shade.rotation.set(-Math.PI/2,0,-.48);shade.position.y=.01;this.root.add(shade);this.garageObjects.push(shade);
  }
  this.player=makeCar(def,paint);this.pickerDecal=applyDecal(this.player,this.decal);this.root.add(this.player);this.frameGarage();
 }
 frameGarage(){
  this.pickerDrawn=false;
  const aspect=this.camera.aspect, podium=this.garageStage==='podium', close=this.garageStage==='picker'||podium;
  const baseFov=close?35:56;
  this.camera.fov=Math.max(baseFov,2*Math.atan(Math.tan(baseFov*Math.PI/360)*.98/aspect)*180/Math.PI);
  this.camera.position.set(5.5,close?2.75:3.2,7.4);
  this.camera.lookAt(0,podium?.72:close?.55:.9,0);
  this.camera.updateProjectionMatrix();
  if(podium&&this.podiumTexture){
   const tex=this.podiumTexture;
   tex.repeat.set(Math.min(1,aspect/(16/9)),Math.min(1,(16/9)/aspect));
   tex.offset.set((1-tex.repeat.x)/2,(1-tex.repeat.y)/2);
   // The platform is painted at 64% of the source image height. Align the
   // model's ground contact with that surface after the backdrop is cropped.
   const surface=.5+.14/tex.repeat.y;
   this.camera.updateMatrixWorld();
   const projectedGround=new T.Vector3(0,0,0).project(this.camera);
   this.camera.projectionMatrix.elements[9]+=projectedGround.y-(1-2*surface);
   this.camera.projectionMatrixInverse.copy(this.camera.projectionMatrix).invert();
  }
 }
 *createShared(){
  const th=this.track.theme;
  this.materials={road:mat('#ffffff'),terrain:mat(th.ground),curb:mat('#ffffff',{vertexColors:true}),rail:mat(th.night?th.accent:'#f2eddd',{emissive:th.night?th.accent:'#000000',emissiveIntensity:.4}),props:mat('#ffffff',{vertexColors:true}),dash:mat('#f6efd9'),pad:mat('#63eeef',{emissive:'#37c5e5',emissiveIntensity:1.5}),rampPaint:new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide}),star:mat('#ffd65b',{emissive:'#ffce57',emissiveIntensity:.5})};
  this.geos={rail:new T.BoxGeometry(.34,.65,1),dash:new T.BoxGeometry(.17,.025,3.2),pad:new T.BoxGeometry(5,.06,6),star:rewardStar()};
  this.geos.pad.dispose();this.geos.pad=new T.PlaneGeometry(5.8,9);this.geos.pad.rotateX(-Math.PI/2);this.geos.pad.rotateY(Math.PI);this.materials.pad.dispose();this.materials.pad=new T.MeshBasicMaterial({map:this.texture(`./art/materials/${th.id}-boost.webp`),transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2});
  this.surfaceMaterials={lane:this.materials.road,wood:mat('#bf966b'),dirt:mat('#b89e71'),stone:mat('#a0a4aa'),ice:mat('#91c6df'),pink:mat('#d992bf'),neon:mat('#505177',{emissive:'#25234f',emissiveIntensity:.25})};this.materials.cliff=mat(th.id==='beach'?'#cfbb98':th.ground,{side:T.DoubleSide});this.sharedMaterials=[...Object.values(this.materials),...Object.values(this.surfaceMaterials)];this.sharedGeometries=Object.values(this.geos);
  const trackMap=this.texture(`./art/materials/${th.id}-road.webp`),terrainMap=this.texture(`./art/materials/${th.id}-terrain.webp`),architecture=this.texture(`./art/materials/${th.id}-architecture.webp`);
  this.materials.road.color.set('#ffffff');this.materials.road.map=trackMap;this.materials.terrain.color.set('#ffffff');this.materials.terrain.map=terrainMap;this.materials.cliff.color.set('#ffffff');this.materials.cliff.map=this.texture(['beach','pirate'].includes(th.id)?'./art/materials/coastal-cliff.webp':['canyon','sunset'].includes(th.id)?'./art/materials/canyon-cliff.webp':['snow','moon','meadow','autumn'].includes(th.id)?`./art/materials/${th.id}-terrain.webp`:['jungle','dino'].includes(th.id)?'./art/materials/prop-10.webp':`./art/materials/${th.id}-architecture.webp`);
  this.facadeMaterial=mat('#ffffff',{map:architecture});this.facadeGeometry=new T.BoxGeometry(4.05,4.05,4.05);this.sharedMaterials.push(this.facadeMaterial);this.sharedGeometries.push(this.facadeGeometry);
  for(const [key,m] of Object.entries(this.surfaceMaterials)){if(key==='lane')continue;m.map=key==='wood'?this.texture('./art/materials/prop-14.webp'):trackMap;m.color.set('#ffffff');}
  // Bounded cache: keep the active world's painted maps plus shared prop maps.
  for(const [path,t] of this.textureCache)if(!path.includes('prop-')&&!path.includes(`/${th.id}-`)&&!path.includes('-cliff.webp')){t.dispose();this.textureCache.delete(path);}
  const types=new Set([...th.props,...this.track.zones.flatMap(z=>z.props)]);
  if(this.track.zones.some(zone=>zone.terrain==='tunnel'))types.add('arch');
  if(this.track.guests.length)types.add('alien');
  if(['meadow','beach','city','sunset','toy'].includes(th.id)){types.add('cone');types.add('tire');}
  this.propMaterials={};
  const propTiles={palm:1,'palm-trunk':0,planet:4,mesa:3,rock:10,iceberg:11,volcano:15};
  const materialTypes=new Set(types);
  if(types.has('palm'))materialTypes.add('palm-trunk');
  for(const type of materialTypes){
   const tile=propTiles[type];
   if(tile===undefined&&!['tree','autumn','pine','ship'].includes(type))continue;
   let map=null;
   if(type==='mesa'||type==='rock')map=this.materials.cliff.map;
   else if(type==='iceberg'&&['snow','ice'].includes(th.id))map=this.texture('./art/materials/ice-architecture.webp');
   else if(tile!==undefined)map=this.texture(`./art/materials/prop-${tile}.webp`);
   const material=mat('#ffffff',{vertexColors:true,side:T.DoubleSide,map});
   this.propMaterials[type]=material;
   this.sharedMaterials.push(material);
  }
  for(const type of types){
   if(type==='palm'){
    this.propCache.set('palm',{near:projectUV(propGeometry(type,false,'leaves'),6),far:projectUV(propGeometry(type,true,'leaves'),6)});
    this.propCache.set('palm-trunk',{near:projectUV(propGeometry(type,false,'trunk'),3),far:projectUV(propGeometry(type,true,'trunk'),3)});
   }else{
    const near=propGeometry(type,false),far=propGeometry(type,true);
    if(!['planet','mesa','rock'].includes(type)){projectUV(near,8);projectUV(far,8);}
    this.propCache.set(type,{near,far});
   }
   yield;
  }
  this.materials.breakable=breakableMaterial(!!this.lighting.glow);
  this.sharedMaterials.push(this.materials.breakable);
  this.breakables=new Map();
  for(const kind of new Set(this.track.obstacles.map(obstacle=>obstacle.kind))){
    const model=breakableModel(kind);
    this.breakables.set(kind,model);
    this.sharedGeometries.push(model.intact,...model.fragments.map(part=>part.geometry));
    yield;
  }
  this.momentCache=new Map();
  for(const m of this.track.moments){
   if(this.momentCache.has(m.kind))continue;
   const geometry=momentGeometry(m.kind,th.width,th.water?Math.max(2,this.track.sample(m.s).p.y):0,this.track.zone(m.s).terrain);
   this.momentCache.set(m.kind,geometry);this.sharedGeometries.push(geometry);
   yield;
  }
  if(this.lighting.glow){
   const color=new T.Color(this.lighting.glow);this.materials.glow=new T.MeshBasicMaterial({color:color.clone().multiplyScalar(3.2)});
   this.materials.halo=new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,uniforms:{color:{value:color}},vertexShader:'varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'uniform vec3 color;varying vec2 vUv;void main(){float x=abs(vUv.x-.5)*2.;float a=pow(max(0.,1.-x),2.)*smoothstep(0.,.16,vUv.y)*smoothstep(0.,.16,1.-vUv.y);gl_FragColor=vec4(color,a*.25);}' });
   this.geos.light=new T.BoxGeometry(.1,.045,6);this.geos.halo=new T.PlaneGeometry(1.8,8);this.geos.halo.rotateX(-Math.PI/2);this.geos.beacon=new T.TorusGeometry(1.25,.085,6,24);
   this.sharedMaterials.push(this.materials.glow,this.materials.halo);this.sharedGeometries.push(this.geos.light,this.geos.halo,this.geos.beacon);
   this.materials.pad.color.setScalar(2.1);
   this.materials.props.onBeforeCompile=shader=>{shader.fragmentShader=shader.fragmentShader.replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\n float windowGlow=step(vColor.r,.35)*step(.45,vColor.g)*step(.5,vColor.b);totalEmissiveRadiance+=vColor*windowGlow*2.1;');};
  }
  this.momentMaterials=new Map();for(const m of this.track.moments){let map=null;if(['rockarch','spires','basalt','lava','icearch','geode','crystals','crater','waterfall','frozenfalls'].includes(m.kind))map=this.materials.cliff.map;else if(['planets','saturn'].includes(m.kind))map=this.texture('./art/materials/prop-4.webp');const material=map?mat('#ffffff',{vertexColors:true,map,side:T.DoubleSide}):this.materials.props;this.momentMaterials.set(m.kind,material);if(map)this.sharedMaterials.push(material);}

 }
 *buildRace(track,def,paint){this.clear();this.samples=[];this.sampleTime=0;this.goodTime=0;this.mode='race';this.camera.fov=56;this.camera.updateProjectionMatrix();this.cinema=0;this.track=track;const th=track.theme,style={...WORLD_STYLE[th.id],...LIGHTING[th.id]};this.lighting=LIGHTING[th.id];this.scene.background=new T.Color(style.horizon);this.scene.fog=new T.Fog(style.horizon,220,720);this.hemi.color.set(style.sky);this.hemi.groundColor.set(style.ground);this.hemi.intensity=style.fill;this.sun.color.set(style.sun);this.sun.intensity=style.power;this.sunOffset.fromArray(style.direction);yield* this.createShared();
  const water=th.water||th.id==='volcano';const floorMap=water?this.texture(`./art/materials/prop-${th.id==='volcano'?15:2}.webp`):this.texture(`./art/materials/${th.id}-terrain.webp`);const floorG=new T.PlaneGeometry(12000,12000);floorG.attributes.uv.array.forEach((v,i,a)=>a[i]=v*400);const floor=new T.Mesh(floorG,mat('#ffffff',{map:floorMap}));floor.rotation.x=-Math.PI/2;floor.position.y=-9;this.root.add(floor);this.garageObjects=[floor];this.roadMarkers=roadGameMarkers(track);this.root.add(this.roadMarkers.group);this.garageObjects.push(this.roadMarkers.group);this.waterMap=water?floorMap:null;
  if(th.water)floor.position.y=0;
  if(th.water)floor.material.onBeforeCompile=shader=>{shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>','#include <map_fragment>\n diffuseColor.rgb = mix(vec3(0.025,0.38,0.48), diffuseColor.rgb, 0.42);');};
  this.sky=new T.Mesh(skyGeometry(),skyMaterial(style));this.sky.userData.sky=true;this.sky.renderOrder=-4;this.root.add(this.sky);this.garageObjects.push(this.sky);
  floor.visible=!['station','galaxy','rainbow'].includes(th.assetFamily||th.id);this.atmosphere=new Atmosphere(th.id,path=>this.texture(path));this.root.add(this.atmosphere);this.garageObjects.push(this.atmosphere);
  // Large authored silhouettes establish each world's identity, in four locations.
  const lg=landmarkGeometry(th.id),lm=mat('#ffffff',{vertexColors:true,map:['canyon','volcano','ice','crystal'].includes(th.id)?this.materials.cliff.map:th.id==='galaxy'?this.texture('./art/materials/prop-4.webp'):null});const expansion=TOUR_BY_ID[th.id];const landmarks=expansion?scenicLandmarks(track,expansion.model):[];if(!expansion)for(let i=0;i<(th.id==='beach'?2:4);i++){const f=track.sample(track.length*(.08+i*(th.id==='beach'?.5:.24))),p=f.p.clone().addScaledVector(f.right,35+(i%2)*20);landmarks.push({p,angle:f.angle+Math.PI,sy:1+(i%2)*.3});}const big=this.instances(lg,lm,landmarks,this.root);big.castShadow=true;this.garageObjects.push(big);
  yield;
  this.player=makeCar(def,paint);applyDecal(this.player,this.decal);this.root.add(this.player);
  // A small diffuse bounce from the luminous track keeps the driver's paint
  // readable inside night passages without introducing another realtime light.
  const roadBounce=th.night?.26:0;
  if(th.night)this.player.traverse(mesh=>{
   if(mesh.material?.isMeshStandardMaterial)mesh.material.onBeforeCompile=shader=>{
    shader.uniforms.roadBounce={value:roadBounce};
    shader.fragmentShader='uniform float roadBounce;\n'+shader.fragmentShader.replace('#include <emissivemap_fragment>',
     '#include <emissivemap_fragment>\n totalEmissiveRadiance+=diffuseColor.rgb*vec3(.85,1.,1.24)*roadBounce;');
   };
  });
  this.buddies=rivalRoster(def,th.index).map(spec=>{
    const levels=['near','mid','far'].map(tier=>this.rivalGeometry.get(spec.id+'_'+tier));
    const material=mat('#ffffff',{vertexColors:true,side:T.DoubleSide});
    const opacity={value:1},boost={value:0};
    // Opaque screen-door fade near the camera avoids sorting seven translucent cars.
    material.onBeforeCompile=shader=>{
      shader.uniforms.rivalOpacity=opacity;shader.uniforms.rivalBoost=boost;shader.uniforms.roadBounce={value:roadBounce};
      shader.vertexShader='varying float rearLamp;\n'+shader.vertexShader.replace('#include <begin_vertex>',
        '#include <begin_vertex>\n rearLamp=smoothstep(1.4,2.0,-position.z)*(1.-smoothstep(.8,1.4,position.y))*smoothstep(.3,.6,abs(position.x));');
      shader.fragmentShader='varying float rearLamp;uniform float rivalBoost,rivalOpacity,roadBounce;\n'+shader.fragmentShader.replace('#include <emissivemap_fragment>',
        '#include <emissivemap_fragment>\n totalEmissiveRadiance+=diffuseColor.rgb*vec3(.85,1.,1.24)*roadBounce+vec3(.18,1.65,1.8)*rearLamp*rivalBoost;').replace('#include <alphatest_fragment>',
        '#include <alphatest_fragment>\n if(rivalOpacity<.999 && fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))>rivalOpacity)discard;');
    };
    const car=new T.Mesh(levels[1],material);
    car.userData={levels,opacity,boost,spec};
    car.receiveShadow=true;car.scale.setScalar(.96);this.root.add(car);return car;
  });
  yield;
  this.makeParticles();
  do{this.stream(0);yield;}while(this.chunks.size<8);
  this.placeCar(this.player,0,0,0,0);const f=track.sample(0);this.chaseAnchor.copy(f.p);this.camera.position.copy(f.p).addScaledVector(f.t,-11);this.camera.position.y+=6;this.look.copy(f.p).addScaledVector(f.t,12);this.camera.lookAt(this.look);
 }
 race(track,def,paint){
  // Context restoration can rebuild synchronously for an already running race.
  for(const _step of this.buildRace(track,def,paint)){}
 }
 async prepareRace(track,def,paint,race,reduced,isCurrent) {
  let slice=performance.now();
  for(const _step of this.buildRace(track,def,paint)){
   if(performance.now()-slice<6)continue;
   await nextFrame();
   if(!isCurrent())return false;
   slice=performance.now();
  }
  await Promise.all(this.textureLoads);
  if(!isCurrent())return false;
  // Render the actual starting pack with its final LODs while the loading
  // screen is visible. This also primes shadows, depth AO, bloom and MSAA.
  this.update(race,0,0,reduced);
  if(this.preset!=='eco')await this.ensurePresentation();
  if(!isCurrent())return false;
  const target=this.post&&this.preset!=='eco'&&this.effectsBudget?this.sceneTarget:null;
  this.renderer.setRenderTarget(target);
  let compiling;
  try{compiling=this.renderer.compileAsync(this.scene,this.camera);this.pendingCompile=compiling;}
  finally{this.renderer.setRenderTarget(null);}
  const completed=()=>{if(this.pendingCompile===compiling)this.pendingCompile=null;};
  compiling.then(completed,completed);
  // Upload scene textures in short slices while the driver links programs.
  // A texture may also live in a custom sky or particle shader uniform.
  const textures=new Set();
  this.root.traverse(object=>{
   const material=object.material;
   if(material?.map)textures.add(material.map);
   for(const u of Object.values(material?.uniforms||{}))if(u.value?.isTexture)textures.add(u.value);
  });
  slice=performance.now();
  for(const texture of textures){
   if(texture.image)this.renderer.initTexture(texture);
   if(performance.now()-slice<5)continue;
   await nextFrame();
   if(!isCurrent())return false;
   slice=performance.now();
  }
  await compiling;
  if(!isCurrent())return false;
  await nextFrame();
  if(!isCurrent())return false;
  this.render(0);
  const gl=this.renderer.getContext();
  const fence=gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE,0);
  gl.flush();
  try{
   // Poll the GPU on future frames. The loading screen stays interactive
   // while WebGL finishes texture uploads and the first complete scene.
   do {
    await nextFrame();
    if(!isCurrent())return false;
    if(gl.isContextLost())throw new Error('Graphics context lost during race setup');
   } while(fence&&gl.clientWaitSync(fence,0,0)===gl.TIMEOUT_EXPIRED);
  }finally{if(fence)gl.deleteSync(fence);}
  return true;
 }
 ribbon(start,end,left,right,height,color=false){
  const pos=[],colors=[],norm=[],uv=[],n=Math.max(2,Math.ceil((end-start)/5));
  for(let i=0;i<n;i++){const f1=this.track.sample(start+(end-start)*i/n),f2=this.track.sample(start+(end-start)*(i+1)/n);const a=f1.p.clone().addScaledVector(f1.right,left),b=f1.p.clone().addScaledVector(f1.right,right),c=f2.p.clone().addScaledVector(f2.right,left),d=f2.p.clone().addScaledVector(f2.right,right);const col=new T.Color((Math.floor((start+i*(end-start)/n)/6)%2)?'#faf6e9':this.track.theme.accent);for(const p of [a,c,b,b,c,d]){pos.push(p.x,p.y+height,p.z);norm.push(0,1,0);if(color)colors.push(col.r,col.g,col.b);}}
  for(let i=0;i<n;i++){const a=(start+(end-start)*i/n)/9,b=(start+(end-start)*(i+1)/n)/9;uv.push(left/9,a,left/9,b,right/9,a,right/9,a,left/9,b,right/9,b);}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('normal',new T.Float32BufferAttribute(norm,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));if(color)g.setAttribute('color',new T.Float32BufferAttribute(colors,3));g.computeBoundingSphere();return g;
 }
 landscape(start,end,left,right){return terrainMesh(this.track,start,end,left,right);}
 instances(geo,material,items,group){const m=new T.InstancedMesh(geo,material,items.length);items.forEach((v,i)=>{dummy.position.copy(v.p);dummy.rotation.set(v.rx||0,v.angle||0,v.rz||0);dummy.scale.set(v.sx||1,v.sy||1,v.sz||1);dummy.updateMatrix();m.setMatrixAt(i,dummy.matrix);});m.computeBoundingSphere();m.receiveShadow=!material.isMeshBasicMaterial;m.userData.fullCount=items.length;group.add(m);return m;}
 updateRivals(race){
  let nearest=-1,second=-1,firstGap=Infinity,secondGap=Infinity;
  for(let i=0;i<this.buddies.length;i++){
    const car=this.buddies[i],s=race.buddies[i],ds=roadGap(race.s,s,this.track.length);
    car.visible=ds> -14&&ds<200;
    if(!car.visible)continue;
    const lane=race.buddyLanes[i]+race.buddyOffsets[i];
    let hop=0;
    const lapDistance=mod(s,this.track.length);
    for(const ramp of this.track.jumps){
      const t=(lapDistance-ramp.s)/Math.max(1,race.buddySpeeds[i]);
      if(t>=0&&t<4&&Math.abs(lane)<=ramp.halfWidth)hop=Math.max(hop,flightHeight(ramp,this.track.theme.gravity,t));
    }
    if(race.buddySlow[i]>0)hop+=Math.sin(race.buddySlow[i]/.65*Math.PI)*.24;
    this.placeCar(car,s,lane,hop,0);
    car.rotation.z-=race.buddyImpulses[i]*.035;
    const gap=car.position.distanceTo(this.camera.position);
    const behind=this.photoTime>0?1:Math.max(T.MathUtils.smoothstep(ds,-5,-.4),T.MathUtils.smoothstep(Math.abs(lane-race.lateral),1.4,3.8));
    const opacity=Math.min(behind,T.MathUtils.smoothstep(gap,2.9,5.0));
    car.userData.opacity.value=opacity;car.visible=opacity>.025;
    car.userData.boost.value=Math.min(1,race.buddyBoostTime[i]*4);
    if(!car.visible)continue;
    car.geometry=car.userData.levels[gap<65?1:2];
    car.castShadow=false;
    if(gap>36)continue;
    if(gap<firstGap){second=nearest;secondGap=firstGap;nearest=i;firstGap=gap;}
    else if(gap<secondGap){second=i;secondGap=gap;}
  }
  for(const index of [nearest,second])if(index>=0){
    const car=this.buddies[index];car.geometry=car.userData.levels[0];car.castShadow=car.userData.opacity.value>.99;
  }
 }
 async prepareRivals(){
  if(this.rivalGeometry)return;
  if(!this.rivalLoading)this.rivalLoading=import('three/addons/loaders/GLTFLoader.js').then(async({GLTFLoader})=>{
    const asset=await new GLTFLoader().loadAsync('./cars/rivals.glb');
    const geometry=new Map(),materials=new Set();
    asset.scene.traverse(mesh=>{if(mesh.isMesh){geometry.set(mesh.name,mesh.geometry);materials.add(mesh.material);}});
    materials.forEach(material=>material.dispose());
    this.rivalGeometry=geometry;
  }).finally(()=>{this.rivalLoading=null;});
  await this.rivalLoading;
 }
 cliffWall(start,end,offset){const p=[],uv=[],indices=[],steps=Math.ceil((end-start)/6),rows=5;for(let i=0;i<=steps;i++){const s=start+(end-start)*i/steps,f=this.track.sample(s);for(let j=0;j<=rows;j++){const t=j/rows,v=f.p.clone().addScaledVector(f.right,offset-Math.sin(t*Math.PI)*3-Math.sin(s*.23)*t*2);p.push(v.x,f.p.y*(1-t)-9*t,v.z);uv.push(s/19,t*(f.p.y+9)/19);if(i<steps&&j<rows){const n=i*(rows+1)+j;indices.push(n,n+1,n+rows+1,n+1,n+rows+2,n+rows+1);}}}const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(indices);g.computeVertexNormals();return g;}
 makeChunk(index){
  const group=new T.Group(),len=this.chunkLength,start=index*len,end=Math.min(this.track.length,start+len),w=this.track.theme.width/2;
  const mesh=(g,m)=>{const o=new T.Mesh(g,m);o.userData.ownedGeometry=true;o.receiveShadow=true;group.add(o);};
  const passage=passageGeometry(this.track,start,end);
  if(passage){
    if(!this.materials.passage){
      const material=passageMaterial();
      this.materials.passage=material;
      this.sharedMaterials.push(material);
    }
    mesh(passage,this.materials.passage);
  }
  const boundaries=[start,end,...this.track.zones.flatMap(z=>[z.start,z.end]),...this.track.jumps.flatMap(r=>[r.start,r.s,r.gapEnd])].filter(s=>s>=start&&s<=end).sort((a,b)=>a-b);
  for(let n=0;n<boundaries.length-1;n++){const a=boundaries[n],b=boundaries[n+1];if(b-a<.01||this.track.isGap((a+b)/2))continue;const zone=this.track.zone((a+b)/2);
   const onRamp=!!this.track.rampAt((a+b)/2,0);
   if(!onRamp)mesh(this.ribbon(a,b,-w,w,.04),this.surfaceMaterials[zone.surface]);
   // Perimeter safety lives in the simulation. The visible road belongs to its
   // location: a painted edge, timber margin or natural shoulder, never a box fence.
   const urban=['city','toy'].includes(this.track.theme.id),edge=zone.surface==='wood'?this.surfaceMaterials.wood:urban?this.surfaceMaterials.stone:this.materials.terrain;
   mesh(this.ribbon(a,b,-w-1,-w,.045),edge);mesh(this.ribbon(a,b,w,w+1,.045),edge);
   if(!onRamp&&zone.surface==='lane'){mesh(this.ribbon(a,b,-w+.25,-w+.38,.065),this.materials.dash);mesh(this.ribbon(a,b,w-.38,w-.25,.065),this.materials.dash);}
   if(zone.terrain==='bridge'&&!['station','galaxy','rainbow'].includes(this.track.theme.id)){for(const side of [-1,1]){const path=[];for(let s=a;s<=b+.01;s+=(b-a)/16){const f=this.track.sample(s),p=f.p.clone().addScaledVector(f.right,side*(w+.55));p.y+=.85;path.push(p);}mesh(new T.TubeGeometry(new T.CatmullRomCurve3(path),32,.08,5,false),this.surfaceMaterials.wood);}}
   if(zone.terrain==='bridge'){mesh(this.ribbon(a,b,-w-1,w+1,-.25),this.materials.cliff);}
   else if(zone.terrain==='cliff'||zone.terrain==='coast'){mesh(this.landscape(a,b,-w-3,-w-1),this.materials.terrain);mesh(this.landscape(a,b,w+1,90),this.materials.terrain);mesh(this.cliffWall(a,b,-w-3),this.materials.cliff);}
   else if(zone.terrain!=='gap'){mesh(this.landscape(a,b,-90,-w-1),this.materials.terrain);mesh(this.landscape(a,b,w+1,90),this.materials.terrain);}
  }
  if(this.materials.glow){const lights=[],halos=[],beacons=[];for(let s=start+6;s<end;s+=18){if(this.track.jumps.some(r=>s>=r.start-4&&s<=r.gapEnd+4))continue;const f=this.track.sample(s);for(const side of [-1,1]){const p=f.p.clone().addScaledVector(f.right,side*(w-.65));p.y+=.1;lights.push({p,angle:f.angle,rx:-Math.asin(f.t.y)});halos.push({p:p.clone().add(new T.Vector3(0,.025,0)),angle:f.angle,rx:-Math.asin(f.t.y)});}if(Math.floor(s/18)%4===0){const p=f.p.clone().addScaledVector(f.right,w+6);p.y+=this.track.theme.id==='city'?7:3;beacons.push({p,angle:f.angle});}}
   this.instances(this.geos.light,this.materials.glow,lights,group);this.instances(this.geos.halo,this.materials.halo,halos,group);if(beacons.length)this.instances(this.geos.beacon,this.materials.glow,beacons,group);
  }
  const zone=this.track.zone((start+end)/2);
  for(const moment of this.track.moments)if(moment.s>=start&&moment.s<end){const f=this.track.sample(moment.s),o=new T.Mesh(this.momentCache.get(moment.kind),this.momentMaterials.get(moment.kind));o.position.copy(f.p);o.rotation.y=f.angle;o.scale.set(moment.clearanceWidth,moment.clearanceScale,1);o.castShadow=true;o.receiveShadow=true;group.add(o);}
  const dash=[],props=new Map();
  for(let s=start;s<end;s+=6){if(this.track.jumps.some(r=>s+3>=r.start-35&&s+3<=r.gapEnd+13))continue;const f=this.track.sample(s+3);if(Math.floor(s/6)%2===0&&this.track.zone(s).surface==='lane'){const p=f.p.clone();p.y+=.065;dash.push({p,angle:f.angle});}}
  this.instances(this.geos.dash,this.materials.dash,dash,group);
  for(let j=0,s=start+8;s<end;s+=13,j++){
   const frame=this.track.sample(s),zone=this.track.zone(s),type=zone.props[j%zone.props.length];
   const hash=Math.sin(s*12.9898)*43758.5453,random=hash-Math.floor(hash);
   for(const side of [-1,1]){
    const item=sceneryAnchor(this.track,s,frame,zone,type,side,random);
    if(!item)continue;
    if(!props.has(type))props.set(type,[]);
    props.get(type).push(item);
   }
  }
  group.userData.propMeshes=[];
  for(const [type,items] of props){const cache=this.propCache.get(type),m=this.instances(cache.near,this.propMaterials[type]||this.materials.props,items,group);m.userData.type=type;group.userData.propMeshes.push(m);if(type==='palm'){const trunk=this.instances(this.propCache.get('palm-trunk').near,this.propMaterials['palm-trunk'],items,group);trunk.userData.type='palm-trunk';group.userData.propMeshes.push(trunk);}if(['house','diner','building','ruin'].includes(type)){const tall=type==='building'?3:1;this.instances(this.facadeGeometry,this.facadeMaterial,items.map(v=>({...v,p:v.p.clone().add(new T.Vector3(0,2*tall*v.sy,0)),sy:v.sy*tall})),group);}}
  if(['meadow','beach','city','sunset','toy'].includes(this.track.theme.id)){const items=[];for(let s=start+10;s<end;s+=25){const f=this.track.sample(s);items.push({p:f.p.clone().addScaledVector(f.right,w+2.2),angle:f.angle});}this.instances(this.propCache.get(index%3?'cone':'tire').near,this.materials.props,items,group);}
  {for(let s=start+10;s<end;s+=28){if(this.track.zone(s).terrain!=='tunnel'||this.track.jumps.some(r=>s>r.start-16&&s<r.gapEnd+60)||this.track.passages.some(p=>s>=p.start&&s<p.end))continue;const f=this.track.sample(s);const arch=new T.Mesh(this.propCache.get('arch')?.near||this.propCache.values().next().value.near,this.materials.cliff);arch.scale.set((w+3)/3.5,2.8,1.5);arch.position.copy(f.p);arch.rotation.y=f.angle;group.add(arch);}}
  if(!['station','galaxy','rainbow'].includes(this.track.theme.assetFamily||this.track.theme.id)){const supports=[];for(let s=start;s<end;s+=22){if(this.track.zone(s).terrain!=='bridge'||this.track.isGap(s))continue;const f=this.track.sample(s);for(const sign of [-1,1]){const p=f.p.clone().addScaledVector(f.right,sign*w);const h=Math.max(4,p.y+8);p.y-=h/2;supports.push({p,angle:f.angle,sx:5,sy:h/.65,sz:1.6});}}this.instances(this.geos.rail,this.materials.cliff,supports,group);}
  const padItems=this.track.pads.filter(p=>p.s>=start&&p.s<end).map(p=>{
    const f=this.track.sample(p.s);
    return {p:f.p.clone().addScaledVector(f.right,p.lane).add(new T.Vector3(0,.14,0)),angle:f.angle,rx:-Math.asin(f.t.y)};
  });
  if(padItems.length)this.instances(this.geos.pad,this.materials.pad,padItems,group);
  for(const ramp of this.track.jumps)if(ramp.s>=start&&ramp.s<end) {
    const geometry=launchMesh(this.track,ramp);
    mesh(geometry.deck,this.surfaceMaterials[ramp.surface]);
    mesh(geometry.trim,this.materials.rampPaint);
  }
  const stars=this.track.stars.map((p,i)=>({...p,index:i})).filter(p=>p.s>=start&&p.s<end);if(stars.length){group.userData.stars=stars;group.userData.starMesh=this.instances(this.geos.star,this.materials.star,stars.map(p=>{const f=this.track.sample(p.s);return{p:f.p.clone().addScaledVector(f.right,p.lane).add(new T.Vector3(0,1.3,0))};}),group);}
  this.addBreakables(group,start,end);
  const guests=this.track.guests.filter(p=>p.s>=start&&p.s<end);if(guests.length){group.userData.guests=guests;group.userData.guestMesh=this.instances(this.propCache.get('alien').near,this.materials.props,guests.map(o=>{const f=this.track.sample(o.s);return{p:f.p.clone().addScaledVector(f.right,o.lane),angle:f.angle+Math.PI};}),group);}
  if(index===0){const f=this.track.sample(4);const arch=new T.Group();const material=this.materials.rail;for(const x of [-w,w]){const p=new T.Mesh(new T.BoxGeometry(.45,7,.45),material);p.position.set(x,3.5,0);p.userData.ownedGeometry=true;arch.add(p);}const top=new T.Mesh(new T.BoxGeometry(w*2+.5,1.3,.5),this.materials.dash);top.position.y=7;top.userData.ownedGeometry=true;arch.add(top);for(let x=-w;x<w;x+=1)for(let y=0;y<2;y++)if((Math.floor(x+w)+y)%2===0){const p=new T.Mesh(new T.BoxGeometry(1,.6,.03),this.materials.road);p.position.set(x+.5,6.7+y*.6,-.27);p.userData.ownedGeometry=true;arch.add(p);}arch.position.copy(f.p);arch.rotation.y=f.angle;group.add(arch);}
  this.root.add(group);this.chunks.set(index,group);return group;
 }
 addBreakables(group,start,end){
  const batches=new Map();
  for(const obstacle of this.track.obstacles){
    if(obstacle.s<start || obstacle.s>=end) continue;
    if(!batches.has(obstacle.kind)) batches.set(obstacle.kind,[]);
    batches.get(obstacle.kind).push(obstacle);
  }
  group.userData.breakables=[];
  group.userData.breakCount=0;
  group.userData.breakLap=1;
  for(const [kind,obstacles] of batches){
    const mesh=new T.InstancedMesh(this.breakables.get(kind).intact,this.materials.breakable,obstacles.length);
    obstacles.forEach((o,i)=>{
      const frame=this.track.sample(o.s);
      dummy.position.copy(frame.p).addScaledVector(frame.right,o.lane);
      dummy.position.y+=.07;
      dummy.quaternion.setFromEuler(new T.Euler(-Math.asin(frame.t.y),frame.angle+o.yaw,0,'YXZ'));
      dummy.scale.setScalar(1);
      dummy.updateMatrix();
      mesh.setMatrixAt(i,dummy.matrix);
    });
    mesh.computeBoundingSphere();
    mesh.receiveShadow=true;
    mesh.castShadow=true;
    group.add(mesh);
    group.userData.breakables.push({mesh,obstacles,intact:mesh.instanceMatrix.array.slice()});
  }
 }
 hideBrokenProps(hits,lap=1){
  for(const group of this.chunks.values()){
    const data=group.userData;
    const newLap=data.breakLap!==lap;
    if(!newLap && data.breakCount===hits.size)continue;
    data.breakLap=lap;
    data.breakCount=hits.size;
    for(const {mesh,obstacles,intact} of data.breakables){
      if(newLap){
        mesh.instanceMatrix.array.set(intact);
        mesh.instanceMatrix.needsUpdate=true;
      }
      obstacles.forEach((o,i)=>{
        if(!hits.has(o.index))return;
        dummy.scale.setScalar(0);
        dummy.updateMatrix();
        mesh.setMatrixAt(i,dummy.matrix);
        mesh.instanceMatrix.needsUpdate=true;
      });
    }
  }
 }
 stream(s,immediate=false){
  const count=Math.ceil(this.track.length/125);this.chunkLength=this.track.length/count;const current=Math.floor(mod(s,this.track.length)/this.chunkLength);if(!immediate&&current===this.lastChunk&&this.chunks.size===8)return;this.lastChunk=current;const wanted=new Set();for(let i=-2;i<=5;i++)wanted.add(mod(current+i,count));
  for(const [i,g] of this.chunks)if(!wanted.has(i)){this.root.remove(g);g.traverse(o=>{if(o.userData.ownedGeometry)o.geometry.dispose();if(o.isInstancedMesh)o.dispose();});this.chunks.delete(i);}
  // Build the immediate road first; subsequent updates add at most one chunk per frame.
  let added=0;for(const offset of [0,1,2,-1,3,-2,4,5]){const i=mod(current+offset,count);if(!this.chunks.has(i)&&(immediate||added<1)){this.makeChunk(i);added++;}}
  for(const [i,g] of this.chunks){const delta=mod(i-current+count/2,count)-count/2;for(const mesh of g.userData.propMeshes){const cache=this.propCache.get(mesh.userData.type);const distant=delta>1||delta<0;mesh.castShadow=!distant;mesh.geometry=distant?cache.far:cache.near;mesh.count=distant?Math.ceil(mesh.userData.fullCount*.55):mesh.userData.fullCount;}g.visible=delta>=-2&&delta<=5;}
 }
 makeParticles(){this.particlePositions=new Float32Array(80*3);this.particleLife=new Float32Array(80);this.particleVelocity=new Float32Array(80*3);this.particleIndex=0;const geo=new T.BufferGeometry();geo.setAttribute('position',new T.BufferAttribute(this.particlePositions,3));const material=new T.PointsMaterial({color:'#b2f7ff',size:.42,transparent:true,opacity:.8,depthWrite:false,map:this.texture('./art/effects/spark.webp')});this.particles=new T.Points(geo,material);this.particles.frustumCulled=false;this.root.add(this.particles);this.garageObjects.push(this.particles);
  this.trailPositions=new Float32Array(12*2*6*3);const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(this.trailPositions,3));const uv=[];for(let side=0;side<2;side++)for(let i=0;i<12;i++){const a=i/12,b=(i+1)/12;uv.push(1-a,0,1-b,0,1-a,1,1-a,1,1-b,0,1-b,1);}g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));this.trails=new T.Mesh(g,new T.MeshBasicMaterial({map:this.texture('./art/effects/nitro.webp'),color:'#8bf6ff',transparent:true,opacity:.8,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending}));this.trails.frustumCulled=false;this.root.add(this.trails);this.garageObjects.push(this.trails);
  this.landing=new T.Mesh(new T.PlaneGeometry(1,1),new T.MeshBasicMaterial({map:this.texture('./art/effects/landing.webp'),transparent:true,opacity:0,depthWrite:false,side:T.DoubleSide}));this.landing.rotation.x=-Math.PI/2;this.landingTime=0;this.wasJump=0;this.root.add(this.landing);this.garageObjects.push(this.landing);
  this.contactTexture??=makeContactFlash();
  this.propPopTexture=this.texture('./art/effects/celebrate.webp');
  this.lastImpact=0;this.popIndex=0;this.popPool=Array.from({length:4},()=>{const g=new T.Group(),pop=new T.Sprite(softEffect(new T.SpriteMaterial({map:this.propPopTexture,transparent:true,depthWrite:false}))),smoke=new T.Sprite(softEffect(new T.SpriteMaterial({map:this.texture('./art/effects/smoke.webp'),transparent:true,depthWrite:false})));g.add(smoke,pop);g.visible=false;g.userData={life:0,pop,smoke,drift:new T.Vector3()};this.root.add(g);this.garageObjects.push(g);return g;});
  this.lastBreak=0;
  this.debrisIndex=0;
  this.debrisPool=Array.from({length:10},()=>{
    const mesh=new T.Mesh(this.geos.star,this.materials.breakable);
    mesh.visible=false;
    mesh.userData={life:0,velocity:new T.Vector3(),slope:new T.Vector3(),spin:new T.Vector3(),floor:0};
    this.root.add(mesh);
    return mesh;
  });
 }
 showImpact(event,reduced,speed=0){
  const frame=this.track.sample(event.s,this.effectFrame);
  const burst=this.popPool[this.popIndex++%this.popPool.length];
  burst.position.copy(frame.p).addScaledVector(frame.right,event.lateral);
  burst.position.y+=1.04;
  const u=burst.userData;
  u.contact=!event.kind;
  u.duration=u.contact ? (reduced ? .19 : .31) : .65;
  u.life=u.duration;
  u.drift.copy(frame.t).multiplyScalar(speed*.82);
  u.smoke.visible=!u.contact;
  u.pop.material.map=u.contact ? this.contactTexture : this.propPopTexture;
  u.pop.material.depthTest=!u.contact;
  u.pop.renderOrder=u.contact ? 3 : 0;
  burst.visible=true;
  if(!event.kind) return;
  const pieces=this.breakables.get(event.kind).fragments;
  dummy.quaternion.setFromEuler(new T.Euler(-Math.asin(frame.t.y),frame.angle+event.yaw,0,'YXZ'));
  for(let i=0;i<pieces.length;i++){
    if(reduced && i>=2) break;
    const piece=pieces[i], mesh=this.debrisPool[this.debrisIndex++%this.debrisPool.length], u=mesh.userData;
    mesh.geometry=piece.geometry;
    mesh.quaternion.copy(dummy.quaternion);
    mesh.position.copy(piece.origin).applyQuaternion(mesh.quaternion).add(frame.p).addScaledVector(frame.right,event.lateral);
    mesh.position.y+=.07;
    mesh.scale.setScalar(1);
    mesh.visible=true;
    u.life=reduced?.43:1.17;
    u.floor=frame.p.y+.18;
    u.slope.copy(frame.t).multiplyScalar(frame.t.y / (1-frame.t.y*frame.t.y));
    u.slope.y=0;
    const lateral=(i%2 ? 1 : -1)*(3.5+i*.56);
    u.velocity.copy(frame.t).multiplyScalar(event.speed*(.83+.06*(i%4))).addScaledVector(frame.right,lateral);
    u.velocity.y+=4.5+i*.65;
    u.spin.set(2.6+i*.41,(i%2?1:-1)*(2+i*.7),lateral*.67);
  }
 }
 placeCar(car,s,lateral,jump,heading){
  const f=this.track.sample(s,this.frame);
  const ramp=jump>0?null:this.track.rampAt(s,lateral);
  const lift=ramp?this.track.rampLiftAt(s,lateral):0;
  const slope=ramp?(2*(ramp.rise-ramp.gradeCorrection)*(mod(s,this.track.length)-ramp.start)/(ramp.s-ramp.start)+ramp.gradeCorrection)/(ramp.s-ramp.start):0;
  car.position.copy(f.p).addScaledVector(f.right,lateral);
  car.position.y+=.12+jump+lift;
  car.rotation.order='YXZ';
  car.rotation.set(-Math.atan2(f.t.y+slope,Math.hypot(f.t.x,f.t.z)),f.angle+heading,-heading*.3);
 }
 update(race,dt,time,reduced=false){this.reduced=reduced;
  if(this.mode==='garage'){if(this.player)this.player.rotation.y=this.garageStage==='picker' ? -.48+(this.pickerAngle||0) : (reduced?0:Math.sin(time*.25)*.13)+(this.garageStage==='home'?.32:-.48);return;}
  this.stream(race.s);this.roadMarkers.update(race);this.placeCar(this.player,race.s,race.lateral,race.jump,race.heading);if(race.spinning&&race.jump>0){const t=Math.min(1,(race.airTime-race.spinStart)/Math.max(.2,race.jumpDuration-race.spinStart-.12));this.player.rotation.y+=t*t*(3-2*t)*Math.PI*2;}
  this.player.userData.wheels.forEach(w=>w.rotation.x-=race.speed*dt*1.4);this.player.userData.flames.forEach(f=>{f.visible=race.boosting;f.scale.y=1+Math.sin(time*35)*.2;});
  if(race.bumpTime>0){this.player.position.y+=Math.sin(race.bumpTime/.5*Math.PI)*.22;this.player.rotation.z+=Math.sin(race.bumpTime*22)*race.bumpTime*.3;this.player.rotation.y+=Math.sin(race.bumpTime*16)*race.bumpTime*.16;}
  const f=this.track.sample(race.s,this.cameraFrame);
  const approachLift=race.jump===0?this.track.rampLiftAt(race.s,race.lateral):0;
  const photographing=this.photoTime>0&&!reduced;
  const wheelHeight=Math.max(0,this.player.position.y-f.p.y-.12);
  const cruise=Math.min(1,race.speed/CRUISE_SPEED);
  const rush=T.MathUtils.smoothstep(race.speed,CRUISE_SPEED,BOOST_SPEED);
  this.cinema+=((!reduced&&race.jump>.4?1:0)-this.cinema)*(1-Math.exp(-dt*4));

  // Carry the rig forward with the car, then ease changes in framing. Smoothing
  // world positions directly makes the car shrink as it gets faster.
  this.cameraTravel.subVectors(f.p,this.chaseAnchor);
  if(this.cameraTravel.lengthSq()<24*24){
    this.camera.position.add(this.cameraTravel);
    this.look.add(this.cameraTravel);
  }
  this.chaseAnchor.copy(f.p);
  const portrait=this.camera.aspect<.8;
  const back=(portrait?12:9.4)+(reduced?0:rush*.8)-this.cinema*(portrait?.65:2.4);
  this.camTarget.copy(f.p).addScaledVector(f.t,-back).addScaledVector(f.right,race.lateral*(portrait?.95:.68)+this.cinema*(portrait?2.5:6));
  this.camTarget.y+=(portrait?5.05:4.4)-(reduced?0:cruise*.3)+(race.jump+approachLift)*.55-this.cinema*1.2;
  const target=this.track.sample(race.s+19-this.cinema*15,this.lookFrame).p;
  target.y+=1.2+race.jump*this.cinema*.6+approachLift*.35;
  target.addScaledVector(f.right,race.lateral*(portrait?.8:.3));
  if(portrait&&this.cinema>.001){target.lerp(this.player.position,this.cinema*.7);target.y+=this.cinema*.7;}
  if(photographing){
    const fit=Math.max(1,.9/this.camera.aspect);
    this.camTarget.copy(this.player.position).addScaledVector(f.t,5.8*fit).addScaledVector(f.right,8.2*fit);
    this.camTarget.y+=3.8*fit;
    target.copy(this.player.position);
    target.y+=1.55;
  }
  // Cut to the photograph as the shutter opens. Interpolating between these
  // opposing camera positions can carry the lens through the airborne car.
  if(photographing!==this.inPhoto){
    this.camera.position.copy(this.camTarget);
    this.look.copy(target);
  }else{
    this.camera.position.lerp(this.camTarget,1-Math.exp(-dt*(photographing?16:7)));
    this.look.lerp(target,1-Math.exp(-dt*8));
  }
  this.inPhoto=photographing;
  this.camera.lookAt(this.look);
  this.photoTime=Math.max(0,this.photoTime-dt);
  const fov=photographing?54:reduced?56:56+cruise*5+rush*9-this.cinema*3;
  if(Math.abs(this.camera.fov-fov)>.05){
    this.camera.fov+=(fov-this.camera.fov)*(1-Math.exp(-dt*4.8));
    this.camera.updateProjectionMatrix();
  }
  this.updateRivals(race);
  this.sun.position.copy(f.p).add(this.sunOffset);this.sun.target.position.copy(f.p);
  this.sky.position.copy(this.camera.position);this.atmosphere?.update(this.camera,time);if(this.waterMap){this.waterMap.offset.x=time*.004;this.waterMap.offset.y=Math.sin(time*.1)*.015;}
  this.materials.pad.opacity=.86+Math.sin(time*5)*.14;
  for(const group of this.chunks.values())if(group.userData.stars){const mesh=group.userData.starMesh;group.userData.stars.forEach((p,i)=>{const sf=this.track.sample(p.s,this.effectFrame);dummy.position.copy(sf.p).addScaledVector(sf.right,p.lane);dummy.position.y+=1.3+Math.sin(time*3+p.index)*.18;dummy.rotation.set(0,time*1.5,0);dummy.scale.setScalar(race.collected.has(p.index)?0:1);dummy.updateMatrix();mesh.setMatrixAt(i,dummy.matrix);});mesh.instanceMatrix.needsUpdate=true;}
  this.hideBrokenProps(race.hitObstacles,race.lap);
  for(const group of this.chunks.values())if(group.userData.guests){const mesh=group.userData.guestMesh;group.userData.guests.forEach((o,i)=>{const f=this.track.sample(o.s,this.effectFrame),near=T.MathUtils.smoothstep(race.lapDistance,o.s-45,o.s-18),lane=o.lane+Math.sign(o.lane)*near*6;dummy.position.copy(f.p).addScaledVector(f.right,lane);dummy.position.y+=.3+Math.sin(time*3+o.index)*.15+Math.sin(near*Math.PI)*2;dummy.rotation.set(0,f.angle+Math.PI,Math.sin(time*4)*.04);dummy.scale.setScalar(1.15);dummy.updateMatrix();mesh.setMatrixAt(i,dummy.matrix);});mesh.instanceMatrix.needsUpdate=true;}
  if(race.boosting&&!reduced){for(let n=0;n<2;n++){const i=this.particleIndex++%80,j=i*3,p=this.player.position;this.particlePositions[j]=p.x+(Math.random()-.5)*1.5;this.particlePositions[j+1]=p.y+.5;this.particlePositions[j+2]=p.z;this.particleLife[i]=.6;this.particleVelocity[j]=-f.t.x*8;this.particleVelocity[j+1]=.7;this.particleVelocity[j+2]=-f.t.z*8;}}
  for(let i=0;i<80;i++){const j=i*3;this.particleLife[i]-=dt;if(this.particleLife[i]>0)for(let k=0;k<3;k++)this.particlePositions[j+k]+=this.particleVelocity[j+k]*dt;else this.particlePositions[j+1]=-100;}
  this.particles.geometry.attributes.position.needsUpdate=true;
  this.trails.visible=race.boosting&&!reduced;if(this.trails.visible){let offset=0;for(const side of [-1,1])for(let i=0;i<12;i++){const vertices=this.trailVertices;let vi=0;for(const j of [i,i+1]){const tf=this.track.sample(race.s-2-j*1.6,this.effectFrame),width=.12+j*.025;for(const sign of [-1,1]){const v=vertices[vi++];v.copy(tf.p).addScaledVector(tf.right,race.lateral+side*.64+sign*width);v.y+=.55+race.jump*Math.max(0,1-j/13);}}for(const index of [0,2,1,1,2,3]){const p=vertices[index];this.trailPositions[offset++]=p.x;this.trailPositions[offset++]=p.y;this.trailPositions[offset++]=p.z;}}this.trails.geometry.attributes.position.needsUpdate=true;}
  if(this.wasJump>.05&&race.jump===0&&!reduced){this.landingTime=.5;this.landing.position.copy(this.player.position);this.landing.position.y-=.03;}this.wasJump=race.jump;this.landingTime=Math.max(0,this.landingTime-dt);this.landing.visible=this.landingTime>0;this.landing.scale.setScalar(3+(1-this.landingTime/.5)*9);this.landing.material.opacity=this.landingTime*1.4;
  if(race.lastBreak && race.lastBreak.id!==this.lastBreak){
    this.lastBreak=race.lastBreak.id;
    this.showImpact(race.lastBreak,reduced);
  }
  if(race.lastImpact && race.lastImpact.id!==this.lastImpact){
    this.lastImpact=race.lastImpact.id;
    if(!race.lastImpact.kind) this.showImpact(race.lastImpact,reduced,race.speed);
  }
  for(const g of this.popPool){
    if(!g.visible) continue;
    const u=g.userData;
    u.life=Math.max(0,u.life-dt);
    g.visible=u.life>0;
    if(!g.visible) continue;
    const t=1-u.life/u.duration;
    if(u.contact){
      g.position.addScaledVector(u.drift,dt);
      u.drift.multiplyScalar(Math.exp(-dt*3.5));
      u.pop.scale.setScalar(reduced ? 1.45 : 1.6+.95*Math.sin(t*Math.PI));
      u.pop.material.opacity=(reduced ? .72 : 1)*Math.min(1,(1-t)*2.6);
    }else{
      u.pop.scale.setScalar(reduced ? 2 : 2+t*3.5);u.pop.material.opacity=Math.min(1,u.life*4);
      u.smoke.scale.setScalar(1.5+t*3);u.smoke.position.y=t*.8;u.smoke.material.opacity=u.life*.85;
    }
  }
  for(const mesh of this.debrisPool){
    const u=mesh.userData;
    if(u.life<=0) continue;
    u.life=Math.max(0,u.life-dt);
    mesh.visible=u.life>0;
    if(!mesh.visible) continue;
    u.velocity.y-=15*dt;
    u.floor+=u.slope.dot(u.velocity)*dt;
    mesh.position.addScaledVector(u.velocity,dt);
    if(mesh.position.y<u.floor){
      mesh.position.y=u.floor;
      u.velocity.y=u.slope.dot(u.velocity)+Math.abs(u.velocity.y-u.slope.dot(u.velocity))*.39;
      u.velocity.x*=.90;
      u.velocity.z*=.90;
    }
    mesh.rotation.x+=u.spin.x*dt;
    mesh.rotation.y+=u.spin.y*dt;
    mesh.rotation.z+=u.spin.z*dt;
    mesh.scale.setScalar(Math.min(1,u.life*3.4));
  }
 }
 render(dt){
  if(this.paused&&this.pauseRendered)return;
  // The parked car only changes when the player turns it or an asset arrives.
  // Keep the compositor available for swipes on software-rendered WebViews.
  if(this.mode==='garage' && this.garageStage==='picker'){
    const angle=this.player.rotation.y, decalVersion=this.pickerDecal?.version??0;
    if(this.pickerDrawn && angle===this.drawnAngle && decalVersion===this.drawnDecal)return;
    this.pickerDrawn=true;this.drawnAngle=angle;this.drawnDecal=decalVersion;
  }
  this.renderer.info.reset();const effects=!!(this.post&&this.preset!=='eco'&&this.effectsBudget),ao=effects&&this.ao&&this.autoShade!==false&&this.mode==='race';
  if(effects){this.ssao.enabled=ao;this.bloom.enabled=true;this.bloom.strength=this.mode==='race'&&this.lighting?.glow? .3:.14;this.focus.enabled=this.mode==='race'&&(this.paused||this.photoTime>0)&&!this.reduced;this.sceneTarget.resolveDepthBuffer=ao||this.focus.enabled;if(this.focus.enabled){this.camera.updateMatrixWorld();this.focusPoint.copy(this.player.position).applyMatrix4(this.camera.matrixWorldInverse);this.focus.focus=-this.focusPoint.z;}this.post.render();}else this.renderer.render(this.scene,this.camera);
  this.pauseRendered=this.paused;const info=this.renderer.info;this.metrics={fps:Math.round(1/Math.max(.001,dt)),frameMs:+(dt*1000).toFixed(2),drawCalls:info.render.calls,triangles:info.render.triangles,chunks:this.chunks.size,pixelRatio:this.renderer.getPixelRatio(),geometries:info.memory.geometries,textures:info.memory.textures,ssao:ao,bloom:effects,dof:effects&&this.focus.enabled,msaa:effects?this.postSamples:this.canvasMSAA,lighting:this.mode==='race'?this.lighting.name:'Garage',shadowMap:this.renderer.shadowMap.enabled?1024:0};
  if(this.mode==='race'&&!this.paused&&this.preset==='auto'&&dt>0)this.adapt(dt);
 }
 adapt(dt){
  // Wall time bounds the reaction on a 15 fps device. Waiting for 180 frames
  // previously left it at full resolution for the first twelve seconds.
  const frameMs=Math.min(dt,.25)*1000;
  this.samples.push(frameMs);this.sampleTime+=frameMs;
  if(this.sampleTime<800||this.samples.length<4)return;
  const average=this.sampleTime/this.samples.length;
  this.goodTime=average<17.5?this.goodTime+this.sampleTime:0;
  this.sampleTime=0;this.samples.length=0;
  let next=this.quality;
  if(average>24)next=Math.max(.7,this.quality-(average>36?.25:.15));
  else if(this.goodTime>=4000){next=Math.min(1.3,this.quality+.05);this.goodTime=0;}
  if(next!==this.quality){this.quality=next;this.resize();}
  if(this.quality<=.8){this.renderer.shadowMap.enabled=false;if(average>27)this.autoShade=false;if(average>34)this.effectsBudget=false;}
  if(this.quality>=.98){this.renderer.shadowMap.enabled=true;this.autoShade=true;this.effectsBudget=true;}

 }
 screenshotCar(def){
  this.garage(def,def.color,'picker');
  // The buddy rail uses portraits of the playable meshes, in their factory paint.
  this.garageObjects.forEach(object=>{object.visible=false;});
  this.scene.background=new T.Color('#145574');
  this.player.rotation.y=-.6;
  const size=this.renderer.getSize(new T.Vector2()),ratio=this.renderer.getPixelRatio();
  this.renderer.setPixelRatio(1);this.renderer.setSize(280,176,false);
  this.camera.aspect=280/176;this.camera.fov=25;this.camera.lookAt(0,1,0);
  this.camera.updateProjectionMatrix();this.renderer.render(this.scene,this.camera);
  const data=this.canvas.toDataURL('image/webp',.89);
  this.renderer.setPixelRatio(ratio);this.renderer.setSize(size.x,size.y,false);this.camera.aspect=size.x/size.y;this.frameGarage();
  return data;
 }
}
