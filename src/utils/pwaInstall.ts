// The browser decides whether native installation is available.
// No prompt does NOT prove that an app is installed.
export interface InstallPrompt extends Event {prompt():Promise<void>;userChoice:Promise<{outcome:'accepted'|'dismissed'}>}
let deferred:InstallPrompt|null=null,installedThisSession=false;
const listeners=new Set<()=>void>();
const notify=()=>listeners.forEach(fn=>fn());
export function isStandalone(){return typeof window!=='undefined'&&(matchMedia('(display-mode: standalone)').matches||(navigator as Navigator & {standalone?:boolean}).standalone===true);}
export function installationState():'standalone'|'known'|'available'|'unknown'{
 if(isStandalone())return 'standalone';
 if(deferred)return 'available';
 if(installedThisSession)return 'known';
 return 'unknown';
}
if(typeof window!=='undefined'){
 window.addEventListener('beforeinstallprompt',event=>{event.preventDefault();deferred=event as InstallPrompt;installedThisSession=false;notify();});
 window.addEventListener('appinstalled',()=>{deferred=null;installedThisSession=true;notify();});
 matchMedia('(display-mode: standalone)').addEventListener?.('change',notify);
 window.addEventListener('focus',notify);
}
export const getInstallPrompt=()=>deferred;
export function subscribeInstall(fn:()=>void){listeners.add(fn);return()=>{listeners.delete(fn);};}
export async function promptInstall(){const event=deferred;if(!event)return 'unavailable';deferred=null;notify();try{await event.prompt();const result=(await event.userChoice).outcome;if(result==='accepted')installedThisSession=true;notify();return result;}catch{return 'unavailable';}}
