import {controlText} from "./utils/controlLocale";
import React, { useCallback, useEffect, useMemo, useState, useRef, lazy, Suspense } from 'react';
import { PREVIEW_MESSAGE } from './services/preview';
import type { AgendamentoRecord, IndicadorAlcanceRecord, MaterialFamiliaRecord, RedeApoioRecord, RemoteArtigo, RemoteCartilha, RemoteEstudo, RemoteEvento, RemoteVideo, SiteConfigData, SugestaoRecord } from './services/preview';
import { PortalPageId } from './data/pagesData';
import { buildKnowledgeCatalog } from './utils/knowledgeSearch';
import { PortalIcon } from './components/PortalIcon';
import { ErrorBoundary } from './components/ErrorBoundary';
import { HomePage } from './components/HomePage';
import { AprenderPage } from './components/AprenderPage';
import { FamiliaPage } from './components/FamiliaPage';
import { SobrePage } from './components/SobrePage';
import { ContentModal } from './components/ContentModal';
import { isString, parseStoredArray } from './utils/localStorage';
import { parseHash, catalogRouteToHash, overlayHash, type MainTab } from './utils/routes';


import { parseTheme, resolveTheme, THEME_KEY, type ThemePreference } from './utils/theme';

import { LOCALE_KEY, messages, parseLocale, type Locale } from './utils/locale';

import { PortalPreferences, RelatedPages } from './components/PortalPreferences';
import { pageOwner, pageNames, localize, type Localized } from './utils/guidance';
import { FAVORITES_KEY, CONTRAST_KEY, MOTION_KEY, READING_KEY, readPreference, savePreference, parseFavorites, toggleFavorite } from './utils/preferences';
import { BOARD_VOICE_KEY, parseBoardVoice, type BoardVoice } from './utils/voicePreference';
import { toolText, familyText } from './utils/interfaceText';
const CriancaPage = lazy(() => import('./components/CriancaPage').then(m=>({default:m.CriancaPage})));
const PortalPagesHub = lazy(() => import('./components/PortalPagesHub').then(m=>({default:m.PortalPagesHub})));
import { resolveReading, readingTargetFromRoute } from './utils/readingMaterial';
const READ_KEY = 'ludicamente.lidos';
const FONT_KEY = 'ludicamente.fs';

export default function App() {
  const [route, setRoute] = useState(() => parseHash(window.location.hash));
  const { tab: activeTab, page: activePageId, tool: activeTool, section: activeFamSec, item: activeFamItem, filter: apTipo, modal: modalTarget } = route;
  const overlayOpener = useRef<HTMLElement|null>(null);
  const [apTema, setApTema] = useState('todos');
  const navigate = useCallback((hash: string, replace = false) => {
    if (window.location.hash === hash) return;
    const current = parseHash(window.location.hash);
    const next = parseHash(hash);
    if (next.modal && !current.modal) overlayOpener.current=document.activeElement as HTMLElement|null;
    const priorOverlay = current.modal && window.history.state?.ludiOverlay === true;
    if (replace || (current.modal && next.modal)) {
      window.history.replaceState(next.modal && priorOverlay ? {ludiOverlay: true} : null, '', hash);
    } else {
      window.history.pushState(next.modal && !current.modal ? {ludiOverlay: true} : null, '', hash);
    }
    setRoute(parseHash(hash));
    if (!next.modal) window.scrollTo({top: 0, behavior: 'auto'});
  }, []);
  useEffect(() => {
    const sync = () => setRoute(parseHash(window.location.hash));
    window.addEventListener('hashchange', sync);
    window.addEventListener('popstate', sync);
    return () => { window.removeEventListener('hashchange', sync); window.removeEventListener('popstate', sync); };
  }, []);

  const [locale, setLocale] = useState<Locale>(() => {
    try { return parseLocale(localStorage.getItem(LOCALE_KEY)); } catch { return 'pt-BR'; }
  });
  const t = messages[locale];
  const tx = (value: Localized) => localize(locale,value);
  const [contrast,setContrast]=useState(()=>readPreference(CONTRAST_KEY)==='true');
  const [reduceMotion,setReduceMotion]=useState(()=>readPreference(MOTION_KEY)==='true');
  const [readingMode,setReadingMode]=useState(()=>readPreference(READING_KEY)==='true');
  const [homeVisit,setHomeVisit]=useState(0);
  const [fullScreen,setFullScreen]=useState(()=>!!document.fullscreenElement);
  useEffect(()=>{const sync=()=>setFullScreen(!!document.fullscreenElement);document.addEventListener('fullscreenchange',sync);return()=>document.removeEventListener('fullscreenchange',sync);},[]);
  const [favorites,setFavorites]=useState(()=>parseFavorites(readPreference(FAVORITES_KEY)));
  const [preferredVoice,setPreferredVoice]=useState<BoardVoice>(()=>parseBoardVoice(readPreference(BOARD_VOICE_KEY)));
  useEffect(()=>{document.documentElement.dataset.contrast=contrast?'high':'normal'; savePreference(CONTRAST_KEY,String(contrast));},[contrast]);
  useEffect(()=>{document.documentElement.dataset.reduceMotion=String(reduceMotion); savePreference(MOTION_KEY,String(reduceMotion));},[reduceMotion]);
  useEffect(()=>{document.documentElement.dataset.readingMode=String(readingMode);savePreference(READING_KEY,String(readingMode));},[readingMode]);
  useEffect(()=>savePreference(FAVORITES_KEY,JSON.stringify(favorites)),[favorites]);
  const favoriteAction=useCallback((r:string)=>setFavorites(old=>toggleFavorite(old,r)),[]);
  useEffect(()=>{const sync=()=>setPreferredVoice(parseBoardVoice(readPreference(BOARD_VOICE_KEY)));window.addEventListener('ludicamente-voice',sync);return()=>window.removeEventListener('ludicamente-voice',sync);},[]);
  const mainRef=useRef<HTMLElement>(null);
  const navRef=useRef<HTMLElement>(null);
  const aiDialogRef=useRef<HTMLDialogElement>(null);
  const settingsRef=useRef<HTMLDialogElement>(null);
  const settingsOpener=useRef<HTMLButtonElement|null>(null);
  const openSettings=(opener:HTMLButtonElement)=>{settingsOpener.current=opener;settingsRef.current?.showModal();};
  // Keep sufficient viewport space available for reading at any zoom.
  useEffect(()=>{
    const root=document.documentElement;
    const measure=()=>{
      const nav=navRef.current?.getBoundingClientRect().height||0;
      const height=window.innerHeight;
      const navPinned=nav>0&&nav<=height*.25;
      root.dataset.headerPinned='false';
      root.dataset.navPinned=String(navPinned);
      root.style.setProperty('--pinned-header','0px');
      root.style.setProperty('--pinned-total',`${navPinned?nav:0}px`);
    };
    // Continuous scroll progress keeps the hero visible instead of switching to
    // an almost opaque bar after just eight pixels. Layout height stays constant.
    let scrollFrame=0;
    const updateScroll=()=>{
      scrollFrame=0;
      const y=Math.max(0,window.scrollY);
      root.dataset.navScrolled=String(y>8);
      root.style.setProperty('--nav-scroll-progress',String(Math.min(1,y/360)));
    };
    const scrollState=()=>{if(!scrollFrame)scrollFrame=requestAnimationFrame(updateScroll);};
    const observer=new ResizeObserver(measure);
    if(navRef.current)observer.observe(navRef.current);
    window.addEventListener('resize',measure);
    window.addEventListener('scroll',scrollState,{passive:true});
    measure();updateScroll();
    const revealFocus=(event:FocusEvent)=>{
      const el=event.target;
      if(!(el instanceof HTMLElement)||el===mainRef.current||!el.closest('main,footer'))return;
      requestAnimationFrame(()=>{
        if(document.activeElement!==el)return;
        const bounds=el.getBoundingClientRect();
        const top=Number.parseFloat(root.style.getPropertyValue('--pinned-total'))||0;
        const fab=document.querySelector('.ia-fab')?.getBoundingClientRect();
        if(bounds.top<top+8||(fab&&fab.width>0&&bounds.bottom>fab.top&&bounds.top<fab.bottom&&bounds.right>fab.left&&bounds.left<fab.right)){
          el.scrollIntoView({block:'center',inline:'nearest',behavior:'instant'});
        }
      });
    };
    document.addEventListener('focusin',revealFocus);
    return()=>{window.removeEventListener('scroll',scrollState);delete root.dataset.navScrolled;cancelAnimationFrame(scrollFrame);root.style.removeProperty('--nav-scroll-progress');observer.disconnect();window.removeEventListener('resize',measure);document.removeEventListener('focusin',revealFocus);delete root.dataset.headerPinned;delete root.dataset.navPinned;root.style.removeProperty('--pinned-header');root.style.removeProperty('--pinned-total');};
  },[]);
  const backgroundRef=useRef<HTMLDivElement>(null);
  useEffect(()=>{if(backgroundRef.current)backgroundRef.current.inert=!!modalTarget;},[modalTarget]);
  const lastPage=useRef('');
  const pageKey=[activeTab,activePageId,activeTool,activeFamSec,activeFamItem,apTipo].join('/');
  useEffect(()=>{if(lastPage.current && lastPage.current!==pageKey && !modalTarget) mainRef.current?.focus({preventScroll:true});lastPage.current=pageKey;},[pageKey,modalTarget]);
  const wasModal=useRef(false);
  useEffect(()=>{if(wasModal.current && !modalTarget){const opener=overlayOpener.current;overlayOpener.current=null;requestAnimationFrame(()=>{if(opener?.isConnected&&!opener.closest('[inert]'))opener.focus();else mainRef.current?.focus();});}wasModal.current=!!modalTarget;},[modalTarget]);
  const ownerTab=activeTab==='paginas' && activePageId ? pageOwner(activePageId) : activeTab;
  const visibleTab=ownerTab==='paginas'?'aprender':ownerTab==='sobre'?'familia':ownerTab;
  const learningSection=activeTab==='aprender'?'materials':activeTab==='paginas'&&activePageId==='biblioteca-digital'?'catalog':'guidance';
  const tabLabels:Record<MainTab,string>={inicio:t.home,paginas:t.pages,aprender:t.learn,crianca:t.child,familia:t.family,sobre:t.about,admin:t.admin};
  useEffect(() => {
    document.documentElement.lang = locale;
    const detail=activePageId?localize(locale,pageNames[activePageId]):activeTool&&toolText[activeTool]?localize(locale,toolText[activeTool].title):activeFamSec&&familyText[activeFamSec]?localize(locale,familyText[activeFamSec].title):tabLabels[activeTab];
    document.title = `${detail} | Ludicamente`;
    try { localStorage.setItem(LOCALE_KEY, locale); } catch { /* storage optional */ }
  }, [locale, t, pageKey, visibleTab]);

  const [theme, setTheme] = useState<ThemePreference>(() => {
    try { return parseTheme(localStorage.getItem(THEME_KEY)); } catch { return 'system'; }
  });
  useEffect(() => {
    const media = window.matchMedia('(prefers-color-scheme: dark)');
    const apply = () => {
      const resolved = resolveTheme(theme, media.matches);
      document.documentElement.dataset.theme = resolved;
      document.querySelector('meta[name="theme-color"]')?.setAttribute('content', resolved === 'dark' ? '#142218' : '#F1F8EA');
    };
    apply();
    try { localStorage.setItem(THEME_KEY, theme); } catch { /* storage optional */ }
    media.addEventListener('change', apply);
    return () => media.removeEventListener('change', apply);
  }, [theme]);

  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const [fontSize, setFontSize] = useState<number>(() => {
    try {
      const saved = Number(localStorage.getItem(FONT_KEY));
      return saved >= 14 && saved <= 32 ? saved : 16;
    } catch {
      return 16;
    }
  });

  const [readIds, setReadIds] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem(READ_KEY);
      return parseStoredArray(raw, isString);
    } catch {
      return [];
    }
  });

  // No remote calls in V0.4. Keep stable, empty local collections for existing components.
  const user = null;
  const isAdmin = false;
  const [config] = useState<SiteConfigData | null>(null);
  const [remoteArtigos] = useState<RemoteArtigo[]>([]);
  const [remoteEstudos] = useState<RemoteEstudo[]>([]);
  const [remoteCartilhas] = useState<RemoteCartilha[]>([]);
  const [remoteVideos] = useState<RemoteVideo[]>([]);
  const [eventos] = useState<RemoteEvento[]>([]);
  const [busySlotIds] = useState<string[]>([]);
  const [agendamentos] = useState<AgendamentoRecord[]>([]);
  const [sugestoes] = useState<SugestaoRecord[]>([]);
  const [remoteRedeApoio] = useState<RedeApoioRecord[]>([]);
  const [indicadoresAlcance] = useState<IndicadorAlcanceRecord[]>([]);
  const [familyMaterials] = useState<MaterialFamiliaRecord[]>([]);

  const showToast = useCallback((msg: string) => {
    setToastMsg(msg);
  }, []);

  useEffect(() => {
    if (!toastMsg) return;
    const id = window.setTimeout(() => setToastMsg(null), 3200);
    return () => window.clearTimeout(id);
  }, [toastMsg]);

  useEffect(() => {
    document.documentElement.style.setProperty('--fs', `${fontSize}px`);
    document.documentElement.style.setProperty('--lud-font-scale',String(fontSize/16));
    try {
      localStorage.setItem(FONT_KEY, String(fontSize));
    } catch {
      // ignore
    }
  }, [fontSize]);

  const catalog = useMemo(
    () =>
      buildKnowledgeCatalog({
        artigos: remoteArtigos,
        estudos: remoteEstudos,
        cartilhas: remoteCartilhas,
        videos: remoteVideos,
      }),
    [remoteArtigos, remoteEstudos, remoteCartilhas, remoteVideos]
  );

  const toggleReadId = useCallback((id: string) => {
    setReadIds((prev) => {
      const next = prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id];
      try {
        localStorage.setItem(READ_KEY, JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
  }, []);

  const openPage = useCallback((pageId: PortalPageId | null) => navigate(pageId ? `#paginas/${pageId}` : '#paginas'), [navigate]);
  const navigateTab = useCallback((tab: MainTab) => {if(tab==='inicio'){setHomeVisit(v=>v+1);window.scrollTo({top:0,behavior:'instant'});}navigate(`#${tab}`);}, [navigate]);
  const handleOpenRoute = useCallback((target: string) => {
    if (/^tab:(inicio|paginas|aprender|crianca|familia|sobre|admin)$/.test(target)) {navigate(`#${target.slice(4)}`);return;}
    const hash = catalogRouteToHash(target);
    if (hash) navigate(overlayHash(hash, window.location.hash));
    else showToast(controlText(locale,"Conteúdo não disponível na prévia local."));
  }, [navigate, showToast, locale]);
  const openAiWithPrompt = useCallback((_prompt?: string) => showToast(controlText(locale,PREVIEW_MESSAGE)), [showToast,locale]);
  const openModalItem = (kind: string, id: string) => handleOpenRoute(`${kind}:${id}`);
  const closeModal = () => {
    if (window.history.state?.ludiOverlay === true) window.history.back();
    else navigate(route.returnHash || '#inicio', true);
  };

  return (
    <ErrorBoundary locale={locale}>
      <PortalPreferences.Provider value={{locale,favorites,toggleFavorite:favoriteAction,readingMode,setReadingMode}}>
      <div ref={backgroundRef}>
      <button className="skip-link" type="button" onClick={()=>mainRef.current?.focus()}>{tx(['Ir ao conteúdo','Skip to content','Saltar al contenido'])}</button>
      <nav className={`tabs lud-navigation ${activeTab==='inicio'?'lud-home-navigation':''}`} ref={navRef} aria-label={t.nav}><div className="wrap">
        <a className="lud-brand" href="#inicio" aria-label={t.backHome} onClick={e=>{if(e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;e.preventDefault();navigateTab('inicio');}}><svg viewBox="0 0 48 48" aria-hidden="true" focusable="false"><path fill="currentColor" d="M20 6C24-1 37 2 34 11L27 23l10-3c10-3 14 11 4 15L16 43C4 46 0 36 5 26Z"/></svg><span>Ludicamente</span></a>
        {([['inicio','home',t.home,t.home],['aprender','book',t.learn,t.learn],['crianca','play',t.child,t.child],['familia','heart',t.family,t.family]] as const).map(([tab,icon,label,short])=><a key={tab} href={`#${tab}`} className="tab" aria-current={visibleTab===tab?'page':undefined} aria-label={label} onClick={e=>{if(e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;e.preventDefault();navigateTab(tab);}}><span className="e" aria-hidden="true"><PortalIcon name={icon}/></span><span className="n-longo">{label}</span><span className="n-curto">{short}</span></a>)}
        <div className="quick-controls" role="group" aria-label={tx(['Acessibilidade rápida','Quick accessibility','Accesibilidad rápida'])}>
          <button className="quick-search" type="button" aria-label={t.search} title={t.search} onClick={()=>navigate(overlayHash('#busca',window.location.hash))}><PortalIcon name="search"/><span>{tx(['Buscar','Search','Buscar'])}</span></button>
          <div className="quick-font" role="group" aria-label={tx(['Tamanho do texto','Text size','Tamaño del texto'])}>
            <button type="button" aria-label={t.decrease} title={t.decrease} disabled={fontSize<=14} onClick={()=>setFontSize(f=>Math.max(14,f-1))}>A−</button>
            <output className="header-font-value" aria-live="polite" aria-label={tx(['Tamanho do texto','Text size','Tamaño del texto'])}>{Math.round(fontSize/16*100)}%</output>
            <button type="button" aria-label={t.increase} title={t.increase} disabled={fontSize>=32} onClick={()=>setFontSize(f=>Math.min(32,f+1))}>A+</button>
          </div>
          <button type="button" aria-label={tx(['Alternar tema claro e escuro','Toggle light and dark theme','Alternar tema claro y oscuro'])} title={tx(['Alternar tema claro e escuro','Toggle light and dark theme','Alternar tema claro y oscuro'])} onClick={()=>setTheme(document.documentElement.dataset.theme==='dark'?'light':'dark')}><span className="theme-moon"><PortalIcon name="moon"/></span><span className="theme-sun"><PortalIcon name="sun"/></span></button>
          <button type="button" className="quick-top" aria-label={tx(['Voltar ao topo','Back to top','Volver arriba'])} title={tx(['Voltar ao topo','Back to top','Volver arriba'])} onClick={()=>{window.scrollTo({top:0,behavior:reduceMotion||window.matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});(navRef.current?.querySelector<HTMLElement>('.tab[aria-current=page]')||navRef.current?.querySelector<HTMLElement>('.tab'))?.focus({preventScroll:true});}}><PortalIcon name="top"/></button>
          <button type="button" className="quick-settings" aria-haspopup="dialog" aria-controls="portal-settings" aria-label={tx(['Configurações','Settings','Configuración'])} title={tx(['Configurações','Settings','Configuración'])} onClick={e=>openSettings(e.currentTarget)}><PortalIcon name="settings"/></button>
        </div>
      </div></nav>
      <main className={`wrap ${activeTab==='inicio'?'lud-home-main':'lud-inner-main'}`} data-large-text={activeTab==='inicio'?fontSize>=20:fontSize>=24} id="portal-main" tabIndex={-1} ref={mainRef}>
        {activeTab!=='inicio' && <div className="widget preview-notice" style={{marginTop:12,padding:12}}>{t.preview}</div>}
        {activeTab!=='inicio' && t.translationNotice && <p className="widget">{t.translationNotice}</p>}
        {activeTab!=='inicio' && <nav className="breadcrumbs" aria-label={tx(['Caminho de navegação','Breadcrumb','Ruta de navegación'])}><ol><li><a href="#inicio" onClick={e=>{e.preventDefault();navigateTab('inicio');}}>{t.home}</a></li><li>{activePageId||activeTool||activeFamSec||activeTab==='sobre'||activeTab==='paginas' ? <a href={`#${visibleTab}`} onClick={e=>{e.preventDefault();navigateTab(visibleTab);}}>{tabLabels[visibleTab]}</a> : <span aria-current="page">{tabLabels[visibleTab]}</span>}</li>{activeTab==='sobre'&&<li aria-current="page">{t.about}</li>}{activeTab==='paginas'&&!activePageId&&<li aria-current="page">{t.pages}</li>}{activePageId&&<li aria-current="page">{tx(pageNames[activePageId])}</li>}{activeTool&&<li aria-current="page">{toolText[activeTool]?tx(toolText[activeTool].title):activeTool}</li>}{activeFamSec&&<li aria-current="page">{familyText[activeFamSec]?tx(familyText[activeFamSec].title):activeFamSec}</li>}</ol></nav>}
        <div className={visibleTab==='aprender'?'learning-layout':undefined}>
        {visibleTab==='aprender' && <nav className="learning-sidebar" lang={locale} aria-label={tx(['Menu de aprendizagem','Learning menu','Menú de aprendizaje'])}>
          <h2>{tx(['Aprender','Learn','Aprender'])}</h2>
          {([['materials','#aprender','📚', ['Biblioteca digital','Digital library','Biblioteca digital']],['guidance','#paginas','🧭',['Orientações','Guidance','Orientaciones']],['catalog','#paginas/biblioteca-digital','🔎',['Pesquisar no catálogo','Search the catalog','Buscar en el catálogo']]] as const).map(([key,hash,icon,label])=><a key={key} href={hash} aria-current={learningSection===key?'page':undefined} onClick={e=>{if(e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;e.preventDefault();navigate(hash);}}><span aria-hidden="true">{icon}</span><span>{tx(label)}</span></a>)}
          <p>{tx(['Explore materiais, temas e orientações para a família.','Explore materials, topics and guidance for families.','Explora materiales, temas y orientaciones para las familias.'])}</p>
        </nav>}
        <div className={visibleTab==='aprender'?'learning-content':undefined}>
        {activeTab==='aprender' && apTipo==='todos' && <section className="widget favorites" aria-label={tx(['Favoritos','Favorites','Favoritos'])}><h2>{tx(['★ Favoritos','★ Favorites','★ Favoritos'])}</h2>{favorites.length? <ul>{favorites.map(r=>{const target=readingTargetFromRoute(r);const m=target&&resolveReading(target);return m?<li key={r}><button type="button" className="btn ghost sm" lang="pt-BR" onClick={()=>handleOpenRoute(r)}>{m.title}</button><button type="button" className="btn ghost sm" aria-label={`${tx(['Remover favorito','Remove favorite','Quitar favorito'])}: ${m.title}`} onClick={()=>favoriteAction(r)}>✕</button></li>:null;})}</ul>:<p>{tx(['Salve materiais para ler depois neste dispositivo.','Save materials to read later on this device.','Guarda materiales para leer después en este dispositivo.'])}</p>}</section>}
        <div lang="pt-BR">
        <Suspense fallback={<p data-loading="page" role="status" lang={locale}>{tx(["Carregando…","Loading…","Cargando…"])}</p>}>
        {activeTab === 'inicio' && (
          <HomePage
            key={homeVisit}
            config={config}
            remoteArtigos={remoteArtigos}
            remoteEstudos={remoteEstudos}
            remoteCartilhas={remoteCartilhas}
            remoteVideos={remoteVideos}
            eventos={eventos}
            readIds={readIds}
            onNavigateTab={navigateTab}
            onOpenPage={(pageId) => openPage(pageId)}
            onOpenTool={(toolId) => handleOpenRoute(`crianca:${toolId}`)}
            onOpenFamSec={(secId) => handleOpenRoute(`familia:${secId}`)}
            onOpenModalItem={openModalItem}
            onOpenAiChat={openAiWithPrompt}
            onOpenSearch={()=>navigate(overlayHash('#busca',window.location.hash))}
            previewNotice={t.preview}
            translationNotice={t.translationNotice}
          />
        )}

        {activeTab === 'paginas' && (
          <PortalPagesHub
            activePageId={activePageId}
            onSelectPage={(pageId) => openPage(pageId)}
            user={user}
            isAdmin={isAdmin}
            config={config}
            remoteArtigos={remoteArtigos}
            remoteEstudos={remoteEstudos}
            remoteCartilhas={remoteCartilhas}
            remoteVideos={remoteVideos}
            eventos={eventos}
            agendamentos={agendamentos}
            sugestoes={sugestoes}
            catalog={catalog}
            familyMaterials={familyMaterials}
            indicadoresAlcance={indicadoresAlcance}
            remoteRedeApoio={remoteRedeApoio}
            readIds={readIds}
            onOpenRoute={handleOpenRoute}
            onOpenAiChat={openAiWithPrompt}
            onToast={showToast}
            onRecordInteraction={() => {}}
          />
        )}

        {activeTab === 'aprender' && (
          <AprenderPage
            tema={apTema}
            tipo={apTipo}
            onChangeTema={setApTema}
            onChangeTipo={(tipo) => navigate(tipo === 'todos' ? '#aprender' : `#aprender/${tipo}`)}
            remoteArtigos={remoteArtigos}
            remoteEstudos={remoteEstudos}
            remoteCartilhas={remoteCartilhas}
            remoteVideos={remoteVideos}
            readIds={readIds}
            onOpenModalItem={openModalItem}
            onOpenTool={(toolId) => handleOpenRoute(`crianca:${toolId}`)}
          />
        )}

        {activeTab === 'crianca' && (
          <CriancaPage
            activeTool={activeTool}
            onSelectTool={(id) => navigate(id ? `#crianca/${id}` : '#crianca')}
            onToast={showToast}
          />
        )}

        {activeTab === 'familia' && (
          <FamiliaPage
            activeSec={activeFamSec}
            activeItem={activeFamItem}
            onSelectSec={(id) => navigate(id ? `#familia/${id}` : '#familia')}
            config={config}
            eventos={eventos}
            busySlotIds={busySlotIds}
            readIds={readIds}
            onOpenRoute={handleOpenRoute}
            onOpenAiChat={openAiWithPrompt}
            onToast={showToast}
          />
        )}

        {activeTab==='familia'&&!activeFamSec&&<section className="widget family-about" lang={locale}><h2>{tx(['Conheça o Ludicamente','Meet Ludicamente','Conoce Ludicamente'])}</h2><p>{tx(['Orientação parental, psicologia, psicopedagogia e estudos.','Parenting guidance, psychology, educational psychology and studies.','Orientación parental, psicología, psicopedagogía y estudios.'])}</p><a className="btn ghost" href="#sobre" onClick={e=>{if(e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;e.preventDefault();navigateTab('sobre');}}>{t.about}</a></section>}
        {activeTab === 'sobre' && <SobrePage config={config} />}
        </Suspense>
        {((activeTab==='familia' && !activeFamSec) || (activeTab==='crianca' && !activeTool) || activeTab==='sobre') && <div lang={locale}><RelatedPages owner={activeTab as 'aprender'|'familia'|'crianca'|'sobre'} onOpen={handleOpenRoute}/>{activeTab==='familia'&&<RelatedPages owner="crianca" onOpen={handleOpenRoute}/>}</div>}

        {activeTab === 'admin' && <div className="widget" role="status"><h2><span lang={locale}>{tx(["Área administrativa em preparação","Administration in preparation","Administración en preparación"])}</span></h2><p lang={locale}>{controlText(locale,PREVIEW_MESSAGE)}</p></div>}
        </div>
        </div>
        </div>
      </main>

      <footer>
        <div className="wrap">
          <div>
            <h3>🌱 {t.footerTitle}</h3>
            <p>
              {t.footerDescription}
            </p>
            <div className="btns" style={{ marginTop: 12 }}>
              <a href="#sobre" className="btn light sm" onClick={e=>{if(e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;e.preventDefault();navigateTab('sobre');}}>{t.about}</a>
              <button
                type="button"
                className="btn light sm"
                onClick={() => navigateTab('admin')}
              >
                🔒 {t.admin}
              </button>

            </div>
          </div>

          <div>
            <h3>{t.support}</h3>
            <p>
              📍 {config?.local || t.locations}
            </p>
            <p>🕘 {config?.horario || t.hours}</p>
            {config?.whatsapp ? <p>💬 WhatsApp: {config.whatsapp}</p> : null}
          </div>

          <p className="peq">
            {t.disclaimer}
          </p>
        </div>
      </footer>
      <button className="back-to-top btn ghost" type="button" onClick={()=>{window.scrollTo({top:0,behavior:'auto'});(navRef.current?.querySelector<HTMLElement>('.tab[aria-current=page]')||navRef.current?.querySelector<HTMLElement>('.tab'))?.focus({preventScroll:true});}}>{tx(['↑ Voltar ao topo','↑ Back to top','↑ Volver arriba'])}</button>
      <button type="button" className="ia-fab" aria-haspopup="dialog" title={tx(['Assistente de IA (em preparação)','AI assistant (coming soon)','Asistente de IA (en preparación)'])} onClick={()=>aiDialogRef.current?.showModal()} aria-label={tx(['Assistente de IA (em preparação)','AI assistant (coming soon)','Asistente de IA (en preparación)'])}>
        <span aria-hidden="true"><PortalIcon name="spark"/></span><span aria-hidden="true">{tx(['Inteligência artificial','Artificial intelligence','Inteligencia artificial'])}</span>
      </button>
      <dialog id="portal-settings" ref={settingsRef} className="preferences-dialog" aria-labelledby="settings-title" onClose={()=>{const opener=settingsOpener.current;settingsOpener.current=null;if(opener?.isConnected&&!opener.closest('[inert]'))opener.focus({preventScroll:true});}}>
        <div className="preferences-heading"><h2 id="settings-title"><PortalIcon name="settings"/>{tx(['Configurações','Settings','Configuración'])}</h2><button type="button" autoFocus className="settings-close" aria-label={tx(['Fechar configurações','Close settings','Cerrar configuración'])} title={tx(['Fechar configurações','Close settings','Cerrar configuración'])} onClick={()=>settingsRef.current?.close()}><PortalIcon name="close"/></button></div>
        <p className="preferences-note">{tx(['Personalize o portal. Suas escolhas ficam salvas neste dispositivo.','Customize the portal. Your choices are saved on this device.','Personaliza el portal. Tus preferencias se guardan en este dispositivo.'])}</p>
        <div className="settings-grid">
          <div><label htmlFor="portal-theme"><PortalIcon name="moon"/>{tx(['Tema','Theme','Tema'])}</label><select id="portal-theme" value={theme} onChange={event=>setTheme(parseTheme(event.target.value))}><option value="system">{t.system}</option><option value="light">{t.light}</option><option value="dark">{t.dark}</option></select></div>
          <div><label htmlFor="portal-language"><PortalIcon name="language"/>{t.language}</label><select id="portal-language" value={locale} onChange={event=>setLocale(parseLocale(event.target.value))}><option value="pt-BR" lang="pt-BR">Português (Brasil)</option><option value="en" lang="en">English</option><option value="es" lang="es">Español</option></select></div>
          <div className="settings-toggles">
            <label><PortalIcon name="contrast"/><span>{tx(['Contraste alto','High contrast','Alto contraste'])}</span><input type="checkbox" checked={contrast} onChange={e=>setContrast(e.target.checked)}/></label>
            <label><PortalIcon name="motion"/><span>{tx(['Reduzir movimentos','Reduce motion','Reducir movimiento'])}</span><input type="checkbox" checked={reduceMotion} onChange={e=>setReduceMotion(e.target.checked)}/></label><p className="preferences-note">{tx(['Desativa animações, transições e rolagem animada.','Disables animations, transitions and animated scrolling.','Desactiva animaciones, transiciones y desplazamiento animado.'])}</p>
            <label><PortalIcon name="book"/><span>{tx(['Modo leitura','Reading mode','Modo lectura'])}</span><input type="checkbox" checked={readingMode} onChange={e=>setReadingMode(e.target.checked)}/></label><p className="preferences-note">{tx(['Simplifica a página inicial e os materiais de leitura, sem remover conteúdos.','Simplifies the home and reading materials without removing content.','Simplifica el inicio y los materiales de lectura sin quitar contenido.'])}</p>
          </div>
          <div><label htmlFor="portal-voice"><PortalIcon name="voice"/>{tx(['Voz da prancha (PT)','Board voice (PT)','Voz del tablero (PT)'])}</label><select id="portal-voice" value={preferredVoice.startsWith('device:')?'device':preferredVoice} onChange={e=>{const v=parseBoardVoice(e.target.value);savePreference(BOARD_VOICE_KEY,v);setPreferredVoice(v);window.dispatchEvent(new Event('ludicamente-voice'));}}><option value="feminina">{tx(['Feminina','Female','Femenina'])}</option><option value="masculina">{tx(['Masculina','Male','Masculina'])}</option><option value="device">{tx(['Voz do dispositivo','Device voice','Voz del dispositivo'])}</option></select><p className="preferences-note">{tx(['As vozes do dispositivo dependem do navegador e do idioma.','Device voices depend on the browser and language.','Las voces del dispositivo dependen del navegador y del idioma.'])}</p><button type="button" className="btn ghost sm" onClick={()=>{settingsOpener.current=null;settingsRef.current?.close();navigate('#crianca/prancha');requestAnimationFrame(()=>mainRef.current?.focus({preventScroll:true}));}}>{tx(['Mais vozes na prancha','More voices on the board','Más voces en el tablero'])}</button></div>
          <div><button type="button" className="btn ghost" aria-pressed={fullScreen} disabled={!fullScreen&&!document.fullscreenEnabled} onClick={()=>{const action=document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen();action.then(()=>settingsRef.current?.close()).catch(()=>showToast(tx(['Tela cheia indisponível neste navegador.','Full screen unavailable in this browser.','Pantalla completa no disponible en este navegador.'])));}}>{fullScreen?tx(['Sair da tela cheia','Exit full screen','Salir de pantalla completa']):tx(['Tela cheia do portal','Full screen portal','Portal a pantalla completa'])}</button><p className="preferences-note">{tx(['Pressione Esc para sair. Disponibilidade depende do navegador.','Press Esc to exit. Availability depends on the browser.','Pulsa Esc para salir. Depende del navegador.'])}</p></div>
          <div><button type="button" className="btn ghost" onClick={()=>{setFontSize(16);setTheme('system');setContrast(false);setReduceMotion(false);setReadingMode(false);}}><PortalIcon name="reset"/>{tx(['Restaurar aparência padrão','Reset appearance','Restablecer apariencia'])}</button></div>
        </div>
      </dialog>
      <dialog ref={aiDialogRef} className="ai-preview-dialog" aria-labelledby="ai-preview-title">
        <h2 id="ai-preview-title">{tx(['Assistente de IA','AI assistant','Asistente de IA'])}</h2>
        <p>{tx(['Estamos preparando o assistente do Ludicamente. Nesta prévia, as conversas com IA ainda não estão disponíveis. Nenhum dado será enviado.','We are preparing the Ludicamente assistant. AI conversations are not available in this preview. No data will be sent.','Estamos preparando el asistente de Ludicamente. Las conversaciones con IA aún no están disponibles en esta versión preliminar. No se enviarán datos.'])}</p>
        <button type="button" className="btn ghost" onClick={()=>aiDialogRef.current?.close()}>{tx(['Fechar','Close','Cerrar'])}</button>
      </dialog>
      </div>
      <div lang="pt-BR">
      <ContentModal
        target={modalTarget}
        onClose={closeModal}
        remoteArtigos={remoteArtigos}
        remoteEstudos={remoteEstudos}
        remoteCartilhas={remoteCartilhas}
        catalog={catalog}
        readIds={readIds}
        onToggleRead={toggleReadId}
        onSelectRoute={handleOpenRoute}
        onToast={showToast}
        onOpenAiWithQuestion={(q) => openAiWithPrompt(q)}
      />
      </div>

      {toastMsg ? (
        <div className="toast" lang={locale} role="status" aria-live="polite">
          {toastMsg}
        </div>
      ) : null}
      </PortalPreferences.Provider>
    </ErrorBoundary>
  );
}
