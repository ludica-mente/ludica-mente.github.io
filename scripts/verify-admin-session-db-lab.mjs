// Embedded PostgreSQL fixture, never a real Supabase connection.
import {readFileSync} from 'node:fs';import assert from 'node:assert/strict';
const spec=process.env.PGLITE_LAB_MODULE;if(!spec)throw Error('Embedded module required');
const {PGlite}=await import(spec),db=new PGlite();
const actor='11111111-1111-4111-8111-111111111111',other='99999999-9999-4999-8999-999999999999';
const ids=[1,2,3,4,5].map(n=>String(n).repeat(8)+'-'+String(n).repeat(4)+'-4'+String(n).repeat(3)+'-8'+String(n).repeat(3)+'-'+String(n).repeat(12));
try{
 await db.exec('create role anon;create role authenticated;create role service_role;create schema auth;create table auth.sessions(id uuid primary key,user_id uuid not null);');
 await db.exec(readFileSync(new URL('../backend/admin-session-gate-lab.sql',import.meta.url),'utf8'));
 for(const id of ids)await db.query('insert into auth.sessions values($1,$2)',[id,actor]);
 const now=Math.floor(Date.now()/1000),rpc=async(id,action='check',issued=now,a=actor)=>(await db.query('select public.ludi_admin_session_gate($1,$2,$3,$4,$5) as result',[a,id,issued,issued+3600,action])).rows[0].result.allowed;
 await db.exec('set role anon');await assert.rejects(()=>rpc(ids[0]));await db.exec('reset role;set role authenticated');await assert.rejects(()=>rpc(ids[0]));await db.exec('reset role;set role service_role');
 await assert.rejects(()=>db.query('select * from ludi_admin_session_lab.sessions'));
 assert.equal(await rpc(ids[0]),true);assert.equal(await rpc(ids[1],'check',now-121),false);assert.equal(await rpc(ids[2],'check',now,other),false);
 await db.exec('reset role');
 await db.query("update ludi_admin_session_lab.sessions set last_activity=clock_timestamp()-interval '29 minutes 59 seconds' where session_id=$1",[ids[0]]);
 await db.exec('set role service_role');assert.equal(await rpc(ids[0]),true);
 await db.exec('reset role');const elapsed=(await db.query("select extract(epoch from (clock_timestamp()-last_activity)) as seconds from ludi_admin_session_lab.sessions where session_id=$1",[ids[0]])).rows[0].seconds;assert.ok(Number(elapsed)>1798); // check did not touch
 await db.query("update ludi_admin_session_lab.sessions set last_activity=clock_timestamp()-interval '30 minutes' where session_id=$1",[ids[0]]);
 await db.exec('set role service_role');assert.equal(await rpc(ids[0]),false);assert.equal(await rpc(ids[0],'touch'),false);
 assert.equal(await rpc(ids[2]),true);assert.equal(await rpc(ids[2],'touch'),true);assert.equal(await rpc(ids[2],'end'),true);assert.equal(await rpc(ids[2]),false);
 assert.equal(await rpc(ids[3],'end'),true);assert.equal(await rpc(ids[3]),false); // no unregistered replay after logout
 assert.equal(await rpc(ids[4]),true);await db.exec('reset role');await db.query('delete from auth.sessions where id=$1',[ids[4]]);await db.exec('set role service_role');assert.equal(await rpc(ids[4]),false);
 await db.exec('reset role');
 console.log(JSON.stringify({embeddedPostgres:true,checks:['privileges','access gate','old issuance denied','29:59 check without renewal','30:00 expiry tombstone','touch','logout','unregistered logout','Auth session removed'],realBackend:false,sessionsSynthetic:true}));
}finally{await db.close();}
