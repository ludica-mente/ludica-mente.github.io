import test from 'node:test';
import assert from 'node:assert/strict';
import {providerImportTemplate,parseProviderImport} from './providerImport';
test('template imports only disabled drafts with blank credentials and conservative limits',()=>{
 const rows=parseProviderImport(JSON.stringify(providerImportTemplate()));
 assert.equal(rows.length,4);
 assert.ok(rows.every(r=>r.apiKey===''&&r.caps.dailyRequests===10&&r.maxConcurrent===1));
 assert.equal(rows.some(r=>r.family==='gemini'),true);
});
test('reject unsupported schemas, endpoints, unsafe or duplicate rows',()=>{
 const t=providerImportTemplate();
 assert.throws(()=>parseProviderImport(JSON.stringify({...t,version:2})));
 assert.throws(()=>parseProviderImport(JSON.stringify({...t,providers:[{...t.providers[0],endpoint:'https://example.invalid'}]})));
 assert.throws(()=>parseProviderImport(JSON.stringify({...t,providers:[t.providers[0],t.providers[0]]})));
 assert.throws(()=>parseProviderImport(JSON.stringify({...t,providers:[{...t.providers[0],apiKey:'        '}]})));
 assert.throws(()=>parseProviderImport(JSON.stringify({...t,providers:[{...t.providers[0],enabled:true}]})));
});
test('reject conflicting quota groups and over-limit values',()=>{
 const t=providerImportTemplate();
 assert.throws(()=>parseProviderImport(JSON.stringify({...t,providers:[t.providers[0],{...t.providers[1],group:t.providers[0].group,caps:{...t.providers[1].caps,dailyRequests:20}}]})));
 assert.throws(()=>parseProviderImport(JSON.stringify({...t,providers:[{...t.providers[0],maxOutputTokens:513}]})));
});
test('accept filled keys without ever requiring keys for unused integrations',()=>{
 const t=providerImportTemplate();t.providers[0].apiKey='fixture-only-not-real';
 const rows=parseProviderImport(JSON.stringify(t));assert.equal(rows.filter(r=>r.apiKey).length,1);
});
