import test from 'node:test';import assert from 'node:assert/strict';
import {createLudiHandler} from './ludi-http.mjs';
const id='11111111-1111-4111-8111-111111111111',sessionId='22222222-2222-4222-8222-222222222222',origin='https://ludica-mente.github.io';
const req=action=>new Request(origin,{method:'POST',headers:{origin,authorization:'Bearer synthetic.fixture.signature','content-type':'application/json'},body:JSON.stringify({action})});
function fixture({allowed=true,aal='aal2',enabled=true,admin=true,eligible=false,roles=[]}={}){
 const gates=[],operations=[];
 const handler=createLudiHandler({origins:[origin],authenticate:async()=>({id,aal,sessionId,issuedAt:2000,expiresAt:5600}),storeFor:()=>({access:async()=>({admin,roles,eligible}),gap:async(...a)=>{operations.push(a);return {}},admin:async(...a)=>{operations.push(a);return {}}}),adminSessionGateEnabled:enabled,adminSessionGate:async(u,action)=>{assert.equal(u.sessionId,sessionId);gates.push(action);return {allowed};}});
 return {handler,gates,operations};
}
test('privileged status, provider reads and touch/end check server gate; no change when disabled',async()=>{
 const f=fixture();
 const s=await (await f.handler(req('status'))).json();assert.equal(s.adminSessionGate,true);assert.equal(s.admin,true);
 assert.equal((await f.handler(req('providers'))).status,200);
 assert.equal((await f.handler(req('session_touch'))).status,200);assert.equal((await f.handler(req('session_end'))).status,200);
 assert.deepEqual(f.gates,['check','check','touch','end']);
 const off=fixture({enabled:false});assert.equal((await (await off.handler(req('status'))).json()).adminSessionGate,false);assert.equal(off.gates.length,0);
});
test('idle/revoked/invalid gate refuses privileged status and action without weakening MFA or role checks',async()=>{
 const f=fixture({allowed:false});assert.equal((await f.handler(req('status'))).status,401);assert.equal((await f.handler(req('providers'))).status,401);assert.equal(f.operations.length,0);
 const m=fixture({aal:'aal1'});assert.equal((await (await m.handler(req('status'))).json()).mfaRequired,true);assert.equal((await m.handler(req('providers'))).status,403);assert.equal(m.gates.length,0);
});
test('expired session blocks administrative upload and PDF before storage side effects',async()=>{
 const f=fixture({allowed:false});
 const upload=new Request(origin+'?material='+id+'&revision=1',{method:'POST',headers:{origin,authorization:'Bearer synthetic.fixture.signature','content-type':'application/pdf'},body:'%PDF-fixture'});
 assert.equal((await f.handler(upload)).status,401);
 assert.equal((await f.handler(req('file_download'))).status,401);
 assert.equal(f.operations.length,0);
});

test('ordinary eligible accounts do not use the administrative gate; delegated admin remains guarded',async()=>{
 const ordinary=fixture({allowed:false,aal:'aal1',admin:false,eligible:true});
 const status=await (await ordinary.handler(req('status'))).json();assert.equal(status.adminSessionGate,false);assert.equal(status.eligible,true);
 const gap=new Request(origin,{method:'POST',headers:{origin,authorization:'Bearer synthetic.fixture.signature','content-type':'application/json'},body:JSON.stringify({action:'gap_submit',consent:true,topic:'rotina',reason:'missing'})});
 assert.equal((await ordinary.handler(gap.clone())).status,200);assert.equal((await ordinary.handler(req('providers'))).status,403);assert.equal(ordinary.gates.length,0);
 const delegate=fixture({allowed:false,admin:false,roles:['editorial']});assert.equal((await delegate.handler(req('status'))).status,401);assert.equal(delegate.gates.length,1);
 const mixed=fixture({allowed:false,eligible:true});assert.equal((await mixed.handler(gap.clone())).status,200);assert.equal(mixed.gates.length,0);assert.equal((await mixed.handler(req('providers'))).status,401);
});
