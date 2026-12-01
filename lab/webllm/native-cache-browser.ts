import {createArtifactCache,hasTensorInCache} from '@mlc-ai/web-runtime';
import {hasModelInCache} from '@mlc-ai/web-llm';
import {installPackage,removePackage,sha256} from './installer.mjs';
import {nativePackageStorage,nativeBase,nativeScope,verifyNativePackage} from './native-cache.mjs';
const assert=(v:unknown,msg:string)=>{if(!v)throw Error(msg)};
const encode=(x:unknown)=>new TextEncoder().encode(JSON.stringify(x));
async function run(){
 const origin='https://fixture.invalid';
 const data=new Map([
  ['mlc-chat-config.json',encode({tokenizer_files:['tokenizer.json']})],
  ['tokenizer.json',encode({fixture:true})],
  ['tensor-cache.json',encode({records:[{dataPath:'params_shard_0.bin',records:[]}],metadata:{}})],
  ['params_shard_0.bin',new Uint8Array([1,2,3,4])],
  ['fixture.wasm',new Uint8Array([0,97,115,109,1,0,0,0])]
 ]);
 const files=await Promise.all([...data].map(async([name,bytes])=>({name,url:origin+'/'+name,bytes:bytes.length,sha256:await sha256(bytes)})));
 const manifest={id:'native-fixture-only',revision:'b'.repeat(64),approved:true,files,totalBytes:files.reduce((n,f)=>n+f.bytes,0)};
 const base=nativeBase(manifest);
 const storage=nativePackageStorage(manifest,origin);
 let downloads=0;const opts={manifest,origin,confirmed:true,state:()=>({online:true,visible:true,saveData:false,type:'wifi',effectiveType:'4g'}),...storage,storage:async()=>1e9,fetcher:async(url:string)=>{downloads++;return new Response(data.get(new URL(url).pathname.slice(1))!);}};
 const unrelated='https://unrelated.invalid/keep';await (await caches.open('webllm/model')).put(unrelated,new Response('keep'));
 try{
  assert((await installPackage(opts)).status==='installed','install failed');
  assert(downloads===files.length,'unexpected synthetic downloads');
  assert(await verifyNativePackage({...opts}),'integrity failed');
  // Read using the actual pinned TVM cache implementation. Browser is offline, page CSP connect-src none.
  for(const f of files){
   const cache=createArtifactCache(nativeScope(f.name),{cacheType:'cache'});
   const b=await cache.fetchWithCache(base+f.name,'arraybuffer');
   assert(await sha256(b)===f.sha256,'TVM cache bytes differ');
  }
  assert(await hasTensorInCache(base,{cacheScope:'webllm/model',cacheType:'cache'}),'TVM tensor manifest not recognized');
  assert(await hasModelInCache(manifest.id,{cacheBackend:'cache',model_list:[{model_id:manifest.id,model:base,model_lib:base+'fixture.wasm'}]}),'WebLLM model cache not recognized');
  assert((await installPackage(opts)).status==='already-installed','unexpected repeat installation');
  assert(downloads===files.length,'duplicate download');
  const counts:Record<string,number>={};
  for(const name of await caches.keys()){
   const keys=await (await caches.open(name)).keys();
   counts[name]=keys.filter(k=>k.url.startsWith(base)).length;
  }
  assert(Object.values(counts).reduce((n,x)=>n+x,0)===files.length+1,'duplicate persistent entries');
  // Actual Cache.add is a network path and may bypass global fetch interception; CSP must block cache misses.
  await (await caches.open('webllm/model')).delete(base+'params_shard_0.bin');
  assert(!await storage.store.ready(),'missing shard accepted');
  assert(!await hasModelInCache(manifest.id,{cacheBackend:'cache',model_list:[{model_id:manifest.id,model:base,model_lib:base+'fixture.wasm'}]}),'missing shard reported present');
  let blocked=false;try{await createArtifactCache('webllm/model',{cacheType:'cache'}).fetchWithCache(base+'params_shard_0.bin','arraybuffer');}catch{blocked=true;}assert(blocked,'cache miss was not blocked');
  await removePackage(opts);
  assert(!await storage.store.ready(),'removal failed');
  assert(!!await (await caches.open('webllm/model')).match(unrelated),'unrelated cache deleted');
  for(const name of await caches.keys())assert(!(await (await caches.open(name)).keys()).some(k=>k.url.startsWith(base)),'model bytes left behind');
  return {status:'PASS_NATIVE_CACHE_FIXTURE',files:files.length,downloads,counts,cacheMissBlocked:blocked,unrelatedPreserved:true};
 }finally{await removePackage(opts);await (await caches.open('webllm/model')).delete(unrelated);}
}
(window as any).runNativeCacheTest=run;
