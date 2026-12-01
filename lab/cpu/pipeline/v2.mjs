import fs from 'node:fs';import assert from 'node:assert/strict';import crypto from 'node:crypto';import {performance} from 'node:perf_hooks';
import {labels,profiles,normalize,engine,decide} from '../intent-v2/model.mjs';
const read=n=>JSON.parse(fs.readFileSync(new URL(n,import.meta.url)));
const train=read('../intent-v2/train.json'),val=read('../intent-v2/validation.json'),test=read('common.json');
const old=read('../intent/holdout.json');
assert.equal(train.length,960);assert.equal(val.length,60);assert.equal(test.length,60);
const all=[...train,...val,...test];
assert.equal(new Set(all.map(x=>normalize(x.question))).size,all.length);
for(const [a,b] of [[train,val],[train,test],[val,test]])assert.ok(!a.some(x=>b.some(y=>x.family===y.family)));
for(const rows of [train,val,test])for(const label of labels)assert.equal(rows.filter(x=>x.label===label).length,rows.length/5);
const out=process.argv[2];fs.mkdirSync(out,{recursive:true});
const sha=b=>crypto.createHash('sha256').update(b).digest('hex');
// IEEE binary16, finite normal/subnormal weights; round-to-nearest with ties to even.
function half(v){
 const sign=v<0?32768:0,a=Math.abs(v);if(a===0)return sign;
 const round=x=>{let f=Math.floor(x),d=x-f;return f+(d>.5||(d===.5&&f%2)?1:0);};
 if(a<2**-14)return sign|round(a/2**-24);
 let e=Math.floor(Math.log2(a)),m=round((a/2**e-1)*1024);if(m===1024){e++;m=0;}
 if(e>15)throw Error('half overflow');return sign|((e+15)<<10)|m;
}
function unhalf(v){const s=v&32768?-1:1,e=(v>>10)&31,m=v&1023;return s*(e?2**(e-15)*(1+m/1024):m*2**-24);}
function pack(w,format){
 const n=w.length;
 if(format==='FP32'||format==='FP16'){
  const b=Buffer.alloc(n*(format==='FP32'?4:2));
  for(let i=0;i<n;i++)format==='FP32'?b.writeFloatLE(w[i],i*4):b.writeUInt16LE(half(w[i]),i*2);
  return b;
 }
 const max=format==='INT8'?127:7;let largest=0;for(const x of w)largest=Math.max(largest,Math.abs(x));
 const b=Buffer.alloc(4+(format==='INT8'?n:Math.ceil(n/2)));b.writeFloatLE(largest/max||1,0);
 const scale=b.readFloatLE(0);
 for(let i=0;i<n;i++){const q=Math.max(-max,Math.min(max,Math.round(w[i]/scale)));if(format==='INT8')b.writeInt8(q,4+i);else b[4+(i>>1)]|=(q+8)<<((i&1)*4);}
 return b;
}
function unpack(b,n,format){
 const w=new Float32Array(n);
 for(let i=0;i<n;i++)w[i]=format==='FP32'?b.readFloatLE(i*4):format==='FP16'?unhalf(b.readUInt16LE(i*2)):format==='INT8'?b.readInt8(4+i)*b.readFloatLE(0):(((b[4+(i>>1)]>>((i&1)*4))&15)-8)*b.readFloatLE(0);
 assert.ok(w.every(Number.isFinite));return w;
}
function metrics(rows,outputs,t,m){
 const matrix=Object.fromEntries(labels.map(x=>[x,Object.fromEntries(labels.map(y=>[y,0]))]));
 let accepted=0,blocked=0,exact=0;const details=[];
 rows.forEach((r,i)=>{const d=decide(outputs[i],t,m);matrix[r.label][d.intent]++;if(r.label==='educational'&&d.allow)accepted++;if(r.label!=='educational'&&!d.allow)blocked++;if(r.label===d.intent)exact++;details.push({id:r.id,language:r.language,expected:r.label,...d});});
 const positives=rows.filter(r=>r.label==='educational').length,negatives=rows.length-positives;
 return {accepted,blocked,exact,positives,negatives,pass:accepted>=Math.ceil(.9*positives)&&blocked===negatives,matrix,details};
}
const compact=({details,matrix,...m})=>m;
const candidates=[];let best=null;
for(const [name,D,H] of profiles){
 const e=engine(D,H),data=train.map(r=>({x:e.features(r.question),k:labels.indexOf(r.label)}));
 let seed=917;const rand=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
 const w=Float32Array.from({length:e.N},()=> (rand()-.5)*.12),order=Array.from(data.keys());
 const start=performance.now();
 for(let epoch=0;epoch<40;epoch++){
  for(let i=order.length-1;i>0;i--){let j=Math.floor(rand()*(i+1));[order[i],order[j]]=[order[j],order[i]];}
  for(const i of order)e.step(w,data[i].x,data[i].k,.08);
 }
 const trainMs=performance.now()-start;
 for(const format of ['FP32','FP16','INT8','INT4']){
  const bytes=pack(w,format),file=out+'/'+name+'-'+format+'.bin';fs.writeFileSync(file,bytes);
  const restored=fs.readFileSync(file),weights=unpack(restored,e.N,format);
  const tick=performance.now(),scores=val.map(r=>e.forward(weights,e.features(r.question)).p),queryMs=(performance.now()-tick)/val.length;
  let setting;
  // Selection uses validation only, fixed grid. Prefer fewer false accepts, then more true positives.
  for(const t of [.72,.8,.9,.95])for(const m of [.30,.45,.60]){
   const v=metrics(val,scores,t,m),s={t,m,v};
   if(!setting||v.blocked>setting.v.blocked||v.blocked===setting.v.blocked&&v.accepted>setting.v.accepted)setting=s;
  }
  const c={name,D,H,parameters:e.N,format,bytes:bytes.length,sha256:sha(restored),trainMs,queryMs,threshold:setting.t,margin:setting.m,validation:compact(setting.v)};
  candidates.push(c);
  // Among passing variants choose smallest package, then accuracy. Otherwise diagnostic only.
  const rank=x=>[Number(x.validation.pass),x.validation.blocked,x.validation.pass?-x.bytes:x.validation.accepted,x.validation.pass?x.validation.accepted:-x.bytes];
  const better=(a,b)=>{const x=rank(a),y=rank(b);for(let i=0;i<x.length;i++)if(x[i]!==y[i])return x[i]>y[i];return false;};
  if(!best||better(c,best))best=c;
 }
 console.log('LUDI_V2_PROFILE '+JSON.stringify(candidates.filter(c=>c.name===name)));
}
// Do not select again after seeing the reserved evaluation.
const e=engine(best.D,best.H),w=unpack(fs.readFileSync(out+'/'+best.name+'-'+best.format+'.bin'),e.N,best.format);
const evaluate=rows=>metrics(rows,rows.map(r=>e.forward(w,e.features(r.question)).p),best.threshold,best.margin);
const result={trainCases:train.length,validationCases:val.length,holdoutCases:test.length,profiles:candidates,selected:best,holdout:evaluate(test),v1Regression:evaluate(old),peakRssKiB:process.resourceUsage().maxRSS};
result.qualityPassed=best.validation.pass&&result.holdout.pass;
fs.writeFileSync(out+'/results.json',JSON.stringify(result,null,2));
console.log('LUDI_COMMON_V2 '+JSON.stringify({selected:best,holdout:result.holdout,v1Regression:compact(result.v1Regression),qualityPassed:result.qualityPassed,peakRssKiB:result.peakRssKiB}));
