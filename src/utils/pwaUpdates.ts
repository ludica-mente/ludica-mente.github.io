import {canAutoDownload,networkInfo,packMode,persistWorkerMode} from './offlinePack';
import {RESOURCE_LIMITS,cooldown,firstShellPermitted,snapshot} from './resourcePolicy';
export type UpdateState='idle'|'checking'|'downloading'|'ready'|'current'|'paused'|'error';
let state:UpdateState='idle', busy=false, manualUntil=0,lastAutomatic=-Infinity;
let interacted=false,automaticReloading=false;
const route=()=>location.hash.replace(/^#\/?/,'').split('/')[0]||'inicio';
// Preserve drafts, even in non-admin routes. Do not store sensitive input to reload.
// Once there is user interaction, keep the tab until the user chooses to reload.
const reloadSafely=()=>{
 const controller=navigator.serviceWorker.controller;
 if(!controller)return;
 const ready=()=>{if(!automaticReloading&&navigator.serviceWorker.controller===controller&&controller.state==='activated'&&!interacted&&route()==='inicio'&&document.visibilityState==='visible'&&!document.querySelector('[role=dialog]:not([hidden])')){automaticReloading=true;location.reload();}};
 if(controller.state==='activated'){ready();return;}
 // A controllerchange/version response can precede completion of activation.
 // Never start automatic navigation while the successor is still activating.
 const changed=()=>{if(controller.state==='activated'||controller.state==='redundant'){controller.removeEventListener('statechange',changed);ready();}};
 controller.addEventListener('statechange',changed);
 changed();
};
const announceRelease=()=>{const version=currentRelease();if(version)navigator.serviceWorker.controller?.postMessage({type:'LUDI_CLIENT_RELEASE',version});};
export const currentRelease=()=>document.querySelector<HTMLMetaElement>('meta[name="ludi-release"]')?.content||'';
type WorkerStatus={version:string;coreReady:boolean|null};
function controllerVersion(controller:ServiceWorker){return new Promise<WorkerStatus>(resolve=>{const channel=new MessageChannel();const timer=setTimeout(()=>{channel.port1.close();resolve({version:'',coreReady:null});},1200);channel.port1.onmessage=e=>{clearTimeout(timer);channel.port1.close();resolve({version:String(e.data?.version||''),coreReady:typeof e.data?.coreReady==='boolean'?e.data.coreReady:null});};controller.postMessage({type:'LUDI_VERSION_REQUEST'},[channel.port2]);});}
const listeners=new Set<(s:UpdateState)=>void>();
const publish=(s:UpdateState)=>{state=s;listeners.forEach(fn=>fn(s));};
export const updateState=()=>state;
export const subscribeUpdates=(fn:(s:UpdateState)=>void)=>{listeners.add(fn);return()=>{listeners.delete(fn);};};
const installed=()=>matchMedia('(display-mode: standalone)').matches||(navigator as Navigator & {standalone?:boolean}).standalone===true;
const allowed=()=>{const n=networkInfo() as (ReturnType<typeof networkInfo>&{effectiveType?:string});return !['slow-2g','2g'].includes(n?.effectiveType||'')&&(canAutoDownload(packMode(),navigator.onLine,n)||(Date.now()<manualUntil&&navigator.onLine&&n?.type!=='cellular'&&!n?.saveData));};
export async function checkUpdate(manual=false){
 if(!('serviceWorker' in navigator)||!navigator.onLine){publish('paused');return;}
 if(manual&&networkInfo()?.type!=='cellular'&&!networkInfo()?.saveData){
  manualUntil=Date.now()+300000;
  try{const cache=await caches.open('ludicamente-network-policy:'+new URL('.',document.baseURI).pathname);await cache.put(new URL('manual-update',document.baseURI),new Response(String(manualUntil)));}catch{}
 }
 if(!allowed()&&manual){publish('paused');return;}
 if(busy)return;if(!manual&&(!cooldown(lastAutomatic,RESOURCE_LIMITS.updateCooldownMs)||document.visibilityState!=='visible'))return;if(!manual)lastAutomatic=Date.now();busy=true;
 try{
  const r=await navigator.serviceWorker.getRegistration();if(!r){publish('error');return;}
  publish('checking');await persistWorkerMode(packMode());if(!r.waiting)await r.update();
  if(r.waiting){publish('ready');if(allowed())r.waiting.postMessage({type:'LUDI_ACTIVATE_UPDATE'});}
  else if(!r.installing){
    if(allowed()&&r.active&&(manual||installed())){
      const channel=new MessageChannel();
      const result=await new Promise<string>(resolve=>{const timer=setTimeout(()=>{channel.port1.close();resolve('error');},60000);channel.port1.onmessage=e=>{clearTimeout(timer);channel.port1.close();resolve(String(e.data?.status||'current'));};r.active!.postMessage({type:'LUDI_COMPLETE_OFFLINE_UPDATE'},[channel.port2]);});
      if(result==='updated'){publish('ready');reloadSafely();}else publish(result==='error'?'error':result==='paused'?'paused':'current');
    }else if(r.active){const status=await controllerVersion(r.active);publish(status.coreReady===false?'paused':status.version&&status.version!==currentRelease()?'ready':'current');}else publish('current');
  }
 }catch{publish('error');}finally{busy=false;}
}
export function setupUpdates(){
 let previous=navigator.serviceWorker.controller;
 for(const event of ['input','change','submit','pointerdown','keydown'])document.addEventListener(event,()=>{interacted=true;},{capture:true,once:true});
 announceRelease();
 navigator.serviceWorker.addEventListener('controllerchange',()=>{const next=navigator.serviceWorker.controller;announceRelease();if(previous&&next&&next!==previous){void controllerVersion(next).then(({version,coreReady})=>{if(navigator.serviceWorker.controller!==next)return;if(version&&version===currentRelease()){publish(coreReady===false?'paused':'current');return;}publish('ready');reloadSafely();});}previous=next;});
 const attach=(r:ServiceWorkerRegistration)=>{
  const activate=()=>{if(r.waiting){publish('ready');if(allowed())r.waiting.postMessage({type:'LUDI_ACTIVATE_UPDATE'});}};
  const watch=()=>{const w=r.installing;if(!w)return;publish('downloading');w.addEventListener('statechange',()=>{if(w.state==='installed')activate();if(w.state==='redundant')publish('paused');});};
  r.addEventListener('updatefound',watch);watch();activate();
  const auto=()=>{if(document.visibilityState==='visible'&&navigator.onLine)void checkUpdate();};
  window.addEventListener('online',auto);window.addEventListener('appinstalled',auto);document.addEventListener('visibilitychange',auto);networkInfo()?.addEventListener('change',auto);window.addEventListener('focus',auto);window.addEventListener('ludi-pack-mode',auto);window.setInterval(auto,RESOURCE_LIMITS.updateCooldownMs);
  auto();
 };
 let starting=false,attached=false;
 const start=()=>{if(starting||attached)return;starting=true;void navigator.serviceWorker.getRegistration().then(async r=>{if(!r&&!firstShellPermitted(snapshot())){publish('paused');return;}return r||navigator.serviceWorker.register(new URL('./sw.js',document.baseURI),{updateViaCache:'none'});}).then(r=>{if(r&&!attached){attached=true;attach(r);}}).catch(()=>publish('error')).finally(()=>{starting=false;});};
 window.addEventListener('online',start);document.addEventListener('visibilitychange',start);networkInfo()?.addEventListener('change',start);
 if(document.readyState==='complete')start();else window.addEventListener('load',start,{once:true});
}
