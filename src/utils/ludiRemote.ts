// Public build configuration only. Never accept a service-role or secret key.
import {totpQrImage} from './totpQr';
type Session={token:string;expires:number};
export type RemoteStatus={admin:boolean;eligible:boolean;aiEnabled:boolean;mfaRequired:boolean;roles?:string[]};
const url=String(import.meta.env.VITE_LUDI_SUPABASE_URL||'').replace(/\/$/,'');
const key=String(import.meta.env.VITE_LUDI_SUPABASE_PUBLISHABLE_KEY||'');
export const remoteConfigured=/^https:\/\/[a-z0-9]+\.supabase\.co$/.test(url)&&/^sb_publishable_[A-Za-z0-9_-]+$/.test(key);
let session:Session|null=null;
let sessionVersion=0;
let sessionRequests=new AbortController();
function changeSession(next:Session|null){
 const previous=sessionRequests;
 sessionVersion++;sessionRequests=new AbortController();session=next;primedFactors=null;
 previous.abort();notify();
}
const currentSessionVersion=()=>sessionVersion;
const requireCurrent=(version:number)=>{if(version!==sessionVersion)throw Error('Sessão alterada.');};
type TotpFactor={id:string;label:string};
let primedFactors:{token:string;expires:number;promise:Promise<TotpFactor[]>}|null=null;
const listeners=new Set<()=>void>();
const notify=()=>listeners.forEach(fn=>fn());
export const subscribeRemote=(fn:()=>void)=>{listeners.add(fn);return()=>{listeners.delete(fn);};};
export const signedIn=()=>!!session&&Date.now()<session.expires;
export function signOut(){changeSession(null);}
async function request(path:string,body:unknown,token?:string,method='POST',signal?:AbortSignal){
 if(!remoteConfigured)throw Error('Serviço não configurado.');
 const bound=!!token&&session?.token===token;
 const version=bound?currentSessionVersion():null;
 const signals=[AbortSignal.timeout(25000),...(signal?[signal]:[]),...(bound?[sessionRequests.signal]:[])];
 const res=await fetch(url+path,{method,headers:{apikey:key,'Content-Type':'application/json',...(token?{Authorization:'Bearer '+token}:{})},body:body===undefined?undefined:JSON.stringify(body),cache:'no-store',redirect:'error',credentials:'omit',signal:AbortSignal.any(signals)});
 const data=await res.json().catch(()=>null);
 if(version!==null)requireCurrent(version);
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
 changeSession({token:data.access_token,expires:Date.now()+Math.min(data.expires_in,3600)*1000});
 // Read-only prefetch overlaps the authorization RPC. Never use it for enrollment or permission decisions.
 if(prepareMfa){const current=data.access_token;const promise=fetchVerifiedTotp(current);void promise.catch(()=>{});primedFactors={token:current,expires:Date.now()+15000,promise};}
}
export async function remoteAction<T=unknown>(action:string,payload:Record<string,unknown>={},signal?:AbortSignal):Promise<T>{
 if(!signedIn()||!session){signOut();throw Error('Entre novamente.');}
 return request('/functions/v1/ludi-api',{...payload,action},session.token,'POST',signal);
}
export const remoteStatus=()=>remoteAction<RemoteStatus>('status');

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
 changeSession({token:result.access_token,expires:Date.now()+Math.min(result.expires_in,3600)*1000});
}
export async function logout(){const old=session?.token;signOut();if(old)try{await request('/auth/v1/logout?scope=local',{},old);}catch{/* Local access already removed; token expires on server. */}}

export async function uploadPrivatePdf(material:string,revision:number,file:File){
 if(!remoteConfigured||!signedIn()||!session)throw Error('Entre novamente.');
 const version=currentSessionVersion();
 const params=new URLSearchParams({material,revision:String(revision)});
 const res=await fetch(url+'/functions/v1/ludi-api?'+params.toString(),{method:'POST',headers:{apikey:key,Authorization:'Bearer '+session.token,'Content-Type':'application/pdf'},body:file,cache:'no-store',redirect:'error',credentials:'omit',signal:AbortSignal.any([AbortSignal.timeout(45000),sessionRequests.signal])});
 if(!res.ok)throw Error('Upload indisponível.');const data=await res.json();requireCurrent(version);return data;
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
 if(!r.ok||r.headers.get('Content-Type')!=='application/pdf')throw Error('Arquivo indisponível.');
 const blob=await r.blob();requireCurrent(version);if(blob.size>5242880)throw Error('Arquivo excede limite.');
 const object=URL.createObjectURL(blob);const a=document.createElement('a');a.href=object;a.download=(kind==='certificate_pdf'?'certificado-':'')+id+'.pdf';a.click();setTimeout(()=>URL.revokeObjectURL(object),1000);
}

export async function publicVideoCatalog():Promise<{data:unknown[]}>{return request('/functions/v1/ludi-api?catalog=videos',undefined,undefined,'GET');}
