// LAB ONLY. No real model is allowlisted. No production import, download or execution.
// The trusted manifest must be a release-controlled constant, never input from a visitor or remote JSON.
const MiB=1024*1024;
export const LIMITS=Object.freeze({file:64*MiB,total:1200*MiB,count:256,headroom:128*MiB,stallMs:30000});
const validHash=s=>typeof s==='string'&&/^[a-f0-9]{64}$/.test(s);
const validName=s=>typeof s==='string'&&/^[a-zA-Z0-9][a-zA-Z0-9_.-]{0,119}$/.test(s)&&!s.includes('..');
export function manifestCheck(m,origin){
 if(!m||m.approved!==true||!validName(m.id)||!validHash(m.revision)||!Array.isArray(m.files)||!m.files.length||m.files.length>LIMITS.count)throw Error('unapproved manifest');
 const names=new Set();let total=0;
 for(const f of m.files){
  if(!validName(f.name)||names.has(f.name)||!validHash(f.sha256)||!Number.isSafeInteger(f.bytes)||f.bytes<1||f.bytes>LIMITS.file)throw Error('invalid file');
  const u=new URL(f.url);if(u.origin!==origin||u.protocol!=='https:'||u.username||u.password||u.search||u.hash)throw Error('untrusted origin');
  names.add(f.name);total+=f.bytes;
 }
 if(total>LIMITS.total||m.totalBytes!==total)throw Error('package budget');
 return total;
}
export const networkOK=s=>s?.online===true&&s?.visible===true&&s?.saveData===false&&['wifi','ethernet'].includes(s.type)&&!['slow-2g','2g','3g'].includes(s.effectiveType);
export async function sha256(bytes){return [...new Uint8Array(await crypto.subtle.digest('SHA-256',bytes))].map(x=>x.toString(16).padStart(2,'0')).join('');}
async function verifiedResponse(response,file,signal,guard,onProgress){
 if(response.status!==200||!response.body)throw Error('download HTTP');
 const length=response.headers.get('content-length');if(length!==null&&Number(length)!==file.bytes)throw Error('length mismatch');
 const out=new Uint8Array(file.bytes);let offset=0;
 const reader=response.body.getReader();const abort=()=>{void reader.cancel().catch(()=>{});};signal.addEventListener('abort',abort,{once:true});
 try{
  while(true){guard();const {value,done}=await reader.read();guard();if(done)break;if(!value||offset+value.byteLength>file.bytes)throw Error('oversize');out.set(value,offset);offset+=value.byteLength;onProgress(offset);}
  if(offset!==file.bytes||await sha256(out)!==file.sha256)throw Error('integrity mismatch');
  guard();return out;
 }finally{signal.removeEventListener('abort',abort);await reader.cancel().catch(()=>{});}
}
// All files are staged under a separate package namespace. No completion marker until all checks pass.
// lock() MUST be cross-tab exclusive. store has read/put/clear/complete/ready methods scoped to the manifest.
export async function installPackage({manifest,origin,confirmed,state,storage,store,lock,fetcher=fetch,signal,progress=()=>{}}){
 const total=manifestCheck(manifest,origin);
 if(confirmed!==true||!networkOK(state())||signal?.aborted)throw Error('installation not permitted');
 return lock(async()=>{
  if(!networkOK(state())||signal?.aborted)throw Error('installation not permitted');
  if(await store.ready())return {status:'already-installed',bytes:total};
  const free=await storage();if(!Number.isFinite(free)||free<total+LIMITS.headroom)throw Error('insufficient storage');
  const ctrl=new AbortController();const abort=()=>ctrl.abort();signal?.addEventListener('abort',abort,{once:true});
  if(signal?.aborted)ctrl.abort();
  let timer;const arm=()=>{clearTimeout(timer);timer=setTimeout(abort,LIMITS.stallMs);};
  const guard=()=>{if(ctrl.signal.aborted||!networkOK(state())){ctrl.abort();throw Error('cancelled');}};
  let done=0;
  try{
   guard();await store.clear();guard();arm();
   for(const file of manifest.files){
    guard();arm();
    const response=await fetcher(file.url,{signal:ctrl.signal,credentials:'omit',redirect:'error',cache:'no-store',referrerPolicy:'no-referrer'});
    const bytes=await verifiedResponse(response,file,ctrl.signal,guard,n=>{arm();progress({done:done+n,total,file:file.name});});
    guard();await store.put(file.name,bytes);done+=file.bytes;guard();
   }
   await store.complete();guard();return {status:'installed',bytes:done};
  }catch(err){await store.clear();throw err;}finally{clearTimeout(timer);signal?.removeEventListener('abort',abort);}
 });
}
// Read offline only. Never fetch missing assets. Verify each before handing it to an eventual runtime.
export async function readVerified({manifest,origin,store,name}){
 manifestCheck(manifest,origin);if(!await store.ready())throw Error('package incomplete');
 const file=manifest.files.find(x=>x.name===name);if(!file)throw Error('unknown file');
 const bytes=await store.read(name);
 if(!(bytes instanceof Uint8Array)||bytes.length!==file.bytes||await sha256(bytes)!==file.sha256)throw Error('cached integrity mismatch');
 return bytes;
}
export async function removePackage({store,lock}){await lock(()=>store.clear());}
// Browser adapter, not connected to the WebLLM cache. Keys are local virtual URLs; no requests are made.
export function browserPackageStorage(manifest,origin){
 manifestCheck(manifest,origin);
 if(!globalThis.caches||!globalThis.navigator?.locks||!globalThis.isSecureContext)throw Error('safe storage unavailable');
 const cacheName='ludi-lab-model:'+manifest.id+':'+manifest.revision;
 const key=name=>new URL('/__ludi_lab_model__/'+manifest.id+'/'+manifest.revision+'/'+name,location.origin).href;
 const open=()=>caches.open(cacheName);
 return {lock:fn=>navigator.locks.request('ludi-lab-single-install',{mode:'exclusive'},fn),
  storage:async()=>{const e=await navigator.storage.estimate();return typeof e.quota==='number'&&typeof e.usage==='number'?Math.max(0,e.quota-e.usage):NaN;},
  store:{clear:()=>caches.delete(cacheName),ready:async()=>!!await (await open()).match(key('_complete')),complete:async()=>{await (await open()).put(key('_complete'),new Response(manifest.revision));},put:async(name,bytes)=>{await (await open()).put(key(name),new Response(bytes));},read:async name=>{const r=await (await open()).match(key(name));return r?new Uint8Array(await r.arrayBuffer()):null;}}};
}
