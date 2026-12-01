// Resource gates apply to the website and installed PWA equally.
// No battery fingerprinting, background inference or unrequested heavy downloads.
export type ResourceSnapshot={online:boolean;visible:boolean;saveData?:boolean;type?:string;effectiveType?:string;memory?:number};
type Net=EventTarget&{saveData?:boolean;type?:string;effectiveType?:string};
export function snapshot():ResourceSnapshot{
 const n=navigator as Navigator&{connection?:Net;deviceMemory?:number};
 return {online:n.onLine,visible:document.visibilityState==='visible',saveData:n.connection?.saveData,type:n.connection?.type,effectiveType:n.connection?.effectiveType,memory:n.deviceMemory};
}
export const RESOURCE_LIMITS=Object.freeze({localTimeoutMs:8000,localCooldownMs:15000,remoteCooldownMs:60000,voiceTimeoutMs:20000,voiceCheckTimeoutMs:5000,updateCooldownMs:900000});
export function remotePermitted(s:ResourceSnapshot,allowOtherNetwork=false){
 return s.online&&s.visible&&!s.saveData&&!['slow-2g','2g'].includes(s.effectiveType||'')&&(['wifi','ethernet'].includes(s.type||'')||allowOtherNetwork);
}
export function localPermitted(s:ResourceSnapshot){return s.visible&&!(typeof s.memory==='number'&&s.memory<=2);}
export function heavyDownloadPermitted(s:ResourceSnapshot){return s.online&&s.visible&&!s.saveData&&['wifi','ethernet'].includes(s.type||'')&&!['slow-2g','2g','3g'].includes(s.effectiveType||'');}
export function firstShellPermitted(s:ResourceSnapshot){return s.online&&s.visible&&!s.saveData&&s.type!=='cellular'&&!['slow-2g','2g'].includes(s.effectiveType||'');}
export function watchResources(fn:(event?:Event)=>void){const n=(navigator as Navigator&{connection?:Net}).connection;const events=['online','offline','pagehide'] as const;events.forEach(e=>window.addEventListener(e,fn));document.addEventListener('visibilitychange',fn);n?.addEventListener('change',fn);return()=>{events.forEach(e=>window.removeEventListener(e,fn));document.removeEventListener('visibilitychange',fn);n?.removeEventListener('change',fn);};}
export function cooldown(last:number,interval:number,now=Date.now()){return now-last>=interval;}
