// loads the game's own model code into node
const fs=require('fs'),vm=require('vm'),J=process.env.JS||'/home/claude/cinch-rumble/app/src/main/assets/js/';
const ctx={console,Math,Float32Array,Float64Array,Uint8Array,Uint32Array,Int32Array,Uint16Array,Map,Set,Array,Object,JSON,performance:{now:()=>0},window:{},document:{},localStorage:{getItem:()=>null,setItem(){}},atob:s=>Buffer.from(s,'base64').toString('binary')};ctx.globalThis=ctx;vm.createContext(ctx);
const src=(process.env.FILES||'math,body,roster,kit,shape').split(',').map(f=>fs.readFileSync(J+f+'.js','utf8').replace("'use strict';",'')).join('\n');
ctx.TextDecoder=TextDecoder;ctx.GZ=s=>{const b=require('zlib').gunzipSync(Buffer.from(s,'base64'));return b.buffer.slice(b.byteOffset,b.byteOffset+b.length)};
module.exports=code=>vm.runInContext(src+'\n;'+(src.includes('const MODELZ')?'Skin.open(GZ(MODELZ));':'')+code,ctx,{filename:'game'});
