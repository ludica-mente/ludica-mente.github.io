import test from 'node:test';
import assert from 'node:assert/strict';
import {createServer} from 'vite';

const json=(body:unknown,status=200)=>new Response(JSON.stringify(body),{status,headers:{'content-type':'application/json'}});
const login=(token:string)=>json({access_token:token,expires_in:3600});
function deferred<T>(){let resolve!:(value:T)=>void;const promise=new Promise<T>(next=>{resolve=next;});return {promise,resolve};}

test('discard replies across sign-in changes and keep error details private',async()=>{
 const prior=globalThis.fetch;
 const originalUrl=process.env.VITE_LUDI_SUPABASE_URL;
 const originalKey=process.env.VITE_LUDI_SUPABASE_PUBLISHABLE_KEY;
 process.env.VITE_LUDI_SUPABASE_URL='https://fixture.supabase.co';
 process.env.VITE_LUDI_SUPABASE_PUBLISHABLE_KEY='sb_publishable_fixture';
 const vite=await createServer({server:{middlewareMode:true,hmr:false},appType:'custom'});
 try{
  const auth=await vite.ssrLoadModule('/src/utils/ludiRemote.ts');
  assert.equal(auth.remoteConfigured,true);
  let pending=deferred<Response>();
  globalThis.fetch=async(input,init)=>{
   assert.equal(new URL(String(input)).origin,'https://fixture.supabase.co');
   return JSON.parse(String(init?.body)).email==='old@fixture.test'?pending.promise:login('current');
  };
  const old=auth.signIn('old@fixture.test','fixture-only').then(()=>null,(e:unknown)=>e);
  await auth.signIn('new@fixture.test','fixture-only');
  pending.resolve(login('old'));
  assert.match(String(await old),/Sessão alterada/);
  let oldSignal:AbortSignal|null|undefined;
  pending=deferred<Response>();
  globalThis.fetch=async(input,init)=>{
   const u=new URL(String(input));
   assert.equal(u.origin,'https://fixture.supabase.co');
   if(u.pathname.includes('/token'))return login('second');
   if(new Headers(init?.headers).get('Authorization')==='Bearer current'){
    oldSignal=init?.signal;return pending.promise;
   }
   return json({admin:false});
  };
  const previous=auth.remoteStatus().then(()=>null,(e:unknown)=>e);
  await auth.signIn('second@fixture.test','fixture-only');
  assert.equal(oldSignal?.aborted,true);
  pending.resolve(json({ref:'private-test-value'},401));
  assert.match(String(await previous),/Sessão alterada/);
  assert.equal(auth.signedIn(),true);
  assert.deepEqual(await auth.remoteStatus(),{admin:false});
  globalThis.fetch=async()=>json({ref:'not-a-correlation-id'},403);
  await assert.rejects(auth.remoteStatus(),{message:'Solicitação não concluída.'});
 }finally{
  globalThis.fetch=prior;
  if(originalUrl===undefined)delete process.env.VITE_LUDI_SUPABASE_URL;else process.env.VITE_LUDI_SUPABASE_URL=originalUrl;
  if(originalKey===undefined)delete process.env.VITE_LUDI_SUPABASE_PUBLISHABLE_KEY;else process.env.VITE_LUDI_SUPABASE_PUBLISHABLE_KEY=originalKey;
  await vite.close();
 }
});
