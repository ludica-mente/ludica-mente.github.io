import test from 'node:test';
import assert from 'node:assert/strict';
import { isString, isGoal, isRoutineStep, parseStoredArray } from './localStorage';
test('invalid JSON and non-arrays never enter the UI', () => {
  for (const raw of [null,'{','null','{}','42','"text"','[null]','["ok",1]']) assert.deepEqual(parseStoredArray(raw,isString),[]);
  assert.deepEqual(parseStoredArray('["a","b"]',isString),['a','b']);
});
test('saved goals require the complete data shape',()=>{
  const goal={id:'m1',text:'Ler',done:false};
  assert.deepEqual(parseStoredArray(JSON.stringify([goal]),isGoal),[goal]);
  assert.deepEqual(parseStoredArray('[{"id":"m1","text":"Ler"}]',isGoal),[]);
});
test('malformed routine restores the default rather than crashing',()=>{
  const fallback=[{id:'r1',e:'🌱',t:'Rotina',done:false}];
  assert.deepEqual(parseStoredArray('[null]',isRoutineStep,fallback),fallback);
  assert.deepEqual(parseStoredArray(JSON.stringify(fallback),isRoutineStep,fallback),fallback);
});

test('an intentionally empty routine remains empty after reload',()=>{
  assert.deepEqual(parseStoredArray('[]',isRoutineStep,[{id:'r1',e:'🌱',t:'Rotina'}]),[]);
});
