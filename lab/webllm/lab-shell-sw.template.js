// Laboratory fixture only. Never intercept or download the optional worker.
const scope=self.registration.scope;
const prefix='ludi-lab-shell:'+new URL(scope).pathname+':';
const cacheName=prefix+SHELL_VERSION;
const urls=new Set(SHELL_FILES.map(path=>new URL(path,scope).href));
self.addEventListener('install',event=>event.waitUntil((async()=>{
 const c=await caches.open(cacheName);
 try{await c.addAll([...urls].map(url=>new Request(url,{cache:'reload',redirect:'error'})));}
 catch(e){await caches.delete(cacheName);throw e;}
})()));
self.addEventListener('activate',event=>event.waitUntil((async()=>{
 for(const key of await caches.keys())if(key.startsWith(prefix)&&key!==cacheName)await caches.delete(key);
 await self.clients.claim();
})()));
self.addEventListener('fetch',event=>{
 if(event.request.method!=='GET'||!urls.has(event.request.url))return;
 event.respondWith((async()=>{
  const cache=await caches.open(cacheName);
  return await cache.match(event.request.url)||Response.error();
 })());
});
