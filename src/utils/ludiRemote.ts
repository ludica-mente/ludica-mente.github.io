// Public build configuration only. Never accept a service-role or secret key.
import {totpQrImage} from './totpQr';
import {browserTabVault,purgeBrowserTabSession,boundedTokenExpiry,activeRemoteSession,sessionClaimId,validAdminTabSession,type AdminTabSession} from './adminTabSession';
type Session=AdminTabSession;
export type RemoteStatus={admin:boolean;eligible:boolean;aiEnabled:boolean;mfaRequired:boolean;roles?:string[];adminSessionGate?:boolean};
const url=String(import.meta.env.VITE_LUDI_SUPABASE_URL||'').replace(/\/$/,'');
const key=String(import.meta.env.VITE_LUDI_SUPABASE_PUBLISHABLE_KEY||'');
export const remoteConfigured=/^https:\/\/[a-z0-9]+\.supabase\.co$/.test(url)&&/^sb_publishable_[A-Za-z0-9_-]+$/.test(key);
export const adminTabPersistenceEnabled=remoteConfigured&&String(import.meta.env.VITE_LUDI_ADMIN_TAB_SESSION||'')==='true';
const vault=adminTabPersistenceEnabled?browserTabVault(url):null;
if(remoteConfigured&&!adminTabPersistenceEnabled)purgeBrowserTabSession(url);
let persistAuthorized=false,gateVerified=false,idleRequired=false,lastSaved=0,lastTouch=0;
let session:Session|null=null;
let sessionVersion=0;
let sessionRequests=new AbortController();
function changeSession(next:Session|null,restored=false){
 const previous=sessionRequests;
 sessionVersion++;sessionRequests=new AbortController();session=next;primedFactors=null;persistAuthorized=restored;gateVerified=restored;idleRequired=restored;lastSaved=0;lastTouch=0;
 if(!restored)vault?.clear();
 previous.abort();notify();
}
const currentSessionVersion=()=>sessionVersion;
const requireCurrent=(version:number)=>{if(version!==sessionVersion)throw Error('Sessão alterada.');};
type TotpFactor={id:string;label:string};
let primedFactors:{token:string;expires:number;promise:Promise<TotpFactor[]>}|null=null;
const listeners=new Set<()=>void>();
const notify=()=>listeners.forEach(fn=>fn());
export const subscribeRemote=(fn:()=>void)=>{listeners.add(fn);return()=>{listeners.delete(fn);};};
export const signedIn=()=>activeRemoteSession(session,idleRequired);
const broadcast=typeof window!=='undefined'&&typeof BroadcastChannel!=='undefined'?new BroadcastChannel('ludi-session-revoke:'+url):null;
if(broadcast)broadcast.onmessage=e=>{const id=session?sessionClaimId(session.token):null;if(id&&e.data?.type==='logout'&&e.data?.id===id)changeSession(null);};
export function signOut(){const id=session?sessionClaimId(session.token):null;changeSession(null);if(id)broadcast?.postMessage({type:'logout',id});}
function touchServer(version:number){if(version!==sessionVersion||!gateVerified||!signedIn())return;lastTouch=Date.now();void remoteAction('session_touch').catch(()=>{/* 401 clears access; other failures never extend server deadline. */});}
export function recordRemoteActivity(){if(!session||!idleRequired)return;if(!signedIn()){void logout();return;}session.lastActivity=Date.now();
 if(persistAuthorized&&vault&&session.lastActivity-lastSaved>=1000){lastSaved=session.lastActivity;void vault.save(session);}
 if(gateVerified&&session.lastActivity-lastTouch>=5000)touchServer(sessionVersion);
}
export function enforceRemoteIdle(){if(session&&!signedIn())void logout();}
function freshSession(token:string,expiresIn:number):Session{const now=Date.now();return {token,expires:now+Math.min(expiresIn,3600)*1000,lastActivity:now};}
async function request(path:string,body:unknown,token?:string,method='POST',signal?:AbortSignal){
 if(!remoteConfigured)throw Error('Serviço não configurado.');
 const bound=!!token&&session?.token===token;
 const version=bound?currentSessionVersion():null;
 const signals=[AbortSignal.timeout(25000),...(signal?[signal]:[]),...(bound?[sessionRequests.signal]:[])];
 const res=await fetch(url+path,{method,headers:{apikey:key,'Content-Type':'application/json',...(token?{Authorization:'Bearer '+token}:{})},body:body===undefined?undefined:JSON.stringify(body),cache:'no-store',redirect:'error',credentials:'omit',signal:AbortSignal.any(signals)});
 const data=await res.json().catch(()=>null);
 if(version!==null){requireCurrent(version);if(!signedIn()){void logout();throw Error('Sessão expirada.');}}
 if(!res.ok){
  if(res.status===401&&bound)signOut();
  const ref=typeof data?.ref==='string'&&/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(data.ref)?data.ref:null;
  throw Error('Solicitação não concluída.'+(ref?' Ref. '+ref:''));
 }
 return data;
}
export async function signIn(email:string,password:string,prepareMfa=false){
 signOut();
 const version=currentSessionVersion();
 const data=await request('/auth/v1/token?grant_type=password',{email,password},undefined,'POST',sessionRequests.signal);
 requireCurrent(version);
 if(typeof data?.access_token!=='string'||typeof data.expires_in!=='number'||data.expires_in<=0)throw Error('Sessão inválida.');
 changeSession(freshSession(data.access_token,data.expires_in));
 // Read-only prefetch overlaps the authorization RPC. Never use it for enrollment or permission decisions.
 if(prepareMfa){const current=data.access_token;const promise=fetchVerifiedTotp(current);void promise.catch(()=>{});primedFactors={token:current,expires:Date.now()+15000,promise};}
}
export async function remoteAction<T=unknown>(action:string,payload:Record<string,unknown>={},signal?:AbortSignal):Promise<T>{
 if(!signedIn()||!session){if(session)void logout();else signOut();throw Error('Entre novamente.');}
 return request('/functions/v1/ludi-api',{...payload,action},session.token,'POST',signal);
}
export async function remoteStatus(){
 const version=currentSessionVersion();
 try{
  const r=await remoteAction<RemoteStatus>('status');requireCurrent(version);
  gateVerified=r?.adminSessionGate===true&&r.mfaRequired===false&&(r.admin===true||(r.roles?.length??0)>0);
  // Only a confirmed, enabled server gate changes the legacy session policy.
  idleRequired=gateVerified;
  if(session&&idleRequired){session.expires=Math.min(session.expires,boundedTokenExpiry(session.token,3600));if(!signedIn()){void logout();throw Error('Sessão expirada.');}}
  if(session&&vault){
   if(gateVerified&&r.admin===true&&validAdminTabSession(session)){
    persistAuthorized=true;lastSaved=session.lastActivity;
    const saved=await Promise.race([vault.save(session),new Promise<boolean>(r=>setTimeout(()=>r(false),3000))]);
    requireCurrent(version);if(!saved){persistAuthorized=false;vault.clear();}
   }else{persistAuthorized=false;vault.clear();}
  }
  return r;
 }catch(e){if(version===sessionVersion){persistAuthorized=false;gateVerified=false;vault?.clear();}throw e;}
}
let restorePromise:Promise<boolean>|null=null;
export function restoreRemoteSession():Promise<boolean>{
 if(!vault||session)return Promise.resolve(signedIn());
 if(restorePromise)return restorePromise;
 const version=currentSessionVersion();
 restorePromise=(async()=>{try{void vault.prune().catch(()=>{});const saved=await Promise.race([vault.load(),new Promise<null>(r=>setTimeout(()=>r(null),3000))]);requireCurrent(version);
 if(!saved){vault.clear();return false;}
 // Reload is not activity. Verify live backend permissions/MFA before installing token.
 const s=await request('/functions/v1/ludi-api',{action:'status'},saved.token,'POST',AbortSignal.timeout(10000));requireCurrent(version);
 if(s?.adminSessionGate!==true||s.admin!==true||s.mfaRequired!==false||!validAdminTabSession(saved)){vault.clear();return false;}
 changeSession(saved,true);return true;
 }catch{if(currentSessionVersion()===version)vault.clear();return false;}finally{restorePromise=null;}})();return restorePromise;
}

const token=()=>{if(!signedIn()||!session)throw Error('Entre novamente.');return session.token;};
async function fetchVerifiedTotp(current:string):Promise<TotpFactor[]>{const user=await request('/auth/v1/user',undefined,current,'GET');return Array.isArray(user?.factors)?user.factors.filter((f:Record<string,unknown>)=>f.factor_type==='totp'&&f.status==='verified'&&typeof f.id==='string').map((f:Record<string,unknown>)=>({id:String(f.id),label:String(f.friendly_name||'Aplicativo autenticador')})):[];}
export async function listTotpFactors(){const current=token();const prefetched=primedFactors;primedFactors=null;if(prefetched?.token===current&&prefetched.expires>Date.now()){try{return await prefetched.promise;}catch{/* Retry read if prefetch failed. */}}return fetchVerifiedTotp(current);}
export async function enrollTotp(){
 // Replace only this signed-in user's incomplete Ludicamente TOTP enrollment on explicit setup.
 const current=token();
 const user=await request('/auth/v1/user',undefined,current,'GET');
 const factors:Array<Record<string,unknown>>=Array.isArray(user?.factors)?user.factors:[];
 if(factors.some(f=>f.factor_type==='totp'&&f.status==='verified'))throw Error('Já existe um autenticador confirmado. Saia e entre novamente.');
 for(const factor of factors){
  if(factor.factor_type==='totp'&&factor.status==='unverified'&&factor.friendly_name==='Ludicamente'&&typeof factor.id==='string'&&/^[0-9a-f-]{36}$/i.test(factor.id)){
   if(token()!==current)throw Error('Sessão alterada.');
   await request('/auth/v1/factors/'+factor.id,undefined,current,'DELETE');
  }
 }
 if(token()!==current)throw Error('Sessão alterada.');
 const result=await request('/auth/v1/factors',{factor_type:'totp',friendly_name:'Ludicamente',issuer:'Ludicamente'},current);if(typeof result?.id!=='string'||typeof result?.totp?.secret!=='string')throw Error('Não foi possível iniciar MFA.');const qrCode=totpQrImage(result.totp.qr_code);
 return {id:String(result.id),secret:String(result.totp.secret),qrCode};}
export async function verifyTotp(factorId:string,code:string){
 if(!/^[0-9a-f-]{36}$/i.test(factorId)||!/^\d{6}$/.test(code))throw Error('Código inválido.');
 const version=currentSessionVersion(),current=token();
 const challenge=await request('/auth/v1/factors/'+factorId+'/challenge',{},current);
 requireCurrent(version);
 if(typeof challenge?.id!=='string')throw Error('Desafio indisponível.');
 const result=await request('/auth/v1/factors/'+factorId+'/verify',{challenge_id:challenge.id,code},current);
 requireCurrent(version);
 if(typeof result?.access_token!=='string'||!Number.isFinite(result.expires_in)||result.expires_in<=0)throw Error('Verificação inválida.');
 changeSession(freshSession(result.access_token,result.expires_in));
}
export async function logout(){const old=session?.token,gate=gateVerified;signOut();if(old){if(gate)try{await request('/functions/v1/ludi-api',{action:'session_end'},old,'POST',AbortSignal.timeout(5000));}catch{/* Local access already removed. */}
 try{await request('/auth/v1/logout?scope=local',{},old,'POST',AbortSignal.timeout(5000));}catch{/* If unreachable, server idle gate and JWT expiry still bound access; no immediate revocation promise. */}}}

export async function uploadPrivatePdf(material:string,revision:number,file:File){
 if(!remoteConfigured||!signedIn()||!session)throw Error('Entre novamente.');
 const version=currentSessionVersion();
 const params=new URLSearchParams({material,revision:String(revision)});
 const res=await fetch(url+'/functions/v1/ludi-api?'+params.toString(),{method:'POST',headers:{apikey:key,Authorization:'Bearer '+session.token,'Content-Type':'application/pdf'},body:file,cache:'no-store',redirect:'error',credentials:'omit',signal:AbortSignal.any([AbortSignal.timeout(45000),sessionRequests.signal])});
 if(res.status===401&&currentSessionVersion()===version)signOut();if(!res.ok)throw Error('Upload indisponível.');const data=await res.json();requireCurrent(version);if(!signedIn()){void logout();throw Error('Sessão expirada.');}return data;
}
export async function requestRecovery(email:string){await request('/auth/v1/recover',{email});}
export async function completeAuthCode(email:string,code:string,type:'invite'|'recovery',password:string){
 const data=await request('/auth/v1/verify',{email,token:code,type});
 if(typeof data?.access_token!=='string')throw Error('Código não confirmado.');
 await request('/auth/v1/user',{password},data.access_token,'PUT');
 // Do not persist the temporary session. Log in with the new password.
 try{await request('/auth/v1/logout?scope=local',{},data.access_token);}catch{}
}

export async function downloadPrivatePdf(id:string,kind:'file_download'|'certificate_pdf'='file_download'){
 if(!remoteConfigured||!signedIn()||!session||!/^[0-9a-f-]{36}$/i.test(id))throw Error('Acesso inválido.');
 const version=currentSessionVersion();
 const r=await fetch(url+'/functions/v1/ludi-api',{method:'POST',headers:{apikey:key,Authorization:'Bearer '+session.token,'Content-Type':'application/json'},body:JSON.stringify({action:kind,id}),cache:'no-store',redirect:'error',credentials:'omit',signal:AbortSignal.any([AbortSignal.timeout(45000),sessionRequests.signal])});
 if(r.status===401&&currentSessionVersion()===version)signOut();if(!r.ok||r.headers.get('Content-Type')!=='application/pdf')throw Error('Arquivo indisponível.');
 const blob=await r.blob();requireCurrent(version);if(!signedIn()){void logout();throw Error('Sessão expirada.');}if(blob.size>5242880)throw Error('Arquivo excede limite.');
 const object=URL.createObjectURL(blob);const a=document.createElement('a');a.href=object;a.download=(kind==='certificate_pdf'?'certificado-':'')+id+'.pdf';a.click();setTimeout(()=>URL.revokeObjectURL(object),1000);
}

export async function publicVideoCatalog():Promise<{data:unknown[]}>{return request('/functions/v1/ludi-api?catalog=videos',undefined,undefined,'GET');}
