import { CARS } from './content.js';
import { RACER_COUNT } from './sim.js';

export const RIVAL_KINDS=['formula','monster','hyper','camper','alien','stock','tow','beetle'];

export function rivalRoster(selected,trackIndex){
  return RIVAL_KINDS.map((_,i)=>RIVAL_KINDS[(i+trackIndex)%RIVAL_KINDS.length])
    .filter(kind=>kind!==selected.kind).slice(0,RACER_COUNT-1)
    .map(kind=>CARS.find(car=>car.kind===kind));
}
