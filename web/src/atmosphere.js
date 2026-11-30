import * as T from 'three';

// One key light and one hemispheric fill per location. The distant painting and
// moving clouds supply scale without adding shadow lights or volumetric passes.
const profile=(name,top,horizon,sky,ground,sun,power,direction,cloud,height=240,glow=null)=>({name,top,horizon,sky,ground,sun,power,direction,cloud,height,glow,fill:.92});
export const LIGHTING={
 meadow:profile('Breezy morning','#43b9ee','#e5f5d5','#c9eaff','#607857','#fff1ca',2.8,[-48,65,25],0),
 canyon:profile('Mesa sunset','#7774b5','#ffc18d','#bcc5ef','#685476','#ffbd79',3.15,[-65,35,40],2,330),
 station:profile('Earthlight orbit','#070d2b','#393969','#8fa8ff','#3a3555','#b9d9ff',2.25,[-45,52,-30],4,280,'#63eaff'),
 city:profile('Neon blue hour','#28244e','#bc8cab','#b0b8f0','#4a405f','#ffd5ba',1.8,[-38,44,35],2,280,'#ff73da'),
 snow:profile('Winter morning','#72b9de','#f7ebde','#c4eaff','#647b9e','#fff1d6',3,[-42,58,32],3,320),
 beach:profile('Peach sunrise','#72c7e4','#ffdab0','#c5e6fa','#697f96','#ffddb1',3.15,[-48,39,32],1,185),
 jungle:profile('Sun after rain','#55a9b6','#daeac2','#c3e4d9','#486659','#ffe8b3',2.9,[-25,65,40],7,260),
 volcano:profile('Ember dusk','#62475d','#dc9675','#b0a0c9','#50415b','#ffbb87',2.2,[-55,41,25],5,310,'#ff9c36'),
 candy:profile('Sugar afternoon','#d298cf','#ffebd7','#ead9f3','#8f6b96','#fff0d2',2.65,[-35,60,30],6,250),
 moon:profile('Lunar dawn','#17132f','#70648d','#b4b7ec','#67617c','#f5d2b6',2.55,[-65,42,15],4,235,'#b6b4ff'),
 autumn:profile('Orchard golden hour','#8ab9d1','#ffe0a4','#d5dce4','#72655a','#ffdc9d',3,[-55,43,35],1,220),
 rainbow:profile('After the shower','#73c4e8','#fbe8e7','#d2e7ff','#8d83ab','#fff2cf',2.65,[-35,66,20],0,250),
 ice:profile('Aurora twilight','#214c72','#8ed8d0','#9dd9ee','#3c6483','#c5e4ff',2.4,[-45,38,32],3,315,'#8bffdf'),
 pirate:profile('Sapphire noon','#37b8dc','#dcefd0','#c4e9f0','#597b8a','#fff0c2',3.1,[-35,68,28],0,220),
 dino:profile('Prehistoric dawn','#7ab8bd','#e6dfa8','#d6e4d2','#61724f','#ffe2a5',2.9,[-55,43,35],7,310),
 toy:profile('Playroom sunshine','#83c6e2','#fff0ca','#d8eaf1','#817c80','#ffeaca',2.65,[-40,60,30],0,250),
 sunset:profile('Roadside afterglow','#686994','#f3b2a5','#b8bee8','#75617b','#ffcca8',2.55,[-60,32,35],2,255,'#ffad68'),
 crystal:profile('Quartz lanterns','#251e42','#786b9d','#c2a8f3','#4d4767','#c6d8ff',1.85,[-30,55,30],4,350,'#bd8dff'),
 reef:profile('Sun beneath the sea','#278fbb','#7ac8c4','#9be7e1','#457987','#c5fff2',2.1,[-20,75,30],7,260,'#79ffe6'),
 galaxy:profile('Violet nebula','#171032','#615080','#bfa8ed','#49415e','#f8c9ee',2.1,[-50,48,25],4,320,'#f08bff'),
 lantern:profile('Lamplight on the lagoon','#3e447f','#efa887','#aabced','#5c506a','#ffd1a0',2.27,[-64,38,-22],2,213,'#ffb760'),
 safari:profile('Amber grassland noon','#42aad0','#ffe1a0','#d4e9e9','#867447','#fff1b0',3.08,[45,70,26],0,224),
 aurora:profile('Northern fishing lights','#102441','#528d97','#9ac8ec','#34576d','#d1eeff',2.02,[-58,43,-28],3,320,'#83ffd2'),
 bamboo:profile('Mist over the tea terraces','#80babc','#e5eaca','#c8eadc','#4d7357','#ffe9b9',2.72,[35,57,-37],7,275),
 clockwork:profile('Midnight on the dial','#222945','#9d85a1','#a7b4e2','#5a4b5c','#ffcf9c',2.02,[-50,47,24],2,270,'#ffd075'),
 geyser:profile('Steam in clear daylight','#54bce5','#ecedcc','#d4edf2','#957a67','#fff0ca',2.94,[48,68,22],0,235),
 vineyard:profile('Harvest light','#83b5cb','#ffe4aa','#e4e4d9','#6e7353','#ffdaa0',2.99,[-57,41,-26],1,249),
 balloon:profile('Apricot launch dawn','#a0b4df','#ffe0b4','#dfddee','#8a7080','#ffd099',2.83,[63,36,-28],1,244),
 mushroom:profile('Mooncap afterdark','#26223e','#797096','#bbaaf0','#47405b','#cbd3ff',1.91,[37,51,33],4,290,'#69ffe2'),
 harbor:profile('Silver harbor mist','#86a9be','#dfe4d1','#dcecf1','#667b87','#fff1d7',2.42,[-32,54,-47],7,197),
 pyramid:profile('Sun on sandstone','#62afdf','#ffe4a4','#d2e6f4','#9b7351','#fff0b9',3.16,[-36,72,-29],0,258),
 bayou:profile('Firefly moonrise','#1c394d','#80a496','#accecf','#36564e','#c8dfed',1.89,[62,39,25],7,215,'#ddf78d'),
 alpine:profile('Clear air on the summit','#589fc9','#f1ecdd','#d6eaff','#667987','#fff0d1',3.03,[-44,62,-37],3,350),
 tulip:profile('Breezy bulb fields','#54c1d9','#f4ecc4','#d6eff3','#758366','#fff1c6',2.9,[38,60,31],0,187),
 observatory:profile('Stargazer midnight','#0e1835','#666f96','#a2b7e4','#454963','#c9deff',2.12,[-51,49,39],4,310,'#8cbfff'),
 oasis:profile('Saffron camp sunset','#8274a2','#ffbe86','#d4c7e4','#846359','#ffc288',3.08,[68,31,-22],2,230),
 carnival:profile('Peach midway lights','#848dc1','#ffc8a2','#d5d6ee','#786582','#ffd1a2',2.48,[-58,38,29],6,232,'#ff93a3'),
 mangrove:profile('Tide at noon','#62acbe','#d6e6bb','#c2e8e0','#557766','#ffe8ba',2.81,[-28,62,-42],7,208),
 quarry:profile('Sun on white marble','#649ebc','#e8e2c8','#d4e1ed','#82818c','#ffe7c8',2.89,[52,53,24],3,324),
 thunder:profile('Lilac thunderheads','#353961','#aa9ebb','#c5c6eb','#5e617f','#ffe3aa',2.22,[60,41,-38],5,337,'#ffe48d'),
 sakura:profile('Blossom garden morning','#91c6d4','#fae1cf','#e2e9ef','#7a7572','#ffe1bd',2.77,[-48,49,-23],1,252),
 kelp:profile('Filtered tidal green','#1a6777','#6fafa4','#9edbd6','#356c70','#c9f9da',1.95,[23,78,-21],7,252,'#89e9ad'),
 salt:profile('White pan at midday','#56acdb','#ededda','#d4eaf8','#83929e','#fff2c9',2.86,[39,73,-32],0,184),
 honey:profile('Golden clover afternoon','#88bdd0','#ffe2a2','#e3e4d7','#8c7351','#ffe3a5',2.82,[-47,60,32],1,241),
 rocket:profile('Launchpad blue hour','#243554','#ca99a6','#bac8eb','#525570','#ffcfaa',2.29,[-62,39,-25],2,245,'#ffab6e'),
 pottery:profile('Clay kiln noon','#79afcc','#f7dab1','#d8e8e6','#8c6758','#ffe4b7',2.95,[37,66,-34],1,221),
 redwood:profile('Sun slanting through cedars','#80a6ad','#dfd7a9','#cadbce','#52614c','#ffe1a4',2.93,[57,44,-34],7,316),
 turbine:profile('Sea breeze on the headland','#56b3d2','#e9e9c8','#cdebf2','#6d816a','#fff0c9',2.92,[-40,65,31],0,208),
 geysermoon:profile('Jupiter over blue ice','#101738','#7179aa','#a9c6f4','#505779','#d5e0ff',2.20,[58,46,-27],4,298,'#93fbff'),
 paper:profile('Painted paper daylight','#88c9df','#ffe7cb','#e1eef3','#91839c','#fff0cb',2.62,[33,62,-38],6,231)
};
for(const id of ['station','city','moon','ice','crystal','galaxy','lantern','aurora','clockwork','mushroom','bayou','observatory','thunder','rocket','geysermoon'])LIGHTING[id].fill=.8;

function horizonMaterial(map,color){return new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.BackSide,uniforms:{map:{value:map},mist:{value:new T.Color(color)}},vertexShader:'varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:`
 uniform sampler2D map;uniform vec3 mist;varying vec2 vUv;
 void main(){vec2 uv=vec2(1.-abs(mod(vUv.x*6.,2.)-1.),vUv.y);vec4 tex=texture2D(map,uv);
 float topFade=smoothstep(0.,.06,1.-uv.y);
 float foot=smoothstep(.0,.15,uv.y);tex.rgb=mix(mist,tex.rgb,smoothstep(.07,.32,uv.y));
 gl_FragColor=vec4(tex.rgb,tex.a*topFade*foot);
 #include <colorspace_fragment>
 }`});}

export class Atmosphere extends T.Group{
 constructor(id,texture){
  super();this.userData.atmosphere=true;this.profile=LIGHTING[id];this.time=0;this.cloudData=[];this.dummy=new T.Object3D();
  const p=this.profile,map=texture(`./art/skies/${id}-horizon${id==='beach'?'-v2':''}.webp`);map.wrapS=map.wrapT=T.ClampToEdgeWrapping;const horizon=new T.Mesh(new T.CylinderGeometry(900,900,p.height,96,1,true),horizonMaterial(map,p.horizon));horizon.position.y=p.height*.36-35;horizon.renderOrder=-3;this.add(horizon);if(id==='beach'){const material=new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{color:{value:new T.Color('#fff0b6')}},vertexShader:'varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying vec2 vUv;uniform vec3 color;void main(){float r=length(vUv-.5)*2.;float disk=1.-smoothstep(.19,.24,r);float halo=exp(-r*r*7.)*.25;gl_FragColor=vec4(color*(1.+disk),max(disk,halo));}'});const sun=new T.Mesh(new T.PlaneGeometry(140,140),material);sun.position.set(550,40,-650);sun.lookAt(0,0,0);sun.renderOrder=-3;this.add(sun);}
  const cloudMap=texture(`./art/skies/cloud-${p.cloud}.webp`);cloudMap.wrapS=cloudMap.wrapT=T.ClampToEdgeWrapping;
  const cloudMaterial=new T.MeshBasicMaterial({map:cloudMap,transparent:true,depthWrite:false,fog:false,opacity:['station','galaxy','crystal','moon','reef','aurora','mushroom','observatory','kelp','geysermoon'].includes(id)?.38:.83});
  cloudMaterial.onBeforeCompile=s=>{s.fragmentShader=s.fragmentShader.replace('#include <map_fragment>','#include <map_fragment>\n float edge=min(min(vMapUv.x,1.-vMapUv.x),min(vMapUv.y,1.-vMapUv.y)); diffuseColor.a*=smoothstep(0.,.12,edge);');};
  this.clouds=new T.InstancedMesh(new T.PlaneGeometry(145,58),cloudMaterial,12);this.clouds.frustumCulled=false;this.clouds.renderOrder=-2;this.add(this.clouds);
  for(let i=0;i<12;i++)this.cloudData.push({angle:i/12*Math.PI*2+.2*(i%3),height:108+(i%4)*36,scale:.7+(i%3)*.3,speed:.00065+(i%3)*.0002});
  if(['station','moon','galaxy','ice','crystal','reef','aurora','mushroom','bayou','observatory','kelp','geysermoon'].includes(id)){const motes={reef:'#baffee',kelp:'#b4f9c7',bayou:'#f1ff99',mushroom:'#aef4e1'}[id];const pos=[];for(let i=0;i<180;i++){const a=i*2.399963,y=.08+(i%37)/45,r=800*Math.sqrt(1-y*y);pos.push(Math.sin(a)*r,800*y,Math.cos(a)*r);}const geometry=new T.BufferGeometry();geometry.setAttribute('position',new T.Float32BufferAttribute(pos,3));this.stars=new T.Points(geometry,new T.PointsMaterial({color:motes??'#f3ddff',size:motes?3:1.7,transparent:true,opacity:.8,depthWrite:false,fog:false}));this.add(this.stars);}
 }
 update(camera,time){this.position.copy(camera.position);for(let i=0;i<this.cloudData.length;i++){const c=this.cloudData[i],a=c.angle+time*c.speed,d=this.dummy;d.position.set(Math.sin(a)*650,c.height+Math.sin(time*.025+i)*3,Math.cos(a)*650);d.quaternion.copy(camera.quaternion);d.scale.setScalar(c.scale);d.updateMatrix();this.clouds.setMatrixAt(i,d.matrix);}this.clouds.instanceMatrix.needsUpdate=true;if(this.stars){this.stars.rotation.y=time*.0005;this.stars.material.opacity=.68+Math.sin(time*.45)*.1;}}
}
