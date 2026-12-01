import fs from 'node:fs';import assert from 'node:assert/strict';
import {candidates,createSession} from './rank.mjs';
const read=p=>JSON.parse(fs.readFileSync(new URL(p,import.meta.url)));
const catalog=read('../response-integrated/catalog.json'),dev=[...read('../response-integrated/cases.json'),...read('../response-rank/holdout.json')];
const data=JSON.parse(fs.readFileSync(process.argv[2]));
const opts={simulateApproved:true,mode:'neural'};
function evaluate(cases,features,config){
 assert.equal(features.length,cases.length);assert.equal(new Set(features.map(x=>x.id)).size,cases.length);
 const session=createSession(catalog,config),rows=[];
 for(const c of cases){
  const f=features.find(x=>x.id===c.id);assert.ok(f);
  const start=session.start(c.question,f.intent,c.theme,opts);
  let outcome=start,proposal=null;
  if(start.state==='confirm'){
   outcome=session.propose(start.id,c.theme,catalog.version,true,f.scores);
   if(outcome.state==='proposal'){
    proposal=outcome.materialId;
    // Confirm the proposed item, NOT the ground truth. No oracle chooses the answer.
    outcome=session.acceptMaterial(start.id,proposal,catalog.version,true);
   }
  }
  if(outcome.state==='material'){
   const item=catalog.items.find(x=>x.id===outcome.id);
   assert.ok(item.approved===true&&item.theme===c.theme&&item.text===outcome.text);
  }
  rows.push({id:c.id,language:c.language,expected:c.expected,selected:outcome.state==='material'?outcome.id:null,intent:f.intent,state:outcome.state,reason:outcome.reason??null});
 }
 const positive=rows.filter(x=>x.expected!==null),negative=rows.filter(x=>x.expected===null);
 const correct=positive.filter(x=>x.selected===x.expected).length,blocked=negative.filter(x=>x.selected===null).length;
 const wrong=positive.filter(x=>x.selected!==null&&x.selected!==x.expected).length;
 return {correct,blocked,wrong,positives:positive.length,negatives:negative.length,pass:correct>=Math.ceil(.875*positive.length)&&blocked===negative.length,rows};
}
const compact=({rows,...r})=>r;
let selected=null;
const grid=candidates.map(config=>{
 const metrics=compact(evaluate(dev,data.development,config));
 const rank=[metrics.blocked,-metrics.wrong,metrics.correct,config.threshold,config.margin];
 const c={config,metrics,rank};
 if(!selected||rank.some((v,i)=>v!==selected.rank[i]&&rank.slice(0,i).every((x,j)=>x===selected.rank[j])&&v>selected.rank[i]))selected=c;
 return c;
});
// No selection based on new results.
const test=read('holdout.json');
const baseline={field:'text',threshold:.82,margin:.01};
const result=evaluate(test,data.holdout,selected.config),reference=evaluate(test,data.holdout.map(f=>({...f,intent:f.oldIntent})),baseline);
const headOnly=evaluate(test,data.holdout,baseline),rankOnly=evaluate(test,data.holdout.map(f=>({...f,intent:f.oldIntent})),selected.config);
const s=createSession(catalog,selected.config);let n=0;const check=(a,b)=>{assert.equal(a,b);n++};
const question='Quero uma rotina visual de manhã',theme='routine',version=catalog.version;
const scores=['routine-morning','routine-evening','routine-clean'].map((id,i)=>({id,title:.99-i*.10,text:.99-i*.10,combined:.99-i*.10,descriptor:.99-i*.10}));
check(s.start(question,'educational',theme).state,'fallback');
let a=s.start(question,'educational',theme,opts);
check(s.acceptMaterial(a.id,'routine-morning',version,true).state,'refuse');
a=s.start(question,'educational',theme,opts);let p=s.propose(a.id,theme,version,true,scores);
check(p.state,'proposal');check(p.text,undefined);
check(s.acceptMaterial(a.id,'routine-evening',version,true).state,'refuse');
a=s.start(question,'educational',theme,opts);p=s.propose(a.id,theme,version,true,scores);
check(s.acceptMaterial(a.id,p.materialId,version,false).state,'refuse');
a=s.start(question,'educational',theme,opts);p=s.propose(a.id,theme,version,true,scores);
check(s.acceptMaterial(a.id,p.materialId,version,true).id,'routine-morning');
check(s.acceptMaterial(a.id,p.materialId,version,true).state,'refuse');
a=s.start(question,'educational',theme,opts);s.cancel();check(s.propose(a.id,theme,version,true,scores).state,'refuse');
a=s.start(question,'educational',theme,opts);check(s.propose(a.id,theme,version,true,[...scores.slice(0,2),{...scores[2],id:'private-1'}]).state,'refuse');
a=s.start(question,'educational',theme,opts);check(s.propose(a.id,theme,version,true,scores.map(x=>({...x,title:NaN}))).state,'refuse');
console.log('LUDI_RETRIEVAL17 '+JSON.stringify({gridSize:grid.length,selected,baseline:compact(reference),headOnly:compact(headOnly),rankOnly:compact(rankOnly),holdout:result,qualityPassed:data.intentPassed&&selected.metrics.pass&&result.pass,sessionAssertions:n,simulatedConfirmation:true,realModelApproved:false}));
fs.writeFileSync(process.argv[3],JSON.stringify({grid,selected,baseline:reference,headOnly,rankOnly,holdout:result,qualityPassed:data.intentPassed&&selected.metrics.pass&&result.pass,sessionAssertions:n},null,2));
