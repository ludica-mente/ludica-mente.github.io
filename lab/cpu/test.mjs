import fs from 'node:fs';import assert from 'node:assert/strict';import {performance} from 'node:perf_hooks';
const bytes=fs.readFileSync('rank.wasm');const cases=JSON.parse(fs.readFileSync('cases.json','utf8'));
const started=performance.now();const {instance}=await WebAssembly.instantiate(bytes,{env:{exp:Math.exp}});
const loadMs=performance.now()-started;let correct=0,maxError=0;
const begin=performance.now();for(const c of cases){const y=instance.exports.score(...c.x);assert.ok(Number.isFinite(y));maxError=Math.max(maxError,Math.abs(y-c.expected));correct+=Number(y>=.5)===c.label?1:0;}
const inferenceMs=performance.now()-begin;assert.ok(correct>=230);assert.ok(maxError<0.00001);
console.log('LUDI_CPU_WASM '+JSON.stringify({bytes:bytes.length,parameters:25,cases:cases.length,correct,maxError,loadMs,inferenceMs,peakRssKiB:process.resourceUsage().maxRSS,wasmMemoryBytes:instance.exports.memory.buffer.byteLength,synthetic:true}));
