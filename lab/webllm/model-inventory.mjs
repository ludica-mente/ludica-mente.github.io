// Metadata only. Never fetch weight contents or infer on a visitor's device.
import {readFileSync,writeFileSync} from 'node:fs';
const report=JSON.parse(readFileSync('lab-report.json','utf8'));
const rows=[];
for(const candidate of report.candidates){
 const source=new URL(candidate.model);if(source.hostname!=='huggingface.co'||!/^\/mlc-ai\/[a-z0-9._-]+$/i.test(source.pathname))throw Error('unexpected model origin');
 const metadataUrl='https://huggingface.co/api/models'+source.pathname+'?blobs=true';
 try{
  const response=await fetch(metadataUrl,{signal:AbortSignal.timeout(20000),redirect:'error'});
  if(!response.ok)throw Error('HTTP '+response.status);
  const raw=await response.text();if(raw.length>2_000_000)throw Error('oversize metadata');
  const data=JSON.parse(raw);
  if(!/^[a-f0-9]{40}$/.test(data.sha||'')||!Array.isArray(data.siblings))throw Error('revision missing');
  const files=data.siblings.filter(f=>/^(?:params_shard_\d+\.bin|ndarray-cache\.json|mlc-chat-config\.json|tokenizer(?:\.json|\.model|_config\.json)|vocab\.json|merges\.txt|added_tokens\.json|special_tokens_map\.json)$/.test(f.rfilename)).map(f=>({path:f.rfilename,bytes:Number.isSafeInteger(f.size)?f.size:null,sha256:f.lfs?.sha256||null}));
  const complete=files.length>0&&files.some(f=>f.path.endsWith('.bin'))&&files.every(f=>Number.isSafeInteger(f.bytes)&&f.bytes>0);
  rows.push({id:candidate.id,revision:data.sha,license:data.cardData?.license||null,gated:data.gated??null,files,knownWeightBytes:files.filter(f=>f.path.endsWith('.bin')).reduce((sum,f)=>sum+(f.bytes||0),0),knownAssetBytes:files.reduce((sum,f)=>sum+(f.bytes||0),0),complete,modelLib:candidate.library,status:'UNAPPROVED_METADATA_ONLY'});
 }catch(error){rows.push({id:candidate.id,status:'METADATA_UNAVAILABLE',reason:String(error.message).slice(0,160)});}
}
writeFileSync('model-inventory.json',JSON.stringify(rows,null,2));
console.log('LUDI_MODEL_INVENTORY '+JSON.stringify(rows.map(({id,revision,license,gated,knownWeightBytes,knownAssetBytes,complete,status,reason})=>({id,revision,license,gated,knownWeightBytes,knownAssetBytes,complete,status,reason}))));
