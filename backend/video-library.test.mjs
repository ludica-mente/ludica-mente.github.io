import test from 'node:test';import assert from 'node:assert/strict';
import {parseYouTubeLink,youtubeUrls,videoDraft,safePublicVideos} from '../shared/video-library.mjs';
import {validateAdminOperation,canOperate} from './admin-operations.mjs';
import {createLudiHandler} from './ludi-http.mjs';
const pid='PL_fixture_playlist_123',vid='abcDEF12345',origin='https://ludica-mente.github.io',id='11111111-1111-4111-8111-111111111111';
test('strict URL parser selects playlist or individual id, ignores tracking',()=>{
 assert.deepEqual(parseYouTubeLink('https://www.youtube.com/watch?v='+vid+'&list='+pid+'&si=secret','playlist'),{kind:'playlist',youtubeId:pid});
 assert.deepEqual(parseYouTubeLink('https://youtu.be/'+vid+'?si=secret','video'),{kind:'video',youtubeId:vid});
 for(const url of ['javascript:alert(1)','https://youtube.com.evil.example/watch?v='+vid,'https://evil.example@youtube.com/watch?v='+vid,'http://youtube.com/watch?v='+vid,'https://youtube.com:444/watch?v='+vid,'https://youtube.com/watch?v='+vid+'&v='+vid])assert.equal(parseYouTubeLink(url,'video'),null);
 assert.equal(youtubeUrls('video','../../evil'),null);
 assert.equal(youtubeUrls('playlist',pid).embed,'https://www.youtube-nocookie.com/embed/videoseries?list='+pid+'&autoplay=0');
});
test('draft and approval validation, editorial role, no arbitrary URLs',()=>{
 const draft={kind:'playlist',url:'https://www.youtube.com/playlist?list='+pid,topic:'autismo',title:'Fixture',channel:'Fixture',description:'Fixture',origin:'curated'};
 assert.equal(videoDraft(draft).youtubeId,pid);
 assert.equal(videoDraft({...draft,topic:'unknown'}),null);
 assert.equal(validateAdminOperation('video_approve',{id,revision:1,evidence:'review',reviewed:true}),null);
 assert.equal(canOperate({roles:['editorial']},'aal2','video_approve'),true);
 assert.equal(canOperate({roles:['reports']},'aal2','video_approve'),false);
 assert.deepEqual(safePublicVideos([{id,title:'fixture',channel:'fixture',description:'fixture',youtube_id:vid,kind:'video',topic:'autismo',origin:'curated',status:'draft'}]),[]);
});
test('anonymous catalog is disabled by default, read-only and origin restricted',async()=>{
 let reads=0;const args={origins:[origin],publicVideoCatalog:async()=>{reads++;return [];}};
 const request=(host=origin)=>new Request(origin+'/?catalog=videos',{headers:{origin:host}});
 assert.deepEqual(await (await createLudiHandler(args)(request())).json(),{data:[]});assert.equal(reads,0);
 const handler=createLudiHandler({...args,videosEnabled:true});
 assert.equal((await handler(request('https://other.example'))).status,403);
 assert.equal((await handler(request())).status,200);assert.equal(reads,1);
 assert.equal((await handler(new Request(origin+'/?catalog=videos',{method:'POST',headers:{origin}}))).status,401);
});
