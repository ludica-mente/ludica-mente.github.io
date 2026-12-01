// Laboratory controller. Cancellation terminates the worker.
let worker=null,seq=0,pending=null,closed=false,startedResolve=null,late=0,readyReject=null,readyTimer=null;
function dispose(reason){
 closed=true;
 clearTimeout(readyTimer);if(readyReject){const reject=readyReject;readyReject=null;reject(Error(reason));}
 if(worker){worker.terminate();worker=null;}
 if(pending){const p=pending;pending=null;clearTimeout(p.timer);p.reject(Error(reason));}
}
async function create(){
 if(worker||closed)throw Error('already started or closed');
 worker=new Worker('./worker.mjs',{type:'module'});
 return await new Promise((resolve,reject)=>{
 readyReject=reject;readyTimer=setTimeout(()=>dispose('worker-ready-timeout'),15000);
 worker.onmessage=({data:m})=>{
  if(m?.ready===true&&readyReject){clearTimeout(readyTimer);readyReject=null;resolve();return;}
  if(m?.phase){console.log('WORKER_PHASE '+m.phase);return;}
  if(!pending||m.id!==pending.id){late++;return;}
  if(m.started){startedResolve?.();return;}
  const p=pending;pending=null;clearTimeout(p.timer);
  if(m.error)p.reject(Error(m.error));else p.resolve(m.value);
 };
 worker.onerror=e=>{console.error('WORKER_ERROR '+(e.message||'unknown'));dispose('worker-error');};
 worker.onmessageerror=()=>dispose('message-error');
 });
}
function command(op,timeout=120000){
 if(!worker||closed)return Promise.reject(Error('closed'));
 if(pending)return Promise.reject(Error('busy'));
 return new Promise((resolve,reject)=>{
  const id=++seq,timer=setTimeout(()=>dispose('timeout'),timeout);
  pending={id,resolve,reject,timer};worker.postMessage({id,op});
 });
}
window.stage=async()=>{await create();return await command('stage');};
window.runOffline=async()=>{if(navigator.onLine)throw Error('offline only');return await command('run');};
window.cancelTests=async()=>{
 const begin=performance.now();let n=0;
 const check=(ok)=>{if(!ok)throw Error('controller assertion '+n);n++;};
 const started=new Promise(resolve=>{startedResolve=resolve;});
 let settled=0;
 const run=command('run').then(()=>{settled++;return 'unexpected-success';},e=>{settled++;return e.message;});
 check(await command('run').catch(e=>e.message)==='busy');
 await Promise.race([started,new Promise((_,reject)=>setTimeout(()=>reject(Error('start timeout')),5000))]);
 dispose('cancelled');check(await run==='cancelled');
 check(await command('run').catch(e=>e.message)==='closed');
 await new Promise(resolve=>setTimeout(resolve,300));
 check(settled===1);check(late===0);check(!worker&&!pending&&closed);
 return {assertions:n,terminated:true,started:true,lateMessages:late,settled,ms:performance.now()-begin};
};
window.closeSession=()=>dispose('closed');
window.addEventListener('pagehide',()=>dispose('pagehide'),{once:true});
window.fixtureReady=true;

import {decide,execute} from './policy.mjs';
let starts=0,libraryCalls=0;
const stageOriginal=window.stage,runOriginal=window.runOffline;
const hints=()=>({visible:document.visibilityState==='visible',secure:isSecureContext,wasm:typeof WebAssembly==='object',worker:typeof Worker==='function',memory:typeof navigator.deviceMemory==='number'?navigator.deviceMemory:null,threads:navigator.hardwareConcurrency,online:navigator.onLine});
window.deviceHints=hints;
window.runAdaptive=async(profile,options)=>{
 // Lab simulates memory and installation status only; actual browser APIs and offline status still required.
 const d={...hints(),memory:profile.memory,installed:profile.installed};
 const result=await execute(d,options,async()=>{starts++;try{const load=await stageOriginal(),result=await runOriginal();return {load,result};}catch(e){dispose('engine-failed');throw e;}},async()=>{libraryCalls++;return {localLibrary:true};});
 return {...result,starts,libraryCalls};
};
