import {BufferGeometry, Float32BufferAttribute} from 'three';

const reach = 90;
const floor = -9.18;

// Offsetting a spline farther than its inside turn radius reverses the winding
// of the hillside. Estimate a safe reach along each side before streaming it.
export function terrainEnvelope(frames, length, width) {
  const count = frames.length, inside = new Int8Array(count);
  const radius = new Float32Array(count);
  const limits = [new Float32Array(count), new Float32Array(count)];
  for (let i=0;i<count;i++) {
    const a=frames[(i+count-1)%count],b=frames[(i+1)%count];
    const turn=Math.atan2(Math.sin(b.angle-a.angle),Math.cos(b.angle-a.angle));
    const span=Math.hypot(b.p.x-a.p.x,b.p.z-a.p.z);
    inside[i]=Math.sign(turn);
    radius[i]=Math.max(width/2+3,Math.min(reach,.7*span/Math.max(.00001,Math.abs(turn))));
  }
  for(let i=0;i<count;i++)for(let side=0;side<2;side++){
    let limit=reach;
    for(let j=-5;j<=5;j++){
      const k=(i+j+count)%count;
      if(inside[k]===(side===0?-1:1))limit=Math.min(limit,radius[k]+Math.abs(j)*.7);
    }
    limits[side][i]=limit;
  }
  return (s,side)=>{
    const u=((s%length+length)%length)/length*count;
    const i=Math.floor(u),t=u-i,row=limits[side<0?0:1];
    return row[i]+(row[(i+1)%count]-row[i])*t;
  };
}

const heights={
  canyon:13,snow:13,jungle:13,volcano:13,dino:13,crystal:13,
  beach:2.5,pirate:2.5,reef:2.5,ice:2.5,
};
export function terrainHeight(track,s,x,roadY,limit) {
  const edge=track.theme.width/2+1,off=Math.abs(x);
  const wave=Math.sin(s*.015+x*.018)*.45+.7;
  const hill=roadY-.12+Math.max(0,off-edge-1)/50*(heights[track.theme.assetFamily??track.theme.id]??7)*wave;
  // Roll the outermost flank into the shared lower ground. A high road no
  // longer leaves a floating shelf when seen from the next bend below.
  const t=Math.max(0,Math.min(1,((off-edge)/(limit-edge)-.64)/.36));
  return hill+(floor-hill)*t*t*(3-2*t);
}
export function terrainMesh(track,start,end,left,right){
  const pos=[],uv=[],indices=[];
  const rows=Math.ceil((end-start)/6),cols=7;
  for(let i=0;i<=rows;i++){
    const s=start+(end-start)*i/rows,frame=track.sample(s);
    const limit=track.landReach(s,left<0?-1:1);
    const lo=Math.max(left,-limit),hi=Math.min(right,limit);
    for(let j=0;j<=cols;j++){
      const x=lo+(hi-lo)*j/cols;
      const px=frame.p.x+frame.right.x*x,pz=frame.p.z+frame.right.z*x;
      pos.push(px,terrainHeight(track,s,x,frame.p.y,limit),pz);
      uv.push(px/12,pz/12);
      if(i<rows&&j<cols){
        const a=i*(cols+1)+j,b=a+cols+1;
        indices.push(a,b,a+1,a+1,b,b+1);
      }
    }
  }
  const g=new BufferGeometry();
  g.setAttribute('position',new Float32BufferAttribute(pos,3));
  g.setAttribute('uv',new Float32BufferAttribute(uv,2));
  g.setIndex(indices);
  g.computeVertexNormals();
  return g;
}
