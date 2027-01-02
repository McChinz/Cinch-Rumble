'use strict';
// All sound is synthesised, so there are no audio files to ship.
const Snd={vol:.8,init(){if(this.c){this.c.state==='suspended'&&this.c.resume();return}const C=window.AudioContext||window.webkitAudioContext;if(!C)return;const c=this.c=new C();this.m=c.createGain();this.m.gain.value=this.vol;const cp=c.createDynamicsCompressor();this.m.connect(cp);cp.connect(c.destination);
  const n=this.n=c.createBuffer(1,c.sampleRate*3,c.sampleRate),d=n.getChannelData(0);let b=0;for(let i=0;i<d.length;i++){const w=Math.random()*2-1;b=b*.97+w*.03;d[i]=w*.25+b*3}
  const s=c.createBufferSource();s.buffer=n;s.loop=true;const f=c.createBiquadFilter();f.type='bandpass';f.frequency.value=650;f.Q.value=.5;this.cf=f;this.cg=c.createGain();this.cg.gain.value=.05;s.connect(f);f.connect(this.cg);this.cg.connect(this.m);s.start()},
 setVol(v){this.vol=v;if(this.m)this.m.gain.value=v},
 // in the living room there is no crowd: only the hum of the room, and a small clock bell
 home(){return!Save.d.opt.place},
 crowd(h){if(!this.c)return;if(this.home()){const t=this.c.currentTime;this.cg.gain.setTargetAtTime(.012,t,.3);this.cf.frequency.setTargetAtTime(190,t,.4);return}const t=this.c.currentTime;this.cg.gain.setTargetAtTime(.035+h*.26,t,.3);this.cf.frequency.setTargetAtTime(550+h*750,t,.4)},
 noise(f,q,g,d,type='bandpass',a=.005){if(!this.c)return;const c=this.c,t=c.currentTime,s=c.createBufferSource(),b=c.createBiquadFilter(),e=c.createGain();s.buffer=this.n;b.type=type;b.frequency.value=f;b.Q.value=q;e.gain.setValueAtTime(0,t);e.gain.linearRampToValueAtTime(g,t+a);e.gain.exponentialRampToValueAtTime(.0008,t+a+d);s.connect(b);b.connect(e);e.connect(this.m);s.start(t,Math.random()*2);s.stop(t+a+d+.05)},
 tone(f0,f1,g,d,type='sine',w=0){if(!this.c)return;const c=this.c,t=c.currentTime+w,o=c.createOscillator(),e=c.createGain();o.type=type;o.frequency.setValueAtTime(f0,t);o.frequency.exponentialRampToValueAtTime(f1,t+d);e.gain.setValueAtTime(g,t);e.gain.exponentialRampToValueAtTime(.0008,t+d);o.connect(e);e.connect(this.m);o.start(t);o.stop(t+d+.02)},
 slam(k=1){if(this.home()){/* a body on a rug over floorboards */this.tone(78,38,.95*k,.32);this.tone(146,92,.22*k,.14,'triangle');this.noise(260,.7,.8*k,.20,'lowpass');this.noise(3100,1.5,.05*k,.05);return}this.tone(95,34,.9*k,.4);this.noise(180,.6,.9*k,.28,'lowpass');this.noise(1800,.8,.22*k,.09)},
 grab(){this.noise(900,.7,.2,.09);this.tone(140,80,.16,.1)}, step(){this.noise(220,.8,.06,.07,'lowpass')},
 bell(n=1){if(this.home()){for(let i=0;i<n;i++)for(const[f,g]of[[1760,.09],[2637,.05],[3520,.02]])this.tone(f,f*.998,g,.7,'sine',i*.22);return}for(let i=0;i<n;i++)for(const[f,g]of[[820,.22],[1235,.13],[2140,.07],[3010,.03]])this.tone(f,f*.997,g,1.6,'sine',i*.32)},
 cheer(){if(this.home())return;this.noise(1100,.5,.5,1.9,'bandpass',.25)}, tap(){for(let i=0;i<3;i++)setTimeout(()=>this.noise(700,.9,.5,.06),i*150)},
 ui(){this.tone(520,660,.07,.07,'triangle')}, ok(){this.tone(440,880,.1,.13,'triangle')}, good(){this.tone(660,990,.12,.16,'triangle')}, bad(){this.tone(200,120,.14,.22,'sawtooth')}};
