import * as T from 'three';
import { builder } from './models.js';
import { TOUR_EXPANSION } from './tour-expansion.js';

const kinds=new Set([...TOUR_EXPANSION.map(c=>c.model),'acacia','cherrytree','sequoia','containerbay','marblebench','saltspire']);
export const isTourModel = kind=>kinds.has(kind);
const TAU=Math.PI*2;
const timber='#94643f',iron='#485765',cream='#ffe4b0',brass='#e2a84f',teal='#489fa1';

// Small batched sculptures. Paint is stored per face and receives the same
// object-space occlusion as the cars. Both levels retain the outline.
export function tourModelGeometry(kind,far=false){
  const b=builder(), sides=far?7:12;
  const box=(c,x,y,z,w,h,d,rx=0,ry=0,rz=0)=>b.add(new T.BoxGeometry(w,h,d),c,x,y,z,1,1,1,rx,ry,rz);
  const orb=(c,x,y,z,w,h=w,d=w)=>b.add(new T.SphereGeometry(1,far?6:w<.38?6:9,far||w<.38?4:6),c,x,y,z,w,h,d);
  const lathe=(c,x,y,z,profile,sx=1,sy=1,sz=1,rx=0,rz=0,n=sides)=>b.add(new T.LatheGeometry(profile.map(([r,v])=>new T.Vector2(r,v)),n),c,x,y,z,sx,sy,sz,rx,0,rz);
  const rod=(c,a,end,r1,r2=r1,n=far?5:7)=>{
    const start=new T.Vector3(...a),v=new T.Vector3(...end).sub(start);
    const g=new T.CylinderGeometry(r2,r1,v.length(),n);
    g.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),v.clone().normalize()));
    start.addScaledVector(v,.5);b.add(g,c,start.x,start.y,start.z);
  };
  const torus=(c,x,y,z,r,t,rx=0,ry=0,rz=0)=>b.add(new T.TorusGeometry(r,t,far?4:5,far?12:22),c,x,y,z,1,1,1,rx,ry,rz);
  // Reversing each triangle gives the folded sheets a back face at grazing angles.
  const face=(c,...points)=>{
    const xyz=[];for(let i=1;i<points.length-1;i++)for(const p of [points[0],points[i],points[i+1],points[i+1],points[i],points[0]])xyz.push(...p);
    const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(xyz,3));g.computeVertexNormals();b.add(g,c);
  };
  const leaf=(c,a,tip,width,lift=0)=>{
    const dx=tip[0]-a[0],dz=tip[2]-a[2],len=Math.hypot(dx,dz)||1;
    const m=a.map((v,i)=>(v+tip[i])/2),left=[m[0]-dz/len*width,m[1]+lift,m[2]+dx/len*width],right=[m[0]+dz/len*width,m[1]+lift,m[2]-dx/len*width];
    m[1]+=lift+.19;face(c,a,left,m);face(c,m,left,tip);face(c,a,m,right);face(c,m,tip,right);
  };
  const cog=(x,y,z,r,n)=>{
    torus(brass,x,y,z,r*.76,r*.17);for(let i=0;i<n;i++){const a=i/n*TAU;box('#c78b44',x+Math.sin(a)*r*.95,y+Math.cos(a)*r*.95,z,r*.32,r*.31,.38,0,0,-a);}
    for(let i=0;i<3;i++){const a=i/3*Math.PI;box('#bb844b',x,y,z,r*1.52,r*.16,.23,0,0,a);}orb(brass,x,y,z,.28,.28,.27);
  };
  switch(kind){
    case 'cherrytree':case 'acacia': {
      const cherry=kind==='cherrytree',wood=cherry?'#865e59':'#796444';
      rod(wood,[0,0,0],[-.24,2.37,.12],.56,.39);rod(wood,[-.24,2.37,.12],[.41,4.26,.13],.41,.26);
      const clusters=far?5:8;
      for(let i=0;i<clusters;i++){
        const a=i*2.4,r=cherry?(1.15+i%3*.72):(2+i%3*.59),x=Math.cos(a)*r,z=Math.sin(a)*r,y=(cherry?4.9:5.55)+Math.sin(i*1.7)*(cherry?.9:.3);
        rod(wood,[.26,3.15,.04],[x*.72,y-.72,z*.72],.23,.16);rod(wood,[x*.72,y-.72,z*.72],[x,y,z],.16,.065);
        const palette=cherry?['#ce8797','#e5a3b3','#eab5c4','#f2c9c4']:['#7f9f55','#88ab58','#a2b964','#92aa5b'];
        lathe(palette[i%4],x,y,z,[[.01,-.59],[1.23,-.34],[1.63,.08],[1.34,.56],[.53,.87],[.01,.91]],cherry?1:1.31,cherry?1:.63,1,0,0,far?6:8);
        if(cherry&&!far)for(let j=0;j<4;j++) leaf('#fae0cd',[x+.9*Math.sin(j),y+.32,z+.9*Math.cos(j)],[x+1.31*Math.sin(j+.22),y+.49,z+1.31*Math.cos(j+.22)],.18);
      }break;
    }
    case 'sequoia': {
      lathe('#a56547',0,0,0,[[2.05,0],[1.53,.47],[1.02,2],[.80,7.2],[.36,12.2],[.06,15]],1,1,1);
      for(let j=0;j<(far?4:7);j++){const a=j*2.4;rod('#82543e',[Math.sin(a)*1.76,.02,Math.cos(a)*1.76],[Math.sin(a)*.76,4.3,Math.cos(a)*.76],.15,.09);}
      for(let i=0;i<6;i++){const y=6.5+i*1.4,r=3.75-i*.53;for(let j=0;j<(far?3:5);j++){const a=i+j*2.4,x=Math.sin(a)*r*.52,z=Math.cos(a)*r*.52;lathe((i+j)%2?'#527e5b':'#608a60',x,y,z,[[.05,-.28],[r*.50,-.14],[r*.59,.23],[r*.27,1.12],[.04,1.8]],1,1,.95,0,0,far?5:7);}}
      break;
    }
    case 'containerbay': {
      for(const [x,y,z,c] of [[-1.36,1.17,0,'#508c95'],[1.31,1.17,-.44,'#c07552'],[-1.36,3.58,.28,'#d49a5f']]){
        box(c,x,y,z,2.54,2.30,5.1);for(const end of [-1,1]){for(const side of [-1,1])rod('#e3caa0',[x+side*.46,y-.91,z+end*2.61],[x+side*.46,y+.91,z+end*2.61],.045);}
        if(!far)for(let j=0;j<6;j++)for(const side of [-1,1])box(c,x+side*1.3,y,z-1.95+j*.8,.09,1.89,.23);
      }break;
    }
    case 'marblebench':case 'saltspire': {
      const marble=kind==='marblebench',colors=marble?['#d0c9b2','#dbd6c4','#a7ada5']:['#e5ddc6','#f3e6cd','#d9c9af'];
      for(let i=0;i<(far?2:4);i++){
        const x=Math.sin(i*2.4)*2.13,z=Math.cos(i*2.4)*1.55,h=(marble?2.45:3.82)+i*.13,r=(marble?2.31:1.11)-i*.11;
        lathe(colors[i%3],x,0,z,[[r,0],[r*1.09,h*.21],[r*.78,h*.32],[r*.83,h*.58],[r*.59,h*.92],[r*.47,h],[.01,h*.98]],1,1,.86,0,0,marble?4:6);
        if(marble)lathe('#b6b9a9',x,0,z,[[r*.80,h*.47],[r*.85,h*.56]],1,1,.86,0,0,4);
      }break;
    }
    case 'gondola': {
      // A keel with raised, pinched ends and a red passenger well amidships.
      const sections=[[-4.8,.04,1.4],[-3.5,.51,.72],[-1.8,1.02,.57],[.7,1.12,.57],[3,.74,.72],[4.4,.07,1.35]];
      for(let i=1;i<sections.length;i++){
        const [az,aw,ay]=sections[i-1],[z,w,y]=sections[i];
        for(const s of [-1,1]){face('#344653',[s*aw,ay,az],[s*w,y,z],[s*w*.55,.14,z],[s*aw*.55,.14,az]);rod(brass,[s*aw,ay,az],[s*w,y,z],.055);}
        face('#704342',[-aw,ay-.06,az],[aw,ay-.06,az],[w,y-.06,z],[-w,y-.06,z]);
      }
      for(const z of [-1.7,.6]){box('#c8454e',0,.86,z,1.45,.35,.65);box('#b5424b',0,1.25,z-.25,1.45,.65,.18,-.13);}
      rod('#bcc8bc',[0,1.24,4.3],[0,2.72,4.54],.12,.06);for(let i=0;i<(far?2:4);i++)box('#e1d7bc',0,1.72+i*.19,4.58,.11,.09,.46);rod(timber,[-1.9,2.2,1.6],[1.7,.12,-2.8],.09);break;
    }
    case 'giraffe': {
      const coat='#dfae5a',spot='#99653d';orb(coat,0,3.23,0,.83,.96,1.86);
      for(const x of [-.45,.45])for(const z of [-1,1]){rod(coat,[x,2.95,z],[x*1.45,.38,z*1.12],.27,.15);orb(spot,x*1.45,.23,z*1.12,.23,.21,.31);}
      rod(coat,[0,3.5,1.04],[0,7.38,2.08],.52,.29);orb(coat,0,7.4,2.27,.58,.48,.8);orb('#c58a54',0,7.17,2.75,.45,.3,.5);
      for(const s of [-1,1]){orb(coat,s*.51,7.58,2.05,.42,.15,.26);rod(spot,[s*.25,7.65,2.0],[s*.29,8.13,2.04],.085);orb(spot,s*.29,8.15,2.04,.13);orb('#34404a',s*.49,7.49,2.49,.065,.085,.065);}
      rod(spot,[0,3.63,-1.4],[.23,2.32,-2.1],.08,.045);
      if(!far)for(const s of [-1,1]){for(const [y,z] of [[3.3,-.9],[3.68,-.25],[3.12,.4],[3.77,.72]])orb(spot,s*.68,y,z,.14,.22,.31);for(let i=0;i<4;i++)orb(spot,s*(.40-i*.035),4.25+i*.68,1.22+i*.18,.09,.18,.15);}break;
    }
    case 'fishrack': {
      for(const x of [-3.3,3.3]){for(const s of [-1,1])rod(timber,[x,0,s*1.5],[x,4.4,-s*.22],.15,.11);}
      for(const y of [2.45,4.08]){rod(timber,[-3.55,y,0],[3.55,y,0],.13);for(let i=0;i<(far?4:7);i++){const x=-2.7+i*(far?1.65:.88);rod(cream,[x,y,0],[x,y-.38,.04],.045);orb(i%2?'#acc6ba':'#c9c19d',x,y-.82,.03,.19,.48,.10);face('#93aca6',[x,y-1.13,0],[x-.24,y-1.47,0],[x+.24,y-1.47,0]);}}break;
    }
    case 'bambooclump': {
      for(let j=0;j<(far?4:7);j++){const a=j*2.4,x=Math.sin(a)*1.03,z=Math.cos(a)*1.03,h=5.2+j%4*1.1,dx=x*.79,dz=z*.64;
        rod(j%2?'#7cab56':'#a6bb5a',[x,0,z],[x+dx,h,z+dz],.20,.12);
        for(let i=1;i<=4;i++){const t=i/5;rod('#d2cd7b',[x+dx*t,h*t-.03,z+dz*t],[x+dx*t,h*t+.055,z+dz*t],.203-.073*t);}
        for(let i=0;i<(far?2:4);i++){const t=.45+i*.14,A=a+i*1.9;leaf(i%2?'#519361':'#82b15d',[x+dx*t,h*t,z+dz*t],[x+dx*t+Math.cos(A)*2.1,h*t+.23,z+dz*t+Math.sin(A)*2.1],.32,.19);}
      }break;
    }
    case 'clockface': {
      lathe('#655d6b',0,0,0,[[1.6,0],[1.6,.44],[1.04,.61],[.85,4.7],[1.4,5.04]],1,1,1,0,0,8);
      orb('#84603e',0,6.1,0,2.2,2.2,.64);rod(cream,[0,6.1,.31],[0,6.1,.65],1.83,1.83,far?12:24);torus(brass,0,6.1,.69,1.78,.13);
      for(let i=0;i<(far?4:12);i++){const a=i/(far?4:12)*TAU;box(iron,Math.sin(a)*1.46,6.1+Math.cos(a)*1.46,.72,.12,.32,.1,0,0,-a);}
      rod('#3d4e5a',[0,6.1,.82],[-.76,6.56,.82],.09);rod('#3d4e5a',[0,6.1,.84],[.56,7.25,.84],.075);orb(brass,0,6.1,.93,.16);cog(-1.36,3.28,.59,.73,far?6:9);break;
    }
    case 'geyservent': {
      lathe('#c78261',0,0,0,[[.02,0],[3.5,.04],[3.4,.33],[2.8,.43],[2.5,.67],[1.75,.84],[1.37,1.25],[.95,1.28],[.58,.75]],1,1,.85);
      lathe('#f8d994',0,0,0,[[2.8,.43],[2.75,.54],[2.5,.67],[2.05,.72]]);lathe('#61cfcd',0,.09,0,[[.04,.78],[.84,1],[.60,1.4],[.36,3.1],[.57,5.35],[.19,6.35],[.02,6.6]]);
      for(let i=0;i<(far?3:6);i++){const a=i*2.4,h=1+(i%3)*.85;rod('#c0f5e4',[Math.cos(a)*.3,1.3,Math.sin(a)*.3],[Math.cos(a)*.63,2.1+h,Math.sin(a)*.63],.16,.07);orb('#c3fbef',Math.cos(a)*.8,2.75+h,Math.sin(a)*.8,.13,.25,.13);}break;
    }
    case 'vinetrellis': {
      for(const x of [-3.4,0,3.4])rod(timber,[x,0,0],[x+.08,3.22,0],.14,.11);
      for(const y of [1.05,2.03,2.78])rod('#88744c',[-3.55,y,0],[3.63,y,0],.07);
      for(let i=0;i<(far?4:7);i++){const x=-2.8+i*(far?1.8:.94),y=2.35+.26*Math.sin(i*2);for(const s of [-1,1])leaf(s>0?'#548952':'#7aa95b',[x,y,0],[x+s*.57,y+.47,s*.53],.37,.12);for(let j=0;j<(far?2:4);j++)orb('#8c5894',x+Math.sin(j*2)*.15,y-.19-j*.144,.16+Math.cos(j)*.08,.2-.02*j,.24-.02*j,.18);}break;
    }
    case 'hotair': {
      const shape=[[.10,3.2],[.66,3.3],[1.66,4.28],[2.55,5.69],[2.85,7.20],[2.53,8.55],[1.66,9.48],[.03,9.83]],panels=far?8:12,colors=['#e8695b','#ffdb79','#4baaa5','#ffe5a0'];
      for(let i=0;i<panels;i++){const g=new T.LatheGeometry(shape.map(p=>new T.Vector2(...p)),far?1:2,i/panels*TAU,TAU/panels);b.add(g,colors[i%4]);}
      box('#a27045',0,1.12,0,1.55,.94,1.25);for(const x of [-.64,.64])for(const z of [-.5,.5])rod(timber,[x,1.49,z],[x*.9,3.32,z*.9],.055);break;
    }
    case 'glowcap': {
      for(const [x,z,s] of [[0,0,1],[2.1,1.25,.45],[-2.3,.2,.42]]){
        lathe('#9bd9c1',x,0,z,[[.66,0],[.41,.4],[.34,2.7],[.63,3.85]],s,s,s);
        lathe('#77aeed',x,0,z,[[.03,3.53],[1.8,3.62],[2.67,3.85],[2.79,4.02],[2.16,4.83],[.93,5.46],[.02,5.55]],s,s,s);
        for(let i=0;i<(far?5:9);i++){const a=i/(far?5:9)*TAU;rod('#c7ffce',[x+.52*s*Math.sin(a),3.54*s,z+.52*s*Math.cos(a)],[x+2.54*s*Math.sin(a),3.85*s,z+2.54*s*Math.cos(a)],.046*s);}
      }break;
    }
    case 'gantrycrane': {
      for(const z of [-2,2]){for(const x of [-3.3,3.3]){rod('#de784e',[x,0,z],[x*.75,6.35,z],.29,.23);box(iron,x,.38,z,1.13,.69,.86);}rod('#d8824c',[-2.7,5.85,z],[5.45,5.85,z],.23);rod('#e99858',[-2.7,6.8,z],[5.45,6.8,z],.16);for(let i=0;i<(far?2:4);i++){const x=-2.55+i*(far?3.85:1.96);rod('#cc694b',[x,5.85,z],[x+(far?3.85:1.96),6.80,z],.10);}}
      for(const x of [-2.45,2.45,5.35])rod('#f4a463',[x,6.3,-2],[x,6.3,2],.13);box('#54949d',2.6,5.25,1.9,1.5,1.35,1.3);rod(iron,[4.65,5.9,0],[4.65,2.85,0],.06);box(brass,4.65,2.7,0,2.1,.24,.8);break;
    }
    case 'sphinx': {
      lathe('#c99550',0,0,0,[[2.56,0],[2.62,.30],[2.33,.55],[2.09,1.28],[1.57,1.75],[.05,1.98]],1,1,1.54);
      for(const x of [-1.02,1.02]){orb('#e1b570',x,.59,2.05,.57,.59,1.62);for(const dx of [-.24,0,.24])orb('#eec382',x+dx,.31,3.47,.18,.22,.40);}
      lathe('#e5bb75',0,1.4,1.27,[[.96,0],[1.19,.42],[1.1,1.5],[.83,2.05],[.43,2.18]],1,1,.86);
      face('#d89f5c',[-.58,3.65,1.28],[-1.44,1.64,1.73],[-.49,1.8,2.1]);face('#d89f5c',[.58,3.65,1.28],[1.44,1.64,1.73],[.49,1.8,2.1]);
      for(const x of [-.4,.4])orb('#685a47',x,2.88,2.12,.21,.07,.09);orb('#deaa67',0,2.65,2.20,.2,.23,.19);box('#a77e55',0,2.39,2.18,.39,.065,.10);break;
    }
    case 'cypress': {
      lathe('#8e7a61',0,0,0,[[1.4,0],[1.02,.54],[.65,1.7],[.49,3.8],[.28,6.2]]);
      for(let i=0;i<(far?5:8);i++){const a=i*2.4,r=1.9+(i%2)*.85,x=r*Math.cos(a),z=r*Math.sin(a);lathe('#987858',x,0,z,[[.46,0],[.31,.63],[.13,1.1+i%3*.28],[.02,1.38+i%3*.28]]);}
      for(let i=0;i<5;i++){const a=i*2.4,x=Math.cos(a)*1.57,z=Math.sin(a)*1.53,y=4.2+i*.58;rod(timber,[0,y-.85,0],[x,y+.4,z],.26,.12);lathe(i%2?'#658f70':'#538870',x,y,z,[[.13,-.72],[1.36,-.25],[1.6,.30],[.86,1.08],[.03,1.48]],1,1,.92);if(!far)rod('#99b592',[x+.6,y-.16,z],[x+.58,y-1.65,z],.10,.035);orb('#ffe37e',x*1.45,y-1.3,z*1.45,.12);}break;
    }
    case 'locomotive': {
      box('#ba524a',0,1.05,0,2.35,.48,5.75);rod('#48676c',[0,1.88,-.88],[0,1.88,2.3],1,.94,sides);torus(brass,0,1.87,2.31,.79,.095);
      box('#cf6754',0,2.25,-1.65,2.07,2.06,1.67);box('#497987',0,2.70,-.79,1.38,.78,.12);box('#354c59',0,3.35,-1.65,2.56,.25,2.05);
      lathe('#424d59',0,2.60,1.47,[[.39,0],[.28,.38],[.49,.88],[.50,1.07],[.33,1.09]]);orb(brass,0,2.99,.1,.27,.31,.27);
      for(const s of [-1,1]){for(const z of [-1.8,0,1.66])rod(iron,[s*.92,.68,z],[s*1.29,.68,z],.59,.59,far?8:12);rod('#d59a57',[s*1.33,.68,-1.8],[s*1.33,.79,1.66],.095);}break;
    }
    case 'tulipbed': {
      for(let i=0;i<(far?7:15);i++){const x=(i%(far?4:5)-2)*.98,z=(Math.floor(i/(far?4:5))-1)*.91+.12*Math.sin(i*2),y=1.35+(i%3)*.19;rod('#57845b',[x,0,z],[x+.08,y,z],.061);leaf('#6a9f68',[x,.35,z],[x-.48,1.02,z+.16],.15);
        const c=['#e36d70','#f2bb60','#b489c1'][Math.floor(i/(far?4:5))%3];lathe(c,x+.08,y-.07,z,[[.06,0],[.28,.15],[.35,.44],[.34,.58]],1,1,1,0,0,6);for(let j=0;j<3;j++){const a=j/3*TAU;face(c,[x+.08+.29*Math.cos(a-.65),y+.44,z+.29*Math.sin(a-.65)],[x+.08+.37*Math.cos(a),y+.74,z+.37*Math.sin(a)],[x+.08+.29*Math.cos(a+.65),y+.44,z+.29*Math.sin(a+.65)]);}}break;
    }
    case 'telescope': {
      for(let i=0;i<3;i++){const a=i/3*TAU;rod(iron,[Math.cos(a)*1.8,0,Math.sin(a)*1.8],[0,2.45,0],.18,.14);}
      rod(teal,[-1.4,2.85,.0],[2.6,5.35,.0],.53,.82,sides);rod(cream,[2.14,5.06,0],[2.73,5.44,0],.86,.86,sides);rod('#3c6992',[2.73,5.44,0],[2.78,5.48,0],.71,.71,sides);rod(iron,[-1.42,2.84,0],[-2.06,2.42,0],.27,.22,sides);orb(brass,0,2.49,0,.55);break;
    }
    case 'marketTent': {
      for(const x of [-2.65,2.65])for(const z of [-2.05,2.05])rod(timber,[x,0,z],[x,2.95,z],.12);
      const count=far?4:8;for(let i=0;i<count;i++){const z=-2.42+i/count*4.84,next=z+4.84/count,c=i%2?'#e5c18a':'#c46b53';for(const s of [-1,1]){face(c,[0,4.45,z],[s*2.97,2.90,z],[s*2.97,2.90,next],[0,4.45,next]);face(c,[s*2.97,2.90,z],[s*2.97,2.90,next],[s*2.97,2.58,(z+next)/2]);}}
      box('#ac7950',0,.92,.62,4.4,.22,1.48);for(const x of [-1.67,1.67])box(timber,x,.45,.57,.21,.9,1.04);for(let i=0;i<3;i++)lathe(['#a85442','#ca9359','#438b8f'][i],i-1,1.02,.55,[[.19,0],[.39,.26],[.37,.55],[.19,.74],[.22,.82]]);break;
    }
    case 'ferriswheel': {
      for(const z of [-.94,.94]){for(const s of [-1,1])rod('#4a8294',[s*2.9,0,z*1.3],[0,5.2,z],.19,.12);torus('#dd865d',0,5.2,z,4.7,.14);}
      const n=far?6:10;for(let i=0;i<n;i++){const a=i/n*TAU,x=Math.sin(a)*4.7,y=5.2+Math.cos(a)*4.7;rod('#e8c982',[0,5.2,.89],[x,y,.89],.065);rod('#638592',[x,y,-.94],[x,y,.94],.076);for(const z of [-.52,.52])rod(iron,[x,y,z],[x,y-.54,z],.045);box(['#d66364','#e3ac49','#54a8ae'][i%3],x,y-.73,0,.92,.52,1.32);}
      orb(brass,0,5.2,1.01,.53,.53,.3);break;
    }
    case 'stilthouse': {
      for(const x of [-2.25,2.25])for(const z of [-1.55,1.55]){rod(timber,[x*1.10,0,z*1.06],[x,4,z],.17,.13);rod('#ae8057',[x,1.39,z],[-x,2.33,z],.095);}
      box('#ac8056',0,2.48,.44,5.65,.28,5.18);box('#d0ae79',0,3.75,-.46,4.68,2.38,3.11);for(const s of [-1,1]){face('#b56d4e',[0,6.46,-2.54],[s*2.96,4.66,-2.54],[s*2.96,4.66,1.7],[0,6.46,1.7]);box('#83b3a5',s*1.24,3.78,1.13,.81,.86,.1);}
      box('#755e49',0,3.41,1.14,.83,1.6,.12);for(const x of [-1.6,-.84])rod(timber,[x,0,3.55],[x,2.55,2.25],.08);for(let i=0;i<5;i++)rod('#bf9469',[-1.6,.2+i*.52,3.44-i*.25],[-.84,.2+i*.52,3.44-i*.25],.07);break;
    }
    case 'marblesaw': {
      for(let j=0;j<3;j++){box(j%2?'#cac5ac':'#e0d7be',0,.29+j*.50,-.58+j*.15,5.6-j*.48,.48,2.9-j*.23);if(!far)for(let i=0;i<2;i++)rod('#a59c8d',[-2.55+i*2.1,.24+j*.50,.90+j*.04],[-1.87+i*2.1,.43+j*.5,.90+j*.04],.03);}
      for(const x of [-1.9,1.9])rod('#49888f',[x,1.5,0],[x,4.0,0],.23);rod(iron,[-2.08,3.82,0],[2.08,3.82,0],.20);
      rod('#939da0',[0,3.08,.18],[0,3.08,.36],1.61,1.61,far?14:22);orb(brass,0,3.08,.48,.31,.31,.19);const n=far?9:16;for(let i=0;i<n;i++){const a=i/n*TAU;face('#c9d0cb',[Math.sin(a-.1)*1.54,3.08+Math.cos(a-.1)*1.54,.36],[Math.sin(a)*1.83,3.08+Math.cos(a)*1.83,.36],[Math.sin(a+.15)*1.56,3.08+Math.cos(a+.15)*1.56,.36]);}break;
    }
    case 'airship': {
      const profile=[[.04,-4.7],[.9,-4.1],[1.65,-2.9],[2.15,-.8],[2.12,1.13],[1.61,2.94],[.92,4.08],[.03,4.72]];
      const n=far?6:10;for(let i=0;i<n;i++){const geo=new T.LatheGeometry(profile.map(p=>new T.Vector2(...p)),far?1:2,i/n*TAU,TAU/n);b.add(geo,i%2?'#e5c77f':'#c99765',0,5.85,0,1,1,1,Math.PI/2);}
      for(const s of [-1,1]){face('#bc6859',[s*.48,5.85,-2.42],[s*2.28,5.82,-4.31],[s*.34,5.85,-4.0]);for(const z of [-1.1,1.1])rod(timber,[s*.72,3.91,z],[s*.53,2.86,z*.72],.052);}
      face('#c47758',[0,6.23,-2.68],[0,7.86,-4.29],[0,6.37,-4.08]);lathe('#61858a',0,0,0,[[.21,2.1],[.80,2.38],[.72,2.93],[.49,3.08]],1,1,1.86);break;
    }
    case 'pagoda': {
      // Upturned hip roofs, one folded panel per corner and roof flank.
      for(let level=0;level<3;level++){const y=level*2.2,r=2.92-level*.58;box(level===0?'#b65042':'#c9624c',0,y+.84,0,r*1.37,1.67,r*1.32);
        for(const s of [-1,1])for(const t of [-1,1]){rod('#874d3d',[s*r*.64,y,t*r*.61],[s*r*.64,y+1.62,t*r*.61],.12);const peak=[0,y+2.72,0],corner=[s*r,y+1.99,t*r],xm=[s*r,y+1.56,0],zm=[0,y+1.56,t*r];face('#54897d',peak,xm,corner);face('#679a86',peak,corner,zm);if(!far)rod(brass,peak,corner,.045);}
        box('#f4c684',0,y+.97,r*.665,r*.51,.75,.07);
      }lathe(brass,0,7.05,0,[[.34,0],[.16,.32],[.24,.46],[.07,.65],[.02,.99]]);break;
    }
    case 'mantaray': {
      const y=3.55,nose=[0,y+.25,2.05],ridge=[0,y+.56,.05],tail=[0,y-.08,-2.27];
      for(const s of [-1,1]){const tip=[s*4.95,y+1.12,-.8],shoulder=[s*2.13,y+.25,.89],elbow=[s*2.7,y+.10,-.38],sweep=[s*1.32,y-.05,-1.62];face('#467d9c',nose,shoulder,ridge);face('#609eb3',ridge,shoulder,tip,elbow);face('#3c728d',ridge,elbow,tip,sweep);face('#508ba1',ridge,sweep,tail);face('#a4d2c9',[0,y-.25,1.1],shoulder,[s*3.97,y+.73,-.64],sweep,tail);leaf('#558b9d',[s*.58,y+.18,1.36],[s*.83,y+.39,2.79],.24,.05);orb(iron,s*.72,y+.40,1.24,.15);}
      rod('#427a94',tail,[.45,y+.20,-4.55],.15,.06);rod('#427a94',[.45,y+.20,-4.55],[1.1,y+.54,-5.82],.065,.013);break;
    }
    case 'landsail': {
      rod(iron,[0,.51,-2.3],[0,.63,2.48],.14);rod(iron,[-1.82,.51,-1.48],[1.82,.51,-1.48],.12);for(const [x,z] of [[-1.9,-1.48],[1.9,-1.48],[0,2.27]])rod('#424f54',[x-.1,.5,z],[x+.1,.5,z],.5,.5,far?8:12);
      lathe('#d77c56',0,.65,-.51,[[.06,0],[.64,.14],[.66,.53],[.39,.68]],1,1,1.86);rod(cream,[0,.68,1.12],[0,6.62,.84],.12,.05);
      for(let i=0;i<4;i++){const f=i/4,g=(i+1)/4;face(i%2?'#f6d478':'#de785e',[0,1.2+5.28*f,1.05-.23*f],[.13,1.2+5.28*f,-2.55+3.37*f],[.13,1.2+5.28*g,-2.55+3.37*g],[0,1.2+5.28*g,1.05-.23*g]);}break;
    }
    case 'beehive': {
      const cells=[[0,3.34],[-1.28,2.58],[1.28,2.58],[-1.28,4.08],[1.28,4.08],[0,1.83],[0,4.85]];
      for(const [x,y] of cells){const inner=[],outer=[];for(let i=0;i<6;i++){const a=i/6*TAU;outer.push([x+.85*Math.sin(a),y+.85*Math.cos(a),.49]);inner.push([x+.68*Math.sin(a),y+.68*Math.cos(a),.50]);}for(let i=0;i<6;i++){const j=(i+1)%6;face('#e7b34b',outer[i],inner[i],inner[j],outer[j]);face('#c58736',inner[i],inner[j],[inner[j][0],inner[j][1],-.12],[inner[i][0],inner[i][1],-.12]);}face('#df973e',...inner.map(p=>[p[0],p[1],-.13]));}
      for(const s of [-1,1])rod(timber,[s*.85,0,-.31],[s*.99,3.9,-.31],.2,.14);break;
    }
    case 'launchstack': {
      lathe('#e3e4ce',0,0,0,[[.87,.5],[1.02,1.25],[.83,1.52],[.77,6.75],[.77,7.08],[.42,8.0],[.14,8.73],[.02,9.15]],1,1,1,0,0,far?8:14);lathe('#b56c48',0,0,0,[[.81,4.11],[.82,4.76],[.80,4.80]]);for(const s of [-1,1]){face('#ce7850',[s*.73,2.83,0],[s*1.56,.61,0],[s*.75,.79,0]);}
      for(const z of [-.6,.6]){for(const x of [1.59,2.69])rod('#ad5f50',[x,0,z],[x,7.41,z],.12);for(let i=0;i<3;i++)rod('#d8956b',[1.59,i*2.30,z],[2.69,(i+1)*2.30,z],.09);}
      for(const y of [2.43,4.89,7.31])box('#d79c71',1.54,y,0,2.91,.22,1.58);break;
    }
    case 'amphora': {
      for(const [x,z,s,c] of [[0,0,1,'#ce855d'],[-1.85,.75,.62,'#5d9f9f'],[1.58,1.34,.54,'#c99969']]){
        lathe(c,x,0,z,[[.58,0],[.61,.17],[.45,.26],[.53,.65],[1.03,1.32],[1.19,2.17],[.98,2.76],[.54,3.12],[.46,3.63],[.68,3.7],[.67,3.88],[.49,3.89],[.45,3.7]],s,s,s);
        lathe('#f1cb91',x,0,z,[[1.18,2.24],[1.14,2.4]],s,s,s);for(const side of [-1,1]){const xx=d=>x+side*d*s;rod(c,[xx(.48),3.48*s,z],[xx(1.30),3.32*s,z],.105*s);rod(c,[xx(1.30),3.32*s,z],[xx(1.38),2.88*s,z],.105*s);rod(c,[xx(1.38),2.88*s,z],[xx(.90),2.63*s,z],.105*s);}}
      break;
    }
    case 'watchtower': {
      for(const x of [-1,1])for(const z of [-1,1]){rod(timber,[x*2.18,0,z*2.18],[x*1.65,7.59,z*1.65],.18,.13);rod('#b18758',[x*2.05,.9,z*2.05],[-x*1.79,5.09,z*1.79],.11);}
      box('#b88b5a',0,6.35,0,4.77,.28,4.77);box('#ba7652',0,7.03,0,3.5,1.18,3.5);box('#9ec5bd',0,7.92,0,3.45,.71,3.45);for(const x of [-1.65,1.65])for(const z of [-1.65,1.65])rod('#745b49',[x,7.45,z],[x,8.41,z],.12);lathe('#5d8174',0,8.25,0,[[3.42,0],[.10,1.5]],1,1,1,0,0,4);break;
    }
    case 'turbine': {
      lathe('#dadbc9',0,0,0,[[.82,0],[.85,.25],[.49,.45],[.23,8.48]],1,1,1);orb('#dde4dc',0,8.56,0,.51,.47,.83);
      for(let i=0;i<3;i++){const a=i/3*TAU+.18,p=(r,t,z)=>[Math.sin(a)*r+Math.cos(a)*t,8.53+Math.cos(a)*r-Math.sin(a)*t,z];face('#eeedda',p(.13,-.14,.82),p(.84,-.39,.87),p(4.04,-.21,.97),p(4.8,0,1.03),p(1.11,.26,.92),p(.18,.13,.84));face('#e29a71',p(4.04,-.21,.98),p(4.80,0,1.04),p(4.0,.05,.99));}orb('#e7e4cb',0,8.54,.87,.43);break;
    }
    case 'iceradar': {
      for(let i=0;i<3;i++){const a=i/3*TAU;rod('#638793',[Math.cos(a)*2.1,0,Math.sin(a)*2.1],[0,3.29,0],.2,.12);}orb('#d9d7b8',0,3.35,0,.64);
      // Offset feed, paraboloid and back ribs share this tilted cradle.
      const dish=new T.Group();dish.rotation.z=-.62;dish.position.set(0,3.35,0);dish.updateMatrixWorld();const pt=(x,y,z)=>new T.Vector3(x,y,z).applyMatrix4(dish.matrixWorld).toArray();
      lathe('#92c4d1',0,3.35,0,[[.06,0],[.85,.08],[1.65,.30],[2.43,.69],[2.68,.9],[2.64,1.01],[1.6,.40],[.08,.11]],1,1,1,0,-.62);
      for(let i=0;i<(far?3:6);i++){const a=i/(far?3:6)*TAU,edge=pt(2.5*Math.cos(a),.89,2.5*Math.sin(a));rod('#d9e6dd',edge,pt(0,2.54,0),.045);}
      orb(brass,...pt(0,2.56,0),.23);break;
    }
    case 'papercrane': {
      const body=[0,2.8,0],back=[0,3.32,-1.58],front=[0,3.49,1.17];
      for(const s of [-1,1]){const shoulder=[s*.66,3.2,.03],tip=[s*4.95,5.15,-.85],crease=[s*2.31,3.9,-.69],inner=[s*.85,3.04,-1.39];face('#eda89c',body,shoulder,front);face('#df877e',body,back,inner,shoulder);face('#f2b6a0',shoulder,front,tip,crease);face('#d88787',shoulder,crease,tip,inner);face('#e89e93',shoulder,inner,back);
        face('#f4c2ae',front,[s*.29,3.06,1.28],[0,5.18,2.33]);face('#db8c88',[s*.29,3.06,1.28],[s*.19,4.74,2.35],[0,5.18,2.33]);face('#e5a190',[0,5.18,2.33],[s*.19,4.74,2.35],[0,4.67,3.02]);face('#e49c99',back,inner,[0,4.96,-3.47]);}break;
    }
    default: throw new Error('Unknown tour sculpture: '+kind);
  }
  return b.geometry();
}
