// Runtime-independent HTTP boundary. No request bodies, credentials or prompts in logs.
import {certificatePdf} from './certificate-pdf.mjs';
import {operations,canOperate,validateAdminOperation} from './admin-operations.mjs';
import {ADMIN_MODULES,validRecord,RECORD_STATES} from '../shared/admin-modules.mjs';
import {AI_PRESETS} from '../shared/ai-provider-catalog.mjs';
import {sealCredential} from './credential-envelope.mjs';
import {validProviderKeyCheck,unavailableProviderCheck} from './provider-key-test.mjs';
import {runGateway} from './ai-gateway-service.mjs';
import {topicById,exactTopic} from '../shared/ludi-content-scope.mjs';
import {Buffer} from 'node:buffer';
const uuid=v=>typeof v==='string'&&/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(v);
const integer=(v,min,max)=>Number.isSafeInteger(v)&&v>=min&&v<=max;
const string=(v,max)=>typeof v==='string'&&v.trim().length>0&&v.length<=max;
const families=new Set(AI_PRESETS.map(p=>p.id));
const actions=new Set(['status','session_touch','session_end','providers','test_provider_key','create_provider','edit_provider','rotate_provider','revoke_provider','monitor','content_list','content_save','content_archive','create_group','module_list','module_save','module_state','member_list','member_update','ask','gap_submit','gap_list','gap_review']);
export function providerDraft(b){
 if(!b||!families.has(b.family)||!string(b.label,120)||!string(b.model,200)||!uuid(b.groupId)||!integer(b.maxOutputTokens,1,512)||!integer(b.priority,1,1000))return null;
 if(!['minuteRequests','minuteTokens','dailyRequests','dailyTokens','monthlyRequests','monthlyTokens','maxConcurrent'].every(k=>integer(b[k],1,k==='maxConcurrent'?20:100000000)))return null;
 return Object.fromEntries(['family','label','model','groupId','maxOutputTokens','priority','minuteRequests','minuteTokens','dailyRequests','dailyTokens','monthlyRequests','monthlyTokens','maxConcurrent'].map(k=>[k,b[k]]));
}
async function readBytes(req,max){
 if(!req.body)throw Error('body');
 const reader=req.body.getReader();let n=0;const chunks=[];
 try{while(true){const {done,value}=await reader.read();if(done)break;n+=value.byteLength;if(n>max){await reader.cancel();throw Error('size');}chunks.push(value);}return Buffer.concat(chunks);}finally{reader.releaseLock();}
}
async function readJson(req){
 if(!req.headers.get('content-type')?.toLowerCase().startsWith('application/json')||!req.body)throw Error('body');
 const reader=req.body.getReader();let n=0;const chunks=[];
 try{while(true){const {done,value}=await reader.read();if(done)break;n+=value.byteLength;if(n>32768){await reader.cancel();throw Error('size');}chunks.push(value);}return JSON.parse(Buffer.concat(chunks).toString('utf8'));}finally{reader.releaseLock();}
}
export function createLudiHandler({origins,authenticate,storeFor,masterKey,gatewayFor,enabled=false,uploadsEnabled=false,invitesEnabled=false,videosEnabled=false,publicVideoCatalog,youtubeDiscovery,providerKeyTester,adminSessionGate,adminSessionGateEnabled=false}){
 const allowed=new Set(origins);
 return async req=>{
  const origin=req.headers.get('origin')||'';
  const headers={'Content-Type':'application/json;charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff','Vary':'Origin'};
  if(allowed.has(origin))Object.assign(headers,{'Access-Control-Allow-Origin':origin,'Access-Control-Allow-Headers':'authorization,apikey,content-type','Access-Control-Allow-Methods':'GET,POST,OPTIONS','Access-Control-Max-Age':'600'});
  const json=(status,body)=>new Response(JSON.stringify(body),{status,headers});
  if(!allowed.has(origin))return json(403,{error:'origin'});
  if(req.method==='OPTIONS')return new Response(null,{status:204,headers});
  if(req.method==='GET'&&new URL(req.url).search==='?catalog=videos'){
   if(!videosEnabled)return json(200,{data:[]});
   try{return json(200,{data:await publicVideoCatalog()});}catch{return json(503,{error:'catalog_unavailable'});}
  }
  if(req.method!=='POST')return json(405,{error:'method'});
  const ref=crypto.randomUUID();
  try{
   const token=req.headers.get('authorization')?.match(/^Bearer ([A-Za-z0-9_.-]{20,8192})$/)?.[1];
   if(!token)return json(401,{error:'authentication',ref});
   const user=await authenticate(token);
   if(!uuid(user?.id))return json(401,{error:'authentication',ref});
   const store=storeFor(user.id);
   const access=await store.access();
   const privileged=user.aal==='aal2'&&(access?.admin===true||(access?.roles?.length??0)>0);
   const gate=async(action)=>{if(!adminSessionGateEnabled)return true;if(!privileged||typeof adminSessionGate!=='function'||!uuid(user.sessionId)||!integer(user.issuedAt,1,Number.MAX_SAFE_INTEGER)||!integer(user.expiresAt,1,Number.MAX_SAFE_INTEGER))return false;try{return (await adminSessionGate(user,action))?.allowed===true;}catch{return false;}};
   if(req.headers.get('content-type')==='application/pdf'){
    if(privileged&&!await gate('check'))return json(401,{error:'authentication',ref});
    if(!uploadsEnabled||!canOperate(access,user.aal,'file_prepare'))return json(403,{error:'forbidden',ref});
    const params=new URL(req.url).searchParams,id=params.get('material'),revision=Number(params.get('revision'));
    if(!uuid(id)||!integer(revision,1,2147483646))return json(400,{error:'invalid_material',ref});
    const bytes=await readBytes(req,5*1024*1024).catch(()=>null);
    if(!bytes||bytes.length<16||bytes.subarray(0,5).toString()!=='%PDF-')return json(400,{error:'invalid_pdf',ref});
    const hash=Buffer.from(await crypto.subtle.digest('SHA-256',new Uint8Array(bytes))).toString('hex');
    const reservation=await store.admin('file_prepare',{id,revision,bytes:bytes.length,hash});
    await store.uploadPrivatePdf(reservation.objectPath,bytes);
    return json(200,{data:await store.admin('file_complete',{id:reservation.id})});
   }
   const b=await readJson(req).catch(()=>null);
   if(!b||(!actions.has(b.action)&&!Object.hasOwn(operations,b.action)))return json(400,{error:'invalid_request',ref});
   if(b.action==='session_touch'||b.action==='session_end'){if(!adminSessionGateEnabled||!privileged||!await gate(b.action==='session_touch'?'touch':'end'))return json(401,{error:'authentication',ref});return json(200,{data:{ok:true}});}
   const ordinaryAction=b.action==='ask'||(b.action==='gap_submit'&&access?.eligible===true);
   if(privileged&&!ordinaryAction&&!await gate('check'))return json(401,{error:'authentication',ref});
   if(b.action==='status')return json(200,{adminSessionGate:adminSessionGateEnabled&&privileged,admin:access?.admin===true&&user.aal==='aal2',roles:user.aal==='aal2'?(access?.roles??[]):[],mfaRequired:(access?.admin===true||(access?.roles?.length??0)>0)&&user.aal!=='aal2',eligible:access?.eligible===true,aiEnabled:enabled&&access?.eligible===true&&access?.generationEnabled===true});
   if(b.action==='gap_submit'){
    if(!(access?.eligible===true||access?.admin===true&&user.aal==='aal2')||b.consent!==true||!topicById(b.topic)||!['missing','claimed'].includes(b.reason)||b.reason==='missing'&&b.topic==='outro')return json(403,{error:'forbidden',ref});
    return json(200,{data:await store.gap('submit',{topic:b.topic,reason:b.reason})});
   }
   if(b.action==='gap_list'||b.action==='gap_review'){
    if(access?.admin!==true||user.aal!=='aal2')return json(403,{error:'forbidden',ref});
    if(b.action==='gap_list')return json(200,{data:await store.gap('list',{})});
    if(!topicById(b.topic)||!integer(b.revision,1,2147483646)||!['approved','rejected'].includes(b.decision))return json(400,{error:'invalid_operation',ref});
    return json(200,{data:await store.gap('review',{topic:b.topic,revision:b.revision,decision:b.decision})});
   }
   if(b.action==='ask'){
    if(!enabled||access?.generationEnabled!==true||access?.eligible!==true||b.consent!==true||!string(b.question,300)||!uuid(b.id))return json(403,{error:'unavailable',ref});
    const topic=exactTopic(b.question);
    if(!topic)return json(200,{status:'out_of_scope'});
    const result=await runGateway({...gatewayFor(store,user),request:{id:b.id,session:user.id,question:topic.label}});
    if(result.status==='no_context'&&b.gapConsent===true){try{await store.gap('submit',{topic:topic.id,reason:'missing'});}catch{/* No prompt or personal data is logged. */}}
    return json(200,result);
   }
   if(Object.hasOwn(operations,b.action)){
    if(!canOperate(access,user.aal,b.action))return json(403,{error:'forbidden',ref});
    const payload=validateAdminOperation(b.action,b);
    if(!payload)return json(400,{error:'invalid_operation',ref});
    if(b.action==='video_discovery_state')return json(200,{data:{enabled:typeof youtubeDiscovery==='function'}});
    if(b.action==='video_discover'){
     if(typeof youtubeDiscovery!=='function')return json(503,{error:'discovery_disabled',ref});
     const result=await youtubeDiscovery({...payload,actor:user.id,store});
     return result.error?json(result.status,{error:result.error,ref}):json(200,result);
    }
    if(b.action.startsWith('video_exclusion_')){
     if(typeof youtubeDiscovery!=='function')return json(503,{error:'discovery_disabled',ref});
     return json(200,{data:await store.videoDiscovery(b.action.slice('video_exclusion_'.length),payload)});
    }
    if(b.action==='certificate_pdf'){
     const row=await store.admin('certificate_pdf',payload);
     const bytes=certificatePdf(row);
     return new Response(new Uint8Array(bytes),{status:200,headers:{...headers,'Content-Type':'application/pdf','Content-Disposition':'attachment; filename="certificado-'+payload.id+'.pdf"','Content-Security-Policy':"sandbox"}});
    }
    if(b.action==='file_download'){
     const meta=await store.admin('file_download',payload);
     const bytes=await store.downloadPrivatePdf(meta.path,meta.bytes);
     if(bytes.length!==meta.bytes||Buffer.from(await crypto.subtle.digest('SHA-256',new Uint8Array(bytes))).toString('hex')!==meta.sha256)return json(409,{error:'integrity',ref});
     return new Response(new Uint8Array(bytes),{status:200,headers:{...headers,'Content-Type':'application/pdf','Content-Disposition':'attachment; filename="'+payload.id+'.pdf"','Content-Security-Policy':"sandbox"}});
    }
    if(b.action==='member_invite'){
     if(!invitesEnabled)return json(403,{error:'invites_disabled',ref});
     const ticket=await store.admin('invite_reserve',{});
     const invited=await store.invite(payload.email);
     return json(200,{data:await store.admin('invite_complete',{id:invited,ticket:ticket.id})});
    }
    return json(200,{data:await store.admin(b.action,payload)});
   }
   if(access?.admin!==true||user.aal!=='aal2')return json(403,{error:'forbidden',ref});
   if(b.action==='test_provider_key'){
    if(!families.has(b.family)||!validProviderKeyCheck(b))return json(400,{error:'invalid_operation',ref});
    return json(200,{data:typeof providerKeyTester==='function'?await providerKeyTester(b):unavailableProviderCheck()});
   }
   if(['providers','monitor','content_list'].includes(b.action))return json(200,{data:await store.admin(b.action,{})});
   if(b.action==='member_list')return json(200,{data:await store.admin(b.action,{})});
   if(b.action==='member_update'){
    if(!uuid(b.id)||b.id===user.id||typeof b.active!=='boolean'||typeof b.eligible!=='boolean'||(!b.active&&b.eligible))return json(400,{error:'invalid_member',ref});
    return json(200,{data:await store.admin(b.action,{id:b.id,active:b.active,eligible:b.eligible})});
   }
   if(['module_list','module_save','module_state'].includes(b.action)){
    if(!ADMIN_MODULES.some(m=>m.id===b.kind))return json(400,{error:'invalid_module',ref});
    if(b.action==='module_list'){
     if(!integer(b.offset??0,0,100000))return json(400,{error:'invalid_offset',ref});
     return json(200,{data:await store.admin(b.action,{kind:b.kind,offset:b.offset??0})});
    }
    if(b.action==='module_state'){
     if(!uuid(b.id)||!integer(b.revision,1,2147483646)||!RECORD_STATES.includes(b.status))return json(400,{error:'invalid_record',ref});
     return json(200,{data:await store.admin(b.action,{kind:b.kind,id:b.id,revision:b.revision,status:b.status})});
    }
    const record=validRecord(b.kind,b.title,b.values);
    if(!record||(b.id!==undefined&&(!uuid(b.id)||!integer(b.revision,1,2147483646))))return json(400,{error:'invalid_record',ref});
    return json(200,{data:await store.admin(b.action,{kind:b.kind,id:b.id??crypto.randomUUID(),revision:b.revision??null,...record})});
   }
   if(b.action==='create_group'){
    const caps=b.caps;
    if(!string(b.label,120)||!caps||!['minuteRequests','minuteTokens','dailyRequests','dailyTokens','monthlyRequests','monthlyTokens'].every(k=>integer(caps[k],1,100000000)))return json(400,{error:'invalid_group',ref});
    return json(200,{data:await store.admin(b.action,{id:crypto.randomUUID(),label:b.label.trim(),caps:Object.fromEntries(['minuteRequests','minuteTokens','dailyRequests','dailyTokens','monthlyRequests','monthlyTokens'].map(k=>[k,caps[k]]))})});
   }
   if(['create_provider','edit_provider'].includes(b.action)){
    const draft=providerDraft(b.provider);
    const id=b.action==='create_provider'?crypto.randomUUID():b.id;
    if(!draft||!uuid(id)||(b.action==='edit_provider'&&!integer(b.revision,1,2147483646)))return json(400,{error:'invalid_provider',ref});
    const payload={id,revision:b.revision??null,provider:draft};
    if(b.action==='create_provider'){
     if(!string(b.secret,4096)||b.secret.length<8||/[\r\n]/.test(b.secret)||!masterKey)return json(400,{error:'invalid_credential',ref});
     payload.envelope=sealCredential(b.secret,masterKey,id);
    }
    return json(200,{data:await store.admin(b.action,payload)});
   }
   if(['rotate_provider','revoke_provider'].includes(b.action)){
    if(!uuid(b.id)||!integer(b.revision,1,2147483646))return json(400,{error:'invalid_provider',ref});
    const payload={id:b.id,revision:b.revision};
    if(b.action==='rotate_provider'){
     if(!string(b.secret,4096)||b.secret.length<8||/[\r\n]/.test(b.secret)||!masterKey)return json(400,{error:'invalid_credential',ref});
     payload.envelope=sealCredential(b.secret,masterKey,b.id);
    }
    return json(200,{data:await store.admin(b.action,payload)});
   }
   if(b.action==='content_save'){
    if(!string(b.title,200)||!string(b.text,12000)||!string(b.source,500)||(b.id&&!uuid(b.id)))return json(400,{error:'invalid_content',ref});
    return json(200,{data:await store.admin(b.action,{id:b.id||crypto.randomUUID(),title:b.title.trim(),text:b.text.trim(),source:b.source.trim(),revision:b.revision??null})});
   }
   if(b.action==='content_archive'){
    if(!uuid(b.id)||!integer(b.revision,1,2147483646))return json(400,{error:'invalid_content',ref});
    return json(200,{data:await store.admin(b.action,{id:b.id,revision:b.revision})});
   }
   return json(400,{error:'invalid_request',ref});
  }catch{return json(503,{error:'unavailable',ref});}
 };
}
