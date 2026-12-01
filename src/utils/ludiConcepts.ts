import {normalizeTopic,topicById} from '../../shared/ludi-content-scope.mjs';
import {searchPortalContent,type KnowledgeDoc} from './knowledgeSearch';
import type {Locale} from './locale';
// Curated terms with a single approved canonical topic, not a general-purpose thesaurus.
const terms:Readonly<Record<string,readonly string[]>>=Object.freeze({
 autismo:['autismo','tea','transtorno do espectro autista','autism','asd','espectro autista'],
 tdah:['tdah','adhd','transtorno do deficit de atencao e hiperatividade'],
 'altas-habilidades':['altas habilidades','superdotacao','giftedness','altas capacidades'],
 'dupla-excepcionalidade':['dupla excepcionalidade','twice exceptional','doble excepcionalidad'],
 'sensorial':['integracao sensorial','sobrecarga sensorial','sensibilidade sensorial','sensory overload','integracion sensorial'],
 'comunicacao':['comunicacao','comunicacao alternativa','comunicacao aumentativa e alternativa','caa','aac','communication','comunicacion'],
 'crises':['crises emocionais','desregulacao emocional','meltdown','crisis emocionales'],
 'rotina':['rotina','rotinas','rotina visual','agenda visual','routine','rutina'],
 'sono':['sono','sleep','sueno'],
 'parentalidade':['orientacao parental','parentalidade','parenting','crianza'],
 'inclusao':['inclusao','inclusion'],
 'acessibilidade':['acessibilidade','accessibility','accesibilidad'],
 'brincar':['brincar','brincadeiras','play','jugar'],
 'aprendizagem':['aprendizagem','learning','aprendizaje'],
 'desenvolvimento':['desenvolvimento infantil','child development','desarrollo infantil'],
 'emocoes':['emocoes','emotions','emociones'],
 'escola':['escola','school','escuela']
});
const aliases=new Map(Object.entries(terms).flatMap(([id,values])=>values.map(value=>[value,id] as const)));
export function curatedTopic(query:string){
 const n=normalizeTopic(query);if(!n||n.length>100)return null;
 // Only entire query or explicit introductory phrase. Mixed prompts never expand.
 const stripped=n.replace(/^(?:o que e |quero saber sobre |pesquisar sobre |pesquise sobre |fale sobre |me fale sobre |informacoes sobre |conteudo sobre |materiais sobre |what is |what are |que es )/,'');
 return topicById(aliases.get(stripped));
}
// Lazy per-topic lookup; bounded scans, no extra model, network or persistent index.
// Only terms actually present in titles or summaries are used for conceptual matches.
export function conceptMatches(id:string,catalog:KnowledgeDoc[],locale:Locale):KnowledgeDoc[]{
 const variants=terms[id];if(!variants||catalog.length>1000)return [];
 const results:KnowledgeDoc[]=[];const seen=new Set<string>();
 for(const variant of variants.slice(0,8)){
  const needle=' '+normalizeTopic(variant)+' ';
  const candidates=catalog.filter(d=>(' '+normalizeTopic(d.title+' '+d.summary)+' ').includes(needle));
  for(const doc of searchPortalContent(variant,candidates,'todos',5,locale,{allTerms:true,expand:false,strictWords:true})){
   const key=doc.kind+':'+doc.id+':'+doc.route;if(seen.has(key))continue;seen.add(key);results.push(doc);if(results.length>=5)return results;
  }
 }
 return results;
}
