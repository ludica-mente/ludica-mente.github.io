// Optional runtime only. One persistent entry per laboratory scope, never precached.
import {WORKER_DIGEST as digest} from './worker-digest.mjs';
const url=new URL('./offline-worker.js',import.meta.url).href;
const name='ludi-lab-runtime-v1:'+new URL('./',import.meta.url).pathname;
const hash=async b=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',b)),x=>x.toString(16).padStart(2,'0')).join('');
async function verify(b){
 if(b.byteLength!==digest.bytes||await hash(b)!==digest.sha256)throw Error('runtime integrity');
 return b;
}
async function bounded(response){
 if(!response.ok||!response.body)throw Error('runtime unavailable');
 const reader=response.body.getReader(),out=new Uint8Array(digest.bytes);
 let offset=0;
 try{
  while(true){
   const {done,value}=await reader.read();if(done)break;
   if(offset+value.length>out.length)throw Error('runtime size');
   out.set(value,offset);offset+=value.length;
  }
  if(offset!==out.length)throw Error('runtime size');
  return await verify(out.buffer);
 }finally{await reader.cancel().catch(()=>{});reader.releaseLock();}
}
export async function readRuntime(){
 const response=await caches.match(url,{cacheName:name});
 if(!response)throw Error('runtime not installed');
 return bounded(response);
}
async function exclusive(fn){
 if(!navigator.locks?.request)throw Error('runtime lock unavailable');
 return navigator.locks.request(name,{ifAvailable:true},lock=>{
  if(!lock)throw Error('runtime busy');return fn();
 });
}
export async function installRuntime({consent=false,networkConfirmed=false,signal}={}){
 if(!consent)throw Error('runtime consent required');
 return exclusive(async()=>{
  if(signal?.aborted)throw Error('cancelled');
  try{await readRuntime();return 'reused';}catch{}
  if(!networkConfirmed||navigator.onLine===false||navigator.connection?.saveData||/^(slow-2g|2g)$/.test(navigator.connection?.effectiveType||''))throw Error('runtime network blocked');
  if(!navigator.storage?.estimate)throw Error('storage estimate unavailable');
  const {quota,usage}=await navigator.storage.estimate();
  if(!Number.isFinite(quota)||!Number.isFinite(usage)||quota-usage<digest.bytes*2)throw Error('insufficient storage');
  const response=await fetch(url,{cache:'no-store',redirect:'error',credentials:'same-origin',signal});
  const bytes=await bounded(response);
  if(signal?.aborted)throw Error('cancelled');
  const cache=await caches.open(name);
  await cache.put(url,new Response(bytes,{headers:{'Content-Type':'text/javascript'}}));
  return 'installed';
 });
}
export async function removeRuntime(){return exclusive(()=>caches.delete(name));}
export async function prepareOfflineShell(){
 if(!navigator.serviceWorker)throw Error('service worker unavailable');
 await navigator.serviceWorker.register('./lab-shell-sw.js',{scope:'./',updateViaCache:'none'});
 await navigator.serviceWorker.ready;
}
