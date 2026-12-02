import * as ort from './ort.wasm.min.mjs';
const manifest=await (await fetch('./manifest.json')).json();
async function verified(name){
 const info=manifest[name];if(!info)throw Error('unlisted');
 const b=await (await fetch('./'+name,{cache:'no-store'})).arrayBuffer();
 const sha=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',b)),x=>x.toString(16).padStart(2,'0')).join('');
 if(b.byteLength!==info.bytes||sha!==info.sha256)throw Error('integrity '+name);return b;
}
let trace,operators=[],fixtures,frozen,spec;
window.stage=async()=>{
 const wasm=await verified('ort-wasm-simd-threaded.wasm');ort.env.wasm.numThreads=1;ort.env.wasm.proxy=false;ort.env.wasm.wasmPaths=new URL('./',location.href).href;ort.env.wasm.wasmBinary=new Uint8Array(wasm);
 const read=async n=>JSON.parse(new TextDecoder().decode(await verified(n)));
 fixtures=await read('inputs30.json');frozen=await read('native-intermediates.json');spec=await read('ops30.json');
 const options={executionProviders:['wasm'],graphOptimizationLevel:'disabled'};
 const load=async n=>ort.InferenceSession.create(new Uint8Array(await verified(n)),options);
 trace=await load('norm30.onnx');for(const s of spec.ops)operators.push(await load(s.file));
 return {cases:fixtures.length,version:ort.env.versions.web};
};
function pack(t){if(t.type!=='float32'||t.data.length>128*384||!t.data.every(Number.isFinite))throw Error('tensor bounds');return {shape:t.dims,dtype:t.type,values:Array.from(t.data)};}
function operand(x){if(x.dtype!=='float32')throw Error('dtype');return new ort.Tensor('float32',Float32Array.from(x.values),x.shape);}
async function run(s,feed,outs){let out;try{out=await s.run(feed,outs);return Object.fromEntries(outs.map(k=>[k,pack(out[k])]));}finally{for(const t of Object.values(out??{}))t.dispose();for(const t of Object.values(feed))t.dispose();}}
async function replay(r){
 const data={[spec.boundary]:r.input,...Object.fromEntries(spec.ops.map(s=>[s.output,r.trace[s.key]]))},result={};
 for(let i=0;i<spec.ops.length;i++){const s=spec.ops[i];const out=await run(operators[i],Object.fromEntries(s.inputs.map(k=>[k,operand(data[k])])),[s.output]);result[s.key]=out[s.output];}
 return result;
}
window.runOffline=async()=>{
 if(navigator.onLine||!trace)throw Error('offline only');const rows=[];
 for(const f of fixtures){
  const start=performance.now(),out=await run(trace,{[spec.boundary]:operand(f.input)},spec.ops.map(s=>s.output));
  const row={...f,trace:Object.fromEntries(spec.ops.map(s=>[s.key,out[s.output]]))};
  const prior=frozen.find(r=>r.id===f.id);if(!prior)throw Error('missing frozen');
  rows.push({...row,own:await replay(row),onNative:await replay(prior),ms:performance.now()-start});
 }return {rows};
};
window.closeSession=async()=>{await trace.release();for(const s of operators)await s.release();};window.fixtureReady=true;
