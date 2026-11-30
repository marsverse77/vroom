import { BufferGeometry, Float32BufferAttribute, Vector3, Color, MeshStandardMaterial, DoubleSide } from 'three';

import { appendClimbMarkers } from './climb-markers.js';

const colors = new Map();
function colorOf(hex) {
  if (!colors.has(hex)) colors.set(hex, new Color(hex));
  return colors.get(hex);
}

// Geometry is written directly into one indexed batch. Local x follows track
// right, y is measured from pavement and z is distance along the lap.
class PassageBatch {
  constructor(track) {
    this.track=track;
    this.positions=[]; this.colors=[]; this.indices=[]; this.motion=[]; this.effect=0;
    this.frames=new Map();
  }
  at(distance) { this.distance=distance; this.frames.clear(); }
  vertex([x,y,z],hex,light=1) {
    let frame=this.frames.get(z);
    if(!frame){frame=this.track.sample(this.distance+z);this.frames.set(z,frame);}
    const c=colorOf(hex), index=this.positions.length/3;
    this.positions.push(frame.p.x+frame.right.x*x,frame.p.y+y,frame.p.z+frame.right.z*x);
    this.colors.push(c.r*light,c.g*light,c.b*light);
    this.motion.push(this.effect, this.effect===1?y+(z+this.distance)*.031:(z+this.distance)*.12+y*.16);
    return index;
  }
  face(points,hex,light=1) {
    const first=this.positions.length/3;
    for(const point of points)this.vertex(point,hex,light);
    for(let j=1;j<points.length-1;j++) this.indices.push(first,first+j,first+j+1);
  }
  // A column with optional taper and lean. Flat faces keep each form readable
  // under both the sunrise and coloured night lighting.
  spar(a,b,r1,r2,hex,n=5) {
    const axis=new Vector3(b[0]-a[0],b[1]-a[1],b[2]-a[2]).normalize();
    const tangent=new Vector3().crossVectors(axis,Math.abs(axis.y)>.9?new Vector3(1,0,0):new Vector3(0,1,0)).normalize();
    const normal=new Vector3().crossVectors(axis,tangent), starts=[],ends=[];
    for(let i=0;i<n;i++){
      const angle=i*2*Math.PI/n, dx=tangent.x*Math.cos(angle)+normal.x*Math.sin(angle),
        dy=tangent.y*Math.cos(angle)+normal.y*Math.sin(angle), dz=tangent.z*Math.cos(angle)+normal.z*Math.sin(angle);
      starts.push([a[0]+dx*r1,a[1]+dy*r1,a[2]+dz*r1]);
      ends.push([b[0]+dx*r2,b[1]+dy*r2,b[2]+dz*r2]);
    }
    for(let i=0;i<n;i++){const j=(i+1)%n;this.face([starts[i],starts[j],ends[j],ends[i]],hex,.83+.17*(i%3)/2);}
    if(r2>0)this.face(ends,hex);
  }
  ribbon(left,right,hex,shade=1) {
    for(let i=1;i<left.length;i++)this.face([left[i-1],right[i-1],right[i],left[i]],hex,shade);
  }
  arch(w,h,base,z,thick,hex,sweep=Math.PI,rotation=0) {
    const outside=[],inside=[],steps=Math.max(7,Math.ceil(sweep*6));
    for(let i=0;i<=steps;i++){
      const a=rotation+sweep*i/steps;
      outside.push([Math.cos(a)*w,base+Math.sin(a)*h,z]);
      inside.push([Math.cos(a)*(w-thick),base+Math.sin(a)*(h-thick),z-.16]);
    }
    this.ribbon(outside,inside,hex);
  }
  finish(){
    if(!this.indices.length)return null;
    const g=new BufferGeometry();
    g.setAttribute('position',new Float32BufferAttribute(this.positions,3));
    g.setAttribute('color',new Float32BufferAttribute(this.colors,3));
    g.setAttribute('passageMotion',new Float32BufferAttribute(this.motion,2));
    g.setIndex(this.indices);g.computeVertexNormals();g.computeBoundingSphere();
    return g;
  }
}

const TAU=2*Math.PI;
const both=[-1,1];
const leafy=['#23775c','#39a064','#65c95e','#b9dd67'];
const blossom=['#dc92a5','#efbbca','#f6ceca','#d88da7'];
const oldgrowth=['#3d6c50','#508263','#557f57','#7c9761'];
const vine=['#638a4c','#91af63','#6c924e','#a2af68'];
const amber=['#ac532f','#d17a34','#f7ae43','#fad266'];

function leaf(b,x,y,z,dx,dy,dz,width,tint) {
  // Two folded faces give these broad leaves a distinct central vein.
  const length=Math.hypot(dx,dz)||1,lx=-dz/length*width,lz=dx/length*width;
  const root=[x,y,z],tip=[x+dx,y+dy,z+dz],ridge=[x+dx*.52,y+dy*.52+width*.5,z+dz*.52];
  const left=[ridge[0]+lx,ridge[1]-width*.6,ridge[2]+lz],right=[ridge[0]-lx,ridge[1]-width*.6,ridge[2]-lz];
  b.face([root,left,tip,ridge],tint,.8);b.face([root,ridge,tip,right],tint);
}

function canopy(b,w,i,palette,type) {
  const world=b.track.theme.id;
  if(world==='sakura')palette=blossom;
  else if(world==='redwood')palette=oldgrowth;
  else if(world==='vineyard')palette=vine;
  const clearance=b.track.jumps.some(r=>b.distance>=r.start-14&&b.distance<r.gapEnd+95)?3.8:0;
  for(const side of both){
    const x=side*(w+2.6+2.1*Math.sin(i*1.61+side)**2),z=side*(2.5+3.2*Math.sin(i*1.7)),top=12.8+(i%3)*1.45+clearance,gold=type==='goldcanopy';
    const branchX=side*w*(.43+.12*Math.sin(i+side)),bark=gold?'#9c623c':['#805f42','#89654a','#785c42'][(i+(side>0?1:0))%3];
    b.spar([x+side*2,-2,z],[x,7.2,z+1.2],2.65,1.35,bark,7);
    b.spar([x,7.2,z+1.2],[branchX,top,z],1.36,.68,bark,6);
    b.spar([branchX,top,z],[side*.4,top+1.2,z+4],.68,.2,bark);
    for(let j=0;j<4;j++){
      const a=j*1.6+i*.7;
      b.spar([x,3,z],[x+Math.cos(a)*4,-.4,z+Math.sin(a)*5],.9,.12,bark);
    }
    for(let row=0;row<3;row++){
      const cx=side*(w+4-row*w*.52),cy=top+1+Math.sin(i+row),cz=z+row;
      for(let j=0;j<7;j++){
        const a=j*TAU/7+i*.57+row, length=5.2+j%3;
        leaf(b,cx,cy,cz,Math.cos(a)*length,-1.6+j%2,Math.sin(a)*length,
          1.8+(j%2)*.45,palette[(row+j+i)%palette.length]);
      }
    }
    // Buttress roots break into narrow ribbons of bark and a fern understory.
    for(let j=0;j<3;j++){
      const dx=(j-1)*.65;
      b.face([[x-side*1.75,.1,z+dx],[x-side*1.02,3.6,z+dx+.1],
        [x-side*.6,6.9,z+dx+.25],[x-side*.97,3.5,z+dx+.33]],j%2?'#b79769':'#a2865b');
      const cx=x+side*(2+j),cz=z-3+j*3,cy=2+(j%2)*1.2;
      b.spar([cx,-.2,cz],[cx,cy,cz],.16,.08,bark,4);
      for(let n=0;n<5;n++){
        const a=n*TAU/5+i+j;
        leaf(b,cx,cy,cz,Math.cos(a)*2.3,.5+n%2*.42,Math.sin(a)*2.3,.65,palette[(j+n)%4]);
      }
    }
    // Underside leaves and overhanging sprays make a canopy visible against the
    // sky from a car-height camera, well above the driveable jump envelope.
    for(let j=0;j<6;j++){
      const px=side*(w*.65+j*.49),pz=z+Math.cos(j*2.1)*3;
      leaf(b,px,top-1.2,pz,-side*(1.2+j%2),-1.1-j%3*.5,2*Math.sin(j+i),.8,palette[(i+j)%4]);
    }
    if(type==='banyan'){
      const vineX=side*(w*.79);
      b.spar([vineX,top-.5,z-2],[vineX+side*.7,9+clearance,z-1],.19,.13,'#51894b');
      b.spar([vineX+side*.7,9+clearance,z-1],[vineX+side*1.5,6.3+clearance,z+.1],.13,.07,'#54924a');
    }
  }
}

function strata(b,w,i,colors,steep=false) {
  for(const side of both){
    const x=w+3.6, depth=13;
    // Cut banks have overhangs, eroded shelves, sloping rims and exposed bands.
    const rows=[[0,0],[.75,.23],[1.6,.31],[.8,.48],[2.1,.58],[1.6,.74],[4.4,.88],[5.2,1]];
    const edge=(k,j)=>{
      const [off,h]=rows[k],t=j/4,n=i*4+j,outline=Math.sin(n*.88+side)*2.5+Math.sin(n*2.7+k*.5)*.73;
      const height=(steep?20:12)+5*Math.sin((i+t)*1.7+side);
      return [side*(x+off+outline), h*height-1.5+Math.sin(n*1.73+side)*(.2+h*1.2),-depth+depth*2*t];
    };
    for(let k=1;k<rows.length;k++)for(let j=0;j<4;j++){
      b.face([edge(k-1,j),edge(k-1,j+1),edge(k,j+1),edge(k,j)],colors[(k-1)%colors.length],.85+.14*Math.sin(j*1.4+i)**2);
    }
    for(let j=0;j<4;j++){
      const a=edge(7,j),c=edge(7,j+1);
      b.face([a,c,[c[0]+side*10,c[1]-2,c[2]],[a[0]+side*10,a[1]-2,a[2]]],colors.at(-1));
    }
    if(steep || i%2===0){
      const x0=side*(w+2.6+Math.sin(i)),z=-6+Math.sin(i+side)*4;
      outcrop(b,x0+side*2,z,2+i%3,2.4,3.7,colors,i+side);
      outcrop(b,x0+side*1.3,z+4.2,1.1,1.3,2.1,colors,i+.5);
    }
  }
}
const sandstone=['#b55437','#d87546','#f7aa63','#b96644','#df8554','#eea369','#fbc68a'];
const blueice=['#398ab0','#74d4e5','#cff8f9','#6dc4df','#a2edfa','#e5fcfa'];
const basalt=['#453d54','#493b52','#664754','#c65b40','#755256','#4d4058'];
const bankColors={
  salt:['#b7ad96','#d6ceba','#e5ddc8','#bfbca9','#eee9d7','#d9d2be','#f7efde'],
  quarry:['#abacaa','#c9c8bb','#dfdfd3','#bcbdb9','#d5d4c8','#ece4d0','#f1edde'],
  geyser:['#ac8776','#dda26d','#f3cc93','#bc927c','#be966f','#d6a375','#e4c492'],
  pyramid:['#b58b4f','#d4aa67','#e3bf7e','#c19761','#dab078','#e5c585','#f1d499'],
};
function canyon(b,w,i,kind){
  const stone=bankColors[b.track.theme.id]??sandstone;
  strata(b,w,i,stone,kind==='redwall');
  if(kind!=='wash')return;
  // Wheel tracks taper in and out at the outer half of the dirt route.
  for(const side of both)for(const dx of [-.67,.67]){
    const left=[],right=[],z0=side*2-10+(i%3)*1.15;
    for(let j=0;j<=6;j++){
      const z=z0+j*2.8,station=i*26+z;
      const x=side*w*.53+dx+1.9*Math.sin(station*.037+side)+.26*Math.sin(station*.16);
      const width=.03+.19*Math.sin(Math.PI*j/6);
      left.push([x-width,.12,z]);right.push([x+width,.12,z]);
    }
    for(let j=1;j<left.length;j++){
      const from=b.distance+left[j-1][2],to=b.distance+left[j][2];
      if(!b.track.jumps.some(r=>to>=r.start&&from<=r.gapEnd))
        b.face([left[j-1],right[j-1],right[j],left[j]],i%2?'#a76b45':'#ac714b');
    }
  }
  for(const side of both){
    const x=side*(w+1),z=side*6;
    b.spar([x,-.4,z],[x,4.8,z],.19,.17,'#9b7650');
    b.face([[x,4.7,z],[x+side*2.6,4.3,z+.3],[x,3.5,z]],i%2?'#fd8f42':'#ffd767');
  }
}

function outcrop(b,x,z,h,rx,rz,colors,seed) {
  const n=9,rows=[[-3,.93],[h*.21,1],[h*.49,.82],[h*.52,.9],[h*.78,.75],[h,.67]];
  function point(j,k){
    const a=j*TAU/n+.16*Math.sin(seed),[y,r]=rows[k],rough=1+.14*Math.sin(j*2.4+seed);
    return [x+Math.cos(a)*rx*r*rough+k*.13,y+Math.sin(j*1.7+seed)*(k===0?0:.5),z+Math.sin(a)*rz*r*rough];
  }
  for(let k=1;k<rows.length;k++)for(let j=0;j<n;j++)
    b.face([point(j,k-1),point((j+1)%n,k-1),point((j+1)%n,k),point(j,k)],colors[(k+j%2)%colors.length],.89+.11*(j%3)/2);
  b.face(Array.from({length:n},(_,j)=>point(j,rows.length-1)),colors.at(-1));
}
function foamPetal(b,x,y,z,r){
  const pts=[];
  for(let j=0;j<8;j++){
    const a=j*TAU/8,scale=1+.13*Math.sin(j*2.5+x);
    pts.push([x+Math.cos(a)*r*scale,y+.17*Math.sin(a),z+Math.sin(a)*r*.56*scale]);
  }
  for(let j=0;j<8;j++)b.face([[x,y+.36*r,z],pts[j],pts[(j+1)%8]],j%3?'#ddfbeb':'#aaf0dc');
}
function cascade(b,w,side,z,top,width,kind,seed){
  // The bank and its bent curtain face downstream and toward the driver. Fine
  // white channels ride on the water, flare out, and end in a scalloped plume.
  const frozen=kind==='icefall',coastal=kind==='cape';
  const colors=frozen?blueice:coastal?['#af7857','#cd9470','#e9b98c','#92a561']:['#45775d','#627f62','#829161','#85a65b'];
  const bank=w+10, lip=w+4.9;
  outcrop(b,side*bank,z+3,top-.25,7.7,width*.77,colors,seed);
  const p=(t,row,advance=0)=>{
    const wiggle=Math.sin(t*11+seed),spread=1+row*.12;
    const xs=[lip+3,lip,lip-1.25,lip-1.6,lip-2.7,lip-3.7],ys=[top-.3,top,top-1.4,top*.56,-1.6,-3.5];
    return [side*(xs[row]+wiggle*.39-advance),ys[row]+Math.sin(t*7+seed)*.33,
      z+(t-.5)*width*spread+(xs[row]-lip)*.9+Math.sin(t*6+seed)*.64];
  };
  b.effect=frozen?0:1;
  for(let j=0;j<9;j++){
    const t=j/9,next=(j+1)/9;
    const c=frozen?['#aadfef','#ccf5f6','#94d1ec'][j%3]:['#53d3d2','#6cd9d4','#9aebe0','#5bcacb'][j%4];
    for(let k=1;k<6;k++)b.face([p(t,k-1),p(next,k-1),p(next,k),p(t,k)],k<2?'#bff5e8':c);
    if(j%3!==0){
      const left=[],right=[];
      for(let k=1;k<=5;k++){left.push(p(t+.022,k,.075));right.push(p(t+.034+k*.004,k,.075));}
      b.ribbon(left,right,frozen?'#eeffff':'#ddfff3');
    }
  }
  b.effect=0;
  for(let j=0;j<7;j++){
    const v=p((j+.5)/7,5);
    foamPetal(b,v[0]-.5*side,v[1]+.3,v[2],1.3+j%3*.6);
    if(!frozen && j%2===0){
      leaf(b,v[0],v[1],v[2],-side*(1.2+j%3),2+j%2,.7,.4,'#c2f3e7');
      foamPetal(b,v[0]-side*2,v[1]+.5,v[2]-.8,1.35);
    }
  }
}
function water(b,w,i,kind){
  const side=i%3===1?-1:1,offset=Math.sin(i*2.1)*4;
  const top=9+5*(1+Math.sin(i*1.92))+(kind==='icefall'?2:0);
  // Isolated waterfalls and receding headlands leave open views of the valley.
  if(i%3!==2)cascade(b,w+2.6,side,offset,top,8+i%3*2.5,kind,i);
  const opposite=-side,colors=kind==='icefall'?blueice:kind==='cape'?sandstone:['#578165','#7c986c','#8ba670'];
  outcrop(b,opposite*(w+13),offset+4,5+i%3*1.7,5.5,7,colors,i);
}
function lowerRiver(b,w,kind){
  b.effect=1;
  for(let j=0;j<16;j++){
    const x=(j-8)*(w+16)/8,x2=x+(w+16)/8+.02;
    const y=-1.8,crest=2+1.2*Math.sin(j*.88),next=2+1.2*Math.sin((j+1)*.88);
    b.face([[x,y-.1,-7],[x2,y-.1,-7],[x2,y,next],[x,y,crest]],j%3?'#59cece':'#8de5d9');
    b.face([[x,y,crest],[x2,y,next],[x2,y-.8,next+1],[x,y-.8,crest+1]],'#d4fff0');
    b.face([[x,y-.8,crest+1],[x2,y-.8,next+1],[x2+.15,-20,4.5],[x-.2,-20,4.5]],j%3?'#7cdbd7':'#bcf3e7');
    if(j%3===0)foamPetal(b,x,y+.13,crest-.7,.85);
  }
  b.effect=0;
  cascade(b,w,-1,0,kind==='icefall'?19:24,15,kind,3.6);
}
function surf(b,w,i){
  for(let row=0;row<2;row++){
    const crest=[],lip=[],foam=[];
    for(let j=0;j<=9;j++){
      const z=(j-4.5)*2.6,peak=Math.sin(j*Math.PI/9),x=-w-5-row*5.5-peak;
      crest.push([x,-3+peak*(3.4+row),z]);lip.push([x-3,-4,z]);
      foam.push([x+.8,-3.2+peak*(3.5+row),z]);
    }
    b.ribbon(lip,crest,row?'#229db1':'#39b9be');b.ribbon(crest,foam,'#e0fff1');
  }
  const x=w+3;
  b.spar([x,-.2,3],[x+.55,5.2,3],.14,.10,'#b57b48');
  b.face([[x+.5,5.2,3],[x+3,4.9,3],[x+2,4.2,3],[x+.4,3.8,3]],i%2?'#ed8150':'#fcd568');
}

function vortex(b,w,i){
  const r=w+6,cy=8.4,z0=-9,z1=9,phase=i*.72;
  for(let j=0;j<14;j++){
    const a=phase+j*TAU/14,step=TAU/14;
    const p=(angle,z,rad)=>[Math.cos(angle)*rad,cy+Math.sin(angle)*(rad*.85),z];
    const colors=['#674ca1','#8056ae','#57569c','#524685'];
    b.face([p(a,z0,r+3),p(a+step,z0,r+3),p(a+step+.72,z1,r+2.1),p(a+.72,z1,r+2.1)],colors[(j+i)%4]);
    if(j%2===0){
      b.effect=2;
      b.face([p(a,z0,r),p(a+.045,z0,r),p(a+.765,z1,r),p(a+.72,z1,r)],j%4?'#71e9ff':'#e19af8');
      b.face([p(a+.09,z0,r+.1),p(a+.115,z0,r+.1),p(a+.835,z1,r+.1),p(a+.81,z1,r+.1)],'#b6d9ff');
      b.effect=0;
    }
  }
  b.arch(r+1,(r+1)*.85,cy,0,.32,'#9addff',TAU);
  for(let j=0;j<3;j++)b.arch(r+1.3,(r+1.3)*.85,cy,-.28,.86,j%2?'#90ffff':'#df9bff',.75,phase+j*TAU/3);
}

function gem(b,x,z,height,radius,palette,tilt=0,base=-.4){
  const n=5,top=[x+tilt,base+height,z+.35],ring=[],foot=[];
  for(let j=0;j<n;j++){
    const a=j*TAU/n+.22;
    ring.push([x+tilt*.62+Math.cos(a)*radius,base+height*.68,z+Math.sin(a)*radius]);
    foot.push([x+Math.cos(a)*radius*.72,base,z+Math.sin(a)*radius*.72]);
  }
  for(let j=0;j<n;j++){const k=(j+1)%n;
    b.face([foot[j],foot[k],ring[k],ring[j]],palette[j%palette.length]);
    b.face([ring[j],ring[k],top],palette[(j+1)%palette.length]);
  }
}
function vault(b,w,i,type){
  const ice=type==='icevault',palette=ice?['#64c9df','#a0e8ec','#93cfef','#d2fcff']:['#8056ad','#ac78bc','#6b5fa8','#64b6c4'];
  const radius=w+4,roof=13.7;
  for(let j=0;j<8;j++){
    const a=j*Math.PI/8,end=(j+1)*Math.PI/8;
    const p=(t,z)=>[Math.cos(t)*(radius+.4*Math.sin(z*.12+i)),1+Math.sin(t)*roof,z];
    b.face([p(a,-11),p(end,-11),p(end,11),p(a,11)],palette[(i+j)%4],.86);
  }
  for(const side of both)for(let j=0;j<4;j++)
    gem(b,side*(w+3.2+(j%2)*2),-8+j*5.4,6+(i+j)%4*2.3,1.4+j%2,palette,side*(j%3-1));
  b.arch(radius-.6,roof-.6,1,0,.3,ice?'#d9ffff':'#93f6ee');
}
function wire(b,a,c,drop,color,r=.08){
  const mid=[(a[0]+c[0])/2,(a[1]+c[1])/2-drop,(a[2]+c[2])/2];
  b.spar(a,mid,r,r,color,4);b.spar(mid,c,r,r,color,4);
}
function cloth(b,points,color){
  const [a,c,d]=points,mid=[(a[0]+c[0])/2,(a[1]+c[1])/2,(a[2]+c[2])/2+.7];
  b.face([a,mid,d],color,.85);b.face([mid,c,d],color);
}
function festa(b,w,i,kind){
  const market=kind==='lanterns',kite=kind==='kites',h=kite?14:11.3;
  const colors=market?['#f9ae60','#fb6484','#78e5ea']:kite?['#f576a3','#66ccdd','#f8c859']:['#ffd064','#ea756a','#61c5ae'];
  for(const side of both){
    b.spar([side*(w+2),-.5,0],[side*(w+2),h,0],market?.48:.24,.16,market?'#394b68':'#98765a');
    if(market){
      const x=side*(w+5);
      b.face([[x-2.8,4.5,-6],[x+3.5,4.5,-6],[x+3.5,6,-2],[x-2.8,6,-2]],colors[(i+1)%3]);
      for(let j=0;j<6;j++){
        const xx=x-2.8+j;
        b.face([[xx,4.5,-6],[xx+.9,4.5,-6],[xx+.82,3.9,-6],[xx+.15,3.9,-6]],colors[(i+j)%3]);
      }
    }
  }
  wire(b,[-w-2,h,0],[w+2,h,1],1.5,'#5c685e');
  for(let j=0;j<7;j++){
    const t=(j+.5)/7,x=(2*t-1)*(w+2),y=h-1.5*(1-Math.abs(t*2-1)),c=colors[(i+j)%3];
    if(market){
      b.spar([x,y,0],[x,y-1.1,0],.04,.06,'#546477');
      b.spar([x,y-1.1,0],[x,y-1.7,0],.55,1.04,c,7);
      b.spar([x,y-1.7,0],[x,y-2.9,0],1.04,.62,c,7);
      b.spar([x,y-2.9,0],[x,y-3.45,0],.13,.06,'#ffd079');
    }else if(kite){
      const lift=4+j%3,dx=Math.sin(i+j)*2;
      wire(b,[x,y,0],[x+dx,y+lift,2],.3,'#abc1c4',.035);
      cloth(b,[[x+dx-1.8,y+lift+1,2],[x+dx,y+lift+3.3,2],[x+dx,y+lift-1.1,2]],c);
      cloth(b,[[x+dx,y+lift+3.3,2],[x+dx+1.6,y+lift+1,2],[x+dx,y+lift-1.1,2]],colors[(j+1)%3]);
    }else cloth(b,[[x-.72,y,.12],[x+.72,y,.12],[x+.18,y-1.65,.58]],c);
  }
}
function truss(b,w,i,kind){
  const metro=kind==='metrodeck',space=kind==='gantry',trestle=kind==='trestle';
  const steel=space?'#586f95':metro?'#554766':trestle?'#9e6038':'#b68e67';
  const trim=b.track.theme.assetFamily!==b.track.theme.id?b.track.theme.accent:space?'#6cf0f5':metro?'#fb7cce':trestle?'#ffc078':'#cbe1dd';
  const h=space?15:metro?12.3:12,step=metro?14:12;
  for(const side of both){
    const x=side*(w+2.4);
    b.spar([x,-1,-step],[x,h,-step],.7,.48,steel,4);
    b.spar([x,-.2,-step],[x,h-1,step],.23,.23,steel,4);
    b.spar([x,1,step],[x,h-1,-step],.23,.23,steel,4);
    b.spar([x,h,-step],[x,h,step],.65,.65,steel,4);
    b.spar([x-side*.25,h-.9,-step],[x-side*.25,h-.9,step],.10,.10,trim,4);
    if(!metro && !space)for(const z of [-6,0,6])b.spar([x,0,z],[x,h-1,z],.22,.19,steel,5);
  }
  if(!trestle){
    b.spar([-(w+2.4),h,0],[w+2.4,h,0],.7,.7,steel,4);
    if(metro || kind==='avalanche')for(let j=0;j<4;j++){
      const z=-step+j*step*.5;
      b.face([[-w-4,h+.3,z],[w+4,h+.3,z+1],[w+4,h+.4,z+step*.5],[-w-4,h+.4,z+step*.5]],kind==='avalanche'?'#d3eaf0':i%2?'#736681':'#675873');
    }
    if(space)for(const side of both)
      b.spar([side*(w+2),h-4.5,0],[side*(w-1.8),h,0],.26,.22,trim,5);
  }else b.spar([-(w+2.4),h-1,0],[w+2.4,h-1,0],.35,.4,steel,4);
}
function sails(b,w,i,kind){
  const solar=kind==='solarsail',pirate=kind==='regatta',rig=kind==='rigging';
  for(const side of both){
    const x=side*(w+(rig?2.5:5)),h=14+(i%3)*1.5,z=side*4;
    b.spar([x,-3,z],[x,h+2,z],.42,.17,solar?'#7389a6':'#986c49');
    if(solar){
      for(let row=0;row<3;row++)for(let j=0;j<4;j++){
        const a=z-6+j*3,h0=6+row*2.6;
        b.face([[x,h0,a],[x+side*1.5,h0+2.5,a],[x+side*1.5,h0+2.5,a+2.85],[x,h0,a+2.85]],(row+j)%2?'#5252af':'#569acb');
      }
    }else{
      for(let k=0;k<2;k++){
        const y=h-k*5;
        b.spar([x,y,z-4],[x,y,z+4],.12,.14,'#ac8258');
        const tint=pirate?(i%2?'#f9dd97':'#d8755d'):'#f5d49c';
        b.face([[x,y,z-3.8],[x,y,z+3.8],[x-side*1.8,y-3,z+3.1],[x-side*1.8,y-3,z-3.1]],tint);
        b.face([[x-side*1.8,y-3,z-3.1],[x-side*1.8,y-3,z+3.1],[x,y-4,z+2.9],[x,y-4,z-2.9]],tint,.85);
      }
      wire(b,[x,h+1,z],[x+side*3,0,z+9],.5,'#b18a63',.10);
      if(rig)wire(b,[x,h+1,z],[0,12,0],1,'#bd9b79',.1);
    }
  }
}
function shoots(b,w,i,kind){
  const kelp=kind==='kelp',snow=kind==='snowforest',fern=kind==='fernvalley';
  const redwood=b.track.theme.id==='redwood',grass=b.track.theme.id==='safari'?['#a2a554','#bcb764','#d8bd6a','#c8ab5e']:leafy;
  for(const side of both)for(let k=0;k<(fern?3:4);k++){
    const x=side*(w+2.5+k%2*5),z=(k-1.5)*5+side*2,h=5+(i+k)%4*2.2;
    if(kelp){
      const verts=[];
      for(let j=0;j<7;j++)verts.push([x+Math.sin(j*.8+i+k)*1.1,j*h/6,z+Math.sin(j*.6+i)]);
      const edges=verts.map(([px,py,pz],j)=>[px+Math.sin(Math.PI*j/6)*1.25+.05,py+.25,pz+.45]);
      b.ribbon(verts,edges,['#3eafa4','#6bb681','#4b9986'][k%3]);
      for(let j=1;j<6;j++)leaf(b,...verts[j],Math.cos(j*3)*1.5,1.2,Math.sin(j),.47,'#7ec78a');
    }else if(snow){
      b.spar([x,-1,z],[x,h,z],.42,.18,redwood?'#975f45':'#766953');
      for(let j=0;j<3;j++){
        const y=h*(.18+j*.22),r=2.7-j*.55;
        b.spar([x,y,z],[x,y+h*.44,z],r,0,redwood?oldgrowth[j]:j%2?'#9bbfb1':'#66998c',7);
        b.spar([x,y+h*.16,z],[x,y+h*.46,z],r*.7,0,redwood?'#648e69':'#ecfaf0',7);
      }
    }else if(fern){
      b.spar([x,-.5,z],[x,h*.5,z],.65,.36,'#8a7950');
      for(let j=0;j<6;j++){
        const a=j*TAU/6+i;
        const dx=Math.cos(a)*3.5,dz=Math.sin(a)*3.5;
        leaf(b,x,h*.5,z,dx,1.9,dz,.65,grass[j%4]);
        for(let m=1;m<=2;m++)for(const edge of both){
          const t=m/3;
          leaf(b,x+dx*t,h*.5+1.9*t,z+dz*t,dx*.2-dz*.27*edge,.4,dz*.2+dx*.27*edge,.28,grass[(j+m)%4]);
        }
      }
    }
  }
}
function towers(b,w,i,kind){
  const ice=kind==='seracs',lunar=kind==='craterrim',lava=kind==='lavaflow',wafer=kind==='wafers';
  for(const side of both){
    if(wafer){
      const x=side*(w+4.4),h=12+(i%3)*2.3;
      const tip=x+side*1.2;
      b.face([[x,0,-10],[x,0,9],[tip,h,9],[tip,h,-10]],'#dfa56e');
      for(let j=0;j<5;j++){
        const y=h*(j+.25)/5,xx=x+side*(y/h*1.2-.08);
        b.face([[xx,y,-10],[xx,y,9],[xx,y+.5,9],[xx,y+.5,-10]],j%2?'#fae19b':'#f6c2a5');
        b.spar([xx-side*.12,1,-9+j*3],[tip-side*.2,h-1,-4+j*3],.09,.09,'#af734e',4);
      }
    }else if(lunar){
      const x=side*(w+14),h=3+i%3;
      for(let k=0;k<8;k++){
        const a=k*TAU/8,n=(k+1)*TAU/8;
        const edge=(ang,r,y)=>[x+Math.cos(ang)*r,y,Math.sin(ang)*r*.66];
        b.face([edge(a,12,0),edge(n,12,0),edge(n,8,h+.5*Math.sin(k)),edge(a,8,h)],'#b0a0be');
        b.face([edge(a,8,h),edge(n,8,h+.5*Math.sin(k)),edge(n,4,.4),edge(a,4,.4)],'#806f9d');
      }
    }else{
      for(let j=0;j<4;j++){
        const x=side*(w+3.5+j%2*2),z=-10+j*6.5,h=5+(i+j+1)%5*2.4;
        const palette=ice?blueice:lava?basalt:['#7252a8','#a67bd1','#7184c5','#80d1d5','#c29bde'];
        if(lava){
          b.spar([x,-2,z],[x,h,z],2.7,2.4,palette[j%palette.length],6);
          b.spar([x,h-.55,z],[x,h+.1,z],2.44,2.4,'#ff9756',6);
        }else gem(b,x,z,h,1.6+j%2,palette,side*(j-1));
      }
    }
  }
  if(lava) {
    const edge=w+1.2,side=i%2?1:-1;
    const left=[[side*edge,.18,-9],[side*(edge+.7),.17,-1],[side*edge,.18,8]];
    b.ribbon(left,left.map(([x,y,z])=>[x+side*.7,y,z]),'#ffad58');
  }
}
function candyRainbow(b,w,i,kind){
  const candy=kind==='taffy',colors=candy?['#f196ad','#ffdfc5','#d9a1d3']:['#f7a2c3','#fbd190','#a3e1ca','#92cce9','#b59eed'];
  if(candy){
    for(const side of both){
      const x=side*(w+2.5);
      for(let j=0;j<6;j++)b.spar([x,j*2,0],[x,(j+1)*2,0],.78,.78,colors[(j+i)%2],8);
    }
  }
  for(let k=0;k<colors.length;k++)b.arch(w+3+k*.58,10.7+k*.58,candy?3:5,k*.2,.59,colors[k]);
  for(const side of both)leaf(b,side*(w+2),3,0,side*2,1.4,3.4,1.7,colors[(i+1)%colors.length]);
}
function frameRibs(b,w,i,kind){
  const wreck=kind==='wreck',bone=kind==='fossil',color=wreck?'#9e796e':'#ecd8ad';
  const z=i%2?-2:2;
  for(const side of both){
    const points=[[side*(w+3),-2,z+3],[side*(w+2.4),2,z+1],[side*(w+2.5),6.4,z],[side*w,10,z-1],[side*(w*.5),13,z-2],[side*(w*.16),13.5,z-2.5]];
    for(let j=1;j<points.length;j++)b.spar(points[j-1],points[j],.93-j*.11,.89-j*.11,color,bone?7:4);
    if(wreck){
      for(let j=0;j<3;j++){
        const y=2+j*2.1,x=side*(w+2.5-j*.25);
        b.face([[x,y,-11],[x,y,10],[x,y+.76,9],[x,y+.55,-9]],j%2?'#c28d70':'#896e63');
      }
    }
  }
  if(bone){
    b.spar([0,13.9,-8],[0,13.9,8],.63,.63,'#c7ad8a',7);
    b.spar([0,13.9,z-3],[0,15.7,z-4],.46,.05,'#e3cba5',6);
  }
}
function machine(b,w,i,kind){
  for(const side of both){
    const x=side*(w+4.2),z=side*2,palette=['#f57d5f','#5cbcd6','#f1bd50','#9383cb'];
    if(kind==='gears'){
      const ring=[],hole=[];
      for(let j=0;j<=48;j++){
        const a=j/48*TAU,outer=(j%4===1||j%4===2)?4.8:4.1;
        ring.push([x,7+Math.cos(a)*outer,z+Math.sin(a)*outer]);
        hole.push([x+.2,7+Math.cos(a)*1.65,z+Math.sin(a)*1.65]);
      }
      b.ribbon(ring,hole,palette[i%4]);
      b.spar([x,0,z],[x,7,z],.64,.42,'#ba975f');
      b.spar([x-side*1.2,7,z],[x+side*1.2,7,z],.75,.75,palette[(i+1)%4],8);
    }else if(kind==='marblerun'){
      const top=w+3.2, h=7+2*Math.sin(i*1.1);
      for(let j=0;j<2;j++){
        const a=side*top+side*j*1.8;
        b.spar([a,h-.9,-13],[a,h+1,13],.38,.38,palette[(i+j)%4],7);
      }
      b.spar([side*top,-2,0],[side*top,h+.7,0],.57,.5,'#f5c46a',6);
      if(side===1)b.arch(w+4,16.2,1,0,.75,palette[(i+2)%4]);
    }else if(kind==='lander'){
      for(let k=0;k<3;k++){
        const xx=x+side*(k-1)*2,zz=z+(k%2?3:-2);
        b.spar([xx,-1,zz],[x,5,z],.15,.21,'#caccdd');
        b.spar([xx,-.15,zz],[xx,.30,zz],.8,.7,'#d9af69',6);
      }
      b.spar([x,3.4,z],[x,5.6,z],2.6,2.2,'#e3b666',8);
      b.spar([x,5.6,z],[x,7.7,z],2.2,1.35,'#b6c9d7',6);
      b.spar([x,7.5,z],[x,10.2,z],.12,.07,'#98d9e7');
    }else if(kind==='motel'){
      b.spar([x,-.4,z],[x,8,z],.34,.25,'#7ba5a1');
      const X=d=>x+side*d;
      b.face([[X(-2.1),6.5,z],[X(2.5),7.2,z],[X(3.9),8.5,z],[X(1.4),9.1,z],[X(-2.2),8.6,z]],i%2?'#52b8b4':'#e77565');
      b.spar([X(-1.9),7.7,z-.1],[X(2),8.1,z-.1],.09,.09,'#ffe8aa');
      b.face([[X(2),7.5,z-.12],[X(3.1),8.2,z-.12],[X(1.9),8.5,z-.12]],'#ffe6a6');
    }else if(kind==='comets'){
      gem(b,x,z,4.9,1.7,['#ab9fea','#80dce5','#eed5ef','#9592db'],side*1.2,7+i%4);
      for(let j=0;j<3;j++){
        const h=9.8+i%4+j*.38;
        b.face([[x,h,z],[x+side*2,h+1.3,z+4],[x+side*(9+j*2),h+6+j,z+18]],j%2?'#8acde4':'#b297e5');
      }
    }
  }
}
const spacing={banyan:18.5,goldcanopy:19,orchard:24,cascade:40,cape:44,icefall:42,surf:23,vortex:18,
  redwall:26,wash:26,basalt:26,geodes:23,seracs:23,kites:30,lanterns:23,fair:30,
  crystalvault:22,icevault:22,fossil:14,wreck:18,regatta:30,rigging:27,solarsail:26,gantry:24,
  metrodeck:28,avalanche:24,trestle:24,kelp:21,snowforest:23,fernvalley:25,craterrim:26,
  lavaflow:24,wafers:20,taffy:26,prism:26,gears:25,marblerun:26,lander:30,motel:29,comets:25};

function moduleMesh(b,w,i,kind){
  switch(kind){
    case 'banyan':case 'goldcanopy':case 'orchard':return canopy(b,w,i,kind==='banyan'?leafy:kind==='goldcanopy'?amber:['#538e58','#83ab57','#b2cc69','#91b75c'],kind);
    case 'redwall':case 'wash':return canyon(b,w,i,kind);
    case 'cascade':case 'cape':case 'icefall':return water(b,w,i,kind);
    case 'surf':return surf(b,w,i);
    case 'vortex':return vortex(b,w,i);
    case 'crystalvault':case 'icevault':return vault(b,w,i,kind);
    case 'kites':case 'fair':case 'lanterns':return festa(b,w,i,kind);
    case 'metrodeck':case 'avalanche':case 'gantry':case 'trestle':return truss(b,w,i,kind);
    case 'regatta':case 'rigging':case 'solarsail':return sails(b,w,i,kind);
    case 'kelp':case 'snowforest':case 'fernvalley':return shoots(b,w,i,kind);
    case 'basalt':return strata(b,w,i,basalt,true);
    case 'geodes':case 'seracs':case 'craterrim':case 'lavaflow':case 'wafers':return towers(b,w,i,kind);
    case 'prism':case 'taffy':return candyRainbow(b,w,i,kind);
    case 'fossil':case 'wreck':return frameRibs(b,w,i,kind);
    case 'comets':case 'gears':case 'marblerun':case 'lander':case 'motel':return machine(b,w,i,kind);
    default:throw new Error('Missing track passage '+kind);
  }
}
export function passageGeometry(track,start,end){
  let batch=null;
  for(const section of track.passages){
    if(section.end<=start||section.start>=end)continue;
    const step=spacing[section.kind];
    const first=Math.max(0,Math.ceil((start-section.start)/step));
    for(let i=first;section.start+i*step<Math.min(section.end,end);i++){
      if(!batch)batch=new PassageBatch(track);
      batch.at(section.start+i*step);moduleMesh(batch,track.theme.width/2,i,section.kind);
    }
  }
  if(['beach','jungle','ice'].includes(track.theme.id)){
    const jump=track.jumps[1],lip=(jump.s+jump.gapEnd)/2;
    if(lip>=start&&lip<end){if(!batch)batch=new PassageBatch(track);batch.at(lip);lowerRiver(batch,track.theme.width/2,track.theme.id==='ice'?'icefall':track.theme.id==='beach'?'cape':'cascade');}
  }
  appendClimbMarkers(track,start,end,()=>batch??=new PassageBatch(track));
  return batch?.finish()??null;
}

export function passageMaterial(){
  const material=new MeshStandardMaterial({vertexColors:true,roughness:.91,side:DoubleSide});
  const clock={value:0};
  material.onBeforeCompile=shader=>{
    shader.uniforms.passageTime=clock;
    shader.vertexShader=shader.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec2 passageMotion; varying vec2 vPassage;')
      .replace('#include <begin_vertex>','#include <begin_vertex>\nvPassage=passageMotion;');
    shader.fragmentShader=shader.fragmentShader
      .replace('#include <common>','#include <common>\nuniform float passageTime; varying vec2 vPassage;')
      .replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
        float shimmer=.5+.5*sin(vPassage.y*1.5+passageTime*1.8);
        float flowing=step(.5,vPassage.x);
        totalEmissiveRadiance+=vColor*(.23+flowing*(.35+.32*shimmer));
      `);
  };
  material.onBeforeRender=()=>{clock.value=(performance.now()%1000000)*.001;};
  return material;
}
