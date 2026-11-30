import * as T from 'three';
import { TOUR_BY_ID, TOUR_EXPANSION } from './tour-expansion.js';
import { tourModelGeometry } from './tour-models.js';
import { builder } from './models.js';
import { dinosaur,erodedColumn,tiledRoof } from './scenic-mesh.js';

export const WORLD_STYLE={
 meadow:{top:'#38b7f1',horizon:'#ceefd9',distant:'#549b66',water:'#64bace',landmark:'mill',floor:'#72ba48'},
 canyon:{top:'#35bdeb',horizon:'#ffe2a0',distant:'#b96f48',landmark:'butte',floor:'#ce914c'},
 station:{top:'#080e35',horizon:'#423a82',distant:'#34356e',landmark:'station',floor:'#111a39'},
 city:{top:'#171147',horizon:'#ba67a5',distant:'#6b5189',landmark:'city',floor:'#39476d'},
 snow:{top:'#45bdf3',horizon:'#edf9ff',distant:'#92c6db',landmark:'alpine',floor:'#d1edf1'},
 beach:{top:'#13b8f3',horizon:'#d4f6f1',distant:'#5faaa2',water:'#08aebc',landmark:'port',floor:'#eac06c'},
 jungle:{top:'#239dc3',horizon:'#c2ebad',distant:'#3a8b71',landmark:'temple',floor:'#448f47'},
 volcano:{top:'#9e5480',horizon:'#ffc07d',distant:'#6f4362',water:'#e46a25',landmark:'caldera',floor:'#59435b'},
 candy:{top:'#f38bd0',horizon:'#ffebd7',distant:'#c881bb',landmark:'castle',floor:'#e59bca'},
 moon:{top:'#080d30',horizon:'#4d4982',distant:'#8584af',landmark:'rocket',floor:'#8f91b0'},
 autumn:{top:'#7abde3',horizon:'#ffe7b8',distant:'#bd854d',landmark:'barn',floor:'#bba051'},
 rainbow:{top:'#55b9f4',horizon:'#fff0df',distant:'#b6b1ec',landmark:'rainbow',floor:'#b3d2f5'},
 ice:{top:'#33aeca',horizon:'#dcfff6',distant:'#6bb6d3',landmark:'glacier',floor:'#93d8e5'},
 pirate:{top:'#31bcd6',horizon:'#fff0bf',distant:'#75aeb2',water:'#1bbab4',landmark:'fort',floor:'#d9b266'},
 dino:{top:'#4ebdd7',horizon:'#d9eda9',distant:'#6b9960',landmark:'bones',floor:'#79a54c'},
 toy:{top:'#59bdec',horizon:'#f9eec3',distant:'#be9f73',landmark:'blocks',floor:'#dfbe72'},
 sunset:{top:'#9b6bbe',horizon:'#ffce8c',distant:'#ab6d75',landmark:'diner',floor:'#bb8060'},
 crystal:{top:'#1f1546',horizon:'#5f5a9f',distant:'#605092',landmark:'geode',floor:'#58447a'},
 reef:{top:'#168cba',horizon:'#81e5d9',distant:'#438ea7',water:'#349eac',landmark:'reef',floor:'#a4d0ae'},
 galaxy:{top:'#100c37',horizon:'#78449a',distant:'#393266',landmark:'planet',floor:'#292445'}
};

for (const course of TOUR_EXPANSION) {
 const family=WORLD_STYLE[course.assetFamily];
 WORLD_STYLE[course.id]={top:course.sky,floor:course.ground,horizon:family.horizon,distant:family.distant,water:course.water?(family.water??'#53b6bb'):undefined,landmark:course.model};
}

// Stable world-space UVs let the hand-painted material wrap large models without
// stretching, independently of the mesh resolution used for the silhouette.
export function projectUV(g,size=8){const p=g.attributes.position,n=g.attributes.normal,uv=new Float32Array(p.count*2);for(let i=0;i<p.count;i++){const nx=Math.abs(n.getX(i)),ny=Math.abs(n.getY(i)),nz=Math.abs(n.getZ(i));uv[i*2]=(nx>ny&&nx>nz?p.getZ(i):p.getX(i))/size;uv[i*2+1]=(ny>nx&&ny>nz?p.getZ(i):p.getY(i))/size;}g.setAttribute('uv',new T.BufferAttribute(uv,2));return g;}

export function landmarkGeometry(id){
 if(TOUR_BY_ID[id]){
   const model=tourModelGeometry(TOUR_BY_ID[id].model,true);
   model.computeBoundingBox();
   const size=model.boundingBox.getSize(new T.Vector3());
   const scale=Math.min(28/Math.max(1,size.y),31/Math.max(size.x,size.z,1));
   return model.scale(scale,scale,scale);
 }
 const b=builder(),box=(c,x,y,z,w,h,d)=>b.add(new T.BoxGeometry(w,h,d),c,x,y,z),cone=(c,x,y,z,r,h,n=10)=>b.cyl(c,x,y,z,0,r,h,0,0,n);
 const window=(x,y,z,w=2,h=3,c='#87dce5')=>{box('#fff1cc',x,y,z,w+.5,h+.5,.3);box(c,x,y,z+.2,w,h,.2);box('#3c767f',x,y,z+.35,.12,h,.15);};
 const house=(x,z,w,h,c,roof='#e67c4a')=>{box(c,x,h/2,z,w,h,w*.75);b.add(new T.CylinderGeometry(0,w*.77,h*.45,4),'#f59456',x,h+h*.2,z,1,1,.8,0,Math.PI/4);for(let y=2;y<h;y+=3.4)for(let dx=-w*.28;dx<w*.4;dx+=w*.5)window(x+dx,y,z+w*.375+.1,w*.23,2);box('#b9805d',x,.4,z+w*.48,w+1,.8,2);};
 const tower=(x,z,h,c)=>{b.cyl(c,x,h/2,z,2.2,3.1,h);for(let y=5;y<h;y+=6)b.cyl('#fff0c5',x,y,z,2.7,2.7,.7);cone('#f57c66',x,h+2,z,3.3,4);};
 switch(WORLD_STYLE[id].landmark){
 case 'port':house(-7,0,8,11,'#f7b96f');house(2,2,7,15,'#66c7c3');house(8,-3,6,9,'#ef8b66');tower(13,-7,28,'#fff0c8');for(let y=7;y<26;y+=8)b.cyl('#ef6654',13,y,-7,2.5,2.7,3);b.ball('#ffdb77',13,28,-7,2.3,1.2,2.3);break;
 case 'mill':house(0,0,11,9,'#f4ca7b');tower(0,-4,23,'#ffedbc');for(let i=0;i<4;i++){const a=i*Math.PI/2+.35;b.add(new T.BoxGeometry(2.2,12,.6),'#c78954',Math.sin(a)*5.3,20+Math.cos(a)*5.3,0,1,1,1,0,0,-a);}break;
 case 'butte':case 'caldera':for(let i=0;i<4;i++){const h=22+(i%2)*13;b.add(erodedColumn(8,h,i),id==='volcano'?'#cda1bd':'#fff3dc',(i-1.5)*13,0,Math.sin(i)*6);}if(id==='volcano')b.add(new T.TorusGeometry(10,.8,8,32),'#ffb848',0,24,0,1,1,1,Math.PI/2);break;
 case 'city':for(let i=0;i<5;i++){const x=(i-2)*9,h=[20,35,48,26,32][i];house(x,Math.sin(i)*9,7,h,['#526dba','#7656ad','#537ba4','#b3599c','#6771be'][i]);box('#63e9e0',x,h+1,Math.sin(i)*9,7.5,.5,6.5);}break;
 case 'alpine':house(-6,0,10,12,'#ce965b');house(6,3,9,9,'#ad7952');for(let x=-12;x<=12;x+=12){cone('#a4c9da',x-8,21,-22,18,42);cone('#f3fcff',x-8,33,-22,8,18);}break;
 case 'temple':for(let i=0;i<5;i++)box(i%2?'#b9bb70':'#d1c780',0,1.8+i*3.4,0,28-i*4,3.4,21-i*3);box('#435f48',0,16,6,4,6,.3);for(let x=-10;x<=10;x+=20){tower(x,6,13,'#9da55f');b.ball('#68a04f',x,10,6,3.6,1.3,3.5);}break;
 case 'castle':for(let x=-12;x<=12;x+=12){tower(x,0,x===0?26:18,'#fff2bb');cone('#eb73ba',x,x===0?31:23,0,4,9);}box('#f7bad4',0,7,0,25,14,10);for(let x=-8;x<=8;x+=8)window(x,7,5.2,3,7,'#7ccfd4');break;
 case 'station':case 'rocket':b.cyl('#dce7e6',0,12,0,3.4,4,24);cone('#f39757',0,28,0,3.5,8);for(const x of [-9,9]){box('#355496',x,12,0,10,.6,12);for(let z=-4;z<=4;z+=2)box('#7ce2e9',x,12.4,z,10,.1,.15);}for(let y=6;y<23;y+=6)b.cyl('#5d9cae',0,y,0,3.6,3.8,1);if(id==='station')b.add(new T.TorusGeometry(20,1.8,8,48),'#81e1e8',0,22,-10,1,1,1);break;
 case 'barn':house(0,0,19,14,'#cf6f42');box('#fff0ba',0,5,7.3,10,9,.3);box('#9c4536',0,5,7.6,9,8,.2);for(const s of [-1,1])b.add(new T.BoxGeometry(.4,11,.3),'#ffedc0',0,5,7.8,1,1,1,0,0,s*.8);b.cyl('#c0c7b4',15,9,0,4,4,18);b.ball('#d7dcc3',15,18,0,4,3,4);break;
 case 'rainbow':for(let i=0;i<6;i++)b.add(new T.TorusGeometry(23-i*1.4,.8,6,40,Math.PI),['#f4679c','#ffac5e','#ffe779','#79d599','#71cde3','#a688ec'][i],0,5,0);for(const x of [-20,20])for(let i=-1;i<=1;i++)b.ball('#f1faff',x+i*4,4,0,6,3,5);break;
 case 'glacier':case 'geode':for(let i=0;i<7;i++){const h=14+(i%3)*9;b.add(new T.OctahedronGeometry(1,0),id==='ice'?['#a3e5ed','#d9faff','#6bc3e1'][i%3]:['#ba86e2','#9675d5','#69c6d4'][i%3],(i-3)*6,h*.5,Math.sin(i)*8,5,h,5,0,i*.4,(i-3)*.07);}break;
 case 'fort':house(0,0,20,10,'#cead7e');for(const x of [-12,12]){b.cyl('#d6bb87',x,9,0,4,4.5,18,0,0,8);for(let i=0;i<8;i++){const a=i/8*Math.PI*2;box('#e8d09b',x+Math.sin(a)*3.6,19,Math.cos(a)*3.6,1.5,2,1.5);}}b.cyl('#865f49',0,21,0,.25,.4,22);box('#f3d37d',3,29,0,6,3,.15);break;
 case 'bones':for(let i=0;i<6;i++)b.add(new T.TorusGeometry(7-i*.35,.5,7,24,Math.PI),'#f6e1ab',0,2,i*3,1,1.35,1);b.tube('#dac58f',[[0,2,0],[0,4,9],[0,3,20]],.6);{const d=builder();dinosaur(d,true);b.add(d.geometry(),'#ffffff',-24,0,0,3,3,3,0,.2);} break;
 case 'blocks':for(let i=0;i<4;i++){const x=(i-1.5)*8,h=10+(i%3)*7;box(['#f37766','#69bddd','#f3c748','#a994d8'][i],x,h/2,0,8,h,9);for(const z of [-2.5,2.5])for(const dx of [-2,2])b.cyl('#fff1a6',x+dx,h+.6,z,1,1,1.2);}break;
 case 'diner':house(0,0,22,8,'#63bdb7');box('#f5dfb1',0,4,9,24,.6,7);for(let x=-9;x<=9;x+=3)box(x%2?'#faefc7':'#f17f65',x,8.4,8.3,3,.8,3);box('#ef8b76',0,15,0,17,5,1);b.add(new T.TorusGeometry(5,.6,8,32),'#ffe3a0',0,17,1,1,.75,1);break;
 case 'reef':for(let i=0;i<7;i++){const x=(i-3)*5;for(let j=0;j<3;j++){b.cyl(['#ef8eaf','#eba47b','#b78fdb'][i%3],x+j,5+j*2,Math.sin(i)*5,.65,1,10+j*4,0,(j-1)*.2,8);b.ball('#fac6ca',x+j,10+j*4,Math.sin(i)*5,1.4,1.1,1.3);}}b.add(new T.TorusGeometry(10,2,8,28,Math.PI),'#d5d7a8',0,1,7);break;
 case 'planet':b.ball('#efb388',0,30,0,24);b.add(new T.TorusGeometry(38,3,6,64),'#ffd8a0',0,30,0,1,1,1,1.1,.25,.3);b.ball('#8cdce5',-35,10,10,7);break;
 }
 const g=b.geometry();return id==='galaxy'?g:projectUV(g);
}

export function skyGeometry(){const g=new T.SphereGeometry(1100,32,16);return g;}
export function skyMaterial(style){return new T.ShaderMaterial({side:T.BackSide,depthWrite:false,uniforms:{top:{value:new T.Color(style.top)},horizon:{value:new T.Color(style.horizon)}},vertexShader:'varying vec3 vP;void main(){vP=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'uniform vec3 top;uniform vec3 horizon;varying vec3 vP;void main(){float h=clamp(normalize(vP).y*1.8,0.,1.);gl_FragColor=vec4(mix(horizon,top,pow(h,.55)),1.);#include <colorspace_fragment>}'.replace(';#include',';\n#include')});}
