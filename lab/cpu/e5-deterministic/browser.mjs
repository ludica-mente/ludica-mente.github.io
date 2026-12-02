import * as ort from './ort.wasm.min.mjs';
const manifest=await (await fetch('./manifest.json')).json();
async function verified(name){const i=manifest[name];if(!i)throw Error('unlisted');const b=await(await fetch('./'+name,{cache:'no-store'})).arrayBuffer();const sha=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',b)),x=>x.toString(16).padStart(2,'0')).join('');if(b.byteLength!==i.bytes||sha!==i.sha256)throw Error('integrity '+name);return b;}
let fixtures,spec,sessions={},errors={};
window.stage=async()=>{
 const wasm=await verified('ort-wasm-simd-threaded.wasm');ort.env.wasm.numThreads=1;ort.env.wasm.proxy=false;ort.env.wasm.wasmPaths=new URL('./',location.href).href;ort.env.wasm.wasmBinary=new Uint8Array(wasm);
 const read=async n=>JSON.parse(new TextDecoder().decode(await verified(n)));
 fixtures=await read('inputs30.json');spec=await read('candidate31.json');
 for(const s of spec){try{sessions[s.name]=await ort.InferenceSession.create(new Uint8Array(await verified(s.file)),{executionProviders:['wasm'],graphOptimizationLevel:'disabled'});}catch(e){errors[s.name]=String(e).slice(0,1200);}}
 if(!sessions.original)throw Error('baseline '+errors.original);
 return {cases:fixtures.length,version:ort.env.versions.web,errors};
};
window.runOffline=async()=>{
 if(navigator.onLine||!sessions.original)throw Error('offline only');
 const rows=fixtures.map(f=>({id:f.id,variants:{},ms:0}));
 for(const [key,s] of Object.entries(sessions)){
  try{for(let i=0;i<fixtures.length;i++){
   const x=fixtures[i].input,t=new ort.Tensor('float32',Float32Array.from(x.values),x.shape);let out;
   try{const start=performance.now();out=await s.run({[s.inputNames[0]]:t});const ms=performance.now()-start,v=out[s.outputNames[0]];
   if(v.type!=='float32'||v.data.length!==x.values.length||!v.data.every(Number.isFinite))throw Error('output shape or dtype');
   rows[i].variants[key]={shape:v.dims,values:Array.from(v.data),ms};rows[i].ms+=ms;
   }finally{t.dispose();for(const z of Object.values(out??{}))z.dispose();}
  }}catch(e){errors[key]=String(e).slice(0,1200);for(const r of rows)delete r.variants[key];}
 }
 if(errors.original)throw Error(errors.original);return {rows,errors};
};
window.closeSession=async()=>{for(const s of Object.values(sessions))await s.release();};window.fixtureReady=true;
