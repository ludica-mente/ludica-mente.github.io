import { PortalIcon, SectionIcon } from './PortalIcon';
import {controlText} from "../utils/controlLocale";
import React from 'react';
import { guidanceTopics, pageNames, pageOwner, ownedPages } from '../utils/guidance';
import { useText, usePortal } from './PortalPreferences';
import { messages } from '../utils/locale';
import { PLATFORM_PAGES, PortalPageId } from '../data/pagesData';
import {
  AgendamentoRecord,
  IndicadorAlcanceRecord,
  MaterialFamiliaRecord,
  RedeApoioRecord,
  RemoteArtigo,
  RemoteCartilha,
  RemoteEstudo,
  RemoteEvento,
  RemoteVideo,
  SiteConfigData,
  SugestaoRecord,
} from '../services/preview';
import { KnowledgeDoc } from '../utils/knowledgeSearch';
import { PREVIEW_MESSAGE } from '../services/preview';
import { LibrarySupportPages } from './pages/LibrarySupportPages';
import { ThematicPages } from './pages/ThematicPages';

interface PortalPagesHubProps {
  activePageId: PortalPageId | null;
  pdfId?: string;
  libraryView?: 'materials'|'videos';
  onSelectPage: (pageId: PortalPageId | null) => void;
  user: null;
  isAdmin: boolean;
  config: SiteConfigData | null;
  remoteArtigos: RemoteArtigo[];
  remoteEstudos: RemoteEstudo[];
  remoteCartilhas: RemoteCartilha[];
  remoteVideos: RemoteVideo[];
  eventos: RemoteEvento[];
  agendamentos: AgendamentoRecord[];
  sugestoes: SugestaoRecord[];
  catalog: KnowledgeDoc[];
  familyMaterials: MaterialFamiliaRecord[];
  indicadoresAlcance: IndicadorAlcanceRecord[];
  remoteRedeApoio: RedeApoioRecord[];
  readIds: string[];
  onOpenRoute: (route: string) => void;
  onOpenAiChat: (prompt?: string) => void;
  onToast: (msg: string) => void;
  onRecordInteraction: (pageId: PortalPageId) => void;
}

export const PortalPagesHub: React.FC<PortalPagesHubProps> = ({
  activePageId,
  pdfId,
  libraryView,
  onSelectPage,
  user,
  isAdmin,
  config,
  remoteArtigos,
  remoteEstudos,
  remoteCartilhas,
  remoteVideos,
  eventos,
  agendamentos,
  sugestoes,
  catalog,
  familyMaterials,
  indicadoresAlcance,
  remoteRedeApoio,
  readIds,
  onOpenRoute,
  onOpenAiChat,
  onToast,
  onRecordInteraction,
}) => {
  const t=useText(); const {locale}=usePortal(); const shell=messages[locale];
  if (!activePageId) return <section className="page guidance" lang={locale} aria-label={shell.pages}>
    <div className="banner" style={{background:'var(--lav-l)'}}><span className="big" aria-hidden="true"><PortalIcon name="compass"/></span><div><h1>{t(['O que vamos entender hoje?','What shall we understand today?','¿Qué vamos a entender hoy?'])}</h1><p>{t(['Encontre orientações para cada etapa do desenvolvimento.','Find guidance for every stage of development.','Encuentra orientaciones para cada etapa del desarrollo.'])}</p></div></div>
    <div className="guidance-grid">{guidanceTopics.map(topic=><article className="card guidance-card" key={topic.id} style={{background:`var(--${topic.color}-l)`}}><span className="ico" aria-hidden="true"><SectionIcon symbol={topic.icon}/></span><h2>{t(topic.title)}</h2><p>{t(topic.desc)}</p><div className="btns">{topic.links.map(link=><button type="button" className="btn ghost sm" key={link.route} onClick={()=>onOpenRoute(link.route)} aria-label={`${t(topic.title)}: ${t(link.label)}`}>{t(link.label)} →</button>)}</div></article>)}</div>
  </section>;

  const currentPage = PLATFORM_PAGES.find((p) => p.id === activePageId) || PLATFORM_PAGES[0];
  const isThematic = currentPage.grupo === 'eixos';
  const isLibrarySupport = currentPage.grupo === 'acervo';

  return (
    <section className="page" aria-label={t(pageNames[currentPage.id])}>
      <div className="voltar-bar">
        <button type="button" className="btn sm" onClick={() => pageOwner(currentPage.id) === 'paginas' ? onSelectPage(null) : onOpenRoute(`tab:${pageOwner(currentPage.id)}`)}>
          {t(["← Voltar à seção","← Back to section","← Volver a la sección"])}
        </button>
        <div className="meta-inline" style={{ marginTop: 0, paddingTop: 0 }}>
          <span><SectionIcon symbol={currentPage.e}/> <span lang={locale}>{t(pageNames[currentPage.id])}</span></span>
          <span aria-hidden="true">·</span>
          <span>{currentPage.subtitulo}</span>
        </div>
      </div>

      {/* Navegação rápida entre as 15 páginas */}
      <div className="pages-nav" aria-label={t(["Atalhos da seção","Section shortcuts","Atajos de la sección"])}>
        {ownedPages(pageOwner(currentPage.id)).map((pg) => (
          <button
            key={pg.id}
            type="button"
            className="chip"
            aria-pressed={pg.id === currentPage.id}
            onClick={() => onSelectPage(pg.id)}
          >
            <SectionIcon symbol={pg.e}/> {t(pageNames[pg.id])}
          </button>
        ))}
      </div>

      {currentPage.id !== 'area-administrativa' ? (
        <div
          className="banner"
          style={{
            background: `linear-gradient(135deg, var(--${currentPage.cor}-l), var(--card))`,
            marginBottom: 18,
          }}
        >
          <div className="big"><SectionIcon symbol={currentPage.e}/></div>
          <div>
            <h1 lang={locale}>{t(pageNames[currentPage.id])}</h1>
            <p>{currentPage.subtitulo} — {currentPage.resumo}</p>
          </div>
        </div>
      ) : null}

      {isThematic ? (
        <ThematicPages
          pageId={currentPage.id}
          onOpenRoute={onOpenRoute}
          onOpenAiChat={onOpenAiChat}
          onToast={onToast}
          onRecordInteraction={onRecordInteraction}
        />
      ) : isLibrarySupport ? (
        <LibrarySupportPages
          pageId={currentPage.id}
          pdfId={pdfId}
          libraryView={libraryView}
          remoteArtigos={remoteArtigos}
          remoteEstudos={remoteEstudos}
          remoteCartilhas={remoteCartilhas}
          remoteVideos={remoteVideos}
          eventos={eventos}
          remoteRedeApoio={remoteRedeApoio}
          onOpenRoute={onOpenRoute}
          onOpenAiChat={onOpenAiChat}
          onToast={onToast}
          onRecordInteraction={onRecordInteraction}
        />
      ) : (
        <div className="widget" role="status"><h3><span lang={locale}>{t(["Em preparação","In preparation","En preparación"])}</span></h3><p lang={locale}>{controlText(locale,PREVIEW_MESSAGE)}</p></div>
      )}
    </section>
  );
};
