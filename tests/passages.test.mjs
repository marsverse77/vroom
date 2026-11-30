import test from 'node:test';
import assert from 'node:assert/strict';
import {TRACKS} from '../web/src/content.js';
import {createTrack} from '../web/src/track.js';
import {passageGeometry} from '../web/src/passage-mesh.js';
import {routeRelief,SIGNATURES} from '../web/src/passages.js';

test('all 20 tracks stream distinct passages with bounded geometry and chunk-independent placement',()=>{
  const itineraries=new Set();
  for(const theme of TRACKS){
    const track=createTrack(theme),{passages,length}=track;
    assert.ok(passages.some(p=>track.locationName((p.start+p.end)/2)===SIGNATURES[theme.id]));
    itineraries.add(passages.map(p=>p.kind).join('/'));
    assert.ok(passages.length>=3);
    assert.ok(passages[0].start<length*.025,'first passage within view from the grid');
    assert.ok(passages.at(-1).end>.69*length);
    assert.ok(passages.reduce((n,p)=>n+p.end-p.start,0)>length*.26);
    let totalTriangles=0;
    const count=Math.ceil(length/125);
    for(let i=0;i<count;i++){
      const g=passageGeometry(track,length*i/count,length*(i+1)/count);
      if(!g)continue;
      const triangles=g.index.count/3;
      assert.ok(triangles<5000,theme.id+' passage exceeded per-chunk budget');
      assert.ok(g.boundingSphere.radius>0 && Number.isFinite(g.boundingSphere.radius));
      totalTriangles+=triangles;
      g.dispose();
    }
    const full=passageGeometry(track,0,length);
    assert.equal(full.index.count/3,totalTriangles,theme.id+' lost or duplicated modules at chunk edges');
    full.dispose();
  }
  assert.equal(itineraries.size,20);
});

test('waterfalls and wormhole wrap the airborne gap; canyon rollers change the driven slope',()=>{
  for(const [id,kind] of [['jungle','cascade'],['beach','cape'],['ice','icefall'],['galaxy','vortex']]){
    const track=createTrack(TRACKS.find(t=>t.id===id)),jump=track.jumps[1],section=track.passages.find(p=>p.kind===kind);
    assert.ok(section.start<jump.s-35 && section.end>jump.s+42);
    assert.ok(track.isGap(jump.s+15));
  }
  const canyon=createTrack(TRACKS.find(t=>t.id==='canyon'));
  const wash=canyon.passages.find(p=>p.kind==='wash');
  let maxHeight=0,minHeight=0;
  for(let s=wash.start;s<wash.end;s+=.5){
    const y=routeRelief('canyon',s,canyon.length);
    maxHeight=Math.max(maxHeight,y);minHeight=Math.min(minHeight,y);
    assert.equal(canyon.zone(s).surface,'dirt');
  }
  assert.ok(maxHeight-minHeight>3);
  assert.equal(routeRelief('canyon',wash.end+1,canyon.length),0);
});
