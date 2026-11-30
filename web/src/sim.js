import { crossed } from './track.js';
import { launchVelocity, flightDuration } from './jump-physics.js';
import { advanceRoadGame } from './road-games.js';
export const RACER_COUNT = 8;
export const RACE_LAPS = 3;

// Total distance determines race order. Physical encounters use the nearest
// copy of the other car on the closed road, including when overtaking a backmarker.
export function roadGap(from, to, length) {
  const gap = to - from;
  return Math.abs(gap) <= length / 2 ? gap : gap - Math.round(gap/length)*length;
}
const startDistances = [2, 4, 11, 13, 20, 22, 31];
const startLanes = [-3.9, 3.9, -3.4, 3.4, -4.15, 4.15, -3.2];
// Every driver can pass. The sprinters recharge sooner and hold longer bursts,
// while the steadier drivers have a lower cruising pace.
const drivers = [
  {pace:-3.8, burst:1.2, recharge:18, padEvery:3},
  {pace:-3.2, burst:1.4, recharge:16, padEvery:3},
  {pace:-2.6, burst:1.65, recharge:15, padEvery:2},
  {pace:-2, burst:1.45, recharge:13, padEvery:2},
  {pace:-1.4, burst:1.7, recharge:14, padEvery:2},
  {pace:-.9, burst:1.9, recharge:12, padEvery:2},
  {pace:-.6, burst:2.05, recharge:12.5, padEvery:1},
];
export const CRUISE_SPEED = 38;
export const BOOST_SPEED = 62;

export class Race {
  constructor(track,car){this.track=track;this.car=car;this.slopeFrame=track.sample(0);this.s=0;this.lateral=0;this.lateralSpeed=0;this.heading=0;this.speed=0;this.time=0;this.charge=100;this.boosting=false;this.boostLocked=false;this.padTime=0;this.jump=0;this.jumpVelocity=0;this.launchRamp=null;this.airTime=0;this.collected=new Set();this.finished=false;this.resets=0;this.padHits=0;this.jumps=0;this.events=[];this.buddies=[...startDistances];this.buddyLanes=[...startLanes];
    this.laps=RACE_LAPS;
    this.totalDistance=track.length*this.laps;
    this.bankedStars=0;
    this.buddySpeeds=new Float32Array(RACER_COUNT-1);
    this.buddyOffsets=new Float32Array(RACER_COUNT-1);
    this.buddyImpulses=new Float32Array(RACER_COUNT-1);
    this.buddySlow=new Float32Array(RACER_COUNT-1);
    this.clearTimes=new Float32Array(RACER_COUNT-1);
    this.previousBuddyOffsets=new Float32Array(RACER_COUNT-1);
    this.buddyYield=new Float32Array(RACER_COUNT-1);
    this.buddyBoostTime = new Float32Array(drivers.length);
    this.rivalPad = new Uint16Array(drivers.length);
    this.rivalPreviousS = new Float64Array(drivers.length);
    this.fieldOrder = Uint8Array.from(drivers, (_, i) => drivers.length - 1 - i);
    this.rivalLine = new Float32Array(drivers.length);
    this.rivalPlanAt = Float32Array.from(drivers, (_, i) => 4.1 + i * .12);
    this.rivalBoostAt = Float32Array.from(drivers, (_, i) => 5 + (i * 3 + track.theme.index * 2) % 11);
    this.rivalSlope = new Float32Array(drivers.length);
    this.rivalCorner = new Float32Array(drivers.length);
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
      const gap=roadGap(this.s,this.buddies[i],this.track.length);
      if(gap<3.7||gap>17||Math.abs(this.lateral-this.buddyLanes[i]-this.buddyOffsets[i])>2.05)continue;
      const safe=this.buddySpeeds[i]+Math.max(0,gap-4.8)*1.6;
      this.speed-=Math.max(0,this.speed-safe)*(1-Math.exp(-dt*8));
      if(gap>=4.35)this.speed=Math.min(this.speed,this.buddySpeeds[i]+Math.max(0,gap-4.55)/Math.max(dt,.001));
    }
    const prev=this.s;this.s+=this.speed*dt;
    for(const p of this.track.pads)if(crossed(prev,this.s,p.s,this.track.length)&&Math.abs(this.lateral-p.lane)<3.4){this.padTime=1.8;this.charge=Math.min(100,this.charge+26);this.padHits++;this.events.push('pad');}
    this.advanceJump(prev, dt, input.spin);
    this.track.stars.forEach((p,i)=>{if(!this.collected.has(i)&&crossed(prev,this.s,p.s,this.track.length)&&Math.abs(this.lateral-p.lane)<2.5){this.collected.add(i);this.lastStarIndex=i;this.charge=Math.min(100,this.charge+5);this.events.push('star');}});
    // Sweep the car nose through each prop so boost and 30 Hz frames cannot skip a hit.
    const lapStart = Math.floor(prev/this.track.length)*this.track.length;
    if(this.jump < .8) for(const obstacle of this.track.obstacles){
      const distance = lapStart + obstacle.s;
      if(prev - 1.7 > distance || this.s + 2 < distance || this.hitObstacles.has(obstacle.index)) continue;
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
    if (this.s < this.totalDistance && this.s >= lapStart + this.track.length) {
      this.bankedStars += this.collected.size;
      this.collected.clear();
      this.hitObstacles.clear();
      this.events.push('lap');
    }
    advanceRoadGame(this, prev, this.s);
    if (this.s >= this.totalDistance) {
      // Cars on different lines can cross in the same physics step. Take
      // their order at the stripe, before either car travels beyond it.
      const fraction = Math.max(0, Math.min(1, (this.totalDistance - prev) / Math.max(.00001, this.s - prev)));
      this.time -= dt * (1 - fraction);
      this.rank = 1;
      for (let i = 0; i < this.buddies.length; i++) {
        const from = this.rivalPreviousS[i];
        if (from + (this.buddies[i] - from) * fraction > this.totalDistance) this.rank++;
      }
      this.s = this.totalDistance;
      this.finished = true;
      this.events.push('finish');
    }
  }
  advanceJump(previousDistance, dt, wantsSpin) {
    const gravity = this.track.theme.gravity;
    if (this.jump === 0) {
      const ramp = this.track.takeoffBetween(previousDistance, this.s, this.lateral);
      if (!ramp) return;
      this.launchRamp = ramp;
      this.launchDistance = Math.floor((this.s-ramp.s)/this.track.length)*this.track.length+ramp.s;
      this.jump = ramp.rise;
      this.jumpVelocity = launchVelocity(ramp, gravity);
      this.jumpDuration = flightDuration(ramp, gravity);
      this.airTime = 0;
      this.canSpin = ramp.spin;
      this.spinStarted = false;
      this.spinning = false;
      this.jumpRewarded = false;
      this.jumps++;
      this.events.push('jump');
      // The part of the step before crossing the lip was spent on the ramp.
      dt *= (this.s - this.launchDistance) / (this.s - previousDistance);
    }
    this.airTime += dt;
    if (wantsSpin && this.canSpin && !this.spinStarted && this.airTime < this.jumpDuration * .35) {
      this.spinStarted = true;
      this.spinning = true;
      this.spinStart = this.airTime;
      this.events.push('spin');
    }
    const previousVelocity = this.jumpVelocity;
    this.jump = Math.max(0, this.jump + previousVelocity * dt - 9 * gravity * dt * dt);
    this.jumpVelocity -= 18 * gravity * dt;
    // At boost speed the apex can be past the receiving bank. Take the photo
    // while the gap is still under the tires and the car is clear of the lip.
    const ramp = this.launchRamp;
    const flightDistance = this.s - this.launchDistance;
    if (ramp && !this.jumpRewarded && flightDistance > 0 && flightDistance < ramp.gapEnd - ramp.s
        && (flightDistance >= .60 * (ramp.gapEnd - ramp.s) || this.jumpVelocity <= 0)
        && this.jump > ramp.rise + .5 && this.airTime >= .11) {
      this.jumpRewarded = true;
      this.bonusStars += 3;
      this.jumpAwards++;
      this.events.push('jump-reward');
    }
    if (this.jump > 0) return;
    this.launchRamp = null;
    this.jumpVelocity = 0;
    this.events.push('land');
    if (this.spinning) {
      this.bonusStars += 2;
      this.events.push('spin-reward');
      this.spinning = false;
    }
  }
  clearRacingLine(i, destination) {
    const s = this.buddies[i];
    const lane = this.buddyLanes[i] + this.buddyOffsets[i];
    const low = Math.min(lane, destination) - 2.45;
    const high = Math.max(lane, destination) + 2.45;
    for (let j = 0; j <= this.buddies.length; j++) {
      if (i === j) continue;
      const isPlayer = j === this.buddies.length;
      const otherLane = isPlayer ? this.lateral : this.buddyLanes[j] + this.buddyOffsets[j];
      if (otherLane < low || otherLane > high) continue;
      const gap = roadGap(s,isPlayer ? this.s : this.buddies[j],this.track.length);
      const closing = this.buddySpeeds[i] - (isPlayer ? this.speed : this.buddySpeeds[j]);
      if (Math.abs(gap) < 7 || Math.abs(gap - closing * .65) < 7) return false;
    }
    return true;
  }
  planRivalLine(i, limit) {
    const track = this.track, s = this.buddies[i], base = this.buddyLanes[i];
    const lane = base + this.buddyOffsets[i], speed = this.buddySpeeds[i];
    const count = track.frames.length;
    const frame = Math.floor(Math.max(0, s) / track.length * count) % count;
    const here = track.frames[frame].t, ahead = track.frames[(frame + 10) % count].t;
    this.rivalSlope[i] = here.y;
    const turn = here.z * ahead.x - here.x * ahead.z;
    this.rivalCorner[i] = Math.min(1, Math.abs(turn) * 4);
    // Look ahead at racing speed. A pass starts before the following gap is
    // exhausted, and only into a corridor clear of the player and other rivals.
    let nearest = 32, blocked = false;
    for (let j = 0; j <= this.buddies.length; j++) {
      if (j === i) continue;
      const isPlayer = j === this.buddies.length;
      const gap = roadGap(s,isPlayer ? this.s : this.buddies[j],this.track.length);
      if (gap < 4 || gap >= nearest) continue;
      const otherLane = isPlayer ? this.lateral : this.buddyLanes[j] + this.buddyOffsets[j];
      const otherSpeed = isPlayer ? this.speed : this.buddySpeeds[j];
      if (Math.abs(otherLane - lane) > 2.4 || speed + 1 < otherSpeed) continue;
      nearest = gap;
      blocked = true;
    }
    let goal = base;
    const ordinal = this.rivalPad[i], padCount = track.pads.length;
    const pad = track.pads[ordinal % padCount];
    const padDistance = pad ? Math.floor(ordinal / padCount)*track.length + pad.s : Infinity;
    if (blocked) {
      // Prefer a strip of road closer to the centre, then try the outside.
      const direction = lane > 0 ? -1 : 1;
      goal = lane + direction * 3.5;
      if (Math.abs(goal) > limit || !this.clearRacingLine(i, goal)) goal = lane - direction * 3.5;
    } else if (pad && padDistance - s < 78 && padDistance > s && (ordinal + i) % drivers[i].padEvery === 0) {
      goal = pad.lane;
    } else {
      goal += Math.max(-1.1, Math.min(1.1, turn * 4));
    }
    goal = Math.min(limit, Math.max(-limit, goal));
    if (this.clearRacingLine(i, goal)) this.rivalLine[i] = goal - base;
    this.rivalPlanAt[i] = this.time + (blocked ? 1.35 : .27 + .025 * i);
  }
  limitLaneChange(i, lane, destination) {
    // A plan can become occupied while the driver is still changing lanes.
    for (let j = 0; j < this.buddies.length; j++) {
      if (i === j || Math.abs(roadGap(this.buddies[i],this.buddies[j],this.track.length)) >= 5.1) continue;
      const other = this.buddyLanes[j] + this.buddyOffsets[j];
      if (destination > lane && other >= lane) destination = Math.min(destination, Math.max(lane, other - 2.5));
      if (destination < lane && other <= lane) destination = Math.max(destination, Math.min(lane, other + 2.5));
    }
    return destination;
  }
  advanceField(dt, slope, limit) {
    const spread = Math.min(1, Math.max(0, (this.time - 2.5) / 2.5));
    const acceleration = 1 - Math.exp(-dt * 2.15);
    const boostAcceleration = 1 - Math.exp(-dt * 3.2);
    for (let i = 0; i < this.buddies.length; i++) {
      const s = this.buddies[i], lane = this.buddyLanes[i], driver = drivers[i];
      this.buddySlow[i] = Math.max(0, this.buddySlow[i] - dt);
      this.buddyBoostTime[i] = Math.max(0, this.buddyBoostTime[i] - dt);
      const raceGap = s - this.s;
      const ds = roadGap(this.s,s,this.track.length);
      const dl = lane + this.buddyOffsets[i] - this.lateral;
      this.previousBuddyOffsets[i] = this.buddyOffsets[i];
      if (this.time >= this.rivalPlanAt[i]) this.planRivalLine(i, limit);
      // A slower buddy can offer space without cutting across another car.
      if (Math.abs(ds) > 21) this.buddyYield[i] = 0;
      else if (ds > 4 && ds < 17 && Math.abs(dl) < 2.1 && !this.buddyYield[i] && this.speed > this.buddySpeeds[i] + .5) {
        let side = Math.abs(dl) > .2 ? Math.sign(dl) : Math.sign(lane) || 1;
        if (Math.abs(this.lateral + side * 2.9) > limit) side = -side;
        const destination = this.lateral + side * 2.9;
        if (this.clearRacingLine(i, destination)) this.buddyYield[i] = destination - lane;
      }
      this.buddyOffsets[i] += this.buddyImpulses[i] * dt;
      this.buddyImpulses[i] *= Math.exp(-dt * 4.6);
      const goal = this.buddyYield[i] || this.rivalLine[i];
      const turnRate = this.buddySlow[i] > 0 ? .2 : 1.45;
      this.buddyOffsets[i] += (goal - this.buddyOffsets[i]) * (1 - Math.exp(-dt * turnRate));
      const intendedLane = Math.max(-limit, Math.min(limit, lane + this.buddyOffsets[i]));
      this.buddyOffsets[i] = this.limitLaneChange(i, lane + this.previousBuddyOffsets[i], intendedLane) - lane;
      // Close a large gap gradually. The leading driver eases up once out of
      // sight, and the chasing driver has a capped speed advantage.
      const chaseGain = i >= 5 ? .23 : .11;
      const gapPace = raceGap > 0 ? -Math.min(5.5, raceGap * .13) : Math.min(10.5, -raceGap * chaseGain);
      const localSlope = this.time < 5 ? slope : this.rivalSlope[i];
      let target = CRUISE_SPEED * this.car.speed - localSlope * 13
        + spread * (driver.pace + gapPace - this.rivalCorner[i] * 1.65);
      if (this.time >= this.rivalBoostAt[i] && this.buddyBoostTime[i] === 0 && ds < 9 && this.rivalCorner[i] < .85) {
        this.buddyBoostTime[i] = driver.burst;
        // Sprinters can use a short slipstream to recharge their next burst.
        const drafting = ds < -4 && ds > -32 && Math.abs(dl) < 3.1;
        this.rivalBoostAt[i] = this.time + driver.recharge * (drafting ? .78 : 1);
      }
      const boosted = this.buddyBoostTime[i] > 0;
      if (boosted) target = Math.min(BOOST_SPEED * this.car.speed, target + 21);
      if (this.buddySlow[i] > 0) target -= 4;
      if (ds < -3.7 && ds > -17 && Math.abs(dl) < 2.05) target = Math.min(target, this.speed + Math.max(0, -ds - 4.8) * 1.6);
      // Follow the car in the same file until a safe passing corridor opens.
      for (let j = 0; j < this.buddies.length; j++) {
        const gap = roadGap(s,this.buddies[j],this.track.length);
        if (gap <= 0 || gap >= 9 || Math.abs(lane + this.buddyOffsets[i] - this.buddyLanes[j] - this.buddyOffsets[j]) > 2.4) continue;
        target = Math.min(target, this.buddySpeeds[j] + Math.max(0, gap - 6.2) * 2);
      }
      this.buddySpeeds[i] += (target - this.buddySpeeds[i]) * (boosted ? boostAcceleration : acceleration);
    }
    // Advance front to back so the following car sees where the car in front
    // actually ended this step, including braking in a line of three or more.
    const order = this.fieldOrder;
    for (let n = 1; n < order.length; n++) {
      const i = order[n];
      let j = n;
      while (j > 0 && this.buddies[order[j - 1]] < this.buddies[i]) {
        order[j] = order[j - 1];
        j--;
      }
      order[j] = i;
    }
    for (let n = 0; n < order.length; n++) {
      const i = order[n], before = this.buddies[i], lane = this.buddyLanes[i] + this.buddyOffsets[i];
      this.rivalPreviousS[i] = before;
      for (let j = 0; j < order.length; j++) {
        const front = order[j];
        if (i === front) continue;
        if (Math.abs(lane - this.buddyLanes[front] - this.buddyOffsets[front]) >= 2.45) continue;
        const gap = roadGap(before,this.buddies[front],this.track.length);
        if (gap < 0 || (gap === 0 && j >= n) || gap > 12) continue;
        const maxAdvance = Math.max(0, gap - 4.8);
        this.buddySpeeds[i] = Math.min(this.buddySpeeds[i], maxAdvance / Math.max(.001, dt));
      }
      this.buddies[i] += this.buddySpeeds[i] * dt;
      // The pad cursor follows each driver's race distance independently. A
      // leader can already be using the next lap's pads as the player approaches the line.
      const pads = this.track.pads;
      while (pads.length) {
        const ordinal = this.rivalPad[i], pad = pads[ordinal % pads.length];
        const padDistance = Math.floor(ordinal / pads.length)*this.track.length + pad.s;
        if (padDistance > this.buddies[i]) break;
        if (padDistance > before && Math.abs(pad.lane - lane) < 3.4) {
          this.buddyBoostTime[i] = Math.max(1.8, this.buddyBoostTime[i]);
        }
        this.rivalPad[i]++;
      }
    }
  }
  resolveCarContacts(dt,limit,previousS,previousLateral){
    for(let i=0;i<this.buddies.length;i++){
      const ds=roadGap(this.s,this.buddies[i],this.track.length),lane=this.buddyLanes[i]+this.buddyOffsets[i],dl=this.lateral-lane;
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
      const previousDs=roadGap(previousS,this.rivalPreviousS[i],this.track.length);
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
      this.lastSide=this.lastImpact={id:this.impacts,source:'side',s:this.s+ds/2,lateral:(this.lateral+lane)/2};
      this.events.push('bump');
    }
  }
  keepTrafficClear(limit,previousS,previousLateral,dt){
    // Keep the collision envelopes apart even while a pair is latched. A
    // sustained steering press against a rail must not push one body into another.
    this.rank=1;
    for(let i=0;i<this.buddies.length;i++){
      const lane=this.buddyLanes[i]+this.buddyOffsets[i],dl=this.lateral-lane;
      const ds=roadGap(this.s,this.buddies[i],this.track.length),previousDs=roadGap(previousS,this.rivalPreviousS[i],this.track.length);
      if(this.jump<.4&&Math.abs(ds)<4.5&&Math.abs(dl)<2.12){
        if(Math.abs(previousDs)>=4.35){
          if(previousDs>0){this.s=Math.max(previousS,this.s+ds-4.5);this.speed=Math.min(this.speed,this.buddySpeeds[i]);}
          else{this.buddies[i]-=ds+4.5;this.buddySpeeds[i]=Math.min(this.buddySpeeds[i],this.speed);}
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
  get lap(){return Math.min(this.laps,Math.floor(this.s/this.track.length)+1);}
  get lapDistance(){return this.s-(this.lap-1)*this.track.length;}
  get progress(){return this.s/this.totalDistance;}
  get stars(){return this.bankedStars+this.collected.size+this.bonusStars;}
}
export function frameBudget(samples,quality){const avg=samples.reduce((a,b)=>a+b,0)/Math.max(1,samples.length);return avg>23?Math.max(.65,quality-.1):avg<17?Math.min(1.5,quality+.05):quality;}
