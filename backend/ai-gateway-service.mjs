import {chooseProviders} from './ludi-router.mjs';
import {sendProvider} from './provider-adapters.mjs';
import {makeReservation,circuitAfter} from './ai-gateway-policy.mjs';
import {exactTopic,chooseExcerpt} from '../shared/ludi-content-scope.mjs';

// Runtime-neutral orchestration. All store methods must implement transactional,
// durable semantics before deployment. No default in-memory production store.
const result=(status,extra={})=>({status,...extra});
export async function runGateway({request,store,retrieveApproved,estimateTokens,openSecret,fetcher=fetch,approvedEndpoints=[],clock=Date.now}){
 if(!request||typeof request.id!=='string'||!/^[a-zA-Z0-9_-]{16,120}$/.test(request.id)||typeof request.question!=='string'||!request.question.trim()||request.question.length>300||!store)return result('unavailable');
 // The request actor, eligibility and session are derived on the server.
 // Do not accept client-supplied role, limits, content or destinations.
 const topic=exactTopic(request.question);if(!topic)return result('out_of_scope');
 const methods=['authorize','beginRequest','finishRequest','listCandidates','reserve','settle','updateHealth'];
 if(methods.some(k=>typeof store[k]!=='function')||[retrieveApproved,estimateTokens,openSecret].some(f=>typeof f!=='function'))return result('unavailable');
 let begun=false,final=result('unavailable');
 try{
  const actor=await store.authorize(request.session);
  if(!actor?.eligible||!actor?.sessionId||!actor?.consentVerified)return result('unavailable');
  const lease=await store.beginRequest({id:request.id,actor});
  if(lease?.accepted!==true)return result('unavailable');
  begun=true;
  const docs=await retrieveApproved(topic.label,actor);
  if(!Array.isArray(docs)||!docs.length||docs.some(d=>d.approved!==true||typeof d.text!=='string'||typeof d.id!=='string'))return final=result('no_context');
  const context=JSON.stringify(docs.slice(0,5).map(d=>({id:d.id,text:d.text.slice(0,900)})));
  if(context.length>6000)return final=result('unavailable');
  const snapshot=await store.listCandidates(actor);
  if(!snapshot||!Array.isArray(snapshot.providers))return final=result('unavailable');
  // Estimate individually: models can have different tokenizers.
  const candidates=[];
  for(const provider of snapshot.providers.slice(0,100)){
   if(provider.enabled!==true||provider.zeroChargeVerified!==true||provider.modelApproved!==true||provider.circuitOpen===true)continue;
   const estimate=await estimateTokens({provider,question:request.question,context});
   if(!Number.isSafeInteger(estimate)||estimate<=0||estimate<provider.maxOutputTokens)continue;
   if(!makeReservation({...provider.scopes,extraScopes:[provider.scopes?.['user-account'],provider.scopes?.['user-model']].filter(Boolean),estimate,now:clock()}).ok)continue;
   candidates.push({...provider,estimate});
  }
  // Filter with each candidate's own estimate; sort only already eligible deployments.
  const eligible=candidates.filter(p=>chooseProviders([p],p.estimate,clock()).length===1);
  const selected=chooseProviders(eligible,1,clock(),snapshot.strategy);
  let attempted=false,dispatches=0;const rateLimitedGroups=new Set();
  for(const provider of selected){
   if(dispatches>=3)break;
   if(provider.quotaGroupId&&rateLimitedGroups.has(provider.quotaGroupId))continue;
   // Atomic reserve must re-read all scopes under lock, grant one-time dispatch,
   // validate immutable deployment revision and reserve concurrency.
   const reservation=await store.reserve({requestId:request.id,actor,providerId:provider.id,revision:provider.revision,estimate:provider.estimate});
   if(reservation?.authorized!==true||reservation.providerId!==provider.id||reservation.estimate!==provider.estimate)continue;
   attempted=true;dispatches++;
   let outcome;
   try{
    const key=await openSecret(reservation);
    outcome=await sendProvider({provider,key,reservation,question:topic.label,context,approvedEndpoints,fetcher});
   }catch{outcome=result('uncertain');}
   // Never retry a call whose outcome or settlement could not be confirmed.
   const settled=await store.settle(reservation,{status:outcome.status,actualTokens:outcome.actualTokens,retryAt:outcome.retryAt});
   if(settled!==true)return final=result('unavailable');
   await store.updateHealth(provider.id,circuitAfter(provider.health,outcome,clock()));
   if(outcome.status==='ready'){const chosen=chooseExcerpt(outcome.answer,docs.slice(0,5));return final=chosen?result('ready',{answer:chosen.text.slice(0,900),sourceIds:[chosen.id]}):result('no_context');}
   if(outcome.status!=='rate_limited')return final=result('unavailable');
   // Other keys sharing the same account must not bypass a rate limit.
   if(provider.quotaGroupId)rateLimitedGroups.add(provider.quotaGroupId);else break;
  }
  return final=result(attempted?'unavailable':'quota');
 }catch{return final=result('unavailable');}
 finally{
  if(begun){try{await store.finishRequest(request.id,final.status);}catch{/* Leave durable lease for reconciliation; no redispatch. */}}
 }
}
