// Procedural Web Audio: lofi pad chords + filtered noise ambiences. No assets.
export class CozyAudio {
 ctx:AudioContext|null=null; master:GainNode|null=null; nodes:any[]=[]; timer:any=null; chordIdx=0;
 ensure(){ if(this.ctx) return; const AC=(window as any).AudioContext||(window as any).webkitAudioContext; if(!AC) return; const ctx:AudioContext=new AC(); const master=ctx.createGain(); master.connect(ctx.destination); this.ctx=ctx; this.master=master; }
 noiseBuffer(){ const ctx=this.ctx!; const len=ctx.sampleRate*2; const buf=ctx.createBuffer(1,len,ctx.sampleRate); const d=buf.getChannelData(0); for(let i=0;i<len;i++)d[i]=Math.random()*2-1; return buf; }
 playChord(vol:number){
  if(!this.ctx||!this.master||vol<=0) return; const ctx=this.ctx;
  const chords=[[261.6,329.6,392,493.9],[220,261.6,329.6,392],[174.6,220,261.6,349.2],[196,246.9,293.7,392]];
  const ch=chords[this.chordIdx++%chords.length];
  ch.forEach((f,i)=>{ const o=ctx.createOscillator(); o.type=i===0?'sine':'triangle'; o.frequency.value=f; const g=ctx.createGain(); g.gain.setValueAtTime(0,ctx.currentTime); g.gain.linearRampToValueAtTime(vol*0.05,ctx.currentTime+0.8); g.gain.linearRampToValueAtTime(0,ctx.currentTime+3.8); o.connect(g); g.connect(this.master!); o.start(); o.stop(ctx.currentTime+4); });
 }
 start(settings:any){
  this.ensure(); if(!this.ctx||!this.master) return; this.ctx.resume(); this.stop();
  this.master.gain.value=settings.volume??0.7;
  if(this.timer) clearInterval(this.timer);
  const schedule=()=>{ this.playChord(settings.lofi??0.6); };
  schedule(); this.timer=setInterval(schedule,3600);
  const amb=(vol:number,filterFreq:number,type:BiquadFilterType)=>{
   if(vol<=0||!this.ctx||!this.master) return;
   const ctx=this.ctx, master=this.master; const src=ctx.createBufferSource(); src.buffer=this.noiseBuffer(); src.loop=true;
   const filt=ctx.createBiquadFilter(); filt.type=type; filt.frequency.value=filterFreq;
   const g=ctx.createGain(); g.gain.value=vol*0.18; src.connect(filt); filt.connect(g); g.connect(master); src.start(); this.nodes.push(src);
  };
  amb(settings.rain,1200,'bandpass'); amb(settings.fire,400,'lowpass'); amb(settings.bubbles,600,'bandpass'); amb(settings.hum,180,'lowpass');
  if(settings.birds>0){ const chirp=setInterval(()=>{ if(!this.ctx||!this.master)return; const o=this.ctx.createOscillator(); o.type='sine'; o.frequency.setValueAtTime(2400+Math.random()*800,this.ctx.currentTime); o.frequency.exponentialRampToValueAtTime(1800,this.ctx.currentTime+0.15); const g=this.ctx.createGain(); g.gain.setValueAtTime((settings.birds)*0.06,this.ctx.currentTime); g.gain.exponentialRampToValueAtTime(0.001,this.ctx.currentTime+0.18); o.connect(g); g.connect(this.master); o.start(); o.stop(this.ctx.currentTime+0.2); },1400); this.nodes.push(chirp); }
 }
 stop(){ if(this.timer)clearInterval(this.timer); this.timer=null; this.nodes.forEach(n=>{try{if(typeof n==='number')clearInterval(n);else n.stop();}catch{}}); this.nodes=[]; }
 chime(){ this.ensure(); if(!this.ctx||!this.master)return; const o=this.ctx.createOscillator(); o.type='sine'; o.frequency.value=880; const g=this.ctx.createGain(); g.gain.setValueAtTime(0.15,this.ctx.currentTime); g.gain.exponentialRampToValueAtTime(0.001,this.ctx.currentTime+0.6); o.connect(g); g.connect(this.master); o.start(); o.stop(this.ctx.currentTime+0.65); }
}
export const cozyAudio=new CozyAudio();