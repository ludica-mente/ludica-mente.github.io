// Static-hosting fixture only. Blob worker inherits document CSP; no actual model.
window.runStaticIsolation=()=>new Promise((resolve,reject)=>{
 const code=`(async()=>{const path=${JSON.stringify(new URL('./network-probe-forbidden',location.href).href)};let fetchBlocked=false,cacheAddBlocked=false,wasmWorks=false;try{await fetch(path)}catch{fetchBlocked=true}try{const c=await caches.open('ludi-static-probe');try{await c.add(path)}catch{cacheAddBlocked=true}finally{await caches.delete('ludi-static-probe')}}catch{}try{await WebAssembly.compile(new Uint8Array([0,97,115,109,1,0,0,0]));wasmWorks=true}catch{}postMessage({fetchBlocked,cacheAddBlocked,wasmWorks})})()`;
 const url=URL.createObjectURL(new Blob([code],{type:'text/javascript'}));
 let w;const cleanup=()=>{w?.terminate();URL.revokeObjectURL(url);clearTimeout(timer)};
 const timer=setTimeout(()=>{cleanup();reject(Error('static worker timeout'))},5000);
 try{w=new Worker(url);w.onmessage=e=>{cleanup();resolve(e.data)};w.onerror=()=>{cleanup();reject(Error('static worker failed'))}}catch(e){cleanup();reject(e)}
});
