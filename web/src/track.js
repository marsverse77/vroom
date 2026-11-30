import * as THREE from 'three';
import { routeFor } from './routes.js';
import { routePassages, routeRelief } from './passages.js';
import { MOMENTS } from './moments.js';
import { placeObstacles } from './obstacle-layout.js';
export const mod=(x,n)=>(x%n+n)%n;
function planControlPoints(theme) {
  return theme.layout.map((radius,i)=>{
    const angle=i/theme.layout.length*Math.PI*2;
    return new THREE.Vector3(Math.sin(angle)*radius*(1+(theme.index%4)*.11),0,Math.cos(angle)*radius*(1+((theme.index+2)%3)*.13));
  });
}
// A selection poster only needs the horizontal outline of the course.
export function courseOutline(theme) {
  return new THREE.CatmullRomCurve3(planControlPoints(theme),true,'centripetal').getPoints(80);
}
export function createTrack(theme, obstacleSeed = 0) {
  const pts=planControlPoints(theme);
  let curve=new THREE.CatmullRomCurve3(pts,true,'centripetal');
  const route=routeFor(theme.id),scale=theme.length/curve.getLength();pts.forEach((p,i)=>{p.multiplyScalar(scale);p.y=route.heights[i];});
  curve=new THREE.CatmullRomCurve3(pts,true,'centripetal');curve.arcLengthDivisions=2048;curve.updateArcLengths();
  const length=curve.getLength(),count=1024,frames=[];
  for(let i=0;i<count;i++){const u=i/count,p=curve.getPointAt(u),t=curve.getTangentAt(u).normalize();frames.push({p,t,right:new THREE.Vector3(t.z,0,-t.x).normalize(),angle:Math.atan2(t.x,t.z)});}
  if(theme.id==='canyon'){
    // Correct the tangent as well as the height so road pitch, camera, driving
    // and props all follow the same dirt rollers.
    for(let i=0;i<count;i++)frames[i].p.y+=routeRelief(theme.id,i*length/count,length);
    for(let i=0;i<count;i++){
      frames[i].t.subVectors(frames[(i+1)%count].p,frames[(i+count-1)%count].p).normalize();
      frames[i].right.set(frames[i].t.z,0,-frames[i].t.x).normalize();
      frames[i].angle=Math.atan2(frames[i].t.x,frames[i].t.z);
    }
  }
  function sample(s,out={p:new THREE.Vector3(),t:new THREE.Vector3(),right:new THREE.Vector3()}){
    const f=mod(s,length)/length*count,i=Math.floor(f),a=frames[i],b=frames[(i+1)%count],mix=f-i;
    out.p.copy(a.p).lerp(b.p,mix);out.t.copy(a.t).lerp(b.t,mix).normalize();out.right.set(out.t.z,0,-out.t.x).normalize();out.angle=Math.atan2(out.t.x,out.t.z);return out;
  }
  const pads=Array.from({length:Math.floor(length/300)},(_,i)=>({s:130+i*300,lane:(i%3-1)*3.4}));
  const jumps=route.jumps.map((u,i)=>({s:u*length,power:[8.5,11,9.5,10][i%4],spin:i%2===1}));
  const gaps=jumps.filter((_,i)=>i===1).map(p=>({start:p.s+8,end:p.s+21}));
  const zones=route.zones.map((z,i)=>({start:z[0]*length,end:(route.zones[i+1]?.[0]??1)*length,name:z[1],surface:z[2],terrain:z[3],props:z[4]}));
  const stars=Array.from({length:Math.floor(length/75)},(_,i)=>({s:65+i*75,lane:Math.sin(i*1.7)*4.8}));
  const zone=s=>zones.find(z=>mod(s,length)>=z.start&&mod(s,length)<z.end)||zones[0];
  const isGap=s=>gaps.some(g=>mod(s,length)>g.start&&mod(s,length)<g.end);
  const moments=MOMENTS[theme.id].map(([u,kind,name])=>({s:u*length+14,kind,name}));
  const passages=routePassages(theme.id,length);
  const locationName=s=>{
    const position=mod(s,length);
    return passages.find(p=>p.start<=position && position<p.end)?.name || zone(position).name;
  };
  const obstacles = placeObstacles(theme, length, jumps, pads, stars, obstacleSeed);
  const guests=['station','moon','galaxy'].includes(theme.id)?[.16,.4,.73].map((u,index)=>({s:length*u,lane:index%2?3:-3,index})):[];
  return {theme,curve,length,frames,sample,pads,jumps,stars,zones,gaps,moments,passages,obstacles,obstacleSeed,guests,zone,locationName,isGap};
}
export function crossed(from,to,target,length){return Math.floor((to-target)/length)>Math.floor((from-target)/length);}
