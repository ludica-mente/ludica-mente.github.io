// Public build configuration only. Never accept a service-role or secret key.
type Session={token:string;expires:number};
export type RemoteStatus={admin:boolean;eligible:boolean;aiEnabled:boolean};
const url=String(import.meta.env.VITE_LUDI_SUPABASE_URL||'').replace(/\/$/,'');
const key=String(import.meta.env.VITE_LUDI_SUPABASE_PUBLISHABLE_KEY||'');
export const remoteConfigured=/^https:\/\/[a-z0-9]+\.supabase\.co$/.test(url)&&/^sb_publishable_[A-Za-z0-9_-]+$/.test(key);
let session:Session|null=null;
const listeners=new Set<()=>void>();
const notify=()=>listeners.forEach(fn=>fn());
export const subscribeRemote=(fn:()=>void)=>{listeners.add(fn);return()=>{listeners.delete(fn);};};
export const signedIn=()=>!!session&&Date.now()<session.expires;
export function signOut(){session=null;notify();}
async function request(path:string,body:unknown,token?:string){
 if(!remoteConfigured)throw Error('Serviço não configurado.');
 const res=await fetch(url+path,{method:'POST',headers:{apikey:key,'Content-Type':'application/json',...(token?{Authorization:'Bearer '+token}:{})},body:JSON.stringify(body),cache:'no-store',redirect:'error',credentials:'omit',signal:AbortSignal.timeout(25000)});
 const data=await res.json().catch(()=>null);
 if(!res.ok){if(res.status===401&&token)signOut();throw Error('Solicitação não concluída.'+(typeof data?.ref==='string'?' Ref. '+data.ref:''));}
 return data;
}
export async function signIn(email:string,password:string){
 const data=await request('/auth/v1/token?grant_type=password',{email,password});
 if(typeof data?.access_token!=='string'||typeof data.expires_in!=='number'||data.expires_in<=0)throw Error('Sessão inválida.');
 session={token:data.access_token,expires:Date.now()+Math.min(data.expires_in,3600)*1000};notify();
}
export async function remoteAction<T=unknown>(action:string,payload:Record<string,unknown>={}):Promise<T>{
 if(!signedIn()||!session){signOut();throw Error('Entre novamente.');}
 return request('/functions/v1/ludi-api',{...payload,action},session.token);
}
export const remoteStatus=()=>remoteAction<RemoteStatus>('status');
