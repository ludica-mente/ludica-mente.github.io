import * as ort from './ort.wasm.min.mjs';
const manifest=await (await fetch('./manifest.json')).json();
async function verified(name){
 const info=manifest[name];if(!info)throw Error('unlisted');
 const b=await (await fetch('./'+name,{cache:'no-store'})).arrayBuffer();
 const sha=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',b)),x=>x.toString(16).padStart(2,'0')).join('');
 if(b.byteLength!==info.bytes||sha!==info.sha256)throw Error('integrity '+name);return b;
}
let trace,norm,quant,fixtures,frozen,names;
window.stage=async()=>{
 const wasm=await verified('ort-wasm-simd-threaded.wasm');ort.env.wasm.numThreads=1;ort.env.wasm.proxy=false;ort.env.wasm.wasmPaths=new URL('./',location.href).href;ort.env.wasm.wasmBinary=new Uint8Array(wasm);
 const read=async n=>JSON.parse(new TextDecoder().decode(await verified(n)));
 fixtures=await read('probes.json');frozen=await read('native-floats.json');names=(await read('norm-spec.json')).names;
 const opt={executionProviders:['wasm'],graphOptimizationLevel:'disabled'};
 const load=async n=>ort.InferenceSession.create(new Uint8Array(await verified(n)),opt);
 trace=await load('trace29.onnx');norm=await load('norm29.onnx');quant=await load('quant29.onnx');
 return {cases:fixtures.length,version:ort.env.versions.web};
};
function pack(t){if(t.data.length>128*384||!t.data.every(Number.isFinite))throw Error('tensor bounds');return {shape:t.dims,dtype:t.type,values:Array.from(t.data)};}
function operand(x){if(x.dtype!=='float32')throw Error('dtype');return new ort.Tensor('float32',Float32Array.from(x.values),x.shape);}
async function run(s,feed,keys){let out;try{out=await s.run(feed,keys.map(k=>names[k]));return Object.fromEntries(keys.map(k=>[k,pack(out[names[k]])]));}finally{for(const t of Object.values(out??{}))t.dispose();for(const t of Object.values(feed))t.dispose();}}
async function replay(r){const n=await run(norm,{[names.input]:operand(r.input)},['source']);return {norm:n.source,quant:await run(quant,{[names.source]:operand(r.source)},['a','scale','az'])};}
window.runOffline=async()=>{
 if(navigator.onLine||!trace||!norm||!quant)throw Error('offline only');
 const rows=[];
 for(const f of fixtures){
  const start=performance.now(),n=f.tokens.input_ids.length,feed={};
  for(const key of trace.inputNames)feed[key]=new ort.Tensor('int64',BigInt64Array.from(f.tokens[key],BigInt),[1,n]);
  const row={id:f.id,...await run(trace,feed,['input','source','a','scale','az'])};
  const prior=frozen.find(r=>r.id===f.id);if(!prior)throw Error('missing frozen');
  rows.push({...row,...await replay(row),onNative:await replay(prior),ms:performance.now()-start});
 }
 return {rows};
};
window.closeSession=async()=>{await trace.release();await norm.release();await quant.release();};
window.fixtureReady=true;
