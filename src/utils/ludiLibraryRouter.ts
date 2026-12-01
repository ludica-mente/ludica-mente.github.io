import {searchPortalContent,type KnowledgeDoc} from './knowledgeSearch';
import {exactTopic} from '../../shared/ludi-content-scope.mjs';
import type {Locale} from './locale';
import {curatedTopic,conceptMatches} from './ludiConcepts';
// Memory-only, canonical topics only. Replaced catalog arrays invalidate results automatically.
// No raw queries, private text, remote answers or personal histories are cached.
const cache=new WeakMap<KnowledgeDoc[],Map<string,KnowledgeDoc[]>>();
export function localLibraryResults(question:string,catalog:KnowledgeDoc[],locale:Locale){
 const topic=exactTopic(question)||curatedTopic(question);
 const key=topic?locale+':'+topic.id:'';
 let items=cache.get(catalog);if(!items){items=new Map();cache.set(catalog,items);}
 if(key&&items.has(key)){const hit=items.get(key)!;items.delete(key);items.set(key,hit);return hit.slice();}
 const direct=searchPortalContent(topic?.label||question.trim(),catalog,'todos',5,locale,{allTerms:true,expand:false,strictWords:true});
 const matches=direct.length||!topic?direct:conceptMatches(topic.id,catalog,locale);
 if(key){if(items.size>=80)items.delete(items.keys().next().value!);items.set(key,matches.slice());}
 return matches;
}
export function boundedSpeech(text:string,max=480){
 const safe=String(text||'').trim();if(safe.length<=max)return safe;
 const complete=safe.slice(0,max).match(/^.*[.!?](?=\s|$)/s)?.[0];
 return complete||safe.slice(0,max).replace(/\s+\S*$/,'')+'…';
}
