// Non-waiting exclusive lifetime lease. Shared lock name with installation and removal.
// Browser releases Web Locks when worker/realm dies. Never hold while waiting for user consent.
export async function acquireNativeLease(locks=globalThis.navigator?.locks){
 if(!locks?.request)throw Error('exclusive lock unavailable');
 let releaseHold,granted=false;
 let notify;
 const ready=new Promise(resolve=>{notify=resolve;});
 const hold=new Promise(resolve=>{releaseHold=resolve;});
 const task=Promise.resolve().then(()=>locks.request('ludi-lab-single-install',{mode:'exclusive',ifAvailable:true},async lock=>{
  if(!lock){notify(false);return;}
  granted=true;notify(true);await hold;
 })).catch(()=>notify(false));
 if(!await ready){releaseHold();await task;return null;}
 let released=false;
 return {release:async()=>{if(!released){released=true;releaseHold();}await task;},get active(){return granted&&!released;}};
}
