// Trusted same-origin frame, not a boundary against hostile same-origin scripts.
// All worker code comes from an explicitly supplied, release-pinned bundle. No fetch in frame.
import {WORKER_DIGEST} from './worker-digest.mjs';
import {createOfflineController} from './offline-controller.mjs';
let controller=null,port=null,blobUrl=null,closed=false;
const stop=()=>{controller?.close();controller=null;if(blobUrl)URL.revokeObjectURL(blobUrl);blobUrl=null;port?.close();port=null;closed=true;};
addEventListener('pagehide',stop,{once:true});
const hash=async b=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',b)),x=>x.toString(16).padStart(2,'0')).join('');
async function connect(event){
 if(closed||port||event.source!==parent||event.origin!==location.origin||event.data?.type!=='ludi-lab-connect'||event.ports.length!==1)return;
 port=event.ports[0];removeEventListener('message',connect);
 try{
  const b=event.data.bundle;
  if(!(b instanceof ArrayBuffer)||b.byteLength!==WORKER_DIGEST.bytes||await hash(b)!==WORKER_DIGEST.sha256)throw Error('worker digest mismatch');
  if(closed)return;
  blobUrl=URL.createObjectURL(new Blob([b],{type:'text/javascript'}));
  controller=createOfflineController({createWorker:()=>new Worker(blobUrl)});
  let busy=false;
  port.onmessage=async({data:m})=>{
   if(!m||typeof m.id!=='string'||m.id.length>80)return;
   if(m.action==='close'){port?.postMessage({id:m.id,status:'closed'});stop();return;}
   if(m.action==='stop'){controller?.stop();port?.postMessage({id:m.id,status:'stopped'});return;}
   if(busy||closed||document.visibilityState!=='visible'){port?.postMessage({id:m.id,status:'blocked'});return;}
   busy=true;
   try{
    let result={status:'unsupported'};
    if(m.action==='inspect-runtime')result=await controller.inspectRuntime();
    else if(m.action==='load'&&typeof m.modelId==='string'&&m.modelId.length<=80)result=await controller.load(m.modelId);
    // No selection messages until host editorial authorization and corpus validation are integrated.
    port?.postMessage({id:m.id,status:result.status});
   }catch{controller?.stop();port?.postMessage({id:m.id,status:'failed'});}
   finally{busy=false;}
  };
  port.postMessage({status:'ready'});
 }catch{port?.postMessage({status:'invalid-bundle'});stop();}
}
addEventListener('message',connect);
