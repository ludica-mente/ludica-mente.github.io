const spec=await (await fetch('./install-spec.json',{cache:'no-store'})).json();
const name='ludi-e5-cold-lab-'+spec.key;
const url=p=>new URL(p,location.href).href;
const sha=async b=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',b)),x=>x.toString(16).padStart(2,'0')).join('');
const lock=fn=>navigator.locks.request('ludi-e5-cold-lab-install',fn);
window.install=consent=>lock(async()=>{
 if(consent!==true)throw Error('explicit consent required');
 if(location.hostname!=='127.0.0.1')throw Error('loopback lab only');
 if(await caches.has(name))throw Error('remove first');
 const {quota,usage}=await navigator.storage.estimate();
 if(!Number.isFinite(quota)||!Number.isFinite(usage)||quota-usage<2*spec.bytes)throw Error('quota');
 const c=await caches.open(name),start=performance.now();
 try{
  for(const [p,v] of Object.entries(spec.assets)){
   const r=await fetch(url(p),{cache:'no-store',redirect:'error'});
   if(!r.ok)throw Error('fetch '+p);
   const b=await r.arrayBuffer();
   if(b.byteLength!==v.bytes||await sha(b)!==v.sha256)throw Error('integrity '+p);
   await c.put(url(p),new Response(b,{headers:{'Content-Type':r.headers.get('Content-Type')||'application/octet-stream'}}));
  }
  await c.put(url('__ready'),new Response(spec.key));
  const reg=await navigator.serviceWorker.register('./sw.js',{scope:'./'});
  await Promise.race([navigator.serviceWorker.ready,new Promise((_,reject)=>setTimeout(()=>reject(Error('SW timeout')),20000))]);
  if(!reg.active)throw Error('SW inactive');
  return {bytes:spec.bytes,chunks:spec.chunks.length,ms:performance.now()-start,name,chunk0:url(spec.chunks[0].path)};
 }catch(e){await caches.delete(name);throw e;}
});
window.fixtureReady=true;
