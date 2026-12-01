// Host terminates the worker on timeout, visibility loss or close. No automatic retries.
export function createOfflineController({createWorker,visible=()=>document.visibilityState==='visible',events=document,now=()=>Date.now()}){
 let worker=null,pending=null,loaded=false,last=-Infinity,idle=null,sequence=0,closed=false;
 const stop=()=>{clearTimeout(idle);idle=null;const p=pending;pending=null;if(p){clearTimeout(p.timer);p.resolve({status:'cancelled'});}worker?.terminate();worker=null;loaded=false;};
 const visibility=()=>{if(!visible())stop();};events.addEventListener('visibilitychange',visibility);globalThis.addEventListener?.('pagehide',stop);
 const scheduleIdle=()=>{clearTimeout(idle);if(loaded)idle=setTimeout(stop,30000);};
 const send=(action,payload,timeout)=>new Promise(resolve=>{
  if(closed||!visible()||pending){resolve({status:'blocked'});return;}
  clearTimeout(idle);
  if(!worker){try{worker=createWorker();}catch{resolve({status:'worker-unavailable'});return;}}
  const id=String(++sequence),current=worker;
  const timer=setTimeout(stop,timeout);
  pending={id,timer,resolve};
  current.onmessage=({data})=>{
   if(worker!==current||pending?.id!==id||data?.id!==id)return;
   clearTimeout(timer);pending=null;
   if(action==='load')loaded=data.status==='loaded'||data.status==='already-loaded';
   if(!loaded||data.status==='failed'){stop();}else scheduleIdle();
   resolve(data);
  };
  current.onerror=()=>stop();
  try{current.postMessage({id,action,...payload});}catch{stop();}
 });
 return {
  inspectRuntime:()=>send('inspect-runtime',{},15000),
  load:modelId=>send('load',{modelId},60000),
  select:async(topic,docs)=>{if(!loaded||!visible()||now()-last<15000||pending)return {status:'blocked'};last=now();return send('select',{topic,docs},8000);},
  stop,
  close:()=>{closed=true;stop();events.removeEventListener('visibilitychange',visibility);globalThis.removeEventListener?.('pagehide',stop);}
 };
}
