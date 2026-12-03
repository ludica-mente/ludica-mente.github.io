import {createHmac,timingSafeEqual} from 'node:crypto';
import {Buffer} from 'node:buffer';
import {VIDEO_TOPICS,youtubeUrls} from '../shared/video-library.mjs';
const kinds=['video','playlist'];
const queryTopic=id=>VIDEO_TOPICS.find(x=>x.id===id&&id!=='producao');
const validId=(kind,id)=>kinds.includes(kind)&&!!youtubeUrls(kind,id);
const rawPage=/^[A-Za-z0-9_.=-]{1,128}$/;
const clean=(v,n)=>typeof v==='string'?v.replace(/[\p{Cc}\p{Cf}]/gu,' ').trim().slice(0,n):'';
export function discoveryPayload(action,b){
 if(action==='video_discovery_state')return {};
 if(action==='video_discover'){
  if(!queryTopic(b.topic)||!kinds.includes(b.kind)||b.cursor!==undefined&&(typeof b.cursor!=='string'||!/^[-_A-Za-z0-9]{1,480}\.[-A-Za-z0-9_]{43}$/.test(b.cursor)))return null;
  return {topic:b.topic,kind:b.kind,cursor:b.cursor};
 }
 if(action==='video_exclusion_list'){
  const offset=b.offset??0;
  return Number.isSafeInteger(offset)&&offset>=0&&offset<1000?{offset}:null;
 }
 return validId(b.kind,b.youtubeId)?{kind:b.kind,youtubeId:b.youtubeId}:null;
}
function tag(secret,encoded,actor,topic,kind){return createHmac('sha256',secret).update('LUDI_YT_CURSOR_1\0'+JSON.stringify([actor,topic,kind,encoded])).digest();}
function decodeCursor(cursor,secret,actor,topic,kind,now){
 if(!cursor)return {page:1};
 const [encoded,sig]=cursor.split('.');const supplied=Buffer.from(sig,'base64url'),expected=tag(secret,encoded,actor,topic,kind);
 if(supplied.length!==expected.length||!timingSafeEqual(supplied,expected))return null;
 try{const [value,page,expires]=JSON.parse(Buffer.from(encoded,'base64url').toString());
 return rawPage.test(value)&&Number.isSafeInteger(page)&&page>=2&&page<=3&&Number.isSafeInteger(expires)&&expires>=now?{value,page}:null;}catch{return null;}
}
async function limitedJson(response){
 const reader=response.body?.getReader();if(!reader)throw Error('no data');let total=0;const chunks=[];
 try{while(true){const {done,value}=await reader.read();if(done)break;total+=value.byteLength;if(total>192000){await reader.cancel();throw Error('oversize');}chunks.push(value);}return JSON.parse(Buffer.concat(chunks).toString('utf8'));}finally{reader.releaseLock();}
}
export function createYoutubeDiscovery({key,cursorSecret,fetcher=fetch,clock=Date.now}){
 if(typeof key!=='string'||!/^[-_A-Za-z0-9]{12,120}$/.test(key)||!cursorSecret||cursorSecret.length!==32)return undefined;
 return async ({actor,store,topic,kind,cursor})=>{
  const now=clock(),p=decodeCursor(cursor,cursorSecret,actor,topic,kind,now);
  if(!p)return {error:'invalid_cursor',status:400};
  const lease=await store.videoDiscovery('reserve',{});
  if(lease?.allowed!==true)return {error:'discovery_limit',status:429};
  const url=new URL('https://www.googleapis.com/youtube/v3/search');
  url.search=new URLSearchParams({part:'snippet',type:kind,q:queryTopic(topic).pt,maxResults:'20',safeSearch:'strict',relevanceLanguage:'pt',regionCode:'BR',fields:'nextPageToken,items(id(kind,videoId,playlistId),snippet(title,description,channelTitle))',...(kind==='video'?{videoEmbeddable:'true'}:{}),...(p.value?{pageToken:p.value}:{})}).toString();
  let raw;
  try{const r=await fetcher(url,{headers:{'X-Goog-Api-Key':key},redirect:'error',cache:'no-store',signal:AbortSignal.timeout(8000)});if(!r.ok)return {error:'discovery_upstream_unavailable',status:503};raw=await limitedJson(r);}catch{return {error:'discovery_upstream_unavailable',status:503};}
  if(!Array.isArray(raw?.items))return {error:'discovery_upstream_unavailable',status:503};
  const found=new Map();
  for(const item of raw.items.slice(0,20)){
   const id=kind==='video'?item?.id?.videoId:item?.id?.playlistId;
   if(item?.id?.kind!=='youtube#'+kind||!validId(kind,id)||!clean(item?.snippet?.title,180))continue;
   found.set(id,{kind,youtubeId:id,title:clean(item.snippet.title,180),channel:clean(item.snippet.channelTitle,120),description:clean(item.snippet.description,600),watch:youtubeUrls(kind,id).watch});
  }
  const rejected=await store.videoDiscovery('filtered',{kind,ids:[...found.keys()]});
  if(!Array.isArray(rejected))throw Error('discovery filter unavailable');
  for(const id of rejected)found.delete(id);
  let nextCursor;
  if(p.page<3&&typeof raw.nextPageToken==='string'&&rawPage.test(raw.nextPageToken)){
    const encoded=Buffer.from(JSON.stringify([raw.nextPageToken,p.page+1,now+20*60*1000])).toString('base64url');
    nextCursor=encoded+'.'+tag(cursorSecret,encoded,actor,topic,kind).toString('base64url');
  }
  return {data:[...found.values()],nextCursor:nextCursor??null};
 };
}
