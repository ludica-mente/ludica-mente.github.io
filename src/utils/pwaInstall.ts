// The browser, not the site, decides install eligibility.
export interface InstallPrompt extends Event {prompt(): Promise<void>;userChoice:Promise<{outcome:'accepted'|'dismissed'}>}
let deferred: InstallPrompt|null = null;
const listeners=new Set<()=>void>();
const notify=()=>listeners.forEach(fn=>fn());
if(typeof window!=='undefined'){
 window.addEventListener('beforeinstallprompt',event=>{event.preventDefault();deferred=event as InstallPrompt;notify();});
 window.addEventListener('appinstalled',()=>{deferred=null;notify();});
}
export const getInstallPrompt=()=>deferred;
export function subscribeInstall(fn:()=>void){listeners.add(fn);return ()=>{listeners.delete(fn);};}
export async function promptInstall(){const event=deferred;if(!event)return 'unavailable';deferred=null;notify();try{await event.prompt();return (await event.userChoice).outcome;}catch{return 'unavailable';}}
