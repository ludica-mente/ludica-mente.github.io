import {IconText} from './components/PortalIcon';
import {createBackdropDismiss} from './utils/dialogDismiss';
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
import { AdminPreview } from './components/AdminPreview';
import {RemoteSessionProvider} from './components/LudiRemoteSession';
import {installationState,subscribeInstall} from './utils/pwaInstall';
import {subscribeUpdates,updateState} from './utils/pwaUpdates';
import { PwaInstallPanel } from './components/PwaInstallPanel';
import {LudiOnline} from './components/LudiOnline';
import { LocalLudiGuide } from './components/LocalLudiGuide';
import { ContentModal } from './components/ContentModal';
import { isString, parseStoredArray } from './utils/localStorage';
import { parseHash, catalogRouteToHash, overlayHash, type MainTab } from './utils/routes';


import { parseTheme, resolveTheme, THEME_KEY, type ThemePreference } from './utils/theme';

import { LOCALE_KEY, messages, parseLocale, type Locale } from './utils/locale';

import { PortalPreferences, RelatedPages } from './components/PortalPreferences';
import { pageOwner, pageNames, localize, type Localized } from './utils/guidance';
import { FAVORITES_KEY, CONTRAST_KEY, MOTION_KEY, READING_KEY, TRANSPARENCY_KEY, DEFAULT_TRANSPARENCY, parseTransparency, VOLUME_KEY, parseVolume, readPreference, savePreference, parseFavorites, toggleFavorite } from './utils/preferences';
import { BOARD_VOICE_KEY, parseBoardVoice, type BoardVoice } from './utils/voicePreference';
import { toolText, familyText } from './utils/interfaceText';
const CriancaPage = lazy(() => import('./components/CriancaPage').then(m=>({default:m.CriancaPage})));
const PortalPagesHub = lazy(() => import('./components/PortalPagesHub').then(m=>({default:m.PortalPagesHub})));
import { resolveReading } from './utils/readingMaterial';
const READ_KEY = 'ludicamente.lidos';
const FONT_KEY = 'ludicamente.fs';
// Keep the experimental entry point opt-in; the public launch is independent of AI.
const SHOW_AI_PREVIEW = import.meta.env.VITE_LUDI_AI_PREVIEW === 'true';

export default function App(){return <RemoteSessionProvider><PortalApp/></RemoteSessionProvider>;}
function PortalApp() {
  const [route, setRoute] = useState(() => parseHash(window.location.hash));
  const { tab: activeTab, page: activePageId, tool: activeTool, section: activeFamSec, item: activeFamItem, filter: apTipo, modal: modalTarget } = route;
  const overlayOpener = useRef<HTMLElement|null>(null);
  const [apTema, setApTema] = useState('todos');
  const [apQuery, setApQuery] = useState('');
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
  const [pwaUpdate,setPwaUpdate]=useState(updateState);
  const [pwaInstallState,setPwaInstallState]=useState(installationState);
  useEffect(()=>subscribeInstall(()=>setPwaInstallState(installationState())),[]);
  const installedApp=pwaInstallState==='standalone';
  const appMenuLabel=tx(['Aplicativo','App','Aplicación']);
  useEffect(()=>subscribeUpdates(setPwaUpdate),[]);
  const [contrast,setContrast]=useState(()=>readPreference(CONTRAST_KEY)==='true');
  const [reduceMotion,setReduceMotion]=useState(()=>readPreference(MOTION_KEY)==='true');
  const [readingMode,setReadingMode]=useState(()=>readPreference(READING_KEY)==='true');
  const [transparency,setTransparency]=useState(()=>parseTransparency(readPreference(TRANSPARENCY_KEY)));
  useEffect(()=>{document.documentElement.style.setProperty('--portal-transparency',String(transparency/100));savePreference(TRANSPARENCY_KEY,String(transparency));},[transparency]);
  const [brightness,setBrightness]=useState(()=>{const raw=readPreference('ludicamente.backgroundBrightness');const n=raw===null?100:Number(raw);return Number.isFinite(n)?Math.min(100,Math.max(50,n)):100;});
  useEffect(()=>{document.documentElement.style.setProperty('--portal-background-brightness',String(brightness/100));savePreference('ludicamente.backgroundBrightness',String(brightness));},[brightness]);
  const [volume,setVolume]=useState(()=>parseVolume(readPreference(VOLUME_KEY)));
  useEffect(()=>savePreference(VOLUME_KEY,String(volume)),[volume]);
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
  const [aiOpen,setAiOpen]=useState(false);
  const appRef=useRef<HTMLDialogElement>(null);
  const appOpener=useRef<HTMLButtonElement|null>(null);
  const appBackdrop=useMemo(()=>createBackdropDismiss(()=>appRef.current?.close()),[]);
  const settingsRef=useRef<HTMLDialogElement>(null);
  const settingsOpener=useRef<HTMLButtonElement|null>(null);
  const settingsBackdrop=useMemo(()=>createBackdropDismiss(()=>settingsRef.current?.close()),[]);
  const aiBackdrop=useMemo(()=>createBackdropDismiss(()=>aiDialogRef.current?.close()),[]);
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
  const pageKey=[activeTab,activePageId,route.pdfId,route.libraryView,activeTool,activeFamSec,activeFamItem,apTipo].join('/');
  useEffect(()=>{if(lastPage.current && lastPage.current!==pageKey && !modalTarget) mainRef.current?.focus({preventScroll:true});lastPage.current=pageKey;},[pageKey,modalTarget]);
  const wasModal=useRef(false);
  useEffect(()=>{if(wasModal.current && !modalTarget){const opener=overlayOpener.current;overlayOpener.current=null;requestAnimationFrame(()=>{if(opener?.isConnected&&!opener.closest('[inert]'))opener.focus();else mainRef.current?.focus();});}wasModal.current=!!modalTarget;},[modalTarget]);
  const ownerTab=activeTab==='paginas' && activePageId ? pageOwner(activePageId) : activeTab;
  const visibleTab=ownerTab==='paginas'?'aprender':ownerTab;
  const learningSection=activeTab==='aprender'?(apTipo==='favoritos'?'favorites':'materials'):activeTab==='paginas'&&activePageId==='biblioteca-digital'?(route.libraryView==='videos'?'videos':'catalog'):'guidance';
  const tabLabels:Record<MainTab,string>={inicio:t.home,paginas:t.pages,aprender:t.learn,crianca:t.child,familia:t.family,sobre:t.responsible,admin:t.admin};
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
      document.querySelector('meta[name="theme-color"]')?.setAttribute('content', resolved === 'dark' ? '#28462C' : '#F1F8EA');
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
      <PortalPreferences.Provider value={{locale,favorites,toggleFavorite:favoriteAction,readingMode,setReadingMode,volume,setVolume}}>
      <div ref={backgroundRef} className={activeTab==='inicio'?undefined:'lud-inner-shell'}>
      <button className="skip-link" type="button" onClick={()=>mainRef.current?.focus()}>{tx(['Ir ao conteúdo','Skip to content','Saltar al contenido'])}</button>
      <nav className={`tabs lud-navigation launch-nav ${activeTab==='inicio'?'lud-home-navigation':''}`} ref={navRef} data-large-text={fontSize>=22} aria-label={t.nav}><div className="wrap">
        <a className="lud-brand" href="#inicio" aria-label={t.backHome} onClick={e=>{if(e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;e.preventDefault();navigateTab('inicio');}}><svg className="lud-wordmark-vector" viewBox="0 0 331 53" aria-hidden="true" focusable="false"><image className="brand-ludi-face" href={`${import.meta.env.BASE_URL}${import.meta.env.DEV ? "ludi-face.webp" : "pwa-icon-192.png"}`} x="0" y="0" width="54" height="53" preserveAspectRatio="xMidYMid meet"/><path fill="currentColor" fillRule="evenodd" d="M126.0 39.0L124.0 38.9L121.0 38.1L119.3 37.0L117.0 34.5L115.9 32.0L115.5 30.0L115.5 27.0L116.0 24.0L116.8 22.0L118.5 20.0L120.0 18.8L122.0 17.8L127.0 17.4L129.0 17.8L131.0 18.8L132.0 18.0L132.2 12.0L132.5 11.0L134.0 9.8L136.0 9.7L136.8 10.0L137.9 11.0L138.3 12.0L138.2 37.0L137.0 38.5L134.0 38.6L133.0 38.3L132.0 37.2L131.0 37.4L130.0 38.2L126.0 39.0ZM147.0 15.0L144.0 15.1L142.7 14.0L141.9 12.0L143.0 9.9L144.0 9.3L146.0 9.2L147.0 9.5L148.0 10.4L148.7 12.0L148.6 13.0L148.2 14.0L147.0 15.0ZM88.0 38.4L87.0 38.6L73.0 38.8L71.0 38.4L69.7 37.0L69.5 36.0L69.6 13.0L70.1 12.0L71.0 11.3L72.0 11.0L74.0 11.0L75.0 11.4L76.2 13.0L76.3 32.0L77.0 33.0L86.0 32.9L88.0 33.3L89.0 34.0L89.7 36.0L89.0 37.7L88.0 38.4ZM299.0 39.1L296.0 39.0L293.0 38.1L290.9 36.0L289.8 32.0L289.7 23.0L289.0 22.4L287.0 22.2L286.0 20.8L286.0 19.0L287.0 17.8L289.0 17.5L289.6 17.0L290.0 13.4L291.0 12.2L292.0 11.8L294.9 12.0L296.0 12.8L296.4 14.0L296.6 17.0L297.0 17.4L302.0 17.9L302.7 19.0L302.7 21.0L302.0 22.1L297.0 22.4L296.4 23.0L296.5 32.0L297.1 33.0L298.0 33.6L299.0 33.9L301.0 33.5L302.0 33.7L303.1 35.0L303.4 36.0L303.3 37.0L302.0 38.2L299.0 39.1ZM100.0 39.0L98.0 38.9L95.0 38.0L92.8 36.0L91.8 34.0L91.4 32.0L91.4 29.0L91.6 19.0L93.0 17.7L95.0 17.5L96.0 17.8L97.4 19.0L97.7 31.0L99.0 33.2L101.0 34.2L102.0 34.2L104.0 33.6L105.5 32.0L105.9 31.0L105.9 20.0L106.1 19.0L107.0 17.8L108.0 17.5L110.0 17.4L111.0 17.7L112.2 19.0L112.3 20.0L112.0 37.3L111.0 38.5L109.0 38.6L107.0 38.3L106.0 36.9L103.0 38.4L100.0 39.0ZM147.0 38.5L146.0 38.8L144.0 38.7L142.8 38.0L142.5 37.0L142.4 20.0L142.6 19.0L143.0 18.4L144.0 17.7L145.0 17.5L147.0 17.6L148.2 19.0L148.4 20.0L148.4 37.0L147.0 38.5ZM165.0 39.1L161.0 39.0L158.0 38.1L156.0 37.0L153.8 35.0L152.6 33.0L151.9 31.0L151.7 26.0L152.7 23.0L155.3 20.0L157.0 18.8L159.0 17.9L163.0 17.4L167.0 17.8L169.5 19.0L171.0 20.1L171.6 21.0L171.6 22.0L171.0 22.9L170.0 23.8L169.0 24.3L168.0 24.0L166.0 22.5L164.0 22.2L162.0 22.3L161.0 22.6L160.0 23.2L158.4 25.0L157.9 26.0L157.5 28.0L158.0 30.0L159.0 31.7L161.0 33.4L163.0 33.8L165.0 33.8L169.0 32.2L170.0 32.7L171.4 34.0L171.7 35.0L171.5 36.0L170.0 37.4L169.0 38.1L165.0 39.1ZM183.0 39.1L181.0 39.0L178.0 38.3L176.0 37.1L174.9 36.0L174.0 34.0L173.9 31.0L175.0 28.8L176.0 27.7L178.0 26.5L182.0 26.0L187.0 26.4L188.0 26.0L188.4 25.0L188.1 24.0L187.0 22.8L186.0 22.2L184.0 22.0L182.0 22.2L179.0 23.7L178.0 23.9L176.0 22.9L175.4 22.0L175.2 21.0L175.9 20.0L177.1 19.0L180.0 17.7L185.0 17.2L189.0 17.7L191.0 18.6L192.0 19.4L193.4 21.0L194.4 23.0L194.7 26.0L194.6 37.0L194.1 38.0L193.0 38.6L190.0 38.5L189.0 37.5L188.0 37.2L186.0 38.4L183.0 39.1ZM231.0 38.3L228.0 38.5L226.9 38.0L226.3 37.0L226.0 25.0L225.7 24.0L225.0 23.1L224.0 22.3L223.0 22.1L221.0 22.3L220.0 22.9L218.5 25.0L218.4 36.0L218.3 37.0L217.8 38.0L216.0 38.9L214.0 38.6L212.9 38.0L212.4 36.0L212.5 25.0L211.9 24.0L210.0 22.4L208.0 22.2L207.0 22.4L206.0 22.9L204.6 25.0L204.5 37.0L203.8 38.0L203.0 38.5L202.0 38.8L200.0 38.5L199.3 38.0L198.7 37.0L198.6 19.0L200.0 17.7L202.0 17.5L203.0 17.7L205.0 19.4L207.0 17.9L208.0 17.5L211.0 17.3L214.0 17.8L217.0 19.8L220.1 18.0L222.0 17.5L226.0 17.4L228.0 17.8L229.0 18.4L231.0 20.5L232.3 24.0L232.5 29.0L232.2 36.0L232.0 37.3L231.0 38.3ZM249.0 39.1L246.0 39.0L243.0 38.4L240.0 37.0L237.8 35.0L235.6 31.0L235.3 27.0L235.7 25.0L236.5 23.0L239.0 19.9L241.0 18.5L243.0 17.7L248.0 17.2L252.0 17.9L255.0 19.9L257.2 23.0L258.1 27.0L258.0 28.0L257.0 29.3L256.0 29.6L243.0 29.7L242.0 30.3L241.8 31.0L243.0 32.6L244.0 33.5L246.0 34.3L250.0 34.2L254.0 32.7L255.0 32.9L256.2 34.0L256.6 35.0L256.5 36.0L255.4 37.0L253.0 38.3L249.0 39.1ZM282.0 38.3L281.0 38.7L279.0 38.7L278.0 38.5L277.0 37.3L276.8 36.0L276.6 25.0L275.0 23.0L274.0 22.4L273.0 22.2L271.0 22.3L270.0 22.7L268.6 24.0L267.6 26.0L267.7 36.0L267.1 38.0L265.0 39.0L263.0 38.7L262.0 38.1L261.4 37.0L261.3 36.0L261.4 20.0L261.5 19.0L262.0 18.2L263.0 17.6L266.0 17.7L268.0 19.5L271.0 17.7L276.0 17.4L278.5 18.0L280.0 18.8L281.0 19.8L282.0 21.2L283.0 23.8L283.3 26.0L283.1 37.0L282.0 38.3ZM319.0 39.0L316.9 39.0L313.0 38.3L310.1 37.0L307.8 35.0L306.5 33.0L305.8 31.0L305.7 26.0L306.7 23.0L309.0 19.9L311.0 18.5L313.0 17.7L316.0 17.3L319.0 17.3L321.0 17.7L323.0 18.4L325.0 19.7L326.3 21.0L327.5 23.0L328.3 25.0L328.4 28.0L328.0 28.7L327.0 29.5L313.0 30.0L312.5 31.0L313.0 31.8L314.0 33.0L316.0 34.1L318.0 34.4L320.0 34.2L324.0 32.5L325.0 32.5L325.6 33.0L327.0 34.6L327.2 35.0L326.7 36.0L325.0 37.4L323.0 38.3L319.0 39.0ZM251.9 25.0L251.5 24.0L250.0 22.6L248.0 21.6L247.0 21.5L246.0 21.6L244.0 22.5L242.5 24.0L242.2 25.0L243.0 25.9L247.0 26.0L251.0 25.9L251.9 25.0ZM322.3 25.0L320.9 23.0L319.0 21.6L318.0 21.4L316.0 21.5L314.0 22.5L312.6 24.0L312.3 25.0L313.0 25.9L321.0 25.9L322.0 25.5L322.3 25.0ZM129.6 33.0L131.4 31.0L132.1 29.0L132.0 27.0L131.4 25.0L130.0 23.4L129.0 22.7L127.0 22.3L125.0 22.6L122.9 24.0L121.6 26.0L121.4 28.0L121.6 30.0L122.7 32.0L124.0 33.1L125.0 33.6L128.0 33.8L129.6 33.0ZM187.2 34.0L188.5 32.0L188.7 31.0L188.4 30.0L188.0 29.6L187.0 29.3L183.0 29.4L182.0 29.6L180.5 31.0L180.2 32.0L180.3 33.0L181.0 34.0L182.0 34.6L185.0 34.8L186.0 34.7L187.2 34.0Z"/></svg></a>
        <div className="quick-controls launch-utilities" role="group" aria-label={tx(['Atalhos de navegação','Navigation shortcuts','Atajos de navegación'])}>
          <button className="quick-search" type="button" aria-label={t.search} onClick={()=>navigate(overlayHash('#busca',window.location.hash))}><PortalIcon name="search"/><span>{tx(['Buscar','Search','Buscar'])}</span></button>
          <button className="tab site-settings-entry" type="button" aria-label={tx(['Configurações do site','Site settings','Configuración del sitio'])} aria-haspopup="dialog" aria-controls="portal-settings" onClick={e=>openSettings(e.currentTarget)}><PortalIcon name="settings"/><span className="settings-label-full">{tx(['Configurações do site','Site settings','Configuración del sitio'])}</span><span className="settings-label-short" aria-hidden="true">{tx(['Ajustes','Settings','Ajustes'])}</span></button>
          <button className="tab launch-install-entry" type="button" aria-controls="portal-app-settings" aria-haspopup="dialog" aria-label={installedApp?appMenuLabel:tx(["Instalar app","Install app","Instalar app"])} onClick={e=>{appOpener.current=e.currentTarget;appRef.current?.showModal();}}><PortalIcon name="device"/><span>{installedApp?appMenuLabel:tx(["Instalar app","Install app","Instalar app"])}</span></button>
        </div>
        <div className="launch-destinations">
          {([
            ['inicio','home',['Início','Home','Inicio'],['Início','Home','Inicio']],
            ['aprender','book',['Aprender','Learn','Aprender'],['Aprender','Learn','Aprender']],
            ['crianca','play',['Brincar juntos','Play together','Jugar juntos'],['Brincar','Play','Jugar']],
            ['familia','heart',['Vida em família','Family life','Vida en familia'],['Família','Family','Familia']],
            ['sobre','people',['Nossa equipe','Our team','Nuestro equipo'],['Equipe','Team','Equipo']],
          ] as const).map(([tab,icon,full,short])=><a key={tab} href={`#${tab}`} className="tab" aria-label={tx(full)} aria-current={visibleTab===tab?'page':undefined} onClick={e=>{if(e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;e.preventDefault();navigateTab(tab);}}><span className="e" aria-hidden="true"><PortalIcon name={icon}/></span><span className="launch-tab-full" aria-hidden="true">{tx(full)}</span><span className="launch-tab-short" aria-hidden="true">{tx(short)}</span></a>)}
        </div>
      </div></nav>
      {installedApp&&(pwaUpdate==='checking'||pwaUpdate==='downloading')&&<div className="pwa-global-progress" role="status"><span>{tx(['Atualizando seu aplicativo…','Updating your app…','Actualizando tu aplicación…'])}</span><progress aria-label={tx(['Atualização do aplicativo','App update','Actualización de la aplicación'])}/></div>}
      <main className={`wrap ${activeTab==='inicio'?'lud-home-main':activeTab==='admin'?'lud-inner-main lud-admin-main':'lud-inner-main'}`} data-large-text={activeTab==='inicio'?fontSize>=20:fontSize>=24} id="portal-main" tabIndex={-1} ref={mainRef}>
        {activeTab!=='inicio' && activeTab!=='admin' && <div className="widget preview-notice" style={{marginTop:12,padding:12}}>{t.preview}</div>}
        {activeTab!=='inicio' && activeTab!=='admin' && t.translationNotice && <p className="widget">{t.translationNotice}</p>}
        {activeTab!=='inicio' && <nav className="breadcrumbs" aria-label={tx(['Caminho de navegação','Breadcrumb','Ruta de navegación'])}><ol><li><a href="#inicio" onClick={e=>{e.preventDefault();navigateTab('inicio');}}>{t.home}</a></li><li>{activePageId||activeTool||activeFamSec||activeTab==='paginas' ? <a href={`#${visibleTab}`} onClick={e=>{e.preventDefault();navigateTab(visibleTab);}}>{tabLabels[visibleTab]}</a> : <span aria-current="page">{tabLabels[visibleTab]}</span>}</li>{activeTab==='paginas'&&!activePageId&&<li aria-current="page">{t.pages}</li>}{activePageId&&<li aria-current="page">{tx(pageNames[activePageId])}</li>}{activeTool&&<li aria-current="page">{toolText[activeTool]?tx(toolText[activeTool].title):activeTool}</li>}{activeFamSec&&<li aria-current="page">{familyText[activeFamSec]?tx(familyText[activeFamSec].title):activeFamSec}</li>}</ol></nav>}
        <div className={visibleTab==='aprender'&&activeTab!=='aprender'?'learning-layout':undefined}>
        {visibleTab==='aprender' && activeTab!=='aprender' && <nav className="learning-sidebar" lang={locale} aria-label={tx(['Menu de aprendizagem','Learning menu','Menú de aprendizaje'])}>
          <h2>{tx(['Seu espaço de aprendizagem','Your learning space','Tu espacio de aprendizaje'])}</h2>
          {([['materials','#aprender','book', ['Materiais','Resources','Materiales']],['favorites','#aprender/favoritos','star',['Favoritos','Favorites','Favoritos']],['guidance','#paginas','compass',['Orientações','Guidance','Orientaciones']],['catalog','#paginas/biblioteca-digital','search',['Catálogo','Catalog','Catálogo']],['videos','#paginas/biblioteca-digital/videos','video',['Videoteca','Video library','Videoteca']]] as const).map(([key,hash,icon,label])=><a key={key} href={hash} aria-current={learningSection===key?'page':undefined} onClick={e=>{if(e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;e.preventDefault();navigate(hash);}}><span className="learning-nav-icon" aria-hidden="true"><PortalIcon name={icon}/></span><span>{tx(label)}</span>{key==='favorites'&&<span className="favorite-count" aria-hidden="true">{favorites.length}</span>}</a>)}
          <p>{tx(['Explore materiais, temas e orientações para a família.','Explore materials, topics and guidance for families.','Explora materiales, temas y orientaciones para las familias.'])}</p>
        </nav>}
        <div className={visibleTab==='aprender'?'learning-content':undefined}>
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
            pdfId={route.pdfId}
            libraryView={route.libraryView}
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
            query={apQuery}
            onQueryChange={setApQuery}
            onOpenPdf={id=>handleOpenRoute(`pdf:${id}`)}
            onChangeTema={setApTema}
            onOpenRoute={handleOpenRoute}
            remoteArtigos={remoteArtigos}
            remoteEstudos={remoteEstudos}
            remoteCartilhas={remoteCartilhas}
            remoteVideos={remoteVideos}
            readIds={readIds}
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

        {activeTab === 'admin' && <AdminPreview/>}
        </div>
        </div>
        </div>
      </main>

      <footer>
        <div className="wrap">
          <div>
            <h3><img className="footer-ludi-face" src={`${import.meta.env.BASE_URL}${import.meta.env.DEV ? "ludi-face.webp" : "pwa-icon-192.png"}`} width={44} height={44} alt="" decoding="async"/> {t.footerTitle}</h3>
            <p>
              {t.footerDescription}
            </p>
            <p className="peq" data-ludi-cache-verified="20261212-b"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{verticalAlign:'text-bottom',marginInlineEnd:6}} aria-hidden="true"><path d="M20 7v5h-5M4 17v-5h5"/><path d="M6 8a7 7 0 0 1 11-2l3 4M4 14l3 4a7 7 0 0 0 11-2"/></svg>{tx(['Atualização do site','Site update','Actualización del sitio'])}</p>
            <div className="btns" style={{ marginTop: 12 }}>
              <a href="#sobre" className="btn light sm" onClick={e=>{if(e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;e.preventDefault();navigateTab('sobre');}}>{t.about}</a>
              <button
                type="button"
                className="btn light sm"
                onClick={() => navigateTab('admin')}
              >
                <PortalIcon name="lock"/> {t.admin}
              </button>

            </div>
          </div>

          <div>
            <h3>{t.support}</h3>
            <p>
              <PortalIcon name="pin"/> {config?.local || t.locations}
            </p>
            <p><PortalIcon name="clock"/> {config?.horario || t.hours}</p>
            {config?.whatsapp ? <p><PortalIcon name="chat"/> WhatsApp: {config.whatsapp}</p> : null}
            <p><PortalIcon name="instagram"/> <a href="https://www.instagram.com/ludiicamente/" target="_blank" rel="noopener noreferrer">{tx(['Instagram oficial','Official Instagram','Instagram oficial'])}: @ludiicamente</a></p>
          </div>

          <p className="peq">
            {t.disclaimer}
          </p>
          <button className="back-to-top btn ghost" type="button" onClick={()=>{window.scrollTo({top:0,behavior:'auto'});(navRef.current?.querySelector<HTMLElement>('[aria-current=page]')||navRef.current?.querySelector<HTMLElement>('.lud-brand'))?.focus({preventScroll:true});}}><PortalIcon name="top"/>{tx(['Voltar ao topo','Back to top','Volver arriba'])}</button>
        </div>
      </footer>

      {SHOW_AI_PREVIEW&&<button type="button" className="ia-fab" aria-haspopup="dialog" title={tx(['Converse com a Ludi (em preparação)','Chat with Ludi (coming soon)','Conversa con Ludi (en preparación)'])} onClick={()=>{setAiOpen(true);aiDialogRef.current?.showModal();}} aria-label={tx(['Converse com a Ludi (em preparação)','Chat with Ludi (coming soon)','Conversa con Ludi (en preparación)'])}>
        <span aria-hidden="true"><PortalIcon name="chat"/></span><span aria-hidden="true">{tx(['Converse com a Ludi','Chat with Ludi','Conversa con Ludi'])}</span>
      </button>}
      <dialog id="portal-app-settings" ref={appRef} className="preferences-dialog app-preferences-dialog" {...appBackdrop} aria-labelledby="app-settings-title" onClose={()=>{const opener=appOpener.current;appOpener.current=null;if(opener?.isConnected)opener.focus({preventScroll:true});}}>
        <div className="preferences-heading"><h2 id="app-settings-title"><PortalIcon name="device"/>{appMenuLabel}</h2><button type="button" autoFocus className="settings-close" aria-label={tx(['Fechar menu do aplicativo','Close app menu','Cerrar menú de aplicación'])} onClick={()=>appRef.current?.close()}><PortalIcon name="close"/></button></div>
        <PwaInstallPanel locale={locale} onNavigate={()=>{appOpener.current=null;settingsOpener.current=null;appRef.current?.close();settingsRef.current?.close();requestAnimationFrame(()=>mainRef.current?.focus({preventScroll:true}));}}/>
      </dialog>
      <dialog id="portal-settings" ref={settingsRef} className="preferences-dialog" {...settingsBackdrop} aria-labelledby="settings-title" onClose={()=>{const opener=settingsOpener.current;settingsOpener.current=null;if(opener?.isConnected&&!opener.closest('[inert]'))opener.focus({preventScroll:true});}}>
        <div className="preferences-heading"><h2 id="settings-title"><PortalIcon name="settings"/>{tx(['Configurações do site','Site settings','Configuración del sitio'])}</h2><button type="button" autoFocus className="settings-close" aria-label={tx(['Fechar configurações','Close settings','Cerrar configuración'])} title={tx(['Fechar configurações','Close settings','Cerrar configuración'])} onClick={()=>settingsRef.current?.close()}><PortalIcon name="close"/></button></div>
        <button className="btn ghost pwa-menu-entry" type="button" aria-controls="portal-app-settings" aria-haspopup="dialog" onClick={e=>{appOpener.current=e.currentTarget;appRef.current?.showModal();}}><PortalIcon name="device"/>{appMenuLabel}</button>
        <p className="preferences-note">{tx(['Personalize o portal. Suas escolhas ficam salvas neste dispositivo.','Customize the portal. Your choices are saved on this device.','Personaliza el portal. Tus preferencias se guardan en este dispositivo.'])}</p>
        <div className="settings-grid">
          <h3 className="settings-group-title">{tx(['Leitura e aparência','Reading and appearance','Lectura y apariencia'])}</h3>
          <div><label><PortalIcon name="book"/>{tx(['Tamanho do texto','Text size','Tamaño del texto'])}</label>
          <div className="quick-font" role="group" aria-label={tx(['Tamanho do texto','Text size','Tamaño del texto'])}>
            <button type="button" aria-label={t.decrease} title={t.decrease} disabled={fontSize<=14} onClick={()=>setFontSize(f=>Math.max(14,f-1))}>A−</button>
            <output className="header-font-value" aria-live="polite" aria-label={tx(['Tamanho do texto','Text size','Tamaño del texto'])}>{Math.round(fontSize/16*100)}%</output>
            <button type="button" aria-label={t.increase} title={t.increase} disabled={fontSize>=32} onClick={()=>setFontSize(f=>Math.min(32,f+1))}>A+</button>
          </div>
          </div>
          <div className="transparency-setting"><label htmlFor="portal-brightness"><PortalIcon name="sun"/>{tx(['Brilho do fundo decorativo','Decorative background brightness','Brillo del fondo decorativo'])}</label><output htmlFor="portal-brightness">{brightness}%</output><input id="portal-brightness" type="range" min={50} max={100} step={5} value={brightness} disabled={contrast||readingMode} onChange={e=>setBrightness(Number(e.target.value))}/><p className="preferences-note">{tx(['Ajusta somente o fundo decorativo, sem escurecer textos ou mudar o brilho físico da tela.','Adjusts only the decorative background, not text or physical screen brightness.','Ajusta solo el fondo decorativo, no el texto ni el brillo físico de la pantalla.'])}</p></div>
          <div><label htmlFor="portal-theme"><PortalIcon name="moon"/>{tx(['Tema','Theme','Tema'])}</label><select id="portal-theme" value={theme} onChange={event=>setTheme(parseTheme(event.target.value))}><option value="system">{t.system}</option><option value="light">{t.light}</option><option value="dark">{t.dark}</option></select></div>
          <div className="transparency-setting"><label htmlFor="portal-transparency">{tx(['Transparência das superfícies','Surface transparency','Transparencia de las superficies'])}</label><output htmlFor="portal-transparency" className="transparency-value">{transparency}%</output><input type="range" id="portal-transparency" min={0} max={100} step={5} value={transparency} onChange={e=>setTransparency(parseTransparency(e.target.value))} disabled={contrast||readingMode} aria-describedby="transparency-help"/><div className="transparency-ends"><span>{tx(['Mais sólidos','More solid','Más sólidos'])}</span><span>{tx(['Mais fundo','More backdrop','Más fondo'])}</span></div><p id="transparency-help" className="preferences-note">{tx(['Ajusta o fundo decorativo e a transparência das seções e superfícies, sem alterar os textos. Alto contraste e modo leitura usam superfícies sólidas.','Adjusts decorative background and surface transparency without fading text. High contrast and reading mode use solid surfaces.','Ajusta el fondo decorativo y la transparencia de las superficies sin atenuar el texto. El alto contraste y el modo lectura usan superficies sólidas.'])}</p></div>
          <h3 className="settings-group-title">{tx(['Idioma e som','Language and sound','Idioma y sonido'])}</h3>
          <div><label htmlFor="portal-language"><PortalIcon name="language"/>{t.language}</label><select id="portal-language" value={locale} onChange={event=>setLocale(parseLocale(event.target.value))}><option value="pt-BR" lang="pt-BR">Português (Brasil)</option><option value="en" lang="en">English</option><option value="es" lang="es">Español</option></select></div>
          <div className="transparency-setting"><label htmlFor="portal-volume"><PortalIcon name="voice"/>{tx(['Volume padrão dos recursos','Default resource volume','Volumen predeterminado'])}</label><output htmlFor="portal-volume">{volume}%</output><input type="range" id="portal-volume" min={0} max={100} step={5} value={volume} onChange={e=>setVolume(parseVolume(e.target.value))}/></div>
          <div><label htmlFor="portal-voice"><PortalIcon name="voice"/>{tx(['Voz da prancha (PT)','Board voice (PT)','Voz del tablero (PT)'])}</label><select id="portal-voice" value={preferredVoice.startsWith('device:')?'device':preferredVoice} onChange={e=>{const v=parseBoardVoice(e.target.value);savePreference(BOARD_VOICE_KEY,v);setPreferredVoice(v);window.dispatchEvent(new Event('ludicamente-voice'));}}><option value="feminina">{tx(['Feminina','Female','Femenina'])}</option><option value="masculina">{tx(['Masculina','Male','Masculina'])}</option><option value="device">{tx(['Voz do dispositivo','Device voice','Voz del dispositivo'])}</option></select><p className="preferences-note">{tx(['As vozes do dispositivo dependem do navegador e do idioma.','Device voices depend on the browser and language.','Las voces del dispositivo dependen del navegador y del idioma.'])}</p><button type="button" className="btn ghost sm" onClick={()=>{settingsOpener.current=null;settingsRef.current?.close();navigate('#crianca/prancha');requestAnimationFrame(()=>mainRef.current?.focus({preventScroll:true}));}}>{tx(['Mais vozes na prancha','More voices on the board','Más voces en el tablero'])}</button></div>
          <div className="settings-toggles"><h3>{tx(['Acessibilidade','Accessibility','Accesibilidad'])}</h3>
            <label><PortalIcon name="contrast"/><span>{tx(['Contraste alto','High contrast','Alto contraste'])}</span><input type="checkbox" checked={contrast} onChange={e=>setContrast(e.target.checked)}/></label>
            <label><PortalIcon name="motion"/><span>{tx(['Reduzir movimentos','Reduce motion','Reducir movimiento'])}</span><input type="checkbox" checked={reduceMotion} onChange={e=>setReduceMotion(e.target.checked)}/></label><p className="preferences-note">{tx(['Desativa animações, transições e rolagem animada.','Disables animations, transitions and animated scrolling.','Desactiva animaciones, transiciones y desplazamiento animado.'])}</p>
            <label><PortalIcon name="book"/><span>{tx(['Modo leitura','Reading mode','Modo lectura'])}</span><input type="checkbox" checked={readingMode} onChange={e=>setReadingMode(e.target.checked)}/></label><p className="preferences-note">{tx(['Simplifica a página inicial e os materiais de leitura, sem remover conteúdos.','Simplifies the home and reading materials without removing content.','Simplifica el inicio y los materiales de lectura sin quitar contenido.'])}</p>
          </div>
          <div><button type="button" className="btn ghost" aria-pressed={fullScreen} disabled={!fullScreen&&!document.fullscreenEnabled} onClick={()=>{const action=document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen();action.then(()=>settingsRef.current?.close()).catch(()=>showToast(tx(['Tela cheia indisponível neste navegador.','Full screen unavailable in this browser.','Pantalla completa no disponible en este navegador.'])));}}>{fullScreen?tx(['Sair da tela cheia','Exit full screen','Salir de pantalla completa']):tx(['Tela cheia do portal','Full screen portal','Portal a pantalla completa'])}</button><p className="preferences-note">{tx(['Pressione Esc para sair. Disponibilidade depende do navegador.','Press Esc to exit. Availability depends on the browser.','Pulsa Esc para salir. Depende del navegador.'])}</p></div>
          <div><button type="button" className="btn ghost" onClick={()=>{setFontSize(16);setTheme('system');setContrast(false);setReduceMotion(false);setReadingMode(false);setTransparency(DEFAULT_TRANSPARENCY);setBrightness(100);}}><PortalIcon name="reset"/>{tx(['Restaurar aparência padrão','Reset appearance','Restablecer apariencia'])}</button></div>
        </div>
      </dialog>
      {SHOW_AI_PREVIEW&&<dialog ref={aiDialogRef} onClose={()=>setAiOpen(false)} className="ai-preview-dialog" {...aiBackdrop} aria-labelledby="ai-preview-title">
        <div className="chat-preview-heading"><h2 id="ai-preview-title"><PortalIcon name="chat"/> {tx(['Converse com a Ludi','Chat with Ludi','Conversa con Ludi'])}</h2><button type="button" autoFocus className="btn ghost chat-close" aria-label={tx(['Fechar','Close','Cerrar'])} onClick={()=>aiDialogRef.current?.close()}><PortalIcon name="close"/></button></div>
        <LocalLudiGuide catalog={catalog} locale={locale} onSelect={route=>{aiDialogRef.current?.close();handleOpenRoute(route);}}/>
        {aiOpen&&<LudiOnline locale={locale} catalog={catalog} onSelect={route=>{aiDialogRef.current?.close();handleOpenRoute(route);}}/>}
      </dialog>}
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
      />
      </div>

      {toastMsg ? (
        <div className="toast" lang={locale} role="status" aria-live="polite">
          <IconText text={toastMsg}/>
        </div>
      ) : null}
      </PortalPreferences.Provider>
    </ErrorBoundary>
  );
}
