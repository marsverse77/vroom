import assert from 'node:assert/strict';
import test from 'node:test';
import {DoubleSide, Mesh, MeshBasicMaterial, Raycaster, Vector3} from 'three';
import {TRACKS} from '../web/src/content.js';
import {createTrack} from '../web/src/track.js';
import {launchMesh} from '../web/src/launch-mesh.js';
import {rampHeight} from '../web/src/launches.js';
import {flightDuration, flightHeight} from '../web/src/jump-physics.js';
import {momentGeometry} from '../web/src/moments.js';
import {passageGeometry} from '../web/src/passage-mesh.js';

const material = new MeshBasicMaterial({side:DoubleSide});
const up = new Vector3(0,1,0), down = new Vector3(0,-1,0);

test('the actual ramp mesh meets the driving surface and does not fill the jump gap', () => {
  for (const theme of TRACKS) {
    const track = createTrack(theme);
    for (const ramp of track.jumps) {
      const {deck,trim,banks} = launchMesh(track,ramp);
      assert.ok(banks.attributes.uv.count===banks.attributes.position.count);
      const uvs=banks.attributes.uv.array;
      assert.ok(Math.max(...uvs)-Math.min(...uvs)>1);
      banks.dispose();
      const top = new Mesh(deck,material);
      for (const t of [.08,.35,.72,.98,1.2]) {
        const s = ramp.start+(ramp.s-ramp.start)*t;
        const f = track.sample(s);
        for (const lane of [-ramp.halfWidth*.83,0,ramp.halfWidth*.83]) {
          const origin = f.p.clone().addScaledVector(f.right,lane);
          origin.y += 20;
          const hits = new Raycaster(origin,down).intersectObject(top,false);
          if (t>1) assert.equal(hits.length,0,theme.id+' deck extends into gap');
          else {
            assert.ok(hits.length>0,theme.id+' has a missing piece of launch deck');
            const wheelHeight=f.p.y+.04+track.rampLiftAt(s,lane);
            assert.ok(Math.abs(hits[0].point.y-wheelHeight)<.065,theme.id+' tyre and road heights diverge');
          }
        }
      }
      assert.ok(trim.attributes.color.count>0);
      assert.ok((deck.attributes.position.count+trim.attributes.position.count)/3<250);
      deck.dispose();
      trim.dispose();
    }
  }
});

test('arches, canopies and named passages clear the car across the jump and landing', () => {
  const ray = new Raycaster();
  ray.far=3;
  for (const theme of TRACKS) {
    const track=createTrack(theme), limit=theme.width/2-1.25;
    for (const ramp of track.jumps) {
      const end=ramp.s+66*flightDuration(ramp,theme.gravity);
      const scenery=[];
      const passage=passageGeometry(track,ramp.start-27,end+18);
      if(passage)scenery.push(new Mesh(passage,material));
      for(const moment of track.moments.filter(m=>m.s>=ramp.start-70 && m.s<end+40)){
        const frame=track.sample(moment.s);
        const drop=theme.water?Math.max(2,frame.p.y):0;
        const mesh=new Mesh(momentGeometry(moment.kind,theme.width,drop,track.zone(moment.s).terrain),material);
        mesh.position.copy(frame.p);
        mesh.rotation.y=frame.angle;
        mesh.scale.set(moment.clearanceWidth,moment.clearanceScale,1);
        mesh.updateMatrixWorld();
        scenery.push(mesh);
      }
      for(let distance=ramp.start;distance<=end;distance+=3){
        const f=track.sample(distance);
        for(const lane of [-limit,-limit/2,0,limit/2,limit]){
          for(const speed of [20,28,35,45,54,66]){
            const lift=distance<=ramp.s?rampHeight(ramp,distance):flightHeight(ramp,theme.gravity,(distance-ramp.s)/speed);
            const point=f.p.clone().addScaledVector(f.right,lane);
            point.y+=lift+.42;
            ray.set(point,up);
            assert.equal(ray.intersectObjects(scenery,false).length,0,theme.id+' overhead at '+distance.toFixed(1)+' m');
          }
        }
      }
      for(const mesh of scenery)mesh.geometry.dispose();
    }
  }
});
