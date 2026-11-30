import test from 'node:test';
import assert from 'node:assert/strict';
import {TRACKS} from '../web/src/content.js';
import {createTrack} from '../web/src/track.js';
import {terrainMesh} from '../web/src/terrain.js';

test('inside hills stay right side up and meet the lower ground on all 20 tracks',()=>{
  for(const theme of TRACKS){
    const track=createTrack(theme),chunks=Math.ceil(track.length/125),w=theme.width/2;
    for(let i=0;i<chunks;i++)for(const [lo,hi] of [[-90,-w-1],[w+1,90]]){
      const g=terrainMesh(track,i*track.length/chunks,(i+1)*track.length/chunks,lo,hi);
      const vertices=g.attributes.position.array,indices=g.index.array;
      let minY=Infinity;
      for(let j=1;j<vertices.length;j+=3)minY=Math.min(minY,vertices[j]);
      assert.ok(minY<=-9,theme.name+' has a floating outer terrain edge');
      for(let j=0;j<indices.length;j+=3){
        const a=indices[j]*3,b=indices[j+1]*3,c=indices[j+2]*3;
        // Y component of the face normal before shading averages adjacent faces.
        const ny=(vertices[b+2]-vertices[a+2])*(vertices[c]-vertices[a])-
          (vertices[b]-vertices[a])*(vertices[c+2]-vertices[a+2]);
        assert.ok(ny>0,theme.name+' has an inverted hillside in chunk '+i);
      }
      g.dispose();
    }
  }
});
