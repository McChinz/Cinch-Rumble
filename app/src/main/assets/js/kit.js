'use strict';
/* Clothes for Mila, in parts that mix freely. The body mesh is shared: tight clothes are painted on it and lifted off the skin,
   while skirts, the loose crop top and shoes are meshes of their own. The numbers in a kit are positions in these lists. */
const TOPS=['Loose crop top','Sports top','Sleeveless top','Bikini top','T-shirt','Long sleeves','Tube top','Halter top','Corset','Triangle bikini','Lace bralette','Bandeau','Off-shoulder crop','Wrap crop top','Racerback crop','Tie-front top','Lace-up top','One-piece suit','Zip-up one-piece','Long-sleeve bodysuit','Turtleneck crop','Strappy sports bra','Longline bra','Balconette bra','Muscle tank','Mesh-sleeve top','Track jacket','90s wrap top','Frilled crop top','Puff-sleeve crop'],
 BOTS=['Pleated skirt','Tight skirt','Leggings','Denim shorts','Spandex shorts','Bikini bottoms','High-waist briefs','Skater skirt','Ruffle skirt','Capri leggings','Flared pants','Boyshorts','Lace briefs','Side-tie bikini','Biker shorts','Joggers','Sport briefs'],WAIST=['None','Belt','Garter belt'],
 SOCKS=['None','Ankle socks','Crew socks','Knee socks','Over the knee','Thigh highs','Pantyhose','Leg warmers','Stirrup tights','Frilly ankle socks','Footless tights','Slouch socks','Calf sleeves','Knee pads','Lace-top stockings','One thigh high'],SOCKY=[0,.150,.255,.465,.600,.745,1.100,.470,1.100,.150,1.100,.330,.445,.585,.745,.745],
 SMAT=['Cloth','Cloth, striped top','Cloth, stripes','Ribbed knit','Lace','Fishnet','Wide fishnet','Spandex','Sheer','Argyle','Cable knit','Vertical stripes','Sheer, back seam','Latex','Dotted mesh','Micro net'],// finishes and prints that can go on any part. 'As made' keeps the look the garment was designed with
 MATS=['As made','Cotton','Spandex','Satin','Leather','Vinyl','Denim','Knit','Velvet','Lace','Mesh','Metallic','Glitter','Latex'],PATS=['None','Polka dots','Hearts','Stripes','Pinstripes','Gingham','Plaid','Stars','Flowers','Leopard','Zebra','Camo','Checkerboard','Bold plaid'],
 FSLOT=[0,2,4,6,8,10,11],UNDER=['Matching lining','Spandex shorts','Bikini bottoms','High-waist briefs','Briefs','Boyshorts','Lace briefs','Sport briefs'],GLOVES=['None','Fingerless','Long gloves','Wrist tape'],CHOKE=['None','Tattoo choker','Ribbon choker'],ANKT=['None','Checkered','Plain band'],ANKS=['None','Plain','Checkered'],TIES=['None','Checkered','Plain'];
/* shoes. fl = height of the floor under the ankle's resting level (lower = taller heel), shell = how much of the foot is covered, top = how high a boot goes */
const SHOES=[{n:'Barefoot',flat:1,fl:0,shell:'bare',toes:1},{n:'Mary Janes',fl:-.080,shell:'pump',th:.0070,toe:[.006,-.040,.119,.0425,.0235,.0415],heel:[.0235,.0285,.0235,.0290,1],strap:1},
 {n:'Stiletto pumps',fl:-.068,shell:'pump',th:.0048,low:1,toe:[.004,-.0445,.128,.0335,.0165,.0520],heel:[.0185,.0058,.0200,.0062,.45]},
 {n:'Strappy sandals',fl:-.069,shell:'none',toes:1,heel:[.0170,.0080,.0180,.0085,.5],strap:1,bands:1},
 {n:'Platform heels',fl:-.122,shell:'pump',th:.0070,toe:[.006,-.040,.119,.0430,.0240,.0420],heel:[.0250,.0270,.0250,.0280,1],strap:1,wide:.004,thick:1},
 {n:'Ankle boots',fl:-.080,shell:'full',th:.0068,top:.205,toe:[.006,-.040,.119,.0410,.0235,.0420],heel:[.0230,.0225,.0235,.0225,1]},
 {n:'Knee-high boots',fl:-.072,shell:'full',th:.0062,top:.455,toe:[.005,-.0425,.124,.0375,.0200,.0480],heel:[.0200,.0095,.0215,.0100,.6]},
 {n:'Wedges',fl:-.084,shell:'none',toes:1,wedge:1,heel:[.0260,.0300,.0260,.0300,1],strap:1,bands:1,thick:1},
 {n:'Sneakers',flat:1,fl:-.026,shell:'full',th:.0085,top:.118,toe:[.004,.018,.128,.0440,.0270,.0430]},
 {n:'Wrestling boots',flat:1,fl:-.016,shell:'full',th:.0062,top:.310,toe:[.004,.017,.126,.0415,.0245,.0410]},
 {n:'T-strap heels',fl:-.069,shell:'pump',th:.0050,low:1,toe:[.004,-.0440,.124,.0360,.0175,.0480],heel:[.0205,.0125,.0215,.0130,.6],strap:1,tbar:1},
 {n:'Lace-up heels',fl:-.069,shell:'none',toes:1,heel:[.0185,.0095,.0195,.0100,.5],bands:1,lace:.300},
 {n:'Mules',fl:-.072,shell:'none',toes:1,heel:[.0225,.0205,.0230,.0210,1],mule:1},
 {n:'Peep-toe platforms',fl:-.105,shell:'pump',th:.0064,toes:1,toe:[.006,-.040,.117,.0420,.0235,.0400],heel:[.0205,.0105,.0215,.0110,.55],peep:1,wide:.003,thick:1},
 {n:'Thigh-high boots',fl:-.072,shell:'full',th:.0058,top:.700,toe:[.005,-.0425,.124,.0375,.0200,.0480],heel:[.0200,.0095,.0215,.0100,.6]},
 {n:'High-top sneakers',flat:1,fl:-.026,shell:'full',th:.0085,top:.200,toe:[.004,.018,.128,.0440,.0270,.0430]},
 {n:'Combat boots',flat:1,fl:-.036,shell:'full',th:.0085,top:.275,thick:1,toe:[.004,.018,.126,.0450,.0290,.0430]},
 {n:'Tall wrestling boots',flat:1,fl:-.016,shell:'full',th:.0062,top:.440,toe:[.004,.017,.126,.0415,.0245,.0410]},
 {n:'Block-heel pumps',fl:-.070,shell:'pump',th:.0052,low:1,toe:[.004,-.0440,.123,.0370,.0180,.0470],heel:[.0225,.0240,.0225,.0245,1]},
 {n:'Platform sandals',fl:-.112,shell:'none',toes:1,heel:[.0235,.0260,.0235,.0270,1],strap:1,bands:1,wide:.004,thick:1},
 {n:'Platform boots',fl:-.118,shell:'full',th:.0068,top:.300,toe:[.006,-.040,.119,.0425,.0240,.0420],heel:[.0245,.0265,.0245,.0275,1],wide:.004,thick:1},
 {n:'Stiletto ankle boots',fl:-.069,shell:'full',th:.0054,top:.195,toe:[.004,-.0440,.127,.0345,.0175,.0510],heel:[.0190,.0062,.0205,.0066,.45]},
 {n:'Platform pumps',fl:-.128,shell:'pump',th:.0062,low:1,toe:[.006,-.040,.119,.0420,.0235,.0420],heel:[.0225,.0245,.0225,.0255,1],wide:.004,thick:1,cover:1},
 {n:'Ankle-strap platforms',fl:-.128,shell:'pump',th:.0062,low:1,toe:[.006,-.040,.119,.0420,.0235,.0420],heel:[.0225,.0245,.0225,.0255,1],wide:.004,thick:1,cover:1,ank:1}];
// boots and strapped shoes that already cover the spot an ankle strap would sit on
const noStrap=k=>!!(SHOES[k.shoe].ank||SHOES[k.shoe].top>.13||SHOES[k.shoe].lace);
// hair styles, in the terms the hair builder uses
const HAIRS=[{n:'Ponytail',o:{hair:'pony',fringe:1,frame:2,len:1.30,wave:.15}},{n:'Sleek ponytail',o:{hair:'pony',fringe:0,frame:0,len:1.17,wave:.02}},{n:'Long and straight',o:{hair:'long',fringe:2,frame:2,len:1.30,wave:.05}},{n:'Long waves',o:{hair:'long',fringe:2,frame:2,len:1.32,wave:1}},{n:'Side part',o:{hair:'long',fringe:3,frame:2,len:1.34,wave:.4}},{n:'Long with bangs',o:{hair:'long',fringe:1,frame:1,len:1.32,wave:.05}},
 {n:'Bob',o:{hair:'long',fringe:2,frame:2,len:1.545,wave:.05}},{n:'Bob with bangs',o:{hair:'long',fringe:1,frame:1,len:1.545,wave:.04}},{n:'Bun',o:{hair:'bun',fringe:0,frame:1}},{n:'Twin tails',o:{hair:'twin',fringe:1,frame:2,len:1.33,wave:.2}},{n:'Slicked-back crop',o:{hair:'crop',fringe:0,frame:0}},{n:'Short curls',o:{hair:'short',fringe:0,frame:0}}],
 // makeup: liner and smoke, lip cover, lip gloss, eyeshadow, blush, glitter
 MAKES=[['Bare face',[0,0,0,0,0,0]],['Natural',[0,.45,.25,.35,.35,0]],['Soft glam',[.35,.85,.45,.75,.55,0]],['Cat eye',[.8,.95,.30,.30,.30,0]],['Smoky',[1,1,.25,.15,0,0]],['Bold color',[.55,1,.5,1.0,.45,0]],['Glitter',[.45,.9,.8,1.0,.40,1]]],
 // the lip and eyeshadow colours each makeup type starts with
 MAKEC=[['c25060','3a2f38'],['c06a68','9a6a58'],['b0344a','8a4a3a'],['c21f2b','b08060'],['0d0e11','3a2f38'],['d11a6a','1f7fc0'],['c2417a','b06ad0']],
 FACEC=['Hair','Hair tips','Eyes','Lips','Eyeshadow','Liner','Blush'],LASHN=['Long','Natural','Wispy','Dramatic','None'],BROWN=['Arched','Soft','Straight','Bold','Thin'],FACE0={hair:0,tip:0,make:1,lash:0,brow:0,c:['2a1a12','c2417a','5a7f92','c06a68','9a6a58','1a1519','d9707a']};
const FSLIDE=[['til','Eye tilt'],['opn','Eye opening'],['esz','Eye size'],['esp','Eye spacing'],['nwd','Nose width'],['nln','Nose length'],['nbr','Nose bridge'],['ntp','Nose tip'],['lip','Lip fullness'],['mwd','Mouth width'],['cup','Lip shape'],['chk','Cheek fullness'],['cbn','Cheekbones'],['jaw','Jaw width'],['chn','Chin']];
function faceFix(f){const o={...FACE0,...f},q=(v,n)=>clamp(Math.round(+v)||0,0,n);o.hair=q(o.hair,HAIRS.length-1);o.tip=q(o.tip,10);o.make=q(o.make,MAKES.length-1);o.lash=q(o.lash,LASHN.length-1);o.brow=q(o.brow,BROWN.length-1);/* face shape, -25 to 25 each */o.s={};for(const[id]of FSLIDE){const v=clamp(Math.round(+(f&&f.s&&f.s[id])||0),-25,25);if(v)o.s[id]=v}o.c=FACEC.map((_,i)=>/^[0-9a-f]{6}$/i.test(f&&f.c&&f.c[i]||'')?f.c[i]:FACE0.c[i]);return o}
// colour slots, in the order the shader reads them
const CSLOT=['Top','Top trim','Bottoms','Bottoms trim','Socks','Socks trim','Shoe tops','Soles','Gloves','Gloves trim','Belt','Under skirt','Under skirt trim','Choker','Ankle straps','Heels','Platform'];
// the color in a slot. Heels match the soles and a platform matches the tops until they get a color of their own
const colOf=(k,i)=>k.c[i]||k.c[i===15?7:6],TOES=['Sleek','Round'],hasToe=k=>{const S=SHOES[k.shoe];return!!(S.heel&&S.toe)};
const OUTFITS=[
 {id:'ring',n:'Ring gear',k:{top:0,tl:3,tt:5,bot:0,len:1,bt:7,waist:0,sock:5,sm:1,shoe:1,glove:1,c:['2c2c2f','2c2c2f','16323f','2fb3a6','dad8d4','2fb3a6','1c1a1e','2b2b2b','191c1f','2fb3a6','1c1a1e']}},
 {id:'sport',n:'Training',k:{top:1,tl:0,tt:10,bot:2,len:0,bt:10,waist:0,sock:0,sm:0,shoe:1,glove:1,c:['1b1c21','2fb3a6','1b1c21','1b1c21','1b1c21','2fb3a6','1c1a1e','2b2b2b','191c1f','2fb3a6','1c1a1e']}},
 {id:'net',n:'Fishnets',k:{top:2,tl:10,tt:10,bot:0,len:0,bt:7,waist:1,sock:6,sm:5,shoe:1,glove:1,c:['3b1a5e','f2a93b','3b1a5e','f2a93b','1a191b','1a191b','1c1a1e','2b2b2b','141216','f2a93b','262326']}},
 {id:'beach',n:'Beach',k:{top:3,tl:0,tt:10,bot:3,len:1,bt:9,waist:0,sock:0,sm:0,shoe:0,glove:0,c:['e2583f','f3dcc0','40566e','b9824a','dad8d4','2fb3a6','1c1a1e','2b2b2b','191c1f','2fb3a6','6b4326']}},
 {id:'night',n:'Night out',k:{top:4,tl:3,tt:10,bot:1,len:1,bt:10,waist:2,sock:5,sm:4,shoe:1,glove:0,c:['201d22','201d22','4a0d1c','4a0d1c','1a181b','1a181b','1c1a1e','2b2b2b','191c1f','2fb3a6','1a181b']}},
 {id:'belted',n:'Belted mini',k:{top:7,tl:4,tt:10,bot:1,len:2,bt:10,waist:1,sock:6,sm:8,shoe:2,glove:0,c:['d6d1c6','bdb6a8','1c1b1f','1c1b1f','2a2628','2a2628','1c1a1e','1c1a1e','191c1f','2fb3a6','5c121d']}},
 {id:'bikini',n:'Bikini',k:{top:9,tl:0,tt:10,bot:5,len:0,bt:10,waist:0,sock:0,sm:0,shoe:0,glove:0,c:['1f5f8f','f3dcc0','1f5f8f','f3dcc0','dad8d4','2fb3a6','6b4326','3a2516','191c1f','2fb3a6','6b4326'],pt:[1,1,0,0,0,0],pc:['f3efe6','f3efe6','f3efe6','f3efe6','f3efe6','f3efe6'],ps:[3,3,4,4,4,4]}},
 {id:'tie',n:'Tie-front',k:{top:15,tl:0,tt:10,bot:1,len:2,bt:10,waist:0,sock:0,sm:0,shoe:7,glove:0,c:['f3efe6','f3efe6','40566e','b9824a','dad8d4','2fb3a6','a8713c','e3c49a','191c1f','2fb3a6','6b4326'],mt:[0,6,0,0,0,0],pt:[1,0,0,0,0,0],pc:['c21f2b','f3efe6','f3efe6','f3efe6','f3efe6','f3efe6'],ps:[1,4,4,4,4,4]}},
 {id:'laced',n:'Laced up',k:{top:16,tl:3,tt:10,bot:1,len:1,bt:10,waist:0,sock:6,sm:8,shoe:14,glove:0,c:['191a1e','c9a24a','191a1e','c9a24a','2a2628','2a2628','1c1a1e','2b2b2b','191c1f','2fb3a6','1c1a1e'],mt:[4,4,0,0,0,0]}},
 {id:'suit',n:'One-piece',k:{top:17,tl:0,tt:10,bot:6,len:0,bt:10,waist:0,sock:6,sm:5,shoe:20,glove:2,c:['0f0f12','c21f2b','0f0f12','c21f2b','0c0c0e','0c0c0e','121214','1b1b1f','0f0f12','c21f2b','1c1a1e']}},
 {id:'zip',n:'Zip-up',k:{top:18,tl:0,tt:10,bot:6,len:0,bt:10,waist:1,sock:14,sm:7,shoe:21,glove:1,c:['7a1630','c9c5bc','7a1630','c9c5bc','17151a','17151a','121214','1b1b1f','17151a','c9c5bc','17151a']}},
 {id:'frill',n:'Frills',k:{top:28,tl:0,tt:0,bot:3,len:0,bt:0,waist:0,sock:2,sm:0,shoe:8,glove:0,c:['c21f2b','f5f3ee','40566e','8fa6bd','f5f3ee','c21f2b','1b1b1f','2a2a30','17151a','c9c5bc','2a1712'],mt:[0,0,0,0,0,0]}},
 {id:'nine',n:'90s wrap',k:{top:27,tl:0,tt:10,bot:2,len:0,bt:10,waist:1,sock:0,sm:0,shoe:5,glove:1,c:['17151a','c9c5bc','17151a','17151a','17151a','17151a','121214','1b1b1f','17151a','c9c5bc','2a1712'],mt:[4,4,0,0,0,0]}},
 {id:'warm',n:'Warm-up',k:{top:26,tl:8,tt:6,bot:15,len:0,bt:5,waist:0,sock:2,sm:0,shoe:15,glove:0,c:['16323f','f5f3ee','16323f','f5f3ee','f5f3ee','2fb3a6','f5f3ee','c9c5bc','191c1f','2fb3a6','1c1a1e']}},
 {id:'check',n:'Plaid and checks',k:{top:29,tl:7.6,tt:4,bot:2,len:0,bt:10,waist:0,sock:0,sm:0,shoe:23,glove:0,ch:1,an:0,ft:1,c:['e9e3d6','efe8da','131316','efe8da','17151a','17151a','efe9dc','efe9dc','17151a','c9c5bc','17151a','1b1b1f','2fb3a6','0e0e11'],mt:[0,1,0,0,0,0],pt:[13,0,0,12,0,0],pc:['17171b','f3efe6','f3efe6','111114','f3efe6','f3efe6'],ps:[5,4,4,1,4,4]}}];
const KIT0=()=>JSON.parse(JSON.stringify(OUTFITS[0].k)),MILA=ROSTER.find(f=>f.id==='kovac'),RING={...MILA.look};
// clothes that give when somebody pulls at them
const stretchBot=k=>[2,4,9,14].includes(k.bot)||isSkirt(k)&&k.un===1,stretchSock=k=>k.sock>0&&k.sock!==7&&k.sock!==13,stretchGlove=k=>k.glove===2;
const isSkirt=k=>[0,1,7,8].includes(k.bot),isPants=k=>[2,9,10,15].includes(k.bot),isLow=k=>[5,6,11,12,13,16,17].includes(k.bot),isShort=k=>[3,4,14].includes(k.bot),hasHem=k=>isSkirt(k)||isShort(k),isSuit=k=>k.top>16&&k.top<20,botHem=k=>isSkirt(k)?lerp(.812,.50,k.len/10)/* from .850 */:k.bot===9?.300:k.bot===15?clamp((SHOES[k.shoe].top||0)+.008,.130,.300):isPants(k)?.121:isLow(k)?.80:lerp(.822,.54,k.len/10),
 topHem=k=>k.top===0?0:k.top===1?1.226:k.top===3?1.243:k.top===8?1.0:k.top===9?1.250:k.top===10?1.214:k.top===11?1.250:k.top===15?1.214:isSuit(k)?.80:k.top===21?1.226:k.top===22?1.178:k.top===23?1.243:k.top===27?1.270:k.top===28?1.282:lerp(1.236,1.0,k.tl/10);
// a saved or pasted kit with anything missing or out of range put right
// The length and tightness sliders run from 0 to 25. kit10 turns a kit into the 0 to 10 terms the builders use; a skirt at 0 is shorter than the old shortest
// how far loose tops hang: 10 of 25 is the length each was designed with. The crop top's hem height, and the frill's share of its own length plus what is added to it
const hangs=k=>k.cl===undefined?10:k.cl,cropHem=k=>{const c=hangs(k);return c<10?lerp(1.225,1.168,c/10):lerp(1.168,1.060,(c-10)/15)},frillLen=k=>{const c=hangs(k);return c<10?[lerp(.45,1,c/10),0]:[1,(c-10)/15*.19]};
const kit10=k=>({...k,bot:isSuit(k)&&!isSkirt(k)?17:k.bot,tl:k.tl/2.5,tt:k.tt/2.5,bt:k.bt/2.5,len:+((isSkirt(k)?k.len*.4487-1.218:isShort(k)?k.len*.4184-.461:k.len/2.5).toFixed(3))});
function kitFix(k){if(k&&!k.v){k={...k};for(const q of['tl','tt','bt'])if(k[q]!==undefined)k[q]*=2.5;if(k.len!==undefined)k.len=isSkirt(k)?(k.len+1.218)/.4487:k.bot===3||k.bot===4?(k.len+.461)/.4184:k.len*2.5}const d=KIT0(),o={...d,...k,v:2},r=(v,n)=>clamp(Math.round(+v)||0,0,n);o.top=r(o.top,TOPS.length-1);o.bot=r(o.bot,BOTS.length-1);o.waist=r(o.waist,2);o.sock=r(o.sock,SOCKS.length-1);o.sm=r(o.sm,SMAT.length-1);o.shoe=r(o.shoe,SHOES.length-1);o.glove=r(o.glove,3);for(const q of['tl','tt','len','bt'])o[q]=r(o[q],25);o.st=r(k&&k.st!==undefined?k.st:8,25);o.cl=r(k&&k.cl!==undefined?k.cl:10,25);/* stretch of the bottoms, the socks and the gloves */for(const q of['be','se','ge'])o[q]=r(k&&k[q]!==undefined?k[q]:13,25);o.c=CSLOT.map((_,i)=>/^[0-9a-f]{6}$/i.test(k&&k.c&&k.c[i]||'')?k.c[i]:d.c[i]||['1b1b1f','2fb3a6','17151a','17151a'][i-11]);for(const i of[15,16])o.c[i]=/^[0-9a-f]{6}$/i.test(k&&k.c&&k.c[i]||'')?k.c[i]:'';o.tb=r(k&&k.tb,1);o.un=r(k&&k.un,UNDER.length-1);o.ch=r(k&&k.ch,CHOKE.length-1);o.an=r(k&&k.an,ANKT.length-1);o.as=r(k&&k.as,ANKS.length-1);/* the ties came with the checkered ankle trim at first */o.ft=r(k&&(k.ft===undefined&&k.an===1?1:k.ft),TIES.length-1);const six=(a,n,z)=>FSLOT.map((_,i)=>a&&a[i]!==undefined?r(a[i],n):z);o.mt=six(k&&k.mt,MATS.length-1,0);o.pt=six(k&&k.pt,PATS.length-1,0);o.ps=six(k&&k.ps,10,4);o.pc=FSLOT.map((_,i)=>/^[0-9a-f]{6}$/i.test(k&&k.pc&&k.pc[i]||'')?k.pc[i]:'f3efe6');return o}
for(const o of OUTFITS)o.k=kitFix(o.k);
// the look that the mesh builder and the renderer work from: clothes from the kit, hair and makeup from the face
function kitLook(k,f=FACE0){const S=SHOES[k.shoe],H=HAIRS[f.hair],m=MAKES[f.make][1];return{...RING,...H.o,fit:10,kit:k,fc:f,belt:k.waist===1?1:0,heel:1,boot:-1,nopad:1,metal:k.waist===1?1:0,shine:.5,glove:k.glove,sk0:k.waist===1?1.003:1.045,sk1:isSkirt(k)?botHem(k):.80,c3:hex(k.c[10]),kc:new Float32Array(CSLOT.flatMap((_,i)=>hex(colOf(k,i)))),fl:S.fl,
 hc:hex(f.c[0]),eye:hex(f.c[2]),mk:m,mc:new Float32Array([3,4,5,6,1].flatMap(i=>hex(f.c[i]))),tip:f.tip/10,face:{...RING.face,ln:m[0],bl:m[1]},
 pc:new Float32Array(FSLOT.flatMap((_,i)=>[...hex(k.pc[i]),lerp(.012,.085,k.ps[i]/10)])),pm:new Int32Array(FSLOT.flatMap((_,i)=>[k.mt[i],k.pt[i]]))}}
// what the shape of the mesh depends on; colours and painted-on parts are not in it
const BARE=[0,3,9,10,13,15,16,22,23,27,28],kitGeo=(k,f=FACE0)=>[isSkirt(k)?k.bot+'.'+k.len+'.'+k.bt+'.'+(k.waist===1?1:0):'-',k.top===0?'t':'',BARE.includes(k.top)?'':'b',k.top===15||k.top===16?k.top:'',k.shoe+(k.tb&&hasToe(k)?'r':'')+(k.as&&!noStrap(k)?'a':''),f.hair,(f.lash||0)+''+(f.brow||0)].join('|');
// Mila's own settings: Save.d.face for hair and makeup, Save.d.nog to leave the gloves off with any outfit
// her default makeup used to be Smoky. A face that was never changed moves to the new default, once
const milaFace=()=>{const f=Save.d.face;if(!Save.d.fv){Save.d.fv=1;if(f&&f.make===4&&!f.hair&&!f.tip&&f.c&&f.c.join()==='2a1a12,c2417a,5a7f92,0d0e11,3a2f38,1a1519,d9707a'){f.make=1;f.c=FACE0.c.slice()}}return Save.d.face=Object.assign(f||{},faceFix(f))};
function wearKit(k,id){const f=milaFace();MILA.kit=k;const e=kit10(Save.d.nog?{...k,glove:0}:k);MILA.look=kitLook(e,f);MILA.wear=kitGeo(e,f);MILA.outfit=id;MILA.meshes=MILA.meshes||{};const M=MILA.meshes,K=Object.keys(M);if(!M[MILA.wear]&&K.length>5){const o=K[0];M[o].R.drop(M[o].m);delete M[o];delete bodyCache['kovac'+o]}MILA._mesh=M[MILA.wear]||null}
// an outfit by name: a preset, 'custom' for the one being worked on, or 'o0' to 'o4' for the saved ones
function wearOutfit(id){const o=OUTFITS.find(o=>o.id===id),v=/^o[0-4]$/.test(id)&&(Save.d.outs||[])[+id[1]];if(o)wearKit(o.k,o.id);else if(v)wearKit(Object.assign(v.kit,kitFix(v.kit)),id);else if(id==='custom')wearKit(Save.d.kit=Object.assign(Save.d.kit||{},kitFix(Save.d.kit)),'custom');else wearKit(OUTFITS[0].k,'ring')}
// everything she can wear, as [id, name]: the presets, the one being worked on, then the saved ones
const wearList=()=>[...OUTFITS.map(o=>[o.id,o.n]),...(Save.d.kit?[['custom','Custom']]:[]),...[0,1,2,3,4].filter(i=>(Save.d.outs||[])[i]).map(i=>['o'+i,Save.d.outs[i].n])];
// body types work the same way: 'def', 'custom' for the sliders as last moved, and 'b0' to 'b4'
const bodyList=()=>[['def','Default'],...(Save.d.cb?[['custom','Custom']]:[]),...[0,1,2,3,4].filter(i=>(Save.d.bodies||[])[i]).map(i=>['b'+i,Save.d.bodies[i].n])];
function bodyId(){const d=Save.d;if(!d.bt){const b=Shape.v();if(Object.entries(b).some(([i,x])=>i!=='u'&&+x)){d.bt='custom';d.cb={...b}}else d.bt='def'}return d.bt}
function setBody(id){const d=Save.d,v=id==='custom'?d.cb:/^b[0-4]$/.test(id)&&(d.bodies||[])[+id[1]]&&d.bodies[+id[1]].body;d.body={...(v||{})};d.bt=v?id:'def'}
const rgb2hsv=h=>{const[r,g,b]=[0,2,4].map(i=>parseInt(h.substr(i,2),16)/255),m=Math.max(r,g,b),d=m-Math.min(r,g,b);let q=0;if(d)q=m===r?((g-b)/d+6)%6:m===g?(b-r)/d+2:(r-g)/d+4;return[q*60,m?d/m:0,m]},
 hsv2rgb=(h,s,v)=>[5,3,1].map(n=>{const k=(n+h/60)%6;return Math.round((v-v*s*Math.max(0,Math.min(k,4-k,1)))*255).toString(16).padStart(2,'0')}).join('');

/* Dane's clothes. Singlet with nothing changed is exactly how he always looked; anything else uses its own paint and shape (fit 11). More pieces can go on the end of these lists. */
const DHAIR=[['Short crop','crop'],['Bald','bald'],['Mohawk','mohawk'],['Curly','short']],DTOPS=['Singlet','T-shirt','Tank top','Long sleeves','Bare chest'],DBOTS=['Trunks','Joggers','Long tights','Shorts'],DCOL=['Top','Top trim','Bottoms','Bottoms trim','Boots and pads','Laces and edges'],
 DANE=ROSTER.find(f=>f.id==='voss'),DLOOK={...DANE.look},DK0={top:0,bot:0,pad:1,elb:1,glv:1,belt:1,c:['8f1a16','e9c25a','8f1a16','e9c25a','2a1712','e9c25a'],hair:0,brd:1,sk:'d9a582',hc:'4a2f1c'};
function daneFix(k){const r=(v,n,d)=>v===undefined?d:clamp(Math.round(+v)||0,0,n),q=k||{};return{top:r(q.top,DTOPS.length-1,0),bot:r(q.bot,DBOTS.length-1,0),pad:r(q.pad,1,1),elb:r(q.elb,1,1),glv:r(q.glv,1,1),belt:r(q.belt,1,1),hair:r(q.hair,DHAIR.length-1,0),brd:r(q.brd,1,1),sk:/^[0-9a-f]{6}$/i.test(q.sk||'')?q.sk:DK0.sk,hc:/^[0-9a-f]{6}$/i.test(q.hc||'')?q.hc:DK0.hc,c:DK0.c.map((c,i)=>/^[0-9a-f]{6}$/i.test(q.c&&q.c[i]||'')?q.c[i]:c)}}
const daneKnees=k=>k.pad&&(k.top===0||k.bot===0||k.bot===3);
function wearDane(){const k=Save.d.dk=Object.assign(Save.d.dk||{},daneFix(Save.d.dk)),F=k.top===0,o={...DLOOK};o.c1=hex(k.c[0]);o.c2=hex(F?k.c[1]:k.c[5]);o.c3=hex(k.c[4]);o.belt=k.belt&&(F||k.bot!==1)?1:0;o.elbow=k.elb;o.glove=k.glv;o.nopad=daneKnees(k)?0:1;o.hair=DHAIR[k.hair][1];o.beard=k.brd?DLOOK.beard:0;o.skin=hex(k.sk);o.hc=hex(k.hc);
 if(!F){o.fit=11;o.dk=[k.top,k.bot];o.kc=new Float32Array(39);o.kc.set(k.c.slice(0,6).flatMap(hex))}
 DANE.look=o;const w=F&&k.pad&&k.elb&&k.belt&&!k.hair&&k.brd?'':'|'+[F?0:k.top,F?0:k.bot,k.pad,k.elb,o.belt].join('')+(k.hair||!k.brd?'h'+k.hair+k.brd:'');if(w===(DANE.wear||''))return false;DANE.wear=w;DANE.meshes=DANE.meshes||{};const M=DANE.meshes,K=Object.keys(M);if(!M[w]&&K.length>4){const x=K.find(q=>q!==w&&(!DANE._mesh||M[q]!==DANE._mesh));if(x!==undefined){M[x].R.drop(M[x].m);delete M[x];delete bodyCache['voss'+x]}}DANE._mesh=M[w]||null;return true}
