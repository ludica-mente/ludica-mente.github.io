import {Wllama} from './vendor/index.js';
import spec from './manifest.mjs';
const cacheName='ludi-cpu-model-'+spec.sha256, lockName='ludi-cpu-persistence-v1';
const key=i=>new URL('./__model/'+i,location.href).href;
const sha=async b=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',b)),x=>x.toString(16).padStart(2,'0')).join('');
const lock=job=>{if(!navigator.locks)throw Error('Web Locks required');return navigator.locks.request(lockName,job);};
async function verifiedModel(){
 if(!(await caches.has(cacheName)))throw Error('model absent');
 const cache=await caches.open(cacheName);
 const marker=await cache.match(key('ready'));
 if(!marker||await marker.text()!==spec.sha256)throw Error('model not ready');
 const parts=[];
 for(const [i,part] of spec.chunks.entries()){
  const response=await cache.match(key(i));
  if(!response)throw Error('missing chunk');
  const bytes=await response.arrayBuffer();
  if(bytes.byteLength!==part.bytes||await sha(bytes)!==part.sha256)throw Error('chunk integrity');
  parts.push(new Blob([bytes]));
 }
 const model=new Blob(parts);
 if(model.size!==spec.bytes)throw Error('model length');
 return model;
}
window.installModel=consent=>lock(async()=>{
 if(consent!==true)throw Error('explicit consent required');
 if(location.hostname!=='127.0.0.1'&&location.hostname!=='localhost')throw Error('loopback staging fixture only');
 // navigator.onLine may be false with only loopback; SW fetch/hash checks prove reachability.
 if(await caches.has(cacheName))throw Error('remove existing installation first');
 const file=document.querySelector('#model').files[0];
 if(!file||file.size!==spec.bytes)throw Error('model length');
 const {quota,usage}=await navigator.storage.estimate();
 if(!Number.isFinite(quota)||!Number.isFinite(usage)||quota-usage<spec.bytes*2)throw Error('insufficient estimated quota');
 const cache=await caches.open(cacheName);
 try{
  let offset=0;
  for(const [i,part] of spec.chunks.entries()){
   const bytes=await file.slice(offset,offset+part.bytes).arrayBuffer();
   if(await sha(bytes)!==part.sha256)throw Error('chunk integrity');
   await cache.put(key(i),new Response(bytes));
   offset+=part.bytes;
  }
  if(offset!==spec.bytes)throw Error('model length');
  const reg=await navigator.serviceWorker.register('./sw.js',{scope:'./'});
  await new Promise((resolve,reject)=>{const timer=setTimeout(()=>reject(Error("SW activation timeout")),20000);navigator.serviceWorker.ready.then(v=>{clearTimeout(timer);resolve(v)},e=>{clearTimeout(timer);reject(e)});});
  if(!navigator.serviceWorker.controller)await new Promise((resolve,reject)=>{
   const timeout=setTimeout(()=>reject(Error('SW controller timeout')),10000);
   navigator.serviceWorker.addEventListener('controllerchange',()=>{clearTimeout(timeout);resolve();},{once:true});
   if(navigator.serviceWorker.controller){clearTimeout(timeout);resolve();}
  });
  if(!reg.active)throw Error('shell not active');
  await cache.put(key('ready'),new Response(spec.sha256));
  return {bytes:offset,chunks:spec.chunks.length};
 }catch(e){await caches.delete(cacheName);throw e;}
 finally{document.querySelector('#model').value='';}
});
window.runOffline=()=>lock(async()=>{
 if(navigator.onLine)throw Error('offline fixture required');
 const model=await verifiedModel();
 const response=await fetch('./vendor/single-thread/wllama.wasm');
 if(!response.ok)throw Error('runtime missing');
 const bytes=await response.arrayBuffer();
 if(await sha(bytes)!==spec.runtimeSha256)throw Error('runtime integrity');
 const runtime=URL.createObjectURL(new Blob([bytes],{type:'application/wasm'}));
 let engine;
 try{
  const start=performance.now();
  engine=new Wllama({'single-thread/wllama.wasm':runtime},{allowOffline:true});
  await engine.loadModel([model],{n_threads:1,n_ctx:512,n_batch:128,flash_attn:false});
  const loadMs=performance.now()-start;
  if(engine.isMultithread())throw Error('unexpected multithread');
  const t=performance.now();
  const output=await engine.createChatCompletion([{role:'user',content:'Escolha 1 ou 2. Tema: leitura. 1: livros. 2: futebol.'}],{nPredict:8,sampling:{temp:0},useCache:false});
  if(!output.trim())throw Error('empty generation');
  return {loadMs,inferenceMs:performance.now()-t,output,qualityPassed:output.trim()==='1',modelBytes:model.size,runtimeBytes:bytes.byteLength};
 }finally{try{await engine?.exit();}finally{URL.revokeObjectURL(runtime);}}
});
window.removeModel=()=>lock(()=>caches.delete(cacheName));
// Only test fixture: corruption is injected by the harness, never a production UI.
window.fixtureInfo={cacheName,chunk0:key(0),chunkCount:spec.chunks.length};
window.fixtureReady=true;
