import assert from 'node:assert/strict';
import test from 'node:test';
import { TRACKS } from '../web/src/content.js';
import { createTrack, mod } from '../web/src/track.js';
import { planClimbs, appendClimbMarkers } from '../web/src/climb-markers.js';
import { passageGeometry } from '../web/src/passage-mesh.js';

function delta(a,b,length) { return mod(a-b+length/2,length)-length/2; }

test('ordinary hill signs and summits follow the driven elevation on every location and clear the jump markings', () => {
  for (const theme of TRACKS) {
    const track = createTrack(theme), { length, climbs } = track;
    assert.ok(climbs.length >= 2, theme.id + ' has no hill route');
    for (const c of climbs) {
      const observed = track.sample(c.end).p.y - track.sample(c.start).p.y;
      assert.ok(Math.abs(c.rise-observed) < .02 && c.rise >= 2, theme.id + ' detached from road height');
      const sign = c.markers.find(m => m.kind === 'sign');
      assert.ok(sign,theme.id + ' missing grade warning');
      const advance = delta(c.start, sign.s, length);
      assert.ok(advance >= -29 && advance <= 55, theme.id + ' late warning or too far from foot');
      if (advance < 0) assert.ok(track.jumps.some(j=>Math.abs(delta(c.start,j.gapEnd + 20,length))<8));
      for (const mark of c.markers) {
        assert.ok(mark.s >= 0 && mark.s < length);
        assert.ok(track.jumps.every(j => mod(mark.s-j.start+49,length) > j.gapEnd-j.start+78));
        assert.ok(track.pads.every(p=>Math.abs(delta(p.s, mark.s,length))>12));
        if (mark.kind === 'crest') {
          const above = track.sample(mark.s).p.y;
          assert.ok(above >= track.sample(mark.s-30).p.y-.08);
          assert.ok(above > track.sample(mark.s+22).p.y-.45, theme.id+' false summit');
        }
      }
    }
    assert.ok(climbs.some(c=>c.end-c.start > 150 && c.markers.some(m=>m.kind==='grade')));
    // On Acorn Avenue both main hills flow directly into protected launches.
    // Mark a skyline only when a real summit exists outside a launch approach.
    assert.ok(climbs.some(c=>c.markers.some(m=>m.kind==='crest'))
      || climbs.every(c=>track.jumps.some(j=>Math.abs(delta(c.end,j.start-40,length))<8)),
      theme.id+' missing skyline flags');
  }
});

test('signage joins the existing scenery draw, changes with location, and leaves the center lanes open', () => {
  const tracks = new Set();
  for (const theme of TRACKS) {
    const track = createTrack(theme), colors = new Set(), w=theme.width/2;
    // Count only the geometry added by the signs. The real production batch
    // implements both of these primitives and emits a single indexed draw.
    let center;
    const fake = {
      at(s) { center=s; },
      spar(a,b,r1,r2,color) { colors.add(color); assert.ok(Math.abs(a[0]) >= w+.6 && Math.abs(b[0])>=w+.6); },
      face(points,color) {
        colors.add(color);
        for(const [x,y,z] of points){
          assert.ok(Number.isFinite(center+y+z));
          assert.ok(Math.abs(x)>w-1.16 || y>2, theme.id+' hill marking crosses a driving lane');
        }
      },
    };
    appendClimbMarkers(track,0,track.length,()=>fake);
    tracks.add([...colors].sort().join('/'));
    const count=Math.ceil(track.length/125);
    for(let index=0;index<count;index++){
      const start=track.length*index/count, end=track.length*(index+1)/count;
      const markers=track.climbs.flatMap(c=>c.markers).filter(m=>m.s>=start&&m.s<end);
      if(!markers.length) continue;
      const g=passageGeometry({...track,passages:[],jumps:track.jumps},start,end);
      // Beach and frozen falls can also own a waterfall in this same batch.
      const existing=passageGeometry({...track,climbs:[],passages:[]},start,end);
      const added=(g.index.count-(existing?.index.count??0))/3;
      assert.ok(added>0 && added<420,theme.id+' added '+added+' triangles in a chunk');
      assert.ok(Number.isFinite(g.boundingSphere.radius));
      g.dispose();
      existing?.dispose();
    }
  }
  assert.equal(tracks.size,TRACKS.length);
});

test('a flat road has no warnings; a sustained hill that crosses the grid is detected once', () => {
  const frames=Array.from({length:300},()=>({p:{y:1}})), length=1200;
  assert.deepEqual(planClimbs(frames,length,[],[]),[]);
  frames.forEach((f,i)=>{f.p.y=15*Math.sin(2*Math.PI*i/frames.length);});
  const hills=planClimbs(frames,length,[],[]);
  assert.equal(hills.length,1);
  assert.ok(hills[0].start>length*.65 && hills[0].end>length*1.18);
  assert.ok(hills[0].markers.some(m=>m.kind==='sign' && m.s<90), 'first lap must see a sign after the grid');
});
