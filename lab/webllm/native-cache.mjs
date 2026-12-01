// LAB only: cache layout checked against WebLLM 0.2.89/TVM runtime, not a stable public contract.
// Dedicated virtual URL namespace; never clear entire WebLLM caches or other app data.
import {manifestCheck,sha256} from './installer.mjs';
export const nativeBase=m=>'https://ludi-model.invalid/'+m.id+'/resolve/'+m.revision+'/';
const markerCache='ludi-lab-model-markers-v1';
export function nativeScope(name){
 if(name==='mlc-chat-config.json')return 'webllm/config';
 if(name.endsWith('.wasm'))return 'webllm/wasm';
 if(name==='tensor-cache.json'||/^params_shard_\d+\.bin$/.test(name)||['tokenizer.json','tokenizer.model','tokenizer_config.json','added_tokens.json','special_tokens_map.json','vocab.json','merges.txt'].includes(name))return 'webllm/model';
 throw Error('unsupported native cache asset');
}
export function nativePackageStorage(manifest,origin){
 manifestCheck(manifest,origin);
 if(!globalThis.caches||!globalThis.navigator?.locks||!globalThis.isSecureContext)throw Error('safe storage unavailable');
 const base=nativeBase(manifest),marker=base+'__complete__';
 const lookup=new Map(manifest.files.map(f=>[f.name,nativeScope(f.name)]));
 const cacheFor=async name=>{const scope=lookup.get(name);if(!scope)throw Error('unknown asset');return caches.open(scope);};
 const clear=async()=>{
  await (await caches.open(markerCache)).delete(marker);
  for(const name of lookup.keys())await (await cacheFor(name)).delete(base+name);
 };
 const ready=async()=>{
  const r=await (await caches.open(markerCache)).match(marker);
  if(!r||await r.text()!==manifest.revision)return false;
  for(const name of lookup.keys())if(!await (await cacheFor(name)).match(base+name))return false;
  return true;
 };
 const store={clear,ready,complete:async()=>{
  for(const name of lookup.keys())if(!await (await cacheFor(name)).match(base+name))throw Error('incomplete native cache');
  await (await caches.open(markerCache)).put(marker,new Response(manifest.revision));
 },put:async(name,bytes)=>{await (await cacheFor(name)).put(base+name,new Response(bytes,{headers:{'content-type':'application/octet-stream'}}));},read:async name=>{const r=await (await cacheFor(name)).match(base+name);return r?new Uint8Array(await r.arrayBuffer()):null;}};
 return {store,lock:fn=>navigator.locks.request('ludi-lab-single-install',{mode:'exclusive'},fn),storage:async()=>{const e=await navigator.storage.estimate();return typeof e.quota==='number'&&typeof e.usage==='number'?Math.max(0,e.quota-e.usage):NaN;}};
}
// Sequential validation; no duplicate persistent copy. A future runtime must retain the same exclusive lease while loading.
// Full rehash adds CPU and disk reads; measure before release.
export async function verifyNativePackage({manifest,origin,store,signal}){
 manifestCheck(manifest,origin);
 if(!await store.ready())throw Error('incomplete native cache');
 // One readiness scan, then one sequential read/hash per file (avoid quadratic scans).
 for(const f of manifest.files){
  if(signal?.aborted)throw Error('cancelled');
  const bytes=await store.read(f.name);
  if(!(bytes instanceof Uint8Array)||bytes.length!==f.bytes||await sha256(bytes)!==f.sha256)throw Error('cached integrity mismatch');
 }
 if(signal?.aborted)throw Error('cancelled');
 return true;
}
