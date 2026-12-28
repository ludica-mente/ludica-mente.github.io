import {AI_PRESETS} from '../../shared/ai-provider-catalog.mjs';
export const quotaKeys=['minuteRequests','minuteTokens','dailyRequests','dailyTokens','monthlyRequests','monthlyTokens'] as const;
export type ImportCaps=Record<typeof quotaKeys[number],number>;
export type ProviderImportRow={family:string;label:string;model:string;group:string;caps:ImportCaps;maxConcurrent:number;maxOutputTokens:number;priority:number;apiKey:string};
const familyIds=new Set(AI_PRESETS.map(p=>p.id));
const caps={minuteRequests:1,minuteTokens:8000,dailyRequests:10,dailyTokens:80000,monthlyRequests:100,monthlyTokens:800000};
// Conservative pilot ceilings, not provider quota guarantees; all imported entries stay disabled.
export function providerImportTemplate(){
 const candidates=[['groq','Ludi - GroqCloud','openai/gpt-oss-20b','GroqCloud - Piloto gratuito'],
 ['openrouter','Ludi - OpenRouter','qwen/qwen3.8-27b:free','OpenRouter - Piloto gratuito'],
 ['sambanova','Ludi - SambaNova (somente avaliação)','gpt-oss-120b','SambaNova - Avaliação gratuita'],
 ['gemini','Ludi - Gemini (avaliação adulta)','gemini-3.5-flash-lite','Gemini - Avaliação adulta']];
 return {schema:'alfa-omega.ai-provider-import',version:1,providers:candidates.map(([family,label,model,group],i)=>({family,label,model,group,caps:{...caps},maxConcurrent:1,maxOutputTokens:512,priority:100+i*10,apiKey:''}))};
}
const record=(v:unknown):v is Record<string,unknown>=>!!v&&typeof v==='object'&&!Array.isArray(v);
const bounded=(v:unknown,max:number)=>typeof v==='string'&&v.trim().length>0&&v.length<=max&&!/[\u0000-\u001f]/.test(v);
const integer=(v:unknown,min:number,max:number)=>typeof v==='number'&&Number.isSafeInteger(v)&&v>=min&&v<=max;
export function parseProviderImport(text:string):ProviderImportRow[]{
 if(new TextEncoder().encode(text).length>128*1024)throw Error('Arquivo acima de 128 KB.');
 let data:unknown;try{data=JSON.parse(text);}catch{throw Error('JSON inválido.');}
 if(!record(data)||data.schema!=='alfa-omega.ai-provider-import'||data.version!==1||!Array.isArray(data.providers)||!data.providers.length||data.providers.length>30||Object.keys(data).some(k=>!['schema','version','providers'].includes(k)))throw Error('Formato ou versão não reconhecidos.');
 const seen=new Set<string>(),groups=new Map<string,string>();
 return data.providers.map((v,i)=>{
  const fail=()=>{throw Error('Confira os campos da integração '+(i+1)+'.');};
  if(!record(v)||Object.keys(v).some(k=>!['family','label','model','group','caps','maxConcurrent','maxOutputTokens','priority','apiKey'].includes(k)))return fail();
  if(typeof v.family!=='string'||!familyIds.has(v.family)||!bounded(v.label,120)||!bounded(v.model,200)||!bounded(v.group,120)||!record(v.caps)||Object.keys(v.caps).length!==quotaKeys.length||!quotaKeys.every(k=>integer((v.caps as Record<string,unknown>)[k],1,100000000))||!integer(v.maxConcurrent,1,20)||!integer(v.maxOutputTokens,1,512)||!integer(v.priority,1,1000)||typeof v.apiKey!=='string'||(v.apiKey!==''&&(v.apiKey.trim().length<8||v.apiKey.length>4096||!bounded(v.apiKey,4096))))return fail();
  const row=v as unknown as ProviderImportRow;const c=row.caps;
  if(c.minuteRequests>c.dailyRequests||c.dailyRequests>c.monthlyRequests||c.minuteTokens>c.dailyTokens||c.dailyTokens>c.monthlyTokens||row.maxOutputTokens>c.minuteTokens||row.maxConcurrent>c.minuteRequests)return fail();
  const key=row.family+'|'+row.model.trim().toLowerCase(),gkey=row.group.trim().toLowerCase();
  if(seen.has(key))throw Error('Modelo duplicado na integração '+(i+1)+'.');
  seen.add(key);
  const sig=JSON.stringify(quotaKeys.map(k=>c[k]));if(groups.has(gkey)&&groups.get(gkey)!==sig)throw Error('Cotas diferentes para o mesmo grupo.');groups.set(gkey,sig);
  return {family:row.family,label:row.label.trim(),model:row.model.trim(),group:row.group.trim(),caps:{...row.caps},maxConcurrent:row.maxConcurrent,maxOutputTokens:row.maxOutputTokens,priority:row.priority,apiKey:row.apiKey.trim()};
 });
}
