export class Sound {
 constructor(){this.enabled=true;this.ctx=null;}
 start(){if(!this.enabled)return;try{this.ctx??=new (window.AudioContext||window.webkitAudioContext)();this.ctx.resume();if(!this.engine){this.engine=this.ctx.createOscillator();this.gain=this.ctx.createGain();this.engine.type='triangle';this.engine.connect(this.gain);this.gain.connect(this.ctx.destination);this.gain.gain.value=0;this.engine.start();this.makeWind();}}catch{this.enabled=false;}}
 note(f=600,t=.12,delay=0){
  if(!this.enabled||!this.ctx)return;
  const c=this.ctx,o=c.createOscillator(),g=c.createGain(),start=c.currentTime+delay;
  o.type='sine';o.frequency.value=f;g.gain.setValueAtTime(.001,start);
  g.gain.exponentialRampToValueAtTime(.09,start+.008);
  g.gain.exponentialRampToValueAtTime(.001,start+t);
  o.connect(g);g.connect(c.destination);o.start(start);o.stop(start+t);
  o.onended=()=>{o.disconnect();g.disconnect();};
 }
 pickup(){this.note(880,.11);this.note(1318.5,.18,.065);}
 makeWind(){
   const c=this.ctx, sampleRate=12000, buffer=c.createBuffer(1,sampleRate,sampleRate);
   const data=buffer.getChannelData(0);
   for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1;
   const source=c.createBufferSource();
   source.buffer=buffer;
   source.loop=true;
   this.windFilter=c.createBiquadFilter();
   this.windFilter.type='bandpass';
   this.windFilter.Q.value=.6;
   this.windGain=c.createGain();
   this.windGain.gain.value=0;
   source.connect(this.windFilter).connect(this.windGain).connect(c.destination);
   source.start();
 }
 update(speed,boost,active){
   if(!this.ctx||!this.engine)return;
   const now=this.ctx.currentTime,playing=active&&this.enabled;
   const boosting=playing&&boost;
   // Schedule the persistent voices at audio-control rate, including immediate
   // transitions for a button press, pause or mute.
   if(playing===this.playing&&boosting===this.boostSound&&(!playing||now<this.nextUpdate))return;
   this.nextUpdate=now+.045;
   if(boosting&&!this.boostSound)this.rushStarted=now;
   this.playing=playing;
   this.boostSound=boosting;
   const shift=(speed>=17?17:0)+(speed>=30?17:0)+(speed>=48?16:0);
   this.engine.frequency.setTargetAtTime(46+speed*2.8-shift+(boosting?18:0),now,.07);
   this.gain.gain.setTargetAtTime(playing?.037:0,now,.06);
   this.windFilter.frequency.setTargetAtTime(490+speed*18,now,.1);
   const kick=boosting?.13*Math.exp(-(now-this.rushStarted)*6):0;
   this.windGain.gain.setTargetAtTime(playing?Math.max(0,speed-12)*.0008+(boosting?.07:0)+kick:0,now,.045);
 }
 win(){[523,659,784,1047].forEach((f,i)=>setTimeout(()=>this.note(f,.35),i*160));}
}
