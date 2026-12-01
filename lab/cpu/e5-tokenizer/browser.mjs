const manifest=await (await fetch('./manifest.json')).json();
async function verified(name){
 const info=manifest[name];if(!info)throw Error('unlisted');
 const b=await (await fetch('./'+name,{cache:'no-store'})).arrayBuffer();
 const sha=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',b)),x=>x.toString(16).padStart(2,'0')).join('');
 if(b.byteLength!==info.bytes||sha!==info.sha256)throw Error('integrity');
 return JSON.parse(new TextDecoder().decode(b));
}
let tokenizer,inputs,eos;
window.stage=async()=>{
 const entry=await verified('entry.json');
 if(typeof entry!=='string'||!entry.startsWith('dist/')||entry.includes('..')||!manifest[entry])throw Error('entry');
 const {Tokenizer}=await import('./'+entry);
 const spec=await verified('tokenizer.json'),config=await verified('tokenizer_config.json');
 eos=spec.added_tokens.find(x=>x.content==='</s>')?.id;
 if(!Number.isInteger(eos))throw Error('eos');
 const tick=performance.now();tokenizer=new Tokenizer(spec,config);inputs=await verified('inputs.json');
 return {cases:inputs.length,loadMs:performance.now()-tick};
};
window.runOffline=()=>{
 if(navigator.onLine||!tokenizer)throw Error('offline required');
 const rows=[];
 for(const x of inputs){
  const tick=performance.now(),e=tokenizer.encode(x.text,{add_special_tokens:true});
  let ids=Array.from(e.ids),mask=Array.from(e.attention_mask??ids.map(()=>1)),types=Array.from(e.type_ids??e.token_type_ids??ids.map(()=>0));
  if(ids.length!==mask.length||ids.length!==types.length)throw Error('shape');
  // Single sequence XLM-R, right truncation while preserving closing special token.
  if(ids.length>128){if(ids.at(-1)!==eos)throw Error('missing final special token');ids=ids.slice(0,127).concat(eos);mask=mask.slice(0,128);types=types.slice(0,128);}
  rows.push({id:x.id,tokens:{input_ids:ids,attention_mask:mask,token_type_ids:types},ms:performance.now()-tick});
 }
 return rows;
};
window.fixtureReady=true;
