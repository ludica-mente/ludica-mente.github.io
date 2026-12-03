import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mergeApprovedVideos} from './publicVideoCollection';
test('explicit editorial selections never duplicate or override an approved runtime record',()=>{
  const core={kind:'video',youtube_id:'abcdefghijk',topic:'rotina',origin:'curated',title:'Fixture',channel:'Canal',description:'Só teste',status:'approved'};
  const all=mergeApprovedVideos(
    [{...core,id:'runtime'}, {...core,id:'draft',status:'draft',youtube_id:'mnopqrstuvw'}],
    [{...core,id:'edited-duplicate'}, {...core,id:'editorial',youtube_id:'xyzabcdefgh'}, {...core,id:'invalid',youtube_id:'invalid'}],
  );
  assert.deepEqual(all.map(v=>[v.id,v.editorial]),[['runtime',false],['editorial',true]]);
});
