import test from 'node:test';import assert from 'node:assert/strict';
import {offlineBridge,boundedSelection,selectionIndex} from './offline-bridge.mjs';
import {sha256} from './installer.mjs';
import {createOfflineController} from './offline-controller.mjs';
import {APPROVED_MODELS} from './approved-models.mjs';
test('empty production allowlist; cache-only bridge accepts exact verified bytes and never falls back',async()=>{
 assert.equal(APPROVED_MODELS.length,0);
 const data=new Uint8Array([1,2,3]);const origin='https://fixture.invalid';
 const manifest={id:'fixture-only',approved:true,revision:'a'.repeat(64),totalBytes:3,files:[{name:'a.bin',url:origin+'/a.bin',bytes:3,sha256:await sha256(data)}]};
 let ready=true,stored=data;
 const b=offlineBridge({manifest,origin,store:{ready:async()=>ready,read:async()=>stored}});
 assert.deepEqual(new Uint8Array(await (await b.fetchLocal(b.base+'a.bin')).arrayBuffer()),data);
 for(const url of [origin+'/a.bin',b.base+'b.bin',b.base+'a.bin?extra=1'])await assert.rejects(b.fetchLocal(url),/not permitted/);
 await assert.rejects(b.fetchLocal(b.base+'a.bin',{method:'POST'}),/blocked/);
 await assert.rejects(b.fetchLocal(b.base+'a.bin',{headers:{Range:'bytes=0-1'}}),/blocked/);
 stored=new Uint8Array([0,0,0]);await assert.rejects(b.fetchLocal(b.base+'a.bin'),/integrity/);
 ready=false;await assert.rejects(b.fetchLocal(b.base+'a.bin'),/incomplete/);
});
test('bounded approved excerpt selection; arbitrary model output never displayed',()=>{
 const d=[{title:'Rotina',text:'Texto aprovado.',approved:true},{title:'Escola',text:'Outro texto.',approved:true}];
 assert.equal(boundedSelection('rotina',d).max_tokens,8);assert.equal(selectionIndex('2',2),1);
 for(const s of ['3','1 e 2','resposta livre','0','<think>1</think>'])assert.equal(selectionIndex(s,2),null);
 assert.throws(()=>boundedSelection('rotina',[d[0],{...d[1],approved:false}]));
});
test('controller rate limits, cancels on hidden, closes worker and refuses reuse',async()=>{
 let visible=true,terminated=0,time=100000,requests=0;const events=new EventTarget();
 const ctrl=createOfflineController({events,visible:()=>visible,now:()=>time,createWorker:()=>({terminate(){terminated++;},postMessage(m){requests++;if(m.action==='load')queueMicrotask(()=>this.onmessage({data:{id:m.id,status:'loaded'}}));}})});
 assert.equal((await ctrl.load('fixture')).status,'loaded');
 const p=ctrl.select('rotina',[]);assert.equal((await ctrl.select('rotina',[])).status,'blocked');
 visible=false;events.dispatchEvent(new Event('visibilitychange'));assert.equal((await p).status,'cancelled');assert.equal(terminated,1);
 visible=true;assert.equal((await ctrl.select('rotina',[])).status,'blocked');ctrl.close();assert.equal((await ctrl.load('fixture')).status,'blocked');assert.equal(requests,2);
});
