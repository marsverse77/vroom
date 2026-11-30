import { CARS, PAINTS, TRACKS } from './content.js';

const fallback={car:0,paint:0,track:0,records:{},settings:{sound:true,music:true,effects:true,ambience:true,quality:'auto',ao:true,reduced:false}};
const selection=(value, options)=>Math.min(options.length-1,Math.max(0,Math.trunc(Number(value))||0));
export function readSave(){
  try {
    const p=JSON.parse(localStorage.getItem('vroom-buddies-v1')||'{}');
    return {...fallback,...p,car:selection(p.car,CARS),paint:selection(p.paint,PAINTS),track:selection(p.track,TRACKS),
      records:p.records&&typeof p.records==='object'?p.records:{},settings:{...fallback.settings,...p.settings}};
  } catch {return structuredClone(fallback);}
}
export function tourBest(record,laps){
  return record?.laps===laps&&Number.isFinite(record.time)?record.time:null;
}
export function finishRecord(previous,race){
  const best=tourBest(previous,race.laps);
  const record={laps:race.laps,time:Math.min(best??Infinity,race.time),stars:Math.max(previous?.stars||0,race.stars),rank:Math.min(previous?.rank||race.rank,race.rank)};
  if(previous?.previousTour)record.previousTour=previous.previousTour;
  else if(previous&&!previous.laps)record.previousTour=previous;
  return record;
}
export function writeSave(save){try{localStorage.setItem('vroom-buddies-v1',JSON.stringify(save));return true;}catch{return false;}}
