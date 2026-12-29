'use strict';
// Every fighter is an original adult character. Stats run 1-10.
const hex=h=>[0,2,4].map(i=>Math.pow(parseInt(h.substr(i,2),16)/255,2.2));
const F=(id,name,nick,age,home,h,kg,st,fav,style,o)=>({id,name,nick,sex:o.fem?'female':'male',age,home,h,kg,st:{pow:st[0],tec:st[1],sta:st[2],flex:st[3]},fav,style,
 look:{fem:false,bulk:1,mus:1.05,hair:'short',beard:0,stub:0,lines:0,freck:0,fit:0,sleeve:.2,...o,skin:hex(o.skin),c1:hex(o.c1),c2:hex(o.c2),hc:hex(o.hc||'2a1c14'),eye:hex(o.eye||'4a3018'),c3:hex(o.c3||'26272b'),sha:hex(o.shadow||'000000'),lipc:hex(o.lip||'8a4a40'),name0:id.length*37+id.charCodeAt(1)}});
const ROSTER=[
 F('voss','Dane Voss','The Vise',31,'Duluth, Minnesota',1.86,98,[7,6,6,5],'guillotine','All-rounder',{skin:'d9a582',c1:'8f1a16',c2:'e9c25a',fit:1,hair:'crop',belt:1,elbow:1,glove:1,c3:'2a1712',beard:1,face:{jw:1.02,ch:1.12,nl:.001,br:1.1},lines:.35,hc:'4a2f1c',eye:'4c6a78',bulk:1.05}),
 F('okafor','Tunde Okafor','Deadlift',29,'Lagos, Nigeria',1.91,118,[10,4,6,3],'crab','Powerhouse',{skin:'553b2e',c1:'0f5a45',c2:'f0f0e8',fit:0,belt:1,metal:1,elbow:1,shine:.8,c3:'e6e6e0',hair:'bald',hc:'0c0a09',bulk:1.3,mus:1.12,face:{jw:1.1,nw:1.32,lp:1.4,br:1.2,ck:1.1},stub:.35}),
 F('reyes','Marisol Reyes','La Llave',28,'Guadalajara, Mexico',1.60,57,[5,9,8,8],'armbar','Submission ace',{fem:true,skin:'b97f5c',c1:'3b1a5e',c2:'f2a93b',fit:7,sk0:1.003,sk1:.824,nopad:1,hair:'long',wave:1,len:1.33,fringe:2,frame:3,hc:'1c110c',bulk:.98,mus:.98,face:{jw:1.03,ch:1.04,ck:1.25,es:1.06,tilt:1.2,lp:1.04,nw:1.06,fw:1.0},belt:1,glove:2,metal:1,c3:'0b090d',boot:-1,heel:1,shine:1,shadow:'6b2f7a',lip:'a02a35'}),
 F('hale','Bridget Hale','Ironbark',33,'Ballarat, Australia',1.68,68,[8,6,7,5],'camel','Pressure wrestler',{fem:true,skin:'e3b597',c1:'1c4a78',c2:'c8803a',fit:6,hair:'long',wave:.55,len:1.37,frame:2,fringe:2,hc:'5f2c1a',eye:'3e6b4c',bulk:1.08,mus:1.02,face:{jw:1.14,ch:1.18,ck:1.05,es:1.0,tilt:1.0,lp:.88,nw:1.0,brow:-.0004,fw:1.01},freck:1,belt:1,glove:1,elbow:1,shine:.85,c3:'4a2a17',boot:.46,nopad:1,shadow:'7a4a2e',lip:'a8483c'}),
 F('sato','Kenji Sato','Quiet Storm',35,'Sapporo, Japan',1.76,84,[6,9,7,6],'ankle','Leg lock hunter',{skin:'d3a27c',c1:'16171b',c2:'c9252b',fit:2,glove:1,shine:.9,c3:'16171b',boot:.40,hair:'short',hc:'0e0d0d',bulk:.95,mus:1.08,face:{jw:.97,nw:1.08,nl:-.003,br:.75,ck:1.12,lp:1.05},lines:.45,stub:.35}),
 F('kovac','Mila Kovac','Night Shift',27,'Split, Croatia',1.63,60,[7,8,8,7],'rnc','Back taker',{fem:true,skin:'dcae90',c1:'16323f',c2:'2fb3a6',fit:8,bust:1,boot:-1,heel:1,sk1:.782,sleeve:.2,thigh:1.36,hair:'pony',fringe:1,frame:2,len:1.30,wave:.15,hc:'2a1a12',eye:'5a7f92',bulk:1.0,mus:.98,face:{jw:1.0,ck:1.15,es:1.05,tilt:1.35,lp:.92,real:1,nw:.88,np:.92,nl:-.0012,ln:1,bl:1,brow:.0004},glove:1,c3:'101316',shine:.95,shadow:'1f6f73',lip:'b0384a'}),
 F('baptiste','Remy Baptiste','Gumbo',38,'Lafayette, Louisiana',1.83,109,[8,7,5,4],'americana','Mat bully',{skin:'845c44',c1:'d98a12',c2:'1b1b1f',fit:1,elbow:1,belt:1,metal:1,c3:'1b1b1f',hair:'mohawk',beard:2,hc:'14100e',bulk:1.26,mus:.98,soft:.65,face:{jw:1.08,nw:1.25,lp:1.3,br:1.1,fw:1.02},lines:.8}),
 F('lindqvist','Astrid Lindqvist','The Long Winter',30,'Umea, Sweden',1.71,65,[7,9,9,8],'triangle','Champion',{fem:true,skin:'e8bc9e',c1:'cfd6e2',c2:'e0b04a',fit:1,hair:'long',wave:.22,len:1.30,frame:2,fringe:3,hc:'bb9d70',eye:'5b8fb0',bulk:1.03,mus:1.0,face:{jw:.98,ch:.98,ck:1.35,es:.98,tilt:1.6,lp:.86,nw:.92,nt:.0010,brow:.0012,fw:.985},belt:1,glove:2,metal:1,nopad:1,c3:'2c4f86',boot:.47,shine:1,shadow:'5a6a8a',lip:'a83040'})];
const sexTag=f=>`<span class="tag ${f.sex}">${f.sex==='female'?'♀ Female':'♂ Male'}</span>`,sexMark=f=>f.sex==='female'?'♀':'♂';
// Mila's outfits. Each one is built around her own body, so nothing is a copy of another wrestler's shape.
const MILA=ROSTER.find(f=>f.id==='kovac'),RING={...MILA.look},OUTFITS=[
 {id:'ring',n:'Ring gear',d:'Loose cropped top, pleated skirt, thigh-high socks and heels.',o:{}},
 {id:'sport',n:'Training',d:'Black sports top, ankle-length black leggings and heels.',o:{fit:9,c1:hex('1b1c21'),c3:hex('101316'),shine:.14,belt:0}},
 {id:'net',n:'Fishnets',d:'The fishnet outfit Marisol wears, fitted to Mila.',o:(({fit,c1,c2,sk0,sk1,belt,metal,shine,glove,c3})=>({fit,c1,c2,sk0,sk1:sk1-.012,belt,metal,shine,glove,c3}))(ROSTER.find(f=>f.id==='reyes').look)}];
// puts an outfit on: the look changes, and the body and its mesh are kept for each outfit once built
function wearOutfit(id){const o=OUTFITS.find(o=>o.id===id)||OUTFITS[0];MILA.wear=o.id;MILA.look={...RING,...o.o};MILA.meshes=MILA.meshes||{};MILA._mesh=MILA.meshes[o.id]||null}
const bodyCache={};
function getBody(f){const k=f.id+(f.wear||'');return bodyCache[k]||(bodyCache[k]=buildBody(f.look))}
