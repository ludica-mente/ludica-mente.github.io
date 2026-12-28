import test from 'node:test';
import assert from 'node:assert/strict';
import {ADMIN_IDLE_MS,boundedTokenExpiry,activeRemoteSession,createTabSessionVault,idleValid,validAdminTabSession,type TabKeyStore} from './adminTabSession';
const start=1_800_000_000_000;
function jwt(aal='aal2',exp=(start/1000)+3600){return btoa('{"alg":"HS256"}').replace(/=+$/,'')+'.'+btoa(JSON.stringify({aal,exp,iat:start/1000,role:'authenticated',sub:'11111111-1111-4111-8111-111111111111',session_id:'22222222-2222-4222-8222-222222222222'})).replace(/=+$/,'')+'.syntheticSignature';}
const session={token:jwt(),expires:start+3600000,lastActivity:start};
function fixture(){let now=start;const data=new Map<string,string>(),records=new Map<string,any>();
 const storage={getItem:(k:string)=>data.get(k)??null,setItem:(k:string,v:string)=>{data.set(k,v)},removeItem:(k:string)=>{data.delete(k)}};
 const keys:TabKeyStore={get:async id=>records.get(id),put:async r=>{records.set(r.id,r)},remove:async id=>{records.delete(id)},prune:async t=>{for(const [id,r] of records)if(r.expires<=t)records.delete(id)}};
 return {data,records,storage,keys,setNow:(v:number)=>now=v,create:(ns='fixture')=>createTabSessionVault({namespace:ns,storage,keys,cryptoApi:crypto,clock:()=>now})};
}
test('strict idle boundary and token expiry, no automatic renewal or future client timestamp',()=>{
 assert.equal(idleValid(session,start+ADMIN_IDLE_MS-1000),true);assert.equal(idleValid(session,start+ADMIN_IDLE_MS),false);
 assert.equal(idleValid({...session,lastActivity:start+1},start),false);
 assert.equal(validAdminTabSession({...session,token:jwt('aal1')},start),false);
 assert.equal(validAdminTabSession({...session,expires:start+3600001},start),false);
 assert.equal(boundedTokenExpiry(jwt('aal2',(start/1000)+600),3600,start),start+600000);
});
test('encrypted tab envelope restores across reload, never stores plaintext or refresh token; idle and logout remove',async()=>{
 const f=fixture();const first=f.create();assert.equal(await first.save(session),true);
 const raw=[...f.data.values()][0];assert.ok(!raw.includes(session.token)&&!raw.includes('refresh_token')&&!raw.includes('aal2'));
 assert.equal([...f.records.values()][0].key.extractable,false);
 f.setNow(start+ADMIN_IDLE_MS-1000);const reloaded=f.create();assert.deepEqual(await reloaded.load(),session);
 f.setNow(start+ADMIN_IDLE_MS);assert.equal(await f.create().load(),null);assert.equal(f.data.size,0);
 f.setNow(start);assert.equal(await f.create().save(session),true);const restore=f.create();assert.ok(await restore.load());restore.clear();assert.equal(await f.create().load(),null);assert.equal(f.data.size,0);
});
test('tampered envelope, missing key and wrong namespace fail closed; no fallback plaintext',async()=>{
 const f=fixture();assert.equal(await f.create().save(session),true);assert.equal(await f.create('different').load(),null);
 const slot=[...f.data.keys()][0],v=JSON.parse(f.data.get(slot)!);v.cipher=(v.cipher[0]==='A'?'B':'A')+v.cipher.slice(1);f.data.set(slot,JSON.stringify(v));
 assert.equal(await f.create().load(),null);assert.equal(f.data.size,0);
 assert.equal(await f.create().save(session),true);f.records.clear();assert.equal(await f.create().load(),null);
 const broken=createTabSessionVault({namespace:'broken',storage:f.storage,keys:{...f.keys,put:async()=>{throw Error('disabled IDB')}},cryptoApi:crypto,clock:()=>start});
 assert.equal(await broken.save(session),false);assert.equal(f.data.size,0);
});
test('logout while encryption is in-flight cannot recreate saved token',async()=>{
 const f=fixture();let release!:()=>void;const gate=new Promise<void>(r=>release=r);
 const vault=createTabSessionVault({namespace:'race',storage:f.storage,keys:{...f.keys,put:async r=>{await gate;await f.keys.put(r);}},cryptoApi:crypto,clock:()=>start});
 const pending=vault.save(session);await new Promise(r=>setTimeout(r,10));vault.clear();release();assert.equal(await pending,false);assert.equal(f.data.size,0);assert.equal(f.records.size,0);
});

test('ordinary and flag-off sessions keep their existing lifetime; only verified admin gate enforces idle',()=>{
 const common={...session,token:jwt('aal1')};
 assert.equal(activeRemoteSession(common,false,start+ADMIN_IDLE_MS+1000),true);
 assert.equal(activeRemoteSession(common,false,start+3600000-1),true);
 assert.equal(activeRemoteSession(common,false,start+3600000),false);
 assert.equal(activeRemoteSession(session,false,start+ADMIN_IDLE_MS),true);
 assert.equal(activeRemoteSession(session,true,start+ADMIN_IDLE_MS-1000),true);
 assert.equal(activeRemoteSession(session,true,start+ADMIN_IDLE_MS),false);
 assert.equal(activeRemoteSession({...session,lastActivity:start+1500000},true,start+ADMIN_IDLE_MS+1000),true);
 assert.equal(activeRemoteSession(null,true,start),false);
});
