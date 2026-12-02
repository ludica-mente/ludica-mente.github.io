import * as ort from './ort.wasm.min.mjs';
const manifest=await(await fetch('./manifest.json')).json();
async function verified(name){const i=manifest[name];if(!i)throw Error('unlisted');const b=await(await fetch('./'+name,{cache:'no-store'})).arrayBuffer();const sha=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',b)),x=>x.toString(16).padStart(2,'0')).join('');if(b.byteLength!==i.bytes||sha!==i.sha256)throw Error('integrity '+name);return b;}
let fixtures,spec,sessions={},errors={};
window.stage=async()=>{
 const wasm=await verified('ort-wasm-simd-threaded.wasm');ort.env.wasm.numThreads=1;ort.env.wasm.proxy=false;ort.env.wasm.wasmPaths=new URL('./',location.href).href;ort.env.wasm.wasmBinary=new Uint8Array(wasm);
 const read=async n=>JSON.parse(new TextDecoder().decode(await verified(n)));
 fixtures=await read('fixtures.json');spec=await read('candidates.json');
 for(const s of spec){try{sessions[s.name]=await ort.InferenceSession.create(new Uint8Array(await verified(s.file)),{executionProviders:['wasm'],graphOptimizationLevel:'disabled'});}catch(e){errors[s.name]=String(e).slice(0,1500);}}
 if(!sessions.original)throw Error('baseline '+errors.original);return {cases:fixtures.length,version:ort.env.versions.web,errors};
};
const tensor=x=>new ort.Tensor('float32',Float32Array.from(x.values),x.shape);
window.runOffline=async()=>{
 if(navigator.onLine||!sessions.original)throw Error('offline only');const rows=fixtures.map(f=>({id:f.id,variants:{},ms:0}));
 for(const [key,s] of Object.entries(sessions)){
  try{for(let i=0;i<fixtures.length;i++){
   const f=fixtures[i],A=tensor(f.left),B=tensor(f.right);let out;const times=[];
   try{for(let j=0;j<6;j++){const start=performance.now();out=await s.run({A,B});const ms=performance.now()-start;const v=out.Y;if(v.type!=='float32'||v.data.length!==f.left.shape[1]*f.left.shape[2]*f.right.shape[3]||!v.data.every(Number.isFinite))throw Error('shape or dtype');
    if(j)times.push(ms);if(j===5){times.sort((a,b)=>a-b);rows[i].variants[key]={shape:v.dims,values:Array.from(v.data),ms:times[2]};rows[i].ms+=times[2];}
    for(const t of Object.values(out))t.dispose();out=null;}}
   finally{A.dispose();B.dispose();for(const t of Object.values(out??{}))t.dispose();}
  }}catch(e){errors[key]=String(e).slice(0,1500);for(const r of rows)delete r.variants[key];}
 }if(errors.original)throw Error(errors.original);return {rows,errors};
};
window.closeSession=async()=>{for(const s of Object.values(sessions))await s.release();};window.fixtureReady=true;
