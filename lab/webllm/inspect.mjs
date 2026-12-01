import {prebuiltAppConfig} from '@mlc-ai/web-llm';
import {readFileSync,writeFileSync,readdirSync,statSync} from 'node:fs';
import {join} from 'node:path';
import {gzipSync} from 'node:zlib';
import assert from 'node:assert/strict';
const ids=['gemma3-1b-it-q4f16_1-MLC','Qwen3-0.6B-q4f16_1-MLC','Qwen3-1.7B-q4f16_1-MLC'];
const candidates=ids.map(id=>{const m=prebuiltAppConfig.model_list.find(x=>x.model_id===id);assert.ok(m,'Missing catalog model '+id);return {id:m.model_id,model:m.model,library:m.model_lib,vram:m.vram_required_MB,features:m.required_features,overrides:m.overrides};});
const lock=JSON.parse(readFileSync('package-lock.json','utf8'));
assert.equal(lock.packages['node_modules/@mlc-ai/web-llm'].version,'0.2.89');
for(const [name,p] of Object.entries(lock.packages)){if(!name)continue;assert.ok(p.integrity&&p.resolved?.startsWith('https://registry.npmjs.org/'),'Unpinned/non-registry package '+name);}
function walk(dir){return readdirSync(dir).flatMap(n=>{const p=join(dir,n);return statSync(p).isDirectory()?walk(p):[p]})}
const files=walk('runtime-dist').map(p=>({path:p,bytes:statSync(p).size,gzip:gzipSync(readFileSync(p)).length}));
const report={status:'LAB_ONLY_NO_MODEL_DOWNLOAD',runtimeVersion:'0.2.89',dependencies:Object.keys(lock.packages).length-1,candidates,files,totalBytes:files.reduce((n,x)=>n+x.bytes,0),totalGzip:files.reduce((n,x)=>n+x.gzip,0)};
writeFileSync('lab-report.json',JSON.stringify(report,null,2));console.log('LUDI_WEBLLM_LAB '+JSON.stringify(report));
// Lab only: budget decision must be made from report. Never insert bundle into dist or silently raise core cap.
