import { crossed,mod } from './track.js';
export const RACER_COUNT = 8;
const startDistances = [2, 4, 11, 13, 20, 22, 31];
const startLanes = [-3.9, 3.9, -3.4, 3.4, -4.15, 4.15, -3.2];
const paceOffsets = [-1.8, -.6, -.9, .3, -.1, .9, 1.2];
export const CRUISE_SPEED = 38;
export const BOOST_SPEED = 62;

export class Race {
  constructor(track,car){this.track=track;this.car=car;this.slopeFrame=track.sample(0);this.s=0;this.lateral=0;this.lateralSpeed=0;this.heading=0;this.speed=0;this.time=0;this.charge=100;this.boosting=false;this.boostLocked=false;this.padTime=0;this.jump=0;this.jumpVelocity=0;this.collected=new Set();this.finished=false;this.resets=0;this.padHits=0;this.jumps=0;this.events=[];this.buddies=[...startDistances];this.buddyLanes=[...startLanes];
    this.buddySpeeds=new Float32Array(RACER_COUNT-1);
    this.buddyOffsets=new Float32Array(RACER_COUNT-1);
    this.buddyImpulses=new Float32Array(RACER_COUNT-1);
    this.buddySlow=new Float32Array(RACER_COUNT-1);
    this.clearTimes=new Float32Array(RACER_COUNT-1);
    this.previousBuddyOffsets=new Float32Array(RACER_COUNT-1);
    this.buddyYield=new Float32Array(RACER_COUNT-1);
    this.contacts=new Set();this.bumpTime=0;this.impacts=0;this.lastImpact=null;this.lastBreak=null;this.hitObstacles=new Set();this.bonusStars=0;this.jumpAwards=0;this.rank=RACER_COUNT;}
  reset(){this.lateral=0;this.lateralSpeed=0;this.heading=0;this.speed=Math.max(15,this.speed*.6);this.resets++;this.events.push('reset');}
  step(dt,input={}){
    if(this.finished)return;dt=Math.min(Math.max(dt,0),1/30);this.time+=dt;this.events.length=0;
    if(!Number.isFinite(this.s)||!Number.isFinite(this.lateral)){this.s=0;this.reset();}
    if(!Number.isFinite(this.heading)||Math.abs(this.heading)>Math.PI*.6)this.reset();
    if(!input.boost)this.boostLocked=false;
    this.boosting=this.padTime>0||(!!input.boost&&!this.boostLocked&&this.charge>0);
    if(input.boost&&this.boosting&&this.padTime<=0){this.charge=Math.max(0,this.charge-dt*25);if(this.charge===0)this.boostLocked=true;}else this.charge=Math.min(100,this.charge+dt*8);
    this.padTime=Math.max(0,this.padTime-dt);
    const slope=this.track.sample(this.s,this.slopeFrame).t.y;
    const target=(this.boosting?BOOST_SPEED:CRUISE_SPEED)*this.car.speed-slope*13;
    // Nitro kicks in quickly. On release, carry the extra speed into the next turn.
    const response=this.boosting?3.2:this.speed<target?2.15:1.35;
    this.speed+=(target-this.speed)*(1-Math.exp(-dt*response));
    const previousLateral=this.lateral;
    const steer=Math.max(-1,Math.min(1,input.steer||0));
    const surface=this.track.zone(this.s).surface,grip=Math.min(this.track.theme.grip,({ice:.72,dirt:.86,wood:.93,stone:.95})[surface]||1);
    this.lateralSpeed+=((steer*8.2*this.car.handling)-this.lateralSpeed)*Math.min(1,dt*6*grip);
    this.lateral+=this.lateralSpeed*dt;
    if(!steer)this.lateral*=Math.exp(-dt*.32);
    const limit=this.track.theme.width/2-1.25;
    if(Math.abs(this.lateral)>limit){this.lateral=Math.sign(this.lateral)*limit;this.lateralSpeed*=.15;this.speed=Math.max(0,this.speed-dt*7);}
    this.heading+=(steer*.17-this.heading)*Math.min(1,dt*7);
    this.bumpTime=Math.max(0,this.bumpTime-dt);
    // Same-lane traffic eases the following car back. No bump event is sent.
    for(let i=0;i<this.buddies.length;i++){
      const gap=this.buddies[i]-this.s;
      if(gap<3.7||gap>17||Math.abs(this.lateral-this.buddyLanes[i]-this.buddyOffsets[i])>2.05)continue;
      const safe=this.buddySpeeds[i]+Math.max(0,gap-4.8)*1.6;
      this.speed-=Math.max(0,this.speed-safe)*(1-Math.exp(-dt*8));
      if(gap>=4.35)this.speed=Math.min(this.speed,this.buddySpeeds[i]+Math.max(0,gap-4.55)/Math.max(dt,.001));
    }
    const prev=this.s;this.s+=this.speed*dt;
    for(const p of this.track.pads)if(crossed(prev,this.s,p.s,this.track.length)&&Math.abs(this.lateral-p.lane)<3.4){this.padTime=1.8;this.charge=Math.min(100,this.charge+26);this.padHits++;this.events.push('pad');}
    for(const p of this.track.jumps)if(crossed(prev,this.s,p.s,this.track.length)&&this.jump<=.01){this.jumpVelocity=(p.power||9)*this.track.theme.gravity**.25;this.jumpDuration=2*this.jumpVelocity/(18*this.track.theme.gravity);this.airTime=0;this.canSpin=p.spin;this.spinStarted=false;this.spinning=false;this.jumpRewarded=false;this.jumps++;this.events.push('jump');}
    if(this.jump>0){this.airTime+=dt;if(input.spin&&this.canSpin&&!this.spinStarted&&this.airTime<this.jumpDuration*.35){this.spinStarted=true;this.spinning=true;this.spinStart=this.airTime;this.events.push('spin');}}
    if(this.jump>0||this.jumpVelocity>0){const previousV=this.jumpVelocity;this.jumpVelocity-=18*this.track.theme.gravity*dt;this.jump=Math.max(0,this.jump+this.jumpVelocity*dt);if(!this.jumpRewarded&&previousV>0&&this.jumpVelocity<=0){this.jumpRewarded=true;this.bonusStars+=3;this.jumpAwards++;this.events.push('jump-reward');}if(this.jump===0){this.jumpVelocity=0;if(this.spinning){this.bonusStars+=2;this.events.push('spin-reward');this.spinning=false;}}}
    this.track.stars.forEach((p,i)=>{if(!this.collected.has(i)&&crossed(prev,this.s,p.s,this.track.length)&&Math.abs(this.lateral-p.lane)<2.5){this.collected.add(i);this.lastStarIndex=i;this.charge=Math.min(100,this.charge+5);this.events.push('star');}});
    // Sweep the car nose through each prop so boost and 30 Hz frames cannot skip a hit.
    if(this.jump < .8) for(const obstacle of this.track.obstacles){
      if(prev - 1.7 > obstacle.s || this.s + 2 < obstacle.s || this.hitObstacles.has(obstacle.index)) continue;
      if(Math.abs(this.lateral-obstacle.lane)>1.65) continue;
      this.hitObstacles.add(obstacle.index);
      const side=-Math.sign(obstacle.lane);
      const impact={id:++this.impacts, s:obstacle.s, lateral:obstacle.lane, kind:obstacle.kind, yaw:obstacle.yaw, speed:this.speed};
      this.lastBreak=impact;
      this.lastImpact=impact;
      this.lateralSpeed+=side*(this.boosting?2.0:3.8);
      this.speed*=this.boosting?.98:.91;
      this.bumpTime=.37;
      this.bumpSide=side;
      this.events.push('bump');
    }
    this.advanceField(dt,slope,limit);
    this.resolveCarContacts(dt,limit,prev,previousLateral);
    this.keepTrafficClear(limit,prev,previousLateral,dt);
    if(this.s>=this.track.length){this.s=this.track.length;this.finished=true;this.events.push('finish');}
  }
  advanceField(dt,slope,limit){
    const pace=CRUISE_SPEED*this.car.speed-slope*13;
    const spread=Math.min(1,Math.max(0,(this.time-2)/3));
    for(let i=0;i<this.buddies.length;i++){
      const s=this.buddies[i],lane=this.buddyLanes[i];
      this.buddySlow[i]=Math.max(0,this.buddySlow[i]-dt);
      const ds=s-this.s;
      const dl=lane+this.buddyOffsets[i]-this.lateral;
      this.previousBuddyOffsets[i]=this.buddyOffsets[i];
      // A slower buddy offers a passing lane when approached from behind.
      if(Math.abs(ds)>21)this.buddyYield[i]=0;
      else if(ds>4&&ds<17&&Math.abs(dl)<2.1&&!this.buddyYield[i]&&this.speed>this.buddySpeeds[i]+.5){
        let side=Math.abs(dl)>.2?Math.sign(dl):Math.sign(lane)||1;
        if(Math.abs(this.lateral+side*2.9)>limit)side=-side;
        const destination=this.lateral+side*2.9;
        let clear=true;
        for(let j=0;j<this.buddies.length;j++){
          if(j===i||Math.abs(this.buddies[j]-s)>7)continue;
          const other=this.buddyLanes[j]+this.buddyOffsets[j];
          if(other>Math.min(lane,destination)-2.4&&other<Math.max(lane,destination)+2.4){clear=false;break;}
        }
        if(clear)this.buddyYield[i]=destination-lane;
      }
      this.buddyOffsets[i]+=this.buddyImpulses[i]*dt;
      this.buddyImpulses[i]*=Math.exp(-dt*4.6);
      this.buddyOffsets[i]+=(this.buddyYield[i]-this.buddyOffsets[i])*(1-Math.exp(-dt*(this.buddySlow[i]>0?.2:1.45)));
      this.buddyOffsets[i]=Math.max(-limit-lane,Math.min(limit-lane,this.buddyOffsets[i]));
      const separation=Math.max(-1.5,Math.min(3,(this.s-s)*.019));
      let target=pace+spread*(paceOffsets[i]+Math.sin(this.time*.35+i)*.75+separation);
      if(this.buddySlow[i]>0)target-=4;
      if(ds< -3.7&&ds> -17&&Math.abs(dl)<2.05)target=Math.min(target,this.speed+Math.max(0,-ds-4.8)*1.6);
      // Leave room for the preceding car in the same file. All cars start from
      // rest and share the launch curve before individual pacing takes over.
      for(let j=0;j<this.buddies.length;j++){
        const gap=this.buddies[j]-s;
        if(gap<=0||gap>=9||Math.abs(lane+this.buddyOffsets[i]-this.buddyLanes[j]-this.buddyOffsets[j])>2.4)continue;
        target=Math.min(target,this.buddySpeeds[j]+Math.max(0,gap-6.2)*2);
      }
      this.buddySpeeds[i]+=(target-this.buddySpeeds[i])*(1-Math.exp(-dt*2.15));
    }
    for(let i=0;i<this.buddies.length;i++)this.buddies[i]+=this.buddySpeeds[i]*dt;
  }
  resolveCarContacts(dt,limit,previousS,previousLateral){
    for(let i=0;i<this.buddies.length;i++){
      const ds=this.buddies[i]-this.s,lane=this.buddyLanes[i]+this.buddyOffsets[i],dl=this.lateral-lane;
      if(this.contacts.has(i)){
        const clear=Math.abs(ds)>5.8||Math.abs(dl)>3.55;
        this.clearTimes[i]=clear?this.clearTimes[i]+dt:0;
        if(this.clearTimes[i]>=.3)this.contacts.delete(i);
        continue;
      }
      // A side hit occurs when the flanks actually close across the lateral
      // contact plane while the cars overlap lengthwise. Nose/tail following,
      // starting-grid proximity and an already-overlapping pair stay quiet.
      if(this.time<2.5||this.jump>.3||Math.abs(dl)>2.1)continue;
      const previousDl=previousLateral-this.buddyLanes[i]-this.previousBuddyOffsets[i];
      if(Math.abs(previousDl)<2.1||Math.abs(previousDl)-Math.abs(dl)<dt*.2)continue;
      const crossing=(Math.abs(previousDl)-2.1)/(Math.abs(previousDl)-Math.abs(dl));
      const previousDs=this.buddies[i]-this.buddySpeeds[i]*dt-previousS;
      if(Math.abs(previousDs+(ds-previousDs)*crossing)>3.1)continue;
      this.contacts.add(i);
      this.clearTimes[i]=0;
      const side=Math.abs(dl)>.1?Math.sign(dl):i%2?1:-1;
      this.lateralSpeed+=side*13;
      this.lateral=Math.max(-limit,Math.min(limit,this.lateral+side*.36));
      this.buddyImpulses[i]-=side*13;
      this.buddyOffsets[i]=Math.max(-limit-this.buddyLanes[i],Math.min(limit-this.buddyLanes[i],this.buddyOffsets[i]-side*.36));
      this.speed*=.88;
      this.buddySpeeds[i]*=.91;
      this.buddySlow[i]=.65;
      this.bumpTime=.5;
      this.bumpSide=side;
      this.impacts++;
      this.lastSide=this.lastImpact={id:this.impacts,source:'side',s:(this.s+this.buddies[i])/2,lateral:(this.lateral+lane)/2};
      this.events.push('bump');
    }
  }
  keepTrafficClear(limit,previousS,previousLateral,dt){
    // Keep the collision envelopes apart even while a pair is latched. A
    // sustained steering press against a rail must not push one body into another.
    this.rank=1;
    for(let i=0;i<this.buddies.length;i++){
      const lane=this.buddyLanes[i]+this.buddyOffsets[i],dl=this.lateral-lane;
      const ds=this.buddies[i]-this.s,previousDs=this.buddies[i]-this.buddySpeeds[i]*dt-previousS;
      if(this.jump<.4&&Math.abs(ds)<4.5&&Math.abs(dl)<2.12){
        if(Math.abs(previousDs)>=4.35){
          if(previousDs>0){this.s=Math.max(previousS,this.buddies[i]-4.5);this.speed=Math.min(this.speed,this.buddySpeeds[i]);}
          else{this.buddies[i]=this.s-4.5;this.buddySpeeds[i]=Math.min(this.buddySpeeds[i],this.speed);}
        }else{
          const previousDl=previousLateral-this.buddyLanes[i]-this.previousBuddyOffsets[i];
          const side=Math.sign(previousDl)||Math.sign(dl)||1;
          const missing=2.12-side*dl;
          const playerRoom=Math.max(0,limit-side*this.lateral);
          const rivalRoom=Math.max(0,limit+side*lane);
          const rivalMove=Math.min(rivalRoom,missing-Math.min(playerRoom,missing*.5));
          this.buddyOffsets[i]-=side*rivalMove;
          this.lateral+=side*Math.min(playerRoom,missing-rivalMove);
          if(this.lateralSpeed*side<0)this.lateralSpeed=0;
        }
      }
    }
    for(let i=0;i<this.buddies.length;i++)if(this.buddies[i]>this.s)this.rank++;
  }
  get progress(){return this.s/this.track.length;}
  get stars(){return this.collected.size+this.bonusStars;}
}
export function frameBudget(samples,quality){const avg=samples.reduce((a,b)=>a+b,0)/Math.max(1,samples.length);return avg>23?Math.max(.65,quality-.1):avg<17?Math.min(1.5,quality+.05):quality;}
