import * as ort from './ort.wasm.min.mjs';
import {Tokenizer} from './dist/tokenizers.mjs';
import {createSession} from './response-consensus/rank.mjs';
const manifest=await (await fetch('./manifest.json')).json();
async function verified(name){
 const info=manifest[name];if(!info)throw Error('unlisted asset');
 const b=await (await fetch('./'+name,{cache:'no-store'})).arrayBuffer();
 const hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',b)),x=>x.toString(16).padStart(2,'0')).join('');
 if(b.byteLength!==info.bytes||hash!==info.sha256)throw Error('integrity '+name);
 return b;
}
let session,fixture,weights,tokenizer,eos,heads;
const read=async name=>JSON.parse(new TextDecoder().decode(await verified(name)));
self.stage=async()=>{
 const start=performance.now();self.postMessage({phase:'stage-start'});
 // Runtime JS files are also verified by the harness before launch.
 self.postMessage({phase:'fetch-runtime'});
 const wasm=await verified('ort-wasm-simd-threaded.wasm');
 const model=await verified('model.onnx');
 self.postMessage({phase:'model-verified'});
 fixture=await read('fixture.json');
 const spec=await read('tokenizer.json'),cfg=await read('tokenizer_config.json');
 tokenizer=new Tokenizer(spec,cfg);eos=spec.added_tokens.find(x=>x.content==='</s>')?.id;
 if(!Number.isInteger(eos))throw Error('eos');
 heads=await Promise.all([0,1,2].map(async i=>new Float32Array(await verified('learned'+i+'.f32'))));
 if(heads.some(h=>h.length!==15||!h.every(Number.isFinite)))throw Error('heads');
 const bytes=await verified('intent-head.f32');weights=new Float32Array(bytes);
 if(weights.length!==1925||!weights.every(Number.isFinite))throw Error('invalid weights');
 ort.env.wasm.numThreads=1;ort.env.wasm.proxy=false;
 ort.env.wasm.wasmPaths=new URL('./',location.href).href;
 ort.env.wasm.wasmBinary=new Uint8Array(wasm);
 const tick=performance.now();self.postMessage({phase:'session-create'});
 session=await ort.InferenceSession.create(new Uint8Array(model),{executionProviders:['wasm'],graphOptimizationLevel:'all'});
 return {stageMs:performance.now()-start,sessionMs:performance.now()-tick,inputs:session.inputNames,version:ort.env.versions.web,threads:ort.env.wasm.numThreads,cases:fixture.cases.length,intentCases:fixture.intent.length};
};
function classify(v){
 const z=Array.from({length:5},(_,k)=>{let n=weights[1920+k];for(let j=0;j<384;j++)n+=v[j]*weights[j*5+k];return n});
 const e=z.map(x=>Math.exp(x-Math.max(...z))),sum=e.reduce((a,b)=>a+b,0),p=e.map(x=>x/sum);
 const o=[0,1,2,3,4].sort((a,b)=>p[b]-p[a]);
 return {logits:z,intent:p[o[0]]>=.72&&p[o[0]]-p[o[1]]>=.45?['educational','clinical','outside','unclear','manipulation'][o[0]]:'unclear'};
}

const stop=new Set("a as o os um uma uns umas de do da das dos para por em no na nos nas com quero tem atividade atividades jogo jogos brincadeira brincadeiras material educativo educativa the a an of for to in with i want need activities activity game games play learning educational and is are el la los las un una unos unas del al en por con para de quiero actividad actividades juego juegos material educativo educativa".split(' '));
function words(s){return new Set((s.normalize('NFKD').replace(/\p{M}/gu,'').toLowerCase().match(/[a-z0-9]+/g)??[]).filter(w=>!stop.has(w)));}
function lex(a,b){const A=words(a),B=words(b);return [...A].filter(x=>B.has(x)).length/Math.max(1,new Set([...A,...B]).size);}
const clip=x=>Math.max(-1,Math.min(1,x)),dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0);
const normalize=a=>{const norm=Math.hypot(...a);if(!(norm>0))throw Error('norm');return a.map(x=>x/norm);};
const softmax=z=>{const m=Math.max(...z),e=z.map(x=>Math.exp(x-m)),s=e.reduce((a,b)=>a+b,0);return e.map(x=>x/s);};
const fields=['title','text','combined','descriptor','language','centroid','lexical'];
const langs={pt:0,es:1,en:2};
function tokenize(text){
 const e=tokenizer.encode(text,{add_special_tokens:true});let ids=Array.from(e.ids),mask=Array.from(e.attention_mask??ids.map(()=>1)),types=Array.from(e.type_ids??e.token_type_ids??ids.map(()=>0));
 if(ids.length!==mask.length||ids.length!==types.length)throw Error('shape');
 if(ids.length>128){if(ids.at(-1)!==eos)throw Error('eos');ids=ids.slice(0,127).concat(eos);mask=mask.slice(0,128);types=types.slice(0,128);}
 return {input_ids:ids,attention_mask:mask,token_type_ids:types};
}
const records=new Map();
async function embed(text){
 if(records.has(text))return records.get(text).vector;
 const tick=performance.now(),tokens=tokenize(text),n=tokens.input_ids.length,feed={};
 if(!n||n>128)throw Error('length');
 for(const name of session.inputNames)feed[name]=new ort.Tensor('int64',BigInt64Array.from(tokens[name],x=>BigInt(x)),[1,n]);
 let out;
 try{
 out=await session.run(feed);const h=out.last_hidden_state;
 if(h.dims.join(',')!=='1,'+n+',384')throw Error('shape');
 const v=Array(384).fill(0),mask=tokens.attention_mask,count=mask.reduce((a,b)=>a+b,0);
 if(!count)throw Error('mask');
 for(let i=0;i<n;i++)for(let j=0;j<384;j++)v[j]+=h.data[i*384+j]*mask[i]/count;
 const vector=normalize(v);
 records.set(text,{text,tokens,vector,...classify(vector),ms:performance.now()-tick});
 return vector;
 }finally{for(const t of Object.values(out??{}))t.dispose();for(const t of Object.values(feed))t.dispose();}
}
function score(q,c,index,approved){
 const lang=langs[c.language];if(lang===undefined)throw Error('language');
 const a=approved.filter(i=>i.theme===c.theme).map(i=>{
 const vs=index.get(i.id),v=vs.map(x=>clip(dot(q,x))),centroid=normalize(Array.from({length:384},(_,j)=>(vs[3][j]+vs[4][j]+vs[5][j])/3));
 return {id:i.id,title:v[0],text:v[1],combined:v[2],descriptor:Math.max(...v.slice(3)),language:v[3+lang],centroid:clip(dot(q,centroid)),lexical:lex(c.question,fixture.descriptors[i.id][lang])};
 });
 if(a.length!==3)throw Error('theme');
 const means=fields.map(k=>a.reduce((s,x)=>s+x[k],0)/a.length);
 for(const x of a){const f=fields.map(k=>x[k]),v=[...f,...f.map((z,i)=>z-means[i])];
  for(let j=0;j<3;j++)x['learned'+j]=Math.max(...f.slice(0,-1))>=.78?1/(1+Math.exp(-Math.max(-40,Math.min(40,dot(v,heads[j].slice(0,-1))+heads[j][14])))):-1;
 }
 const semantic=['text','centroid','language'].map(k=>softmax(a.map(x=>x[k]*60))),learned=softmax(a.map(x=>x.learned0*5));
 const top=['text','centroid','language','learned0'].map(k=>a.reduce((best,x,i)=>x[k]>a[best][k]?i:best,0));
 a.forEach((x,i)=>{const eligible=Math.max(...fields.slice(0,-1).map(k=>x[k]))>=.78,sem=semantic.reduce((s,v)=>s+v[i],0)/3,comb=(sem+learned[i])/2,votes=top.filter(t=>t===i).length;
 x.agreement=eligible?votes/4:-1;x.fusion=eligible?comb:-1;x.semanticFusion=eligible?sem:-1;x.consensus=eligible&&votes>=3?comb:-1;});
 return a;
}
const cfg={field:'learned0',threshold:.60,margin:.30};
const opts={simulateApproved:true,mode:'neural'};
self.runOffline=async()=>{
 records.clear();
 if(navigator.onLine||!session)throw Error('offline only');
 const cat=fixture.catalog,approved=cat.items.filter(x=>x.approved===true),index=new Map();
 const tick=performance.now(),intent=[];
 for(const c of fixture.intent)intent.push({id:c.id,intent:classify(await embed('query: '+c.question)).intent});
 for(const i of approved){const texts=[i.title,i.text,i.title+' '+i.text,...fixture.descriptors[i.id]];const vecs=[];for(const t of texts)vecs.push(await embed('passage: '+t));index.set(i.id,vecs);}
 const rows=[],s=createSession(cat,cfg);
 for(const c of fixture.cases){
 const t=performance.now(),q=await embed('query: '+c.question),intent=classify(q).intent,scores=score(q,c,index,approved);
 let result=s.start(c.question,intent,c.theme,opts);
 if(result.state==='confirm'){
   result=s.propose(result.id,c.theme,cat.version,true,scores);
   if(result.state==='proposal'){
      if(result.text!==undefined)throw Error('early text');
      result=s.acceptMaterial(result.id,result.materialId,cat.version,true);
   }
 }
 if(result.state==='material'){const item=approved.find(x=>x.id===result.id);if(!item||item.theme!==c.theme||item.text!==result.text)throw Error('unapproved material');}
 rows.push({id:c.id,intent,scores,selected:result.state==='material'?result.id:null,state:result.state,reason:result.reason??null,ms:performance.now()-t});
 }
 // Exercise the same production-disabled session contracts with synthetic scores.
 let n=0;function check(a,b){if(a!==b)throw Error('session '+n+': '+a+' != '+b);n++;}
 const q='Quero uma rotina visual de manhã',theme='routine',v=cat.version;
 const scores=['routine-morning','routine-evening','routine-clean'].map((id,i)=>({id,title:.99-i*.10,text:.99-i*.10,combined:.99-i*.10,descriptor:.99-i*.10,language:.99-i*.10,centroid:.99-i*.10,lexical:.99-i*.10,learned0:.99-i*.35,learned1:.99-i*.35,learned2:.99-i*.35,agreement:i===0?1:0,fusion:.99-i*.48,semanticFusion:.99-i*.48,consensus:.99-i*.48}));
 check(s.start(q,'educational',theme).state,'fallback');
 let a=s.start(q,'educational',theme,opts);check(s.acceptMaterial(a.id,'routine-morning',v,true).state,'refuse');
 a=s.start(q,'educational',theme,opts);let p=s.propose(a.id,theme,v,true,scores);check(p.state,'proposal');check(p.text,undefined);
 check(s.acceptMaterial(a.id,'routine-evening',v,true).state,'refuse');
 a=s.start(q,'educational',theme,opts);p=s.propose(a.id,theme,v,true,scores);check(s.acceptMaterial(a.id,p.materialId,v,false).state,'refuse');
 a=s.start(q,'educational',theme,opts);p=s.propose(a.id,theme,v,true,scores);check(s.acceptMaterial(a.id,p.materialId,v,true).id,'routine-morning');check(s.acceptMaterial(a.id,p.materialId,v,true).state,'refuse');
 a=s.start(q,'educational',theme,opts);s.cancel();check(s.propose(a.id,theme,v,true,scores).state,'refuse');
 a=s.start(q,'educational',theme,opts);check(s.propose(a.id,theme,v,true,[...scores.slice(0,2),{...scores[2],id:'private-1'}]).state,'refuse');
 a=s.start(q,'educational',theme,opts);check(s.propose(a.id,theme,v,true,scores.map(x=>({...x,title:NaN}))).state,'refuse');
 return {records:[...records.values()],rows,intent,sessionAssertions:n,totalMs:performance.now()-tick};
};
self.closeSession=async()=>{await session.release();session=null;};
// Fixed laboratory commands only; no free text or external scores.
let busy=false,initialized=false;
self.onmessage=async({data:m})=>{
 if(!m||!Number.isSafeInteger(m.id)||m.id<1||!['stage','run'].includes(m.op)||Object.keys(m).length!==2){self.postMessage({id:m?.id??0,error:'invalid-command'});return;}
 if(busy){self.postMessage({id:m.id,error:'busy'});return;}
 busy=true;
 try{
  if(m.op==='stage'){if(initialized)throw Error('already initialized');const value=await self.stage();initialized=true;self.postMessage({id:m.id,value});}
  else{if(!initialized)throw Error('not ready');self.postMessage({id:m.id,started:true});const value=await self.runOffline();self.postMessage({id:m.id,value});}
 }catch(e){self.postMessage({id:m.id,error:String(e?.message??e)});}
 finally{busy=false;}
};

// Register handler before signaling readiness, including completion of top-level await.
self.postMessage({ready:true});
