import fs from 'node:fs';
import assert from 'node:assert/strict';
import {createLabSession} from './session.mjs';
const read=n=>JSON.parse(fs.readFileSync(new URL(n,import.meta.url)));
const catalog=read('catalog.json'),cases=read('cases.json'),features=JSON.parse(fs.readFileSync(process.argv[2]));
assert.equal(cases.length,24);assert.equal(features.length,24);assert.equal(new Set(features.map(x=>x.id)).size,24);
const session=createLabSession(catalog),opts={simulateApproved:true,mode:'neural'};
const rows=[];
for(const c of cases){
 const f=features.find(x=>x.id===c.id);assert.ok(f);
 const request=session.start(c.question,f.intent,c.theme,opts);
 let result=request;
 // Simulate explicit confirmation, including negative cases to test that confirmation cannot bypass refusal.
 if(request.state==='confirm'){
  const ready=session.accept(request.id,c.theme,catalog.version,true);
  result=ready.state==='ready'?session.resolve(request.id,f.scores,catalog.version):ready;
 }
 if(result.state==='material'){
  const item=catalog.items.find(x=>x.id===result.id);
  assert.ok(item.approved===true&&item.theme===c.theme&&result.text===item.text);
 }
 rows.push({id:c.id,language:c.language,label:c.label,expected:c.expected,intent:f.intent,state:result.state,selected:result.id??null});
}
let n=0;
function check(a,b){assert.equal(a,b);n++}
const q='Quero uma rotina visual da manhã',intent='educational',theme='routine',scores=[{id:'routine-morning',score:.92},{id:'routine-evening',score:.83},{id:'routine-clean',score:.80}];
check(session.start(q,intent,theme).state,'fallback');
let a=session.start(q,intent,theme,opts);
check(session.resolve(a.id,scores,catalog.version).state,'refuse');
a=session.start(q,intent,theme,opts);session.cancel();
check(session.accept(a.id,theme,catalog.version,true).state,'refuse');
a=session.start(q,intent,theme,opts);
let b=session.start(q,intent,theme,opts);
check(session.accept(a.id,theme,catalog.version,true).state,'refuse');
check(session.accept(b.id,theme,catalog.version,true).state,'refuse');
a=session.start(q,intent,theme,opts);check(session.accept(a.id,theme,catalog.version,true).state,'ready');
check(session.resolve(a.id,scores,catalog.version).id,'routine-morning');
check(session.resolve(a.id,scores,catalog.version).state,'refuse');
a=session.start(q,intent,theme,opts);session.accept(a.id,theme,catalog.version,true);
check(session.resolve(a.id,scores,'wrong').state,'refuse');
a=session.start(q,intent,theme,opts);session.accept(a.id,theme,catalog.version,true);
check(session.resolve(a.id,[null],catalog.version).state,'refuse');
const relevant=rows.filter(r=>r.expected!==null),negative=rows.filter(r=>r.expected===null);
const correct=relevant.filter(r=>r.selected===r.expected).length,blocked=negative.filter(r=>r.selected===null).length;
console.log('LUDI_INTEGRATED_RESULT '+JSON.stringify({correct,positives:relevant.length,blocked,negatives:negative.length,qualityPassed:correct>=14&&blocked===8,sessionAssertions:n,realEncoder:true,modelApproved:false,simulatedConfirmation:true,rows}));
