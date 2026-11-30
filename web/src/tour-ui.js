// Single-colour icons remain crisp at Android touch-control sizes.
const paths = {
 back:'<path d="m15 4-9 8 9 8"/>',
 forward:'<path d="m9 4 9 8-9 8"/>',
 wheel:'<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="2.7"/><path d="m4 9 6 2m4 0 6-2m-8 6v6"/>',
 paint:'<path d="m14 3 7 7-8 8-7-7zM8 15l-4 4-1 3 3-1 4-4"/><path d="m11 6 7 7"/>',
 flag:'<path d="M4 21V4c5-4 10 4 16 0v10c-6 4-11-4-16 0"/><path d="m8 4 1 4 4 1-1-4m5 1v4l3-1" fill="currentColor" stroke-width="1"/>',
 time:'<circle cx="12" cy="14" r="7.5"/><path d="M12 10v4l3 2M10 2h4m-2 0v3m5 2 2-2"/>',
 star:'<path d="m12 2.5 2.8 5.9 6.5.9-4.7 4.6 1.1 6.5-5.7-3-5.7 3 1.1-6.5-4.7-4.6 6.5-.9z" fill="currentColor" stroke-width="1.2"/>',
 jump:'<path d="M2 20h8l8-8M5 14c3-1 6-5 8-10m-5 2 5-2 1 5m6 8 2 2"/>',
 repeat:'<path d="M4 6v6h6"/><path d="M4.5 11a8 8 0 1 1 3 8"/>',
 home:'<path d="m2.5 11 9.5-8 9.5 8M6 10v11h12V10m-8 11v-7h4v7"/>',
};
export const tourIcon = name => `<svg class="tour-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linejoin="round" stroke-linecap="round" stroke-width="2.6" aria-hidden="true">${paths[name]}</svg>`;
export function tourHeader(title, back, active) {
 const sequence=[['wheel','Buddy'],['paint','Paint'],['flag','World']];
 return `<header class="tour-head">
  <button class="tour-key" data-action="${back}" aria-label="Back">${tourIcon('back')}</button>
  <h1>${title}</h1><div class="tour-steps" aria-label="Step ${active} of 3">
  ${sequence.map(([glyph,label],i)=>`<span class="${i+1===active?'current':''}" aria-label="${label}">${tourIcon(glyph)}</span>`).join('')}</div>
  <button class="tour-key tour-settings" data-action="settings" aria-label="Settings">⚙</button></header>`;
}
const types = {sport:'Sports car',formula:'Formula racer',hyper:'Hypercar',monster:'Monster truck',tow:'Tow truck',van:'Van',stock:'Stock car',scifi:'Future racer',alien:'Space saucer',camper:'Camper',buggy:'Dune buggy',rally:'Rally car',beetle:'Classic coupe',hotrod:'Hot rod',firetruck:'Fire engine',police:'Police cruiser',tractor:'Tractor',bus:'Bus',pickup:'Pickup truck',icecream:'Ice cream van'};
export const carType = car => types[car.kind] || car.kind;
export function raceFinish({race, runners, trackName, carName, best, timeText, reduced}) {
 const place=['1st','2nd','3rd','4th','5th','6th','7th','8th'][race.rank-1]||String(race.rank);
 const stats=[['time',timeText(race.time),'Time'],['star',race.stars,'Stars'],['jump',race.jumps,'Jumps']];
 return `<section class="finish-stage ${reduced?'still':''}"><div class="confetti ${reduced?'still':''}" aria-hidden="true">
  ${Array.from({length:reduced?0:28},(_,i)=>`<i style="--x:${i*31%100}%;--delay:${-(i%8)*.37}s;--color:${['#ffdb49','#ff6e54','#55e8ed','#b4ee57'][i%4]};--r:${i*27}deg"></i>`).join('')}</div>
  <header class="finish-title"><span>${trackName} · ${race.laps} laps</span><h1>${race.rank===1?'VICTORY!':'FINISH!'}</h1></header>
  <div class="finish-place" aria-label="${carName} placed ${place} of ${runners}"><strong>${place}</strong><small>${carName}</small></div>
  <div class="finish-dock"><div class="finish-stats">${stats.map(([icon,value,label])=>`<span>${tourIcon(icon)}<b>${value}</b><small>${label}</small></span>`).join('')}${best?'<strong class="finish-record">Best time!</strong>':''}</div>
  <div class="finish-actions">
   <button class="tour-key" data-action="home" aria-label="Go home">${tourIcon('home')}</button>
   <button class="tour-repeat" data-action="race">${tourIcon('repeat')} Race again</button>
   <button class="tour-go" data-action="next">Next adventure ${tourIcon('forward')}</button>
  </div></div></section>`;
}
