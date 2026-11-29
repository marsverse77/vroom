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
 const n=lod?3:6;for(const s of [-1,1]){for(let row=0;row<n;row++){const t=(row+.5)/n,xx=x+s*t*w/2,yy=y+(1-t)*w*.38;for(let col=0;col<(lod?4:8);col++){const zz=z+(col/(lod?4:8)-.5)*d+d/(lod?4:8)/2;b.add(new T.CylinderGeometry(.16,.16,w/n/2+.18,6,1,false,Math.PI,Math.PI),roof,xx,yy,zz,1,1,d/(lod?4:8)/.32,0,0,s*(Math.PI/2+.65));}}}
 b.tube('#efb878',[[x,y+w*.4,z-d/2-.1],[x,y+w*.4,z+d/2+.1]],.18);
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
