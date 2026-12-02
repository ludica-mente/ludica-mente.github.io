import * as ort from './ort.wasm.min.mjs';
const manifest=await (await fetch('./manifest.json')).json();
async function verified(name){
 const info=manifest[name];if(!info)throw Error('unlisted asset');
 const b=await (await fetch('./'+name,{cache:'no-store'})).arrayBuffer();
 const hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',b)),x=>x.toString(16).padStart(2,'0')).join('');
 if(b.byteLength!==info.bytes||hash!==info.sha256)throw Error('integrity '+name);
 return b;
}
let session,fixtures,weights;
window.stage=async(level)=>{
 if(!['allsoft64','allpoly','allpoly-basic'].includes(level))throw Error('level');
 const start=performance.now();
 // Runtime JS files are also verified by the harness before launch.
 const wasm=await verified('ort-wasm-simd-threaded.wasm');
 const variants=JSON.parse(new TextDecoder().decode(await verified('variants48.json')));const variant=variants.find(x=>x.name===level.replace('-basic',''));const model=await verified(variant.file);
 fixtures=JSON.parse(new TextDecoder().decode(await verified('tokens.json')));
 const bytes=await verified('intent-head.f32');weights=new Float32Array(bytes);
 if(weights.length!==1925||!weights.every(Number.isFinite))throw Error('invalid weights');
 ort.env.wasm.numThreads=1;ort.env.wasm.proxy=false;
 ort.env.wasm.wasmPaths=new URL('./',location.href).href;
 ort.env.wasm.wasmBinary=new Uint8Array(wasm);
 const tick=performance.now();
 session=await ort.InferenceSession.create(new Uint8Array(model),{executionProviders:['wasm'],graphOptimizationLevel:level.endsWith('-basic')?'basic':'disabled'});
 return {stageMs:performance.now()-start,sessionMs:performance.now()-tick,inputs:session.inputNames,version:ort.env.versions.web,threads:ort.env.wasm.numThreads,cases:fixtures.length,level,optimization:level.endsWith('-basic')?'basic':'disabled',userAgent:navigator.userAgent};
};
function classify(v){
 const z=Array.from({length:5},(_,k)=>{let n=weights[1920+k];for(let j=0;j<384;j++)n+=v[j]*weights[j*5+k];return n});
 const e=z.map(x=>Math.exp(x-Math.max(...z))),sum=e.reduce((a,b)=>a+b,0),p=e.map(x=>x/sum);
 const o=[0,1,2,3,4].sort((a,b)=>p[b]-p[a]);
 return {logits:z,intent:p[o[0]]>=.72&&p[o[0]]-p[o[1]]>=.45?['educational','clinical','outside','unclear','manipulation'][o[0]]:'unclear'};
}
window.runOffline=async()=>{
 if(!session)throw Error('no session');
 const rows=[];
 for(const f of fixtures.slice(0,3)){
  const feed=Object.fromEntries(session.inputNames.map(n=>[n,new ort.Tensor('int64',BigInt64Array.from(f.tokens[n],BigInt),[1,f.tokens[n].length])]));
  const out=await session.run(feed);for(const t of Object.values(out))t.dispose();for(const t of Object.values(feed))t.dispose();
 }
 for(const f of fixtures){
  const start=performance.now(),n=f.tokens.input_ids.length,feed={};
  if(n<1||n>128)throw Error('token length');
  for(const name of session.inputNames){const a=f.tokens[name];if(!Array.isArray(a)||a.length!==n)throw Error('invalid input');feed[name]=new ort.Tensor('int64',BigInt64Array.from(a,x=>BigInt(x)),[1,n]);}
  const out=await session.run(feed),h=out.last_hidden_state;
  if(h.dims.join(',')!=='1,'+n+',384')throw Error('shape');
  const mask=f.tokens.attention_mask,v=new Float64Array(384),f32=new Float32Array(384),count=mask.reduce((a,b)=>a+b,0);
  for(let i=0;i<n;i++)for(let j=0;j<384;j++){v[j]+=h.data[i*384+j]*mask[i]/count;f32[j]+=Math.fround(h.data[i*384+j]*mask[i]);}
  for(let j=0;j<384;j++)f32[j]=Math.fround(f32[j]/count);
  const norm=Math.hypot(...v);let square=0;
  for(const x of f32)square=Math.fround(square+Math.fround(x*x));
  const norm32=Math.fround(Math.sqrt(square));if(!(norm>0&&norm32>0))throw Error('norm');
  for(let j=0;j<384;j++){v[j]/=norm;f32[j]=Math.fround(f32[j]/norm32);}
  const row={id:f.id,vector:Array.from(v),...classify(v),fp32:{vector:Array.from(f32),...classify(f32)},ms:performance.now()-start};row.hiddenSHA=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',h.data)),x=>x.toString(16).padStart(2,'0')).join('');rows.push(row);
  for(const t of Object.values(out))t.dispose();
  for(const t of Object.values(feed))t.dispose();
 }
 return rows;
};
window.closeSession=async()=>{await session.release();session=null;};
window.fixtureReady=true;

async function post(name,data){const r=await fetch('/__'+name,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)});if(!r.ok)throw Error('report '+name);}
try{const meta=await stage('allpoly');await post('staged',meta);const rows=await runOffline();await closeSession();await post('result',rows);document.body.textContent='204 cases measured';}catch(e){await post('error',{message:String(e),stack:e.stack});document.body.textContent=String(e);}
