import {VolumeControl} from './VolumeControl';
import { PortalIcon, type PortalIconName } from './PortalIcon';
import { catalogRouteToHash, overlayHash } from '../utils/routes';
import { requestSearchAssistance, type SearchAssistance, type SearchProvider } from '../utils/searchAssistance';
import { LUD_HERO } from '../data/ludArt';
import {createBackdropDismiss} from '../utils/dialogDismiss';
import {controlText} from "../utils/controlLocale";
import React, { useEffect, useState, useRef, useMemo } from 'react';
import { resolveReading, downloadReading, printReading } from '../utils/readingMaterial';
import {
  RemoteArtigo,
  RemoteCartilha,
  RemoteEstudo,
} from '../services/preview';
import { KnowledgeDoc, searchPortalContent } from '../utils/knowledgeSearch';

import { FavoriteButton, usePortal, useText } from './PortalPreferences';
export type ModalTarget =
  | { kind: 'artigo'; id: string }
  | { kind: 'estudo'; id: string }
  | { kind: 'cartilha'; id: string }
  | { kind: 'artigo-remoto'; id: string }
  | { kind: 'estudo-remoto'; id: string }
  | { kind: 'cartilha-remota'; id: string }
  | { kind: 'busca' }
  | null;

interface ContentModalProps {
  target: ModalTarget;
  onClose: () => void;
  remoteArtigos: RemoteArtigo[];
  remoteEstudos: RemoteEstudo[];
  remoteCartilhas: RemoteCartilha[];
  catalog: KnowledgeDoc[];
  readIds: string[];
  onToggleRead: (id: string) => void;
  onSelectRoute: (route: string) => void;
  onToast: (msg: string) => void;
  searchProvider?: SearchProvider;
}

export const ContentModal: React.FC<ContentModalProps> = ({
  target,
  onClose,
  remoteArtigos,
  remoteEstudos,
  remoteCartilhas,
  catalog,
  readIds,
  onToggleRead,
  onSelectRoute,
  onToast,
  searchProvider,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [assistance, setAssistance] = useState<SearchAssistance>({status:'unavailable'});
  const [assisting, setAssisting] = useState(false);
  const pendingSearch = useRef<AbortController|null>(null);
  const quotaUntil = useRef(0);
  const [speaking, setSpeaking] = useState(false);
  const {locale,readingMode,setReadingMode,volume}=usePortal();const t=useText();
  const dialogRef=useRef<HTMLDivElement>(null);const closeRef=useRef(onClose);closeRef.current=onClose;
  const backdrop=useMemo(()=>createBackdropDismiss(()=>closeRef.current(),()=>dialogRef.current),[]);
  const modalKey=target ? (target.kind==='busca'?'busca':`${target.kind}:${target.id}`) : '';
  useEffect(()=>{setSearchQuery('');setAssistance({status:'unavailable'});setAssisting(false);return ()=>{pendingSearch.current?.abort();pendingSearch.current=null;};},[modalKey]);
  useEffect(()=>{if(!modalKey)return;const dialog=dialogRef.current;if(!dialog)return;
    const getFocusable=()=>Array.from(dialog.querySelectorAll<HTMLElement>('button:not([disabled]),a[href],input:not([disabled]),select:not([disabled]),textarea:not([disabled]),[tabindex="0"]')).filter(e=>e.getClientRects().length>0);
    (dialog.querySelector<HTMLElement>('input[type="search"]')||getFocusable()[0]||dialog).focus();
    const handle=(e:KeyboardEvent)=>{if(e.key==='Escape'){e.preventDefault();closeRef.current();return;}if(e.key==='Tab'){const list=getFocusable();const first=list[0],last=list[list.length-1];if(!first){e.preventDefault();dialog.focus();}else if(e.shiftKey&&(document.activeElement===first||!dialog.contains(document.activeElement))){e.preventDefault();last.focus();}else if(!e.shiftKey&&(document.activeElement===last||!dialog.contains(document.activeElement))){e.preventDefault();first.focus();}}};
    document.addEventListener('keydown',handle);const overflow=document.body.style.overflow;document.body.style.overflow='hidden';
    return()=>{document.removeEventListener('keydown',handle);document.body.style.overflow=overflow;};
  },[modalKey]);

  useEffect(() => {
    setSpeaking(false);
    return () => {
      try {
        window.speechSynthesis?.cancel();
      } catch {
        // ignore
      }
    };
  }, [target]);

  if (!target) return null;

  if (target.kind === 'busca') {
    const topics = [
      {label:t(['Crises e emoções','Meltdowns and emotions','Crisis y emociones']),query:t(['crise','meltdown','crisis']),icon:'heart'},
      {label:t(['Autismo','Autism','Autismo']),query:t(['autismo','autism','autismo']),icon:'puzzle'},
      {label:'TDAH / ADHD',query:t(['TDAH','ADHD','TDAH']),icon:'spark'},
      {label:t(['Escola','School','Escuela']),query:t(['escola','school','escuela']),icon:'book'},
      {label:t(['Comunicação','Communication','Comunicación']),query:t(['comunicação','communication','comunicación']),icon:'chat'},
      {label:t(['Telas e rotina','Screens and routines','Pantallas y rutinas']),query:t(['telas rotina','screens routine','pantallas rutina']),icon:'clock'},
    ] as const;
    const icons: Record<KnowledgeDoc['kind'],PortalIconName> = {pagina:'compass',artigo:'notebook',livro:'book',estudo:'document',cartilha:'book',video:'play',ferramenta:'puzzle',familia:'heart',faq:'chat',glossario:'book',direito:'shield'};
    const hits = searchPortalContent(searchQuery, catalog, 'todos', 14,locale).filter(h=>catalogRouteToHash(h.route));
    const hasQuery = !!searchQuery.trim();
    const updateQuery=(value:string)=>{pendingSearch.current?.abort();pendingSearch.current=null;setAssisting(false);setAssistance(Date.now()<quotaUntil.current?{status:'quota',retryAt:quotaUntil.current}:{status:'unavailable'});setSearchQuery(value.slice(0,300));};
    const askLud=async(value:string)=>{
      pendingSearch.current?.abort();
      if(!searchProvider || !value.trim())return;
      if(Date.now()<quotaUntil.current){setAssistance({status:'quota',retryAt:quotaUntil.current});return;}
      const ctrl=new AbortController();pendingSearch.current=ctrl;setAssisting(true);
      const timeout=window.setTimeout(()=>ctrl.abort(),10000);
      try{
        const result=await requestSearchAssistance(value,locale,catalog,ctrl.signal,searchProvider);
        if(pendingSearch.current!==ctrl)return;
        if(result.status==='quota')quotaUntil.current=result.retryAt && result.retryAt>Date.now()?result.retryAt:new Date(new Date().setHours(24,0,0,0)).getTime();
        setAssistance(result);
      } finally {window.clearTimeout(timeout);if(pendingSearch.current===ctrl){pendingSearch.current=null;setAssisting(false);}}
    };
    const resultLink=(h:KnowledgeDoc)=>{
      const hash=catalogRouteToHash(h.route);
      if(!hash)return null;
      return <a key={`${h.kind}-${h.id}`} className="search-result" href={overlayHash(hash,window.location.hash)} onClick={e=>{if(e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;e.preventDefault();onSelectRoute(h.route);}}>
        <span className={`search-result-icon search-kind-${h.kind}`}><PortalIcon name={icons[h.kind]}/></span>
        <span className="search-result-copy"><strong lang={h.language||'pt-BR'}>{h.title}</strong><span className="search-result-summary" lang={h.language||'pt-BR'}>{h.summary}</span></span>
        <span className="search-result-arrow" aria-hidden="true">→</span>
      </a>;
    };
    const recommended = assistance.status==='ready' ? assistance.routes.map(route=>catalog.find(d=>d.route===route)).filter((d):d is KnowledgeDoc=>!!d) : [];
    return <div className="modal search-overlay" {...backdrop}>
      <div className="folha search-dialog" ref={dialogRef} tabIndex={-1} role="dialog" lang={locale} aria-modal="true" aria-labelledby="portal-search-title">
        <div className="search-heading">
          <img src={LUD_HERO} className="search-lud-avatar" alt=""/>
          <div className="search-heading-copy"><h2 id="portal-search-title">{t(['Oi, eu sou a Lud!','Hi, I’m Lud!','¡Hola, soy Lud!'])}</h2><p>{t(['O que você gostaria de encontrar hoje?','What would you like to find today?','¿Qué te gustaría encontrar hoy?'])}</p></div>
          <button type="button" className="search-close btn ghost" onClick={onClose} aria-label={t(['Fechar busca','Close search','Cerrar búsqueda'])}><PortalIcon name="close"/></button>
        </div>
        <form className="search-form" onSubmit={e=>{e.preventDefault();void askLud(searchQuery);}} role="search">
          <label className="search-field"><PortalIcon name="search"/><input type="search" value={searchQuery} onChange={e=>updateQuery(e.target.value)} maxLength={300} placeholder={t(['Ex.: crise, escola, TDAH…','E.g. school, autism, ADHD…','Ej.: crisis, escuela, TDAH…'])} aria-label={t(['Campo de busca','Search field','Campo de búsqueda'])}/></label>
          <button type="submit" className="btn search-submit"><PortalIcon name={searchProvider?'spark':'search'}/>{t(['Buscar','Search','Buscar'])}</button>
        </form>
        <p className="search-privacy">{t(['Pesquise temas, sem nomes ou dados pessoais e de saúde.','Search topics, without names or personal or health information.','Busca temas, sin nombres ni datos personales o de salud.'])}</p>
        <section className="search-topics" aria-labelledby="search-topics-title"><h3 id="search-topics-title">{t(['Explore por tema','Explore by topic','Explora por tema'])}</h3><div className="search-topic-grid">{topics.map(topic=><button type="button" key={topic.query} className="search-topic" aria-pressed={searchQuery===topic.query} onClick={()=>{updateQuery(topic.query);void askLud(topic.query);}}><PortalIcon name={topic.icon}/>{topic.label}</button>)}</div></section>
        <section className="search-assistant" aria-labelledby="search-assistant-title"><h3 id="search-assistant-title"><PortalIcon name="spark"/>{t(['Sugestões da Lud','Lud’s suggestions','Sugerencias de Lud'])}</h3>
          <p role="status">{assisting?t(['Buscando sugestões…','Finding suggestions…','Buscando sugerencias…']):assistance.status==='quota'?t(['A cota de IA acabou. A busca interna continua disponível.','The AI quota has been reached. Local search is still available.','Se agotó la cuota de IA. La búsqueda interna sigue disponible.']):assistance.status==='ready'?t(['Assistência de IA · confira os materiais indicados.','AI assistance · review the suggested materials.','Asistencia de IA · revisa los materiales sugeridos.']):searchProvider?t(['Busca interna ativa. A assistência de IA é opcional e pode estar indisponível.','Local search is active. AI assistance is optional and may be unavailable.','Búsqueda interna activa. La asistencia de IA es opcional y puede no estar disponible.']):t(['Sugestões do acervo local · IA em preparação.','Local catalog suggestions · AI in preparation.','Sugerencias del catálogo local · IA en preparación.'])}</p>
          {assistance.status==='ready'&&<p className="search-explanation">{assistance.explanation}</p>}
          {recommended.length>0?<div className="search-result-grid">{recommended.map(resultLink)}</div>:hasQuery&&hits.length>0?<div className="search-highlight">{resultLink(hits[0])}</div>:null}
        </section>
        <section className="search-results" aria-labelledby="search-results-title"><h3 id="search-results-title">{hasQuery?t(['Resultados da busca','Search results','Resultados de búsqueda']):t(['Materiais para descobrir','Materials to discover','Materiales para descubrir'])}</h3>
          <p role="status" className="search-count">{hits.length} {t(['resultados exibidos','results displayed','resultados mostrados'])}</p>
          <div className="search-result-grid">{hits.map(resultLink)}</div>
          {!hits.length&&<p className="search-empty">{t(['Nenhum resultado encontrado. Tente outro tema ou escolha um dos atalhos acima.','No results found. Try another topic or select a shortcut above.','No se encontraron resultados. Prueba otro tema o elige un acceso de arriba.'])}</p>}
        </section>
      </div>
    </div>;
  }

  const material = resolveReading(target, remoteArtigos, remoteEstudos, remoteCartilhas);
  if (!material) return null;
  const { title, emoji, areaCor, subtitle, paragraphs, markReadId } = material;

  const fullSpeakText = `${title}. ${paragraphs
    .map((b) => (b[0] === 'ul' ? b[1].join('. ') : b[1]))
    .join('. ')}`;

  const handleToggleSpeak = () => {
    if (!('speechSynthesis' in window)) {
      onToast(t(['Áudio de leitura não disponível neste navegador.','Reading audio is unavailable in this browser.','El audio de lectura no está disponible en este navegador.']));
      return;
    }
    if (speaking) {
      window.speechSynthesis.cancel();
      setSpeaking(false);
      return;
    }
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(fullSpeakText);
    u.lang = 'pt-BR';
    u.rate = 0.95;
    u.volume=volume/100;
    u.onend = () => setSpeaking(false);
    u.onerror = () => setSpeaking(false);
    if(volume===0){onToast(t(['Áudio silenciado.','Audio muted.','Audio silenciado.']));return;}
    try{setSpeaking(true);window.speechSynthesis.speak(u);}catch{setSpeaking(false);onToast(t(['Áudio indisponível.','Audio unavailable.','Audio no disponible.']));}
  };


  return (
    <div
      className="modal"
      {...backdrop}
    >
      <div className={`folha ${readingMode?'reading-mode':''}`} ref={dialogRef} tabIndex={-1} role="dialog" aria-modal="true" aria-label={title}>
        <div className="cab" style={{ background: `var(--${areaCor}-l)` }}>
          <button type="button" className="fechar" onClick={onClose} aria-label={t(["Fechar leitura","Close reading","Cerrar lectura"])} lang={locale}>
            ✕
          </button>
          <div className="meta-inline" style={{ paddingTop: 0 }}>
            <span>{subtitle}</span>
          </div>
          <h2>
            {emoji} {title}
          </h2>
        </div>

        <div className="corpo">
          {paragraphs.map((b, i) => {
            if (b[0] === 'h') return <h3 key={i}>{b[1]}</h3>;
            if (b[0] === 'dica') return <div key={i} className="dica">{b[1]}</div>;
            if (b[0] === 'ul') {
              return (
                <ul key={i}>
                  {b[1].map((li, j) => (
                    <li key={j}>{li}</li>
                  ))}
                </ul>
              );
            }
            return <p key={i}>{b[1]}</p>;
          })}

          <p className="sub" lang={locale}>{t(["Avaliações online em preparação.","Online ratings in preparation.","Valoraciones en línea en preparación."])}</p>
        </div>

        <VolumeControl/>
        <div className="acoes" lang={locale}><button type="button" className="btn ghost sm" lang={locale} aria-pressed={readingMode} onClick={()=>setReadingMode(!readingMode)}>{t(['Modo leitura','Reading mode','Modo lectura'])}</button><FavoriteButton material={material}/>
          {markReadId ? (
            <button
              type="button"
              className={`btn sm ${readIds.includes(markReadId) ? 'mint' : 'sun'}`}
              onClick={() => onToggleRead(markReadId!)}
            >
              {readIds.includes(markReadId) ? t(['✔ Lido na jornada','✔ Read in journey','✔ Leído en el recorrido']) : t(['⭐ Marcar como lido','⭐ Mark as read','⭐ Marcar como leído'])}
            </button>
          ) : null}
          <button type="button" className="btn lav sm" onClick={handleToggleSpeak}>
            {speaking ? t(['⏸ Parar leitura','⏸ Stop reading','⏸ Detener lectura']) : t(['🔊 Ouvir','🔊 Listen (Portuguese)','🔊 Escuchar (portugués)'])}
          </button>
          <button type="button" className="btn sky sm" onClick={() => downloadReading(material)}>
            <PortalIcon name="download"/> {t(["Baixar texto","Download text","Descargar texto"])}
          </button>
          <button type="button" className="btn ghost sm" onClick={() => { if (!printReading(material)) onToast(controlText(locale,"Permita abrir a prévia de impressão no navegador.")); }} lang={locale}><PortalIcon name="printer"/> {t(["Imprimir","Print","Imprimir"])}</button>
          <button
            type="button"
            className="btn coral sm"
            disabled onClick={() => {
              onClose();
              onOpenAiWithQuestion(`Li "${title}". Pode me dar um exemplo prático para aplicar em casa?`);
            }}
          >
            <span lang={locale}>{t(["🤖 IA em preparação","🤖 AI in preparation","🤖 IA en preparación"])}</span></button>
          <button type="button" className="btn ghost sm" lang={locale} onClick={onClose}>
            {t(["Fechar","Close","Cerrar"])}
          </button>
        </div>
      </div>
    </div>
  );
};
