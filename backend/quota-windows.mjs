// Server-side UTC window arithmetic; configured schedules are verified by the operator.
const positive=n=>Number.isSafeInteger(n)&&n>0;
export function currentQuotaWindow(now,anchor,periodMs){
 if(!Number.isSafeInteger(now)||!Number.isSafeInteger(anchor)||!positive(periodMs)||now<anchor) return null;
 const index=Math.floor((now-anchor)/periodMs),start=anchor+index*periodMs,end=start+periodMs;
 if(!Number.isSafeInteger(start)||!Number.isSafeInteger(end))return null;
 return {start,end};
}
export function usageSnapshot(window,records,now,limits){
 if(!window||now<window.start||now>=window.end||!positive(limits.requests)||!positive(limits.tokens))return {status:'unavailable'};
 let requests=0,tokens=0;
 for(const row of records){
  if(row.windowStart!==window.start)continue;
  if(!positive(row.reservedTokens)||!['reserved','confirmed','uncertain'].includes(row.status))return {status:'unavailable'};
  requests++;
  tokens+=row.status==='confirmed'&&Number.isSafeInteger(row.actualTokens)&&row.actualTokens>=0?Math.max(row.actualTokens,0):row.reservedTokens;
 }
 if(!Number.isSafeInteger(tokens))return {status:'unavailable'};
 const requestsRemaining=Math.max(0,limits.requests-requests),tokensRemaining=Math.max(0,limits.tokens-tokens);
 return {status:requestsRemaining&&tokensRemaining?'ready':'quota',requestsRemaining,tokensRemaining,resetAt:window.end};
}
