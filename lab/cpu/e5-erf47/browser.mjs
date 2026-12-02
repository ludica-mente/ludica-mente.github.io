import * as ort from './ort.wasm.min.mjs';
const manifest=await(await fetch('./manifest.json')).json();
async function hash(b){return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',b)),x=>x.toString(16).padStart(2,'0')).join('');}
async function verified(n){const i=manifest[n];if(!i)throw Error('unlisted');const b=await(await fetch('./'+n,{cache:'no-store'})).arrayBuffer();if(b.byteLength!==i.bytes||await hash(b)!==i.sha256)throw Error('integrity '+n);return b;}
let trace,plain,fixtures,names;
window.stage=async(level)=>{
 const wasm=await verified('ort-wasm-simd-threaded.wasm');ort.env.wasm.numThreads=1;ort.env.wasm.proxy=false;ort.env.wasm.wasmPaths=new URL('./',location.href).href;ort.env.wasm.wasmBinary=new Uint8Array(wasm);
 const read=async n=>JSON.parse(new TextDecoder().decode(await verified(n)));
 const spec=await read('spec47.json');fixtures=await read('probes.json');const v=spec.variants.find(x=>x.name===level);if(!v)throw Error('level');
 names=[...Object.values(spec.ops).flatMap(d=>[d.input,d.output]),'last_hidden_state'];
 const load=async n=>ort.InferenceSession.create(new Uint8Array(await verified(n)),{executionProviders:['wasm'],graphOptimizationLevel:'disabled'});
 trace=await load(v.file);plain=await load(v.plain);return {level,cases:fixtures.length,outputs:names.length,version:ort.env.versions.web};
};
function encode(a){const b=new Uint8Array(a.buffer,a.byteOffset,a.byteLength);let s='';for(let i=0;i<b.length;i+=8192)s+=String.fromCharCode(...b.subarray(i,i+8192));return btoa(s);}
async function pack(t,full){const a=t.data;if(!(a instanceof Float32Array)||!a.every(Number.isFinite))throw Error('tensor');return {shape:t.dims,length:a.length,sha:await hash(a),...(full?{b64:encode(a)}:{})};}
async function run(s,f,ns,full){const feed=Object.fromEntries(s.inputNames.map(n=>[n,new ort.Tensor('int64',BigInt64Array.from(f.tokens[n],BigInt),[1,f.tokens[n].length])]));let out;try{out=await s.run(feed,ns);const r={};for(const n of ns)r[n]=await pack(out[n],full&&n==='last_hidden_state');return r;}finally{for(const t of Object.values(out??{}))t.dispose();for(const t of Object.values(feed))t.dispose();}}
window.runOffline=async()=>{if(navigator.onLine||!trace)throw Error('offline');const rows=[],control=[];for(const f of fixtures){const t=performance.now();rows.push({id:f.id,outputs:await run(trace,f,names,true),ms:performance.now()-t});control.push({id:f.id,sha:(await run(plain,f,['last_hidden_state'],false)).last_hidden_state.sha});}return {rows,plain:control};};
window.closeSession=async()=>{await trace.release();await plain.release();};window.fixtureReady=true;
