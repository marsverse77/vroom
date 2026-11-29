import * as T from 'three';
const cream='#ffdf9c',dark='#26313d',glass='#7597a9';
const profiles={
 body:[[-2.28,.67,.85],[-2.02,1.01,1.02],[-1.4,1.1,1.09],[-.6,1.015,1.07],[.35,1.01,1.02],[1.38,1.09,.96],[1.97,.95,.83],[2.25,.68,.65]],
 cabin:[[-1.47,.62,1.08],[-1.1,.76,1.46],[-.65,.79,1.82],[-.05,.78,1.84],[.28,.8,1.73],[.82,.87,1.08]]
};
function sample(a,z){let j=0;while(j<a.length-2&&z>a[j+1][0])j++;const l=a[j],r=a[j+1],t=T.MathUtils.clamp((z-l[0])/(r[0]-l[0]),0,1),u=t*t*(3-2*t);return [l[1]+(r[1]-l[1])*u,l[2]+(r[2]-l[2])*u];}
function geometry(pos,indices,uv){const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setIndex(indices);if(uv)g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.computeVertexNormals();return g;}
function grid(z0,z1,rows,cols,point){const p=[],ind=[],uv=[];for(let i=0;i<=rows;i++){const z=z0+(z1-z0)*i/rows;for(let j=0;j<=cols;j++){p.push(...point(j/cols,z));uv.push(j/cols,1-i/rows);}}for(let i=0;i<rows;i++)for(let j=0;j<cols;j++){const a=i*(cols+1)+j,b=a+cols+1;ind.push(a,b,a+1,a+1,b,b+1);}return geometry(p,ind,uv);}
function bodySurface(profile,z,x){const [w,h]=sample(profile,z);const fender=Math.max(Math.exp(-(((z+1.4)/.65)**2)),Math.exp(-(((z-1.38)/.65)**2)))*.22;const edge=Math.max(h+fender-.055,archBottom(z)+.045);return [x*w,h+fender*Math.abs(x)**2-.055*Math.abs(x)**8+Math.max(0,edge-(h+fender-.055))*Math.abs(x)**6,z];}
function archBottom(z){let y=.3;for(const axle of [-1.4,1.38]){const d=Math.abs(z-axle);if(d<.6)y=Math.max(y,.53+Math.sqrt(.6*.6-d*d));}return y;}
function bodyMesh(profile){
 const z0=profile[0][0],z1=profile.at(-1)[0],top=grid(z0,z1,100,20,(u,z)=>bodySurface(profile,z,u*2-1)),p=[],ind=[];
 // Side walls use an analytic arch boundary. No deleted triangles or stair-step holes.
 const zs=Array.from({length:161},(_,i)=>z0+(z1-z0)*i/160);for(const axle of [-1.4,1.38])zs.push(axle-.6001,axle-.6,axle+.6,axle+.6001);zs.sort((a,b)=>a-b);
 for(const side of [-1,1]){const start=p.length/3;for(const z of zs){const [x,ty]=bodySurface(profile,z,side),bottom=archBottom(z);p.push(x,Math.max(ty,bottom+.035),z,x*.985,bottom,z);}for(let i=0;i<zs.length-1;i++){const a=start+i*2;if(side===1)ind.push(a,a+1,a+2,a+1,a+3,a+2);else ind.push(a,a+2,a+1,a+1,a+2,a+3);}}
 for(const z of [z0,z1]){const start=p.length/3;for(let i=0;i<=20;i++){const [x,y]=bodySurface(profile,z,i/10-1);p.push(x,y,z,x*.95,.31,z);}for(let i=0;i<20;i++){const a=start+i*2;if(z===z0)ind.push(a,a+1,a+2,a+1,a+3,a+2);else ind.push(a,a+2,a+1,a+1,a+2,a+3);}}
 return [top,geometry(p,ind)];
}
function cabinPoint(profile,z,x,offset=0){const [w,h]=sample(profile,z);return [x*w,1.045+(h-1.045)*(1-.66*Math.abs(x)**5)+offset,z];}
let eyesTexture;
export function eyeTexture(){if(eyesTexture)return eyesTexture;if(typeof document==='undefined')return null;const c=document.createElement('canvas');c.width=512;c.height=256;const ctx=c.getContext('2d');ctx.fillStyle='#fff6df';ctx.fillRect(0,0,512,256);
 for(const x of [150,362]){ctx.fillStyle='#347e88';ctx.beginPath();ctx.ellipse(x,155,42,62,0,0,Math.PI*2);ctx.fill();ctx.fillStyle='#152f3a';ctx.beginPath();ctx.ellipse(x+4,155,25,44,0,0,Math.PI*2);ctx.fill();ctx.fillStyle='#ffffff';ctx.beginPath();ctx.ellipse(x-12,130,12,14,0,0,Math.PI*2);ctx.fill();ctx.strokeStyle='#53352d';ctx.lineWidth=16;ctx.lineCap='round';ctx.beginPath();ctx.moveTo(x-50,64);ctx.quadraticCurveTo(x,25,x+48,64);ctx.stroke();}
 eyesTexture=new T.CanvasTexture(c);eyesTexture.colorSpace=T.SRGBColorSpace;eyesTexture.anisotropy=2;return eyesTexture;}
function polygon(points){const shape=new T.Shape();shape.moveTo(...points[0]);for(const p of points.slice(1))shape.lineTo(...p);shape.closePath();return new T.ShapeGeometry(shape);}
export function sculptedCar(builder,def,paint){
 const kind=def.kind,hyper=['hyper','scifi'].includes(kind),compact=kind==='beetle',rally=kind==='rally',b=builder();const length=compact?.86:hyper?1.08:1;
 const body=profiles.body.map(p=>[...p]),cabin=profiles.cabin.map(p=>[...p]);if(hyper){body.forEach(p=>{p[1]*=1.08;p[2]*=.95;});cabin.forEach(p=>p[2]=1.04+(p[2]-1.04)*.83);}if(compact){cabin.forEach(p=>p[2]=1.04+(p[2]-1.04)*1.15);body[0][2]=1.02;body[1][2]=1.15;body[6][2]=.96;}
 if(rally){cabin[0]=[-1.47,.72,1.56];cabin[1]=[-1.1,.79,1.89];cabin.forEach(p=>p[2]+=.1);body.forEach(p=>p[2]+=.08);}
 if(kind==='stock'){body[0][1]=.83;body[7][1]=.84;body[1][2]=1.16;body[6][2]=.96;cabin[2][0]=-.8;cabin[3][2]=1.79;}
 if(kind==='police'){cabin[1][2]=1.62;cabin[2][0]=-.8;cabin[2][2]=1.92;cabin[3][2]=1.93;body[0][2]=.96;}
 if(kind==='scifi'){cabin[0][2]=1.32;cabin[1][2]=1.56;body[0][1]=1.02;body[7][1]=.79;}
 for(const g of bodyMesh(body))b.add(g,paint,0,0,0,1,1,length);
 b.add(grid(-1.47,.82,48,24,(u,z)=>cabinPoint(cabin,z,u*2-1)),paint,0,0,0,1,1,length);
 // Glazing is sampled from the same surface as the cabin, so it cannot float.
 for(const side of [-1,1])b.add(grid(-1.1,.27,24,8,(u,z)=>cabinPoint(cabin,z,side*(.73+u*.245),.008)),glass,0,0,0,1,1,length);
 b.add(grid(-1.38,-1.01,10,16,(u,z)=>cabinPoint(cabin,z,(u*2-1)*.76,.009)),glass,0,0,0,1,1,length);
 for(const side of [-1,1]){
  const pillar=[];for(let i=0;i<=8;i++)pillar.push(cabinPoint(cabin,-.55,side*(.73+i*.245/8),.014).map((v,k)=>k===2?v*length:v));b.tube(paint,pillar,.023);
  b.box(paint,side*1.08,1.19,.48*length,.32,.17,.34,.08,0,side*.12);
  b.box(new T.Color(paint).multiplyScalar(.65).getHex(),side*1.025,.98,-.58*length,.018,.045,.21,.015);
  const door=[];for(const [z,y] of [[.4,1.06],[.25,.52],[-.55,.43],[-.88,.65],[-.93,1.07]])door.push([side*(sample(body,z)[0]+.008),y,z*length]);b.tube(new T.Color(paint).multiplyScalar(.72).getHex(),door,.008);
  for(const wz of [-1.4,1.38]){const arc=[];for(let i=0;i<=28;i++){const a=i/28*Math.PI,z=wz+Math.cos(a)*.602;arc.push([side*(sample(body,z)[0]+.01),.53+Math.sin(a)*.602,z*length]);}b.tube(paint,arc,.035);}
 }
 // Hand-authored bonnet stripe follows the shaped body rather than a floating box.
 b.add(grid(.85,2.17,30,2,(u,z)=>{const p=bodySurface(body,z,(u*2-1)*.13);p[1]+=.008;p[2]*=length;return p;}),cream);
 b.add(grid(-.7,.18,16,2,(u,z)=>cabinPoint(cabin,z,(u*2-1)*.14,.009)),cream,0,0,0,1,1,length);
 const mouth=new T.Shape();mouth.moveTo(-.54,.09);mouth.bezierCurveTo(-.32,-.17,.32,-.17,.54,.09);mouth.quadraticCurveTo(0,-.025,-.54,.09);b.add(new T.ShapeGeometry(mouth,20),'#642b2b',0,.53,2.258*length);
 b.tube('#f6a68e',[[-.45,.58,2.262*length],[0,.52,2.27*length],[.45,.58,2.262*length]],.018);
 for(const side of [-1,1]){const lamp=polygon([[-.24,-.035],[.17,.055],[.24,.15],[-.17,.1]]);b.add(lamp,cream,side*.72,.77,2.05*length,side,1,1,-.38,side*.25);b.box('#f78e67',side*.65,.83,-2.2*length,.52,.14,.04,.045);b.box(dark,side*.58,.44,-2.24*length,.6,.16,.045,.05);b.add(new T.TorusGeometry(.1,.03,6,16),'#bfc4b5',side*.64,.45,-2.28*length);}
 if(!compact&&kind!=='police'){b.box(paint,0,1.32,-1.98*length,2.1,.105,.36,.045);for(const x of [-.65,.65])b.box(paint,x,1.15,-1.98*length,.09,.3,.12,.025);}
 if(compact){for(const s of [-1,1])b.ball(cream,s*.7,.88,1.94*length,.21,.22,.055);for(let i=0;i<4;i++)b.box(dark,0,1.08-i*.06,-2.13*length,.62,.025,.018,.007);}
 if(kind==='police')for(const s of [-1,1])b.box('#f6e6c3',s*1.027,.82,-.12,.012,.48,.95,.05);
 if(kind==='stock')for(const s of [-1,1])b.box('#f6e6c3',s*1.03,.79,-.12,.012,.4,1.2,.07);
 const roof=sample(cabin,-.4)[1];if(rally){b.box(dark,0,roof+.07,-.4,1.3,.09,.9);b.box('#b5c9b6',0,roof+.2,-.4,1,.2,.6);for(const x of [-.4,0,.4])b.ball('#fff3b2',x,.68,2.2,.15,.15,.07);}
 if(kind==='police'){b.box(dark,0,roof+.09,-.4,1.1,.09,.3);b.box('#f27b7e',-.3,roof+.2,-.4,.43,.15,.27);b.box('#71cae9',.3,roof+.2,-.4,.43,.15,.27);}
 if(kind==='scifi')for(const s of [-1,1]){b.box('#8beef5',s*1.13,.63,0,.025,.07,2.5,.02);b.box(paint,s*1.18,.85,-1.5,.16,.5,.8,.05,0,0,s*.25);}
 if(kind==='hotrod'){b.box('#b9c2be',0,1.2,1.15,.7,.4,.7,.06);for(const s of [-1,1])for(let i=0;i<3;i++)b.cyl('#c7d0ca',s*.4,1.5,.9+i*.24,.07,.09,.45,0,s*.3);}
 const group=new T.Group(),material=new T.MeshStandardMaterial({vertexColors:true,roughness:.78,metalness:0,side:T.DoubleSide});const shell=new T.Mesh(b.geometry(),material);shell.castShadow=true;shell.receiveShadow=true;group.add(shell);
 const windshield=grid(.29,.795,18,20,(u,z)=>cabinPoint(cabin,z,(u*2-1)*.88,.015));windshield.scale(1,1,length);const faceMaterial=new T.MeshStandardMaterial({map:eyeTexture(),color:'#fff9e6',roughness:1,side:T.DoubleSide});const face=new T.Mesh(windshield,faceMaterial);group.add(face);
 const wheels=[];for(const side of [-1,1])for(const z of [-1.4,1.38]){const w=builder();w.add(new T.TorusGeometry(.405,.125,10,28),dark,0,0,0,1,1,1,0,Math.PI/2);w.cyl(dark,0,0,0,.455,.455,.23,0,Math.PI/2,24);w.cyl(cream,side*.14,0,0,.34,.34,.05,0,Math.PI/2,24);w.cyl('#4c4d47',side*.17,0,0,.275,.275,.025,0,Math.PI/2,24);for(let i=0;i<5;i++){const a=i*Math.PI*2/5;w.box(cream,side*.195,Math.sin(a)*.14,Math.cos(a)*.14,.025,.065,.3,.018,-a,0,0);}w.cyl(cream,side*.22,0,0,.095,.095,.035,0,Math.PI/2,16);const wheel=new T.Mesh(w.geometry(),material);wheel.position.set(side*(hyper?1.105:1.045),.53,z*length);wheel.castShadow=true;group.add(wheel);wheels.push(wheel);}
 const flames=[],fm=new T.MeshBasicMaterial({color:'#61e7ff',transparent:true,opacity:.8});for(const s of [-1,1]){const f=new T.Mesh(new T.ConeGeometry(.15,1.6,8),fm);f.position.set(s*.64,.45,-2.9*length);f.rotation.x=-Math.PI/2;f.visible=false;group.add(f);flames.push(f);}group.userData={wheels,flames,def,sculpted:true};return group;
}
