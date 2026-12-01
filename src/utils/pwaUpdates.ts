import {canAutoDownload,networkInfo,packMode,persistWorkerMode} from './offlinePack';
import {RESOURCE_LIMITS,cooldown,firstShellPermitted,snapshot} from './resourcePolicy';
export type UpdateState='idle'|'checking'|'downloading'|'ready'|'current'|'paused'|'error';
let state:UpdateState='idle', busy=false, manualUntil=0,lastAutomatic=-Infinity;
const listeners=new Set<(s:UpdateState)=>void>();
const publish=(s:UpdateState)=>{state=s;listeners.forEach(fn=>fn(s));};
export const updateState=()=>state;
export const subscribeUpdates=(fn:(s:UpdateState)=>void)=>{listeners.add(fn);return()=>{listeners.delete(fn);};};
const installed=()=>matchMedia('(display-mode: standalone)').matches||(navigator as Navigator & {standalone?:boolean}).standalone===true;
const allowed=()=>canAutoDownload(packMode(),navigator.onLine,networkInfo())||(Date.now()<manualUntil&&navigator.onLine&&networkInfo()?.type!=='cellular'&&!networkInfo()?.saveData);
export async function checkUpdate(manual=false){
 if(!('serviceWorker' in navigator)||!navigator.onLine){publish('paused');return;}
 if(manual&&networkInfo()?.type!=='cellular'&&!networkInfo()?.saveData){
  manualUntil=Date.now()+300000;
  try{const cache=await caches.open('ludicamente-network-policy:'+new URL('.',document.baseURI).pathname);await cache.put(new URL('manual-update',document.baseURI),new Response(String(manualUntil)));}catch{}
 }
 if(!allowed()){publish('paused');return;}
 if(busy)return;if(!manual&&(!cooldown(lastAutomatic,RESOURCE_LIMITS.updateCooldownMs)||document.visibilityState!=='visible'))return;if(!manual)lastAutomatic=Date.now();busy=true;
 try{
  const r=await navigator.serviceWorker.getRegistration();if(!r){publish('error');return;}
  publish('checking');await persistWorkerMode(packMode());if(!r.waiting)await r.update();
  if(r.waiting){publish('ready');if(allowed())r.waiting.postMessage({type:'LUDI_ACTIVATE_UPDATE'});}
  else if(!r.installing)publish('current');
 }catch{publish('error');}finally{busy=false;}
}
export function setupUpdates(){
 let previous=navigator.serviceWorker.controller;
 navigator.serviceWorker.addEventListener('controllerchange',()=>{if(previous&&navigator.serviceWorker.controller!==previous){publish('ready');location.reload();}previous=navigator.serviceWorker.controller;});
 const attach=(r:ServiceWorkerRegistration)=>{
  const activate=()=>{if(r.waiting){publish('ready');if((installed()||Date.now()<manualUntil)&&allowed())r.waiting.postMessage({type:'LUDI_ACTIVATE_UPDATE'});}};
  const watch=()=>{const w=r.installing;if(!w)return;publish('downloading');w.addEventListener('statechange',()=>{if(w.state==='installed')activate();if(w.state==='redundant')publish('paused');});};
  r.addEventListener('updatefound',watch);watch();activate();
  const auto=()=>{if(installed()&&document.visibilityState==='visible'){if(canAutoDownload(packMode(),navigator.onLine,networkInfo()))void checkUpdate();else if(!r.waiting&&!r.installing)publish('paused');}};
  window.addEventListener('online',auto);window.addEventListener('appinstalled',auto);document.addEventListener('visibilitychange',auto);networkInfo()?.addEventListener('change',auto);window.addEventListener('focus',auto);window.addEventListener('ludi-pack-mode',auto);
  auto();
 };
 let starting=false,attached=false;
 const start=()=>{if(starting||attached)return;starting=true;void navigator.serviceWorker.getRegistration().then(async r=>{if(!r&&!firstShellPermitted(snapshot())){publish('paused');return;}return r||navigator.serviceWorker.register(new URL('./sw.js',document.baseURI));}).then(r=>{if(r&&!attached){attached=true;attach(r);}}).catch(()=>publish('error')).finally(()=>{starting=false;});};
 window.addEventListener('online',start);document.addEventListener('visibilitychange',start);networkInfo()?.addEventListener('change',start);
 if(document.readyState==='complete')start();else window.addEventListener('load',start,{once:true});
}
