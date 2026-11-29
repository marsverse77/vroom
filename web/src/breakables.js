// Road props are assembled from the same colored pieces that fly apart on contact.
// Only the intact, merged mesh is drawn until a racer actually hits the object.
import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { builder } from './models.js';

const cream = '#fff1bb', ink = '#2c394e', wood = '#aa663b', gold = '#ffc451';
const metal = '#75859b', mint = '#4ee6d4', berry = '#dc5098';
const fullTurn = Math.PI * 2;
const beam = (b, c, x, y, z, w, h, d, tilt = 0) =>
  b.add(new T.BoxGeometry(w, h, d), c, x, y, z, 1, 1, 1, 0, 0, tilt);
function ring(b, c, x, y, z, radius, width, upright = false) {
  b.add(new T.TorusGeometry(radius, width, 5, 16), c, x, y, z, 1, 1, 1, upright ? 0 : Math.PI / 2);
}
function plaque(b, c, polygon, x, y, z, size = 1, depth = .08, angle = 0) {
  const shape = new T.Shape(polygon.map(([a, v]) => new T.Vector2(a, v)));
  shape.closePath();
  b.add(new T.ExtrudeGeometry(shape, {depth, bevelEnabled:false}), c, x, y, z, size, size, 1, 0, 0, angle);
}
const star = Array.from({length:10}, (_, i) => {
  const a = i * Math.PI / 5, r = i % 2 ? .45 : 1;
  return [Math.sin(a) * r, Math.cos(a) * r];
});
const chevron = [[-.7,.4],[0,.4],[.65,0],[0,-.4],[-.7,-.4],[-.18,0]];
const bolt = [[.05,.92],[-.65,-.05],[-.04,-.05],[-.25,-.9],[.7,.18],[.13,.18]];
const leaf = [[0,-.55],[-.58,.06],[-.3,.53],[.15,.72],[.58,.67],[.41,.12]];

function tires(part) {
  for (let i = 0; i < 3; i++) part(b => {
    const y = .26 + i * .44, x = i === 1 ? .22 : -.1;
    ring(b, '#405266', x, y, 0, .60, .23);
    ring(b, '#a9bcc4', x, y + .205, 0, .54, .037);
    ring(b, i === 1 ? mint : '#8b9ba9', x, y + .12, 0, .799, .027);
    for (let j = 0; j < 10; j++) {
      const a = j * fullTurn / 10;
      b.add(new T.BoxGeometry(.18,.19,.065), '#52647b', x + Math.sin(a)*.81, y, Math.cos(a)*.81, 1,1,1, 0,a,.27);
    }
  });
}

const signColors = {
  windmillSign: ['#346b58', cream], surveySign: ['#f49f43', ink], neonSign: ['#80409f', mint],
  slalomSign: ['#315493', '#fbf9f2'], dinerSign: ['#ee5d6c', cream]
};
function sign(part, kind) {
  const [back, paint] = signColors[kind];
  part(b => {
    b.cyl(ink,0,.1,0,.54,.68,.2);
    b.cyl(metal,0,.68,0,.095,.13,1.14);
    b.cyl(paint,0,.5,0,.14,.14,.21);
  });
  part(b => {
    const outline = kind === 'surveySign' ? [[0,-.8],[-.87,0],[0,.8],[.87,0]]
      : [[-.94,-.28],[-.75,-.56],[.62,-.56],[1,.02],[.65,.56],[-.74,.56],[-.94,.36]];
    plaque(b, cream, outline, 0,1.46,-.1);
    plaque(b, back, outline, 0,1.46,-.15,.89);
    if (kind === 'windmillSign') {
      for (let i=0;i<4;i++) {
        const a=i*Math.PI/2+.35;
        beam(b,paint,Math.sin(a)*.17,1.46+Math.cos(a)*.17,-.19,.12,.33,.04,-a);
      }
    } else if (kind === 'dinerSign') {
      plaque(b,paint,star,0,1.46,-.195,.34);
      for(const x of [-.62,.62]) beam(b,paint,x,1.48,-.19,.22,.07,.04);
    } else {
      const icon=kind==='neonSign'?bolt:chevron;
      plaque(b,paint,icon,0,1.46,-.195,kind==='neonSign'?.41:.66);
    }
  });
}

function cones(part) {
  for (const [x,z] of [[-.5,.18],[.45,-.14]]) part(b => {
    beam(b,ink,x,.09,z,.90,.18,.90);
    b.cyl('#ff8437',x,.73,z,.09,.38,1.19,0,0,12);
    for(const y of [.56,.98]) {
      const r=.38-(y-.135)*.24;
      b.cyl(cream,x,y,z,r-.014,r+.037,.16,0,0,12);
    }
  });
}

const crateCargo = {appleCrate:['#e44c42','#a7c94e'],coconutCrate:['#8b4d32','#b27644'],supplyCrate:['#5c7794','#a0c9d6']};
function crate(part, kind) {
  for(const side of [-1,1]) part(b=>{
    for(const y of [.24,.61]) {
      beam(b,wood,0,y,side*.51,1.63,.29,.12);
      beam(b,'#df9c5b',side*.77,y,0,.12,.29,.96);
    }
    beam(b,'#efba77',0,.43,side*.59,1.48,.115,.07,side*.25);
    for(const x of [-.62,.62]) beam(b,ink,x,.67,side*.58,.055,.055,.055);
  });
  const colors=crateCargo[kind];
  for(const [i,[x,y,z]] of [[-.39,.81,-.14],[.34,.84,.10],[.02,1.2,-.04]].entries()) part(b=>{
    if(kind==='supplyCrate'){
      b.cyl(colors[i%2],x,y,z,.24,.24,.52,0,0,8);
      b.cyl(gold,x,y+.15,z,.255,.255,.08,0,0,8);
    } else {
      b.add(new T.IcosahedronGeometry(1,1),colors[i%2],x,y,z,.32,.33,.31);
      if(kind==='appleCrate'){
        b.cyl(wood,x+.035,y+.31,z,.03,.04,.15,0,-.22,6);
        plaque(b,'#689e45',leaf,x+.12,y+.35,z-.04,.16);
      } else for(const dx of [-.055,.055]) b.ball(ink,x+dx,y+.08,z-.28,.035,.035,.025);
    }
  });
}

function hayBale(part) {
  for(const [i,[x,y]] of [[-.44,.37],[.44,.37],[0,1.02]].entries()) part(b=>{
    b.cyl(i===2?'#f7c75f':'#dfa747',x,y,0,.39,.39,1.05,Math.PI/2,0,12);
    for(const z of [-.29,.29]) b.cyl('#947743',x,y,z,.403,.403,.072,Math.PI/2,0,12);
    ring(b,'#f9d989',x,y,-.54,.23,.027,true);
    ring(b,'#b88743',x,y,-.54,.11,.022,true);
  });
}

const rockPalette = {
  sandstone:['#c96f41','#f5bd76','#df9451'],mossRock:['#66766a','#8db959','#859477'],
  lavaRock:['#513c54','#ffac42','#a35b55'],moonRock:['#8692ac','#bec8df','#6b809a'],
  fossilRock:['#ad8760','#fff0bd','#c9a273'],cometRock:['#665493','#75eced','#ad82d4']
};
function moonRocks(part) {
  for(const [i,[x,z,r]] of [[-.42,.08,.74],[.55,-.03,.52],[.08,-.52,.36]].entries()) part(b=>{
    const y=r*.76;
    const g=new T.IcosahedronGeometry(1,1), p=g.attributes.position;
    for(let k=0;k<p.count;k++){
      const a=p.getX(k),v=p.getY(k),w=p.getZ(k);
      const d=1+.075*Math.sin(a*6+v*3+w*4+i);
      p.setXYZ(k,a*d,Math.max(-.83,v*d),w*d);
    }
    g.computeVertexNormals();
    b.add(g,'#b7c0d5',x,y,z,r,y/.83,r*.85);
    for(const [dx,dy,size] of [[-.29,.26,.24],[.29,-.23,.16],[.35,.43,.12]]){
      const dz=-Math.sqrt(1-dx*dx-dy*dy);
      const normal=new T.Vector3(dx,dy,dz).normalize();
      const orient=new T.Quaternion().setFromUnitVectors(new T.Vector3(0,0,1),normal);
      const disk=new T.CircleGeometry(size*r,12),rim=new T.TorusGeometry(size*r,.031*r,5,12);
      const ox=x+dx*r, oy=y+dy*y/.83, oz=z+dz*r*.86;
      disk.applyQuaternion(orient);rim.applyQuaternion(orient);
      b.add(disk,'#7886a5',ox,oy,oz-.025);
      b.add(rim,'#cbd8e1',ox,oy,oz-.03);
    }
  });
}

function boulders(part, kind) {
  const [base, stripe, lit] = rockPalette[kind];
  for (const [i,[x,z,size,tilt]] of [[-.36,0,.78,.14],[.54,.16,.56,-.24],[.23,-.56,.37,.3]].entries()) part(b=>{
    const h=size*(i===0?1.65:1.25), sides=7, points=[], colors=[];
    const skew=kind==='cometRock'?-.16:kind==='sandstone'?.13:.035;
    const phases=Array.from({length:sides},(_,j)=>1+.13*Math.sin(j*7.3+i));
    function point(row,j){
      const a=(j%sides)*fullTurn/sides+tilt;
      const r=[.80,1,.87,.60][row]*size*phases[j%sides];
      return [x+r*Math.cos(a)+row*skew, [0,.48,.60,1][row]*h + (row? .06*Math.sin(a*2+tilt):0),z+r*.80*Math.sin(a)];
    }
    function tri(a,bb,c,color){
      points.push(...a,...bb,...c);
      for(let k=0;k<3;k++) colors.push(color.r,color.g,color.b);
    }
    for(let j=0;j<sides;j++){
      for(let row=0;row<3;row++){
        const color=new T.Color(row===1?stripe:base).multiplyScalar(.85+.15*((j*3)%7)/6);
        const a=point(row,j),bb=point(row+1,j),c=point(row+1,j+1),d=point(row,j+1);
        tri(a,bb,c,color);tri(a,c,d,color);
      }
      tri(point(3,j),[x+3*skew,h*1.06,z],point(3,j+1),new T.Color(lit));
      tri(point(0,j),point(0,j+1),[x,0,z],new T.Color(base));
    }
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(points,3));
    g.setAttribute('color',new T.Float32BufferAttribute(colors,3));
    g.computeVertexNormals();
    b.add(g,'white');
    if(kind==='lavaRock'&&i===0){
      const faceZ=z-size*.77;
      plaque(b,'#ffba56',[[.03,.48],[-.13,.12],[.015,.10],[-.09,-.34],[.18,.18],[.05,.17],[.18,.46]],x,h*.50,faceZ,.84,.055);
    }
    if(kind==='fossilRock'&&i===0){
      ring(b,cream,x,h*.57,z-size*.79,.20,.035,true);
      ring(b,cream,x+.02,h*.57,z-size*.8,.095,.028,true);
    }
  });
}

function cell(part) {
  part(b=>{
    b.cyl('#536584',0,.17,0,.71,.83,.32,0,0,8);
    b.cyl(mint,0,.21,0,.82,.82,.08,0,0,8);
  });
  part(b=>{
    b.cyl('#415c8b',0,.89,0,.56,.62,1.12,0,0,8);
    for(let j=0;j<6;j++){
      const a=j*fullTurn/6;
      b.cyl(mint,.57*Math.cos(a),.89,.57*Math.sin(a),.06,.06,.81,0,0,6);
    }
    b.cyl('#9aa8bc',0,1.46,0,.66,.60,.16,0,0,8);
  });
  part(b=>{
    b.cyl(gold,0,1.61,0,.30,.39,.17,0,0,8);
    b.cyl(cream,0,1.72,0,.18,.25,.09,0,0,8);
  });
}

function dish(part) {
  part(b=>{b.cyl(ink,0,.12,0,.50,.71,.24);b.cyl(metal,0,.55,.04,.12,.18,.74);});
  part(b=>{
    const curve=[new T.Vector2(.04,0),new T.Vector2(.52,.10),new T.Vector2(.85,.29),new T.Vector2(.86,.36),new T.Vector2(.52,.17),new T.Vector2(.04,.08)];
    b.add(new T.LatheGeometry(curve,16),'#9ca9d1',0,1.07,0,1,1,1,-.72);
    b.cyl(gold,0,1.26,-.23,.045,.065,.64,-.72);
    b.ball(mint,0,1.50,-.40,.13);
  });
}

function buoy(part, kind) {
  const coat=kind==='harborBuoy'?'#ff714e':'#59b9dd';
  part(b=>{b.cyl(ink,0,.15,0,.70,.53,.3);ring(b,gold,0,.27,0,.56,.08);});
  part(b=>{
    b.cyl(coat,0,.68,0,.49,.68,.81,0,0,12);
    b.cyl(cream,0,.69,0,.584,.63,.17,0,0,12);
    b.cyl(coat,0,1.21,0,.26,.49,.29,0,0,12);
  });
  part(b=>{b.cyl(cream,0,1.46,0,.22,.29,.23);ring(b,ink,0,1.68,0,.16,.055,true);});
}

function snowBuddy(part) {
  part(b=>b.ball('#d8ebf3',0,.52,0,.71,.56,.64));
  part(b=>{
    b.ball('#eaf8fc',0,1.20,0,.50,.46,.46);
    for(const x of [-.18,.18]) b.ball(ink,x,1.29,-.42,.056,.058,.04);
    b.cyl('#ec914a',0,1.16,-.53,.015,.102,.36,-Math.PI/2,0,8);
    b.cyl(berry,0,.87,0,.51,.46,.14);
    beam(b,berry,.29,.67,-.38,.19,.42,.09,-.24);
  });
  part(b=>{b.cyl(ink,0,1.64,0,.49,.53,.10);b.cyl('#4a6d91',0,1.85,0,.34,.36,.37);});
}

function jar(part) {
  part(b=>{b.cyl('#a85f4d',0,.20,0,.50,.35,.40);b.cyl('#d58656',0,.54,0,.71,.50,.29);});
  part(b=>{
    b.cyl('#d58656',0,.89,0,.55,.71,.48);
    b.cyl('#4ba697',0,.82,0,.69,.71,.10);
    for(let i=0;i<9;i++){
      const a=i*fullTurn/9;
      b.add(new T.OctahedronGeometry(.105),cream,Math.sin(a)*.66,.98,Math.cos(a)*.66,1,1.35,.60,0,a);
    }
  });
  part(b=>{b.cyl('#b9704a',0,1.24,0,.32,.55,.26);ring(b,gold,0,1.40,0,.32,.08);});
}

const crystals={iceCrystal:['#5ca6c7','#9bf1fa','#e2fdff'],emberCrystal:['#bd5538','#ff9446','#ffdc74'],amethyst:['#6262ba','#b089ef','#e3b6fa']};
function crystal(part,kind) {
  const palette=crystals[kind];
  for(const [i,[x,z,r,h,tilt]] of [[-.46,.08,.30,1.02,.28],[.02,0,.39,1.7,.02],[.52,-.17,.28,.90,-.25]].entries()) part(b=>{
    b.cyl(palette[i],x,h*.37,z,r,r*.88,h*.72,0,tilt,5);
    b.add(new T.ConeGeometry(r,h*.35,5),palette[(i+1)%3],x-tilt*h*.5,h*.88,z,1,1,1,0,0,tilt);
  });
}

function candies(part, kind) {
  if(kind==='wrappedSweet') {
    part(b=>{
      b.ball(berry,0,.73,0,.64,.62,.52);
      for(const x of [-.22,.22]) ring(b,cream,x,.73,0,.47,.07,true);
      plaque(b,gold,star,0,.73,-.54,.24);
    });
    for(const s of [-1,1]) part(b=>{
      b.cyl('#73dcd8',s*.79,.70,0,.36,.12,.51,0,-s*Math.PI/2,6);
      b.cyl(cream,s*.58,.71,0,.14,.14,.12,0,Math.PI/2,8);
    });
  } else if(kind==='peppermint') {
    part(b=>{b.cyl('#cf826b',0,.48,0,.075,.09,.96);b.cyl('#c197aa',0,.09,0,.32,.40,.18);});
    part(b=>{
      b.cyl(cream,0,1.36,0,.74,.74,.28,Math.PI/2,0,24);
      for(let i=0;i<8;i++) plaque(b,berry,[[0,0],[.17,.37],[.05,.71],[-.16,.68],[-.02,.34]],0,1.36,-.155,1,.018,i*Math.PI/4);
    });
  } else for(const [i,[x,z,r]] of [[-.48,0,.48],[.44,.12,.46],[0,-.28,.38]].entries()) part(b=>{
    const c=[berry,'#83d381','#ffbb60'][i];
    b.cyl(c,x,r*.53,z,r*.81,r,r*1.06,0,0,12);
    b.ball(c,x,r*1.03,z,r*.81,r*.39,r*.81);
    for(let j=0;j<3;j++) b.ball(cream,x+r*Math.sin(j)*.45,r*(1.28-j*.15),z-r*.57,.045);
  });
}

function pumpkins(part) {
  for(const [i,[x,z,r]] of [[-.43,0,.52],[.48,.06,.48],[.14,-.41,.33]].entries()) part(b=>{
    for(let j=0;j<6;j++){
      const a=j*fullTurn/6;
      b.add(new T.SphereGeometry(1,8,5),j%2?'#f69a39':'#e88432',x+r*.43*Math.cos(a),r*.89,z+r*.43*Math.sin(a),r*.63,r*.85,r*.63);
    }
    b.cyl('#748450',x,r*1.81,z,.066,.095,.25,0,i*.1,7);
  });
}

function pinwheel(part) {
  part(b=>{b.cyl('#ce8259',0,.86,0,.075,.10,1.7);b.cyl('#8aaac4',0,.08,0,.39,.48,.16);});
  for(let i=0;i<4;i++) part(b=>{
    const a=i*Math.PI/2+.13;
    plaque(b,[berry,mint,gold,'#8f83ea'][i],[[0,0],[.22,.68],[-.28,.88],[-.46,.42]],0,1.62,-.08,1,.06,a);
    plaque(b,cream,[[0,0],[.22,.68],[.01,.55]],0,1.62,-.10,1,.02,a);
    if(i===0)b.ball(gold,0,1.62,-.15,.13,.13,.09);
  });
}

function cask(part,kind){
  const drum=kind==='rainbowDrum', main=drum?'#dd6d9e':'#a97042',band=drum?mint:'#455667';
  for(const [i,y] of [.27,.79,1.26].entries()) part(b=>{
    const r=[.63,.70,.60][i];
    b.cyl(main,0,y,0,r,i===2?.68:r*.94,i===2?.42:.52,0,0,12);
    ring(b,band,0,y+.16,0,r,.07);
    if(i===1)for(let j=0;j<8;j++){
      const a=j*fullTurn/8;
      b.cyl(drum?cream:wood,Math.cos(a)*r,y,Math.sin(a)*r,.025,.034,.38,0,0,6);
    }
  });
}

function chest(part) {
  part(b=>{
    beam(b,wood,0,.43,0,1.50,.78,.93);
    for(const x of [-.53,.53]) beam(b,gold,x,.43,0,.15,.80,.95);
    beam(b,ink,0,.16,-.47,1.47,.07,.05);
  });
  part(b=>{
    b.add(new T.CylinderGeometry(.48,.48,1.51,12,1,false,0,Math.PI), '#b77945',0,.85,0,1,1,1,0,0,Math.PI/2);
    for(const x of [-.53,.53]) b.cyl(gold,x,.82,0,.47,.47,.14,0,Math.PI/2,12);
  });
  part(b=>{beam(b,gold,0,.72,-.51,.29,.33,.09);beam(b,ink,0,.72,-.57,.065,.13,.03);});
}

function eggs(part) {
  for(const [i,[x,z,r]] of [[-.42,0,.50],[.49,.14,.41],[.09,-.42,.33]].entries()) part(b=>{
    b.ball(i%2?'#96c8a9':'#f2d6a9',x,r*1.28,z,r,r*1.30,r);
    for(const [j,[dx,dy]] of [[-.35,.4],[.28,.07],[-.24,-.48]].entries())
      b.ball(i%2?'#468781':'#ad8765',x+dx*r,r*(1.28+dy),z-r*.91,.085+j*.013,.10,.03);
  });
}

function blocks(part) {
  for(const [i,[x,y,z]] of [[-.45,.41,0],[.44,.42,.08],[.02,1.24,.04]].entries()) part(b=>{
    const color=['#ed7356','#60c7b6','#eab24e'][i];
    beam(b,color,x,y,z,.84,.82,.77);
    beam(b,cream,x,y,z-.39,.62,.60,.05);
    plaque(b,color,i===0?star:i===1?chevron:bolt,x,y,z-.44,i===1?.33:.26,.035);
    for(const offset of [-.2,.2]) b.cyl(color,x+offset,y+.45,z,.10,.11,.10,0,0,8);
  });
}

function lantern(part, kind) {
  const c=kind==='caveLantern'?'#c5a3fa':mint;
  part(b=>{b.cyl(ink,0,.12,0,.51,.62,.24,0,0,8); b.cyl(gold,0,.34,0,.43,.53,.22,0,0,8);});
  part(b=>{
    if(kind==='caveLantern'){
      b.cyl(c,0,.90,0,.42,.36,.93,0,0,6);
      for(let i=0;i<4;i++){const a=i*Math.PI/2+.785;b.cyl(metal,.37*Math.sin(a),.89,.37*Math.cos(a),.045,.055,.90,0,0,6);}
      b.cyl(ink,0,1.44,0,.27,.53,.21,0,0,8);
      ring(b,gold,0,1.65,0,.20,.04,true);
    } else {
      b.cyl('#7d74b4',0,.74,0,.13,.25,.65,0,0,8);
      plaque(b,gold,star,0,1.45,-.12,.77,.24);
      plaque(b,c,star,0,1.45,-.15,.51,.04);
    }
  });
}

function shell(part) {
  for(const top of [false,true])part(b=>{
    const p=[], c=[];
    for(let i=0;i<10;i++){
      const a=-1.33+i*.266, next=a+.266;
      const edge = t => [Math.sin(t)*.94,top?.36+.98*Math.cos(t):.20+.06*Math.cos(t),top?.20-Math.cos(t)*.36:.28-Math.cos(t)*1.20];
      const v=[0,.20,.24],mid=edge((a+next)*.5);
      mid[1]+=.10;
      const faces=[v,edge(a),mid,v,mid,edge(next)];
      for(const k of [0,1,2,3,4,5,2,1,0,5,4,3]) {
        p.push(...faces[k]);
        const color=new T.Color(i%2?'#f697a4':'#edacbf');
        c.push(color.r,color.g,color.b);
      }
    }
    const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('color',new T.Float32BufferAttribute(c,3));g.computeVertexNormals();b.add(g,'white');
  });
  part(b=>{b.ball('#dff9ef',0,.50,-.30,.36);b.ball('white',-.12,.63,-.58,.09,.06,.04);});
}

// A painted fill preserves the pickup silhouette when the key light is behind it.
// The baked color and normals still carry the directional shadows across each piece.
export function breakableMaterial(night) {
  const material=new T.MeshStandardMaterial({color:'white',vertexColors:true,roughness:.85});
  material.onBeforeCompile=shader=>{
    const glow=night ? 'float strip = smoothstep(.3,.7,vColor.g) * smoothstep(.3,.65,vColor.b); totalEmissiveRadiance += vColor * strip * .75;' : '';
    shader.fragmentShader=shader.fragmentShader.replace('#include <emissivemap_fragment>',
      '#include <emissivemap_fragment>\n totalEmissiveRadiance += vColor * .42;\n'+glow);
  };
  material.customProgramCacheKey=()=>night?'road-prop-night':'road-prop-day';
  return material;
}

export function breakableModel(kind) {
  const pieces=[];
  function part(draw) {
    const b=builder();
    draw(b);
    pieces.push(b.geometry());
  }
  if(kind==='tire') tires(part);
  else if(kind in signColors) sign(part,kind);
  else if(kind in crateCargo) crate(part,kind);
  else if(kind==='moonRock') moonRocks(part);
  else if(kind in rockPalette) boulders(part,kind);
  else if(kind in crystals) crystal(part,kind);
  else {
    switch(kind){
      case 'hayBale': hayBale(part); break;
      case 'coneCluster': cones(part); break;
      case 'powerCell': cell(part); break;
      case 'satelliteDish': dish(part); break;
      case 'harborBuoy': case 'polarBuoy': buoy(part,kind); break;
      case 'snowBuddy': snowBuddy(part); break;
      case 'clayJar': jar(part); break;
      case 'wrappedSweet': case 'gumdrops': case 'peppermint': candies(part,kind); break;
      case 'pumpkins': pumpkins(part); break;
      case 'pinwheel': pinwheel(part); break;
      case 'rainbowDrum': case 'rumCask': cask(part,kind); break;
      case 'treasureChest': chest(part); break;
      case 'speckledEggs': eggs(part); break;
      case 'toyBlocks': blocks(part); break;
      case 'starBeacon': case 'caveLantern': lantern(part,kind); break;
      case 'pearlShell': shell(part); break;
      default: throw new Error('Unknown road obstacle '+kind);
    }
  }
  const intact=mergeGeometries(pieces);
  intact.computeBoundingSphere();
  const fragments=pieces.map(geometry=>{
    geometry.computeBoundingBox();
    const origin=geometry.boundingBox.getCenter(new T.Vector3());
    geometry.translate(-origin.x,-origin.y,-origin.z);
    return {geometry,origin};
  });
  return {intact,fragments};
}
