import * as ort from './ort.wasm.min.mjs';
const manifest=await (await fetch('./manifest.json')).json();
async function verified(name){
 const info=manifest[name];if(!info)throw Error('unlisted');
 const b=await (await fetch('./'+name,{cache:'no-store'})).arrayBuffer();
 const sha=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',b)),x=>x.toString(16).padStart(2,'0')).join('');
 if(b.byteLength!==info.bytes||sha!==info.sha256)throw Error('integrity '+name);return b;
}
let trace,kernel,fixtures,frozen,names;
window.stage=async()=>{
 const wasm=await verified('ort-wasm-simd-threaded.wasm');ort.env.wasm.numThreads=1;ort.env.wasm.proxy=false;ort.env.wasm.wasmPaths=new URL('./',location.href).href;ort.env.wasm.wasmBinary=new Uint8Array(wasm);
 const read=async n=>JSON.parse(new TextDecoder().decode(await verified(n)));
 fixtures=await read('probes.json');frozen=await read('native-operands.json');names=(await read('kernel-spec.json')).names;
 const options={executionProviders:['wasm'],graphOptimizationLevel:'disabled'};
 trace=await ort.InferenceSession.create(new Uint8Array(await verified('trace.onnx')),options);
 kernel=await ort.InferenceSession.create(new Uint8Array(await verified('kernel.onnx')),options);
 return {cases:fixtures.length,version:ort.env.versions.web};
};
function pack(t){
 const dtype=t.type==='float32'?'float32':t.type;
 if(t.data.length>128*384||!t.data.every(Number.isFinite))throw Error('tensor bounds');
 return {shape:t.dims,dtype,values:Array.from(t.data)};
}
function operand(x){if(x.dtype!=='uint8')throw Error('dtype');return new ort.Tensor('uint8',Uint8Array.from(x.values),x.shape);}
async function replay(r){
 const feed={[names.a]:operand(r.a),[names.az]:operand(r.az)};let out;
 try{out=await kernel.run(feed,[names.y]);return pack(out[names.y]);}
 finally{for(const t of Object.values(out??{}))t.dispose();for(const t of Object.values(feed))t.dispose();}
}
window.runOffline=async()=>{
 if(navigator.onLine||!trace||!kernel)throw Error('offline only');
 const rows=[];
 for(const f of fixtures){
  const start=performance.now(),n=f.tokens.input_ids.length,feed={};
  for(const key of trace.inputNames)feed[key]=new ort.Tensor('int64',BigInt64Array.from(f.tokens[key],BigInt),[1,n]);
  let out,row;
  const keys=['source','a','scale','az','y'];
  try{out=await trace.run(feed,keys.map(k=>names[k]));row={id:f.id,...Object.fromEntries(keys.map(k=>[k,pack(out[names[k]])]))};}
  finally{for(const t of Object.values(out??{}))t.dispose();for(const t of Object.values(feed))t.dispose();}
  const native=frozen.find(r=>r.id===f.id);if(!native)throw Error('missing frozen');
  rows.push({...row,kernel:await replay(row),kernelOnNative:await replay(native),ms:performance.now()-start});
 }
 return {rows};
};
window.closeSession=async()=>{await trace.release();await kernel.release();};
window.fixtureReady=true;
