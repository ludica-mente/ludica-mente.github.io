import test from 'node:test';
import assert from 'node:assert/strict';
import { buildKnowledgeCatalog, searchPortalContent } from './knowledgeSearch';
import {requestSearchAssistance, type SearchProvider} from './searchAssistance';
const catalog=buildKnowledgeCatalog();
const signal=()=>new AbortController().signal;
test('static preview has no provider; local search still returns matches',async()=>{
  assert.deepEqual(await requestSearchAssistance('crise','pt-BR',catalog,signal()),{status:'unavailable'});
  assert.ok(searchPortalContent('crise',catalog).length);
});
test('quota is distinct from unavailable; local results survive both',async()=>{
  const quota:SearchProvider=async()=>({status:'quota',retryAt:12345});
  const broken:SearchProvider=async()=>{throw Error('offline')};
  assert.deepEqual(await requestSearchAssistance('escola','pt-BR',catalog,signal(),quota),{status:'quota',retryAt:12345});
  assert.deepEqual(await requestSearchAssistance('escola','pt-BR',catalog,signal(),broken),{status:'unavailable'});
  assert.ok(searchPortalContent('escola',catalog).length);
});
test('provider suggestions are limited to known catalog routes; aborted requests do not supply answers',async()=>{
  const provider:SearchProvider=async()=>({status:'ready',explanation:'Material do portal',routes:['artigo:crise','https://example.com','artigo:crise']});
  assert.deepEqual(await requestSearchAssistance('crise','pt-BR',catalog,signal(),provider),{status:'ready',explanation:'Material do portal',routes:['artigo:crise']});
  const ctrl=new AbortController();ctrl.abort();
  assert.deepEqual(await requestSearchAssistance('crise','pt-BR',catalog,ctrl.signal,provider),{status:'unavailable'});
});

test('cancellation does not wait for a provider that ignores abort',async()=>{
 const ctrl=new AbortController();const pending=requestSearchAssistance('crise','pt-BR',catalog,ctrl.signal,()=>new Promise(()=>{}));ctrl.abort();
 assert.deepEqual(await pending,{status:'unavailable'});
});
