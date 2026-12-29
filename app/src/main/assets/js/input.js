'use strict';
/* One virtual pad fed by: Android key/axis events (NI/NA below), the browser Gamepad API, keyboard, and touch.
   Button names follow the Nintendo diamond: A right (confirm), B bottom (back), X top, Y left. */
const In={x:0,y:0,cx:0,cy:0,sx:0,sy:0,drag:null,held:{},hit:{},src:{},native:false,pad:false,swap:false,q:[],
 set(b,d,s){const k=s+b;if(!!this.src[k]===d)return;this.src[k]=d;const on=['k','t','n','g'].some(z=>this.src[z+b]);if(on&&!this.held[b]){this.q.push(b)}this.held[b]=on},
 // the d-pad on its own (dU dD dL dR), apart from the left stick, for the move editor
 dpad(u,d,l,r,s){this.set('dU',u,s);this.set('dD',d,s);this.set('dL',l,s);this.set('dR',r,s)},
 poll(){let x=0,y=0,cx=0,cy=0,sx=0,sy=0;const ax=(a,b)=>Math.hypot(a,b)<.2?[0,0]:[a,b];
  if(!this.native&&navigator.getGamepads){let any=false;for(const g of navigator.getGamepads()){if(!g)continue;any=true;[x,y]=ax(g.axes[0]||0,g.axes[1]||0);[cx,cy]=ax(g.axes[2]||0,g.axes[3]||0);const b=i=>!!(g.buttons[i]&&g.buttons[i].pressed),m=this.swap?['A','B','X','Y']:['B','A','Y','X'];
    m.forEach((n,i)=>this.set(n,b(i),'g'));this.set('L',b(4)||b(6),'g');this.set('R',b(5)||b(7),'g');this.set('ZL',b(6),'g');this.set('ZR',b(7),'g');this.set('Sel',b(8),'g');this.set('L3',b(10),'g');this.set('R3',b(11),'g');this.dpad(b(12),b(13),b(14),b(15),'g');sx=x;sy=y;this.set('Start',b(9),'g');this.set('up',b(12)||y<-.6,'g');this.set('down',b(13)||y>.6,'g');this.set('left',b(14)||x<-.6,'g');this.set('right',b(15)||x>.6,'g');
    if(b(12))y=-1;if(b(13))y=1;if(b(14))x=-1;if(b(15))x=1;break}if(any&&!this.pad){this.pad=true;document.body.classList.add('pad')}}
  if(this.na){const n=this.na;[x,y]=ax(n[0],n[1]);[cx,cy]=ax(n[2],n[3]);sx=x;sy=y;this.dpad(n[5]<-.5,n[5]>.5,n[4]<-.5,n[4]>.5,'n');if(Math.abs(n[4])>.5)x=n[4];if(Math.abs(n[5])>.5)y=n[5];this.set('up',y<-.6,'n');this.set('down',y>.6,'n');this.set('left',x<-.6,'n');this.set('right',x>.6,'n');
   if(this.dk){if(this.dk.left)x=-1;if(this.dk.right)x=1;if(this.dk.up)y=-1;if(this.dk.down)y=1}}
  const k=this.key||{};if(k.left||k.right)x=(k.right?1:0)-(k.left?1:0);if(k.up||k.down)y=(k.down?1:0)-(k.up?1:0);if(this.ts){x=this.ts[0];y=this.ts[1]}
  this.x=x;this.y=y;this.sx=sx;this.sy=sy;this.cx=cx;this.cy=cy;this.hit={};for(const b of this.q)this.hit[b]=true;this.q=[]}};
// called from MainActivity.java
window.NI=(code,down)=>{In.native=true;In.na=In.na||[0,0,0,0,0,0];if(!In.pad){In.pad=true;document.body.classList.add('pad')}Snd.init();In.dk=In.dk||{};
 const s=In.swap,M={96:s?'B':'A',97:s?'A':'B',99:s?'Y':'X',100:s?'X':'Y',102:'L',104:'L',103:'R',105:'R',108:'Start',109:'Start',4:'B',19:'up',20:'down',21:'left',22:'right',23:'A',66:'A'},b=M[code],e={104:'ZL',105:'ZR',106:'L3',107:'R3',109:'Sel',19:'dU',20:'dD',21:'dL',22:'dR'}[code];if(e)In.set(e,!!down,'k');if(!b)return;if(['up','down','left','right'].includes(b))In.dk[b]=!!down;In.set(b,!!down,'k')};
window.NA=(...a)=>{In.native=true;In.na=a;if(!In.pad&&a.some(v=>Math.abs(v)>.4)){In.pad=true;document.body.classList.add('pad')}};
{const K={KeyL:'A',KeyK:'B',KeyI:'X',KeyJ:'Y',KeyU:'L',KeyO:'R',Enter:'A',Escape:'Start',Backspace:'B',ArrowUp:'up',ArrowDown:'down',ArrowLeft:'left',ArrowRight:'right',KeyW:'up',KeyS:'down',KeyA:'left',KeyD:'right'};In.key={};
 const h=d=>e=>{const b=K[e.code];if(!b||/INPUT|TEXTAREA/.test(e.target.tagName))return;e.preventDefault();if(e.repeat)return;Snd.init();In.key[b]=d;const z={ArrowUp:'dU',ArrowDown:'dD',ArrowLeft:'dL',ArrowRight:'dR'}[e.code];if(z)In.set(z,d,'k');In.set(b,d,'k')};addEventListener('keydown',h(true));addEventListener('keyup',h(false));
 addEventListener('blur',()=>{In.key={};In.src={};In.held={};In.ts=null})}
