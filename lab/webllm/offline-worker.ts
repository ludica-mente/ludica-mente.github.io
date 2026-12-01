// Experimental worker. Not published on Pages. No approved package exists yet.
import {APPROVED_MODELS} from './approved-models.mjs';
import {browserPackageStorage} from './installer.mjs';
import {offlineBridge,boundedSelection,selectionIndex} from './offline-bridge.mjs';
import type {MLCEngine} from '@mlc-ai/web-llm';
const worker=self as unknown as {onmessage:((e:MessageEvent)=>void)|null;postMessage:(v:unknown)=>void};
let engine:MLCEngine|null=null,busy=false,loaded=false;
let last=-Infinity;
const reply=(id:unknown,status:string,index?:number|null)=>worker.postMessage({id,status,...(index===undefined?{}:{index})});
// Disable network even before importing runtime. A future approved package may replace this only with verified local reads.
globalThis.fetch=async()=>{throw Error('offline network blocked');};
worker.onmessage=async({data:m})=>{
 if(!m||typeof m.id!=='string'||m.id.length>80)return;
 if(busy){reply(m.id,'busy');return;}
 busy=true;
 try{
  if(m.action==='load'){
   if(loaded){reply(m.id,'already-loaded');return;}
   const model=(APPROVED_MODELS as readonly any[]).find(x=>x.manifest.id===m.modelId);
   if(!model){reply(m.id,'unapproved');return;}
   const {store}=browserPackageStorage(model.manifest,model.origin);
   if(!await store.ready()){reply(m.id,'incomplete');return;}
   const bridge=offlineBridge({manifest:model.manifest,origin:model.origin,store});
   globalThis.fetch=bridge.fetchLocal as typeof fetch;
   const {MLCEngine}=await import('@mlc-ai/web-llm');
   // The native runtime cache may duplicate or bypass this storage layer; until verified, registry stays empty.
   engine=new MLCEngine({appConfig:{cacheBackend:'cache',model_list:[{model_id:model.manifest.id,model:bridge.base,model_lib:bridge.base+model.wasmName,overrides:{context_window_size:1024,sliding_window_size:-1},integrity:model.integrity}]},logLevel:'ERROR'});
   await engine.reload(model.manifest.id);loaded=true;reply(m.id,'loaded');return;
  }
  if(m.action==='select'){
   if(!loaded||!engine){reply(m.id,'not-loaded');return;}
   if(Date.now()-last<15000){reply(m.id,'cooldown');return;}
   const request=boundedSelection(m.topic,m.docs);last=Date.now();
   const result=await engine.chat.completions.create(request as any);
   reply(m.id,'selection',selectionIndex(result.choices[0]?.message?.content,m.docs.length));return;
  }
  if(m.action==='unload'){await engine?.unload();engine=null;loaded=false;globalThis.fetch=async()=>{throw Error('offline network blocked');};reply(m.id,'unloaded');return;}
  reply(m.id,'unsupported');
 }catch{try{await engine?.unload();}catch{}engine=null;loaded=false;globalThis.fetch=async()=>{throw Error('offline network blocked');};reply(m.id,'failed');}
 finally{busy=false;}
};
