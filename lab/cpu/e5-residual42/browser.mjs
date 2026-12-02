import * as ort from './ort.wasm.min.mjs';
const manifest=await (await fetch('./manifest.json')).json();
async function verified(name){const info=manifest[name];if(!info)throw Error('unlisted '+name);const b=await(await fetch('./'+name,{cache:'no-store'})).arrayBuffer();const sha=await hash(b);if(b.byteLength!==info.bytes||sha!==info.sha256)throw Error('integrity '+name);return b;}
async function hash(b){return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',b)),x=>x.toString(16).padStart(2,'0')).join('');}
let trace,baseline,fixtures,names;
window.stage=async()=>{
 const wasm=await verified('ort-wasm-simd-threaded.wasm');ort.env.wasm.numThreads=1;ort.env.wasm.proxy=false;ort.env.wasm.wasmPaths=new URL('./',location.href).href;ort.env.wasm.wasmBinary=new Uint8Array(wasm);
 const read=async n=>JSON.parse(new TextDecoder().decode(await verified(n)));
 fixtures=await read('probes.json');const spec=await read('trace-spec.json');names=[...spec.selected.map(x=>x.output),'last_hidden_state'];
 const options={executionProviders:['wasm'],graphOptimizationLevel:'disabled'};
 trace=await ort.InferenceSession.create(new Uint8Array(await verified('trace.onnx')),options);
 baseline=await ort.InferenceSession.create(new Uint8Array(await verified('model-allsoft64.onnx')),options);
 return {cases:fixtures.length,outputs:names.length,version:ort.env.versions.web};
};
async function pack(t){
 const a=t.data;if(!ArrayBuffer.isView(a)||a.length>1000000)throw Error('tensor bounds');
 return {shape:t.dims,dtype:t.type,length:a.length,sha:await hash(a)};
}
async function run(s,f,names){const n=f.tokens.input_ids.length,feed={};for(const name of s.inputNames)feed[name]=new ort.Tensor('int64',BigInt64Array.from(f.tokens[name],BigInt),[1,n]);let out;try{out=await s.run(feed,names);const result={};for(const name of names)result[name]=await pack(out[name]);return result;}finally{for(const t of Object.values(out??{}))t.dispose();for(const t of Object.values(feed))t.dispose();}}
window.runOffline=async()=>{
 if(navigator.onLine||!trace||!baseline)throw Error('offline required');const rows=[],base=[];
 for(const f of fixtures){const start=performance.now();rows.push({id:f.id,outputs:await run(trace,f,names),ms:performance.now()-start});base.push({id:f.id,sha:(await run(baseline,f,['last_hidden_state'])).last_hidden_state.sha});}
 return {rows,baseline:base};
};
window.closeSession=async()=>{await trace.release();await baseline.release();};window.fixtureReady=true;
