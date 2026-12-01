// Experimental selection policy: physical compatibility is not certified.
export const PACKAGE_BYTES=146863628;
export const RELEASE_APPROVED=false;
export function decide(d,options={}){
 const fallback=reason=>({engine:'library',reason,network:false,download:false});
 if(!['auto','local','no-ai'].includes(options.mode)||options.mode==='no-ai')return fallback('mode');
 if(d.visible!==true||d.secure!==true||d.wasm!==true||d.worker!==true)return fallback('capability');
 if(d.memory!==null&&(!Number.isFinite(d.memory)||d.memory<=2))return fallback('memory');
 // Unknown memory remains a research candidate, not authorization to load a heavy model.
 if(d.memory===null||!Number.isFinite(d.threads)||d.threads<1)return fallback('unknown');
 if(options.lab!==true||options.consent!==true)return fallback('not-approved');
 if(d.installed!==true)return fallback('not-installed');
 if(d.online!==false)return fallback('offline-lab-only');
 return {engine:'e5-lab',reason:'explicit-lab',network:false,download:false};
}
export async function execute(d,options,neural,library){
 const plan=decide(d,options);
 if(plan.engine!=='e5-lab')return {plan,value:await library(plan.reason)};
 try{return {plan,value:await neural()};}
 catch{return {plan:{engine:'library',reason:'engine-failed',network:false,download:false},value:await library('engine-failed')};}
}
