'use strict';
/* Clothes for Mila, in parts that mix freely. The body mesh is shared: tight clothes are painted on it and lifted off the skin,
   while skirts, the loose crop top and shoes are meshes of their own. The numbers in a kit are positions in these lists. */
const TOPS=['Loose crop top','Sports top','Sleeveless top','Bikini top','T-shirt','Long sleeves','Tube top','Halter top','Corset'],
 BOTS=['Pleated skirt','Tight skirt','Leggings','Denim shorts','Spandex shorts'],WAIST=['None','Belt','Garter belt'],
 SOCKS=['None','Ankle socks','Crew socks','Knee socks','Over the knee','Thigh highs','Pantyhose'],SOCKY=[0,.150,.255,.465,.600,.745,1.045],
 SMAT=['Cloth','Cloth, striped top','Cloth, stripes','Ribbed knit','Lace','Fishnet','Wide fishnet','Spandex','Sheer'],GLOVES=['None','Fingerless','Long gloves','Wrist tape'];
/* shoes. fl = height of the floor under the ankle's resting level (lower = taller heel), shell = how much of the foot is covered, top = how high a boot goes */
const SHOES=[{n:'Barefoot',flat:1,fl:0,shell:'bare',toes:1},{n:'Mary Janes',fl:-.080,shell:'pump',th:.0070,toe:[.006,-.040,.119,.0425,.0235,.0415],heel:[.0235,.0285,.0235,.0290,1],strap:1},
 {n:'Stiletto pumps',fl:-.068,shell:'pump',th:.0048,low:1,toe:[.004,-.0445,.128,.0335,.0165,.0520],heel:[.0185,.0058,.0200,.0062,.45]},
 {n:'Strappy sandals',fl:-.069,shell:'none',toes:1,heel:[.0170,.0080,.0180,.0085,.5],strap:1,bands:1},
 {n:'Platform heels',fl:-.122,shell:'pump',th:.0070,toe:[.006,-.040,.119,.0430,.0240,.0420],heel:[.0250,.0270,.0250,.0280,1],strap:1,wide:.004},
 {n:'Ankle boots',fl:-.080,shell:'full',th:.0068,top:.205,toe:[.006,-.040,.119,.0410,.0235,.0420],heel:[.0230,.0225,.0235,.0225,1]},
 {n:'Knee-high boots',fl:-.072,shell:'full',th:.0062,top:.455,toe:[.005,-.0425,.124,.0375,.0200,.0480],heel:[.0200,.0095,.0215,.0100,.6]},
 {n:'Wedges',fl:-.084,shell:'none',toes:1,wedge:1,heel:[.0260,.0300,.0260,.0300,1],strap:1,bands:1},
 {n:'Sneakers',flat:1,fl:-.026,shell:'full',th:.0085,top:.118,toe:[.004,.018,.128,.0440,.0270,.0430]},
 {n:'Wrestling boots',flat:1,fl:-.016,shell:'full',th:.0062,top:.310,toe:[.004,.017,.126,.0415,.0245,.0410]}];
// colour slots, in the order the shader reads them
const CSLOT=['Top','Top trim','Bottoms','Bottoms trim','Socks','Socks trim','Shoes','Soles and heels','Gloves','Gloves trim','Belt'];
const OUTFITS=[
 {id:'ring',n:'Ring gear',k:{top:0,tl:3,tt:5,bot:0,len:1,bt:7,waist:0,sock:5,sm:1,shoe:1,glove:1,c:['2c2c2f','2c2c2f','16323f','2fb3a6','dad8d4','2fb3a6','1c1a1e','2b2b2b','191c1f','2fb3a6','1c1a1e']}},
 {id:'sport',n:'Training',k:{top:1,tl:0,tt:10,bot:2,len:0,bt:10,waist:0,sock:0,sm:0,shoe:1,glove:1,c:['1b1c21','2fb3a6','1b1c21','1b1c21','1b1c21','2fb3a6','1c1a1e','2b2b2b','191c1f','2fb3a6','1c1a1e']}},
 {id:'net',n:'Fishnets',k:{top:2,tl:10,tt:10,bot:0,len:0,bt:7,waist:1,sock:6,sm:5,shoe:1,glove:1,c:['3b1a5e','f2a93b','3b1a5e','f2a93b','1a191b','1a191b','1c1a1e','2b2b2b','141216','f2a93b','262326']}},
 {id:'beach',n:'Beach',k:{top:3,tl:0,tt:10,bot:3,len:1,bt:9,waist:0,sock:0,sm:0,shoe:0,glove:0,c:['e2583f','f3dcc0','40566e','b9824a','dad8d4','2fb3a6','1c1a1e','2b2b2b','191c1f','2fb3a6','6b4326']}},
 {id:'night',n:'Night out',k:{top:4,tl:3,tt:10,bot:1,len:1,bt:10,waist:2,sock:5,sm:4,shoe:1,glove:0,c:['201d22','201d22','4a0d1c','4a0d1c','1a181b','1a181b','1c1a1e','2b2b2b','191c1f','2fb3a6','1a181b']}},
 {id:'belted',n:'Belted mini',k:{top:7,tl:4,tt:10,bot:1,len:2,bt:10,waist:1,sock:6,sm:8,shoe:2,glove:0,c:['d6d1c6','bdb6a8','1c1b1f','1c1b1f','2a2628','2a2628','1c1a1e','1c1a1e','191c1f','2fb3a6','5c121d']}}];
const KIT0=()=>JSON.parse(JSON.stringify(OUTFITS[0].k)),MILA=ROSTER.find(f=>f.id==='kovac'),RING={...MILA.look};
// a saved or pasted kit with anything missing or out of range put right
function kitFix(k){const d=KIT0(),o={...d,...k},r=(v,n)=>clamp(Math.round(+v)||0,0,n);o.top=r(o.top,TOPS.length-1);o.bot=r(o.bot,BOTS.length-1);o.waist=r(o.waist,2);o.sock=r(o.sock,6);o.sm=r(o.sm,SMAT.length-1);o.shoe=r(o.shoe,SHOES.length-1);o.glove=r(o.glove,3);for(const q of['tl','tt','len','bt'])o[q]=r(o[q],10);o.c=CSLOT.map((_,i)=>/^[0-9a-f]{6}$/i.test(k&&k.c&&k.c[i]||'')?k.c[i]:d.c[i]);return o}
const isSkirt=k=>k.bot<2,hasHem=k=>k.bot!==2,botHem=k=>isSkirt(k)?lerp(.812,.50,k.len/10):k.bot===2?.121:lerp(.822,.54,k.len/10),
 topHem=k=>k.top===0?0:k.top===1?1.226:k.top===3?1.243:k.top===8?1.0:lerp(1.236,1.0,k.tl/10);
// the look that the mesh builder and the renderer work from
function kitLook(k){const s=SHOES[k.shoe];return{...RING,fit:10,kit:k,belt:k.waist===1?1:0,heel:1,boot:-1,nopad:1,metal:k.waist===1?1:0,shine:.5,glove:k.glove,sk0:k.waist===1?1.003:1.045,sk1:isSkirt(k)?botHem(k):.80,c3:hex(k.c[10]),kc:new Float32Array(k.c.flatMap(hex)),fl:s.fl}}
// what the shape of the mesh depends on; colours and painted-on parts are not in it
const kitGeo=k=>[isSkirt(k)?k.bot+'.'+k.len+'.'+k.bt+'.'+(k.waist===1?1:0):'-',k.top===0?'t':'',[0,3].includes(k.top)?'':'b',k.shoe].join('|');
function wearKit(k,id){MILA.look=kitLook(k);MILA.wear=kitGeo(k);MILA.outfit=id;MILA.meshes=MILA.meshes||{};const M=MILA.meshes,K=Object.keys(M);if(!M[MILA.wear]&&K.length>5){const o=K[0];M[o].R.drop(M[o].m);delete M[o];delete bodyCache['kovac'+o]}MILA._mesh=M[MILA.wear]||null}
function wearOutfit(id){const o=OUTFITS.find(o=>o.id===id);if(o)wearKit(o.k,o.id);else if(id==='custom')wearKit(Save.d.kit=kitFix(Save.d.kit),'custom');else wearKit(OUTFITS[0].k,'ring')}
const rgb2hsv=h=>{const[r,g,b]=[0,2,4].map(i=>parseInt(h.substr(i,2),16)/255),m=Math.max(r,g,b),d=m-Math.min(r,g,b);let q=0;if(d)q=m===r?((g-b)/d+6)%6:m===g?(b-r)/d+2:(r-g)/d+4;return[q*60,m?d/m:0,m]},
 hsv2rgb=(h,s,v)=>[5,3,1].map(n=>{const k=(n+h/60)%6;return Math.round((v-v*s*Math.max(0,Math.min(k,4-k,1)))*255).toString(16).padStart(2,'0')}).join('');
