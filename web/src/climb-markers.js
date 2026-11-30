import { TOUR_EXPANSION } from './tour-expansion.js';
// Grade warnings follow the finished road profile, including the canyon's
// rollers. Distances use the same arc-length frames as the tyres and camera.
const wrap = (s, length) => ((s % length) + length) % length;

export function planClimbs(frames, length, jumps, pads) {
  const count = frames.length, step = length / count;
  const radius = Math.max(1, Math.round(7 / step));
  const height = i => frames[wrap(i, count)].p.y;
  const reserved = jumps.map(ramp => [ramp.start - 40, ramp.gapEnd + 20]);
  function launchClear(s, margin = 0) {
    return reserved.every(([start, end]) => wrap(s - start + margin, length) > end - start + margin * 2);
  }
  const grades = frames.map((_, i) => (height(i + radius) - height(i - radius)) / (2 * radius * step));
  const rising = grades.map((grade, i) => grade > .004 && launchClear(i*step));
  const first = rising.indexOf(false);
  if (first < 0) return [];

  function markerClear(s) {
    const grid = wrap(s, length);
    return grid > 22 && grid < length - 12 && launchClear(s, 9)
      && pads.every(p => Math.abs(wrap(s - p.s + length/2, length) - length/2) > 12);
  }
  // Keep the advance sign near the foot and move it around existing road cues.
  function findMark(from, to, ideal) {
    let found = null, best = Infinity;
    for (let s = from; s <= to; s += 2) {
      if (Math.abs(s - ideal) < best && markerClear(s)) {
        found = s;
        best = Math.abs(s - ideal);
      }
    }
    return found;
  }

  const climbs = [];
  for (let i = first+1; i <= first+count;) {
    if (!rising[i % count]) { i++; continue; }
    const foot = i;
    let peakGrade = 0;
    while (rising[i % count]) { peakGrade = Math.max(peakGrade, grades[i % count]); i++; }
    const from = foot*step, to = (i-1)*step;
    const rise = height(i-1) - height(foot);
    // Include long gradual hills and shorter rollers only where the vertical
    // rise actually reads at car scale. Ignore little undulations in flat lanes.
    if ((to-from < 26 || rise < 3.0) && !(to-from >= 17 && rise >= 2 && peakGrade >= .075)) continue;
    const start = wrap(from, length), end = start + to-from, markers = [];
    function add(s, kind) {
      if (s !== null) markers.push({s:wrap(s,length), kind});
    }
    const sign = findMark(start-54, Math.min(start+28,end-8), start-34);
    // When a long hill crosses the grid, the approach sign might be behind
    // a fresh player's starting camera; place a second hill sign ahead of them.
    add(sign, 'sign');
    if (end > length+110) {
      const afterGrid = findMark(length+33,length+75,length+48);
      if (afterGrid !== null && (sign === null || afterGrid - sign > 85)) add(afterGrid,'sign');
    }
    // Pairs of elevation poles and edge ticks describe the road's rising
    // silhouette even on long climbs in which a single warning disappears.
    for (let s=start+35; s<end-24; s+=77) {
      const mark = findMark(s-12,s+12,s);
      if (mark !== null && markers.every(m => Math.abs(wrap(mark-m.s+length/2,length)-length/2)>23)) add(mark,'grade');
    }
    // A launch interrupts an ascent without creating a real summit. Only put
    // the summit flags at a genuine flattening or falling skyline.
    if (launchClear(end, 24) && grades[i%count] <= .004) {
      const crest = findMark(Math.max(start+9,end-15),end+4,end-4);
      if (crest !== null && markers.every(m => Math.abs(wrap(crest-m.s+length/2,length)-length/2)>17)) add(crest,'crest');
    }
    if (markers.length) climbs.push({start,end,rise,markers});
  }
  return climbs.sort((a,b)=>a.start-b.start);
}

// Sign silhouettes and materials borrow from the place: enamel rally plates,
// painted timber trail boards, sail-club burgees and chamfered orbital panels.
// The shared car-on-a-continuous-hill pictogram stays legible before age five.
const palettes = {
  meadow: ['trail','#336456','#ffda76','#fff4cc'], canyon: ['rally','#683b35','#ffb459','#fff1cc'],
  station: ['orbit','#263654','#7eeaff','#ecfaff'], city: ['orbit','#493058','#ff9bdb','#fff3e3'],
  snow: ['rally','#325577','#ffb15d','#fcf5cf'], beach: ['coast','#19666a','#ffb75c','#fff3c8'],
  jungle: ['trail','#2f594e','#f2ca5c','#f7f5c1'], volcano: ['rally','#553d54','#ff9d58','#ffecc2'],
  candy: ['coast','#754971','#ffa6bd','#fff0b8'], moon: ['orbit','#4b496c','#a6edeb','#fbf4d9'],
  autumn: ['trail','#644841','#f8b56b','#fff2bc'], rainbow: ['coast','#584c92','#ffc074','#fff7d8'],
  ice: ['rally','#325879','#9aeeed','#fff5cf'], pirate: ['coast','#5e4441','#efbc65','#fff1cb'],
  dino: ['trail','#425845','#e8b968','#fff2c4'], toy: ['rally','#364e76','#ffbe65','#fff8de'],
  sunset: ['coast','#624960','#ffb182','#fff3c5'], crystal: ['orbit','#4a386e','#c4abff','#fff2e1'],
  reef: ['coast','#246375','#ffa584','#fff3bf'], galaxy: ['orbit','#3c365f','#a8b5ff','#fff1dc'],
};
for (const course of TOUR_EXPANSION) {
  const [shape,dark,,cream] = palettes[course.assetFamily];
  palettes[course.id] = [shape,dark,course.accent,cream];
}
const silhouettes = {
  trail: [[-1.6,-.90],[1.6,-.90],[1.68,.65],[1.27,1.11],[-1.25,1.11],[-1.68,.69]],
  rally: [[-1.65,-.51],[-1.12,-1.07],[1.12,-1.07],[1.65,-.51],[1.65,.50],[1.1,1.10],[-1.1,1.1],[-1.65,.5]],
  orbit: [[-1.79,-.5],[-1.34,-.99],[1.36,-.99],[1.82,-.49],[1.82,.54],[1.30,1.02],[-1.31,1.02],[-1.79,.54]],
  coast: [[-1.7,-.7],[-1.35,-.98],[.86,-.98],[1.74,-.34],[1.74,.7],[1.47,.99],[-1.35,.99],[-1.7,.60]],
};

function distancePost(b,x,h,dark,accent,cream) {
  b.spar([x,-.36,0],[x,h,0],.16,.115,dark,5);
  b.spar([x,h*.49,0],[x,h*.49+.38,0],.16,.16,accent,5);
  b.spar([x,h-.34,0],[x,h,0],.15,.135,cream,5);
}

function hillSign(b,w,style) {
  const [family,dark,accent,cream] = style, x = -(w+1.08), y = 3.35;
  const panel = silhouettes[family];
  distancePost(b,x,y-.25,dark,accent,cream);
  // x of local drawing increases towards the driver's right.
  const point = (a,h,z) => [x-a,y+h,z];
  const plate = (scale,z,fill) => b.face(panel.map(([a,h])=>point(a*scale,h*scale,z)),fill);
  const localFace = (pts, z, tint) => b.face(pts.map(([a,h])=>point(a,h,z)),tint);
  plate(1,.13,dark);
  for(let k=0;k<panel.length;k++){
    const a=panel[k], c=panel[(k+1)%panel.length];
    b.face([point(...a,.13),point(...c,.13),point(...c,-.12),point(...a,-.12)],dark,k%2?.76:.93);
  }
  plate(1,-.12,dark); plate(.925,-.155,accent); plate(.78,-.19,cream);
  // Pictogram: intact curved verge, two visible wheel wells, pitched body and
  // window. Two little parallel reflectors read even in dark race palettes.
  const contour = [[-1.02,-.50],[-.66,-.46],[-.21,-.28],[.42,.02],[.79,.10],[1.02,.12]];
  for(let i=1;i<contour.length;i++){
    const [u,g]=contour[i-1], [v,h]=contour[i];
    localFace([[u,g],[v,h],[v,h-.16],[u,g-.16]],-.24,dark);
  }
  const car = (a,h) => [-.08+a*.92-h*.39,.06+a*.39+h*.92];
  const body = (pts, z, tint) => localFace(pts.map(([a,h])=>car(a,h)),z,tint);
  body([[-.61,-.07],[.57,-.07],[.62,.11],[.46,.22],[-.48,.22],[-.64,.14]],-.27,dark);
  body([[-.40,.17],[-.23,.46],[.12,.47],[.42,.20]],-.28,dark);
  body([[-.25,.23],[-.15,.39],[.07,.39],[.24,.23]],-.31,accent);
  for(const a of [-.37,.36]){
    const wheel=Array.from({length:10},(_,i)=>[a+Math.cos(i*.2*Math.PI)*.154,-.08+Math.sin(i*.2*Math.PI)*.154]);
    body(wheel,-.31,dark);
    body(wheel.map(([u,h])=>[a+(u-a)*.39,-.08+(h+.08)*.39]),-.34,cream);
  }
  distancePost(b,w+.73,1.6,dark,accent,cream);
}

function paintEdges(b,w,tint) {
  for (const dir of [-1,1]) for(let i=0;i<3;i++) {
    // Thin inlaid ticks stay against the shoulder, clear of every driving lane.
    const x=dir*(w-.40), z=-5+i*3.1, inset=dir*(.36+i*.13);
    b.face([[x,.14,z],[x-inset,.14,z],[x-inset,.14,z+.73],[x,.14,z+.73]],tint,1.16);
  }
}

function crestFlags(b,w,style) {
  const [,dark,accent,cream]=style;
  for(const dir of [-1,1]){
    const x = dir*(w+.85), h = 3.75;
    distancePost(b,x,h,dark,accent,cream);
    b.face([[x,h-.10,0],[x+dir*1.84,h-.35,.25],[x+dir*.67,h-.77,.14],[x,h-.96,0]],accent,1.22);
    b.face([[x+dir*.21,h-.19,.01],[x+dir*.46,h-.23,.035],[x+dir*.46,h-.83,.035],[x+dir*.21,h-.88,.01]],cream,1.15);
  }
}

export function appendClimbMarkers(track, start, end, getBatch) {
  const w = track.theme.width/2, style = palettes[track.theme.id];
  for (const climb of track.climbs) for(const marker of climb.markers){
    if(marker.s<start || marker.s>=end) continue;
    const b=getBatch();
    b.at(marker.s);
    if(marker.kind==='sign') hillSign(b,w,style);
    else if(marker.kind==='crest') crestFlags(b,w,style);
    else {
      for(const side of [-1,1]) distancePost(b,side*(w+.72),1.95,style[1],style[2],style[3]);
    }
    paintEdges(b,w,style[2]);
  }
}
