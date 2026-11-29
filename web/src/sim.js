import { crossed,mod } from './track.js';
export class Race {
  constructor(track,car){this.track=track;this.car=car;this.slopeFrame=track.sample(0);this.s=0;this.lateral=0;this.lateralSpeed=0;this.heading=0;this.speed=0;this.time=0;this.charge=100;this.boosting=false;this.boostLocked=false;this.padTime=0;this.jump=0;this.jumpVelocity=0;this.collected=new Set();this.finished=false;this.resets=0;this.padHits=0;this.jumps=0;this.events=[];this.buddies=[-5,-10,-15];this.buddyLanes=[0,4,-4];this.buddyOffsets=[0,0,0];this.buddyImpulses=[0,0,0];this.buddySlow=[0,0,0];this.contacts=new Set();this.bumpTime=0;this.impacts=0;this.lastImpact=null;this.bonusStars=0;this.jumpAwards=0;this.rank=1;}
  reset(){this.lateral=0;this.lateralSpeed=0;this.heading=0;this.speed=Math.max(15,this.speed*.6);this.resets++;this.events.push('reset');}
  step(dt,input={}){
    if(this.finished)return;dt=Math.min(Math.max(dt,0),1/30);this.time+=dt;this.events.length=0;
    if(!Number.isFinite(this.s)||!Number.isFinite(this.lateral)){this.s=0;this.reset();}
    if(!Number.isFinite(this.heading)||Math.abs(this.heading)>Math.PI*.6)this.reset();
    if(!input.boost)this.boostLocked=false;
    this.boosting=this.padTime>0||(!!input.boost&&!this.boostLocked&&this.charge>0);
    if(input.boost&&this.boosting&&this.padTime<=0){this.charge=Math.max(0,this.charge-dt*25);if(this.charge===0)this.boostLocked=true;}else this.charge=Math.min(100,this.charge+dt*8);
    this.padTime=Math.max(0,this.padTime-dt);
    const slope=this.track.sample(this.s,this.slopeFrame).t.y,target=Math.max(26,(this.boosting?48:31)*this.car.speed-slope*13);this.speed+=(target-this.speed)*Math.min(1,dt*1.6);
    const steer=Math.max(-1,Math.min(1,input.steer||0));
    const surface=this.track.zone(this.s).surface,grip=Math.min(this.track.theme.grip,({ice:.72,dirt:.86,wood:.93,stone:.95})[surface]||1);
    this.lateralSpeed+=((steer*8.2*this.car.handling)-this.lateralSpeed)*Math.min(1,dt*6*grip);
    this.lateral+=this.lateralSpeed*dt;
    if(!steer)this.lateral*=Math.exp(-dt*.32);
    const limit=this.track.theme.width/2-1.25;
    if(Math.abs(this.lateral)>limit){this.lateral=Math.sign(this.lateral)*limit;this.lateralSpeed*=.15;this.speed=Math.max(20,this.speed-dt*7);}
    this.heading+=(steer*.17-this.heading)*Math.min(1,dt*7);
    this.bumpTime=Math.max(0,this.bumpTime-dt);
    const prev=this.s;this.s+=this.speed*dt;
    for(const p of this.track.pads)if(crossed(prev,this.s,p.s,this.track.length)&&Math.abs(this.lateral-p.lane)<3.4){this.padTime=1.8;this.charge=Math.min(100,this.charge+26);this.padHits++;this.events.push('pad');}
    for(const p of this.track.jumps)if(crossed(prev,this.s,p.s,this.track.length)&&this.jump<=.01){this.jumpVelocity=(p.power||9)*this.track.theme.gravity**.25;this.jumpDuration=2*this.jumpVelocity/(18*this.track.theme.gravity);this.airTime=0;this.canSpin=p.spin;this.spinStarted=false;this.spinning=false;this.jumpRewarded=false;this.jumps++;this.events.push('jump');}
    if(this.jump>0){this.airTime+=dt;if(input.spin&&this.canSpin&&!this.spinStarted&&this.airTime<this.jumpDuration*.35){this.spinStarted=true;this.spinning=true;this.spinStart=this.airTime;this.events.push('spin');}}
    if(this.jump>0||this.jumpVelocity>0){const previousV=this.jumpVelocity;this.jumpVelocity-=18*this.track.theme.gravity*dt;this.jump=Math.max(0,this.jump+this.jumpVelocity*dt);if(!this.jumpRewarded&&previousV>0&&this.jumpVelocity<=0){this.jumpRewarded=true;this.bonusStars+=3;this.jumpAwards++;this.events.push('jump-reward');}if(this.jump===0){this.jumpVelocity=0;if(this.spinning){this.bonusStars+=2;this.events.push('spin-reward');this.spinning=false;}}}
    this.track.stars.forEach((p,i)=>{if(!this.collected.has(i)&&crossed(prev,this.s,p.s,this.track.length)&&Math.abs(this.lateral-p.lane)<2.5){this.collected.add(i);this.charge=Math.min(100,this.charge+5);this.events.push('star');}});
    this.hitObstacles??=new Set();for(const obstacle of this.track.obstacles){if(this.jump>.8||this.hitObstacles.has(obstacle.index)||!crossed(prev,this.s,obstacle.s,this.track.length)||Math.abs(this.lateral-obstacle.lane)>1.6)continue;this.hitObstacles.add(obstacle.index);const side=-Math.sign(obstacle.lane);this.lateralSpeed+=side*7;this.speed=Math.max(24,this.speed*.8);this.bumpTime=.5;this.bumpSide=side;this.impacts++;this.lastImpact={id:this.impacts,s:obstacle.s,lateral:obstacle.lane,kind:obstacle.kind};this.events.push('bump');}
    this.buddies=this.buddies.map((s,i)=>{this.buddyOffsets[i]+=this.buddyImpulses[i]*dt;this.buddyImpulses[i]*=Math.exp(-dt*6);this.buddyOffsets[i]*=Math.exp(-dt*1.6);this.buddyOffsets[i]=Math.max(-limit-this.buddyLanes[i],Math.min(limit-this.buddyLanes[i],this.buddyOffsets[i]));this.buddySlow[i]=Math.max(0,this.buddySlow[i]-dt);return s+((29.5+i*.8)+Math.sin(this.time*.3+i)*1.5-(this.buddySlow[i]>0?6:0))*dt;});
    // Lightweight path-space contacts: both cars receive opposing impulses.
    // The route constraint stays authoritative, so a bump cannot strand a child.
    for(let i=0;i<this.buddies.length;i++){const ds=this.buddies[i]-this.s,lane=this.buddyLanes[i]+this.buddyOffsets[i],dl=this.lateral-lane;if(Math.abs(ds)>4.8||Math.abs(dl)>2.5){this.contacts.delete(i);continue;}if(this.jump>.3||Math.abs(ds)>3.7||Math.abs(dl)>1.9||this.contacts.has(i))continue;this.contacts.add(i);const side=Math.abs(dl)>.1?Math.sign(dl):i%2?1:-1;this.lateralSpeed+=side*9;this.lateral=Math.max(-limit,Math.min(limit,this.lateral+side*.28));this.buddyImpulses[i]-=side*9;this.buddyOffsets[i]-=side*.28;this.speed=Math.max(24,this.speed*.84);this.buddySlow[i]=.45;this.bumpTime=.5;this.bumpSide=side;this.impacts++;this.lastImpact={id:this.impacts,s:(this.s+this.buddies[i])/2,lateral:(this.lateral+lane)/2};this.events.push('bump');}
    this.rank=1+this.buddies.filter(s=>s>this.s).length;
    if(this.s>=this.track.length){this.s=this.track.length;this.finished=true;this.events.push('finish');}
  }
  get progress(){return this.s/this.track.length;}
  get stars(){return this.collected.size+this.bonusStars;}
}
export function frameBudget(samples,quality){const avg=samples.reduce((a,b)=>a+b,0)/Math.max(1,samples.length);return avg>23?Math.max(.65,quality-.1):avg<17?Math.min(1.5,quality+.05):quality;}
