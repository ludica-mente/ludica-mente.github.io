import test from 'node:test';import assert from 'node:assert/strict';
import {acquireNativeLease} from './native-lease.mjs';
test('exclusive lifetime lease rejects a second user, releases idempotently and can be reacquired',async()=>{
 let held=false;const locks={request:async(name,opts,fn)=>{assert.equal(name,'ludi-lab-single-install');assert.equal(opts.ifAvailable,true);if(held)return fn(null);held=true;try{return await fn({name});}finally{held=false;}}};
 const a=await acquireNativeLease(locks);assert.ok(a.active);assert.equal(await acquireNativeLease(locks),null);assert.equal(held,true);await a.release();await a.release();assert.equal(held,false);assert.equal(a.active,false);
 const b=await acquireNativeLease(locks);assert.ok(b.active);await b.release();
});
test('missing or rejected lock API fails closed',async()=>{await assert.rejects(acquireNativeLease({}),/unavailable/);assert.equal(await acquireNativeLease({request:async()=>{throw Error('no lock');}}),null);});
