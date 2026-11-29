import * as T from 'three';

// Deliberately authored ring profiles. Unequal ledges and leaning strata give
// rocks an eroded silhouette instead of scaling a sphere or a cone.
export function erodedColumn(width=5,height=18,seed=0,lod=false){
 const profile=[[0,1.14],[.06,1.2],[.12,1.08],[.24,.93],[.29,1.04],[.34,1.01],[.48,.77],[.54,.89],[.58,.9],[.72,.67],[.79,.76],[.84,.7],[.94,.52],[1,.4]],sides=lod?10:20,p=[],uv=[],idx=[];
 for(let row=0;row<profile.length;row++){const [y,r]=profile[row];for(let j=0;j<=sides;j++){const a=j/sides*Math.PI*2,wave=1+.095*Math.sin(a*3+seed)+.055*Math.cos(a*7-seed),lean=Math.sin(y*2.4+seed)*width*.14;p.push(Math.cos(a)*width*r*wave+lean,y*height,Math.sin(a)*width*r*wave*.77+Math.cos(y*4+seed)*width*.12);uv.push(j/sides*1.8,y*height/(width*1.4));if(row<profile.length-1&&j<sides){const k=row*(sides+1)+j;idx.push(k,k+sides+1,k+1,k+1,k+sides+1,k+sides+2);}}}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals();return g;
}

export function erodedArch(half=11,base=0,thickness=2,lod=false){
 const n=lod?18:36,ring=lod?8:12,p=[],uv=[],idx=[];
 for(let i=0;i<=n;i++){const a=i/n*Math.PI,center=new T.Vector3(Math.cos(a)*half,base+Math.sin(a)*(half*.82),0),r=thickness*(1+.17*Math.sin(a*7)+.09*Math.cos(a*13)),out=new T.Vector3(Math.cos(a),Math.sin(a),0);for(let j=0;j<=ring;j++){const b=j/ring*Math.PI*2,edge=r*(1+.08*Math.sin(b*5+a*3));const v=center.clone().addScaledVector(out,Math.cos(b)*edge);v.z+=Math.sin(b)*edge*1.6;p.push(v.x,v.y,v.z);uv.push(a*half/10,b*edge/10);if(i<n&&j<ring){const k=i*(ring+1)+j;idx.push(k,k+ring+1,k+1,k+1,k+ring+1,k+ring+2);}}}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals();return g;
}

// Gabled tile roof: the ridge, eaves, overlapping rows and rounded tile channels
// remain actual geometry, so the roof reads in silhouette from all four sides.
export function tiledRoof(b,x,y,z,w=5,d=5,roof='#d37847',lod=false){
 const p=[],idx=[],uv=[],rows=lod?3:6,cols=lod?6:10,segments=lod?3:5,rise=w*.34;
 const push=(v,u,t)=>{p.push(...v);uv.push(u,t);};
 for(const side of [-1,1])for(let row=0;row<rows;row++)for(let col=0;col<cols;col++){
  const base=p.length/3;
  for(let end=0;end<2;end++)for(let j=0;j<=segments;j++){
   const t=Math.min(1,(row+end*1.08)/rows),a=j/segments*Math.PI,zz=z-d/2+(col+j/segments)*d/cols;
   push([x+side*t*w/2,y+(1-t)*rise+Math.sin(a)*.075+(rows-row)*.008,zz],col/cols+j/segments/cols,t);
  }
  for(let j=0;j<segments;j++){const q=base+j,r=q+segments+1;if(side<0)idx.push(q,r,q+1,q+1,r,r+1);else idx.push(q,q+1,r,q+1,r+1,r);}
 }
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals();b.add(g,roof);
 for(const side of [-1,1])b.tube('#b76d49',[[x+side*w/2,y-.03,z-d/2],[x+side*w/2,y-.03,z+d/2]],.08);
 for(const zz of [z-d/2+.02,z+d/2-.02]){const gable=new T.Shape();gable.moveTo(-w/2,0);gable.lineTo(w/2,0);gable.lineTo(0,rise);gable.closePath();b.add(new T.ShapeGeometry(gable),'#efd1a2',x,y,zz,1,1,1,0,zz<z?Math.PI:0);}
 b.tube('#efb878',[[x,y+rise+.06,z-d/2-.1],[x,y+rise+.06,z+d/2+.1]],.13);
}

export function coastalHouse(b,lod=false){
 const box=(c,x,y,z,w,h,d)=>b.add(new T.BoxGeometry(w,h,d),c,x,y,z);
 // Stucco walls, projecting masonry, shutters, balcony rail and entry stair.
 box('#f3d09a',0,2,0,4,4,4);box('#e9b77f',0,.3,0,4.25,.6,4.25);box('#ffe2ad',0,3.9,0,4.35,.25,4.35);tiledRoof(b,0,4,0,5,5,'#df8757',lod);
 for(const x of [-1.97,1.97])for(let i=0;i<5;i++)box(i%2?'#e7b57d':'#f9daa1',x,.7+i*.6,2.035,.3,.45,.15);
 const door=new T.Shape();door.moveTo(-.45,0);door.lineTo(.45,0);door.lineTo(.45,1.5);door.quadraticCurveTo(0,2.1,-.45,1.5);door.closePath();b.add(new T.ShapeGeometry(door,10),'#3d9a98',0,.35,2.06);
 for(let i=0;i<3;i++)box('#dfba8a',0,.1+i*.12,2.7-i*.17,1.3,.2,1.1-i*.25);
 for(const x of [-1.22,1.22]){box('#fff0c6',x,2.7,2.1,.94,1.3,.18);box('#4b93a3',x,2.7,2.21,.65,1.05,.06);for(const s of [-1,1]){box('#43b6b1',x+s*.5,2.7,2.2,.3,1.2,.1);if(!lod)for(let j=0;j<6;j++)box('#7fd4bd',x+s*.5,2.25+j*.17,2.27,.28,.05,.04);}box('#eac48e',x,2.04,2.25,1.12,.15,.5);}
 if(!lod){box('#bd8a60',0,2.1,-2.4,3.3,.2,1);for(let x=-1.4;x<=1.4;x+=.4)box('#f7dfb1',x,2.6,-2.85,.08,1,.08);box('#fff0c6',0,3.1,-2.85,3.2,.1,.12);box('#b7c775',-1.1,2.2,2.3,.7,.25,.35);for(const x of [-1.3,-1.05,-.8])b.ball('#ee8c91',x,2.45,2.3,.18,.16,.18);}
}

// A continuous bent trunk with exposed roots and branches, topped by individually
// folded leaves. The canopy silhouette is made by leaves, not scaled spheres.
export function leafyTree(b,autumn=false,lod=false){
 const trunk=new T.CatmullRomCurve3([new T.Vector3(0,0,0),new T.Vector3(.2,1.7,0),new T.Vector3(-.2,3.3,.1),new T.Vector3(.3,5,0)]);
 b.add(new T.TubeGeometry(trunk,lod?6:12,.26,7,false),'#9f7650');
 for(let j=0;j<5;j++){const a=j*2.399;b.tube('#916b48',[[Math.sin(a)*.95,.04,Math.cos(a)*.95],[Math.sin(a)*.25,.5,Math.cos(a)*.25],[0,1.1,0]],.14);}
 const p=[],c=[],idx=[],uv=[],n=lod?55:140,pal=(autumn?['#e09a38','#efbe4d','#d27539','#f6cd66']:['#7bb34d','#93c858','#5d9846','#b1d96b']).map(x=>new T.Color(x));
 for(let branch=0;branch<6;branch++){const a=branch*2.399,end=[Math.sin(a)*1.9,3.9+branch*.23,Math.cos(a)*1.8];b.tube('#98704d',[[.1,2.5+branch*.25,0],[end[0]*.5,3.4+branch*.2,end[2]*.5],end],.11);}
 for(let i=0;i<n;i++){
  const a=i*2.399,t=(i+.5)/n,lat=Math.acos(1-2*t),r=2.1*(.8+.2*Math.sin(i*8.7)),cx=Math.sin(lat)*Math.cos(a)*r,cz=Math.sin(lat)*Math.sin(a)*r,cy=4.9+Math.cos(lat)*1.55,sz=lod?.68:.48,rot=a*.7,col=pal[i%4],base=p.length/3;
  for(const [u,v,h] of [[0,-1,0],[-.6,0,0],[0,.25,.16],[.6,0,0],[0,1,0]]){p.push(cx+(u*Math.cos(rot)-v*Math.sin(rot))*sz,cy+h+v*.1,cz+(u*Math.sin(rot)+v*Math.cos(rot))*sz);c.push(col.r,col.g,col.b);uv.push((u+1)/2,(v+1)/2);}
  for(const q of [[0,1,2],[0,2,3],[1,4,2],[2,4,3]])idx.push(...q.map(k=>base+k));
 }
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setAttribute('color',new T.Float32BufferAttribute(c,3));g.setIndex(idx);g.computeVertexNormals();
 // Builder owns vertex colors, split the four leaf palettes into broad bands.
 b.add(g,'#ffffff');
}

export function pineTree(b,lod=false){
 b.cyl('#927252',0,3,0,.1,.35,6,0,0,8);
 for(let row=0;row<6;row++){const y=1.7+row*.8,r=2.2-row*.31,n=lod?5:8;for(let j=0;j<n;j++){const a=j/n*Math.PI*2+row*.45,points=[[0,y+.65,0],[Math.sin(a)*r*.6,y+.1,Math.cos(a)*r*.6],[Math.sin(a)*r,y-.15,Math.cos(a)*r]];b.add(new T.TubeGeometry(new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p))),lod?3:6,lod?.12:.1,4,false),'#497c68');const shape=new T.Shape();shape.moveTo(0,0);shape.lineTo(-.5,.3);shape.lineTo(-.3,.42);shape.lineTo(-.7,.65);shape.lineTo(-.45,.74);shape.lineTo(0,1.5);shape.lineTo(.45,.74);shape.lineTo(.7,.65);shape.lineTo(.3,.42);shape.lineTo(.5,.3);shape.closePath();const g=new T.ExtrudeGeometry(shape,{depth:.12,bevelEnabled:false});b.add(g,row%2?'#c7e5d9':'#ecf6e9',Math.sin(a)*r*.55,y+.05,Math.cos(a)*r*.55,r*.65,.7,r*.65,-.9,a,0);}}
}

export function sailboat(b,lod=false){
 const sections=[[-4,.05,.5],[-3.3,.85,.1],[-1.8,1.65,0],[1.2,1.7,0],[3.5,1.25,.35],[4,.85,.6]],p=[],idx=[];
 for(const [z,w,lift] of sections)for(const [sx,y] of [[-.62,.15],[-1,1.8],[1,1.8],[.62,.15]])p.push(sx*w,y+lift,z);
 for(let i=0;i<sections.length-1;i++)for(let j=0;j<4;j++){const a=i*4+j,c=i*4+(j+1)%4;idx.push(a,a+4,c,c,a+4,c+4);}
 const hull=new T.BufferGeometry();hull.setAttribute('position',new T.Float32BufferAttribute(p,3));hull.setIndex(idx);hull.computeVertexNormals();b.add(hull,'#b88653');
 for(const s of [-1,1])b.tube('#f0c484',sections.map(([z,w,lift])=>[s*w,1.82+lift,z]),.11);
 b.cyl('#a47b4f',0,5,0,.09,.17,9,0,0,8);b.tube('#ad8054',[[0,7.6,-3],[0,7.6,3]],.09);
 for(const side of [-1,1]){const p=[],uv=[],idx=[],n=lod?3:7;for(let y=0;y<=n;y++)for(let z=0;z<=n;z++){const u=z/n,v=y/n;p.push(side*(.12+Math.sin(u*Math.PI)*Math.sin(v*Math.PI)*.65),3+v*4.7,(u-.5)*5*(.8+v*.2));uv.push(u,v);if(y<n&&z<n){const a=y*(n+1)+z;idx.push(a,a+1,a+n+1,a+1,a+n+2,a+n+1);}}const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals();b.add(g,side<0?'#fff3d1':'#f3d3a2');}
 for(const s of [-1,1])b.tube('#dcc39a',[[0,8.6,0],[s*1.25,2,3.5]],.025);
 if(!lod)for(const z of [-2,0,2])for(const s of [-1,1])b.add(new T.TorusGeometry(.18,.055,5,10),'#efc785',s*1.66,1.2,z,1,1,1,0,Math.PI/2);
}

export function launchRamp(width){
 const p=[],uv=[],idx=[],n=10;for(let j=0;j<=n;j++){const t=j/n;for(const s of [-1,1]){p.push(s*width/2,Math.pow(t,1.65)*.35,-7+t*7);uv.push(s<0?0:1,t);if(j<n&&s<0){const a=j*2;idx.push(a,a+2,a+1,a+1,a+2,a+3);}}}const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals();return g;
}
export function rewardStar(){const shape=new T.Shape();for(let i=0;i<10;i++){const a=i*Math.PI/5,r=i%2?.31:.69,x=Math.sin(a)*r,y=Math.cos(a)*r;i?shape.lineTo(x,y):shape.moveTo(x,y);}shape.closePath();const g=new T.ExtrudeGeometry(shape,{depth:.15,bevelEnabled:true,bevelSize:.045,bevelThickness:.04,bevelSegments:2,steps:1});g.translate(0,0,-.075);return g;}

export function dinosaur(b,lod=false){
 // One continuous loft from the tapering tail through the haunches and raised
 // neck into the muzzle. Profiled rings avoid an assembly of oval body blobs.
 const sections=[[-7,.45,.05,.07],[-5.5,.8,.24,.28],[-3.3,1.5,.65,.7],[-2,2.4,1.55,1.45],[0,2.7,1.85,1.55],[1.6,2.9,1.35,1.4],[2.5,4,.65,1.15],[2.8,5.5,.5,1.1],[3,6.6,.65,.9],[3.8,6.8,.8,.65],[4.6,6.65,.55,.4],[4.85,6.6,.08,.12]],p=[],uv=[],idx=[],sides=lod?10:18;
 for(let i=0;i<sections.length;i++){const [z,y,w,h]=sections[i];for(let j=0;j<=sides;j++){const a=j/sides*Math.PI*2;p.push(Math.sin(a)*w,y+Math.cos(a)*h,z);uv.push(j/sides,i/(sections.length-1));if(i<sections.length-1&&j<sides){const k=i*(sides+1)+j;idx.push(k,k+sides+1,k+1,k+1,k+sides+1,k+sides+2);}}}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals();b.add(g,'#92bc6e');
 for(const side of [-1,1]){for(const z of [-1.65,1.1]){const path=new T.CatmullRomCurve3([new T.Vector3(side*1.2,2.7,z),new T.Vector3(side*1.4,1.4,z+.1),new T.Vector3(side*1.45,.38,z+.3)]);b.add(new T.TubeGeometry(path,6,.43,8,false),'#82ac60');for(let toe=0;toe<3;toe++)b.cyl('#cfda9d',side*1.45+(toe-1)*.2,.18,z+.58,.1,.13,.22,0,0,8);}b.ball('#fff5cd',side*.69,6.96,3.8,.16,.23,.2);b.ball('#304d43',side*.8,6.98,3.88,.065,.12,.09);b.tube('#51754a',[[side*.45,6.41,4.25],[side*.27,6.35,4.7],[0,6.34,4.8]],.025);}
 for(let i=0;i<7;i++){const z=-4+i*.8,y=1.5+Math.sin((i+1)/8*Math.PI)*2.9;b.add(new T.ConeGeometry(.23,.55,3),'#b4cf7e',0,y,z,1,1,.6,0,Math.PI/2);}
}
