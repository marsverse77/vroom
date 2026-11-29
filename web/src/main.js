import './style.css';
import './track-picker.css';
import './setup-compact.css';
import './race-ui.css';
import { CARS,PAINTS,TRACKS } from './content.js';
import { World } from './world.js';
import { createTrack } from './track.js';
import { Race, RACER_COUNT } from './sim.js';
import { bindWheel, dashboard } from './dashboard.js';
import { Sound } from './audio.js';
import { createStarFeedback } from './star-pickups.js';
import { readSave,writeSave } from './storage.js';
const ui=document.querySelector('#ui'),canvas=document.querySelector('#world'),game=document.querySelector('#game'),toastEl=document.querySelector('#toast');
const save=readSave(),sound=new Sound();sound.enabled=save.settings.sound;let world=null,screen='home',race=null,track=null,paused=false,countdown=0,elapsed=0,last=0,accumulator=0,toastTime=0,screenVersion=0,settingsBack='home',fpsHistory=[],jumpFreeze=0,jumpPopup=0;
const keys=new Set(),pointers=new Map(),thumbs=new Map(CARS.map((c,i)=>[i,`./cars/${c.id}.webp`]));let hud={};
const icon=(name)=>({arrow:'➜',back:'‹',play:'▶',star:'★',boost:'ϟ',pause:'Ⅱ',settings:'⚙',sound:'♫',flag:'⚑',check:'✓',home:'⌂',cup:'♜'}[name]||name);
const controlIcon=name=>`<svg class="control-icon" viewBox="0 0 64 64" aria-hidden="true">${({pause:'<rect x="13" y="10" width="14" height="44" rx="3"/><rect x="37" y="10" width="14" height="44" rx="3"/>'})[name]}</svg>`;
const btn=(label,action,cls='button',extra='')=>`<button class="${cls}" data-action="${action}" ${extra}>${label}</button>`;
const brand=()=>`<button class="brand" data-action="home" aria-label="Vroom Buddies home"><img src="./art/logo.webp" alt="Vroom Buddies"></button>`;
const steps=(active)=>`<div class="steps"><span class="${active===1?'current':''}">1 <b>Buddy</b></span><i></i><span class="${active===2?'current':''}">2 <b>Paint</b></span><i></i><span class="${active===3?'current':''}">3 <b>Adventure</b></span></div>`;
const header=(title,back,step=0)=>`<header class="topbar">${btn('‹',''+back,'icon-button','aria-label="Back"')}<div class="page-label">${title}</div>${step?steps(step):brand()}${btn('⚙','settings','icon-button','aria-label="Settings"')}</header>`;
const sprite=(t,cls='track-art')=>`<div class="${cls}" style="background-position:${t.index%5*25}% ${Math.floor(t.index/5)*100/3}%" role="img" aria-label="${t.name}"></div>`;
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
function setScreen(next){screenVersion++;screen=next;jumpFreeze=0;jumpPopup=0;clearDrivingControls();hud={};game.dataset.screen=next;game.classList.remove('at-speed','boosting','jumping','photo-moment','shutter','is-paused');world?.setPaused(false);sound.update(0,false,false);}
function home(){setScreen('home');race=null;paused=false;if(!ensureWorld())return;canvas.style.visibility='visible';world.decal=save.decal||0;world.garage(CARS[save.car],PAINTS[save.paint].color);const completed=Object.keys(save.records).length,car=CARS[save.car],t=TRACKS[save.track];
 ui.innerHTML=`<section class="game-home"><header class="game-home-top"><div class="stamp-badge"><span class="decal-icon" style="background-position:33.333% 100%"></span><b>${completed}<small>/20</small></b></div>${brand()}${btn('⚙','settings','icon-button','aria-label="Settings"')}</header><div class="home-world-ribbon">${t.name}<span>YOUR NEXT ADVENTURE</span></div><div class="hub-side hub-left">${btn(`<img src="${thumbs.get(save.car)}" alt=""><b>BUDDIES</b>`,'cars','hub-tile')}${btn('<span class="paint-bubbles"><i></i><i></i><i></i></span><b>PAINT</b>','paint','hub-tile')}</div><div class="hub-side hub-right">${btn(`${sprite(t)}<b>WORLDS</b>`,'tracks','hub-tile')}${btn('<span class="decal-icon" style="background-position:33.333% 100%"></span><b>20 ADVENTURES</b>','tracks','hub-tile')}</div><div class="home-buddy-name"><h1>${car.name}</h1><p>${car.tag}</p></div><footer class="game-home-bottom">${btn('<span class="decal-icon" style="background-position:0 0"></span><small>MY BUDDY</small>','cars','dock-tile buddy-dock')}${btn('<span>GO!</span><small>LET’S PLAY</small>','cars','go-button','aria-label="GO! Let’s play"')}${btn(`${sprite(t)}<small>ADVENTURES</small>`,'tracks','dock-tile world-dock')}</footer><div class="hub-note">20 buddies · 20 worlds · One big adventure</div></section>`;
}
function garage(which='cars'){if(!ensureWorld())return;setScreen(which);canvas.style.visibility='visible';world.decal=save.decal||0;world.garage(CARS[save.car],PAINTS[save.paint].color);const car=CARS[save.car];
 ui.innerHTML=`<section class="garage">${header(which==='cars'?'Meet your buddy':'Make it yours',which==='cars'?'home':'cars',which==='cars'?1:2)}<div class="garage-heading"><div class="eyebrow">${which==='cars'?'20 FRIENDS. ONE BIG ADVENTURE.':'A LITTLE COLOR. A LOT OF YOU.'}</div><h1>${which==='cars'?'Pick your<br> <em>racing buddy.</em>':'Pick your<br> <em>happy color.</em>'}</h1></div><aside class="buddy-info"><span class="eyebrow">${String(save.car+1).padStart(2,'0')} / 20 BUDDIES</span><h2>${car.name}<span>♥</span></h2><p>${car.tag}</p><div class="buddy-trait">${car.trait}</div><div class="stat-row"><span>Smiles</span><b>★★★★★</b></div><div class="stat-row"><span>Adventure</span><b>★★★★★</b></div></aside><div class="garage-bottom">${which==='cars'?`<div class="carousel" aria-label="Choose a car">${CARS.map((c,i)=>`<button class="car-card ${i===save.car?'selected':''}" data-action="car" data-index="${i}" aria-label="Choose ${c.name}, ${c.kind}" aria-pressed="${i===save.car}"><img data-car-image="${i}" src="${thumbs.get(i)||'./art/coast.webp'}" alt="${c.name}"><span>${c.name}</span>${i===save.car?'<i>✓</i>':''}</button>`).join('')}</div>`:`<div class="paint-bar" aria-label="Choose paint">${PAINTS.map((p,i)=>`<button class="paint ${i===save.paint?'selected':''}" data-action="paint-color" data-index="${i}" style="--paint:${p.color}" aria-label="${p.name}" aria-pressed="${i===save.paint}">${i===save.paint?'✓':''}</button>`).join('')}<span class="paint-name">${PAINTS[save.paint].name}</span></div><div class="sticker-picker"><span>MAKE YOUR MARK</span>${Array.from({length:8},(_,i)=>`<button data-action="sticker" data-index="${i}" class="${(save.decal||0)===i?'selected':''}" aria-label="Racing sticker ${i+1}"><span class="decal-icon" style="background-position:${i%4*100/3}% ${Math.floor(i/4)*100}%"></span></button>`).join('')}</div>`}<div class="garage-footer"><span>${which==='cars'?'Every buddy is ready to race. No unlocking needed.':'Looking good, buddy. The road is waiting!'}</span>${btn(which==='cars'?`THAT’S MY BUDDY <span>➜</span>`:`LET’S ADVENTURE <span>➜</span>`,which==='cars'?'paint':'tracks','button primary')}</div></div></section>`;
 if(which==='cars'){document.querySelector('.car-card.selected')?.scrollIntoView({block:'nearest',inline:'center'});}
}
let trackFilter='all', trackBack='paint', trackScroll=0;
const magicTracks=new Set([2,8,9,11,17,18,19]);
const trackFilters=[['all','All worlds'],['earth','On Earth'],['magic','Out of this world']];

function trackCards(){
 const matching=TRACKS.filter(t=>trackFilter==='all'||magicTracks.has(t.index)===(trackFilter==='magic'));
 return matching.map(t=>{
  const selected=t.index===save.track;
  return `<button class="track-card ${selected?'selected':''}" data-action="track" data-index="${t.index}" aria-label="Choose ${t.name}" aria-pressed="${selected}">
   ${sprite(t)}<span class="track-number">${String(t.index+1).padStart(2,'0')}</span>
   ${save.records[t.id]?'<span class="stamp">★</span>':''}
   <div><b>${t.name}</b><small>${t.badge}</small></div></button>`;
 }).join('');
}

function updateTrackPreview(){
 const t=TRACKS[save.track], car=CARS[save.car], record=save.records[t.id];
 const artPosition=`${t.index%5*25}% ${Math.floor(t.index/5)*100/3}%`;
 ui.querySelector('.start-track-art').style.backgroundPosition=artPosition;
 ui.querySelector('#selected-track-name').textContent=t.name;
 ui.querySelector('#selected-buddy').textContent=`${car.name} · ${(t.length/1000).toFixed(1)} km`;
 ui.querySelector('.track-detail').innerHTML=`${sprite(t,'detail-art')}
  <div class="detail-body"><span class="eyebrow">ADVENTURE ${String(t.index+1).padStart(2,'0')}</span>
  <h2>${t.name}</h2><p>${t.description}</p>
  <div class="track-facts"><span><b>${(t.length/1000).toFixed(1)}<small>km</small></b>Big loop</span>
   <span><b>1</b>Happy lap</span><span><b>${RACER_COUNT-1}</b>Race buddies</span></div>
  <svg class="track-map" viewBox="0 0 200 150" aria-label="Circuit map">${mapMarkup(t)}</svg>
  ${record?`<div class="ready-buddy">★ Personal best &nbsp; ${timeText(record.time)}</div>`:''}</div>`;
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
 ui.innerHTML=`<section class="track-screen">${header('Choose your adventure',trackBack,3)}
  <div class="track-layout"><div class="track-browser">
   <div class="section-heading"><div><div class="eyebrow">20 WORLDS. ENDLESS WONDER.</div><h1>Oh, the places<br><em>we’ll vroom.</em></h1></div>
    <div class="filter-tabs">${trackFilters.map(([id,name])=>btn(name,'filter',`filter ${trackFilter===id?'active':''}`,`data-filter="${id}" aria-pressed="${trackFilter===id}"`)).join('')}</div></div>
   <div class="track-grid">${trackCards()}</div></div><aside class="track-detail" aria-label="Circuit details"></aside></div>
  <footer class="track-start-bar"><div class="start-selection" aria-live="polite">
   <span class="start-track-art track-art" aria-hidden="true"></span>
   <div><strong id="selected-track-name"></strong><small id="selected-buddy"></small></div></div>
   ${btn('START RACE <span aria-hidden="true">➜</span>','race','button primary start-race','aria-label="Start race"')}
  </footer></section>`;
 updateTrackPreview();
 if(returning)ui.querySelector('.track-browser').scrollTop=trackScroll;
}
function mapMarkup(theme){const tr=createTrack(theme),points=tr.frames.filter((_,i)=>i%8===0).map(f=>f.p),xs=points.map(p=>p.x),zs=points.map(p=>p.z),minX=Math.min(...xs),minZ=Math.min(...zs),scale=Math.min(175/(Math.max(...xs)-minX),125/(Math.max(...zs)-minZ)),path=points.map(p=>`${((p.x-minX)*scale+12).toFixed(1)},${((p.z-minZ)*scale+12).toFixed(1)}`).join(' ');return `<polyline points="${path} ${path.split(' ')[0]}" fill="none" stroke="#c4d7d6" stroke-width="10" stroke-linecap="round" stroke-linejoin="round"/><polyline points="${path} ${path.split(' ')[0]}" fill="none" stroke="${theme.accent}" stroke-width="4" stroke-linejoin="round"/>`;}
async function startRace(){
 if(screen==='loading'||!ensureWorld())return;
 if(screen==='tracks')trackScroll=ui.querySelector('.track-browser').scrollTop;
 setScreen('loading');const request=screenVersion;canvas.style.visibility='hidden';
 ui.innerHTML=`<section class="loading"><img src="./art/logo.webp" alt="Vroom Buddies"><div class="spinner"></div><h2>Getting your adventure ready…</h2><p>You steer. Your buddy does the driving.</p>${btn('Back to adventures','tracks','button secondary')}</section>`;
 await new Promise(r=>setTimeout(r,60));if(request!==screenVersion)return;
 try{await world.prepareRivals();if(request!==screenVersion)return;track=createTrack(TRACKS[save.track],Math.floor(Math.random()*0x100000000));race=new Race(track,CARS[save.car]);world.race(track,CARS[save.car],PAINTS[save.paint].color);setScreen('race');canvas.style.visibility='visible';paused=false;countdown=3.3;accumulator=0;sound.start();renderRaceUI();}
 catch(error){if(request!==screenVersion)return;console.error(error);setScreen('error');ui.innerHTML=`<section class="error panel"><h1>A little pit stop</h1><p>This adventure could not start. You can try again or choose another world.</p>${btn('Try again','race','button primary')}${btn('Choose a world','tracks','button secondary')}${btn('Home','home','text-button')}</section>`;}
}
function renderRaceUI(){
 const windSide='<div class="wind-side"><i></i><i></i><i></i><i></i></div>';
 ui.innerHTML=`<section class="race-ui"><div class="race-wind" aria-hidden="true">${windSide}${windSide}</div><header class="race-top"><div class="race-position"><b id="rank">${race.rank}<span>/${RACER_COUNT}</span></b><small>HAPPY RACERS</small></div><div class="race-progress"><span>${track.theme.name}<b>1 / 1 LAP</b></span><div class="progress-rail"><i id="progress"></i><em>⚑</em></div></div>${btn(controlIcon('pause'),'pause','icon-button','aria-label="Pause race"')}</header><div class="race-left"><div class="stars-pill">★ <span id="stars">0</span></div><div id="timer">0:00</div></div><div class="route-label" id="route-label"></div><button class="spin-control" data-control="spin" id="spin-control" aria-label="Do a safe aerial spin">↻ SPIN!</button><div class="race-message" id="race-message" aria-live="polite"></div><div class="countdown" id="countdown"></div><div class="jump-reward" id="jump-reward" role="status" aria-live="polite"><b>GREAT JUMP!</b><small>★ ★ ★ &nbsp; +3 BONUS STARS</small></div><div class="race-bottom">${dashboard}<button class="boost-control" data-control="boost" aria-label="Hold boost"><span class="decal-icon" style="background-position:66.667% 100%"></span><span><b>BOOST!</b><span class="boost-meter"><i id="energy"></i></span><small id="boost-hint">HOLD TO ZOOM</small></span></button></div></section>`;
 hud=Object.fromEntries(['rank','progress','stars','timer','race-message','countdown','speed','energy','boost-hint','route-label','spin-control','jump-reward'].map(id=>[id,document.getElementById(id)]));
 hud.wheel=bindWheel(ui.querySelector('.wheel-control'));
 hud.collectStar=createStarFeedback(hud.stars,world);
}
function pause(){if(screen!=='race'||paused)return;paused=true;game.classList.add('is-paused');world?.setPaused(true);clearDrivingControls();sound.update(0,false,false);ui.insertAdjacentHTML('beforeend',`<div class="modal-shade" id="pause-modal"><section class="panel pause-panel"><span class="eyebrow">A LITTLE PIT STOP</span><h1>PIT STOP!</h1><p>Your buddy is ready when you are.</p>${btn('KEEP VROOMING ➜','resume','button primary')}${btn('Start this race again','restart','button secondary')}${btn('Choose another adventure','tracks','button worlds-button')}<div class="pause-exits">${btn('⌂ Home','home','text-button')}${btn('⚙ Settings','settings','text-button')}</div></section></div>`);}
function resume(){paused=false;game.classList.remove('is-paused');world?.setPaused(false);clearDrivingControls();document.querySelector('#pause-modal')?.remove();last=performance.now();sound.start();}
function finish(){setScreen('victory');const t=track.theme,previous=save.records[t.id];save.records[t.id]={time:previous?Math.min(previous.time,race.time):race.time,stars:Math.max(previous?.stars||0,race.stars),rank:Math.min(previous?.rank||RACER_COUNT,race.rank)};persist();world.garage(CARS[save.car],PAINTS[save.paint].color);sound.win();
 ui.innerHTML=`<section class="victory"><div class="confetti ${save.settings.reduced?'still':''}">${Array.from({length:45},(_,i)=>`<i style="--x:${i*31%100}%;--delay:${i%8*.19}s;--color:${PAINTS[i%8].color};--r:${i*27}deg"></i>`).join('')}</div><div class="victory-top"><span class="eyebrow">ANOTHER ADVENTURE IN THE BOOKS</span><div class="victory-stars">★ ★ ★</div><div class="decal-icon trophy-art"></div><h1>${race.rank===1?'You did it!':'What a ride!'}</h1><p>${CARS[save.car].name} is smiling from wheel to wheel.</p></div><div class="result-card"><div><b>${race.rank}<small> / ${RACER_COUNT}</small></b><span>PLACE</span></div><div><b>${timeText(race.time)}</b><span>RACE TIME</span></div><div><b>★ ${race.stars}</b><span>STARS FOUND</span></div><div><b>${race.jumps}</b><span>HAPPY HOPS</span></div></div><div class="victory-actions">${btn('RACE AGAIN','race','button secondary')}${btn('NEXT ADVENTURE ➜','next','button primary')}${btn('⌂','home','icon-button','aria-label="Go home"')}</div></section>`;
}
function settings(){if(screen==='race')pause();settingsBack=screen;const s=save.settings;ui.insertAdjacentHTML('beforeend',`<div class="modal-shade" id="settings-modal"><section class="panel settings-panel"><div class="settings-title"><div><span class="eyebrow">MAKE YOURSELF COMFORTABLE</span><h2>Pit-stop settings</h2></div>${btn('×','close-settings','icon-button','aria-label="Close settings"')}</div><label class="setting-row"><span><b>Happy sounds</b><small>Engine, stars, and celebration</small></span><input type="checkbox" id="sound-setting" ${s.sound?'checked':''}></label><label class="setting-row"><span><b>Gentle camera</b><small>Less motion and no speed flashes</small></span><input type="checkbox" id="motion-setting" ${s.reduced?'checked':''}></label><label class="setting-row"><span><b>Graphics</b><small>Auto adjusts to keep things smooth</small></span><select id="quality-setting"><option value="auto" ${s.quality==='auto'?'selected':''}>Auto</option><option value="eco" ${s.quality==='eco'?'selected':''}>Battery saver</option><option value="high" ${s.quality==='high'?'selected':''}>Extra pretty</option></select></label><label class="setting-row"><span><b>Extra soft shading</b><small>Adds depth; Auto reduces it when needed</small></span><input type="checkbox" id="ao-setting" ${s.ao?'checked':''}></label><div class="help-note"><b>How to play</b><p>Hold either side of the wheel to steer, or slide your thumb across it. Hold BOOST for a burst of speed. Your buddy accelerates and follows the road automatically.</p><small>Keyboard: ← → or A D · Space to boost · Esc to pause</small></div>${btn('ALL SET ✓','close-settings','button primary')}</section></div>`);}
function applySettings(){save.settings.sound=document.querySelector('#sound-setting').checked;save.settings.reduced=document.querySelector('#motion-setting').checked;save.settings.quality=document.querySelector('#quality-setting').value;save.settings.ao=document.querySelector('#ao-setting').checked;sound.enabled=save.settings.sound;persist();if(world){world.reduced=save.settings.reduced;world.setQuality(save.settings.quality);world.setAO(save.settings.ao).catch(()=>toast('Extra shading is unavailable on this device.'));}document.querySelector('#settings-modal')?.remove();}
ui.addEventListener('click',e=>{const b=e.target.closest('[data-action]');if(!b)return;const a=b.dataset.action,i=+b.dataset.index;sound.start();sound.note(480,.04);switch(a){case 'home':home();break;case 'reload':location.reload();break;case 'cars':garage();break;case 'paint':garage('paint');break;case 'car':save.car=i;save.decal=[0,0,7,0,4,4,3,1,2,4,0,0,7,0,5,5,4,5,4,7][i];save.paint=[0,2,4,1,3,6,0,3,2,6,1,3,5,4,0,3,2,1,2,5][i];persist();garage();break;case 'sticker':save.decal=i;persist();garage('paint');break;case 'paint-color':save.paint=i;persist();garage('paint');break;case 'tracks':paused=false;tracks();break;case 'feature':save.track=i;persist();garage();break;case 'track':selectTrack(b);break;case 'filter':changeTrackFilter(b.dataset.filter);break;case 'race':case 'restart':startRace();break;case 'pause':pause();break;case 'resume':resume();break;case 'next':save.track=(save.track+1)%TRACKS.length;persist();tracks();break;case 'settings':settings();break;case 'close-settings':applySettings();break;}});
ui.addEventListener('pointerdown',e=>{const b=e.target.closest('[data-control]');if(!b||paused||screen!=='race')return;e.preventDefault();b.setPointerCapture(e.pointerId);pointers.set(e.pointerId,b.dataset.control);b.classList.add('pressed');sound.start();});
function release(e){pointers.delete(e.pointerId);e.target.closest('[data-control]')?.classList.remove('pressed');}
ui.addEventListener('pointerup',release);ui.addEventListener('pointercancel',release);ui.addEventListener('lostpointercapture',release);
window.addEventListener('keydown',e=>{if(['ArrowLeft','ArrowRight',' ','ArrowUp','ArrowDown'].includes(e.key)&&screen==='race')e.preventDefault();keys.add(e.key.toLowerCase());if(e.key==='Escape'&&!e.repeat)goBack();});
window.addEventListener('keyup',e=>keys.delete(e.key.toLowerCase()));window.addEventListener('blur',()=>{clearDrivingControls();if(screen==='race')pause();});document.addEventListener('visibilitychange',()=>{if(document.hidden){clearDrivingControls();if(screen==='race')pause();sound.update(0,false,false);}last=performance.now();});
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
window.vroomNativePause=()=>{if(screen==='race')pause();sound.update(0,false,false);};window.vroomBack=goBack;
function steeringInput(){
 const right=keys.has('arrowright')||keys.has('d'),left=keys.has('arrowleft')||keys.has('a');
 return right||left?Number(right)-Number(left):hud.wheel.steer;
}
function loop(now){requestAnimationFrame(loop);const dt=Math.min((now-last)/1000||.016,.1);last=now;elapsed+=dt;if(document.hidden)return;if(toastTime>0){toastTime-=dt;if(toastTime<=0)toastEl.classList.remove('show');}
 if(screen==='race'&&race){if(!paused){if(countdown>0){const prev=Math.ceil(countdown);countdown-=dt;hud.countdown.textContent=countdown>.3?Math.ceil(countdown-.3):'GO!';if(Math.ceil(countdown)!==prev)sound.note(countdown<.3?880:440,.15);}else{hud.countdown.textContent='';const controls=[...pointers.values()],input={steer:-steeringInput(),boost:keys.has(' ')||controls.includes('boost'),spin:!save.settings.reduced&&(keys.has('s')||controls.includes('spin'))};if(jumpFreeze>0)jumpFreeze=Math.max(0,jumpFreeze-dt);else accumulator+=dt;let n=0;while(accumulator>=1/60&&n++<6){race.step(1/60,input);accumulator-=1/60;for(const event of race.events){if(event==='star'){hud.collectStar(race.lastStarIndex,elapsed,save.settings.reduced);sound.pickup();}if(event==='pad'){toast('SUPER BOOST!');sound.note(700,.15);}if(event==='jump')hud['race-message'].textContent='WHEEE!';if(event==='reset')toast('Back on track, buddy!');if(event==='bump'){sound.note(160,.11);sound.note(260,.09);}if(event==='jump-reward'){jumpFreeze=save.settings.reduced?0:.36;jumpPopup=1.2;if(!save.settings.reduced){world.snapshot();game.classList.remove('shutter');void game.offsetWidth;game.classList.add('photo-moment','shutter');}hud['jump-reward'].querySelector('b').textContent=['GREAT JUMP!','AMAZING LEAP!','SKY-HIGH BUDDY!','WHAT A HOP!'][(race.jumpAwards-1)%4];hud['jump-reward'].classList.add('show');sound.note(880,.13);sound.note(1200,.15);}if(event==='spin-reward')toast('SUPER SPIN! +2 ★');}}if(race.jump===0)hud['race-message'].textContent='';}if(jumpPopup>0){jumpPopup-=dt;if(jumpPopup<=0){hud['jump-reward'].classList.remove('show');game.classList.remove('photo-moment','shutter');}}world.update(race,dt,elapsed,save.settings.reduced);sound.update(race.speed,race.boosting,countdown<=0);}
  hud.rank.innerHTML=`${race.rank}<span>/${RACER_COUNT}</span>`;hud.progress.style.width=`${race.progress*100}%`;hud.stars.textContent=race.stars;hud['route-label'].textContent=track.zone(race.s).name;hud['spin-control'].hidden=!(race.jump>.1&&race.canSpin&&!race.spinStarted&&!save.settings.reduced);hud.timer.textContent=timeText(race.time);hud.wheel.draw(steeringInput(),Math.round(race.speed*3.6));hud.energy.style.width=`${race.charge}%`;hud['boost-hint'].textContent=race.boostLocked?'RELEASE TO RECHARGE':race.boosting?'WOOHOO!':'HOLD TO ZOOM';game.classList.toggle('at-speed',race.speed>29&&!paused&&!save.settings.reduced);game.classList.toggle('boosting',race.boosting&&!paused&&!save.settings.reduced);game.classList.toggle('jumping',race.jump>.4&&!paused&&!save.settings.reduced);if(race.finished)finish();
 }
 if(world&&['home','cars','paint','race','victory'].includes(screen)){if(screen!=='race')world.update(null,dt,elapsed);world.render(dt);if(screen==='race'&&!paused&&countdown<=0){fpsHistory.push({...world.metrics});if(fpsHistory.length>3600)fpsHistory.shift();}}
}
// Read-only diagnostics are available in production; state-changing hooks only in explicit QA builds.
window.vroomDiagnostics=()=>({screen,paused,countdown,car:CARS[save.car].id,track:TRACKS[save.track].id,race:race?{s:race.s,time:race.time,lateral:race.lateral,speed:race.speed,charge:race.charge,padHits:race.padHits,obstacleSeed:race.track.obstacleSeed,breakablesHit:race.hitObstacles?.size||0,lastBreakKind:race.lastBreak?.kind??null,impacts:race.impacts,stars:race.stars,jumpAwards:race.jumpAwards,jumps:race.jumps,rank:race.rank,finished:race.finished}:null,graphics:world?.metrics,samples:fpsHistory.length,meanFrameMs:fpsHistory.length?fpsHistory.reduce((a,b)=>a+b.frameMs,0)/fpsHistory.length:0});
if(import.meta.env.DEV||import.meta.env.VITE_QA==='1')window.vroomQA={ready:()=>{countdown=0;},select:(car,ti)=>{save.car=car;save.track=ti;},start:startRace,finish:()=>{race.s=track.length-1;},set:(values)=>Object.assign(race,values),samples:()=>fpsHistory,resetSamples:()=>{fpsHistory=[];},screenshotCar:i=>world.screenshotCar(CARS[i]),warp:s=>{race.s=s;world.stream(s,true);const f=track.sample(s);world.camera.position.copy(f.p).addScaledVector(f.t,-11);world.camera.position.y+=5.8;world.look.copy(track.sample(s+19).p);world.look.y+=1.2;world.camera.lookAt(world.look);},get:()=>({world,race,save,track})};
home();requestAnimationFrame(loop);
