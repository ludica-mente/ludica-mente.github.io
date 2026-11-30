import React, { useEffect, useMemo, useState } from 'react';
import {
  AREAS,
  ARTIGOS,
  BRINCADEIRAS,
  ESTUDOS_BASE,
  FERRAMENTAS,
  SECOES_FAM,
} from '../data/portalData';
import { localNews, LocalNewsKind } from '../data/novidades';
import { PortalPageId } from '../data/pagesData';
import {
  RemoteArtigo,
  RemoteCartilha,
  RemoteEstudo,
  RemoteEvento,
  RemoteVideo,
  SiteConfigData,
} from '../services/preview';
import { BrotinhoMascot } from './BrotinhoMascot';
import { resolveReading } from '../utils/readingMaterial';
import { useText,usePortal } from './PortalPreferences';
import { toolText } from '../utils/interfaceText';
import { ReadingActions } from './ReadingActions';
import { LUD_HERO, LUD_SCENE } from '../data/ludArt';
import { IconText, PortalIcon, SectionIcon } from './PortalIcon';

const FALAS_MASCOTE = [
  ['Oi, eu sou a Ludi! Toque em mim para descobrir novas dicas.','Hi, I’m Ludi! Tap me to discover new tips!','¡Hola, soy Ludi! ¡Tócame para descubrir nuevos consejos!'],
  ['Vamos conhecer os materiais educativos?','Shall we discover the learning materials?','¿Conocemos los materiales educativos?'],
  ['Cada criança tem seu tempo de crescer.','Every child grows at their own pace.','Cada niño crece a su propio ritmo.'],
  ['Brincar juntos também é aprender.','Playing together is learning, too.','Jugar juntos también es aprender.'],
  ['Vamos respirar devagar?','Shall we breathe slowly?','¿Respiramos despacio?'],
] as const;

const MESES = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];

interface HomePageProps {
  config: SiteConfigData | null;
  remoteArtigos: RemoteArtigo[];
  remoteEstudos: RemoteEstudo[];
  remoteCartilhas: RemoteCartilha[];
  remoteVideos: RemoteVideo[];
  eventos: RemoteEvento[];
  readIds: string[];
  onNavigateTab: (tab: 'inicio' | 'paginas' | 'aprender' | 'crianca' | 'familia' | 'sobre' | 'admin') => void;
  onOpenPage: (pageId: PortalPageId) => void;
  onOpenTool: (toolId: string) => void;
  onOpenFamSec: (secId: string) => void;
  onOpenModalItem: (kind: 'artigo' | 'estudo' | 'cartilha' | 'artigo-remoto' | 'estudo-remoto' | 'cartilha-remota', id: string) => void;
  onOpenAiChat: (initialPrompt?: string) => void;
  onOpenSearch: () => void;
  previewNotice: string;
  translationNotice: string;
}

export const HomePage: React.FC<HomePageProps> = ({
  config,
  remoteArtigos,
  remoteEstudos,
  remoteCartilhas,
  remoteVideos,
  eventos,
  readIds,
  onNavigateTab,
  onOpenPage,
  onOpenTool,
  onOpenFamSec,
  onOpenModalItem,
  onOpenAiChat,
  onOpenSearch,
  previewNotice,
  translationNotice,
}) => {
  const tx=useText();const {locale,readingMode}=usePortal();
  const [falaIdx, setFalaIdx] = useState(0);
  useEffect(()=>{const reset=(event:PageTransitionEvent)=>{if(event.persisted)setFalaIdx(0);};window.addEventListener('pageshow',reset);return()=>window.removeEventListener('pageshow',reset);},[]);
  const goToSection=(id:string)=>{const heading=document.getElementById(id);if(!heading)return;heading.focus({preventScroll:true});heading.scrollIntoView({block:'start',behavior:document.documentElement.dataset.reduceMotion==='true'||window.matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});};
  const [conviteIdx, setConviteIdx] = useState(() => new Date().getDate() % BRINCADEIRAS.length);

  const semanaIndex = useMemo(() => {
    const w = Math.floor((Date.now() - Date.UTC(2026, 0, 5)) / (7 * 864e5));
    return ((w % ARTIGOS.length) + ARTIGOS.length) % ARTIGOS.length;
  }, []);

  const artigoSemana = ARTIGOS[semanaIndex];
  const convite = BRINCADEIRAS[conviteIdx];

  const todayIso = new Date().toLocaleDateString('sv-SE');
  const proximosEventos = useMemo(
    () =>
      eventos
        .filter((e) => /^\d{4}-\d{2}-\d{2}$/.test(e.data || '') && e.data >= todayIso)
        .sort((a, b) => (a.data + (a.hora || '')).localeCompare(b.data + (b.hora || '')))
        .slice(0, 2),
    [eventos, todayIso]
  );

  const novidades = useMemo(() => {
    const list: Array<{
      id: string;
      kind: LocalNewsKind | 'artigo-remoto' | 'estudo-remoto' | 'cartilha-remota' | 'video';
      emoji: string;
      titulo: string;
      resumo: string;
      area: string;
      criadoEm: number;
      link?: string;
    }> = [
      ...localNews(),
      ...remoteArtigos.map((a) => ({
        id: a.id,
        kind: 'artigo-remoto' as const,
        emoji: a.emoji || '📝',
        titulo: a.titulo,
        resumo: a.resumo,
        area: a.area,
        criadoEm: a.criadoEm || 0,
      })),
      ...remoteEstudos.map((e) => ({
        id: e.id,
        kind: 'estudo-remoto' as const,
        emoji: '📄',
        titulo: e.titulo,
        resumo: e.resumo,
        area: e.area,
        criadoEm: e.criadoEm || 0,
      })),
      ...remoteCartilhas.map((c) => ({
        id: c.id,
        kind: 'cartilha-remota' as const,
        emoji: c.emoji || '📥',
        titulo: c.titulo,
        resumo: c.resumo,
        area: c.area,
        criadoEm: c.criadoEm || 0,
      })),
      ...remoteVideos.map((v) => ({
        id: v.id,
        kind: 'video' as const,
        emoji: '🎬',
        titulo: v.titulo,
        resumo: v.descricao || 'Vídeo educativo cadastrado no portal.',
        area: v.area,
        criadoEm: v.criadoEm || 0,
        link: v.link,
      })),
    ];
    return list.sort((a, b) => b.criadoEm - a.criadoEm).slice(0, 6);
  }, [remoteArtigos, remoteEstudos, remoteCartilhas, remoteVideos]);

  const atalhosFerramentas = ['prancha', 'timer', 'historias', 'rotina']
    .map((id) => FERRAMENTAS.find((f) => f.id === id))
    .filter(Boolean);
  const trilhasItem = SECOES_FAM.find((s) => s.id === 'trilhas');

  return (
    <section className={`page lud-home-page${readingMode?' lud-reading-home':''}`} aria-label={tx(["Início","Home","Inicio"])}>
      {config?.aviso ? (
        <div className="aviso" role="status">
          <span><PortalIcon name="chat"/></span>
          <span>{config.aviso}</span>
        </div>
      ) : null}

      <div className="lud-welcome" lang={locale}>
        <div className="hero lud-hero">
          <div className="lud-hero-copy">
            <h1><span>{tx(["Grande ajuda,","Big help,","Gran ayuda,"])}</span><span>{tx(["pequenas garras.","tiny claws.","pequeñas garras."])}</span></h1>
            <p>{tx(["Conhecimento, cuidado e aprendizagem para crescer em família.","Knowledge, care and learning to grow together as a family.","Conocimiento, cuidado y aprendizaje para crecer en familia."])}</p>
            <button type="button" className="lud-search" onClick={onOpenSearch}><PortalIcon name="spark"/><span>{tx(["Oi, eu sou a Ludi! O que você gostaria de encontrar hoje?","Hi, I’m Ludi! What would you like to find today?","¡Hola, soy Ludi! ¿Qué te gustaría encontrar hoy?"])}</span><span className="lud-arrow" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" focusable="false"><path className="lud-arrow-outline" d="M4 12h15m-7-7 7 7-7 7"/><path d="M4 12h15m-7-7 7 7-7 7"/></svg></span></button>
          </div>
          <div className="lud-hero-visual">
            <button type="button" className="lud-mascot-button" aria-describedby="lud-tip" onClick={()=>setFalaIdx(i=>(i+1)%FALAS_MASCOTE.length)} aria-label={tx(["Interagir com Ludi","Interact with Ludi","Interactuar con Ludi"])}>
              <picture><source media="(max-width: 760px)" srcSet={LUD_HERO}/><img src={readingMode?LUD_HERO:LUD_SCENE} alt="" width={1672} height={595} fetchPriority="high" /></picture>
            </button>
            <p className="lud-hello" id="lud-tip" role="status" aria-live="polite" aria-atomic="true">{tx(FALAS_MASCOTE[falaIdx])}</p>
          </div>
        </div>
        <div className="lud-paths">
          {([
            ['hoje-titulo','bolt',["Para usar hoje","Use today","Para usar hoy"],["Ferramentas e atividades práticas.","Practical tools and activities.","Herramientas y actividades prácticas."]],
            ['novidades-titulo','spark',["Novidades","What's new","Novedades"],["Novos materiais e descobertas.","New materials and discoveries.","Nuevos materiales y descubrimientos."]],
            ['comecar-titulo','compass',["Por onde começar?","Where to start?","¿Por dónde empezar?"],["Encontre apoio para sua família.","Find support for your family.","Encuentra apoyo para tu familia."]],
            ['estudos-titulo','book',["Estudos e guias de referência","Studies and reference guides","Estudios y guías de referencia"],["Conhecimento e materiais educativos.","Knowledge and learning materials.","Conocimiento y materiales educativos."]],
          ] as const).map(([id,icon,title,description])=><button type="button" className="lud-path" key={id} onClick={()=>goToSection(id)}><span className="lud-path-icon"><PortalIcon name={icon}/></span><strong>{tx(title)}</strong><span>{tx(description)}</span></button>)}
        </div>
      </div>

      <div className="lud-preview" lang={locale}><p>{tx(["Orientação parental · Portal das famílias · Psicologia, psicopedagogia e estudos","Parenting guidance · Family portal · Psychology, educational psychology and studies","Orientación parental · Portal de las familias · Psicología, psicopedagogía y estudios"])}</p>{previewNotice}{translationNotice&&<p>{translationNotice}</p>}</div>
      <section className="secao home-panel home-discover" aria-labelledby="discover-title" lang={locale}>
        <h2 id="discover-title"><span className="home-section-icon"><PortalIcon name="compass"/></span>{tx(['Explore o seu caminho','Explore your path','Explora tu camino'])}</h2>
        <div className="grid discovery-grid">{([
          ['aprender','book',['Descobrir','Discover','Descubrir'],['Explore a biblioteca e salve materiais.','Explore the library and save materials.','Explora la biblioteca y guarda materiales.']],
          ['crianca','play',['Brincar juntos','Play together','Jugar juntos'],['Atividades, jogos e recursos visuais.','Activities, games and visual tools.','Actividades, juegos y recursos visuales.']],
          ['familia','heart',['Vida em família','Family life','Vida en familia'],['Orientações para o cotidiano.','Guidance for everyday life.','Orientaciones para el día a día.']]
        ] as const).map(([tab,icon,title,copy])=><button className="card" type="button" key={tab} onClick={()=>onNavigateTab(tab)}><span className="ico"><PortalIcon name={icon}/></span><h3>{tx(title)}</h3><p>{tx(copy)}</p></button>)}</div>
      </section>
      {/* Por onde começar? */}
      <section className="secao home-panel" aria-labelledby="comecar-titulo">
        <h2 id="comecar-titulo" tabIndex={-1}><span className="home-section-icon"><PortalIcon name="compass"/></span><span lang={locale}>{tx(["Por onde começar?","Where to start?","¿Por dónde empezar?"])}</span></h2>
        <p className="sub"><span lang={locale}>{tx(["Escolha o que mais combina com o momento da sua família.","Choose what best fits your family right now.","Elige lo que mejor se adapte al momento de tu familia."])}</span></p>
        <div className="grid caminhos">
          <button type="button" className="card" onClick={() => onOpenModalItem('artigo', 'crise')}>
            <span className="ico" style={{ background: 'var(--coral-l)' }}><PortalIcon name="chat"/></span>
            <span>
              <h3><span lang={locale}>{tx(["Meu filho tem crises","My child has meltdowns","Mi hijo tiene crisis"])}</span></h3>
              <p><span lang={locale}>{tx(["Choro intenso, se joga, não escuta.","Intense crying, falling to the floor, not listening.","Llanto intenso, se tira al suelo, no escucha."])}</span></p>
            </span>
          </button>
          <button type="button" className="card" onClick={() => onOpenModalItem('artigo', 'aprender')}>
            <span className="ico" style={{ background: 'var(--sun-l)' }}><PortalIcon name="book"/></span>
            <span>
              <h3><span lang={locale}>{tx(["Dificuldade para aprender","Learning difficulties","Dificultad para aprender"])}</span></h3>
              <p><span lang={locale}>{tx(["Leitura, tarefa de casa, atenção.","Reading, homework, attention.","Lectura, tareas escolares, atención."])}</span></p>
            </span>
          </button>
          <button type="button" className="card" onClick={() => onOpenModalItem('artigo', 'diagnostico')}>
            <span className="ico" style={{ background: 'var(--lav-l)' }}><PortalIcon name="compass"/></span>
            <span>
              <h3><span lang={locale}>{tx(["Recebi um diagnóstico","We received a diagnosis","Recibimos un diagnóstico"])}</span></h3>
              <p><span lang={locale}>{tx(["Autismo, TDAH... e agora?","Autism, ADHD... what now?","Autismo, TDAH... ¿y ahora?"])}</span></p>
            </span>
          </button>
          <button type="button" className="card" onClick={() => onOpenTool('brincadeiras')}>
            <span className="ico" style={{ background: 'var(--mint-l)' }}><PortalIcon name="play"/></span>
            <span>
              <h3><span lang={locale}>{tx(["Quero brincar com ele","I want to play with my child","Quiero jugar con mi hijo"])}</span></h3>
              <p><span lang={locale}>{tx(["Ideias simples para hoje.","Simple ideas for today.","Ideas sencillas para hoy."])}</span></p>
            </span>
          </button>
        </div>
      </section>

      {/* Para usar hoje */}
      <section className="secao home-panel" aria-labelledby="hoje-titulo">
        <h2 id="hoje-titulo" tabIndex={-1}><span className="home-section-icon"><PortalIcon name="bolt"/></span><span lang={locale}>{tx(["Para usar hoje","Use today","Para usar hoy"])}</span></h2>
        <p className="sub"><span lang={locale}>{tx(["As ferramentas mais usadas e as trilhas para os pais. Toque para abrir.","Popular tools and learning paths for parents. Tap to open.","Herramientas populares y rutas para las familias. Toca para abrir."])}</span></p>
        <div className="atalhos">
          {atalhosFerramentas.map(
            (f) =>
              f && (
                <button key={f.id} type="button" className="atalho" onClick={() => onOpenTool(f.id)}>
                  <span className="ico" style={{ background: `var(--${f.cor}-l)` }}>
                    <PortalIcon name={f.id==='timer'?'clock':f.id==='rotina'?'document':f.id==='historias'?'book':'chat'}/>
                  </span>
                  <span lang={locale}>{tx(toolText[f.id].title)}</span>
                </button>
              )
          )}
          {trilhasItem ? (
            <button
              type="button"
              className="atalho"
              onClick={() => onOpenFamSec('trilhas')}
            >
              <span className="ico" style={{ background: `var(--${trilhasItem.cor}-l)` }}>
                <SectionIcon symbol={trilhasItem.e}/>
              </span>
              <span><span lang={locale}>{tx(["Trilhas para os pais","Learning paths for parents","Rutas para las familias"])}</span></span>
            </button>
          ) : null}
        </div>
      </section>

      {/* Recado ou leitura da semana */}
      <section className="secao home-panel" aria-labelledby="semana-titulo">
        <h2 id="semana-titulo"><span className="home-section-icon"><PortalIcon name="book"/></span><span lang={locale}>{tx(["Leitura e recados da semana","Weekly reading and messages","Lectura y mensajes de la semana"])}</span></h2>
        {config?.dica ? (
          <div className="dica-semana" style={{ marginBottom: 14 }}>
            <span className="ic"><PortalIcon name="spark"/></span>
            <div>
              <span className="tag" style={{ background: 'var(--card)' }}><span lang={locale}>{tx(["Recado da semana","Message of the week","Mensaje de la semana"])}</span></span>
              <p style={{ margin: '8px 0 0', fontSize: '1.05rem', fontWeight: 700 }}>{config.dica}</p>
            </div>
          </div>
        ) : null}

        <div className="dica-semana">
          <span className="ic"><SectionIcon symbol={artigoSemana.e}/></span>
          <div style={{ flex: 1 }}>
            <span className="tag" style={{ background: 'var(--card)' }}><span className="icon-label" lang={locale}><PortalIcon name="bulb"/>{tx(["Leitura da semana", "Reading of the week", "Lectura de la semana"])}</span></span>
            <h3 style={{ fontSize: '1.3rem', marginTop: 8 }}>{artigoSemana.titulo}</h3>
            <p style={{ margin: '4px 0 0', color: 'var(--muted)' }}>{artigoSemana.resumo}</p>
            <div className="btns" style={{ marginTop: 10 }}>
              <button
                type="button"
                className="btn sun sm"
                onClick={() => onOpenModalItem('artigo', artigoSemana.id)}
              >
                <span lang={locale}>{tx(["Ler agora","Read now","Leer ahora"])}</span></button>
            </div>
          </div>
        </div>
      </section>

      {/* Novidades do acervo local e publicações futuras */}
      {(
        <section className="secao home-panel" aria-labelledby="novidades-titulo">
          <h2 id="novidades-titulo" tabIndex={-1}><span className="home-section-icon"><PortalIcon name="spark"/></span><span lang={locale}>{tx(["Novidades","What's new","Novedades"])}</span></h2>
          <p className="sub"><span lang={locale}>{tx(["Textos, estudos, vídeos e cartilhas acrescentados recentemente.","Recently added texts, studies, videos and guides.","Textos, estudios, vídeos y guías añadidos recientemente."])}</span></p>
          <p className="sub" lang={locale}>{novidades.some(item => item.criadoEm > 0) ? tx(["Publicações recentes e destaques do acervo inicial.","Recent publications and highlights from the initial collection.","Publicaciones recientes y destacados del acervo inicial."]) : tx(["Conheça os destaques do acervo inicial do Ludicamente.","Discover highlights from Ludicamente’s initial collection.","Conoce los destacados del acervo inicial de Ludicamente."])}</p>
          <div className="grid">
            {novidades.map((item) => {
              const ar = AREAS[item.area as keyof typeof AREAS] || AREAS.psicologia;
              const target = item.kind === 'video' ? null : { kind: item.kind, id: item.id };
              const material = target ? resolveReading(target, remoteArtigos, remoteEstudos, remoteCartilhas) : null;
              return (
                <article key={`${item.kind}-${item.id}`} className="card">
                  <span className="ico" style={{ background: `var(--${ar.cor}-l)` }}>
                    <SectionIcon symbol={item.emoji}/>
                  </span>
                  <h3>{item.titulo}</h3>
                  <p>{item.resumo}</p>
                  <div style={{ marginTop: 'auto', paddingTop: 8 }}>
                    <div className="meta-inline" style={{ marginTop: 0 }}>
                      <span>{ar.nome}</span>
                      <span aria-hidden="true">·</span>
                      <span>{item.kind.includes("cartilha") ? "Cartilha" : item.kind.includes("estudo") ? "Estudo" : item.kind === "video" ? "Vídeo" : "Texto"}</span>
                      <span aria-hidden="true">·</span>
                      <span>{item.criadoEm > 0 ? new Date(item.criadoEm).toLocaleDateString("pt-BR") : "Acervo inicial"}</span>
                    </div>
                    {material && target ? (
                      <ReadingActions material={material} onOpen={() => onOpenModalItem(target.kind, target.id)} />
                    ) : item.kind === 'video' ? (
                      <div className="btns" style={{ marginTop: 8 }}>
                        {item.link && /^https:\/\//i.test(item.link) ? (
                          <a className="btn sky sm" href={item.link} target="_blank" rel="noopener noreferrer"><span lang={locale}><IconText text={tx(["▶ Assistir","▶ Watch","▶ Ver"])}/></span></a>
                        ) : <button type="button" className="btn sky sm" onClick={() => onNavigateTab('aprender')}><span lang={locale}>{tx(["Ver em Aprender","See in Learn","Ver en Aprender"])}</span></button>}
                      </div>
                    ) : <p className="nota"><span lang={locale}>{tx(["Material indisponível nesta prévia.","Material unavailable in this preview.","Material no disponible en esta versión preliminar."])}</span></p>}
                  </div>
                </article>
              );
            })}
          </div>
          {remoteVideos.length === 0 && <p className="sub"><span className="icon-label" lang={locale}><PortalIcon name="video"/>{tx(["Vídeos: ainda não há vídeos cadastrados nesta prévia.", "Videos: no videos have been added to this preview yet.", "Vídeos: aún no hay vídeos registrados en esta versión preliminar."])}</span></p>}
          <div className="btns">
            <button type="button" className="btn lav sm" onClick={() => onNavigateTab('aprender')}>
              <span className="icon-label" lang={locale}><PortalIcon name="book"/>{tx(["Ver tudo em Descobrir", "See everything in Discover", "Ver todo en Descubrir"])}</span></button>
          </div>
        </section>
      )}

      {/* Estudos em destaque */}
      <section className="secao home-panel" aria-labelledby="estudos-titulo">
        <h2 id="estudos-titulo" tabIndex={-1}><span className="home-section-icon"><PortalIcon name="book"/></span><span lang={locale}>{tx(["Estudos e guias de referência","Studies and reference guides","Estudios y guías de referencia"])}</span></h2>
        <p className="sub"><span lang={locale}>{tx(["Documentos técnicos de referência para as famílias. A IA ainda está em preparação.","Technical reference documents for families. The AI feature is not yet available.","Documentos técnicos de referencia para las familias. La función de IA aún no está disponible."])}</span></p>
        <div className="grid">
          {ESTUDOS_BASE.slice(0, 3).map((est) => {
            const ar = AREAS[est.area];
            return (
              <button
                key={est.id}
                type="button"
                className="card"
                onClick={() => onOpenModalItem('estudo', est.id)}
              >
                <span className="ico" style={{ background: `var(--${ar.cor}-l)` }}><PortalIcon name="document"/></span>
                <h3>{est.titulo}</h3>
                <p>{est.resumo}</p>
                <div className="meta-inline">
                  <span>{est.autor}</span>
                  <span aria-hidden="true">·</span>
                  <span>{est.ano}</span>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      <section className="secao home-panel" aria-labelledby="orientacoes-titulo"><div className="home-guidance" lang={locale}><h2 id="orientacoes-titulo"><span className="home-section-icon"><PortalIcon name="compass"/></span>{tx(["Orientações","Guidance","Orientaciones"])}</h2><p className="sub">{tx(["Encontre orientações para cada etapa do desenvolvimento.","Find guidance for every stage of development.","Encuentra orientaciones para cada etapa del desarrollo."])}</p><button type="button" className="btn lav" onClick={()=>onNavigateTab('paginas')}>{tx(["Explorar orientações","Explore guidance","Explorar orientaciones"])} →</button></div></section>

      {/* Um convite para hoje */}
      <section className="secao home-panel" aria-labelledby="atividade-titulo">
        <div className="widget" style={{ background: 'linear-gradient(135deg, var(--mint-l), var(--card))' }}>
          <h2 id="atividade-titulo" className="home-activity-title"><span className="home-section-icon"><PortalIcon name="play"/></span><span lang={locale}>{tx(["Um convite para hoje","An invitation for today","Una invitación para hoy"])}</span></h2>
          <div style={{ display: 'flex', gap: 14, alignItems: 'flex-start', marginTop: 10 }}>
            <span className="home-activity-icon"><SectionIcon symbol={convite.e}/></span>
            <div>
              <b style={{ fontSize: '1.1rem' }}>{convite.nome}</b>
              <p style={{ margin: '4px 0', color: 'var(--muted)' }}>{convite.como}</p>
              <div className="meta-inline">
                <span>{convite.area}</span>
                <span aria-hidden="true">·</span>
                <span><span lang={locale}>{tx(["Material:","Materials:","Material:"])}</span>{convite.mat}</span>
                {readIds.length > 0 ? (
                  <>
                    <span aria-hidden="true">·</span>
                    <span>{readIds.length} <span lang={locale}>{tx(["leituras concluídas","completed readings","lecturas completadas"])}</span></span>
                  </>
                ) : null}
              </div>
            </div>
          </div>
          <div className="btns" style={{ marginTop: 14 }}>
            <button
              type="button"
              className="btn mint sm"
              onClick={() => setConviteIdx((prev) => (prev + 1) % BRINCADEIRAS.length)}
            >
              <span lang={locale}><IconText text={tx(["🎲 Sortear outra brincadeira","🎲 Pick another activity","🎲 Elegir otro juego"])}/></span></button>
            <button
              type="button"
              className="btn ghost sm"
              onClick={() => onOpenTool('brincadeiras')}
            >
              <span lang={locale}>{tx(["Ver todas as brincadeiras","See all activities","Ver todos los juegos"])}</span></button>
          </div>
        </div>
      </section>
      {/* Próximos encontros */}
      {proximosEventos.length > 0 ? (
        <section className="secao home-panel" aria-labelledby="encontros-titulo">
          <h2 id="encontros-titulo"><span className="home-section-icon"><PortalIcon name="clock"/></span><span lang={locale}>{tx(["Próximos encontros","Upcoming meetings","Próximos encuentros"])}</span></h2>
          <p className="sub"><span lang={locale}>{tx(["Grupos, palestras e eventos para as famílias.","Groups, talks and events for families.","Grupos, charlas y eventos para las familias."])}</span></p>
          <div style={{ display: 'grid', gap: 12 }}>
            {proximosEventos.map((ev) => {
              const [, m, d] = ev.data.split('-');
              return (
                <div key={ev.id} className="evento">
                  <div className="dt">
                    <b>{Number(d)}</b>
                    <small>{MESES[Number(m) - 1] || ''}</small>
                  </div>
                  <div style={{ flex: 1 }}>
                    <h3>{ev.titulo}</h3>
                    {ev.hora ? <p><PortalIcon name="clock"/> {ev.hora}</p> : null}
                    {ev.local ? <p><PortalIcon name="pin"/> {ev.local}</p> : null}
                    {ev.descricao ? <p style={{ color: 'var(--ink)' }}>{ev.descricao}</p> : null}
                  </div>
                </div>
              );
            })}
          </div>
          <div className="btns">
            <button type="button" className="btn coral sm" onClick={() => onOpenFamSec('agenda')}>
              <span lang={locale}>{tx(["Ver agenda e agendamentos","View calendar and appointments","Ver agenda y citas"])}</span></button>
          </div>
        </section>
      ) : null}

      <section className="secao home-panel home-about-panel" aria-labelledby="projeto-titulo">
        <h2 id="projeto-titulo"><span className="home-section-icon"><PortalIcon name="heart"/></span><span lang={locale}>{tx(["Sobre o Ludicamente","About Ludicamente","Acerca de Ludicamente"])}</span></h2>
      <button type="button" className="conhecer" onClick={() => onNavigateTab('sobre')}>
        <span className="mini">
          <BrotinhoMascot width={44} />
        </span>
        <span style={{ flex: 1 }}>
          <b className="home-about-title"><span lang={locale}>{tx(["Conheça o projeto","Get to know the project","Conoce el proyecto"])}</span></b>
          <br />
          <span className="home-about-copy">
            <span lang={locale}>{tx(["Saiba mais sobre o Ludicamente, Orientação Parental.","Learn more about Ludicamente, Parenting guidance.","Conoce más sobre Ludicamente, Orientación parental."])}</span></span>
        </span>
        <span style={{ fontSize: '1.4rem' }}>→</span>
      </button>

      </section>
    </section>
  );
};
