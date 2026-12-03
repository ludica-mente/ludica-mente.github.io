import {discoveryPayload} from './youtube-discovery.mjs';
import {videoDraft} from '../shared/video-library.mjs';
// Explicit operations; never accept SQL, external endpoints, role escalation or public file URLs.
const uuid=v=>typeof v==='string'&&/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(v);
const text=(v,n)=>typeof v==='string'&&v.trim().length>0&&v.length<=n;
const int=(v,min,max)=>Number.isSafeInteger(v)&&v>=min&&v<=max;
export const permissions=['editorial','certificates','reports','ai'];
export const operations={video_discovery_state:'editorial',video_discover:'editorial',video_exclusion_list:'editorial',video_exclusion_add:'editorial',video_exclusion_restore:'editorial',video_list:'editorial',video_save:'editorial',video_approve:'editorial',video_archive:'editorial',video_restore:'editorial',report:'reports',certificate_list:'certificates',certificate_issue:'certificates',certificate_revoke:'certificates',certificate_verify:'certificates',certificate_pdf:'certificates',editorial_list:'editorial',editorial_approve:'editorial',editorial_withdraw:'editorial',file_list:'editorial',file_prepare:'editorial',file_complete:'editorial',file_download:'editorial',file_approve:'editorial',file_withdraw:'editorial',release_manifest:'editorial',ai_review:'ai',ai_disable:'ai',ai_settings:'ai',group_review:'ai',roles_set:'owner',member_invite:'owner',invite_reserve:'owner',invite_complete:'owner'};
const capKeys=['minuteRequests','minuteTokens','dailyRequests','dailyTokens','monthlyRequests','monthlyTokens'];
function caps(v){return v&&capKeys.every(k=>int(v[k],1,100000000))?Object.fromEntries(capKeys.map(k=>[k,v[k]])):null;}
export function validateAdminOperation(action,b){
 if(!Object.hasOwn(operations,action)||['file_prepare','file_complete','invite_reserve','invite_complete'].includes(action))return null;
 if(['report','certificate_list','editorial_list','file_list','release_manifest','ai_disable'].includes(action))return {};
 if(action==='member_invite')return text(b.email,254)&&/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(b.email)?{email:b.email.trim().toLowerCase()}:null;
 if(action==='ai_settings'){const global=caps(b.global),session=caps(b.session);return global&&session&&typeof b.enabled==='boolean'&&['quota-aware','least-busy','latency'].includes(b.strategy)?{global,session,enabled:b.enabled,strategy:b.strategy}:null;}
 if(action==='video_discovery_state'||action==='video_discover'||action.startsWith('video_exclusion_'))return discoveryPayload(action,b);
 if(action==='video_list')return {};
 if(action==='video_save'){
  const record=videoDraft(b);if(!record||(b.id!==undefined&&(!uuid(b.id)||!int(b.revision,1,2147483646))))return null;
  return {...record,id:b.id??crypto.randomUUID(),revision:b.revision??null};
 }
 if(!uuid(b.id))return null;
 if(action==='video_approve')return int(b.revision,1,2147483646)&&text(b.evidence,500)&&b.reviewed===true&&b.trusted===true?{id:b.id,revision:b.revision,evidence:b.evidence.trim()}:null;
 if(action==='video_archive'||action==='video_restore')return int(b.revision,1,2147483646)?{id:b.id,revision:b.revision}:null;
 if(action==='roles_set')return Array.isArray(b.roles)&&b.roles.length<=permissions.length&&b.roles.every(x=>permissions.includes(x))?{id:b.id,roles:[...new Set(b.roles)]}:null;
 if(action==='certificate_verify'||action==='certificate_pdf'||action==='file_download')return {id:b.id};
 if(action==='file_approve')return text(b.evidence,500)&&/^[0-9a-f]{64}$/.test(b.sha256)&&b.scanVerified===true&&b.rights===true&&b.professional===true?{id:b.id,evidence:b.evidence.trim(),sha256:b.sha256}:null;
 if(action==='file_withdraw')return text(b.evidence,500)?{id:b.id,evidence:b.evidence.trim()}:null;
 if(action==='certificate_issue')return int(b.revision,1,2147483646)?{id:b.id,revision:b.revision}:null;
 if(action==='certificate_revoke')return text(b.reason,500)?{id:b.id,reason:b.reason.trim()}:null;
 if(action==='group_review'||action==='ai_review'){
  if(!text(b.evidence,500)||!int(b.days,1,30)||b.noCharge!==true)return null;
  return action==='group_review'?{id:b.id,evidence:b.evidence.trim(),days:b.days}:{id:b.id,evidence:b.evidence.trim(),days:b.days,revision:int(b.revision,1,2147483646)?b.revision:null,reservation:int(b.reservation,1,1000000)?b.reservation:null};
 }
 if(action==='editorial_approve'||action==='editorial_withdraw'){
  if(!int(b.revision,1,2147483646)||!text(b.evidence,500)||action==='editorial_approve'&&(b.rights!==true||b.professional!==true))return null;
  return {id:b.id,revision:b.revision,evidence:b.evidence.trim()};
 }
 return null;
}
export function canOperate(access,aal,action){return aal==='aal2'&&(access?.admin===true||(operations[action]!=='owner'&&Array.isArray(access?.roles)&&access.roles.includes(operations[action])));}
