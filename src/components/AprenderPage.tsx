import './library-launch.css';
import './aprender-unificado.css';
import { LIVROS_RECOMENDADOS } from '../data/pagesData';
import { guidanceTopics } from '../utils/guidance';
import { VIDEO_TOPICS, youtubeUrls } from '../../shared/video-library.mjs';
import { publicVideoCatalog, remoteConfigured } from '../utils/ludiRemote';
import { mergeApprovedVideos } from '../utils/publicVideoCollection';
import { publicEditorialVideos } from '../data/editorialVideoStarter';
import { IconText, PortalIcon, SectionIcon } from './PortalIcon';
import {controlText,ageText} from "../utils/controlLocale";
import { filterText } from '../utils/interfaceText';
import { FavoriteButton,useText,usePortal } from './PortalPreferences';
import React, { useEffect, useRef, useState } from 'react';
import { resolveReading } from '../utils/readingMaterial';
import { ReadingActions } from './ReadingActions';
import { PublicVideoFrame } from './PublicVideoFrame';
import { PDF_CATALOG } from '../data/pdfCatalog';
import { approvedPdfRecords } from '../utils/pdfLibrary';
import {
  AREAS,
  ARTIGOS,
  CARTILHAS,
  ESTUDOS_BASE,
  MARCOS,
  TEMAS_AP,
} from '../data/portalData';
import {
  RemoteArtigo,
  RemoteCartilha,
  RemoteEstudo,
  RemoteVideo,
} from '../services/preview';

interface AprenderPageProps {
  tema: string;
  tipo: string;
  query: string;
  onQueryChange: (value: string) => void;
  onOpenPdf: (id: string) => void;
  onChangeTema: (t: string) => void;
  remoteArtigos: RemoteArtigo[];
  remoteEstudos: RemoteEstudo[];
  remoteCartilhas: RemoteCartilha[];
  remoteVideos: RemoteVideo[];
  readIds: string[];
  onOpenTool: (toolId: string) => void;
  onOpenRoute: (route: string) => void;
}

const GROUPS = [
 ['assistir',['Vídeos','Videos','Vídeos']],
 ['pdf',['Materiais para baixar (PDF)','Downloadable materials (PDF)','Materiales para descargar (PDF)']],
 ['ler',['Artigos','Articles','Artículos']],
 ['livros',['Livros','Books','Libros']],
 ['estudo',['Estudos','Studies','Estudios']],
 ['baixar',['Cartilhas','Booklets','Cuadernillos']],
 ['orientacoes',['Orientações','Guidance','Orientaciones']],
 ['favoritos',['Favoritos','Favorites','Favoritos']],
] as const;
// Explicit editorial links; no direct navigation from the book card or network use before a click.
const BOOK_RESOURCES = {
  'liv-cerebro-crianca': {url:'https://www.nversoseditora.com/product-page/o-cerebro-da-crianca',label:['Ver na editora','View at the publisher','Ver en la editorial']},
  'liv-disciplina-sem-drama': {url:'https://nversos.com.br/produtos/disciplina-sem-drama1/',label:['Ver na editora','View at the publisher','Ver en la editorial']},
  'liv-mundo-singular': {url:'https://draanabeatriz.com.br/mundo-singular-entenda-o-autismo/',label:['Ver ficha','View listing','Ver ficha']},
  'liv-mente-inquieta': {url:'https://abclivro.com.br/mentes-inquietas-globo',label:['Ver na livraria','View at the bookseller','Ver en la librería']},
  'liv-infancia-livre-consumo': {url:'https://www.sbp.com.br/fileadmin/user_upload/24604c-MO__MenosTelas__MaisSaude-Atualizacao.pdf',label:['Consultar manual da SBP','Read the SBP guide','Consultar el manual de la SBP'],note:['Material gratuito relacionado ao tema. Não é o livro indicado.','Free related reading. This is not the recommended book.','Material gratuito relacionado. No es el libro recomendado.']},
} satisfies Record<string,{url:`https://${string}`;label:readonly [string,string,string];note?:readonly [string,string,string]}>;
const TOPIC_AREA:Record<string,string>={development:'idade',neurodiversity:'neurodiversidade',emotions:'psicologia',parenting:'psicologia',communication:'psicopedagogia',school:'psicopedagogia',routine:'psicopedagogia',rights:'neurodiversidade'};
const videoArea=(topic:string)=>/autismo|tea|tdah|superdota|neuro|dupla|^qi/.test(topic)?'neurodiversidade':/aprend|escola/.test(topic)?'psicopedagogia':/famil|emoc/.test(topic)?'psicologia':topic;
const validVideoLink=(value:string)=>{try {return new URL(value).protocol==='https:';} catch {return false;}};
const ICONES_MARCOS: Record<string, string> = {
  'Comunicação': '🗣️',
  'Social e emoções': '💛',
  'Pensamento e brincar': '🧩',
  'Movimento': '🏃',
  'Escola e aprendizagem': '📚',
  'Autonomia': '🙌',
};

export const AprenderPage: React.FC<AprenderPageProps> = ({
  tema,
  tipo: routeType,
  query,
  onQueryChange: setQuery,
  onOpenPdf,
  onChangeTema,
  remoteArtigos,
  remoteEstudos,
  remoteCartilhas,
  remoteVideos,
  readIds,
  onOpenTool,
  onOpenRoute,
}) => {
  const tx=useText(); const {locale,favorites}=usePortal();
  const [localFormat,setLocalFormat]=useState({routeType,value:routeType});
  const tipo=localFormat.routeType===routeType?localFormat.value:routeType;
  useEffect(()=>setLocalFormat({routeType,value:routeType}),[routeType]);
  const onChangeTipo=(value:string)=>{setLocalFormat({routeType,value}); if(tema==='idade'&&value!=='todos'&&value!=='ler')onChangeTema('todos');};
  const [expansion,setExpansion]=useState<Record<string,number>>({});
  useEffect(()=>setExpansion({}),[query,tema,tipo]);
  const [videoTopic,setVideoTopic]=useState<string|null>(null);
  const [playingVideo,setPlayingVideo]=useState<string|null>(null);
  const topicButtons=useRef(new Map<string,HTMLButtonElement>());
  const playerButtons=useRef(new Map<string,HTMLButtonElement>());
  useEffect(()=>{setVideoTopic(null);setPlayingVideo(null);},[tipo,tema,query]);
  const [videos,setVideos]=useState(()=>mergeApprovedVideos([],publicEditorialVideos));
  const [videoState,setVideoState]=useState(remoteConfigured?'loading':'idle');
  useEffect(()=>{if(!remoteConfigured)return;let active=true;void publicVideoCatalog().then(r=>{if(active){setVideos(mergeApprovedVideos(r.data,publicEditorialVideos));setVideoState('ready');}}).catch(()=>{if(active)setVideoState('error');});return()=>{active=false;};},[]);
  const searchInput = useRef<HTMLInputElement>(null);
  const normalizeSearch = (value: string) => value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim().toLowerCase();
  const searchTerm = normalizeSearch(query);
  const resetFilters = () => {
    setQuery('');
    onChangeTema('todos');
    if (tipo !== 'todos') onChangeTipo('todos');
    requestAnimationFrame(() => searchInput.current?.focus());
  };
  const [idadeSel, setIdadeSel] = useState(MARCOS[0].id);

  const items = [
    ...remoteArtigos.map((r) => ({
      key: `art-rem-${r.id}`,
      id: r.id,
      kind: 'artigo-remoto' as const,
      tipo: 'ler',
      area: r.area,
      e: r.emoji || '📝',
      titulo: r.titulo,
      resumo: r.resumo,
      meta: [AREAS[r.area]?.nome || r.area, r.idade || 'Todas as idades', 'Publicado'],
    })),
    ...ARTIGOS.map((a) => ({
      key: `art-${a.id}`,
      id: a.id,
      kind: 'artigo' as const,
      tipo: 'ler',
      area: a.area,
      e: a.e,
      titulo: a.titulo,
      resumo: a.resumo,
      meta: [AREAS[a.area].nome, a.idade, readIds.includes(a.id) ? 'Lido ✓' : 'Artigo'],
    })),
    ...remoteEstudos.map((e) => ({
      key: `est-rem-${e.id}`,
      id: e.id,
      kind: 'estudo-remoto' as const,
      tipo: 'estudo',
      area: e.area,
      e: '📄',
      titulo: e.titulo,
      resumo: e.resumo,
      meta: [e.autor || 'Equipe Ludicamente', e.ano || 'Atual', 'Estudo/Doc'],
    })),
    ...ESTUDOS_BASE.map((e) => ({
      key: `est-${e.id}`,
      id: e.id,
      kind: 'estudo' as const,
      tipo: 'estudo',
      area: e.area,
      e: '📄',
      titulo: e.titulo,
      resumo: e.resumo,
      meta: [e.autor, e.ano, 'Estudo/Doc'],
    })),
    ...remoteCartilhas.map((c) => ({
      key: `cart-rem-${c.id}`,
      id: c.id,
      kind: 'cartilha-remota' as const,
      tipo: 'baixar',
      area: c.area,
      e: c.emoji || '📥',
      titulo: c.titulo,
      resumo: c.resumo,
      meta: [AREAS[c.area]?.nome || c.area, 'Cartilha'],
    })),
    ...CARTILHAS.map((c) => ({
      key: `cart-${c.id}`,
      id: c.id,
      kind: 'cartilha' as const,
      tipo: 'baixar',
      area: c.area,
      e: c.e,
      titulo: c.titulo,
      resumo: c.resumo,
      meta: [AREAS[c.area].nome, 'Cartilha · Ler ou imprimir'],
    })),
    ...approvedPdfRecords(PDF_CATALOG).map(pdf => ({
      key: `pdf-${pdf.id}`, id: pdf.id, kind: 'pdf' as const, tipo: 'pdf',
      area: pdf.area, e: '📄', titulo: pdf.title, resumo: pdf.audience,
      meta: ['PDF', pdf.author, ...pdf.tags, 'materiais para baixar', 'downloadable materials', 'materiales para descargar'], asset:pdf.asset, cover:pdf.cover&&/^capas\/[a-z0-9-]+\.(jpe?g|webp|png)$/.test(pdf.cover)?pdf.cover:undefined,
    })),
    ...remoteVideos.filter(v=>validVideoLink(v.link)).map((v) => ({
      key: `vid-${v.id}`, id:v.id, kind:'video' as const, tipo:'assistir', area:v.area,
      e:'🎬', titulo:v.titulo, resumo:v.descricao || 'Vídeo educativo.',
      meta:[AREAS[v.area]?.nome || v.area, v.duracao || 'Vídeo'],
      link:v.link, embed:undefined, editorial:false, original:false, playlist:false, topic:v.area,
    })),
    ...videos.flatMap(v=>{
      const urls=youtubeUrls(v.kind,v.youtube_id);
      const topics=VIDEO_TOPICS.filter(t=>t.id===v.topic).flatMap(t=>[t.pt,t.en,t.es]);
      return urls ? [{
        key:`approved-video-${v.id}`, id:v.id, kind:'video' as const, tipo:'assistir', area:videoArea(v.topic), e:'🎬',
        titulo:v.title, resumo:v.description, meta:[v.channel,...topics], link:urls.watch, embed:urls.embed, editorial:v.editorial, original:v.origin==='original', playlist:v.kind==='playlist',topic:v.topic,
      }] : [];
    }),
    ...LIVROS_RECOMENDADOS.map(b=>({
      key:`book-${b.id}`,id:b.id,kind:'book' as const,tipo:'livros',area:b.area,e:'📖',
      titulo:b.titulo,resumo:b.resumo,meta:[b.autor,b.publico],
    })),
    ...guidanceTopics.map(g=>({
      key:`guide-${g.id}`,id:g.id,kind:'guidance' as const,tipo:'orientacoes',area:TOPIC_AREA[g.id],e:g.icon,
      titulo:tx(g.title),resumo:tx(g.desc),meta:[...g.title,...g.desc,...g.links.flatMap(x=>x.label)],links:g.links,
    })),
  ];

  type Item=typeof items[number];
  const favorited=(item:Item)=>{
    if(item.kind==='pdf')return favorites.includes(`pdf:${item.id}`);
    if(item.kind==='video'||item.kind==='book'||item.kind==='guidance')return false;
    const material=resolveReading({kind:item.kind,id:item.id},remoteArtigos,remoteEstudos,remoteCartilhas);
    return Boolean(material?.route && favorites.includes(material.route));
  };
  const matchesFormat=(item:Item,format:string)=>format==='todos'||(format==='favoritos'?favorited(item):item.tipo===format);
  const filtered=items.filter(item=>(tema==='todos'||item.area===tema||(item.kind==='video'&&item.topic===tema))&&matchesFormat(item,tipo)&&
    (!searchTerm||normalizeSearch([item.titulo,item.resumo,...item.meta].join(' ')).includes(searchTerm)));
  const textMaterials=filtered.filter(item=>item.kind!=='video');
  const videoMaterials=filtered.filter(item=>item.kind==='video');
  const isOverview=tipo==='todos'&&tema==='todos'&&!searchTerm;
  const showVideoTopics=tipo==='assistir'||(tipo==='todos'&&!isOverview&&videoMaterials.length>0);
  const mostraMarcos=tema==='idade'&&!searchTerm&&(tipo==='todos'||tipo==='ler');
  const groupLabel=(id:string)=>{const group=GROUPS.find(([key])=>id===key);return group?tx(group[1]):'';};
  const marcoAtual = MARCOS.find((m) => m.id === idadeSel) || MARCOS[0];

  const renderItem=(item:Item)=>{
    const ar=AREAS[item.area as keyof typeof AREAS]||AREAS.psicologia;
    const material=item.kind==='pdf'||item.kind==='video'||item.kind==='book'||item.kind==='guidance'?null:resolveReading({kind:item.kind,id:item.id},remoteArtigos,remoteEstudos,remoteCartilhas);
    const base=import.meta.env.BASE_URL;
    const pdfHref=item.kind==='pdf'?base+item.asset:null;
    const bookResource=item.kind==='book'&&Object.hasOwn(BOOK_RESOURCES,item.id)
      ? BOOK_RESOURCES[item.id as keyof typeof BOOK_RESOURCES] : null;
    return <article key={item.key} className="card learn-resource">
      {item.kind==='pdf'&&item.cover
        ?<img className="learn-resource-cover" src={base+item.cover} alt="" width={269} height={380} loading="lazy" decoding="async"/>
        :<span className={item.kind==='video'?'learn-media-placeholder':'ico'} aria-hidden="true" style={{background:`var(--${ar.cor}-l)`}}><SectionIcon symbol={item.e}/></span>}
      <h4 lang={item.kind==='guidance'?locale:'pt-BR'}>{item.titulo}</h4>
      <p lang={item.kind==='guidance'?locale:'pt-BR'}>{item.resumo}</p>
      {item.kind!=='guidance'&&<div className="meta-inline">{item.meta.slice(0,2).join(' · ')}</div>}
      {item.kind==='pdf'&&pdfHref&&<div className="btns learn-pdf-actions" lang={locale}>
        <button type="button" className="btn sky sm" onClick={()=>onOpenPdf(item.id)}><PortalIcon name="eye"/>{tx(['Abrir PDF','Open PDF','Abrir PDF'])}</button>
        <a className="btn ghost sm" href={pdfHref} download={item.asset.split('/').pop()}><PortalIcon name="download"/>{tx(['Baixar','Download','Descargar'])}</a>
        <a className="btn ghost sm" href={pdfHref} target="_blank" rel="noopener noreferrer" aria-label={tx(['Abrir PDF para imprimir (nova aba)','Open PDF for printing (new tab)','Abrir PDF para imprimir (nueva pestaña)'])}><PortalIcon name="printer"/>{tx(['Imprimir','Print','Imprimir'])}</a>
        <FavoriteButton material={{route:`pdf:${item.id}`,title:item.titulo}}/>
      </div>}
      {item.kind==='video'&&<>
        <div className="meta-inline">{item.playlist?tx(['Playlist','Playlist','Lista de reproducción']):tx(['Vídeo','Video','Vídeo'])}{item.original&&<> · {tx(['Produção própria','Our production','Producción propia'])}</>}{item.editorial&&<> · {tx(['Seleção editorial','Editorial selection','Selección editorial'])}</>}</div>
        {item.embed&&playingVideo===item.key?<>
          <PublicVideoFrame url={item.embed} title={item.titulo}/>
          <button type="button" className="btn ghost sm" onClick={()=>{setPlayingVideo(null);requestAnimationFrame(()=>playerButtons.current.get(item.key)?.focus());}}>{tx(['Fechar vídeo','Close player','Cerrar vídeo'])}</button>
        </>:item.embed&&<><p className="preferences-note">{tx(['O player se conecta ao YouTube. É necessário internet.','The player connects to YouTube. Internet required.','El reproductor conecta con YouTube. Se necesita internet.'])}</p>
          <button type="button" className="btn sky sm" ref={node=>{if(node)playerButtons.current.set(item.key,node);else playerButtons.current.delete(item.key);}} onClick={()=>setPlayingVideo(item.key)}><PortalIcon name="play"/>{tx([item.playlist?'Abrir playlist aqui':'Assistir aqui',item.playlist?'Open playlist here':'Watch here',item.playlist?'Abrir lista aquí':'Ver aquí'])}</button></>}
        <a className="btn ghost sm" href={item.link} target="_blank" rel="noopener noreferrer">{tx(['Abrir em nova aba','Open in new tab','Abrir en nueva pestaña'])}</a>
        {item.playlist&&<small>{tx(['Lista dinâmica do canal.','The channel can update this playlist.','El canal puede actualizar esta lista.'])}</small>}
      </>}
      {item.kind==='book'&&<small>{item.id==='liv-alfabetizacao-brincar'
        ?tx(['Tema para explorar, sem indicação de um livro específico.','A topic to explore, not a specific book recommendation.','Tema para explorar, sin recomendar un libro específico.'])
        :tx(['Indicação de leitura, sem download do livro.','Reading recommendation; the book is not downloadable here.','Recomendación de lectura, sin descarga del libro.'])}</small>}
      {bookResource&&<details className="learn-book-source">
        <summary>{tx(['Ver fonte da indicação','View the recommendation source','Ver la fuente de la recomendación'])}</summary>
        {'note' in bookResource&&<small>{tx(bookResource.note)}</small>}
        <a className="btn ghost sm" href={bookResource.url} target="_blank" rel="noopener noreferrer">{tx(bookResource.label)} <span className="learn-new-tab">{tx(['(nova aba)','(new tab)','(nueva pestaña)'])}</span></a>
      </details>}
      {item.kind==='guidance'&&<div className="btns">{item.links.map(link=><button key={link.route} type="button" className="btn ghost sm" onClick={()=>onOpenRoute(link.route)}>{tx(link.label)}</button>)}</div>}
      {material&&<ReadingActions material={material} onOpen={()=>{if(material.route)onOpenRoute(material.route);}}/>}
    </article>;
  };
  const renderGroup=(id:string,label:string,rows:Item[],step=6)=>{
    const limit=expansion[id]||step;
    return <section className="learn-result-group" key={id} aria-labelledby={`learn-group-${id}`}>
      <h3 id={`learn-group-${id}`}>{label} <small>{rows.length}</small></h3>
      <div className="grid library-grid launch-collection-grid">{rows.slice(0,limit).map(renderItem)}</div>
      {rows.length>step&&<button type="button" className="btn ghost sm learn-more" aria-label={`${limit<rows.length?tx(['Mostrar mais','Show more','Mostrar más']):tx(['Mostrar menos','Show fewer','Mostrar menos'])}: ${label}`} onClick={()=>setExpansion(previous=>({...previous,[id]:limit<rows.length?limit+step:step}))}>
        {limit<rows.length?tx(['Mostrar mais','Show more','Mostrar más']):tx(['Mostrar menos','Show fewer','Mostrar menos'])}
      </button>}
    </section>;
  };
  const videoTopics=[
    ...VIDEO_TOPICS.map(t=>({id:t.id,label:tx([t.pt,t.en,t.es])})),
    ...TEMAS_AP.filter(([id])=>id!=='todos'&&id!=='idade'&&!VIDEO_TOPICS.some(t=>t.id===id)&&videoMaterials.some(item=>item.topic===id)).map(([id])=>({id,label:tx(filterText[id])})),
  ].filter(t=>(tema==='todos'||videoMaterials.some(item=>item.topic===t.id)||t.id===tema)&&(!searchTerm||videoMaterials.some(item=>item.topic===t.id)));
  const activeTopic=videoTopics.find(t=>t.id===videoTopic);
  const renderVideoTopics=()=>(
    <section className="learn-result-group" aria-labelledby="learn-video-topics">
      <h3 id="learn-video-topics" tabIndex={-1}>{tx(['Vídeos por tema','Videos by topic','Vídeos por tema'])}</h3>
      {!videoMaterials.length&&<p>{tx(['Nenhum vídeo aprovado nesta seleção.','No approved videos in this selection.','No hay vídeos aprobados en esta selección.'])}</p>}
      <div className="grid learn-video-topics">
        {videoTopics.map(topic=><button className="card video-topic" type="button" key={topic.id} aria-expanded={activeTopic?.id===topic.id}
          aria-controls={activeTopic?.id===topic.id?'learn-active-video-topic':undefined} ref={node=>{if(node)topicButtons.current.set(topic.id,node);else topicButtons.current.delete(topic.id);}}
          onClick={()=>{setPlayingVideo(null);const next=activeTopic?.id===topic.id?null:topic.id;setVideoTopic(next);if(next)requestAnimationFrame(()=>document.getElementById('learn-active-video-topic')?.focus());}}>
          <PortalIcon name="video"/><span>{topic.label}</span><small>{videoMaterials.filter(v=>v.topic===topic.id).length}</small>
        </button>)}
      </div>
      {activeTopic&&<div id="learn-active-video-topic" tabIndex={-1} role="region" aria-label={activeTopic.label}>
        {videoMaterials.some(v=>v.topic===activeTopic.id)
          ?renderGroup('video-topic',activeTopic.label,videoMaterials.filter(v=>v.topic===activeTopic.id))
          :<p role="status">{tx(['Ainda não há vídeos aprovados neste tema.','No approved videos for this topic yet.','Todavía no hay vídeos aprobados en este tema.'])}</p>}
        <button type="button" className="btn ghost sm" onClick={()=>{setPlayingVideo(null);setVideoTopic(null);requestAnimationFrame(()=>topicButtons.current.get(activeTopic.id)?.focus());}}>{tx(['Voltar aos temas','Back to topics','Volver a los temas'])}</button>
      </div>}
    </section>
  );
  const formatOptions=[['todos',['Todos','All','Todos']] as const,...GROUPS];
  const thematicOptions=[...TEMAS_AP.map(([id])=>({id,label:tx(filterText[id])})),...VIDEO_TOPICS.filter(topic=>!TEMAS_AP.some(([id])=>id===topic.id)).map(topic=>({id:topic.id,label:tx([topic.pt,topic.en,topic.es])}))];
  const featured=['pdf-pequenos-exploradores','art-aprender','guide-routine'].flatMap(key=>items.filter(item=>item.key===key));

  return (
    <section className="page inner-hub learn-hub unified-learn" aria-label={tx(["Aprender","Learn","Aprender"])} lang={locale}>
      <header className="unified-learn-header">
        <p className="learn-collection-kicker">{tx(['Biblioteca Ludicamente','Ludicamente Library','Biblioteca Ludicamente'])}</p>
        <h1>{tx(['Aprender','Learn','Aprender'])}</h1>
        <p>{tx(['Busque em todo o acervo ou escolha o formato e o assunto que você quer explorar.','Search the whole library, or choose a format and topic to explore.','Busca en toda la biblioteca o elige el formato y tema que quieres explorar.'])}</p>
        <label className="launch-collection-search">
          <span>{tx(['Buscar em Aprender','Search learning resources','Buscar recursos de aprendizaje'])}</span>
          <input ref={searchInput} type="search" value={query} maxLength={160} onChange={e=>setQuery(e.target.value)} placeholder={tx(['Ex.: rotina, escola ou leitura','E.g. routine, school or reading','Ej.: rutina, escuela o lectura'])}/>
        </label>
        <div className="unified-learn-filters">
          <div>
            <p className="rot">{tx(['Formato','Format','Formato'])}</p>
            <div className="chips" role="group" aria-label={tx(['Filtrar por tipo','Filter by type','Filtrar por tipo'])}>
              {formatOptions.map(([id,label])=><button key={id} type="button" className="chip" aria-pressed={id===tipo} onClick={()=>onChangeTipo(id)}>{tx(label)}</button>)}
            </div>
          </div>
          <label>{tx(['Área temática','Topic area','Área temática'])}
            <select value={tema} onChange={e=>{onChangeTema(e.target.value);if(e.target.value==='idade')onChangeTipo('todos');}}>
              {thematicOptions.map(option=><option key={option.id} value={option.id}>{option.label}</option>)}
            </select>
          </label>
        </div>
        {(query||tema!=='todos'||tipo!=='todos')&&<button type="button" className="btn ghost sm launch-collection-reset" onClick={resetFilters}>{tx(['Limpar busca e filtros','Clear search and filters','Limpiar búsqueda y filtros'])}</button>}
      </header>

      {mostraMarcos ? (
        <div className="secao" id="marcos">
          <h2 id="learn-milestones" className="page-guide-target" tabIndex={-1}><span className="icon-label" lang={locale}><PortalIcon name="people"/>{tx(["Desenvolvimento por idade", "Development by age", "Desarrollo por edad"])}</span></h2>
          <p className="sub">
            <span lang={locale}>{tx(["O que a maioria das crianças já faz em cada fase — e quando vale conversar com a equipe.","What most children can do at each stage and when it is worth talking to the team.","Lo que suele hacer la mayoría de los niños en cada etapa y cuándo conviene hablar con el equipo."])}</span></p>
          <div className="chips" style={{ margin: '6px 0 16px' }}>
            {MARCOS.map((m) => (
              <button
                key={m.id}
                type="button"
                className="chip"
                aria-pressed={m.id === marcoAtual.id}
                onClick={() => setIdadeSel(m.id)}
              >
                <SectionIcon symbol={m.e}/> <span lang={locale}>{ageText(locale,m.nome)}</span>
              </button>
            ))}
          </div>

          <div className="two">
            <div className="idade-card">
              <h2 style={{ fontSize: '1.7rem' }}>
                <SectionIcon symbol={marcoAtual.e}/> <span lang={locale}>{tx(["Até","By","Hasta"])}</span> <span lang={locale}>{ageText(locale,marcoAtual.nome)}</span>
              </h2>
              {(Object.entries(marcoAtual.itens) as Array<[string, string[]]>).map(([grupo, lista]) => (
                <div key={grupo}>
                  <h3>
                    <SectionIcon symbol={ICONES_MARCOS[grupo] || '⭐'}/> <span lang={locale}>{controlText(locale,grupo)}</span>
                  </h3>
                  <ul>
                    {lista.map((item: string) => (
                      <li key={item}>{item}</li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>

            <div style={{ display: 'grid', gap: 16, alignContent: 'start' }}>
              <div className="idade-card alerta" style={{ background: 'var(--coral-l)' }}>
                <h2 style={{ fontSize: '1.4rem' }}><span className="icon-label" lang={locale}><PortalIcon name="search"/>{tx(["Converse com a equipe se", "Talk to the team if", "Habla con el equipo si"])}</span></h2>
                <ul>
                  {marcoAtual.alerta.map((al) => (
                    <li key={al}>{al}</li>
                  ))}
                  <li><span lang={locale}>{tx(["A criança ainda não faz várias coisas da lista desta idade","The child is not yet doing several things listed for this age","El niño aún no hace varias cosas de la lista de esta edad"])}</span></li>
                  <li><span lang={locale}>{tx(["Perdeu habilidades que já tinha (isso vale para qualquer idade)","The child has lost skills they previously had (at any age)","Ha perdido habilidades que ya tenía (a cualquier edad)"])}</span></li>
                  <li><span lang={locale}>{tx(["Você está preocupado — a sua percepção conta muito","You are concerned; your observations matter","Te preocupa algo; tu percepción es importante"])}</span></li>
                </ul>
              </div>
              <div className="widget">
                <h3><span className="icon-label" lang={locale}><PortalIcon name="spark"/>{tx(["Cada criança tem o seu ritmo", "Every child has their own pace", "Cada niño tiene su ritmo"])}</span></h3>
                <p style={{ margin: 0, color: 'var(--muted)' }}>
                  <span lang={locale}>{tx(["Esta lista não é uma prova nem um diagnóstico. Ela mostra o que a maioria das crianças já faz até essa idade. Se o seu filho ainda não faz algumas coisas, converse com a equipe: quanto antes o apoio começa, melhor.","This list is neither a test nor a diagnosis. It shows what most children can do by this age. If your child is not doing some of these things, talk to the team: the sooner support begins, the better.","Esta lista no es una prueba ni un diagnóstico. Muestra lo que la mayoría de los niños ya hace a esta edad. Si tu hijo aún no hace algunas cosas, habla con el equipo: cuanto antes empiece el apoyo, mejor."])}</span></p>
              </div>
            </div>
          </div>
          <p className="nota">
            <span lang={locale}>{tx(["Fonte: marcos do desenvolvimento do CDC (revisão de 2022), adaptados para linguagem simples.","Source: CDC developmental milestones (2022 revision), adapted into plain language.","Fuente: hitos del desarrollo de los CDC (revisión de 2022), adaptados a un lenguaje sencillo."])}</span></p>
        </div>
      ) : (
        <section className="inner-panel learn-results-panel" aria-labelledby="learn-results">
          <h2 id="learn-results">{isOverview?tx(['Explore o acervo','Explore the library','Explora la biblioteca']):groupLabel(tipo)||tx(['Resultados','Results','Resultados'])}</h2>
          {!isOverview&&<p role="status">{filtered.length} {tx(filtered.length===1?['resultado','result','resultado']:['resultados','results','resultados'])}</p>}
          {['todos','assistir'].includes(tipo)&&['loading','error'].includes(videoState)&&<p role="status">{videoState==='loading'?tx(['Carregando acervo audiovisual…','Loading the video collection…','Cargando la colección audiovisual…']):tx(['O acervo audiovisual online está indisponível agora.','The online video collection is currently unavailable.','La colección audiovisual en línea no está disponible ahora.'])}</p>}
          {isOverview&&featured.length>0&&renderGroup('featured',tx(['Em destaque','Featured','Destacados']),featured)}
          {isOverview&&<div className="learn-result-group" aria-label={tx(['Vídeos por tema','Videos by topic','Vídeos por tema'])}>
            <button type="button" className="btn ghost sm" onClick={()=>{onChangeTipo('assistir');requestAnimationFrame(()=>document.getElementById('learn-video-topics')?.focus());}}>{tx(['Explorar vídeos por tema','Explore videos by topic','Explorar vídeos por tema'])}</button>
          </div>}
          {showVideoTopics&&renderVideoTopics()}
          {tipo!=='assistir'&&(isOverview
            ?GROUPS.filter(([id])=>id!=='assistir').map(([id,label])=>{const rows=filtered.filter(item=>matchesFormat(item,id));return rows.length?renderGroup(id,tx(label),rows,id==='orientacoes'?4:6):null;})
             :textMaterials.length>0
              ?renderGroup(tipo,groupLabel(tipo)||tx(['Materiais encontrados','Matching resources','Materiales encontrados']),textMaterials,tipo==='orientacoes'?4:6)
              :(!videoMaterials.length&&<p className="vazio">{tipo==='favoritos'&&!favorites.length?tx(['Salve materiais para ler depois neste dispositivo.','Save materials to read later on this device.','Guarda materiales para leer después en este dispositivo.']):tx(['Nenhum material nesta seleção. Tente outro termo ou limpe os filtros.','No materials match this selection. Try another keyword or clear the filters.','No hay materiales en esta selección. Prueba otra palabra o limpia los filtros.'])}</p>))}
        </section>
      )}

      {tipo === 'baixar' ? (
        <div className="secao">
          <div className="widget" style={{ display: 'flex', gap: 14, alignItems: 'center', flexWrap: 'wrap' }}>
            <span style={{ fontSize: '2rem' }}><PortalIcon name="document"/></span>
            <div style={{ flex: 1, minWidth: 0 }}>
              <h3><span lang={locale}>{tx(["Materiais para imprimir","Printable materials","Materiales para imprimir"])}</span></h3>
              <p style={{ margin: 0, color: 'var(--muted)' }}>
                <span lang={locale}>{tx(["Cartões das emoções, quadro &quot;primeiro… depois…&quot; e outros, para usar com a criança.","Emotion cards, first/then boards and more, to use with your child.","Tarjetas de emociones, tablero primero/después y otros recursos para usar con el niño."])}</span></p>
            </div>
            <button type="button" className="btn sun sm" onClick={() => onOpenTool('imprimir')}>
              <span lang={locale}>{tx(["Abrir","Open","Abrir"])}</span></button>
          </div>
        </div>
      ) : null}
    </section>
  );
};
