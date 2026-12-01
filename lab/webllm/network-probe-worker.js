// Tiny browser fixture; never uses model weights.
(async()=>{
 const path=new URL('./network-probe-forbidden',self.location.href).href;
 const results={fetchBlocked:false,cacheAddBlocked:false};
 try{await fetch(path);}catch{results.fetchBlocked=true;}
 try{const c=await caches.open('ludi-network-probe');try{await c.add(path);}catch{results.cacheAddBlocked=true;}finally{await caches.delete('ludi-network-probe');}}catch{}
 self.postMessage(results);
})();
