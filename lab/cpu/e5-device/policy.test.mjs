import assert from 'node:assert/strict';import {decide,execute,RELEASE_APPROVED} from './policy.mjs';
const base={visible:true,secure:true,wasm:true,worker:true,memory:4,threads:4,installed:true,online:false};
let total=0,lab=0;
for(const memory of [null,1,1.5,2,3,4,8,12])for(const mode of ['no-ai','local','auto','cloud'])for(const consent of [false,true])for(const experimental of [false,true])for(const secure of [false,true])for(const wasm of [false,true])for(const worker of [false,true])for(const visible of [false,true])for(const installed of [false,true])for(const online of [false,true]){
 const p=decide({...base,memory,secure,wasm,worker,visible,installed,online},{mode,consent,lab:experimental});
 const expected=memory!==null&&memory>2&&['local','auto'].includes(mode)&&consent&&experimental&&secure&&wasm&&worker&&visible&&installed&&!online;
 assert.equal(p.engine,expected?'e5-lab':'library');assert.equal(p.network,false);assert.equal(p.download,false);total++;lab+=Number(expected);
}
assert.equal(RELEASE_APPROVED,false);
let calls=0,fallbacks=0;
const neural=async()=>{calls++;throw Error('synthetic allocation failure')},library=async()=>{fallbacks++;return 'library'};
for(const mode of ['no-ai','local','auto','cloud'])assert.equal((await execute(base,{mode,consent:true,lab:false},neural,library)).value,'library');
assert.equal(calls,0);
const x=await execute(base,{mode:'local',consent:true,lab:true},neural,library);
assert.equal(x.plan.reason,'engine-failed');assert.equal(calls,1);assert.equal(fallbacks,5);
for(const threads of [null,0,NaN,-1])assert.equal(decide({...base,threads},{mode:'local',lab:true,consent:true}).engine,'library');
console.log('LUDI_DEVICE26_MATRIX '+JSON.stringify({total,lab,fallback:total-lab,failedEngineFallback:true,productionApproved:false,remoteCalls:0,downloadCalls:0}));
