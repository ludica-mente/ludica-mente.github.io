import React,{useState} from 'react';
import {searchPortalContent,type KnowledgeDoc} from '../utils/knowledgeSearch';
import type {Locale} from '../utils/locale';
export function LocalLudiGuide({catalog,locale,onSelect}:{catalog:KnowledgeDoc[];locale:Locale;onSelect:(route:string)=>void}){
 const [query,setQuery]=useState('');const [submitted,setSubmitted]=useState('');const results=submitted?searchPortalContent(submitted,catalog,'todos',5,locale):[];
 const t=(pt:string,en:string,es:string)=>locale==='en'?en:locale==='es'?es:pt;
 return <section className="card" aria-label={t('Busca local com a Ludi','Local search with Ludi','Búsqueda local con Ludi')}>
 <h3>{t('Encontre materiais no acervo','Find resources in the library','Encuentra materiales en la biblioteca')}</h3>
 <p>{t('Busca local, sem IA externa. Pesquise temas, não nomes ou informações de saúde.','Local search, no external AI. Search topics, not names or health information.','Búsqueda local, sin IA externa. Busca temas, no nombres ni datos de salud.')}</p>
 <form onSubmit={e=>{e.preventDefault();setSubmitted(query.trim());}}><label>{t('Assunto da pesquisa','Search topic','Tema de búsqueda')}<input type="search" maxLength={160} value={query} onChange={e=>setQuery(e.target.value)}/></label><button className="btn" type="submit" disabled={!query.trim()}>{t('Buscar materiais','Find resources','Buscar materiales')}</button></form>
 {submitted&&<p role="status">{results.length? t('Materiais encontrados: ','Resources found: ','Materiales encontrados: ')+results.length:t('Nenhum resultado. Experimente outro tema.','No results. Try another topic.','Sin resultados. Prueba otro tema.')}</p>}
 {results.map(r=><article key={r.kind+':'+r.id}><button type="button" className="btn ghost" onClick={()=>onSelect(r.route)}>{r.title}</button><p>{r.summary}</p></article>)}
 </section>;
}
