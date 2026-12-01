// On-device capability assessment; never uploads hardware data or loads model weights.
export type NativeState='available'|'downloadable'|'downloading'|'unavailable'|'unknown';
export type GPUState='untested'|'adapter'|'unavailable'|'unknown';
export type DeviceAI={memory:number|null;threads:number|null;wasm:boolean;worker:boolean;secure:boolean;gpu:GPUState;native:NativeState;storageBytes:number|null};
type BrowserHints={deviceMemory?:number;hardwareConcurrency?:number;gpu?:{requestAdapter:(options?:{powerPreference:'low-power'})=>Promise<unknown>};storage?:{estimate:()=>Promise<{quota?:number;usage?:number}>}};
type Model={availability:()=>Promise<string>};
const boundedNumber=(n:unknown)=>typeof n==='number'&&Number.isFinite(n)&&n>0?n:null;
export function basicDeviceAI():DeviceAI{
 const n=navigator as unknown as BrowserHints;
 return {memory:boundedNumber(n.deviceMemory),threads:boundedNumber(n.hardwareConcurrency),wasm:typeof WebAssembly==='object',worker:typeof Worker==='function',secure:globalThis.isSecureContext===true,gpu:n.gpu?'untested':'unavailable',native:'unknown',storageBytes:null};
}
const timeout=<T>(job:()=>Promise<T>,fallback:T,ms=2500):Promise<T>=>new Promise(resolve=>{
 const timer=setTimeout(()=>resolve(fallback),ms);
 Promise.resolve().then(job).then(v=>{clearTimeout(timer);resolve(v)},()=>{clearTimeout(timer);resolve(fallback)});
});
export async function inspectDeviceAI(base=basicDeviceAI()):Promise<DeviceAI>{
 const n=navigator as unknown as BrowserHints;
 const model=(globalThis as unknown as {LanguageModel?:Model}).LanguageModel;
 if(document.visibilityState!=='visible')return base;
 const [native,gpu,storageBytes]=await Promise.all([
  model?timeout<NativeState>(async()=>{const s=await model.availability();return ['available','downloadable','downloading','unavailable'].includes(s)?s as NativeState:'unknown'},'unknown'):Promise.resolve<NativeState>('unavailable'),
  n.gpu&&base.secure?timeout<GPUState>(async()=>await n.gpu!.requestAdapter({powerPreference:'low-power'})?'adapter':'unavailable','unknown'):Promise.resolve<GPUState>('unavailable'),
  n.storage?timeout<number|null>(async()=>{const {quota,usage}=await n.storage!.estimate();return typeof quota==='number'&&typeof usage==='number'&&Number.isFinite(quota)&&Number.isFinite(usage)?Math.max(0,quota-usage):null},null):Promise.resolve(null)
 ]);
 return {...base,native,gpu,storageBytes};
}
export function classifyDeviceAI(d:DeviceAI){
 const low=d.memory!==null&&d.memory<=2;
 const nativeReady=d.secure&&!low&&d.native==='available';
 const cpuCandidate=d.secure&&d.wasm&&d.worker;
 const gpuCandidate=cpuCandidate&&d.gpu==='adapter'&&!low;
 // Availability of APIs alone is not a benchmark, model approval or promise of inference.
 return {low,nativeReady,cpuCandidate,gpuCandidate,recommended:nativeReady?'native':'library'} as const;
}
