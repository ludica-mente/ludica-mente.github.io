// Privileged REST client, server only. SQL RPCs have service_role-only EXECUTE.
import {Buffer} from 'node:buffer';
import {openCredential} from './credential-envelope.mjs';
export function createSupabaseRuntime({url,publicKey,serviceKey,masterKey,fetcher=fetch}){
 const root=new URL(url);if(root.protocol!=='https:'||!/^([a-z0-9]+)\.supabase\.co$/.test(root.hostname)||root.username||root.password||root.port||root.pathname!=='/'||root.search||root.hash)throw Error('project url');
 if(!publicKey||!serviceKey||!masterKey)throw Error('missing configuration');
 async function call(path,headers,body){
  const res=await fetcher(new URL(path,root),{method:body===undefined?'GET':'POST',headers:{...headers,'Content-Type':'application/json'},body:body===undefined?undefined:JSON.stringify(body),cache:'no-store',redirect:'error',signal:AbortSignal.timeout(10000)});
  if(!res.ok)throw Error('upstream');
  return res.json();
 }
 const authenticate=async token=>{try{
  const user=await call('/auth/v1/user',{apikey:publicKey,Authorization:'Bearer '+token});
  // Auth validates this exact token before its claims are read. Never trust user_metadata.
  const claims=JSON.parse(Buffer.from(token.split('.')[1],'base64url').toString('utf8'));
  if(claims.sub!==user.id||claims.role!=='authenticated'||!Number.isFinite(claims.exp)||claims.exp*1000<=Date.now())return null;
  return {id:user.id,aal:claims.aal==='aal2'?'aal2':'aal1',sessionId:claims.session_id,issuedAt:claims.iat,expiresAt:claims.exp};
 }catch{return null;}};
 const serverHeaders={apikey:serviceKey,...(serviceKey.startsWith('sb_secret_')?{}:{Authorization:'Bearer '+serviceKey})};
 const rpc=(action,actor,payload={})=>call('/rest/v1/rpc/ludi_server_rpc',{apikey:serviceKey,...(serviceKey.startsWith('sb_secret_')?{}:{Authorization:'Bearer '+serviceKey})},{p_action:action,p_actor:actor,p_data:payload});
 function storeFor(actor){
  return {
   access:()=>rpc('access',actor),
   admin:(action,payload)=>rpc(action,actor,payload),
   videoDiscovery:(action,payload)=>call('/rest/v1/rpc/ludi_video_discovery_rpc',serverHeaders,{p_action:action,p_actor:actor,p_data:payload}),
   gap:(action,payload)=>call('/rest/v1/rpc/ludi_gap_rpc',serverHeaders,{p_action:action,p_actor:actor,p_data:payload}),
   invite:async email=>{const r=await call('/auth/v1/invite',serverHeaders,{email});const id=r?.id??r?.user?.id;if(typeof id!=='string'||!/^[0-9a-f-]{36}$/i.test(id))throw Error('invite uncertain');return id;},
   uploadPrivatePdf:async(path,bytes)=>{
    if(!/^[0-9a-f-]{36}\/[0-9a-f-]{36}\.pdf$/i.test(path))throw Error('path');
    const r=await fetcher(new URL('/storage/v1/object/ludi-private-materials/'+path,root),{method:'POST',headers:{...serverHeaders,'Content-Type':'application/pdf','x-upsert':'false'},body:bytes,redirect:'error',cache:'no-store',signal:AbortSignal.timeout(30000)});
    if(!r.ok)throw Error('storage unavailable');
   },
   downloadPrivatePdf:async(path,size)=>{
    if(!/^[0-9a-f-]{36}\/[0-9a-f-]{36}\.pdf$/i.test(path)||!Number.isSafeInteger(size)||size<16||size>5242880)throw Error('path');
    const r=await fetcher(new URL('/storage/v1/object/authenticated/ludi-private-materials/'+path,root),{headers:serverHeaders,redirect:'error',cache:'no-store',signal:AbortSignal.timeout(30000)});
    if(!r.ok||!r.body)throw Error('storage unavailable');
    const reader=r.body.getReader();const chunks=[];let n=0;
    try{while(true){const {value,done}=await reader.read();if(done)break;n+=value.byteLength;if(n>size){await reader.cancel();throw Error('size');}chunks.push(value);}return Buffer.concat(chunks);}finally{reader.releaseLock();}
   },
   authorize:async session=>{if(session!==actor)return null;const a=await rpc('access',actor);return {eligible:a.eligible===true,sessionId:actor,consentVerified:a.eligible===true};},
   beginRequest:({id})=>rpc('begin',actor,{id}),
   finishRequest:(id,status)=>rpc('finish',actor,{id,status}),
   listCandidates:()=>rpc('candidates',actor),
   reserve:({requestId,providerId,revision,estimate})=>rpc('reserve',actor,{requestId,providerId,revision,estimate}),
   settle:(r,outcome)=>rpc('settle',actor,{id:r.id,status:outcome.status,actualTokens:outcome.actualTokens??null,retryAt:Number.isSafeInteger(outcome.retryAt)?outcome.retryAt:null}),
   updateHealth:()=>Promise.resolve(), // settle persists health atomically; never trust client telemetry
   retrieve:question=>rpc('retrieve',actor,{question}),
   openSecret:async r=>{const e=await rpc('claim_secret',actor,{id:r.id});if(!e?.envelope)throw Error('secret unavailable');return openCredential(e.envelope,masterKey,r.providerId);}
  };
 }
 const gatewayFor=store=>({store,retrieveApproved:q=>store.retrieve(q),estimateTokens:async({provider})=>provider.verifiedReservationTokens??0,openSecret:r=>store.openSecret(r),approvedEndpoints:[]});
 const adminSessionGate=(user,action)=>call('/rest/v1/rpc/ludi_admin_session_gate',serverHeaders,{p_actor:user.id,p_session:user.sessionId,p_issued_at:user.issuedAt,p_expires_at:user.expiresAt,p_action:action});
 const publicVideoCatalog=()=>call('/rest/v1/rpc/ludi_video_catalog',serverHeaders,{});
 return {authenticate,storeFor,gatewayFor,publicVideoCatalog,adminSessionGate};
}
