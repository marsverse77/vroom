import * as T from 'three';
import { Pass,FullScreenQuad } from 'three/addons/postprocessing/Pass.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { SSAOPass } from 'three/addons/postprocessing/SSAOPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { FXAAShader } from 'three/addons/shaders/FXAAShader.js';

const vertex='varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}';
const shader=(uniforms,fragment)=>new T.ShaderMaterial({uniforms,vertexShader:vertex,fragmentShader:fragment,depthTest:false,depthWrite:false});

// Only the geometry render needs MSAA and depth. Keeping the two compositor
// buffers single-sampled avoids multisampling every full-screen effects pass.
class AntialiasedScene extends Pass{
 constructor(scene,camera,samples){super();this.scene=scene;this.camera=camera;this.needsSwap=false;this.target=new T.WebGLRenderTarget(1,1,{type:T.HalfFloatType,samples});this.target.resolveDepthBuffer=false;this.copy=shader({source:{value:this.target.texture}},'varying vec2 vUv;uniform sampler2D source;void main(){gl_FragColor=texture2D(source,vUv);}');this.quad=new FullScreenQuad(this.copy);}
 setSize(w,h){this.target.setSize(w,h);}
 render(renderer,write,read){renderer.setRenderTarget(this.target);renderer.clear();renderer.render(this.scene,this.camera);renderer.setRenderTarget(read);this.quad.render(renderer);}
 dispose(){this.target.dispose();this.copy.dispose();this.quad.dispose();}
}

// Quarter-resolution bright extraction and a separable five-tap blur. No full
// mip chain or extra scene render; only HDR highlights bleed into their neighbors.
class SoftBloom extends Pass{
 constructor(){super();this.strength=.22;this.a=new T.WebGLRenderTarget(1,1,{type:T.HalfFloatType,depthBuffer:false});this.b=this.a.clone();this.quad=new FullScreenQuad(null);
  this.extract=shader({source:{value:null}},'varying vec2 vUv;uniform sampler2D source;void main(){vec3 c=texture2D(source,vUv).rgb;float peak=max(c.r,max(c.g,c.b));gl_FragColor=vec4(c*smoothstep(1.3,2.5,peak),1.);}');
  this.blur=shader({source:{value:null},stepUV:{value:new T.Vector2()}},'varying vec2 vUv;uniform sampler2D source;uniform vec2 stepUV;void main(){vec3 c=texture2D(source,vUv).rgb*.227027;c+=(texture2D(source,vUv+stepUV*1.384615).rgb+texture2D(source,vUv-stepUV*1.384615).rgb)*.316216;c+=(texture2D(source,vUv+stepUV*3.230769).rgb+texture2D(source,vUv-stepUV*3.230769).rgb)*.070270;gl_FragColor=vec4(c,1.);}');
  this.mix=shader({source:{value:null},glow:{value:this.a.texture},strength:{value:this.strength}},'varying vec2 vUv;uniform sampler2D source;uniform sampler2D glow;uniform float strength;void main(){gl_FragColor=vec4(texture2D(source,vUv).rgb+texture2D(glow,vUv).rgb*strength,1.);}');
 }
 setSize(w,h){this.a.setSize(Math.max(1,Math.ceil(w/4)),Math.max(1,Math.ceil(h/4)));this.b.setSize(this.a.width,this.a.height);}
 draw(renderer,material,target){renderer.setRenderTarget(target);this.quad.material=material;this.quad.render(renderer);}
 render(renderer,write,read){this.extract.uniforms.source.value=read.texture;this.draw(renderer,this.extract,this.a);this.blur.uniforms.source.value=this.a.texture;this.blur.uniforms.stepUV.value.set(1/this.a.width,0);this.draw(renderer,this.blur,this.b);this.blur.uniforms.source.value=this.b.texture;this.blur.uniforms.stepUV.value.set(0,1/this.a.height);this.draw(renderer,this.blur,this.a);this.mix.uniforms.source.value=read.texture;this.mix.uniforms.strength.value=this.strength;this.draw(renderer,this.mix,this.renderToScreen?null:write);}
 dispose(){this.a.dispose();this.b.dispose();this.extract.dispose();this.blur.dispose();this.mix.dispose();this.quad.dispose();}
}

function hideNonSolid(scene){const hidden=[];scene.traverse(o=>{if(o.visible&&(o.userData.atmosphere||o.isSprite||o.isPoints||o.isLine||o.material?.transparent||o.userData.sky)){hidden.push(o);o.visible=false;}});return hidden;}

// A shallow photographic focus is only enabled during pause / the jump snapshot.
// The foreground stays sharp; depth rejection prevents scenery bleeding over the car.
class PhotoFocus extends Pass{
 constructor(scene,camera,ao){super();this.scene=scene;this.camera=camera;this.ao=ao;this.focus=12;this.reuseDepth=false;this.depth=new T.WebGLRenderTarget(1,1);this.depthMaterial=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking});this.quad=new FullScreenQuad(null);this.color=new T.Color();
 this.material=shader({source:{value:null},depth:{value:null},packed:{value:true},near:{value:camera.near},far:{value:camera.far},focus:{value:12},pixel:{value:new T.Vector2()}},`
 varying vec2 vUv;uniform sampler2D source;uniform sampler2D depth;uniform bool packed;uniform float near;uniform float far;uniform float focus;uniform vec2 pixel;
 #include <packing>
 float distanceAt(vec2 uv){vec4 d=texture2D(depth,uv);return -perspectiveDepthToViewZ(packed?unpackRGBAToDepth(d):d.r,near,far);}
 void main(){vec3 original=texture2D(source,vUv).rgb;float dist=distanceAt(vUv),coc=smoothstep(focus+3.,focus+34.,dist);vec3 sum=original;float weight=1.;
 for(int i=0;i<12;i++){float a=float(i)*2.399963,r=sqrt((float(i)+.5)/12.);vec2 uv=vUv+vec2(cos(a),sin(a))*r*pixel*coc*5.;float w=smoothstep(focus+1.,focus+4.,distanceAt(uv));sum+=texture2D(source,uv).rgb*w;weight+=w;}
 gl_FragColor=vec4(mix(original,sum/weight,coc),1.);}`);
 }
 setSize(w,h){this.depth.setSize(Math.max(1,Math.ceil(w/2)),Math.max(1,Math.ceil(h/2)));this.material.uniforms.pixel.value.set(1/w,1/h);}
 render(renderer,write,read){const u=this.material.uniforms;u.source.value=read.texture;u.focus.value=this.focus;u.near.value=this.camera.near;u.far.value=this.camera.far;
  if(this.reuseDepth){u.depth.value=this.ao.normalRenderTarget.depthTexture;u.packed.value=false;}
  else {const hidden=hideNonSolid(this.scene),background=this.scene.background,override=this.scene.overrideMaterial,shadow=renderer.shadowMap.autoUpdate;renderer.getClearColor(this.color);const alpha=renderer.getClearAlpha();this.scene.background=null;this.scene.overrideMaterial=this.depthMaterial;renderer.shadowMap.autoUpdate=false;renderer.setRenderTarget(this.depth);renderer.setClearColor(0xffffff,1);renderer.clear();renderer.render(this.scene,this.camera);this.scene.overrideMaterial=override;this.scene.background=background;renderer.shadowMap.autoUpdate=shadow;renderer.setClearColor(this.color,alpha);hidden.forEach(o=>o.visible=true);u.depth.value=this.depth.texture;u.packed.value=true;}
  renderer.setRenderTarget(this.renderToScreen?null:write);this.quad.material=this.material;this.quad.render(renderer);
 }
 dispose(){this.depth.dispose();this.depthMaterial.dispose();this.material.dispose();this.quad.dispose();}
}

export function createPresentation(renderer,scene,camera){
 const gl=renderer.getContext(),supported=gl.getInternalformatParameter(gl.RENDERBUFFER,gl.RGBA16F,gl.SAMPLES),samples=[4,2].find(n=>supported.includes(n))||0;
 const target=new T.WebGLRenderTarget(1,1,{type:T.HalfFloatType,depthBuffer:false});
 const post=new EffectComposer(renderer,target);post.addPass(new AntialiasedScene(scene,camera,samples));
 const ao=new SSAOPass(scene,camera,1,1,8);ao.kernelRadius=1.2;ao.minDistance=.001;ao.maxDistance=.045;
 const setAOSize=ao.setSize.bind(ao);ao.setSize=(w,h)=>setAOSize(Math.max(1,Math.ceil(w/2)),Math.max(1,Math.ceil(h/2)));
 const renderAO=ao.render.bind(ao);ao.render=(...args)=>{const hidden=hideNonSolid(scene),shadow=renderer.shadowMap.autoUpdate;renderer.shadowMap.autoUpdate=false;try{ao.ssaoMaterial.uniforms.cameraProjectionMatrix.value.copy(camera.projectionMatrix);ao.ssaoMaterial.uniforms.cameraInverseProjectionMatrix.value.copy(camera.projectionMatrixInverse);renderAO(...args);}finally{renderer.shadowMap.autoUpdate=shadow;hidden.forEach(o=>o.visible=true);}};
 // Preserve contact shape while keeping the bright, matte art direction.
 ao.ssaoMaterial.fragmentShader=ao.ssaoMaterial.fragmentShader.replace('gl_FragColor = vec4( vec3( 1.0 - occlusion ), 1.0 );','gl_FragColor = vec4( vec3( 1.0 - occlusion * 0.55 ), 1.0 );');
 post.addPass(ao);const bloom=new SoftBloom();post.addPass(bloom);const focus=new PhotoFocus(scene,camera,ao);focus.enabled=false;post.addPass(focus);post.addPass(new OutputPass());
 if(!samples){const aa=new ShaderPass(FXAAShader);aa.setSize=(w,h)=>aa.uniforms.resolution.value.set(1/w,1/h);post.addPass(aa);}
 return {post,ao,bloom,focus,samples};
}
