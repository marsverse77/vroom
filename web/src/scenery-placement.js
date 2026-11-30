import { terrainHeight } from './terrain.js';

const airborne=new Set(['planet','satellite','cloud','rainbow','balloon','hotair','airship','mantaray','papercrane']);
const floating=new Set(['ship','gondola']);
const waterfront=new Set(['fishrack','stilthouse','cypress']);
const frontFacing=new Set(['house','diner','building','ruin','clockface','sphinx','ferriswheel','fishrack','vinetrellis','pagoda','marketTent','beehive','watchtower','amphora']);

// Sample the same support surface as the rendered chunk. Boats take the open
// water side of the seawall; ground installations require a real shoulder.
export function sceneryAnchor(track,s,frame,zone,type,side,random){
  const {theme}=track,bridge=zone.terrain==='bridge',bank=zone.terrain==='coast'||zone.terrain==='cliff';
  const sky=airborne.has(type),boat=floating.has(type),shore=waterfront.has(type);
  const openWater=theme.water&&(bridge||bank&&side<0);
  if(boat&&theme.water&&!openWater)return;
  if(side<0&&(bridge||bank)&&!sky&&!(openWater&&(boat||shore)))return;
  if(bridge&&theme.water&&!sky&&!boat&&!shore)return;
  if(bridge&&side<0&&sky&&random<.5)return;
  const offset=side*(theme.width/2+8+random*20),limit=track.landReach(s,side);
  if(!sky&&!openWater&&!bridge&&Math.abs(offset)>limit-2)return;
  const position=frame.p.clone().addScaledVector(frame.right,offset);
  if(sky)position.y=frame.p.y+(type==='papercrane'||type==='mantaray'?1:4)+random*5;
  else if(openWater)position.y=boat?.10:-.25;
  else if(bridge)position.y=-9;
  else position.y=terrainHeight(track,s,offset,frame.p.y,limit);
  const size=.8+random*.7,angle=frontFacing.has(type)?frame.angle-side*Math.PI/2:boat?frame.angle+.2*(random-.5):random*Math.PI*2;
  return {p:position,angle,sx:size,sy:size,sz:size};
}

// Hero landmarks share one instanced mesh. Choose four actual banks in their
// circuit, taking a canal or airborne route into account even on long bridges.
export function scenicLandmarks(track,type){
  const boat=floating.has(type),flying=airborne.has(type);
  let suitable=track.zones.filter(zone=>boat?['coast','bridge'].includes(zone.terrain):flying||zone.terrain!=='bridge');
  if(!suitable.length)suitable=track.zones;
  return Array.from({length:4},(_,i)=>{
    const zone=suitable[Math.floor(i*suitable.length/4)],s=zone.start+(zone.end-zone.start)*(i%2?.72:.32);
    const frame=track.sample(s),side=boat?-1:1,limit=track.landReach(s,side);
    const offset=side*Math.min(50,Math.max(29,limit*.53)),p=frame.p.clone().addScaledVector(frame.right,offset);
    if(boat)p.y=.1;
    else if(flying)p.y+=5+(i%2)*5;
    else p.y=terrainHeight(track,s,offset,frame.p.y,limit)-.25;
    return {p,angle:frontFacing.has(type)?frame.angle-side*Math.PI/2:frame.angle+.23,sy:1+(i%2)*.12};
  });
}
