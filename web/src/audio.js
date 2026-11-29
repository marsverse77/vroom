export class Sound {
 constructor(){this.enabled=true;this.ctx=null;}
 start(){if(!this.enabled)return;try{this.ctx??=new (window.AudioContext||window.webkitAudioContext)();this.ctx.resume();if(!this.engine){this.engine=this.ctx.createOscillator();this.gain=this.ctx.createGain();this.engine.type='triangle';this.engine.connect(this.gain);this.gain.connect(this.ctx.destination);this.gain.gain.value=0;this.engine.start();}}catch{this.enabled=false;}}
 note(f=600,t=.12){if(!this.enabled||!this.ctx)return;const c=this.ctx,o=c.createOscillator(),g=c.createGain();o.type='sine';o.frequency.value=f;g.gain.setValueAtTime(.09,c.currentTime);g.gain.exponentialRampToValueAtTime(.001,c.currentTime+t);o.connect(g);g.connect(c.destination);o.start();o.stop(c.currentTime+t);o.onended=()=>{o.disconnect();g.disconnect();};}
 update(speed,boost,active){if(!this.ctx||!this.engine)return;this.engine.frequency.setTargetAtTime(45+speed*2+(boost?30:0),this.ctx.currentTime,.1);this.gain.gain.setTargetAtTime(active&&this.enabled?.035:0,this.ctx.currentTime,.08);}
 win(){[523,659,784,1047].forEach((f,i)=>setTimeout(()=>this.note(f,.35),i*160));}
}
