import './style.css';
import './track-picker.css';
import './setup-compact.css';
import './race-ui.css';
import './tour.css';
import { SIGNATURES } from './passages.js';
import { tourHeader, tourIcon, carType, raceFinish } from './tour-ui.js';
import { CARS,PAINTS,TRACKS } from './content.js';
import { World } from './world.js';
import { createTrack, courseOutline } from './track.js';
import { Race, RACER_COUNT, RACE_LAPS } from './sim.js';
import { bindWheel, dashboard } from './dashboard.js';
import { bindGarageTurntable } from './garage-turntable.js';
import { Sound } from './audio.js';
import { createStarFeedback } from './star-pickups.js';
import { readSave,writeSave,finishRecord,tourBest } from './storage.js';
const ui=document.querySelector('#ui'),canvas=document.querySelector('#world'),game=document.querySelector('#game'),toastEl=document.querySelector('#toast');
const save=readSave(),sound=new Sound(save.settings);let world=null,screen='home',race=null,track=null,paused=false,countdown=0,elapsed=0,last=0,accumulator=0,toastTime=0,screenVersion=0,fpsHistory=[],jumpFreeze=0,jumpPopup=0;
const keys=new Set(),pointers=new Map(),thumbs=new Map(CARS.map((c,i)=>[i,`./cars/${c.id}.webp`]));let hud={};
const icon=(name)=>({arrow:'➜',back:'‹',play:'▶',star:'★',boost:'ϟ',pause:'Ⅱ',settings:'⚙',sound:'♫',flag:'⚑',check:'✓',home:'⌂',cup:'♜'}[name]||name);
const controlIcon=name=>`<svg class="control-icon" viewBox="0 0 64 64" aria-hidden="true">${({pause:'<rect x="13" y="10" width="14" height="44" rx="3"/><rect x="37" y="10" width="14" height="44" rx="3"/>'})[name]}</svg>`;
const btn=(label,action,cls='button',extra='')=>`<button class="${cls}" data-action="${action}" ${extra}>${label}</button>`;
const brand=()=>`<button class="brand" data-action="home" aria-label="Vroom Buddies home"><img src="./art/logo.webp" alt="Vroom Buddies"></button>`;
const trackArt=t=>t.index<20
 ? `background-image:url(./art/tracks.webp);background-size:500% 400%;background-position:${t.index%5*25}% ${Math.floor(t.index/5)*100/3}%`
 : `background-image:url(./art/tour/${t.id}.webp);background-size:cover;background-position:center`;
const sprite=(t,cls='track-art')=>`<div class="${cls}" style="${trackArt(t)}" role="img" aria-label="${t.name}"></div>`;
const timeText=t=>`${Math.floor(t/60)}:${String(Math.floor(t%60)).padStart(2,'0')}`;
function persist(){writeSave(save);}
function toast(text){toastEl.textContent=text;toastEl.classList.add('show');toastTime=3;}
function ensureWorld(){if(world)return true;try{world=new World(canvas);world.setQuality(save.settings.quality);if(save.settings.ao)world.setAO(true).catch(()=>{save.settings.ao=false;toast('Extra shading is unavailable on this device.');});return true;}catch(e){console.error(e);ui.innerHTML=`<section class="error panel"><h1>Let’s get your wheels ready</h1><p>This device needs WebGL 2. On Android, update Android System WebView, then reopen Vroom Buddies.</p>${btn('Try again','reload','button primary')}${btn('Back home','home','button secondary')}</section>`;return false;}}
function clearDrivingControls(){
 keys.clear();
 pointers.clear();
 hud.wheel?.reset();
 for(const el of ui.querySelectorAll('[data-control].pressed'))el.classList.remove('pressed');
}
function setScreen(next){screenVersion++;screen=next;jumpFreeze=0;jumpPopup=0;clearDrivingControls();hud={};game.dataset.screen=next;game.classList.remove('at-speed','boosting','jumping','photo-moment','shutter','is-paused');world?.setPaused(false);sound.setScene(next,track);}
function home(){setScreen('home');race=null;paused=false;if(!ensureWorld())return;canvas.style.visibility='visible';world.decal=save.decal||0;world.garage(CARS[save.car],PAINTS[save.paint].color);const completed=Object.keys(save.records).length,car=CARS[save.car],t=TRACKS[save.track];
 ui.innerHTML=`<section class="game-home"><header class="game-home-top"><div class="stamp-badge"><span class="decal-icon" style="background-position:33.333% 100%"></span><b>${completed}<small>/${TRACKS.length}</small></b></div>${brand()}${btn('⚙','settings','icon-button','aria-label="Settings"')}</header><div class="home-world-ribbon">${t.name}<span>YOUR NEXT ADVENTURE</span></div><div class="hub-side hub-left">${btn(`<img src="${thumbs.get(save.car)}" alt=""><b>BUDDIES</b>`,'cars','hub-tile')}${btn('<span class="paint-bubbles"><i></i><i></i><i></i></span><b>PAINT</b>','paint','hub-tile')}</div><div class="hub-side hub-right">${btn(`${sprite(t)}<b>WORLDS</b>`,'tracks','hub-tile')}${btn(`<span class="decal-icon" style="background-position:33.333% 100%"></span><b>${TRACKS.length} ADVENTURES</b>`,'tracks','hub-tile')}</div><div class="home-buddy-name"><h1>${car.name}</h1><p>${car.tag}</p></div><footer class="game-home-bottom">${btn('<span class="decal-icon" style="background-position:0 0"></span><small>MY BUDDY</small>','cars','dock-tile buddy-dock')}${btn('<span>GO!</span><small>LET’S PLAY</small>','cars','go-button','aria-label="GO! Let’s play"')}${btn(`${sprite(t)}<small>ADVENTURES</small>`,'tracks','dock-tile world-dock')}</footer><div class="hub-note">${CARS.length} buddies · ${TRACKS.length} worlds · One big adventure</div></section>`;
}
function garage(which='cars'){
 if(!ensureWorld())return;
 if(screen!=='cars'&&screen!=='paint')world.pickerAngle=0;
 setScreen(which);
 canvas.style.visibility='visible';
 world.decal=save.decal||0;
 const choosing=which==='cars', car=CARS[save.car];
 world.garage(car,PAINTS[save.paint].color,'picker');
 const cards=CARS.map((buddy,i)=>`<button class="car-card ${i===save.car?'selected':''}" data-action="car" data-index="${i}" aria-label="Choose ${buddy.name}, ${buddy.kind}" aria-pressed="${i===save.car}">
  <img src="${thumbs.get(i)}" alt=""><span>${buddy.name}</span></button>`).join('');
 const colors=PAINTS.map((p,i)=>`<button class="paint ${i===save.paint?'selected':''}" data-action="paint-color" data-index="${i}" style="--paint:${p.color}" aria-label="${p.name}" aria-pressed="${i===save.paint}">${i===save.paint?'✓':''}</button>`).join('');
 const decals=Array.from({length:8},(_,i)=>`<button data-action="sticker" data-index="${i}" class="${(save.decal||0)===i?'selected':''}" aria-pressed="${(save.decal||0)===i}" aria-label="Racing sticker ${i+1}"><span class="decal-icon" style="background-position:${i%4*100/3}% ${Math.floor(i/4)*100}%"></span></button>`).join('');
 ui.innerHTML=`<section class="paddock ${choosing?'buddy-bay':'paint-bay'}">
  ${tourHeader(choosing?'Buddy garage':'Paint shop',choosing?'home':'cars',choosing?1:2)}
  <div class="paddock-floor"><div class="garage-turntable" tabindex="0" role="slider" aria-label="Rotate car" aria-description="Drag sideways or use the arrow keys to turn your buddy." aria-valuemin="0" aria-valuemax="359"><span aria-hidden="true">↔ Drag to turn</span></div><div class="driver-plate"><span>${choosing?carType(car):PAINTS[save.paint].name}</span><h2>${car.name}</h2></div>
  ${choosing?`<button class="bay-arrow prev" data-action="previous-buddy" aria-label="Previous buddy">${tourIcon('back')}</button><button class="bay-arrow next" data-action="next-buddy" aria-label="Next buddy">${tourIcon('forward')}</button>`:''}</div>
  <div class="paddock-dock"><div class="paddock-tools">${choosing?`<div class="carousel" aria-label="Choose a car">${cards}</div>`:`<div class="paint-bar" aria-label="Choose paint">${colors}</div><div class="sticker-picker" aria-label="Choose a racing sticker">${decals}</div>`}</div>
  <div class="garage-footer"><button class="tour-go" data-action="${choosing?'paint':'tracks'}">${choosing?'Pick paint':'Pick a world'} ${tourIcon('forward')}</button></div></div></section>`;
 bindGarageTurntable(ui.querySelector('.garage-turntable'),world.pickerAngle,angle=>{world.pickerAngle=angle;});
 if(choosing)ui.querySelector('.car-card.selected')?.scrollIntoView({block:'nearest',inline:'nearest'});
}
const factoryStickers=[0,0,7,0,4,4,3,1,2,4,0,0,7,0,5,5,4,5,4,7];
const factoryPaint=[0,2,4,1,3,6,0,3,2,6,1,3,5,4,0,3,2,1,2,5];
function chooseBuddy(index,scroll=false){
 if(index===save.car)return;
 save.car=index;save.decal=factoryStickers[index];save.paint=factoryPaint[index];persist();
 const car=CARS[index], next=ui.querySelector(`.car-card[data-index="${index}"]`),old=ui.querySelector('.car-card.selected');
 old?.classList.remove('selected');old?.setAttribute('aria-pressed','false');
 next.classList.add('selected');next.setAttribute('aria-pressed','true');
 ui.querySelector('.driver-plate h2').textContent=car.name;ui.querySelector('.driver-plate span').textContent=carType(car);
 if(scroll)next.scrollIntoView({block:'nearest',inline:'nearest'});
 world.decal=save.decal;world.garage(car,PAINTS[save.paint].color,'picker');
}
let trackFilter='all', trackBack='paint', trackScroll=0;
const magicTracks=new Set([2,8,9,11,17,18,19,24,27,28,39,41,43,48,49]);
const trackFilters=[['all','All worlds'],['earth','On Earth'],['magic','Out of this world']];

function trackCards(){
 const matching=TRACKS.filter(t=>trackFilter==='all'||magicTracks.has(t.index)===(trackFilter==='magic'));
 return matching.map(t=>{
  const selected=t.index===save.track;
  return `<button class="track-card ${selected?'selected':''}" data-action="track" data-index="${t.index}" aria-label="Choose ${t.name}" aria-pressed="${selected}">
   ${sprite(t)}<span class="track-number">${String(t.index+1).padStart(2,'0')}</span>
   ${save.records[t.id]?'<span class="stamp">★</span>':''}
   <div class="circuit-caption"><b>${t.name}</b></div></button>`;
 }).join('');
}

function updateTrackPreview(){
 const t=TRACKS[save.track], record=save.records[t.id];
 ui.querySelector('.start-track-art').style.cssText=trackArt(t);
 ui.querySelector('#selected-track-name').textContent=t.name;
 ui.querySelector('#selected-buddy').textContent=`${RACE_LAPS} laps · ${(t.length/1000).toFixed(1)} km/lap`;
 const detail=ui.querySelector('.track-detail');
 detail.style.setProperty('--poster-accent',t.accent);
 detail.innerHTML=`${sprite(t,'detail-art')}
  <div class="poster-info"><small>World ${String(t.index+1).padStart(2,'0')}</small><h2>${t.name}</h2>
  <p>${t.description}</p><span class="poster-tag">${tourIcon('flag')} ${SIGNATURES[t.id]}</span>
  ${record?`<span class="poster-best">${tourIcon('flag')} ${tourBest(record,RACE_LAPS)===null?'Tour stamp':timeText(record.time)}</span>`:''}</div>
  <svg class="poster-map" viewBox="0 0 200 150" aria-label="Circuit route">${mapMarkup(t)}</svg>`;
}

function selectTrack(button){
 if(save.track===Number(button.dataset.index))return;
 const previous=ui.querySelector('.track-card.selected');
 if(previous){previous.classList.remove('selected');previous.setAttribute('aria-pressed','false');}
 save.track=Number(button.dataset.index);
 button.classList.add('selected');
 button.setAttribute('aria-pressed','true');
 persist();
 // Replacing the grid here also replaces its scroll position and keyboard focus.
 updateTrackPreview();
}

function changeTrackFilter(filter){
 if(filter===trackFilter)return;
 trackFilter=filter;
 for(const button of ui.querySelectorAll('.filter')){
  const active=button.dataset.filter===filter;
  button.classList.toggle('active',active);
  button.setAttribute('aria-pressed',String(active));
 }
 ui.querySelector('.track-grid').innerHTML=trackCards();
 ui.querySelector('.track-browser').scrollTop=0;
}

function tracks(){
 if(screen==='home'||screen==='paint')trackBack=screen;
 const returning=screen==='loading'||screen==='error';
 if(!returning){trackFilter='all';trackScroll=0;}
 setScreen('tracks');canvas.style.visibility='hidden';world?.clear();
 ui.innerHTML=`<section class="track-screen">${tourHeader('World tour',trackBack,3)}
  <div class="track-layout"><aside class="track-detail" aria-label="Circuit details"></aside>
  <div class="world-library"><div class="filter-tabs">${trackFilters.map(([id,name])=>btn(name,'filter',`filter ${trackFilter===id?'active':''}`,`data-filter="${id}" aria-pressed="${trackFilter===id}"`)).join('')}</div>
  <div class="track-browser"><div class="track-grid">${trackCards()}</div></div></div></div>
  <footer class="track-start-bar"><div class="start-selection" aria-live="polite">
   <span class="start-track-art track-art" aria-hidden="true"></span>
   <div><strong id="selected-track-name"></strong><small id="selected-buddy"></small></div></div>
   ${btn(`Start race ${tourIcon('forward')}`,'race','tour-go start-race','aria-label="Start race"')}
  </footer></section>`;
 updateTrackPreview();
 if(returning)ui.querySelector('.track-browser').scrollTop=trackScroll;
 else ui.querySelector('.track-card.selected')?.scrollIntoView({block:'nearest',inline:'nearest'});
}
const outlineCache=new Map();
function mapMarkup(theme){
 if(!outlineCache.has(theme.id)){
  const points=courseOutline(theme), xs=points.map(p=>p.x), zs=points.map(p=>p.z);
  const minX=Math.min(...xs),minZ=Math.min(...zs), width=Math.max(...xs)-minX,height=Math.max(...zs)-minZ;
  const scale=Math.min(175/width,125/height);
  const path=points.map(p=>`${((p.x-minX)*scale+(200-width*scale)/2).toFixed(1)},${((p.z-minZ)*scale+(150-height*scale)/2).toFixed(1)}`).join(' ');
  outlineCache.set(theme.id,`<polyline points="${path}" fill="none" stroke="#133652" stroke-width="12" stroke-linejoin="round"/><polyline points="${path}" fill="none" stroke="#fff9c6" stroke-width="5" stroke-linejoin="round"/>`);
 }
 return outlineCache.get(theme.id);
}
async function startRace(){
 if(screen==='loading'||!ensureWorld())return;
 if(screen==='tracks')trackScroll=ui.querySelector('.track-browser').scrollTop;
 setScreen('loading');const request=screenVersion;canvas.style.visibility='hidden';
 const preparing=TRACKS[save.track];
 ui.innerHTML=`<section class="loading tour-loading"><div class="grid-ticket">
  ${sprite(preparing,'grid-ticket-art track-art')}<div class="grid-ticket-caption"><small>On the grid</small><h2>${preparing.name}</h2>
  <span role="status" id="load-stage">Lining up the racers…</span><div class="grid-lights" aria-hidden="true"><i></i><i></i><i></i></div></div></div>
  ${btn('Back to adventures','tracks','tour-repeat')}</section>`;
 await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));if(request!==screenVersion)return;
 try{await world.prepareRivals();if(request!==screenVersion)return;
  ui.querySelector('#load-stage').textContent='Preparing the track…';
  track=createTrack(TRACKS[save.track],Math.floor(Math.random()*0x100000000));race=new Race(track,CARS[save.car]);const ready=await world.prepareRace(track,CARS[save.car],PAINTS[save.paint].color,race,save.settings.reduced,()=>screenVersion===request);if(!ready||request!==screenVersion)return;last=performance.now();setScreen('race');canvas.style.visibility='visible';paused=false;countdown=3.3;accumulator=0;renderRaceUI();if(sound.background)pause();}
 catch(error){if(request!==screenVersion)return;console.error(error);setScreen('error');ui.innerHTML=`<section class="error panel"><h1>A little pit stop</h1><p>This adventure could not start. You can try again or choose another world.</p>${btn('Try again','race','button primary')}${btn('Choose a world','tracks','button secondary')}${btn('Home','home','text-button')}</section>`;}
}
function renderRaceUI(){
 const windSide='<div class="wind-side"><i></i><i></i><i></i><i></i></div>';
 ui.innerHTML=`<section class="race-ui"><div class="race-wind" aria-hidden="true">${windSide}${windSide}</div><header class="race-top"><div class="race-position"><b id="rank">${race.rank}<span>/${RACER_COUNT}</span></b><small>HAPPY RACERS</small></div><div class="race-progress"><span>${track.theme.name}<b id="lap">LAP 1 / ${RACE_LAPS}</b></span><div class="progress-rail"><i id="progress"></i><em>⚑</em></div></div>${btn(controlIcon('pause'),'pause','icon-button','aria-label="Pause race"')}</header><div class="race-left"><div class="stars-pill">★ <span id="stars">0</span></div><div id="timer">0:00</div></div><div class="route-label" id="route-label"><span id="route-name"></span><b class="road-alert"><svg aria-hidden="true" viewBox="0 0 30 17"><path class="jump-glyph" d="M2 14h4l8-7m10 7h4M9 8q7-9 15-3m-2-4 3 4-5 1"/><path class="hill-glyph" d="M2 14h5L23 4h5M4 8l8-5m-4-1 5 1-1 5"/></svg><span id="road-caption"></span></b></div><button class="spin-control" data-control="spin" id="spin-control" aria-label="Do a safe aerial spin">↻ SPIN!</button><div class="countdown" id="countdown"></div><div class="jump-reward" id="jump-reward" role="status" aria-live="polite"><b>GREAT JUMP!</b><small>★ ★ ★ &nbsp; +3 BONUS STARS</small></div><div class="race-bottom">${dashboard}<button class="boost-control" data-control="boost" aria-label="Hold boost"><span class="decal-icon" style="background-position:66.667% 100%"></span><span><b>BOOST!</b><span class="boost-meter"><i id="energy"></i></span><small id="boost-hint">HOLD TO ZOOM</small></span></button></div></section>`;
 hud=Object.fromEntries(['rank','lap','progress','stars','timer','countdown','speed','energy','boost-hint','route-label','route-name','road-caption','spin-control','jump-reward'].map(id=>[id,document.getElementById(id)]));
 hud.wheel=bindWheel(ui.querySelector('.wheel-control'));
 hud.collectStar=createStarFeedback(hud.stars,world);
}
function pause(){if(screen!=='race'||paused)return;paused=true;game.classList.add('is-paused');world?.setPaused(true);clearDrivingControls();sound.setPaused(true);ui.insertAdjacentHTML('beforeend',`<div class="modal-shade" id="pause-modal"><section class="panel pause-panel"><span class="eyebrow">A LITTLE PIT STOP</span><h1>PIT STOP!</h1><p>Your buddy is ready when you are.</p>${btn('KEEP VROOMING ➜','resume','button primary')}${btn('Start this race again','restart','button secondary')}${btn('Choose another adventure','tracks','button worlds-button')}<div class="pause-exits">${btn('⌂ Home','home','text-button')}${btn('⚙ Settings','settings','text-button')}</div></section></div>`);}
function resume(){paused=false;game.classList.remove('is-paused');world?.setPaused(false);clearDrivingControls();document.querySelector('#pause-modal')?.remove();last=performance.now();sound.setPaused(false);}
function finish(){setScreen('victory');const t=track.theme,previous=save.records[t.id];save.records[t.id]=finishRecord(previous,race);persist();world.garage(CARS[save.car],PAINTS[save.paint].color,'podium');sound.cue('win');
 ui.innerHTML=raceFinish({race,runners:RACER_COUNT,trackName:t.name,carName:CARS[save.car].name,best:tourBest(previous,race.laps)!==null&&race.time<previous.time,timeText,reduced:save.settings.reduced});

}
function settings(){
 if(screen==='race')pause();
 if(document.querySelector('#settings-modal'))return;
 const s=save.settings;
 const choices=[['music','Music'],['effects','Effects'],['ambience','Track ambience']];
 const soundChannels=choices.map(([key,label])=>`<label><input type="checkbox" data-sound="${key}" ${s[key]?'checked':''}><span>${label}</span></label>`).join('');
 ui.insertAdjacentHTML('beforeend',`<div class="modal-shade" id="settings-modal"><section class="panel settings-panel"><div class="settings-title"><div><span class="eyebrow">MAKE YOURSELF COMFORTABLE</span><h2>Pit-stop settings</h2></div>${btn('×','close-settings','icon-button','aria-label="Close settings"')}</div><label class="setting-row"><span><b>Game sound</b></span><input type="checkbox" id="sound-setting" data-sound="sound" ${s.sound?'checked':''}></label><fieldset class="sound-channels" aria-label="Sound mix" ${s.sound?'':'disabled'}>${soundChannels}</fieldset><label class="setting-row"><span><b>Gentle camera</b><small>Less motion and no speed flashes</small></span><input type="checkbox" id="motion-setting" ${s.reduced?'checked':''}></label><label class="setting-row"><span><b>Graphics</b><small>Auto adjusts to keep things smooth</small></span><select id="quality-setting"><option value="auto" ${s.quality==='auto'?'selected':''}>Auto</option><option value="eco" ${s.quality==='eco'?'selected':''}>Battery saver</option><option value="high" ${s.quality==='high'?'selected':''}>Extra pretty</option></select></label><label class="setting-row"><span><b>Extra soft shading</b><small>Adds depth; Auto reduces it when needed</small></span><input type="checkbox" id="ao-setting" ${s.ao?'checked':''}></label><div class="help-note"><b>How to play</b><p>Hold either side of the wheel to steer, or slide your thumb across it. Hold BOOST for a burst of speed. Your buddy accelerates and follows the road automatically.</p><small>Keyboard: ← → or A D · Space to boost · Esc to pause</small></div>${btn('ALL SET ✓','close-settings','button primary')}</section></div>`);}
ui.addEventListener('change',event=>{
 const key=event.target.dataset.sound;
 if(!['music','effects','ambience','sound'].includes(key))return;
 save.settings[key]=event.target.checked;
 ui.querySelector('.sound-channels').disabled=!save.settings.sound;
 sound.configure(save.settings);
 sound.cue('select');
 persist();
});
function applySettings(){save.settings.reduced=document.querySelector('#motion-setting').checked;save.settings.quality=document.querySelector('#quality-setting').value;save.settings.ao=document.querySelector('#ao-setting').checked;persist();if(world){world.reduced=save.settings.reduced;world.setQuality(save.settings.quality);world.setAO(save.settings.ao).catch(()=>toast('Extra shading is unavailable on this device.'));}document.querySelector('#settings-modal')?.remove();}
const buttonCues={home:'back',reload:'confirm',cars:'confirm',paint:'confirm',tracks:'confirm',race:'launch',restart:'launch',next:'confirm',resume:'confirm',pause:'back','close-settings':'back',sticker:'paint','paint-color':'paint'};
ui.addEventListener('click',e=>{const b=e.target.closest('[data-action]');if(!b)return;const a=b.dataset.action,i=+b.dataset.index;sound.start();const cue=b.matches('.tour-back,[aria-label^="Back"]')?'back':(buttonCues[a]||'select');if(a!=='pause')sound.cue(cue);switch(a){case 'home':home();break;case 'reload':location.reload();break;case 'cars':garage();break;case 'paint':garage('paint');break;case 'car':chooseBuddy(i);break;case 'previous-buddy':chooseBuddy((save.car+CARS.length-1)%CARS.length,true);break;case 'next-buddy':chooseBuddy((save.car+1)%CARS.length,true);break;case 'sticker':save.decal=i;persist();garage('paint');break;case 'paint-color':save.paint=i;persist();garage('paint');break;case 'tracks':paused=false;tracks();break;case 'feature':save.track=i;persist();garage();break;case 'track':selectTrack(b);break;case 'filter':changeTrackFilter(b.dataset.filter);break;case 'race':case 'restart':startRace();break;case 'pause':pause();sound.cue('back');break;case 'resume':resume();break;case 'next':save.track=(save.track+1)%TRACKS.length;persist();tracks();break;case 'settings':settings();break;case 'close-settings':applySettings();break;}});
ui.addEventListener('pointerdown',e=>{const b=e.target.closest('[data-control]');if(!b||paused||screen!=='race')return;e.preventDefault();b.setPointerCapture(e.pointerId);pointers.set(e.pointerId,b.dataset.control);b.classList.add('pressed');sound.start();});
function release(e){pointers.delete(e.pointerId);e.target.closest('[data-control]')?.classList.remove('pressed');}
ui.addEventListener('pointerup',release);ui.addEventListener('pointercancel',release);ui.addEventListener('lostpointercapture',release);
window.addEventListener('keydown',e=>{if(['ArrowLeft','ArrowRight',' ','ArrowUp','ArrowDown'].includes(e.key)&&screen==='race')e.preventDefault();keys.add(e.key.toLowerCase());if(e.key==='Escape'&&!e.repeat&&goBack())sound.cue('back');});
window.addEventListener('keyup',e=>keys.delete(e.key.toLowerCase()));
let nativeBackground=false, pageHidden=false, windowBlurred=false;
function syncAppAudio(){
 const hidden=nativeBackground||pageHidden||windowBlurred||document.hidden;
 if(hidden){clearDrivingControls();if(screen==='race')pause();}
 sound.setBackground(hidden);
 last=performance.now();
}
window.addEventListener('blur',()=>{windowBlurred=true;syncAppAudio();});
window.addEventListener('focus',()=>{windowBlurred=false;syncAppAudio();});
window.addEventListener('pagehide',()=>{pageHidden=true;syncAppAudio();});
window.addEventListener('pageshow',()=>{pageHidden=false;syncAppAudio();});
document.addEventListener('visibilitychange',syncAppAudio);
window.addEventListener('resize',()=>world?.resize());canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();pause();toast('A little graphics pit stop. Reopen the game if it does not recover.');});canvas.addEventListener('webglcontextrestored',()=>{if(world&&track&&race){world.race(track,CARS[save.car],PAINTS[save.paint].color);toast('Ready again! Tap Keep vrooming.');}});
function goBack(){
 if(document.querySelector('#settings-modal'))applySettings();
 else if(screen==='race')paused?home():pause();
 else if(screen==='loading'||screen==='error')tracks();
 else if(screen==='tracks')trackBack==='home'?home():garage('paint');
 else if(screen==='paint')garage();
 else if(screen==='home')return false;
 else home();
 return true;
}
window.vroomNativePause=()=>{nativeBackground=true;syncAppAudio();};
window.vroomNativeResume=()=>{nativeBackground=false;syncAppAudio();};
window.vroomBack=()=>{const handled=goBack();if(handled)sound.cue('back');return handled;};
function steeringInput(){
 const right=keys.has('arrowright')||keys.has('d'),left=keys.has('arrowleft')||keys.has('a');
 return right||left?Number(right)-Number(left):hud.wheel.steer;
}
function updateLabel(element,text){
 if(element.textContent!==text)element.textContent=text;
}
function loop(now){requestAnimationFrame(loop);const frameSeconds=Math.max(0,(now-last)/1000)||.016,dt=Math.min(frameSeconds,.1);last=now;elapsed+=dt;if(document.hidden)return;if(toastTime>0){toastTime-=dt;if(toastTime<=0)toastEl.classList.remove('show');}
 if(screen==='race'&&race){if(!paused){if(countdown>0){countdown-=dt;const text=countdown>.3?String(Math.min(3,Math.ceil(countdown-.3))):'GO!';if(hud.countdown.textContent!==text){updateLabel(hud.countdown,text);sound.cue(text==='GO!'?'go':'count');}}else{updateLabel(hud.countdown,'');const controls=[...pointers.values()],input={steer:-steeringInput(),boost:keys.has(' ')||controls.includes('boost'),spin:!save.settings.reduced&&(keys.has('s')||controls.includes('spin'))};if(jumpFreeze>0)jumpFreeze=Math.max(0,jumpFreeze-dt);else accumulator+=dt;let n=0;while(accumulator>=1/60&&n++<6&&!race.finished){
    const previousImpacts=race.impacts;
    race.step(1/60,input);
    accumulator-=1/60;
    if(race.lastBreak?.id>previousImpacts)sound.cue('break',{kind:race.lastBreak.kind,pan:Math.max(-.8,Math.min(.8,(race.lateral-race.lastBreak.lateral)/3))});
    if(race.lastSide?.id>previousImpacts)sound.cue('bump',{pan:Math.max(-.8,Math.min(.8,race.lateral-race.lastSide.lateral))});
    for(const event of race.events){
     if(event==='star'){hud.collectStar(race.lastStarIndex,elapsed,save.settings.reduced);sound.cue('star');}
     if(event==='lap'){toast(race.lap===race.laps?'Final lap!':`Lap ${race.lap}!`);sound.cue('go');}
     if(event==='road-hit')sound.cue('star');
     if(event==='road-bonus'){toast(`${race.currentGame.toast} +${race.currentGame.stars} ★`);sound.cue('pad');}
     if(event==='pad'){toast('SUPER BOOST!');sound.cue('pad');}
     if(event==='jump')sound.cue('jump');
     if(event==='spin'||event==='land')sound.cue(event);
     if(event==='reset')toast('Back on track, buddy!');
     if(event==='jump-reward'){
      jumpFreeze=save.settings.reduced?0:.36;jumpPopup=1.2;
      if(!save.settings.reduced){world.snapshot();game.classList.remove('shutter');void game.offsetWidth;game.classList.add('photo-moment','shutter');}
      hud['jump-reward'].querySelector('b').textContent=['GREAT JUMP!','AMAZING LEAP!','SKY-HIGH BUDDY!','WHAT A HOP!'][(race.jumpAwards-1)%4];
      hud['jump-reward'].classList.add('show');sound.cue('snapshot');
     }
     if(event==='spin-reward')toast('SUPER SPIN! +2 ★');
    }
    if(jumpFreeze>0){accumulator=0;break;}
   }
   }if(jumpPopup>0){jumpPopup-=dt;if(jumpPopup<=0){hud['jump-reward'].classList.remove('show');game.classList.remove('photo-moment','shutter');}}world.update(race,dt,elapsed,save.settings.reduced);sound.drive(race.lapDistance,race.speed,race.boosting,countdown<=0,race.padTime>0);}
  if(race.progress>.5&&!world.podiumTexture)world.preparePodium();
  const rankText=hud.rank.firstChild;
  if(rankText.nodeValue!==String(race.rank))rankText.nodeValue=String(race.rank);
  hud.progress.style.width=`${(race.progress*100).toFixed(1)}%`;
  updateLabel(hud.stars,String(race.stars));
  updateLabel(hud.lap,`LAP ${race.lap} / ${race.laps}`);
  const along=race.lapDistance;
  updateLabel(hud['route-name'],track.locationName(along));
  const lookAhead=Math.max(60,race.speed*2.4);
  const nearJump=track.jumps.some(lip=>along<lip.s && along>=lip.s-lookAhead);
  const nearHill=!nearJump&&!race.jump&&track.climbs?.some(hill=>along>=hill.start-lookAhead && along<hill.start+18);
  const gameAhead=track.roadGames[race.lap-1].find(stage=>along>=stage.start-lookAhead && along<=stage.end);
  const alert=nearJump?'jump':nearHill?'hill':gameAhead?.kind||'';
  if(hud['route-label'].dataset.alert!==alert){
   hud['route-label'].dataset.alert=alert;
   updateLabel(hud['road-caption'],nearJump?'Jump ahead':nearHill?'Uphill':gameAhead?.cue||'');
  }
  hud['spin-control'].hidden=!(race.jump>.1&&race.canSpin&&!race.spinStarted&&!save.settings.reduced);
  updateLabel(hud.timer,timeText(race.time));
  hud.wheel.draw(steeringInput(),Math.round(race.speed*3.6));
  hud.energy.style.width=`${Math.round(race.charge)}%`;
  updateLabel(hud['boost-hint'],race.boostLocked?'RELEASE TO RECHARGE':race.boosting?'WOOHOO!':'HOLD TO ZOOM');
  game.classList.toggle('at-speed',race.speed>29&&!paused&&!save.settings.reduced);game.classList.toggle('boosting',race.boosting&&!paused&&!save.settings.reduced);game.classList.toggle('jumping',race.jump>.4&&!paused&&!save.settings.reduced);if(race.finished)finish();
 }
 if(world&&['home','cars','paint','race','victory'].includes(screen)){if(screen!=='race')world.update(null,dt,elapsed,save.settings.reduced);world.render(frameSeconds);if(screen==='race'&&!paused&&countdown<=0){fpsHistory.push({...world.metrics});if(fpsHistory.length>3600)fpsHistory.shift();}}
}
// Read-only diagnostics are available in production; state-changing hooks only in explicit QA builds.
window.vroomDiagnostics=()=>({screen,paused,countdown,audio:sound.diagnostics(),garageAngle:world?.garageStage==='picker'&&world.mode==='garage'?world.pickerAngle:null,car:CARS[save.car].id,track:TRACKS[save.track].id,race:race?{s:race.s,lap:race.lap,laps:race.laps,lapDistance:race.lapDistance,totalDistance:race.totalDistance,roadAwards:race.roadAwards||0,time:race.time,lateral:race.lateral,speed:race.speed,charge:race.charge,padHits:race.padHits,obstacleSeed:race.track.obstacleSeed,breakablesHit:race.hitObstacles?.size||0,lastBreakKind:race.lastBreak?.kind??null,impacts:race.impacts,stars:race.stars,jumpAwards:race.jumpAwards,jumps:race.jumps,rank:race.rank,finished:race.finished}:null,graphics:world?.metrics,samples:fpsHistory.length,meanFrameMs:fpsHistory.length?fpsHistory.reduce((a,b)=>a+b.frameMs,0)/fpsHistory.length:0});
if(import.meta.env.DEV||import.meta.env.VITE_QA==='1')window.vroomQA={ready:()=>{countdown=0;},select:(car,ti)=>{save.car=car;save.track=ti;},start:startRace,finish:()=>{race.s=race.totalDistance-1;},set:(values)=>Object.assign(race,values),samples:()=>fpsHistory,resetSamples:()=>{fpsHistory=[];},screenshotCar:i=>world.screenshotCar(CARS[i]),warp:s=>{race.s=s;world.stream(s,true);const f=track.sample(s);world.camera.position.copy(f.p).addScaledVector(f.t,-11);world.camera.position.y+=5.8;world.look.copy(track.sample(s+19).p);world.look.y+=1.2;world.camera.lookAt(world.look);},get:()=>({world,race,save,track})};
home();requestAnimationFrame(loop);
