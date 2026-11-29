import * as T from 'three';
import { eyeTexture } from './sculpt.js';
const dark='#2c3741',cream='#f5dfac',glass='#7fa9bc';
// Beveled profile extrusions use explicit orthographic side contours for the utility fleet.
function profile(points,width,bevel=.07){const s=new T.Shape();s.moveTo(-points[0][0],points[0][1]);for(const p of points.slice(1))s.lineTo(-p[0],p[1]);s.closePath();const g=new T.ExtrudeGeometry(s,{depth:width,bevelEnabled:bevel>0,bevelSegments:3,steps:1,bevelSize:bevel,bevelThickness:bevel,curveSegments:12});g.translate(0,0,-width/2);g.rotateY(Math.PI/2);return g;}
function truckBody(length=4.2,lift=0){const f=length/2,r=-length/2,pts=[[r,.32+lift],[r,1.1+lift],[-1.45,1.18+lift],[.7,1.12+lift],[1.45,1.15+lift],[f,1.0+lift],[f,.32+lift]];for(const axle of [1.35,-1.35]){pts.push([axle+.56,.32+lift]);for(let i=0;i<=20;i++){const a=i/20*Math.PI;pts.push([axle+Math.cos(a)*.56,.49+lift+Math.sin(a)*.56]);}pts.push([axle-.56,.32+lift]);}return pts;}
export function utilityCar(builder,def,paint){
 const b=builder(),kind=def.kind,monster=kind==='monster',formula=kind==='formula',alien=kind==='alien',buggy=kind==='buggy',tractor=kind==='tractor',hot=kind==='hotrod',van=['van','camper','bus','icecream'].includes(kind),lift=monster?.62:tractor?.18:0;
 const width=formula?1.05:alien?2.6:hot?1.65:2,length=kind==='bus'?5:kind==='camper'?4.6:formula?4.7:4.2;
 let faceY=1.72+lift,faceZ=1.16,faceW=1.55,faceH=.64,faceTilt=-.27;
 if(formula){
  b.add(profile([[-2,.35],[-2,1.05],[-.7,1.25],[.4,.9],[2.4,.48],[2.4,.32]],.65,.06),paint);
  for(const s of [-1,1]){b.add(profile([[-1.6,.4],[-1.6,.85],[-.5,.94],[.6,.62],[.7,.4]],.55,.06),paint,s*.68,0,0);b.box(dark,s*.9,.4,.95,.12,.12,1.4,.02,0,s*.4);b.box(paint,s*.65,.34,2.1,1,.12,.55,.03);}
  b.box(paint,0,1.38,-1.9,2.5,.16,.6,.05);for(const s of [-1,1])b.box(dark,s*.6,.92,-1.9,.12,.9,.12,.02);b.ball(dark,0,1.08,-.55,.48,.25,.65);b.add(profile([[-.75,.7],[-.75,1.4],[-.15,1.5],[.45,1.02],[.5,.7]],.8,.08),paint);faceY=1.19;faceZ=.35;faceW=.85;faceH=.42;faceTilt=-.65;
 }else if(alien){
  const pts=[new T.Vector2(0,.4),new T.Vector2(.9,.5),new T.Vector2(1.45,.8),new T.Vector2(1.65,1.05),new T.Vector2(1.4,1.2),new T.Vector2(.65,1.3),new T.Vector2(0,1.3)];b.add(new T.LatheGeometry(pts,40),paint,0,0,0,1,1,1.18);b.ball('#9e7bc6',0,1.25,-.2,1,.83,1.15);
  for(const s of [-1,1]){b.tube(paint,[[s*.45,1.95,-.25],[s*.63,2.4,-.25]],.06);b.ball('#e5ed6b',s*.63,2.4,-.25,.16);}for(let i=0;i<8;i++){const a=i*Math.PI/4;b.ball('#f7e49a',Math.sin(a)*1.34,1.17,Math.cos(a)*1.55,.2,.045,.2);}faceY=1.6;faceZ=.74;faceW=1.3;faceH=.55;faceTilt=-.47;
 }else if(tractor||hot){
  b.box(dark,0,.58,0,1.15,.28,3.4,.1);b.add(profile([[.05,.65],[.05,1.48],[1.5,1.43],[1.95,1.22],[1.95,.64]],1.1,.12),paint);
  b.box(paint,0,1.3,-.95,1.55,1.1,1.35,.18);for(const s of [-1,1])b.add(profile([[-1.99,1.25],[-1.9,1.75],[-1.25,1.94],[-.6,1.6],[-.5,1.25]],.42,.06),paint,s*.82,0,0);
  if(tractor){for(const s of [-1,1])b.box(dark,s*.62,2.12,-.67,.07,1.5,.07,.02);b.box(paint,0,2.9,-.67,1.6,.14,1.4,.08);b.cyl(dark,.43,1.92,.9,.08,.1,1.1);faceY=2.15;faceZ=-.55;faceW=1.08;faceH=.8;faceTilt=0;}
  else{b.add(profile([[-1.7,1],[-1.7,2.05],[-1.4,2.2],[-.4,2.2],[-.15,1.9],[-.15,1]],1.42,.1),paint);faceY=1.77;faceZ=-.07;faceW=1.2;faceH=.62;faceTilt=0;b.box('#9caaa7',0,1.34,1,.8,.28,.8,.06);for(const s of [-1,1])for(let i=0;i<3;i++)b.tube('#b4c1bc',[[s*.4,1.6,.7+i*.25],[s*.65,1.3,.7+i*.25],[s*.7,.7,.4+i*.25]],.065);}
 }else{
  b.add(profile(truckBody(length,lift),width-.16,.045),paint);
  const cabBack=van?-length/2+.2:-.4,cabFront=van?1.85:1.25,cabTop=(kind==='camper'?2.25:kind==='bus'?2.35:kind==='icecream'?2.25:van?2.05:1.98)+lift;
  if(buggy){for(const s of [-1,1]){b.tube(dark,[[s*.7,.8,.7],[s*.65,1.95,.25],[s*.65,1.95,-1.15],[s*.8,.75,-1.6]],.075);b.box(dark,s*.42,1.12,-.6,.6,.55,.7,.14);}b.tube(dark,[[-.65,1.95,-1.15],[.65,1.95,-1.15]],.075);b.add(profile([[-.1,.9],[-.1,1.6],[.6,1.52],[1.0,1.02]],1.25,.05),paint);faceY=1.36;faceZ=.7;faceTilt=-.59;faceW=1.15;faceH=.43;}
  else{
   b.add(profile([[cabBack,1+lift],[cabBack,cabTop-.18],[cabBack+.2,cabTop],[cabFront-.3,cabTop],[cabFront-.06,cabTop-.18],[cabFront+.15,1.1+lift]],width-.3,.08),paint);
   const frontBottomY=1.25+lift,frontTopY=cabTop-.2,frontBottomZ=cabFront+.13,frontTopZ=cabFront-.08;
   faceY=(frontBottomY+frontTopY)/2;faceZ=(frontBottomZ+frontTopZ)/2+.03;faceH=Math.hypot(frontTopY-frontBottomY,frontTopZ-frontBottomZ)*.82;faceTilt=-Math.atan2(frontBottomZ-frontTopZ,frontTopY-frontBottomY);
   for(const s of [-1,1]){
    const sidepts=[[cabFront-.15,1.34+lift],[cabFront-.32,cabTop-.15],[cabFront-.95,cabTop-.15],[cabFront-.95,1.34+lift]];b.add(profile(sidepts,.012,.03),glass,s*(width/2-.055),0,0);
    b.box(dark,s*(width/2+.08),1.45+lift,cabFront-.1,.25,.18,.26,.07);
    b.box('#bdc9bf',s*(width/2-.01),1.18+lift,cabFront-.65,.03,.06,.24,.018);
   }
   if(van){for(const s of [-1,1])for(let i=0;i<(kind==='bus'?4:3);i++){const z=.2-i*.68;b.box(glass,s*(width/2-.055),cabTop-.49,z,.018,.58,.5,.08);}b.box(kind==='bus'?paint:cream,0,cabTop+.06,(cabBack+cabFront)/2,width-.12,.16,cabFront-cabBack+.1,.1);}
   else{b.box(dark,0,1.14+lift,-1.25,1.65,.08,1.3,.05);for(const s of [-1,1])b.box(paint,s*.87,1.28+lift,-1.25,.18,.4,1.4,.07);b.box(paint,0,1.28+lift,-1.95,1.8,.4,.16,.06);}
  }
  if(monster){for(const s of [-1,1]){b.tube(dark,[[s*.65,1.5,-1.5],[s*.65,2.5,-.7],[s*.65,2.5,-.3]],.08);for(const z of [-1.35,1.35])b.cyl('#ebbe52',s*.85,1,z,.12,.12,.55,0,s*.15);}for(let i=0;i<4;i++)b.ball('#ffe6a2',(i-1.5)*.35,2.75,.1,.15,.15,.09);}
  if(kind==='tow'){b.tube(paint,[[0,1.2,-.7],[0,2.3,-.7],[0,2.65,-1.2],[0,2.25,-1.9]],.16);b.tube('#879795',[[0,2.25,-1.9],[0,1.6,-2.1],[0,1.4,-1.95],[0,1.6,-1.8]],.065);b.ball('#ffc95f',0,2.21,.4,.18,.2,.18);}
  if(kind==='camper'){b.box(cream,0,2.55,-.1,2,.5,3.9,.22);b.box(dark,0,2.87,-.65,.9,.12,.6,.08);for(const s of [-1,1])b.box('#da935b',s*1.01,1.2,-.3,.02,.13,3.9,.02);}
  if(kind==='firetruck'){b.box(paint,0,1.65,-1.1,1.8,1.05,1.8,.13);for(const s of [-1,1]){b.box('#aebbb9',s*.94,1.62,-1.1,.025,.65,1.25,.04);for(let i=0;i<5;i++)b.box('#7c908f',s*.96,1.35+i*.13,-1.1,.025,.025,1.15,.005);b.box('#c8d1c8',s*.52,2.35,-.7,.08,.12,2.8,.02);}for(let i=0;i<7;i++)b.box('#c8d1c8',0,2.35,-1.9+i*.37,1.04,.07,.07,.015);b.ball('#ffbd58',0,2.16,.5,.19,.22,.19);}
  if(kind==='bus'){for(const s of [-1,1])for(const y of [1.15,1.31])b.box(dark,s*1.005,y,-.35,.02,.055,3.7,.01);for(const x of [-.5,0,.5])b.ball('#ffbf69',x,2.45,1.48,.085,.085,.04);}
  if(kind==='icecream'){b.box('#fff2d8',1.015,1.69,-.7,.035,.79,1.25,.07);b.box('#63868f',1.04,1.72,-.7,.025,.56,1.04,.05);for(let i=0;i<5;i++)b.box(i%2?paint:cream,1.14,2.17,-1.26+i*.27,.43,.12,.27,.05);b.cyl('#dfb17c',0,2.63,-.6,.35,.09,.7);b.ball('#f6b7ca',0,3.13,-.6,.48,.45,.48);b.ball('#fac8d8',0,3.5,-.6,.29,.3,.29);}
 }
 // Fit each sloping cab to its actual profile, including the bevel thickness.
 if(formula){faceY=1.28;faceZ=.29;faceH=.62;faceW=.72;faceTilt=-Math.atan2(.6,.48);}
 if(buggy){faceY=1.42;faceZ=.8;faceH=.44;faceTilt=-Math.atan2(.4,.5);}
 if(hot){faceY=1.86;faceZ=.005;faceH=.5;}
 const faceGeometry=new T.PlaneGeometry(faceW,faceH,16,12),faceMat=new T.MeshStandardMaterial({map:eyeTexture(),color:'#fff6df',roughness:1,side:T.DoubleSide});const face=new T.Mesh(faceGeometry,faceMat);face.position.set(0,faceY,faceZ+(van||['monster','tow','pickup','firetruck'].includes(kind)?.07:0));face.rotation.x=faceTilt;
 if(alien){const p=faceGeometry.attributes.position,uv=faceGeometry.attributes.uv;for(let i=0;i<p.count;i++){const phi=(uv.getX(i)-.5)*1.42,lat=.2+uv.getY(i)*.64;p.setXYZ(i,Math.sin(phi)*Math.cos(lat)*1.016,1.25+Math.sin(lat)*.846,-.2+Math.cos(phi)*Math.cos(lat)*1.166);}faceGeometry.computeVertexNormals();face.position.set(0,0,0);face.rotation.set(0,0,0);}
 const front=length/2+.08,my=(formula?.48:alien?.92:.64)+lift;const smile=new T.Shape();smile.moveTo(-.43,.08);smile.bezierCurveTo(-.25,-.22,.25,-.22,.43,.08);smile.quadraticCurveTo(0,-.02,-.43,.08);b.add(new T.ShapeGeometry(smile,16),'#4c2e32',0,my,alien?1.65:formula?2.49:front);
 if(!formula&&!alien){b.box('#b2beba',0,.38+lift,front,1.9,.17,.18,.07);for(const s of [-1,1]){b.ball(cream,s*.67,.9+lift,front-.04,.17,.17,.06);b.box('#ed8b72',s*.72,.85+lift,-length/2-.07,.23,.19,.06,.05);}}
 const group=new T.Group(),material=new T.MeshStandardMaterial({vertexColors:true,roughness:.8,metalness:0,side:T.DoubleSide}),bodyMesh=new T.Mesh(b.geometry(),material);bodyMesh.castShadow=true;bodyMesh.receiveShadow=true;group.add(bodyMesh,face);
 const wheels=[];for(const side of [-1,1])for(const z of [-1.35,1.35]){const rad=monster?.81:tractor?(z<0?.83:.43):hot?(z<0?.64:.47):buggy?.61:formula?.47:.49;const w=builder();w.add(new T.TorusGeometry(rad*.76,rad*.24,8,24),dark,0,0,0,1,1,monster?1.6:1,0,Math.PI/2);w.cyl(dark,0,0,0,rad*.88,rad*.88,monster?.4:.25,0,Math.PI/2,20);w.cyl(monster||tractor?'#f0bd57':'#d4d5bd',side*(monster?.28:.18),0,0,rad*.57,rad*.57,.07,0,Math.PI/2,20);w.cyl('#7d8a84',side*(monster?.32:.22),0,0,rad*.24,rad*.24,.08,0,Math.PI/2,12);
 if(monster||tractor||buggy)for(let i=0;i<14;i++){const a=i/14*Math.PI*2;w.box('#37414a',0,Math.sin(a)*rad*.99,Math.cos(a)*rad*.99,monster?.52:.32,rad*.12,rad*.23,.02,-a,0,0);}else for(let i=0;i<5;i++){const a=i/5*Math.PI*2;w.cyl(dark,side*.225,Math.sin(a)*rad*.36,Math.cos(a)*rad*.36,rad*.06,rad*.06,.015,0,Math.PI/2,8);}
 const wheel=new T.Mesh(w.geometry(),material);wheel.position.set(side*(monster?1.28:formula?1.15:alien?1.16:hot?1.02:1.02),rad,z);wheel.castShadow=true;group.add(wheel);wheels.push(wheel);}
 const flames=[],fm=new T.MeshBasicMaterial({color:'#61e7ff',transparent:true,opacity:.8});for(const s of [-1,1]){const flame=new T.Mesh(new T.ConeGeometry(.17,1.5,8),fm);flame.position.set(s*.6,.5+lift,-length/2-.7);flame.rotation.x=-Math.PI/2;flame.visible=false;group.add(flame);flames.push(flame);}group.userData={wheels,flames,def,sculpted:false};return group;
}
