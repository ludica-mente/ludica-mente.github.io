import * as ort from './ort.wasm.min.mjs';
const manifest=await (await fetch('./manifest.json')).json();
async function verified(name){
 const info=manifest[name];if(!info)throw Error('unlisted');
 const b=await (await fetch('./'+name,{cache:'no-store'})).arrayBuffer();
 const sha=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',b)),x=>x.toString(16).padStart(2,'0')).join('');
 if(b.byteLength!==info.bytes||sha!==info.sha256)throw Error('integrity '+name);return b;
}
let trace,baseline,fixtures,names,soft,sm,native;
window.stage=async()=>{
 const wasm=await verified('ort-wasm-simd-threaded.wasm');
 ort.env.wasm.numThreads=1;ort.env.wasm.proxy=false;ort.env.wasm.wasmPaths=new URL('./',location.href).href;ort.env.wasm.wasmBinary=new Uint8Array(wasm);
 const read=async n=>JSON.parse(new TextDecoder().decode(await verified(n)));
 fixtures=await read('probes.json');const spec=await read('trace-spec.json');
 soft=spec.softmax;native=await read('native-soft39.json');
 names=[...spec.selected.map(x=>x.output),'last_hidden_state'];
 const options={executionProviders:['wasm'],graphOptimizationLevel:'disabled'};
 trace=await ort.InferenceSession.create(new Uint8Array(await verified('trace.onnx')),options);
 baseline=await ort.InferenceSession.create(new Uint8Array(await verified('model-allattn64.onnx')),options);
 sm=await ort.InferenceSession.create(new Uint8Array(await verified('softmax39.onnx')),options);return {cases:fixtures.length,outputs:names.length,version:ort.env.versions.web};
};
function sample(t){
 const a=t.data,n=a.length,k=n,s=[];let min=Infinity,max=-Infinity;
 if(!n||n>1000000)throw Error('tensor bounds');
 for(const x of a){const v=Number(x);if(!Number.isFinite(v))throw Error('nonfinite');min=Math.min(min,v);max=Math.max(max,v);}
 for(let i=0;i<k;i++)s.push(Number(a[Math.floor(i*(n-1)/Math.max(1,k-1))]));
 return {shape:t.dims,length:n,sample:s,min,max};
}
async function run(s,f,names){
 const n=f.tokens.input_ids.length,feed={};
 for(const name of s.inputNames)feed[name]=new ort.Tensor('int64',BigInt64Array.from(f.tokens[name],BigInt),[1,n]);
 let out;
 try{out=await s.run(feed,names);return Object.fromEntries(names.map(n=>[n,sample(out[n])]));}
 finally{for(const t of Object.values(out??{}))t.dispose();for(const t of Object.values(feed))t.dispose();}
}
async function replay(a){const x=new ort.Tensor('float32',Float32Array.from(a.sample),a.shape);let out;try{out=await sm.run({[soft.input]:x});return sample(out[soft.output]);}finally{x.dispose();for(const t of Object.values(out??{}))t.dispose();}}
window.runOffline=async()=>{
 if(navigator.onLine||!trace||!baseline)throw Error('offline required');
 const rows=[],base=[];
 for(const f of fixtures){const start=performance.now();rows.push({id:f.id,outputs:await run(trace,f,names),ms:performance.now()-start});base.push({id:f.id,output:(await run(baseline,f,['last_hidden_state'])).last_hidden_state});}
 for(let i=0;i<rows.length;i++){const r=rows[i];if(r.id!==native[i].id)throw Error('id mismatch');r.isolated=await replay(r.outputs[soft.input]);r.onNative=await replay(native[i].input);}
 return {rows,baseline:base};
};
window.closeSession=async()=>{await trace.release();await baseline.release();await sm.release();};
window.fixtureReady=true;
