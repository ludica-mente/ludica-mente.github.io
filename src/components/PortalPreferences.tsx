import React, {createContext,useContext} from 'react';
import { PortalIcon, SectionIcon } from './PortalIcon';
import { localize, type Localized, ownedPages, pageNames, type Owner } from '../utils/guidance';
import type {Locale} from '../utils/locale';
import type {ReadingMaterial} from '../utils/readingMaterial';
export const PortalPreferences = createContext<{locale:Locale; favorites:string[]; toggleFavorite:(route:string)=>void; readingMode:boolean; setReadingMode:(on:boolean)=>void;volume:number;setVolume:(value:number)=>void}>({locale:'pt-BR',favorites:[],toggleFavorite:()=>{},readingMode:false,setReadingMode:()=>{},volume:50,setVolume:()=>{}});
export const usePortal = () => useContext(PortalPreferences);
export const useText = () => {const {locale}=usePortal();return (text:Localized)=>localize(locale,text);};
export function FavoriteButton({material}:{material:Pick<ReadingMaterial,'route'|'title'>}) {
 const p=usePortal(); const t=useText(); const route=material.route; if(!route || !/^(artigo|estudo|cartilha|pdf):/.test(route)) return null;
 const selected=p.favorites.includes(route); return <button type="button" className="btn ghost sm" lang={p.locale} aria-pressed={selected} aria-label={`${t(['Favorito','Favorite','Favorito'])}: ${material.title}`} onClick={()=>p.toggleFavorite(route)}><PortalIcon name="star"/> {t(['Favorito','Favorite','Favorito'])}</button>;
}
export function RelatedPages({owner,onOpen}:{owner:Owner;onOpen:(route:string)=>void}) {const t=useText();const pages=ownedPages(owner); if(!pages.length)return null;return <section className="secao related-pages" aria-label={t(['Mais recursos','More resources','Más recursos'])}><h2>{t(['Mais recursos','More resources','Más recursos'])}</h2><div className="grid">{pages.map(p=><button key={p.id} type="button" className="card" onClick={()=>onOpen(`pagina:${p.id}`)}><span className="ico" aria-hidden="true"><SectionIcon symbol={p.e}/></span><h3>{t(pageNames[p.id])}</h3><p lang="pt-BR">{p.subtitulo}</p></button>)}</div></section>}
