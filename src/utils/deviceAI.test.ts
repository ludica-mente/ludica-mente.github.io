import test from 'node:test';import assert from 'node:assert/strict';
import {classifyDeviceAI,type DeviceAI} from './deviceAI';
const base:DeviceAI={memory:4,threads:4,wasm:true,worker:true,secure:true,gpu:'adapter',native:'available',storageBytes:null};
test('only installed native engine can be recommended; lab GPU and CPU remain candidates',()=>{
 assert.equal(classifyDeviceAI(base).recommended,'native');
 for(const native of ['downloadable','downloading','unavailable','unknown'] as const)assert.equal(classifyDeviceAI({...base,native}).recommended,'library');
 assert.equal(classifyDeviceAI({...base,gpu:'untested'}).gpuCandidate,false);
 assert.equal(classifyDeviceAI({...base,gpu:'adapter',native:'unavailable'}).recommended,'library');
});
test('weak devices retain CPU research path; unknown RAM is not a performance guarantee',()=>{
 for(const memory of [1,1.5,2]){const p=classifyDeviceAI({...base,memory});assert.equal(p.nativeReady,false);assert.equal(p.gpuCandidate,false);assert.equal(p.cpuCandidate,true);}
 assert.equal(classifyDeviceAI({...base,memory:null,native:'unknown'}).recommended,'library');
 assert.equal(classifyDeviceAI({...base,secure:false}).cpuCandidate,false);
 assert.equal(classifyDeviceAI({...base,secure:false}).nativeReady,false);
 assert.equal(classifyDeviceAI({...base,worker:false}).gpuCandidate,false);
});
