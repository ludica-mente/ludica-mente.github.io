import test from 'node:test';
import assert from 'node:assert/strict';
import {ADMIN_IDLE_MS,createAdminIdle} from './adminIdle';
test('ordinary users, MFA pending, and public route have no administrative idle lease',()=>{
 let now=0;const t=createAdminIdle(()=>now);
 t.authorize(false,true);now=ADMIN_IDLE_MS+1;t.touch(true);assert.equal(t.expired(),false);
 t.authorize(true,false);now+=ADMIN_IDLE_MS+1;assert.equal(t.expired(),false);
 t.enter(true);now+=ADMIN_IDLE_MS-1000;assert.equal(t.expired(),false);now+=1000;assert.equal(t.expired(),true);
});
test('verified admin renews only by activity in admin; status/route alone never renew; logout resets',()=>{
 let now=0;const t=createAdminIdle(()=>now);
 t.authorize(true,true);now=ADMIN_IDLE_MS-1000;t.authorize(true,true);t.enter(true);t.touch(false);assert.equal(t.expired(),false);
 t.touch(true);now+=ADMIN_IDLE_MS-1000;assert.equal(t.expired(),false);now+=1000;assert.equal(t.expired(),true);
 t.touch(true);assert.equal(t.expired(),true);t.reset();assert.equal(t.expired(),false);
 t.authorize(true,true);now--;assert.equal(t.expired(),true);t.authorize(false,true);assert.equal(t.expired(),false);
});
