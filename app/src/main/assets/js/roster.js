'use strict';
// Every fighter is an original adult character. Stats run 1-10.
const hex=h=>[0,2,4].map(i=>Math.pow(parseInt(h.substr(i,2),16)/255,2.2));
const F=(id,name,nick,age,home,h,kg,st,fav,style,o)=>({id,name,nick,sex:o.fem?'female':'male',age,home,h,kg,st:{pow:st[0],tec:st[1],sta:st[2],flex:st[3]},fav,style,
 look:{fem:false,bulk:1,mus:1.05,hair:'short',beard:0,stub:0,lines:0,freck:0,fit:0,sleeve:.2,...o,skin:hex(o.skin),c1:hex(o.c1),c2:hex(o.c2),hc:hex(o.hc||'2a1c14'),eye:hex(o.eye||'4a3018'),c3:hex(o.c3||'26272b'),sha:hex(o.shadow||'000000'),lipc:hex(o.lip||'8a4a40'),name0:id.length*37+id.charCodeAt(1)}});
const ROSTER=[
 F('voss','Dane Voss','The Vise',31,'Duluth, Minnesota',1.86,98,[7,6,6,5],'guillotine','All-rounder',{skin:'d9a582',c1:'8f1a16',c2:'e9c25a',fit:1,hair:'crop',belt:1,elbow:1,glove:1,c3:'2a1712',beard:1,face:{jw:1.02,ch:1.12,nl:.001,br:1.1},lines:.35,hc:'4a2f1c',eye:'4c6a78',bulk:1.05}),
 F('kovac','Mila Kovac','Night Shift',27,'Split, Croatia',1.63,60,[7,8,8,7],'rnc','Back taker',{fem:true,skin:'dcae90',c1:'16323f',c2:'2fb3a6',fit:8,bust:1,boot:-1,heel:1,sk1:.782,sleeve:.2,thigh:1.36,hair:'pony',fringe:1,frame:2,len:1.30,wave:.15,hc:'2a1a12',eye:'5a7f92',bulk:1.0,mus:.98,face:{jw:1.0,ck:1.15,es:1.05,tilt:1.35,lp:.92,real:1,nw:.88,np:.92,nl:-.0012,ln:1,bl:1,brow:.0004},glove:1,c3:'101316',shine:.95,shadow:'1f6f73',lip:'b0384a'})];
const sexTag=f=>`<span class="tag ${f.sex}">${f.sex==='female'?'♀ Female':'♂ Male'}</span>`,sexMark=f=>f.sex==='female'?'♀':'♂';
const bodyCache={};
function getBody(f){const k=f.id+(f.wear||'');return bodyCache[k]||(bodyCache[k]=buildBody(f.look))}
