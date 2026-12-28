// Local browser session envelope. Only a short-lived, server-issued AAL2 access
// JWT is eligible. No refresh token, password, TOTP or authorization flags.
// Encryption protects against incidental plaintext storage, NOT same-origin XSS.
export const ADMIN_IDLE_MS=30*60*1000;
export type AdminTabSession={token:string;expires:number;lastActivity:number};
type KeyRecord={id:string;key:CryptoKey;expires:number};
export type TabKeyStore={get:(id:string)=>Promise<KeyRecord|undefined>;put:(record:KeyRecord)=>Promise<void>;remove:(id:string)=>Promise<void>;prune:(now:number)=>Promise<void>};
type TabStorage=Pick<Storage,'getItem'|'setItem'|'removeItem'>;
type Envelope={v:1;id:string;iv:string;cipher:string};
const uuid=(v:unknown):v is string=>typeof v==='string'&&/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(v);
const b64=(b:Uint8Array)=>btoa(String.fromCharCode(...b));
const bytes=(v:string)=>Uint8Array.from(atob(v),c=>c.charCodeAt(0));
const claim=(jwt:string)=>{try{const p=jwt.split('.');if(p.length!==3||jwt.length>8192||!p.every(x=>/^[A-Za-z0-9_-]+$/.test(x)))return null;const v=p[1].replace(/-/g,'+').replace(/_/g,'/');return JSON.parse(new TextDecoder().decode(bytes(v.padEnd(Math.ceil(v.length/4)*4,'='))));}catch{return null;}};
export function boundedTokenExpiry(jwt:string,expiresIn:number,now=Date.now()){const c=claim(jwt),relative=now+Math.min(expiresIn,3600)*1000;return Math.floor(Math.min(relative,Number.isSafeInteger(c?.exp)?c.exp*1000:relative,Number.isSafeInteger(c?.iat)?c.iat*1000+3600000:relative));}
export const sessionClaimId=(jwt:string)=>{const c=claim(jwt);return uuid(c?.session_id)?c.session_id:null;};
export function idleValid(s:{expires:number;lastActivity:number},now=Date.now()){
 return Number.isSafeInteger(now)&&Number.isSafeInteger(s?.expires)&&Number.isSafeInteger(s?.lastActivity)&&s.lastActivity<=now&&s.expires>now&&now-s.lastActivity<ADMIN_IDLE_MS;
}
// Ordinary users retain the existing absolute access-token lifetime. The 30-minute
// administrative idle policy is opt-in solely after server verification.
export function activeRemoteSession(s:AdminTabSession|null,administrativeIdle:boolean,now=Date.now()){
 return !!s&&(administrativeIdle?idleValid(s,now):now<s.expires);
}
// Client reads claims only to RESTRICT persistence. The server separately
// validates signatures, account membership, permissions and MFA on every request.
export function validAdminTabSession(s:AdminTabSession,now=Date.now()){
 if(!s||typeof s.token!=='string'||!idleValid(s,now))return false;
 const c=claim(s.token);
 return !!c&&c.aal==='aal2'&&c.role==='authenticated'&&uuid(c.sub)&&uuid(c.session_id)&&Number.isSafeInteger(c.exp)&&Number.isSafeInteger(c.iat)&&c.iat*1000<=now+30000&&s.expires<=c.exp*1000&&s.expires<=c.iat*1000+3600000&&s.lastActivity>=c.iat*1000-30000;
}
export function createTabSessionVault({namespace,storage,keys,cryptoApi,clock=Date.now}:{namespace:string;storage:TabStorage;keys:TabKeyStore;cryptoApi:Crypto;clock?:()=>number}){
 const slot='ludi-admin-tab-v1:'+namespace,aad=new TextEncoder().encode(slot);
 let gen=0,activeId:string|null=null,activeKey:CryptoKey|null=null,tail:Promise<void>=Promise.resolve();
 const read=():Envelope|null=>{try{const v=JSON.parse(storage.getItem(slot)||'null');return v?.v===1&&uuid(v.id)&&typeof v.iv==='string'&&v.iv.length===16&&typeof v.cipher==='string'&&v.cipher.length<=14000?v:null;}catch{return null;}};
 const clear=()=>{
  gen++;const id=activeId||read()?.id;activeId=null;activeKey=null;
  try{storage.removeItem(slot);}catch{}
  if(id)void keys.remove(id).catch(()=>{});
 };
 const save=(s:AdminTabSession):Promise<boolean>=>{
  const g=gen,snapshot={...s};
  let ok=false;
  const task=tail.then(async()=>{
   if(g!==gen||!validAdminTabSession(snapshot,clock()))return;
   try{
    if(!activeId||!activeKey){
     const id=cryptoApi.randomUUID(),key=await cryptoApi.subtle.generateKey({name:'AES-GCM',length:256},false,['encrypt','decrypt']);
     if(g!==gen)return;
     await keys.put({id,key,expires:snapshot.expires});
     if(g!==gen){await keys.remove(id);return;}
     activeId=id;activeKey=key;
    }
    const id=activeId,iv=cryptoApi.getRandomValues(new Uint8Array(12));
    const cipher=await cryptoApi.subtle.encrypt({name:'AES-GCM',iv,additionalData:aad},activeKey,new TextEncoder().encode(JSON.stringify(snapshot)));
    if(g!==gen||!validAdminTabSession(snapshot,clock()))return;
    storage.setItem(slot,JSON.stringify({v:1,id,iv:b64(iv),cipher:b64(new Uint8Array(cipher))}));ok=true;
   }catch{if(g===gen)clear();}
  });
  tail=task.catch(()=>{});return tail.then(()=>ok);
 };
 const load=async():Promise<AdminTabSession|null>=>{
  const g=gen,raw=read();
  if(!raw)return null;
  try{
   const r=await keys.get(raw.id);
   if(g!==gen)return null;
   if(!r||r.expires<=clock()||r.key.extractable||r.key.algorithm.name!=='AES-GCM')throw Error('invalid');
   const plain=await cryptoApi.subtle.decrypt({name:'AES-GCM',iv:bytes(raw.iv) as Uint8Array<ArrayBuffer>,additionalData:aad},r.key,bytes(raw.cipher) as Uint8Array<ArrayBuffer>);
   const s=JSON.parse(new TextDecoder().decode(plain));
   if(g!==gen)return null;
   if(!validAdminTabSession(s,clock())||s.expires!==r.expires)throw Error('expired');
   activeId=raw.id;activeKey=r.key;
   return {token:s.token,expires:s.expires,lastActivity:s.lastActivity};
  }catch{if(g===gen)clear();return null;}
 };
 return {save,load,clear,prune:()=>keys.prune(clock())};
}
function indexedDbKeys(indexed:IDBFactory,namespace:string):TabKeyStore{
 const name='ludi-admin-tab-keys:'+namespace;
 let dbPromise:Promise<IDBDatabase>|undefined;
 const db=()=>dbPromise??=(new Promise<IDBDatabase>((resolve,reject)=>{
  const req=indexed.open(name,1);req.onupgradeneeded=()=>req.result.createObjectStore('keys',{keyPath:'id'});
  req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(Error('key store'));
  req.onblocked=()=>reject(Error('key store'));
 }));
 const op=async<T>(mode:IDBTransactionMode,run:(s:IDBObjectStore)=>IDBRequest<T>):Promise<T>=>new Promise(async(resolve,reject)=>{
  try{const d=await db(),tx=d.transaction('keys',mode),req=run(tx.objectStore('keys'));tx.oncomplete=()=>resolve(req.result);tx.onerror=tx.onabort=()=>reject(Error('key store'));}catch{reject(Error('key store'));}
 });
 return {
  get:id=>op('readonly',s=>s.get(id)),
  put:async r=>{await op('readwrite',s=>s.put(r));},
  remove:async id=>{await op('readwrite',s=>s.delete(id));},
  prune:async now=>{const d=await db();await new Promise<void>((resolve,reject)=>{const tx=d.transaction('keys','readwrite'),r=tx.objectStore('keys').openCursor();r.onsuccess=()=>{const c=r.result;if(!c)return;if(!Number.isSafeInteger(c.value?.expires)||c.value.expires<=now)c.delete();c.continue();};tx.oncomplete=()=>resolve();tx.onerror=tx.onabort=()=>reject(Error('key store'));});}
 };
}
export function browserTabVault(namespace:string){
 try{
  if(typeof window==='undefined'||!globalThis.crypto?.subtle||!globalThis.indexedDB||!globalThis.sessionStorage)return null;
  return createTabSessionVault({namespace,storage:globalThis.sessionStorage,keys:indexedDbKeys(globalThis.indexedDB,namespace),cryptoApi:globalThis.crypto});
 }catch{return null;}
}

// Rollback cleanup: disabled clients proactively remove the tab envelope.
// If key storage is unavailable the encrypted record itself is still removed.
export function purgeBrowserTabSession(namespace:string){try{const vault=browserTabVault(namespace);if(vault)vault.clear();else globalThis.sessionStorage?.removeItem('ludi-admin-tab-v1:'+namespace);}catch{}}
