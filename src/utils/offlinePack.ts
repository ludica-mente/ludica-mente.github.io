export type PackMode='manual'|'wifi'|'any';
export type PackEntry={path:string;title:string;kind:'pdf'|'audio'|'video'|'music';bytes:number;sha256:string;mime:string};
export type PackManifest={version:1;entries:PackEntry[]};
export const MAX_PACK_FILE=64*1024*1024;
export const MODE_KEY='ludicamente.offline.mode';
type Network=EventTarget & {type?:string;saveData?:boolean};
export function networkInfo():Network|undefined{return (navigator as Navigator & {connection?:Network}).connection;}
export function canAutoDownload(mode:PackMode,online:boolean,connection?:Pick<Network,'type'|'saveData'>){
 return online&&!connection?.saveData&&(mode==='any'||(mode==='wifi'&&['wifi','ethernet'].includes(connection?.type||'')));
}
// A manual action in an unidentified network requires explicit Wi-Fi confirmation.
export function canContinueDownload(mode:PackMode,online:boolean,connection:Pick<Network,'type'|'saveData'>|undefined,automatic:boolean,confirmed:boolean){
 if(!online||connection?.saveData)return false;
 if(automatic)return canAutoDownload(mode,online,connection);
 if(mode==='any')return true;
 if(connection?.type==='cellular')return false;
 return ['wifi','ethernet'].includes(connection?.type||'')||(confirmed&&(!connection?.type||connection.type==='unknown'));
}
export function packMode():PackMode{try{const v=localStorage.getItem(MODE_KEY);return v==='manual'||v==='any'?v:'wifi';}catch{return 'wifi';}}
export function setPackMode(mode:PackMode){try{localStorage.setItem(MODE_KEY,mode);}catch{return;}void persistWorkerMode(mode);window.dispatchEvent(new Event('ludi-pack-mode'));}
export async function persistWorkerMode(mode:PackMode){
 try{const cache=await caches.open('ludicamente-network-policy:'+new URL('.',document.baseURI).pathname);await cache.put(new URL('network-policy',document.baseURI),new Response(mode));}catch{}
}
export async function registerBackground(mode:PackMode){
 try{
  if(!('serviceWorker' in navigator))return false;
  const reg=await navigator.serviceWorker.ready as ServiceWorkerRegistration & {periodicSync?:{register:(tag:string,options:{minInterval:number})=>Promise<void>;unregister:(tag:string)=>Promise<void>}};
  if(!reg.periodicSync)return false;
  if(mode==='manual'){await reg.periodicSync.unregister('ludi-offline');return false;}
  const permission=await navigator.permissions.query({name:'periodic-background-sync' as PermissionName});
  if(permission.state!=='granted')return false;
  await reg.periodicSync.register('ludi-offline',{minInterval:12*60*60*1000});return true;
 }catch{return false;}
}
export const packURL=(entry:PackEntry,base:string)=>new URL(entry.path,base).href;
export const packKey=(entry:PackEntry,base:string)=>{const u=new URL(packURL(entry,base));u.searchParams.set('offline-sha256',entry.sha256);return u.href;};
export const packCache=(base:string)=>'ludicamente-offline-pack:v1:'+new URL('.',base).pathname;
export function isPackEntry(value:unknown):value is PackEntry{
 if(!value||typeof value!=='object')return false;
 const r=value as PackEntry;
 const ext=r.kind==='pdf'?/^materiais\/[a-z0-9][a-z0-9-]*\.pdf$/:r.kind==='video'?/^midia\/[a-z0-9][a-z0-9-]*\.(mp4|webm)$/:['audio','music'].includes(r.kind)?/^midia\/[a-z0-9][a-z0-9-]*\.(mp3|ogg|wav)$/:null;
 const m:Record<string,string>={pdf:'application/pdf',mp3:'audio/mpeg',ogg:'audio/ogg',wav:'audio/wav',mp4:'video/mp4',webm:'video/webm'};
 return typeof r.path==='string'&&!!ext?.test(r.path)&&typeof r.title==='string'&&r.title.length>0&&Number.isSafeInteger(r.bytes)&&r.bytes>0&&r.bytes<=MAX_PACK_FILE&&typeof r.sha256==='string'&&/^[a-f0-9]{64}$/.test(r.sha256)&&m[r.path.split('.').pop()||'']===r.mime;
}
export async function loadPack(base=document.baseURI):Promise<PackManifest>{
 const response=await fetch(new URL('offline-pack.json',base),{credentials:'omit',redirect:'error'});
 if(!response.ok)throw Error('manifest');
 const manifest=await response.json() as PackManifest;
 if(manifest.version!==1||!Array.isArray(manifest.entries)||!manifest.entries.every(isPackEntry)||new Set(manifest.entries.map(e=>e.path)).size!==manifest.entries.length)throw Error('manifest');
 return manifest;
}
export async function savedPack(entries:PackEntry[],base=document.baseURI){
 const cache=await caches.open(packCache(base));
 const checks=await Promise.all(entries.map(async e=>!!await cache.match(packKey(e,base))));
 return entries.filter((_,i)=>checks[i]);
}
export async function cachedPackBlob(entry:PackEntry,base=document.baseURI){
 if(!isPackEntry(entry))return null;
 const res=await (await caches.open(packCache(base))).match(packKey(entry,base));return res?res.blob():null;
}
export async function cachedPdf(asset:string){
 try{const manifest=await loadPack();const entry=manifest.entries.find(e=>e.kind==='pdf'&&e.path===asset);return entry?await cachedPackBlob(entry):null;}catch{return null;}
}
export async function downloadEntry(entry:PackEntry,signal:AbortSignal,base=document.baseURI,allowed:()=>boolean=()=>true){
 if(!isPackEntry(entry)||!allowed()||signal.aborted)throw Error('invalid entry or network');
 const url=packURL(entry,base);if(new URL(url).origin!==location.origin)throw Error('origin');
 const cache=await caches.open(packCache(base));const key=packKey(entry,base);
 if(await cache.match(key))return;
 const res=await fetch(url,{signal,credentials:'omit',redirect:'error',cache:'no-store'});
 if(!res.ok||res.status!==200||res.type==='opaque'||!res.body)throw Error('download');
 const reader=res.body.getReader();const chunks:Uint8Array<ArrayBuffer>[]=[];let size=0;
 try{while(true){const {done,value}=await reader.read();if(done)break;if(signal.aborted||!allowed())throw Error('cancelled');size+=value.byteLength;if(size>entry.bytes)throw Error('size');chunks.push(new Uint8Array(value));}}finally{await reader.cancel().catch(()=>{});}
 if(size!==entry.bytes||signal.aborted||!allowed())throw Error('size');
 const bytes=new Uint8Array(size);let offset=0;for(const c of chunks){bytes.set(c,offset);offset+=c.byteLength;}
 const digest=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),b=>b.toString(16).padStart(2,'0')).join('');
 if(digest!==entry.sha256||signal.aborted||!allowed())throw Error('integrity');
 await cache.put(key,new Response(bytes,{headers:{'Content-Type':entry.mime,'Content-Length':String(size)}}));
}
export async function clearPack(base=document.baseURI){await caches.delete(packCache(base));}
export async function removeObsolete(entries:PackEntry[],base=document.baseURI){
 const cache=await caches.open(packCache(base));const valid=new Set(entries.map(e=>packKey(e,base)));
 for(const request of await cache.keys())if(!valid.has(request.url))await cache.delete(request);
}
