import {heavyDownloadPermitted,localPermitted,type ResourceSnapshot} from './resourcePolicy';
// Pinned inventory evidence only, not a package manifest. The complete runtime/WASM size and licenses
// are not yet approved. Never use these numbers as a verified total download size.
export const LOCAL_MODEL_CANDIDATES=Object.freeze([
 {id:'gemma3-1b',name:'Gemma 3 1B',knownBytes:601862582,vramMB:711.07,revision:'0f6103ed635931ff91a95db543365f0a77cbfb7d'},
 {id:'qwen3-06b',name:'Qwen3 0.6B',knownBytes:351384770,vramMB:1403.34,revision:'8c14ce481d4c692769976ad52afea453a102df19'},
 {id:'qwen3-17b',name:'Qwen3 1.7B',knownBytes:984018961,vramMB:2036.66,revision:'80b3abcec6c3b3f5355dc0cc99cc4fb578f192bc'}
]);
export type DeviceEvidence={gpu:'available'|'unavailable'|'unknown';freeBytes:number|null};
export function assessModelDownload(s:ResourceSnapshot,device:DeviceEvidence,knownBytes:number){
 const reasons:string[]=[];
 if(!heavyDownloadPermitted(s))reasons.push('network');
 if(!localPermitted(s))reasons.push('device');
 if(device.gpu!=='available')reasons.push('gpu');
 // Conservative planning only: leave room for staging and cache, never claim total install fits.
 if(device.freeBytes===null||device.freeBytes<knownBytes*2+128*1024*1024)reasons.push('storage');
 reasons.push('unapproved');
 return {allowed:false as const,reasons};
}
export async function inspectDevice():Promise<DeviceEvidence>{
 const n=navigator as Navigator&{gpu?:{requestAdapter:()=>Promise<unknown|null>}};
 let gpu:DeviceEvidence['gpu']='unknown',freeBytes:number|null=null;
 // Capability probe only; never request a GPU device, compile shaders, fetch or start inference.
 if(!n.gpu)gpu='unavailable';
 else try{const result=await Promise.race([n.gpu.requestAdapter(),new Promise<undefined>(r=>setTimeout(r,2000))]);gpu=result===undefined?'unknown':result?'available':'unavailable';}catch{gpu='unavailable';}
 try{const estimate=await Promise.race([n.storage.estimate(),new Promise<undefined>(r=>setTimeout(r,1000))]);if(estimate&&typeof estimate.quota==='number'&&typeof estimate.usage==='number'&&Number.isFinite(estimate.quota)&&Number.isFinite(estimate.usage))freeBytes=Math.max(0,estimate.quota-estimate.usage);}catch{}
 return {gpu,freeBytes};
}
