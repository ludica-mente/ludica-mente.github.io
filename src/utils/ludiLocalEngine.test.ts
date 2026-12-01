import test from 'node:test';import assert from 'node:assert/strict';
import {rankLocally,localModelReady} from './ludiLocalEngine';import type {KnowledgeDoc} from './knowledgeSearch';
const d=(id:string):KnowledgeDoc=>({id,kind:'artigo',title:'Rotina '+id,summary:'Orientação publicada',body:'',route:'artigo:'+id,badge:'Artigo'});
test('model never auto-installs, runs one bounded selection, destroys session, falls back when hidden or cancelled',async()=>{
 const g=globalThis as any;const priorNav=Object.getOwnPropertyDescriptor(g,'navigator'),priorDoc=Object.getOwnPropertyDescriptor(g,'document'),priorModel=Object.getOwnPropertyDescriptor(g,'LanguageModel'),priorNow=Date.now;
 let now=1_000_000,created=0,destroyed=0,prompted=0,availability='downloadable',hidden=false,delay=false;
 Object.defineProperty(g,'navigator',{configurable:true,value:{onLine:true,deviceMemory:4}});
 Object.defineProperty(g,'document',{configurable:true,value:{get visibilityState(){return hidden?'hidden':'visible'}}});
 Object.defineProperty(g,'LanguageModel',{configurable:true,value:{availability:async()=>availability,create:async()=>{created++;return {destroy:()=>{destroyed++},prompt:async(p:string,{signal}:{signal:AbortSignal})=>{prompted++;assert.ok(p.length<2000);if(delay)return new Promise<string>((_,reject)=>signal.addEventListener('abort',()=>reject(Error('aborted')),{once:true}));return '2';}}}}});
 Date.now=()=>now;
 try{
  const docs=[d('a'),d('b'),d('c'),d('d')];
  assert.equal(await localModelReady(),false);assert.equal((await rankLocally('rotina',docs))?.id,'a');assert.equal(created,0);
  availability='available';now+=16000;assert.equal(await localModelReady(),true);
  assert.equal((await rankLocally('rotina',docs.slice(0,1)))?.id,'a');assert.equal(created,0);
  assert.equal((await rankLocally('rotina',docs))?.id,'b');assert.equal(created,1);assert.equal(destroyed,1);
  assert.equal((await rankLocally('rotina',docs))?.id,'a');assert.equal(prompted,1);
  now+=16000;hidden=true;assert.equal((await rankLocally('rotina',docs))?.id,'a');assert.equal(created,1);
  hidden=false;delay=true;const ctrl=new AbortController();const pending=rankLocally('rotina',docs,ctrl.signal);
  await new Promise(r=>setTimeout(r,10));assert.equal(created,2);assert.equal(prompted,2);
  assert.equal((await rankLocally('rotina',docs))?.id,'a');ctrl.abort();assert.equal((await pending)?.id,'a');assert.equal(destroyed,2);
 }finally{Date.now=priorNow;for(const [key,old] of [['navigator',priorNav],['document',priorDoc],['LanguageModel',priorModel]] as const){if(old)Object.defineProperty(g,key,old);else delete g[key];}}
});
