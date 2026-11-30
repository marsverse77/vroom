import * as T from 'three';
import { builder } from './models.js';

const rimStyles = {
  clockwork:'gear',toy:'gear',harbor:'gear',rocket:'gear',turbine:'gear',quarry:'gear',
  station:'orbit',moon:'orbit',galaxy:'orbit',observatory:'orbit',geysermoon:'orbit',balloon:'orbit',
  beach:'shell',pirate:'shell',reef:'shell',kelp:'shell',lantern:'shell',mangrove:'shell',
  bamboo:'leaf',jungle:'leaf',dino:'leaf',meadow:'leaf',vineyard:'leaf',safari:'leaf',redwood:'leaf',autumn:'leaf',bayou:'leaf',
  snow:'crystal',ice:'crystal',aurora:'crystal',crystal:'crystal',alpine:'crystal',salt:'crystal',thunder:'crystal',
  sakura:'flower',tulip:'flower',mushroom:'flower',honey:'flower',candy:'flower',
  canyon:'sun',sunset:'sun',pyramid:'sun',oasis:'sun',volcano:'sun',geyser:'sun',pottery:'sun',
  city:'spark',paper:'spark',carnival:'spark',rainbow:'spark'
};

function decorateRim(b, theme) {
  const style=rimStyles[theme.id], light='#fff2a6';
  for(let i=0;i<9;i++){
    const a=Math.PI*(.05+i*.1125), x=3.13*Math.cos(a), y=2.8+3.13*Math.sin(a);
    const c=i%2?theme.accent:light;
    // The silhouettes follow the outer edge; keep the driving aperture open.
    if(style==='gear')b.add(new T.BoxGeometry(.5,.42,.33),c,x,y,0,1,1,1,0,0,a);
    else if(style==='orbit')b.add(new T.IcosahedronGeometry(i%2?.16:.27),c,x,y,0);
    else if(style==='shell')b.add(new T.CircleGeometry(.43,11,0,Math.PI),c,x,y,0,1,.83,1,0,0,a-Math.PI/2);
    else if(style==='leaf'||style==='flower')b.add(new T.SphereGeometry(1,7,4),c,x,y,0,.48,style==='leaf'?.12:.24,.12,0,0,a+.35);
    else if(style==='sun')b.add(new T.ConeGeometry(.20,.58,3),c,x,y,0,1,1,1,0,0,a-Math.PI/2);
    else b.add(new T.OctahedronGeometry(.30),c,x,y,0,1.45,.65,.64,0,0,a);
  }
}

function gateGeometry(kind, theme) {
  const {accent, width}=theme;
  const b=builder(), cream='#fff5b1', ink='#173953';
  const panel=(color,x,y,w,h,d,angle=0)=>b.add(new T.BoxGeometry(w,h,d),color,x,y,0,1,1,1,0,0,angle);
  if (kind==='rings') {
    // A broad open hoop frames the whole vehicle, including the taller trucks.
    b.add(new T.TorusGeometry(2.95,.17,7,36),accent,0,2.8,0);
    decorateRim(b,theme);
    for(let i=0;i<8;i++){
      const a=i*Math.PI/4;
      b.add(new T.TorusGeometry(2.95,.20,6,4,.17),cream,0,2.8,0,1,1,1,0,0,a);
    }
  } else {
    const half=kind==='sprint'?width*.5+1.2:3.15, height=kind==='sprint'?6:3.1;
    for(const sign of [-1,1]){
      const x=sign*half;
      b.cyl(ink,x,.18,0,.38,.45,.36,0,0,8);
      b.cyl(cream,x,height*.5,0,.10,.13,height,0,0,8);
      for(let i=1;i<=3;i++)b.cyl(accent,x,i*height/4,0,.135,.135,.32,0,0,8);
      if(kind==='flags'){
        const shape=new T.Shape();
        shape.moveTo(0,0);shape.lineTo(sign*1.5,-.18);shape.lineTo(sign*.99,-.55);
        shape.lineTo(sign*1.4,-.93);shape.lineTo(0,-.78);shape.closePath();
        b.add(new T.ShapeGeometry(shape),accent,x,height,0);
        b.cyl(cream,x,height+.08,0,.17,.17,.16,0,0,8);
      }
    }
    if(kind==='sprint'){
      panel(ink,0,height,2*half+.45,.76,.36);
      for(let col=0;col<24;col++){
        const step=half/12,x=-half+(col+.5)*step;
        for(let row=0;row<2;row++){
          if((col+row)%2===0)b.add(new T.BoxGeometry(step,.28,.025),cream,x,height-.14+row*.28,-.2);
        }
      }
      for(const sign of [-1,1])panel(accent,sign*half,height*.6,.35,1.6,.4);
    }
  }
  return b.geometry();
}

export function roadGameMarkers(track) {
  const group=new T.Group();
  const material=new T.MeshStandardMaterial({vertexColors:true,roughness:.88,side:T.DoubleSide,
    emissive:'#bcecff',emissiveIntensity:track.theme.night?.12:.03});
  const pools={};
  for(const kind of ['flags','rings','sprint']){
    const geometry=gateGeometry(kind,track.theme);
    pools[kind]=Array.from({length:kind==='sprint'?1:3},()=>{const m=new T.Mesh(geometry,material);m.visible=false;group.add(m);return m;});
  }
  const stripe=builder(), cells=18, span=track.theme.width/cells;
  for(let i=0;i<cells;i++){
    for(let row=0;row<2;row++){
      stripe.add(new T.BoxGeometry(span,.018,span),(i+row)%2?'#fff6d9':'#23394a',
        -track.theme.width/2+span*(i+.5),.085,(row-.5)*span);
    }
  }
  for(const side of [-1,1]){
    const x=side*(track.theme.width/2+1.4);
    stripe.cyl('#fff2b3',x,3,0,.09,.18,6,0,0,8);
    const flag=new T.Shape();
    flag.moveTo(0,0);flag.lineTo(side*2.4,-.35);flag.lineTo(side*1.65,-.98);
    flag.lineTo(side*2.25,-1.53);flag.lineTo(0,-1.15);flag.closePath();
    stripe.add(new T.ShapeGeometry(flag),track.theme.accent,x,5.9,0);
  }
  const archWidth=track.theme.width+2.8;
  stripe.add(new T.BoxGeometry(archWidth+.35,.72,.48),'#213c52',0,6,0);
  for(let i=0;i<cells;i++){
    const tileWidth=archWidth/cells;
    stripe.add(new T.BoxGeometry(tileWidth,.31,.51),'#fff8ce',-archWidth/2+(i+.5)*tileWidth,5.83+(i%2)*.34,0);
  }
  const line=new T.Mesh(stripe.geometry(),material), frame=track.sample(0);
  line.position.copy(frame.p);
  line.rotation.set(-Math.asin(frame.t.y),frame.angle,0,'YXZ');
  group.add(line);
  let activeLap=0;
  function update(race){
    if(activeLap!==race.lap){
      activeLap=race.lap;
      for(const stage of track.roadGames[activeLap-1]){
        stage.markers.forEach((marker,index)=>{
          const mesh=pools[stage.kind][index], frame=track.sample(marker.s);
          mesh.position.copy(frame.p).addScaledVector(frame.right,marker.lane);
          mesh.rotation.set(-Math.asin(frame.t.y),frame.angle,0,'YXZ');
          mesh.userData.distance=marker.s;
        });
      }
    }
    const along=race.lapDistance;
    line.visible=along<32 || along>track.length-220;
    for(const mesh of group.children){
      if(mesh===line)continue;
      const distance=mesh.userData.distance-along;
      mesh.visible=distance>=-16&&distance<220;
    }
  }
  return {group,update};
}
