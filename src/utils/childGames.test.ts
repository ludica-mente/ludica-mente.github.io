import {test} from 'node:test';
import assert from 'node:assert/strict';
import {nextBubbleNumber,rotateQuizOptions,sequencePress,MAX_SEQUENCE_LENGTH,chooseQuizOptions,pictureName,shuffleCards,clampDrawPoint} from './childGames';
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

test('choice limits preserve a unique answer across rounds',()=>{
 const options=['a','b','c','d'].map(key=>({key}));
 for(const n of [2,4])for(let r=0;r<12;r++){
  const x=chooseQuizOptions(options,'c',r,n);
  assert.equal(x.length,n);assert.equal(x.filter(o=>o.key==='c').length,1);assert.equal(new Set(x.map(o=>o.key)).size,n);
 }
});
test('picture names include all shadow and pattern symbols in three languages',()=>{
 for(const e of ['🐘','🦒','🐢','🐟','🦋','🐞','🚗','✈️','🍎','🏠','⭐','🎈','🐧','🦆','🚲','🌳','🔴','🔵','🍌','🐶','🐱','🌸'])for(const locale of ['pt-BR','en','es'] as const)assert.notEqual(pictureName(e,locale),e);
});
test('shuffle preserves pairs and does not mutate input; drawing clamps coordinates',()=>{
 const input=['a','a','b','b'];assert.deepEqual(shuffleCards(input,()=>0).sort(),input);assert.deepEqual(input,['a','a','b','b']);assert.deepEqual(clampDrawPoint(-5,999),{x:0,y:320});
});
