// VERSION and FILES are injected by build-pwa.mjs after Vite finishes.
const root = new URL(self.registration.scope);
const prefix = `ludicamente-pwa:${root.pathname}:`;
const cacheName = prefix + VERSION;
const shell = new URL('index.html', root).href;
const allowed = new Set(FILES.map(file => new URL(file, root).href));
const policyCache='ludicamente-network-policy:'+root.pathname;
const mediaCache='ludicamente-offline-pack:v1:'+root.pathname;
const migrationKey=new URL('shell-network-first-migration',root);
const isFingerprint = url => /\/assets\/[^/]+-[\w-]{6,}\.(?:js|css|webp|png|svg|woff2?|jpg|jpeg|mp3|ogg|wav)$/.test(new URL(url).pathname);
const completionKey=new URL('__ludi-core-complete__',root).href;
const stagingKey=new URL('__ludi-core-staging__',root).href;
const clientVersions=new Map();
const fixedPaths=FILES.filter(file=>!isFingerprint(new URL(file,root)));
function validGenerationPaths(paths){return Array.isArray(paths)&&paths.length>0&&paths.length<=256&&paths.includes('index.html')&&paths.every(file=>typeof file==='string'&&!file.includes('..')&&new URL(file,root).href.startsWith(root.href));}
async function generationComplete(name){
 if(!(await caches.keys()).includes(name))return false;
 const cache=await caches.open(name), response=await cache.match(shell);
 if(!response)return false;
 const marker=await cache.match(completionKey);
 if(marker){try{const record=await marker.json();if(record.version!==name.slice(prefix.length)||!validGenerationPaths(record.files)||(name===cacheName&&JSON.stringify(record.files)!==JSON.stringify(FILES)))return false;for(const file of record.files)if(!await cache.match(new URL(file,root)))return false;return true;}catch{return false;}}
 // Legacy caches have no completion marker. Never promote a new unmarked cache.
 // Keep a conservative fallback only if the older shell and its entry assets exist.
 if(name===cacheName||await cache.match(stagingKey))return false;
 try{const html=await response.text();const refs=[...html.matchAll(/(?:src|href)=["']([^"']+)["']/g)].map(x=>new URL(x[1],root));const assets=refs.filter(x=>x.href.startsWith(root.href)&&isFingerprint(x));if(!assets.some(x=>x.pathname.endsWith('.js'))||!assets.some(x=>x.pathname.endsWith('.css')))return false;for(const url of [...fixedPaths.map(x=>new URL(x,root)),...assets])if(!await cache.match(url))return false;return true;}catch{return false;}
}
async function coreComplete(){return generationComplete(cacheName);}
async function selectedGeneration(clientId){
 const names=(await caches.keys()).filter(n=>n.startsWith(prefix)).reverse();
 const pinned=clientVersions.get(clientId);
 if(pinned&&names.includes(prefix+pinned)&&await generationComplete(prefix+pinned))return prefix+pinned;
 if(await coreComplete())return cacheName;
 for(const name of names)if(name!==cacheName&&await generationComplete(name))return name;
}
async function cachedCore(input,clientId){
 const generation=await selectedGeneration(clientId);
 if(generation){const local=await caches.match(input,{cacheName:generation});if(local)return local;}
 // Fingerprinted assets are immutable by pathname and can safely serve older clients.
 // Fixed URLs never fall back to a different generation.
 const url=typeof input==='string'?input:input.url||input.href;
 if(isFingerprint(url))for(const name of (await caches.keys()).reverse())if(name!==generation&&name.startsWith(prefix)&&await generationComplete(name)){const saved=await caches.match(input,{cacheName:name});if(saved)return saved;}
}
async function responseMatches(response,url){
 const file=new URL(url).href.slice(root.href.length), expected=FILE_DIGESTS[file];
 if(!expected||response?.status!==200||!self.crypto?.subtle&&!crypto?.subtle)return false;
 const data=await response.clone().arrayBuffer();if(data.byteLength!==expected.bytes)return false;
 const digest=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',data)),b=>b.toString(16).padStart(2,'0')).join('');
 return digest===expected.sha256;
}
async function updateAllowed(){
 const policy=await caches.open(policyCache);
 const mode=await policy.match(new URL('network-policy',root)).then(r=>r?.text());
 const confirmedUntil=Number(await policy.match(new URL('manual-update',root)).then(r=>r?.text())||0);
 const conn=self.navigator.connection;
 return self.navigator.onLine!==false&&!conn?.saveData&&!['slow-2g','2g'].includes(conn?.effectiveType||'')&&(mode==='any'||(mode==='wifi'&&['wifi','ethernet'].includes(conn?.type))||(Date.now()<confirmedUntil&&conn?.type!=='cellular'));
}

let filling;
async function fillCore(previous,gated,shellAllowed){
 if(filling)return filling;
 filling=(async()=>{
    if(await coreComplete())return;
    await caches.delete(cacheName);
    const cache = await caches.open(cacheName);
    await cache.put(stagingKey,new Response(VERSION));
    const abort=new AbortController();
    const changed=()=>{void (gated?updateAllowed():Promise.resolve(shellAllowed())).then(ok=>{if(!ok)abort.abort();});};
    self.navigator.connection?.addEventListener('change',changed);
    try{
      for(const url of [...allowed].filter(u=>u!==shell).concat(shell)){
        if(gated?!await updateAllowed():!shellAllowed())throw Error('Awaiting permitted network');
        // Reuse immutable Vite fingerprinted assets only; fixed paths must revalidate.
        let reused=false;
        if(/\/assets\/[^/]+-[\w-]{6,}\.(?:js|css|webp|png|svg|woff2?|jpg|jpeg|mp3|ogg|wav)$/.test(new URL(url).pathname)){
          for(const name of previous){const old=await (await caches.open(name)).match(url);if(old?.status===200&&await responseMatches(old,url)){await cache.put(url,old);reused=true;break;}}
        }
        if(reused)continue;
        const response=await fetch(url,{cache:'no-store',credentials:'omit',redirect:'error',signal:abort.signal});
        if(!response.ok||!await responseMatches(response,url))throw Error('Incomplete or mismatched core');
        if(url===shell&&!(await response.clone().text()).includes('name="ludi-release" content="'+VERSION+'"'))throw Error('Release still propagating');
        await cache.put(url,response);
      }
      await cache.put(completionKey,new Response(JSON.stringify({version:VERSION,files:FILES})));
    }catch(error){await caches.delete(cacheName);throw error;}
    finally{self.navigator.connection?.removeEventListener('change',changed);}
 })();
 try{return await filling;}finally{filling=undefined;}
}
async function pruneOldCore(){
 if(!await coreComplete())return;
 const names=(await caches.keys()).filter(n=>n.startsWith(prefix)).reverse(), windows=await self.clients.matchAll({type:'window',includeUncontrolled:true});
 // No deletion while the release of any open client is unknown. Keep current,
 // its previous complete generation, and every version still held by a tab.
 if(windows.some(client=>!clientVersions.has(client.id)))return;
 const keep=new Set([cacheName,...windows.map(client=>prefix+clientVersions.get(client.id))]);
 for(const name of names.slice(names.indexOf(cacheName)+1))if(await generationComplete(name)){keep.add(name);break;}
 // Never remove a newer generation or an in-progress installation owned by
 // another worker. Only older complete generations are eligible for pruning.
 const older=names.slice(names.indexOf(cacheName)+1);
 for(const name of older)if(!keep.has(name)&&await generationComplete(name))await caches.delete(name);
}
self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const previous=(await caches.keys()).filter(n=>n.startsWith(prefix)&&n!==cacheName);
    const existing=previous.length>0;
    // The worker can update independently from the offline bundle.
    // Bulk offline downloads still require the user's network policy.
    const hasPolicy=!!await (await caches.open(policyCache)).match(new URL('network-policy',root));
    const gated=existing&&hasPolicy;
    const migrate=existing&&!await (await caches.open(policyCache)).match(migrationKey);
    const shellAllowed=()=>self.navigator.onLine!==false&&!self.navigator.connection?.saveData&&self.navigator.connection?.type!=='cellular'&&!['slow-2g','2g'].includes(self.navigator.connection?.effectiveType||'');
    if (gated && !await updateAllowed()) {
      // Move browsers off the cache-first worker without downloading a new
      // offline bundle on a network the user has not authorized. Keep the
      // last usable offline shell and its assets until a complete update.
      if (!await cachedCore(shell)) throw Error('Awaiting permitted network');
      await self.skipWaiting();
      return;
    }
    if (!gated && !shellAllowed()) throw Error('Awaiting permitted network');
    await fillCore(previous,gated,shellAllowed);
    if(migrate)await self.skipWaiting();
  })());
});
self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    await pruneOldCore();
    const policy=await caches.open(policyCache);
    if(!await policy.match(new URL('network-policy',root)))await policy.put(new URL('network-policy',root),new Response('wifi'));
    await policy.put(migrationKey,new Response('v1'));
    await self.clients.claim();
  })());
});
self.addEventListener('fetch', event => {
  const request = event.request;
  const url = new URL(request.url);
  if (request.method !== 'GET' || url.origin !== root.origin || url.search || request.headers.has('authorization') || request.headers.has('range')) return;
  if (request.mode === 'navigate' && (url.pathname === root.pathname || url.href === shell)) {
    event.respondWith((async () => {
      // A normal visit or refresh must revalidate the public HTML. Keep the
      // previous complete offline release intact until the new worker installs.
      // Navigation creates a new document, so select a complete offline
      // generation independently of the old document's subresource pin.
      const offlineShell = () => cachedCore(shell);
      if (self.navigator.onLine === false) return await offlineShell() || Response.error();
      const stop = new AbortController();
      const timeout = setTimeout(() => stop.abort(), 10000);
      try {
        const response = await fetch(request, {cache:'no-store',signal:stop.signal});
        if (response.ok || response.status < 500) return response;
        return await offlineShell() || response;
      } catch {
        return await offlineShell() || Response.error();
      } finally {
        clearTimeout(timeout);
      }
    })());
    return;
  }
  if (!allowed.has(url.href) && !(url.pathname.startsWith(new URL('assets/',root).pathname) && isFingerprint(url.href))) return;
  event.respondWith((async () => {
    if(isFingerprint(url.href))return await cachedCore(request,event.clientId) || fetch(request);
    // Fixed filenames may change between releases. Never prefer an old online copy.
    if(self.navigator.onLine!==false){try{const fresh=await fetch(request,{cache:'no-store'});if(fresh.ok)return fresh;}catch{}}
    return await cachedCore(request,event.clientId) || Response.error();
  })());
});

// Activation is requested explicitly by the user; the entire core is already cached.
self.addEventListener('message', event => {
 if(event.data?.type==='LUDI_CLIENT_RELEASE'&&event.source?.id&&typeof event.data.version==='string'&&/^[a-z0-9-]{1,64}$/.test(event.data.version)){clientVersions.set(event.source.id,event.data.version);event.waitUntil(pruneOldCore());}
 if(event.data?.type==='LUDI_VERSION_REQUEST')event.waitUntil((async()=>event.ports[0]?.postMessage({version:VERSION,coreReady:await coreComplete()}))());
 if(event.data?.type==='LUDI_ACTIVATE_UPDATE')event.waitUntil((async()=>{if(await updateAllowed())await self.skipWaiting();})());
 if(event.data?.type==='LUDI_COMPLETE_OFFLINE_UPDATE')event.waitUntil((async()=>{
   const port=event.ports[0];
   try{
    if(!await updateAllowed()){port?.postMessage({status:'paused'});return;}
    if(!await coreComplete()){
      const previous=(await caches.keys()).filter(n=>n.startsWith(prefix)&&n!==cacheName);
      await fillCore(previous,true,()=>true);await pruneOldCore();port?.postMessage({status:'updated'});
    }else port?.postMessage({status:'current'});
   }catch{port?.postMessage({status:'error'});}
 })());
});

async function backgroundAllowed(){
 const mode=await (await caches.open(policyCache)).match(new URL('network-policy',root)).then(r=>r?.text());
 const conn=self.navigator.connection;
 return self.navigator.onLine!==false&&!conn?.saveData&&!['slow-2g','2g','3g'].includes(conn?.effectiveType||'')&&(mode==='any'||(mode==='wifi'&&['wifi','ethernet'].includes(conn?.type)));
}
async function syncPack(){
 if(!await backgroundAllowed())return;
 if(!await coreComplete())return;
 const manifest=await (await caches.open(cacheName)).match(new URL('offline-pack.json',root)).then(r=>r?.json());
 if(manifest?.version!==1||!Array.isArray(manifest.entries))return;
 const cache=await caches.open(mediaCache);
 for(const entry of manifest.entries){
  if(!await backgroundAllowed())return;
  if(!/^(materiais\/[a-z0-9][a-z0-9-]*\.pdf|midia\/[a-z0-9][a-z0-9-]*\.(mp3|ogg|wav|mp4|webm))$/.test(entry.path)||!Number.isSafeInteger(entry.bytes)||entry.bytes<1||entry.bytes>64*1024*1024||!/^[a-f0-9]{64}$/.test(entry.sha256))continue;
  const url=new URL(entry.path,root);const key=new URL(url);key.searchParams.set('offline-sha256',entry.sha256);
  if(await cache.match(key))continue;
  const abort=new AbortController();const changed=()=>{void backgroundAllowed().then(ok=>{if(!ok)abort.abort();});};
  self.navigator.connection?.addEventListener('change',changed);
  try{
   const res=await fetch(url,{signal:abort.signal,credentials:'omit',redirect:'error',cache:'no-store'});
   if(res.status!==200||!res.body)continue;
   const reader=res.body.getReader();let size=0;const chunks=[];
   try{while(true){const {done,value}=await reader.read();if(done)break;if(!await backgroundAllowed())throw Error('network');size+=value.byteLength;if(size>entry.bytes)throw Error('size');chunks.push(value);}}finally{await reader.cancel().catch(()=>{});}
   if(size!==entry.bytes||!await backgroundAllowed())continue;
   const bytes=new Uint8Array(size);let offset=0;for(const c of chunks){bytes.set(c,offset);offset+=c.length;}
   const sha=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),b=>b.toString(16).padStart(2,'0')).join('');
   if(sha===entry.sha256&&await backgroundAllowed())await cache.put(key,new Response(bytes,{headers:{'Content-Type':entry.mime,'Content-Length':String(size)}}));
  }catch{}finally{self.navigator.connection?.removeEventListener('change',changed);}
  return;
 }
}
self.addEventListener('periodicsync',event=>{if(event.tag==='ludi-offline')event.waitUntil(syncPack());});
