// Lab-only fielded ranker. Only returns a proposal, never an unconfirmed material.
import {begin,confirm} from '../pipeline/scope.mjs';
export const candidates=[];
for(const field of ['text','descriptor','language','centroid'])for(const threshold of [.78,.80,.82,.84])for(const margin of [.005,.01,.02,.03])candidates.push({field,threshold,margin});
for(const field of ['learned0','learned1','learned2'])for(const threshold of [.60,.70,.80,.90])for(const margin of [.05,.10,.20,.30])candidates.push({field,threshold,margin});
for(const field of ['fusion','semanticFusion','consensus'])for(const threshold of [.40,.50,.60,.70])for(const margin of [.05,.10,.20,.30])candidates.push({field,threshold,margin});
for(const threshold of [.50,.75,1])for(const margin of [.25,.50])candidates.push({field:'agreement',threshold,margin});
function fieldScore(x,field){return field==='mix'?.5*x.title+.5*x.text:field==='descriptorMix'?.5*x.descriptor+.5*x.text:x[field];}
export function createSession(catalog,config){
 const snapshot=JSON.parse(JSON.stringify(catalog));let seq=0,current=null;
 if(!candidates.some(c=>c.field===config.field&&c.threshold===config.threshold&&c.margin===config.margin))throw Error('invalid config');
 const fail=(reason)=>({state:'refuse',reason});
 function start(question,intent,theme,opts={}){
  current=null;
  const pending=begin({question,intent,theme,engineApproved:opts.simulateApproved===true,mode:opts.mode??'no-ai',catalogVersion:snapshot.version});
  if(pending.state!=='confirm')return pending;
  current={id:++seq,pending};return {state:'confirm',id:current.id,theme,version:snapshot.version};
 }
 function propose(id,theme,version,accepted,scores){
  const old=current;current=null;
  if(!old||old.id!==id)return fail('session');
  const ready=confirm(old.pending,{theme,catalogVersion:version,accepted});
  if(ready.state!=='ready')return ready;
  const allowed=snapshot.items.filter(x=>x.approved===true&&x.theme===theme&&typeof x.id==='string'&&typeof x.title==='string'&&typeof x.text==='string'&&x.text.length>0&&x.text.length<=1000);
  if(new Set(snapshot.items.map(x=>x.id)).size!==snapshot.items.length||!Array.isArray(scores)||scores.length!==allowed.length||scores.some(x=>!x||!allowed.some(y=>y.id===x.id)||['title','text','combined','descriptor','language','centroid','lexical','learned0','learned1','learned2','agreement','fusion','semanticFusion','consensus'].some(k=>!Number.isFinite(x[k])||Math.abs(x[k])>1))||new Set(scores.map(x=>x.id)).size!==scores.length)return fail('ranking');
  const ranked=scores.map(x=>({id:x.id,score:fieldScore(x,config.field)})).sort((a,b)=>b.score-a.score);
  if(!ranked.length||ranked[0].score<config.threshold)return {state:'clarify',reason:'relevance'};
  if(ranked.length>1&&ranked[0].score-ranked[1].score<config.margin)return {state:'clarify',reason:'ambiguous'};
  const item=allowed.find(x=>x.id===ranked[0].id);
  current={id:old.id,proposal:item,theme,version};
  return {state:'proposal',id:old.id,materialId:item.id,title:item.title,theme,version};
 }
 function acceptMaterial(id,materialId,version,accepted){
  const old=current;current=null;
  if(!old||old.id!==id||!old.proposal||old.proposal.id!==materialId||old.version!==version||accepted!==true)return fail('material-confirmation');
  const i=old.proposal;return Object.freeze({state:'material',id:i.id,text:i.text,theme:i.theme,version});
 }
 return Object.freeze({start,propose,acceptMaterial,cancel(){current=null;}});
}
