/* Server-only routing core. No credentials, network destinations or persistent
 * storage are exposed to the public bundle. The caller MUST use a transactional
 * reserve operation and authenticated administrative control. */
export const families = Object.freeze(['openai','gemini','xai','groq','huggingface']);
const positive = n=>Number.isSafeInteger(n)&&n>0;
const available = (cap, used, amount)=>positive(cap)&&Number.isSafeInteger(used)&&used>=0&&used+amount<=cap;
export function chooseProviders(providers, estimate, now=Date.now()) {
 if(!positive(estimate))return [];
 return providers.filter(p=>families.includes(p.family)&&p.enabled===true&&(!p.cooldownUntil||p.cooldownUntil<=now)&&available(p.dailyRequests,p.usedRequests,1)&&available(p.dailyTokens,p.usedTokens,estimate)&&available(p.minuteRequests,p.usedMinute,1))
 .sort((a,b)=>(a.priority??100)-(b.priority??100)||a.usedRequests/a.dailyRequests-b.usedRequests/b.dailyRequests||String(a.id).localeCompare(String(b.id)));
}
export function publicQuota(snapshot, now=Date.now()) {
 if(!snapshot||!Number.isSafeInteger(snapshot.requestsRemaining)||snapshot.requestsRemaining<0||!Number.isSafeInteger(snapshot.tokensRemaining)||snapshot.tokensRemaining<0||!Number.isFinite(snapshot.resetAt)||snapshot.resetAt<=now)return {status:'unavailable'};
 return {status:snapshot.requestsRemaining&&snapshot.tokensRemaining?'ready':'quota',requestsRemaining:snapshot.requestsRemaining,tokensRemaining:snapshot.tokensRemaining,resetAt:snapshot.resetAt};
}
// Storage is authoritative: reserve must atomically check all global/account/provider
// limits and create an idempotent reservation, or return null. Each attempted
// upstream call consumes a request. Never release an uncertain token charge.
export async function routeQuestion({providers,estimate,requestId,question,reserve,send,settle,cooldown,now=Date.now()}) {
 if(typeof question!=='string'||!question.trim()||question.length>300||typeof requestId!=='string'||!requestId||!positive(estimate))return {status:'unavailable'};
 const candidates=chooseProviders(providers,estimate,now).slice(0,3);
 for(const p of candidates){
  const reservation=await reserve({providerId:p.id,requestId,estimate});
  if(!reservation)continue;
  let result;
  try { result=await send({provider:p,reservation,question}); } catch { await settle(reservation,{status:'uncertain'});return {status:'unavailable'}; }
  await settle(reservation,result);
  if(result.status==='ready'&&typeof result.answer==='string'&&result.answer.trim())return {status:'ready',answer:result.answer};
  if(result.status==='rate_limited'||result.status==='unavailable'){
   await cooldown(p.id,Math.max(now+60000,Number.isFinite(result.retryAt)?result.retryAt:0));continue;
  }
  // Do not retry authentication errors, content rejection or unknown outcomes.
  return {status:'unavailable'};
 }
 return {status:'quota'};
}
