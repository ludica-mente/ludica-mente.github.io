import test from 'node:test';import assert from 'node:assert/strict';
import {assessModelDownload,LOCAL_MODEL_CANDIDATES} from './ludiModelEligibility';
const wifi={online:true,visible:true,type:'wifi',effectiveType:'4g',memory:4};
const bytes=LOCAL_MODEL_CANDIDATES[0].knownBytes;
test('unapproved packages never start even on a capable device',()=>{assert.deepEqual(assessModelDownload(wifi,{gpu:'available',freeBytes:4e9},bytes),{allowed:false,reasons:['unapproved']});});
test('unknown network, save data, low memory, unavailable GPU and low storage block install',()=>{const cases=[{s:{...wifi,type:undefined},reason:'network'},{s:{...wifi,saveData:true},reason:'network'},{s:{...wifi,memory:2},reason:'device'},{s:{...wifi,visible:false},reason:'device'}];for(const {s,reason} of cases)assert.ok(assessModelDownload(s,{gpu:'available',freeBytes:4e9},bytes).reasons.includes(reason));assert.deepEqual(assessModelDownload(wifi,{gpu:'unknown',freeBytes:null},bytes).reasons,['gpu','storage','unapproved']);});
