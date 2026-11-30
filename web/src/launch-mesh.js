import {BufferGeometry, Color, Float32BufferAttribute} from 'three';
import {rampHeight} from './launches.js';

// Both meshes live in the lip's streamed chunk. World-space vertices follow the
// spline; a curved or steep approach cannot slide sideways off its launch.
export function launchMesh(track, ramp) {
  const deck = {pos:[], uv:[]}, paint = {pos:[], colors:[]}, banks = {pos:[], uv:[], colors:[]};
  const frames = new Map();
  const {s:lip, start, halfWidth:w, gapEnd:landing} = ramp;
  const accent = new Color(track.theme.accent);
  const dark = new Color('#193643'), ivory = new Color('#fff4c6');
  const white = new Color('#ffffff');
  function quad(batch, corners, color, projection) {
    for (const index of [0,1,2,0,2,3]) {
      const [x,s,y] = corners[index];
      if (!frames.has(s)) frames.set(s,track.sample(s));
      const f = frames.get(s);
      batch.pos.push(f.p.x+f.right.x*x,f.p.y+y,f.p.z+f.right.z*x);
      if (batch.uv) {
        if(projection)batch.uv.push((projection==='cross'?x:s)/5, y/5);
        else batch.uv.push(x/9,s/9);
      }
      if(batch.colors){
        const shade=batch===banks ? .70+.30*Math.min(1,Math.max(0,(y+3.6)/5)) : 1;
        batch.colors.push(color.r*shade,color.g*shade,color.b*shade);
      }
    }
  }
  function point(x,s,offset) { return [x,s,.04+rampHeight(ramp,s)+offset]; }
  function surface(a,b,left,right,color,offset=.045) {
    quad(paint,[point(left,a,offset),point(left,b,offset),point(right,b,offset),point(right,a,offset)],color);
  }
  function chevron(s,half,depth,color,offset,width) {
    for (const sign of [-1,1]) {
      quad(paint,[point(sign*half,s,offset),point(sign*half,s+width,offset),
        point(0,s+depth+width,offset),point(0,s+depth,offset)],color);
    }
  }
  // Profiled road deck and the exposed outer cheeks. A stepped, coloured edge
  // makes the amount of rise legible from the side during the jump snapshot.
  const steps = 14;
  for (let i=0;i<steps;i++) {
    const a=start+(lip-start)*i/steps, b=start+(lip-start)*(i+1)/steps;
    quad(deck,[point(-w,a,0),point(-w,b,0),point(w,b,0),point(w,a,0)]);
    for(const sign of [-1,1]) {
      const x=sign*w;
      quad(banks,[[x,a,-.22],[x,b,-.22],point(x,b,0),point(x,a,0)],white,'along');
      const bounds=[x,sign*(w-.42)].sort((l,r)=>l-r);
      surface(a,b,...bounds,i%4<2?ivory:accent);
    }
  }
  // Three advance warnings grow towards the foot. The launch gets a broader
  // arrow and a bright transverse lip, distinct from the glowing boost pads.
  for (const [offset,width] of [[-31,.28],[-21,.37],[-11,.46]]) {
    const s = start+offset;
    chevron(s,w*width+.19,1.65,dark,.11,1.52);
    chevron(s+.2,w*width,1.65,ivory,.13,.85);
  }
  for(const fraction of [.23,.58]) {
    const s=start+(lip-start)*fraction;
    chevron(s,w*.76,2.25,dark,.082,1.9);
    chevron(s+.25,w*.72,2.25,accent,.10,1.08);
    chevron(s+.42,w*.53,2.25,ivory,.115,.35);
  }
  surface(lip-1.45,lip-.58,-w,w,dark);
  surface(lip-.58,lip,-w,w,ivory);
  // An actual visible break, then a solid receiving face and guide strips.
  for(const [distance,base,top,inside] of [[lip,-1.4,ramp.rise+.04,-1],[landing,-3.6,.04,1]]){
    const stepsAcross=8, ridge=top-(top-base)*.40;
    for(let i=0;i<stepsAcross;i++){
      const x=-w+2*w*i/stepsAcross, next=-w+2*w*(i+1)/stepsAcross;
      const mid=(j,side)=>[side,distance+inside*(.09+.25*Math.sin(j*1.73)**2),ridge+.15*Math.sin(j*2.13)];
      const loA=[x,distance+inside*.44,base], loB=[next,distance+inside*.44,base];
      const midA=mid(i,x), midB=mid(i+1,next);
      quad(banks,[loA,loB,midB,midA],white,'cross');
      quad(banks,[midA,midB,[next,distance,top],[x,distance,top]],white,'cross');
    }
  }
  surface(landing+.05,landing+.9,-w,w,accent,.09);
  for(const sign of [-1,1]) {
    const limits=[sign*(w-.4),sign*(w-.86)].sort((l,r)=>l-r);
    surface(landing+.9,landing+13,...limits,ivory,.09);
  }
  function geometry(batch) {
    const mesh=new BufferGeometry();
    mesh.setAttribute('position',new Float32BufferAttribute(batch.pos,3));
    if (batch.uv) mesh.setAttribute('uv',new Float32BufferAttribute(batch.uv,2));
    if (batch.colors) mesh.setAttribute('color',new Float32BufferAttribute(batch.colors,3));
    mesh.computeVertexNormals();
    mesh.computeBoundingSphere();
    return mesh;
  }
  return {deck:geometry(deck),trim:geometry(paint),banks:geometry(banks)};
}
