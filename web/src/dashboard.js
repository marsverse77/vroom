import './dashboard.css';

const wheelArt = `<svg class="wheel-art" viewBox="0 0 200 200" aria-hidden="true">
  <defs>
    <linearGradient id="vb-grip" x2=".42" y2="1" gradientUnits="objectBoundingBox"><stop stop-color="#507894"/><stop offset=".46" stop-color="#203853"/><stop offset="1" stop-color="#13223f"/></linearGradient>
    <linearGradient id="vb-spoke" x2=".28" y2="1"><stop stop-color="#fff4ba"/><stop offset=".4" stop-color="#87e3ef"/><stop offset="1" stop-color="#277fa4"/></linearGradient>
  </defs>
  <circle cx="100" cy="100" r="83" fill="none" stroke="#0a253f" stroke-width="28"/>
  <circle cx="100" cy="100" r="83" fill="none" stroke="url(#vb-grip)" stroke-width="21"/>
  <circle cx="100" cy="100" r="93" fill="none" stroke="#bad9e5" stroke-width="2.8"/>
  <circle cx="100" cy="100" r="72" fill="none" stroke="#62839c" stroke-width="2"/>
  <path d="M19 119 A83 83 0 0 1 39 44 M161 44 A83 83 0 0 1 181 119" fill="none" stroke="#0b263f" stroke-width="26" stroke-linecap="round"/>
  <path d="M19 119 A83 83 0 0 1 39 44 M161 44 A83 83 0 0 1 181 119" fill="none" stroke="#189bbd" stroke-width="21" stroke-linecap="round"/>
  <path d="M19 119 A83 83 0 0 1 39 44 M161 44 A83 83 0 0 1 181 119" fill="none" stroke="#8bedeb" opacity=".65" stroke-width="10" stroke-dasharray="2 9"/>
  <path d="M94 17 A83 83 0 0 1 106 17" stroke="#ffd35c" fill="none" stroke-width="22"/>
  <g fill="url(#vb-spoke)" stroke="#0d3453" stroke-width="3" stroke-linejoin="round">
   <path d="M27 80 84 87 96 108 76 111 25 96Z"/><path d="m173 80-57 7-12 21 20 3 51-15Z"/><path d="m86 111 28 0-6 62-16 0Z"/>
  </g>
  <path d="m40 89 33 6m54 0 33-6" stroke="#237293" stroke-width="4" stroke-linecap="round"/>
  <circle cx="100" cy="101" r="27" fill="#122d46" stroke="#c7f5f1" stroke-width="3"/>
  <circle cx="100" cy="101" r="20" fill="#f28c27" stroke="#ffdb77" stroke-width="3"/>
  <path d="m103 85-15 19h10l-3 12 17-21h-11Z" fill="#fff6bb" stroke="#ae6428" stroke-width="1.5"/>
</svg>`;

function polar(angle, radius) {
  const radians = angle * Math.PI / 180;
  return [60 + Math.sin(radians) * radius, 60 - Math.cos(radians) * radius];
}

const dialTicks = Array.from({length: 25}, (_, i) => {
  const angle = -120 + i*10;
  const major = i % 4 === 0;
  const [x1,y1] = polar(angle, major ? 36 : 40);
  const [x2,y2] = polar(angle, 44);
  const [x,y] = polar(angle, 29);
  return `<path d="M${x1} ${y1} L${x2} ${y2}" stroke="${i>=20?'#ff985b':'#a4eef1'}" stroke-width="${major?2.8:1.4}"/>${major?`<text x="${x}" y="${y}" dy="2.4" text-anchor="middle">${i*10}</text>`:''}`;
}).join('');

export const dashboard = `<div class="wheel-control" role="group" aria-label="Steering wheel">
  ${wheelArt}
  <button class="wheel-half" data-control="left" aria-label="Steer left"></button>
  <button class="wheel-half" data-control="right" aria-label="Steer right"></button>
</div>
<div class="speed-dial" role="meter" aria-label="Speed in kilometres per hour" aria-valuemin="0" aria-valuemax="240" aria-valuenow="0">
  <svg viewBox="0 0 120 120" aria-hidden="true">
    <circle cx="60" cy="60" r="55" fill="#12344c" stroke="#b1edee" stroke-width="3"/>
    <circle cx="60" cy="60" r="50" fill="#102737" stroke="#38627a" stroke-width="3"/>
    <path d="M18 84 A48 48 0 1 1 102 84" fill="none" stroke="#257590" stroke-width="3"/>
    ${dialTicks}
    <g class="dial-hand"><path d="m58 61 2-45 3 42 4 8-4 3Z" fill="#ffb147" stroke="#ffdf94" stroke-width="1.1"/></g>
    <circle cx="60" cy="60" r="4.5" fill="#5c8ba3" stroke="#ddf9ee" stroke-width="1.5"/>
  </svg>
  <div class="dial-readout"><b id="speed">0</b><small>KM/H</small></div>
</div>`;

// A tap on either grip turns immediately. Sliding across the rim gives
// proportional control, including changing direction without lifting a finger.
export function bindWheel(container) {
  const rim = container.querySelector('.wheel-art');
  const dial = container.parentElement.querySelector('.speed-dial');
  const needle = dial.querySelector('.dial-hand');
  const readout = container.parentElement.querySelector('#speed');
  let pointer = null, steer = 0, keySteer = 0, bounds = null, lastAngle, lastSpeed;
  function aim(x) {
    const relative = (x - bounds.left) / bounds.width * 2 - 1;
    steer = Math.abs(relative) < .08 ? 0 : Math.sign(relative)*Math.min(1,(Math.abs(relative)-.08)/.64);
  }
  container.addEventListener('pointerdown', e => {
    if (pointer !== null) return;
    pointer = e.pointerId;
    bounds = container.getBoundingClientRect();
    aim(e.clientX);
  });
  container.addEventListener('pointermove', e => { if(e.pointerId===pointer) aim(e.clientX); });
  function release(e) { if(e.pointerId===pointer){pointer=null;steer=0;} }
  for (const event of ['pointerup','pointercancel','lostpointercapture']) container.addEventListener(event,release);
  function gripKey(e) {
    if (e.key !== 'Enter' && e.key !== ' ') return;
    e.preventDefault();
    e.stopPropagation();
    keySteer = e.type === 'keyup' ? 0 : e.target.dataset.control === 'right' ? 1 : -1;
  }
  container.addEventListener('keydown',gripKey);
  container.addEventListener('keyup',gripKey);
  container.addEventListener('focusout',()=>{keySteer=0;});
  return {
    get steer() { return keySteer || steer; },
    reset() { pointer=null; steer=0; keySteer=0; lastAngle=0; rim.style.transform='rotate(0deg)'; },
    draw(input,kph) {
      const angle=Math.round(input*57);
      if(angle!==lastAngle){rim.style.transform=`rotate(${angle}deg)`;lastAngle=angle;}
      if(kph!==lastSpeed){
        readout.textContent=kph;
        dial.setAttribute('aria-valuenow',Math.min(kph,240));
        needle.style.transform=`rotate(${Math.min(kph,240)-120}deg)`;
        lastSpeed=kph;
      }
    }
  };
}
