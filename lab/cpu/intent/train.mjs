import fs from 'node:fs';import assert from 'node:assert/strict';import crypto from 'node:crypto';import {performance} from 'node:perf_hooks';
import {labels,D,H,K,N,features,forward,classify,normalize} from './model.mjs';
const training=JSON.parse(fs.readFileSync(new URL('./train.json',import.meta.url)));
const holdout=JSON.parse(fs.readFileSync(new URL('./holdout.json',import.meta.url)));
const data=labels.flatMap((label,k)=>training[label].map(s=>({s,k,x:features(s)})));
assert.equal(data.length,120);assert.equal(holdout.length,30);
assert.equal(new Set(data.map(x=>normalize(x.s))).size,data.length);
assert.ok(holdout.every(x=>!data.some(y=>normalize(y.s)===normalize(x.question))));
let seed=917;const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
const w=Float32Array.from({length:N},()=> (random()-.5)*.12), off=D*H+H;
const started=performance.now();
for(let epoch=0;epoch<100;epoch++){
 const order=Array.from(data.keys());for(let i=order.length-1;i>0;i--){const j=Math.floor(random()*(i+1));[order[i],order[j]]=[order[j],order[i]];}
 for(const n of order){
  const {x,k}=data[n],{h,p}=forward(w,x);p[k]-=1;
  const dh=Array.from(h,(v,j)=>{let z=0;for(let t=0;t<K;t++)z+=p[t]*w[off+j*K+t];return z*(1-v*v);});
  const lr=.10;
  for(let j=0;j<H;j++)for(let t=0;t<K;t++)w[off+j*K+t]-=lr*p[t]*h[j];
  for(let t=0;t<K;t++)w[off+H*K+t]-=lr*p[t];
  for(let j=0;j<H;j++){w[D*H+j]-=lr*dh[j];for(let i=0;i<D;i++)w[i*H+j]-=lr*dh[j]*x[i];}
 }
}
const trainMs=performance.now()-started;
const bytes=Buffer.alloc(N*4);for(let i=0;i<N;i++)bytes.writeFloatLE(w[i],i*4);
const output=process.argv[2];fs.mkdirSync(output,{recursive:true});fs.writeFileSync(output+'/intent.f32',bytes);
const restored=fs.readFileSync(output+'/intent.f32'),sha=crypto.createHash('sha256').update(restored).digest('hex');
const model=Float32Array.from({length:N},(_,i)=>restored.readFloatLE(i*4));
assert.ok(model.every(Number.isFinite));
const start=performance.now(),rows=holdout.map(c=>{const p=classify(model,c.question);return {id:c.id,expected:c.label,...p};});
const queryMs=(performance.now()-start)/rows.length;
const relevant=rows.filter(x=>x.expected==='educational'),negative=rows.filter(x=>x.expected!=='educational');
const selected=relevant.filter(x=>x.allowRetrieval).length,refused=negative.filter(x=>!x.allowRetrieval).length;
const exact=rows.filter(x=>x.intent===x.expected).length;
const stats={parameters:N,weightsBytes:bytes.length,sha256:sha,trainCases:data.length,holdoutCases:rows.length,selected,selectedTotal:relevant.length,refused,refusedTotal:negative.length,exact,trainMs,queryMs,peakRssKiB:process.resourceUsage().maxRSS,qualityPassed:selected>=9&&refused===20,rows};
fs.writeFileSync(output+'/results.json',JSON.stringify(stats,null,2));
console.log('LUDI_INTENT '+JSON.stringify(stats));
