import {test} from 'node:test';
import assert from 'node:assert/strict';
import {nextBubbleNumber,rotateQuizOptions,sequencePress,MAX_SEQUENCE_LENGTH} from './childGames';
test('bubble progress follows smallest remaining number',()=>{
  assert.equal(nextBubbleNumber([{num:3,popped:false},{num:1,popped:true},{num:2,popped:false}]),2);
  assert.equal(nextBubbleNumber([{num:1,popped:true}]),null);
  assert.equal(nextBubbleNumber([]),null);
});
test('quiz option rotation preserves each option and changes its position',()=>{
  const items=['correct','a','b','c'];
  assert.deepEqual(rotateQuizOptions(items,0),['a','b','c','correct']);
  assert.equal(new Set([0,1,2,3].map(r=>rotateQuizOptions(items,r).indexOf('correct'))).size,4);
  assert.deepEqual(items,['correct','a','b','c']);assert.deepEqual(rotateQuizOptions([],0),[]);
});
test('sequence rejects input while presenting, retries and completes',()=>{
  assert.equal(sequencePress([0,2,1],[],0,true),'ignored');
  assert.equal(sequencePress([0,2,1],[],2,false),'retry');
  assert.equal(sequencePress([0,2,1],[0],2,false),'advance');
  assert.equal(sequencePress([0,2,1],[0,2],1,false),'complete');
  assert.equal(sequencePress([0],[0],0,false),'ignored');assert.equal(MAX_SEQUENCE_LENGTH,8);
});
