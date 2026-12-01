// Build evidence for a fixed package only; no user inference or model weights downloaded.
import {readFileSync,writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
const inventory=JSON.parse(readFileSync('model-inventory.json','utf8'));
const runtime=JSON.parse(readFileSync('lab-report.json','utf8'));
const hash=b=>createHash('sha256').update(b).digest('hex');
async function bounded(url,max){
 const r=await fetch(url,{signal:AbortSignal.timeout(30000),redirect:'follow'});
 if(!r.ok||!r.body)throw Error('HTTP '+r.status);
 const origin=new URL(r.url);if(origin.protocol!=='https:'||!['huggingface.co','raw.githubusercontent.com','cdn-lfs.huggingface.co','cdn-lfs-us-1.huggingface.co','cas-bridge.xethub.hf.co'].includes(origin.hostname))throw Error('redirect origin');
 const len=Number(r.headers.get('content-length')||0);if(len>max)throw Error('size cap');
 const chunks=[];let total=0;const reader=r.body.getReader();
 try{while(true){const {done,value}=await reader.read();if(done)break;total+=value.length;if(total>max)throw Error('size cap');chunks.push(value);}}finally{await reader.cancel().catch(()=>{});}
 return Buffer.concat(chunks);
}
const evidence=[];
for(const m of inventory){
 try{
  if(!m.complete||!m.revision||!m.allRepositoryFiles)throw Error('inventory incomplete');
  const candidate=runtime.candidates.find(x=>x.id===m.id),origin=new URL(candidate.model);
  const base='https://huggingface.co'+origin.pathname+'/resolve/'+m.revision+'/';
  const manifest=m.allRepositoryFiles.find(x=>x.path==='tensor-cache.json')||m.allRepositoryFiles.find(x=>x.path==='ndarray-cache.json');
  if(!manifest||!manifest.bytes||manifest.bytes>2_000_000)throw Error('missing tensor manifest');
  const raw=await bounded(base+manifest.path,2_000_000);if(raw.length!==manifest.bytes)throw Error('manifest size mismatch');
  const parsed=JSON.parse(raw.toString('utf8'));
  const shards=Array.isArray(parsed.records)?parsed.records.map(x=>x.dataPath):[];
  if(!shards.length||shards.some(x=>typeof x!=='string'||!/^params_shard_\d+\.bin$/.test(x)))throw Error('unknown shard layout');
  const weights=[...new Set(shards)].map(name=>m.allRepositoryFiles.find(x=>x.path===name));
  if(weights.some(x=>!x||!Number.isSafeInteger(x.bytes)||x.bytes<=0||!/^[a-f0-9]{64}$/.test(x.sha256||'')))throw Error('weight size/hash incomplete');
  const config=m.allRepositoryFiles.find(x=>x.path==='mlc-chat-config.json');if(!config?.bytes||config.bytes>1_000_000)throw Error('missing config');
  const configBytes=await bounded(base+config.path,1_000_000);if(configBytes.length!==config.bytes)throw Error('config size');
  const chat=JSON.parse(configBytes.toString('utf8'));
  const tokenFiles=Array.isArray(chat.tokenizer_files)?chat.tokenizer_files:[];if(!tokenFiles.length||tokenFiles.some(x=>typeof x!=='string'||!/^[a-zA-Z0-9_.-]+$/.test(x)||x.includes('..')))throw Error('tokenizer list missing');
  const verifiedSmall=[{path:manifest.path,bytes:raw.length,sha256:hash(raw)},{path:config.path,bytes:configBytes.length,sha256:hash(configBytes)}];
  // Tokenizer assets are not weights; avoid large downloads during this audit.
  for(const path of [...new Set(tokenFiles)]){
   const row=m.allRepositoryFiles.find(x=>x.path===path);
   if(!row?.bytes||row.bytes>16*1024*1024)throw Error('tokenizer missing or exceeds audit bound');
   if(row.sha256){verifiedSmall.push({path,bytes:row.bytes,sha256:row.sha256,source:'repository LFS metadata'});continue;}
   const blob=await bounded(base+path,16*1024*1024);if(blob.length!==row.bytes)throw Error('tokenizer size mismatch');verifiedSmall.push({path,bytes:blob.length,sha256:hash(blob)});
  }
  // Pin the exact WASM repository revision by querying GitHub metadata, not by running the library.
  const wasm=new URL(candidate.library);const match=wasm.pathname.match(/^\/mlc-ai\/binary-mlc-llm-libs\/main\/(web-llm-models\/[a-zA-Z0-9_./-]+\.wasm)$/);
  if(wasm.hostname!=='raw.githubusercontent.com'||!match)throw Error('wasm origin');
  const api='https://api.github.com/repos/mlc-ai/binary-mlc-llm-libs/commits?path='+encodeURIComponent(match[1])+'&per_page=1';
  const cr=await fetch(api,{signal:AbortSignal.timeout(15000),headers:{Accept:'application/vnd.github+json'}});if(!cr.ok)throw Error('wasm revision HTTP '+cr.status);
  const commits=await cr.json();const revision=commits[0]?.sha;if(!/^[a-f0-9]{40}$/.test(revision||''))throw Error('wasm revision');
  const wasmUrl='https://raw.githubusercontent.com/mlc-ai/binary-mlc-llm-libs/'+revision+'/'+match[1];
  const wb=await bounded(wasmUrl,32*1024*1024);if(wb.length<8||wb.subarray(0,4).toString('hex')!=='0061736d')throw Error('wasm magic');
  const allBytes=weights.reduce((n,x)=>n+x.bytes,0)+verifiedSmall.reduce((n,x)=>n+x.bytes,0)+wb.length+runtime.totalBytes;
  evidence.push({id:m.id,status:'INTEGRITY_INVENTORY_ONLY',revision:m.revision,weights,verifiedSmall,wasm:{url:wasmUrl,bytes:wb.length,sha256:hash(wb)},runtimeBytes:runtime.totalBytes,identifiedBytes:allBytes,licenseApproval:false,weightBytesVerified:false});
 }catch(err){evidence.push({id:m.id,status:'BLOCKED',reason:String(err.message).slice(0,200),licenseApproval:false});}
}
writeFileSync('package-evidence.json',JSON.stringify(evidence,null,2));
console.log('LUDI_PACKAGE_EVIDENCE '+JSON.stringify(evidence.map(({id,status,reason,identifiedBytes,wasm,revision,licenseApproval})=>({id,status,reason,identifiedBytes,wasm,revision,licenseApproval}))));
