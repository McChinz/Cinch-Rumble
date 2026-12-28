// Bakes the wrestler meshes, arena and hold poses into godot/data.  Usage: node tools/export_godot.js  (needs playwright)
const {chromium}=require('playwright'),fs=require('fs'),zlib=require('zlib'),path=require('path');
const ROOT=path.join(__dirname,'..'),A=ROOT+'/app/src/main/assets/js/',O=ROOT+'/godot/data/';
(async()=>{const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']}),p=await b.newPage();
p.on('pageerror',e=>{console.log('ERR',e.message);process.exitCode=1});await p.setContent('<canvas id=c></canvas>');
for(const f of['math','body','rig','poses','render','roster','anim'])await p.addScriptTag({content:fs.readFileSync(A+f+'.js','utf8')});
const b64=s=>Buffer.from(s,'base64');
await p.evaluate(()=>{window.enc=a=>{const u=new Uint8Array(a.buffer,a.byteOffset,a.byteLength);let s='';for(let i=0;i<u.length;i+=32768)s+=String.fromCharCode.apply(null,u.subarray(i,i+32768));return btoa(s)}});
// file layout: uint32 vertex count, uint32 index count, then the raw arrays in the order listed
const save=(name,nv,ni,parts)=>{const h=Buffer.alloc(8);h.writeUInt32LE(nv,0);h.writeUInt32LE(ni,4);const raw=Buffer.concat([h,...parts.map(b64)]);const z=zlib.gzipSync(raw,{level:9});const s=Buffer.alloc(4);s.writeUInt32LE(raw.length,0);fs.writeFileSync(O+name+'.bin',Buffer.concat([s,z]));console.log(name,nv,ni/3,(z.length/1e6).toFixed(2)+' MB')};
const n=await p.evaluate(()=>ROSTER.length),info=[];
for(let i=0;i<n;i++){const r=await p.evaluate(i=>{const f=ROSTER[i],full=getBody(f),q=a=>Float32Array.from(a,v=>Math.round(v*65536)/65536);
  // the skirt is cloth, not skin: it goes in a file of its own with its place on the cloth sheet
  const flip=I=>{for(let k=0;k<I.length;k+=3){const t=I[k+1];I[k+1]=I[k+2];I[k+2]=t}return I},part=sk=>{const id=new Int32Array(full.m.length).fill(-1),o={...full,p:[],n:[],b:[],w:[],m:[],i:[]};let c=0;for(let v=0;v<id.length;v++)if((full.m[v]===5)===sk){id[v]=c++;for(const[k,z]of[['p',3],['n',3],['b',4],['w',4],['m',1]])for(let j=0;j<z;j++)o[k].push(full[k][v*z+j])}for(const v of full.i)if(id[v]>=0)o.i.push(id[v]);return o};
  const m=part(false),S=full.skirt?part(true):null,I=Int32Array.from(m.i);
  for(let k=0;k<I.length;k+=3){const t=I[k+1];I[k+1]=I[k+2];I[k+2]=t} // Godot front faces are clockwise
  const w=[];for(let k=0;k<m.w.length;k+=4){const a=m.w.slice(k,k+4).map(v=>Math.round(v*255));a[0]+=255-a.reduce((s,v)=>s+v,0);w.push(...a.map(v=>v/255))}
  const {_mesh,...def}=f;return{nv:m.p.length/3,ni:I.length,parts:[enc(q(m.p.map((v,k)=>k%3!==1?v:v-m.nk*(m.m[(k-1)/3]===3||m.m[(k-1)/3]===4?1:clamp((v-1.47)/.115,0,1))))),enc(q(m.p)),enc(Float32Array.from(m.n,v=>Math.round(v*4096)/4096)),enc(Int32Array.from(m.b)),enc(Float32Array.from(w)),enc(Float32Array.from(m.m)),enc(I)],sk:S&&{nv:S.m.length,ni:S.i.length,parts:[enc(q(S.p)),enc(Float32Array.from(S.n)),enc(Float32Array.from(S.m)),enc(q(S.w)),enc(flip(Int32Array.from(S.i))),enc(q(full.skirt))]},def:{...def,skirt:!!S,joints:m.J,heel:m.heel,head_scale:m.hs}}},i);
 save(r.def.id,r.nv,r.ni,r.parts);if(r.sk)save(r.def.id+'_skirt',r.sk.nv,r.sk.ni,r.sk.parts);info.push(r.def)}
fs.writeFileSync(O+'roster.json',JSON.stringify(info,null,1));
fs.writeFileSync(O+'poses.json',JSON.stringify(await p.evaluate(()=>POSES),null,0).replace(/("[A-Za-z]+":\{"a":)/g,'\n$1'));
// arena: capture the arrays and painted canvases as the web renderer makes them
const ar=await p.evaluate(()=>{const cap=[],tex=[];const v0=Renderer.prototype.vbo,t0=Renderer.prototype.tex;Renderer.prototype.vbo=function(a,i){cap.push([a.map(x=>x[0]),i]);return v0.call(this,a,i)};Renderer.prototype.tex=function(c,m){tex.push(c.toDataURL('image/png').split(',')[1]);return t0.call(this,c,m)};
 const bd=WebGL2RenderingContext.prototype.bufferData,raw=[];WebGL2RenderingContext.prototype.bufferData=function(t,d,u){if(d&&d.length)raw.push(d);return bd.call(this,t,d,u)};
 new Renderer(document.getElementById('c'));const[st,bm]=cap,I=Int32Array.from(st[1]);for(let k=0;k<I.length;k+=3){const t=I[k+1];I[k+1]=I[k+2];I[k+2]=t}
 const q=raw.findIndex(d=>d.length===8&&d[0]===0);return{st:{nv:st[0][0].length/3,ni:I.length,parts:[...st[0].map(enc),enc(I)]},bm:{nv:bm[0][0].length/3,parts:bm[0].map(enc)},cr:{n:raw[q+1].length/4,parts:[enc(raw[q+1]),enc(raw[q+2])]},tex}});
save('arena',ar.st.nv,ar.st.ni,ar.st.parts);save('beams',ar.bm.nv,0,ar.bm.parts);save('crowd',ar.cr.n,0,ar.cr.parts);['mat','screen','crowd_atlas'].forEach((k,i)=>fs.writeFileSync(O+k+'.png',b64(ar.tex[i])));
// parity reference: joint positions from the web rig for every pose and several size pairings
const ref=await p.evaluate(()=>{const out=[],skel=d=>{const m=getBody(d);return{J:m.J,heel:m.heel,hs:m.hs,nk:m.nk}};const mk=d=>{const a=Object.create(Actor.prototype);Object.assign(a,{def:d,look:d.look,body:skel(d),sweat:.25,red:0,cur:null,from:null,t:1,dur:1,shake:0,key:'',o:[.2,0,-.1],yaw:.7,walk:0,v:[0,0,0]});a.rig=new Rig(a.body,d.h/1.8);return a};
 for(const k in POSES)for(const[i,j]of[[5,7],[2,1],[1,2]]){if(!POSES[k].d)continue;const X=mk(ROSTER[i]),D=mk(ROSTER[j]);X.set('guard','a',.3);D.set('guard','d',.3);X.shake=D.shake=.8;const g=X.grip=D.grip=i===1?.3:1;let t=0;for(let f=0;f<20;f++)animatePair(X,D,1/30,t+=1/30);X.set(k,'a',.4);D.set(k,'d',.4);const fr=[];for(let f=0;f<24;f++){animatePair(X,D,1/30,t+=1/30);if(f===5||f===23)fr.push([X,D].map(a=>a.rig.w.slice(0,17).flat().map(v=>+v.toFixed(5))))}out.push({pose:k,a:i,d:j,g,frames:fr})}return out});
fs.writeFileSync(O+'parity.json',JSON.stringify(ref));console.log('parity cases',ref.length);await b.close()})();
