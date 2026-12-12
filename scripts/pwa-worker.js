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
async function cachedCore(input) {
 const local=await caches.match(input,{cacheName});
 if(local)return local;
 for(const name of (await caches.keys()).reverse()){
   if(name===cacheName||!name.startsWith(prefix))continue;
   const saved=await caches.match(input,{cacheName:name});
   if(saved)return saved;
 }
}
async function updateAllowed(){
 const policy=await caches.open(policyCache);
 const mode=await policy.match(new URL('network-policy',root)).then(r=>r?.text());
 const confirmedUntil=Number(await policy.match(new URL('manual-update',root)).then(r=>r?.text())||0);
 const conn=self.navigator.connection;
 return self.navigator.onLine!==false&&!conn?.saveData&&!['slow-2g','2g'].includes(conn?.effectiveType||'')&&(mode==='any'||(mode==='wifi'&&['wifi','ethernet'].includes(conn?.type))||(Date.now()<confirmedUntil&&conn?.type!=='cellular'));
}

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const previous=(await caches.keys()).filter(n=>n.startsWith(prefix)&&n!==cacheName);
    const existing=previous.length>0;
    // Older installed versions did not store a network policy. Allow their one-time migration;
    // subsequent updates must honor the stored policy, including unknown connection types.
    const hasPolicy=!!await (await caches.open(policyCache)).match(new URL('network-policy',root));
    const gated=existing&&hasPolicy;
    const migrate=existing&&!await (await caches.open(policyCache)).match(migrationKey);
    const shellAllowed=()=>self.navigator.onLine!==false&&!self.navigator.connection?.saveData&&self.navigator.connection?.type!=='cellular'&&!['slow-2g','2g'].includes(self.navigator.connection?.effectiveType||'');
    if (gated && !await updateAllowed()) {
      // Move browsers off the cache-first worker without downloading a new
      // offline bundle on a network the user has not authorized. Keep the
      // last usable offline shell and its assets until a complete update.
      if (!migrate || !await cachedCore(shell)) throw Error('Awaiting permitted network');
      await self.skipWaiting();
      return;
    }
    if (!gated && !shellAllowed()) throw Error('Awaiting permitted network');
    const cache = await caches.open(cacheName);
    const abort=new AbortController();
    const changed=()=>{void (gated?updateAllowed():Promise.resolve(shellAllowed())).then(ok=>{if(!ok)abort.abort();});};
    self.navigator.connection?.addEventListener('change',changed);
    try{
      for(const url of allowed){
        if(gated?!await updateAllowed():!shellAllowed())throw Error('Awaiting permitted network');
        // Reuse immutable Vite fingerprinted assets only; fixed paths must revalidate.
        let reused=false;
        if(/\/assets\/[^/]+-[\w-]{6,}\.(?:js|css|webp|png|svg|woff2?|jpg|jpeg|mp3|ogg|wav)$/.test(new URL(url).pathname)){
          for(const name of previous){const old=await (await caches.open(name)).match(url);if(old?.status===200){await cache.put(url,old);reused=true;break;}}
        }
        if(reused)continue;
        const response=await fetch(url,{cache:'no-cache',credentials:'omit',redirect:'error',signal:abort.signal});
        if(!response.ok||response.status!==200)throw Error('Incomplete core');
        await cache.put(url,response);
      }
    }catch(error){await caches.delete(cacheName);throw error;}
    finally{self.navigator.connection?.removeEventListener('change',changed);}
    if(migrate)await self.skipWaiting();
  })());
});
self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    if (await caches.has(cacheName)) {
      for (const name of await caches.keys()) {
        if (name.startsWith(prefix) && name !== cacheName) await caches.delete(name);
      }
    }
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
      const offlineShell = () => cachedCore(shell);
      if (self.navigator.onLine === false) return await offlineShell() || Response.error();
      const stop = new AbortController();
      const timeout = setTimeout(() => stop.abort(), 4000);
      try {
        const response = await fetch(request, {cache:'no-cache',signal:stop.signal});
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
  event.respondWith((async () => cachedCore(request).then(response => response || fetch(request)))());
});

// Activation is requested explicitly by the user; the entire core is already cached.
self.addEventListener('message', event => {if(event.data?.type==='LUDI_ACTIVATE_UPDATE')event.waitUntil((async()=>{if(await updateAllowed())await self.skipWaiting();})());});

async function backgroundAllowed(){
 const mode=await (await caches.open(policyCache)).match(new URL('network-policy',root)).then(r=>r?.text());
 const conn=self.navigator.connection;
 return self.navigator.onLine!==false&&!conn?.saveData&&!['slow-2g','2g','3g'].includes(conn?.effectiveType||'')&&(mode==='any'||(mode==='wifi'&&['wifi','ethernet'].includes(conn?.type)));
}
async function syncPack(){
 if(!await backgroundAllowed())return;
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
