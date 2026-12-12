import test from 'node:test';
import assert from 'node:assert/strict';
import {Buffer} from 'node:buffer';
import {createSupabaseRuntime} from './supabase-rest-store.mjs';
import {createLudiHandler} from './ludi-http.mjs';
const origin='https://ludica-mente.github.io';
const admin='11111111-1111-4111-8111-111111111111';
const normal='22222222-2222-4222-8222-222222222222';
const masterKey=Buffer.alloc(32,1);
const json=(body,status=200)=>new Response(JSON.stringify(body),{status});
test('server enforces identity, role, second factor and educational consent with isolated accounts',async()=>{
 const identities=new Map();const calls=[];const roles=new Set([admin]);let gatewayCalls=0;
 function fixtureToken(id,aal) {
  const info=Buffer.from(JSON.stringify({sub:id,role:'authenticated',exp:Math.floor(Date.now()/1000)+300,aal})).toString('base64url');
  const token='local-fixture.'+info+'.synthetic';identities.set(token,id);return token;
 }
 const a=fixtureToken(admin,'aal2');const m=fixtureToken(admin,'aal1');const b=fixtureToken(normal,'aal2');
 const runtime=createSupabaseRuntime({url:'https://fixture.supabase.co',publicKey:'fixture-public',serviceKey:'fixture-service',masterKey,
  fetcher:async(u,opts)=>{
   assert.equal(u.origin,'https://fixture.supabase.co');
   if(u.pathname==='/auth/v1/user'){
    const id=identities.get(opts.headers.Authorization.slice('Bearer '.length));
    return id?json({id,user_metadata:{admin:true}}):json({message:'not authorized'},401);
   }
   assert.equal(u.pathname,'/rest/v1/rpc/ludi_server_rpc');
   const body=JSON.parse(opts.body);calls.push(body);
   if(body.p_action==='access')return json({admin:roles.has(body.p_actor),roles:[],eligible:true,generationEnabled:true});
   assert.equal(body.p_action,'providers');
   return json({providers:[]});
  }});
 const h=createLudiHandler({...runtime,masterKey,origins:[origin],enabled:true,gatewayFor:()=>{gatewayCalls++;throw Error('No provider should be contacted');}});
 const send=(token,body)=>h(new Request(origin,{method:'POST',headers:{Origin:origin,'Content-Type':'application/json',...(token?{Authorization:'Bearer '+token}:{})},body:JSON.stringify(body)}));
 assert.equal((await send(undefined,{action:'providers'})).status,401);
 assert.equal((await send(b,{action:'providers'})).status,403);
 assert.equal((await send(m,{action:'providers'})).status,403);
 assert.equal((await send(a,{action:'providers'})).status,200);
 roles.delete(admin);
 assert.equal((await send(a,{action:'providers'})).status,403);
 assert.deepEqual(calls.filter(c=>c.p_action==='providers').map(c=>c.p_actor),[admin]);
 assert.equal((await send(b,{action:'ask',question:'rotina',id:normal,consent:false})).status,403);
 const scoped=await send(b,{action:'ask',question:'Nome fictício da criança e telefone de teste.',id:normal,consent:true});
 assert.equal(scoped.status,200);
 assert.equal((await scoped.json()).status,'out_of_scope');
 assert.equal(gatewayCalls,0);
});
