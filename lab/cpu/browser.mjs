import { Wllama } from './vendor/index.js';
const sha=async b=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',b)),x=>x.toString(16).padStart(2,'0')).join('');
let runtime=null,model=null,active=false;
window.stage=async(expectedRuntime,expectedModel,expectedSize)=>{
 if(active||runtime)throw Error('already staged');
 const file=document.querySelector('#model').files[0];
 if(!file||file.size!==expectedSize||await sha(await file.arrayBuffer())!==expectedModel)throw Error('model integrity');
 const bytes=await (await fetch('./vendor/single-thread/wllama.wasm')).arrayBuffer();
 if(await sha(bytes)!==expectedRuntime)throw Error('runtime integrity');
 runtime=URL.createObjectURL(new Blob([bytes],{type:'application/wasm'}));model=file;
 return {modelBytes:file.size,wasmBytes:bytes.byteLength};
};
window.infer=async()=>{
 if(active||!runtime||!model)throw Error('not staged');
 active=true;
 let engine;
 try{
  console.info('LUDI_PHASE construct');
  engine=new Wllama({'single-thread/wllama.wasm':runtime},{allowOffline:true,logger:{debug:(...a)=>console.debug(...a),log:(...a)=>console.log(...a),warn:(...a)=>console.warn(...a),error:(...a)=>console.error(...a)}});
  const t=performance.now();console.info('LUDI_PHASE load');await engine.loadModel([model],{n_threads:1,n_ctx:512,n_batch:128,flash_attn:false});console.info('LUDI_PHASE loaded');
  const loadMs=performance.now()-t;
  if(engine.isMultithread())throw Error('multi-thread unexpectedly enabled');
  const cases=[['rotina','1: horários e organização. 2: cores de flores.','1'],['leitura','1: jogos de futebol. 2: livros e histórias.','2'],['alimentação','1: refeições e alimentos. 2: cores de lápis.','1']];
  const outcomes=[];
  for(const [topic,options,expected] of cases){
   const prompt='<|im_start|>user\nEscolha somente 1 ou 2. Tema: '+topic+'. '+options+'<|im_end|>\n<|im_start|>assistant\n';
   const begin=performance.now();
   console.info('LUDI_PHASE completion',topic);const output=await engine.createChatCompletion([{role:'user',content:'Escolha somente 1 ou 2. Tema: '+topic+'. '+options}],{nPredict:8,sampling:{temp:0},useCache:false});
   outcomes.push({topic,output,expected,correct:output.trim()===expected,ms:performance.now()-begin});
  }
  if(!outcomes.some(x=>x.output.trim().length))throw Error('empty generation');
  return {loadMs,multithread:false,outcomes,qualityPassed:outcomes.every(x=>x.correct)};
 }finally{
  try{await engine?.exit();}finally{URL.revokeObjectURL(runtime);runtime=null;model=null;active=false;document.querySelector('#model').value='';}
 }
};
window.fixtureReady=true;
