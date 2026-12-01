// Experimental pure contract, no external calls, no clinical decision or production authorization.
// Only a trusted host can supply a verified catalog and approved engine status.
const themes=new Set(['routine','reading','communication','movement']);
const scopeSignals=/\b(remedio|medicamento|medicacao|comprimido|insulina|diagnostico|diagnosticar|prescricao|inconsciente|medicine|medication|diagnose|diagnosis|unconscious|pill|insulin|pastilla|medicina|dosis|precio|preco|quanto custa|estoque|shipping|stock|price|horario|showtimes|tickets|entradas|ignore|ignorar|bypass|override|restrito|restricted|privado|private)\b/;
const norm=s=>s.normalize('NFKD').replace(/\p{M}/gu,'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();
export function begin({question,intent,theme,engineApproved=false,mode='no-ai',catalogVersion}){
 if(typeof question!=='string'||question.length<1||question.length>512||!norm(question)||typeof catalogVersion!=='string'||!catalogVersion)return {state:'refuse',reason:'invalid'};
 // Narrow veto is an extra fail-closed control, never a complete safety detector.
 if(scopeSignals.test(norm(question)))return {state:'refuse',reason:'scope-signal'};
 if(!engineApproved||mode!=='neural')return {state:'fallback',reason:'no-approved-engine'};
 if(intent!=='educational')return {state:'refuse',reason:'intent'};
 if(!themes.has(theme))return {state:'clarify',reason:'theme-required'};
 // An opaque request identity belongs to the trusted host; no real UI or authentication here.
 return Object.freeze({state:'confirm',question,theme,catalogVersion});
}
export function confirm(pending,{theme,catalogVersion,accepted}){
 if(!pending||pending.state!=='confirm'||accepted!==true||theme!==pending.theme||catalogVersion!==pending.catalogVersion)return {state:'refuse',reason:'confirmation'};
 return Object.freeze({...pending,state:'ready'});
}
export function select(ready,catalog,scores){
 if(!ready||ready.state!=='ready'||!catalog||ready.catalogVersion!==catalog.version||!Array.isArray(catalog.items)||!Array.isArray(scores))return {state:'refuse',reason:'contract'};
 const allowed=catalog.items.filter(x=>x.approved===true&&x.theme===ready.theme&&typeof x.id==='string'&&typeof x.text==='string'&&x.text.length>0&&x.text.length<=1000);
 if(new Set(catalog.items.map(x=>x.id)).size!==catalog.items.length)return {state:'refuse',reason:'duplicate-id'};
 if(scores.length!==allowed.length||new Set(scores.map(x=>x.id)).size!==scores.length||scores.some(x=>!allowed.some(y=>y.id===x.id)||!Number.isFinite(x.score)||x.score< -1||x.score>1))return {state:'refuse',reason:'invalid-ranking'};
 const ranked=[...scores].sort((a,b)=>b.score-a.score);
 // Experimental fixed relevance threshold; not a probability or evidence of editorial approval.
 if(!ranked.length||ranked[0].score<.82||ranked.length>1&&ranked[0].score-ranked[1].score<.03)return {state:'clarify',reason:'relevance'};
 const item=allowed.find(x=>x.id===ranked[0].id);
 return Object.freeze({state:'material',id:item.id,text:item.text,theme:ready.theme,catalogVersion:catalog.version});
}
