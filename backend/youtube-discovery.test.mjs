import test from 'node:test';
import assert from 'node:assert/strict';
import {createYoutubeDiscovery,discoveryPayload} from './youtube-discovery.mjs';
import {createLudiHandler} from './ludi-http.mjs';
const key='TEST_LOCAL_ONLY_12345',secret=Buffer.alloc(32,17);
const actor='00000000-0000-4000-8000-000000000001';
const row=(value,kind='video')=>({id:{kind:'youtube#'+kind,videoId:value},snippet:{title:'Título',channelTitle:'Canal',description:'Descrição'}});
test('paginates bounded official results, excludes known IDs and never returns key or HTML',async()=>{
 let count=0;const visited=[];
 const fetcher=async(url,init)=>{
   visited.push([new URL(url),init]);
   return new Response(JSON.stringify({nextPageToken:'fixedNextToken',items:[row('known000001'),row('known000002'),row('fresh000003'),row('fresh000003'),row('fresh000004','channel'),row('invalid!')]}));
 };
 let now=100;
 const run=createYoutubeDiscovery({key,cursorSecret:secret,fetcher,clock:()=>now});
 const store={videoDiscovery:async(a,p)=>{
  if(a==='reserve'){count++;return {allowed:true};}
  assert.deepEqual(p,{kind:'video',ids:['known000001','known000002','fresh000003']});
  return ['known000001','known000002'];
 }};
 const req={actor,kind:'video',topic:'autismo',store}, r1=await run(req);
 assert.deepEqual(r1.data.map(r=>r.youtubeId),['fresh000003']);
 assert.ok(r1.nextCursor);
 assert.equal(visited[0][0].origin,'https://www.googleapis.com');
 assert.equal(visited[0][0].pathname,'/youtube/v3/search');
 assert.equal(visited[0][0].searchParams.get('maxResults'),'20');
 assert.equal(visited[0][0].searchParams.get('safeSearch'),'strict');
 assert.equal(visited[0][0].searchParams.has('key'),false);
 assert.equal(visited[0][1].headers['X-Goog-Api-Key'],key);
 assert.equal(visited[0][1].redirect,'error');
 assert.equal(JSON.stringify(r1).includes(key),false);
 const r2=await run({...req,cursor:r1.nextCursor});assert.ok(r2.nextCursor);
 assert.equal(visited[1][0].searchParams.get('pageToken'),'fixedNextToken');
 const r3=await run({...req,cursor:r2.nextCursor});assert.equal(r3.nextCursor,null);
 assert.equal((await run({...req,cursor:r1.nextCursor,topic:'tdah'})).status,400);
 assert.equal((await run({...req,cursor:r1.nextCursor,actor:'different'})).status,400);
 now=2e6;assert.equal((await run({...req,cursor:r1.nextCursor})).status,400);
 assert.equal(count,3);
});
test('default is disabled; failed lease or malformed request never contacts YouTube',async()=>{
 assert.equal(createYoutubeDiscovery({key:'',cursorSecret:secret}),undefined);
 for(const input of [{topic:'producao',kind:'video'},{topic:'nomes individuais',kind:'video'},{topic:'autismo',kind:'channel'},{topic:'autismo',kind:'video',cursor:'bogus'}])assert.equal(discoveryPayload('video_discover',input),null);
 assert.equal(discoveryPayload('video_exclusion_add',{kind:'video',youtubeId:'https://example.test'}),null);
 assert.equal(discoveryPayload('video_exclusion_list',{offset:1000}),null);
 const run=createYoutubeDiscovery({key,cursorSecret:secret,fetcher:()=>assert.fail('no upstream expected')});
 assert.equal((await run({actor,topic:'autismo',kind:'video',store:{videoDiscovery:async()=>({allowed:false})}})).status,429);
});
test('HTTP route protected by exact allowed origin, app membership role and verified MFA',async()=>{
 const origin='https://ludica-mente.github.io';const calls=[];
 const mk=(aal,roles=[],configured=true)=>createLudiHandler({
  origins:[origin],authenticate:async()=>({id:actor,aal}),
  storeFor:()=>({access:async()=>({roles,admin:false}),videoDiscovery:async(a,p)=>{calls.push([a,p]);return {ok:true};}}),
  youtubeDiscovery:configured?async q=>{calls.push(q.topic);return {data:[],nextCursor:null};}:undefined
 });
 const req=b=>new Request(origin,{method:'POST',headers:{origin,authorization:'Bearer isolated.fixture.only.valid','content-type':'application/json'},body:JSON.stringify(b)});
 const b={action:'video_discover',kind:'video',topic:'autismo'};
 assert.equal((await mk('aal1',['editorial'])(req(b))).status,403);
 assert.equal((await mk('aal2',['reports'])(req(b))).status,403);
 assert.equal((await mk('aal2',['editorial'],false)(req(b))).status,503);
 assert.deepEqual(await (await mk('aal2',['editorial'],false)(req({action:'video_discovery_state'}))).json(),{data:{enabled:false}});
 assert.equal((await mk('aal2',['editorial'])(req({...b,topic:'not-scoped'}))).status,400);
 assert.equal(calls.length,0);
 assert.equal((await mk('aal2',['editorial'])(req(b))).status,200);
 for(const action of ['add','restore'])assert.equal((await mk('aal2',['editorial'])(req({action:'video_exclusion_'+action,kind:'video',youtubeId:'known000001'}))).status,200);
 assert.deepEqual(calls,['autismo',['add',{kind:'video',youtubeId:'known000001'}],['restore',{kind:'video',youtubeId:'known000001'}]]);
});