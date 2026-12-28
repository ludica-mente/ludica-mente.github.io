// Metadata-only credential check. No completions, prompts, tokens, persistence or activation.
// Official evidence (checked 28 Dec 2026): List models GET in Groq API reference;
// Groq Billing FAQs describes token-based billing. This metadata request uses no inference.
// https://console.groq.com/docs/api-reference
// https://console.groq.com/docs/billing-faqs
// This does NOT establish the account tier, model generation cost, or authorization to activate.
const GROQ_MODELS='https://api.groq.com/openai/v1/models';
const MAX_BYTES=131072, TIMEOUT_MS=5000, MIN_INTERVAL_MS=15000;
const result=(status,keyValid=null,modelAvailable=null)=>({status,keyValid,modelAvailable,zeroChargeVerified:false,activationAllowed:false});
export const unavailableProviderCheck=()=>result('unavailable');
export function validProviderKeyCheck(b){
 return !!b&&typeof b.family==='string'&&typeof b.model==='string'&&/^[A-Za-z0-9][A-Za-z0-9._:/-]{0,199}$/.test(b.model)&&!b.model.includes('://')&&typeof b.secret==='string'&&/^[\x21-\x7e]{8,4096}$/.test(b.secret)&&Object.keys(b).every(k=>['action','family','model','secret'].includes(k));
}
async function boundedJson(response){
 const claimed=response.headers.get('content-length');if(claimed!==null&&(!/^\d+$/.test(claimed)||Number(claimed)>MAX_BYTES))throw Error('size');
 if(!response.headers.get('content-type')?.toLowerCase().includes('application/json')||!response.body)throw Error('format');
 const reader=response.body.getReader(),decoder=new TextDecoder('utf-8',{fatal:true});let size=0,text='';
 try{while(true){const {done,value}=await reader.read();if(done)break;size+=value.byteLength;if(size>MAX_BYTES)throw Error('size');text+=decoder.decode(value,{stream:true});}text+=decoder.decode();return JSON.parse(text);}finally{await reader.cancel().catch(()=>{});reader.releaseLock();}
}
export function createProviderKeyTester({fetcher=globalThis.fetch,now=Date.now}={}){
 // Best-effort per-isolate global cooldown/concurrency, no user identifiers retained.
 let busy=false,last=-Infinity;
 return async b=>{
  if(!validProviderKeyCheck(b)||b.family!=='groq')return unavailableProviderCheck();
  // Groq documents gsk_ credentials; refuse an unrecognized format locally to
  // prevent accidental forwarding of another provider's pasted key.
  if(!/^gsk_[A-Za-z0-9_-]{4,4092}$/.test(b.secret))return result('invalid_key',null);
  if(busy||now()-last<MIN_INTERVAL_MS)return result('rate_limited');
  busy=true;last=now();const controller=new AbortController();const timer=setTimeout(()=>controller.abort(),TIMEOUT_MS);
  try{
   // No caller-provided URL, body, query params, arbitrary headers or redirect.
   const response=await fetcher(GROQ_MODELS,{method:'GET',headers:{Authorization:'Bearer '+b.secret,Accept:'application/json'},redirect:'error',cache:'no-store',signal:controller.signal});
   if(response.status!==200){await response.body?.cancel().catch(()=>{});if(response.status===401)return result('invalid_key',false);if(response.status===403)return result('forbidden');if(response.status===429)return result('rate_limited');return unavailableProviderCheck();}
   const payload=await boundedJson(response);
   if(payload?.object!=='list'||!Array.isArray(payload.data)||payload.data.length>1000||!payload.data.every(row=>row&&typeof row.id==='string'&&row.id.length<=200))return unavailableProviderCheck();
   const match=payload.data.some(row=>row.id===b.model&&row.active!==false);
   return result(match?'valid':'model_unavailable',true,match);
  }catch{return unavailableProviderCheck();}finally{clearTimeout(timer);busy=false;}
 };
}
