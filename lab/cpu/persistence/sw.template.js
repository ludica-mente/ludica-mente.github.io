const ASSETS=__ASSETS__,NAME='ludi-cpu-shell-'+__KEY__;
const absolute=p=>new URL(p,self.registration.scope).href;
const paths=new Set(Object.keys(ASSETS).map(absolute));
const sha=async b=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',b)),x=>x.toString(16).padStart(2,'0')).join('');
self.addEventListener('install',event=>event.waitUntil((async()=>{
 const c=await caches.open(NAME);
 try{
  for(const [path,expected] of Object.entries(ASSETS)){
   const response=await fetch(absolute(path),{cache:'no-store',redirect:'error'});
   if(!response.ok||await sha(await response.clone().arrayBuffer())!==expected)throw Error('shell integrity '+path);
   await c.put(absolute(path),response);
  }
 }catch(e){await caches.delete(NAME);throw e;}
 await self.skipWaiting();
})()));
self.addEventListener('activate',event=>event.waitUntil(self.clients.claim()));
self.addEventListener('fetch',event=>{
 const url=event.request.url;
 if(event.request.method!=='GET'||!paths.has(url)){event.respondWith(new Response('Lab resource not allowed',{status:403}));return;}
 event.respondWith((async()=>{
  const c=await caches.open(NAME),response=await c.match(url);
  if(!response)return new Response('Lab cache missing',{status:503});
  const path=Object.keys(ASSETS).find(p=>absolute(p)===url);
  if(await sha(await response.clone().arrayBuffer())!==ASSETS[path])return new Response('Lab integrity failure',{status:503});
  return response;
 })());
});
