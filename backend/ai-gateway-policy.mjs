// Pure policy functions: actual counters/leases must be supplied by a transaction.
const integer=n=>Number.isSafeInteger(n)&&n>=0;
export function checkLimits(limits,counters,estimate,now){
 if(!Number.isSafeInteger(estimate)||estimate<1||!integer(now)||!Array.isArray(limits)||!limits.length||!Array.isArray(counters))return {ok:false,reason:'unknown'};
 const ids=new Set();
 for(const limit of limits){
  if(!limit||typeof limit.id!=='string'||ids.has(limit.id)||!integer(limit.requests)||limit.requests===0||!integer(limit.tokens)||limit.tokens===0||!integer(limit.startsAt)||!integer(limit.endsAt)||limit.startsAt>now||limit.endsAt<=now)return {ok:false,reason:'unknown'};
  ids.add(limit.id);
  const matches=counters.filter(c=>c.id===limit.id&&c.startsAt===limit.startsAt);
  if(matches.length!==1)return {ok:false,reason:'unknown'};
  const c=matches[0];
  if(!integer(c.requests)||!integer(c.tokens))return {ok:false,reason:'unknown'};
  if(c.requests>=limit.requests||estimate>limit.tokens-c.tokens)return {ok:false,reason:'quota',resetAt:limit.endsAt};
 }
 return {ok:true};
}
export function circuitAfter(previous,result,now){
 const failures=integer(previous?.failures)?previous.failures:0;
 if(result?.status==='ready')return {failures:0,openUntil:0,disabled:false};
 if(result?.status==='auth_error')return {failures:failures+1,openUntil:0,disabled:true};
 if(result?.status==='rate_limited')return {failures:failures+1,openUntil:Math.max(now+60000,Number.isFinite(result.retryAt)?result.retryAt:0),disabled:false};
 if(result?.status==='uncertain'){const count=Math.min(failures+1,16);return {failures:count,openUntil:now+Math.min(900000,15000*2**Math.min(count,6)),disabled:false};}
 return {failures,openUntil:previous?.openUntil??0,disabled:previous?.disabled===true};
}
// No tokens estimated from character counts for billing: the caller must provide
// a verified provider tokenizer/upper bound, including prompt and output.
export function makeReservation({global,session,account,model,estimate,now,extraScopes=[]}){
 const scopes=[global,session,account,model,...extraScopes];
 if(scopes.some(s=>!s||!Array.isArray(s.limits)||!s.limits.length))return {ok:false,reason:'unknown'};
 return checkLimits(scopes.flatMap(s=>s.limits),scopes.flatMap(s=>s.counters??[]),estimate,now);
}
