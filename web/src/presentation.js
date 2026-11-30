import * as T from 'three';
import { Pass,FullScreenQuad } from 'three/addons/postprocessing/Pass.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { FXAAShader } from 'three/addons/shaders/FXAAShader.js';

const vertex='varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}';
const shader=(uniforms,fragment)=>new T.ShaderMaterial({uniforms,vertexShader:vertex,fragmentShader:fragment,depthTest:false,depthWrite:false});

// Only the geometry render needs MSAA and depth. Keeping the two compositor
// buffers single-sampled avoids multisampling every full-screen effects pass.
class AntialiasedScene extends Pass{
 constructor(scene,camera,samples){super();this.scene=scene;this.camera=camera;this.needsSwap=false;this.target=new T.WebGLRenderTarget(1,1,{type:T.HalfFloatType,samples});this.target.depthTexture=new T.DepthTexture(1,1,T.UnsignedIntType);this.copy=shader({source:{value:this.target.texture}},'varying vec2 vUv;uniform sampler2D source;void main(){gl_FragColor=texture2D(source,vUv);}');this.quad=new FullScreenQuad(this.copy);}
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

// Reuse the depth written by the MSAA color pass. Half-resolution contact
// shading reconstructs view-space normals, so the entire pack, road and scenery
// need no second geometry pass to get ambient occlusion.
class DepthOcclusion extends Pass {
 constructor(camera, target) {
  super();
  this.camera=camera;
  this.occlusion=new T.WebGLRenderTarget(1,1,{format:T.RedFormat,depthBuffer:false});
  this.quad=new FullScreenQuad(null);
  this.sample=shader({depth:{value:target.depthTexture},inverseProjection:{value:camera.projectionMatrixInverse},
   projectionY:{value:1},aspect:{value:1}}, `
   varying vec2 vUv;
   uniform sampler2D depth;
   uniform mat4 inverseProjection;
   uniform float projectionY,aspect;
   vec3 pointAt(vec2 uv) {
    float d=texture2D(depth,uv).r;
    vec4 p=inverseProjection*vec4(uv*2.-1.,d*2.-1.,1.);
    return p.xyz/p.w;
   }
   void main() {
    vec3 p=pointAt(vUv),normal=cross(dFdx(p),dFdy(p));
    normal/=max(length(normal),.000001);
    float radius=1.25, weight=0.;
    vec2 scale=.5*projectionY*radius/max(.5,-p.z)*vec2(1./aspect,1.);
    for(int i=0;i<8;i++) {
     float a=float(i)*2.399963, r=sqrt((float(i)+.5)/8.);
     vec2 offset=vec2(cos(a),sin(a))*r*scale;
     vec3 delta=pointAt(clamp(vUv+offset,.001,.999))-p;
     float distance=length(delta);
     float facing=max(0.,dot(normal,delta)/max(.001,distance)-.12);
     weight+=facing*(1.-smoothstep(.1,radius,distance));
    }
    gl_FragColor=vec4(1.-min(.35,weight*.19),0.,0.,1.);
   }`);
  this.apply=shader({source:{value:null},occlusion:{value:this.occlusion.texture}},
   'varying vec2 vUv;uniform sampler2D source,occlusion;void main(){vec4 c=texture2D(source,vUv);gl_FragColor=vec4(c.rgb*texture2D(occlusion,vUv).r,c.a);}');
 }
 setSize(w,h){this.occlusion.setSize(Math.max(1,Math.ceil(w/2)),Math.max(1,Math.ceil(h/2)));}
 render(renderer,write,read){
  this.sample.uniforms.projectionY.value=this.camera.projectionMatrix.elements[5];
  this.sample.uniforms.aspect.value=this.camera.aspect;
  renderer.setRenderTarget(this.occlusion);this.quad.material=this.sample;this.quad.render(renderer);
  this.apply.uniforms.source.value=read.texture;
  renderer.setRenderTarget(write);this.quad.material=this.apply;this.quad.render(renderer);
 }
 dispose(){this.occlusion.dispose();this.sample.dispose();this.apply.dispose();this.quad.dispose();}
}

// Snapshot and pause use the same resolved depth as contact shading, also when
// the player has disabled AO. Blend only colors behind the focused car.
class PhotoFocus extends Pass {
 constructor(camera,target){super();this.camera=camera;this.focus=12;this.quad=new FullScreenQuad(null);
  this.material=shader({source:{value:null},depth:{value:target.depthTexture},near:{value:1},far:{value:1},focus:{value:12},pixel:{value:new T.Vector2()}},`
 varying vec2 vUv;uniform sampler2D source,depth;uniform float near,far,focus;uniform vec2 pixel;
 #include <packing>
 float distanceAt(vec2 uv){return -perspectiveDepthToViewZ(texture2D(depth,uv).r,near,far);}
 void main(){vec3 original=texture2D(source,vUv).rgb;float dist=distanceAt(vUv),coc=smoothstep(focus+3.,focus+34.,dist);vec3 sum=original;float weight=1.;
 for(int i=0;i<12;i++){float a=float(i)*2.399963,r=sqrt((float(i)+.5)/12.);vec2 uv=vUv+vec2(cos(a),sin(a))*r*pixel*coc*5.;float w=smoothstep(focus+1.,focus+4.,distanceAt(uv));sum+=texture2D(source,uv).rgb*w;weight+=w;}
 gl_FragColor=vec4(mix(original,sum/weight,coc),1.);}`);
 }
 setSize(w,h){this.material.uniforms.pixel.value.set(1/w,1/h);}
 render(renderer,write,read){const u=this.material.uniforms;u.source.value=read.texture;u.focus.value=this.focus;u.near.value=this.camera.near;u.far.value=this.camera.far;
  renderer.setRenderTarget(this.renderToScreen?null:write);this.quad.material=this.material;this.quad.render(renderer);
 }
 dispose(){this.material.dispose();this.quad.dispose();}
}

export function createPresentation(renderer,scene,camera){
 const gl=renderer.getContext(),supported=gl.getInternalformatParameter(gl.RENDERBUFFER,gl.RGBA16F,gl.SAMPLES),samples=[4,2].find(n=>supported.includes(n))||0;
 const target=new T.WebGLRenderTarget(1,1,{type:T.HalfFloatType,depthBuffer:false});
 const post=new EffectComposer(renderer,target),scenePass=new AntialiasedScene(scene,camera,samples);
 post.addPass(scenePass);
 const ao=new DepthOcclusion(camera,scenePass.target);post.addPass(ao);
 const bloom=new SoftBloom();post.addPass(bloom);
 const focus=new PhotoFocus(camera,scenePass.target);focus.enabled=false;post.addPass(focus);
 post.addPass(new OutputPass());
 if(!samples){const aa=new ShaderPass(FXAAShader);aa.setSize=(w,h)=>aa.uniforms.resolution.value.set(1/w,1/h);post.addPass(aa);}
 return {post,ao,bloom,focus,samples,sceneTarget:scenePass.target};
}
