// Lab-only host: explicit staging of the optional runtime. No automatic loads or weights.
import {WORKER_DIGEST} from './worker-digest.mjs';
import {readRuntime,installRuntime,removeRuntime,prepareOfflineShell} from './runtime-store.mjs';
window.installOptionalRuntime=async options=>{const result=await installRuntime(options);await prepareOfflineShell();return result;};
window.removeOptionalRuntime=removeRuntime;
const hash=async b=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',b)),x=>x.toString(16).padStart(2,'0')).join('');
let active=false;
window.openIsolatedFixture=async({corrupt=false,persisted=false}={})=>{
 if(active)throw Error('fixture busy');active=true;
 let frame,port,timer;const cleanup=()=>{clearTimeout(timer);port?.close();frame?.remove();active=false;};
 try{
  let b;
  if(persisted)b=await readRuntime();
  else{const r=await fetch('./offline-worker.js',{cache:'no-store',redirect:'error',credentials:'same-origin'});
   if(!r.ok)throw Error('bundle unavailable');b=await r.arrayBuffer();}
  if(b.byteLength!==WORKER_DIGEST.bytes||await hash(b)!==WORKER_DIGEST.sha256)throw Error('bundle digest');
  if(corrupt)new Uint8Array(b)[0]^=1;
  frame=document.createElement('iframe');frame.title='Ludi Local experimental';frame.src='./isolated-frame.html';document.body.append(frame);
  await new Promise((resolve,reject)=>{timer=setTimeout(()=>reject(Error('frame timeout')),8000);frame.onload=()=>{clearTimeout(timer);resolve();};frame.onerror=()=>reject(Error('frame unavailable'));});
  const ch=new MessageChannel();port=ch.port1;
  let seq=0,pending=null;
  const wait=(id,timeout)=>new Promise((resolve,reject)=>{
   pending={id,resolve,reject};timer=setTimeout(()=>{pending=null;cleanup();reject(Error('fixture timeout'));},timeout);
  });
  port.onmessage=({data:m})=>{if(!pending||m.id!==pending.id)return;clearTimeout(timer);const p=pending;pending=null;p.resolve(m);};
  const ready=wait(undefined,8000);
  frame.contentWindow.postMessage({type:'ludi-lab-connect',bundle:b},location.origin,[ch.port2,b]);
  const result=await ready;
  if(result.status!=='ready'){cleanup();return {status:result.status};}
  const send=async(action,payload={})=>{
   if(!active||pending)throw Error('fixture unavailable');
   const id=String(++seq),reply=wait(id,20000);port.postMessage({id,action,...payload});return reply;
  };
  return {status:'ready',send,close:async()=>{try{return await send('close');}finally{cleanup();}}};
 }catch(e){cleanup();throw e;}
};
