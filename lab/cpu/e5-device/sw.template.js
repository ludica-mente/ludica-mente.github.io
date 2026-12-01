const spec=__SPEC__,name='ludi-e5-cold-lab-'+spec.key;
const url=p=>new URL(p,self.registration.scope).href;
const paths=new Map(Object.keys(spec.assets).map(p=>[url(p),p]));
const sha=async b=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',b)),x=>x.toString(16).padStart(2,'0')).join('');
const fail=()=>new Response('Lab cache absent or invalid',{status:503});
async function ready(){
 if(!await caches.has(name))throw Error('absent');
 const c=await caches.open(name),m=await c.match(url('__ready'));
 if(!m||await m.text()!==spec.key)throw Error('marker');
 return c;
}
async function verify(c,p){
 const r=await c.match(url(p));if(!r)throw Error('missing '+p);
 const b=await r.arrayBuffer(),v=spec.assets[p];
 if(b.byteLength!==v.bytes||await sha(b)!==v.sha256)throw Error('integrity '+p);
 return {b,type:r.headers.get('Content-Type')||'application/octet-stream'};
}
self.addEventListener('install',e=>e.waitUntil((async()=>{await ready();await self.skipWaiting();})()));
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));
self.addEventListener('fetch',e=>{
 e.respondWith((async()=>{
  if(e.request.method!=='GET')return new Response('blocked',{status:403});
  const p=paths.get(e.request.url),model=e.request.url===url('model.onnx');
  if(!model&&(!p||p.startsWith('chunks/')))return new Response('blocked',{status:403});
  try{
   const c=await ready();
   const headers={'Content-Security-Policy':"default-src 'self'; script-src 'self' 'wasm-unsafe-eval'; connect-src 'self'; worker-src 'self' blob:; object-src 'none'; base-uri 'none'"};
   if(!model){const x=await verify(c,p);return new Response(x.b,{headers:{...headers,'Content-Type':x.type}});}
   // Validate all chunks before exposing the assembled model. The worker also hashes the full model.
   const parts=[];
   for(const x of spec.chunks){const v=await verify(c,x.path);parts.push(new Blob([v.b]));}
   const b=new Blob(parts);
   if(b.size!==spec.model.bytes)throw Error('model size');
   return new Response(b,{headers:{...headers,'Content-Type':'application/octet-stream','Content-Length':String(b.size)}});
  }catch{return fail();}
 })());
});
