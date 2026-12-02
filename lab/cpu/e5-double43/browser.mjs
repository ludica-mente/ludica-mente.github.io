import * as ort from './ort.wasm.min.mjs';
const manifest=await(await fetch('./manifest.json')).json();
async function hash(b){return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',b)),x=>x.toString(16).padStart(2,'0')).join('');}
async function verified(n){const i=manifest[n];if(!i)throw Error('unlisted');const b=await(await fetch('./'+n,{cache:'no-store'})).arrayBuffer();if(b.byteLength!==i.bytes||await hash(b)!==i.sha256)throw Error('integrity '+n);return b;}
let spec,fixtures,native,trace,base,sessions={},names;
window.stage=async()=>{
 const wasm=await verified('ort-wasm-simd-threaded.wasm');ort.env.wasm.numThreads=1;ort.env.wasm.proxy=false;ort.env.wasm.wasmPaths=new URL('./',location.href).href;ort.env.wasm.wasmBinary=new Uint8Array(wasm);
 const read=async n=>JSON.parse(new TextDecoder().decode(await verified(n)));
 spec=await read('trace43-spec.json');fixtures=await read('probes.json');native=await read('native-inputs43.json');
 names=[...new Set(Object.values(spec.ops).flatMap(d=>[...d.inputs,d.output,d.rounded])),'last_hidden_state'];
 const opts={executionProviders:['wasm'],graphOptimizationLevel:'disabled'};
 const load=async n=>ort.InferenceSession.create(new Uint8Array(await verified(n)),opts);
 trace=await load('trace43.onnx');base=await load('model-allsoft64.onnx');for(const k of Object.keys(spec.ops))sessions[k]=await load(k+'.onnx');
 return {cases:fixtures.length,outputs:names.length,version:ort.env.versions.web};
};
async function pack(t,full=true){const a=t.data;if(!ArrayBuffer.isView(a)||a.length>1000000||!a.every(Number.isFinite))throw Error('tensor bounds');return {shape:t.dims,dtype:t.type,length:a.length,sha:await hash(a),...(full?{values:Array.from(a)}:{})};}
async function run(s,feed,names){let out;try{out=await s.run(feed,names);const o={};for(const n of names)o[n]=await pack(out[n],n!=='last_hidden_state');return o;}finally{for(const t of Object.values(out??{}))t.dispose();for(const t of Object.values(feed))t.dispose();}}
const tokens=(s,f)=>Object.fromEntries(s.inputNames.map(n=>[n,new ort.Tensor('int64',BigInt64Array.from(f.tokens[n],BigInt),[1,f.tokens[n].length])]));
async function replay(r){const result={};for(const [k,d] of Object.entries(spec.ops)){const feed=Object.fromEntries(d.inputs.map(x=>[x,new ort.Tensor('float64',Float64Array.from(r.outputs[x].values),r.outputs[x].shape)]));result[k]=await run(sessions[k],feed,[d.output,d.rounded]);}return result;}
window.runOffline=async()=>{if(navigator.onLine||!trace)throw Error('offline only');const rows=[],baseline=[];for(let i=0;i<fixtures.length;i++){const f=fixtures[i],start=performance.now();if(native[i].id!==f.id)throw Error('id mismatch');const r={id:f.id,outputs:await run(trace,tokens(trace,f),names)};r.own=await replay(r);r.cross=await replay(native[i]);r.ms=performance.now()-start;rows.push(r);baseline.push({id:f.id,sha:(await run(base,tokens(base,f),['last_hidden_state'])).last_hidden_state.sha});}return {rows,baseline};};
window.closeSession=async()=>{await trace.release();await base.release();for(const s of Object.values(sessions))await s.release();};window.fixtureReady=true;
