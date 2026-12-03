import '../library-launch.css';
import {IconText,SectionIcon,PortalIcon} from '../PortalIcon';
import {filterText} from "../../utils/interfaceText";
import {controlText} from "../../utils/controlLocale";
import {useText,usePortal} from '../PortalPreferences';
import React, { useMemo, useRef, useState } from 'react';
import { readingTargetFromRoute, resolveReading } from '../../utils/readingMaterial';
import { ReadingActions } from '../ReadingActions';
import { PdfLibrary } from '../PdfLibrary';
import {VideoLibrary} from '../VideoLibrary';
import {LibraryCollectionPicker} from '../LibraryCollectionPicker';
import { isString, parseStoredArray } from '../../utils/localStorage';
import {
  ATIVIDADES_PRATICAS,
  FAQ_CATEGORIZADO,
  FaqCategorizadoItem,
  OFICINAS_CURSOS,
  PortalPageId,
  REDE_APOIO_BASE,
  RedeApoioItem,
} from '../../data/pagesData';
import { AREAS, AreaId } from '../../data/portalData';
import {
  RedeApoioRecord,
  RemoteArtigo,
  RemoteCartilha,
  RemoteEstudo,
  RemoteEvento,
  RemoteVideo,
} from '../../services/preview';
import {
  LibraryDisplayItem,
  buildAllLibraryItems,
  filterLibraryItems,
  filterPracticalActivities,
  filterSupportNetwork,
} from '../../utils/portalPages';

interface LibrarySupportPagesProps {
  pageId: PortalPageId;
  pdfId?: string;
  libraryView?: 'materials'|'videos';
  remoteArtigos: RemoteArtigo[];
  remoteEstudos: RemoteEstudo[];
  remoteCartilhas: RemoteCartilha[];
  remoteVideos: RemoteVideo[];
  eventos: RemoteEvento[];
  remoteRedeApoio: RedeApoioRecord[];
  onOpenRoute: (route: string) => void;
  onOpenAiChat: (prompt?: string) => void;
  onToast: (msg: string) => void;
  onRecordInteraction: (pageId: PortalPageId) => void;
}

const PRATICAS_KEY = 'ludicamente.praticas';
const OFICINAS_KEY = 'ludicamente.oficinas';

export const LibrarySupportPages: React.FC<LibrarySupportPagesProps> = ({
  pageId,
  pdfId,
  libraryView = 'materials',
  remoteArtigos,
  remoteEstudos,
  remoteCartilhas,
  eventos,
  remoteRedeApoio,
  onOpenRoute,
  onOpenAiChat,
  onToast,
  onRecordInteraction,
}) => {
  const tx=useText();const {locale}=usePortal();
  // Biblioteca digital state
  const [libKind, setLibKind] = useState<LibraryDisplayItem['kind'] | 'todos'>('todos');
  const [libArea, setLibArea] = useState<AreaId | 'todos'>('todos');
  const [libQuery, setLibQuery] = useState('');
  const librarySearch = useRef<HTMLInputElement>(null);

  // Formação familiar local enrollment
  const [enrolledIds, setEnrolledIds] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem(OFICINAS_KEY);
      return parseStoredArray(raw, isString);
    } catch {
      return [];
    }
  });

  // Atividades práticas state
  const [pratIdade, setPratIdade] = useState<'todos' | '2-5' | '6-9' | '10+'>('todos');
  const [donePraticas, setDonePraticas] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem(PRATICAS_KEY);
      return parseStoredArray(raw, isString);
    } catch {
      return [];
    }
  });

  // Rede de apoio state
  const [redeCat, setRedeCat] = useState<RedeApoioItem['categoria'] | 'todos'>('todos');
  const [redeQuery, setRedeQuery] = useState('');

  // Perguntas frequentes state
  const [faqCat, setFaqCat] = useState<FaqCategorizadoItem['categoria'] | 'todas'>('todas');
  const [faqQuery, setFaqQuery] = useState('');

  const allLibraryItems = useMemo(
    () =>
      buildAllLibraryItems({
        artigos: remoteArtigos,
        estudos: remoteEstudos,
        cartilhas: remoteCartilhas,
      }),
    [remoteArtigos, remoteEstudos, remoteCartilhas]
  );

  const filteredLibrary = useMemo(
    () => filterLibraryItems(allLibraryItems, { kind: libKind, area: libArea, query: libQuery }),
    [allLibraryItems, libKind, libArea, libQuery]
  );

  const combinedRede = useMemo<RedeApoioItem[]>(() => {
    const dynamicItems: RedeApoioItem[] = remoteRedeApoio.map((r) => ({
      id: r.id,
      nome: r.nome,
      categoria: r.categoria,
      especialidade: r.especialidade,
      cidade: r.cidade || 'Rede local / Regional',
      contato: r.contato || 'Consulte a equipe do portal',
      descricao: r.descricao,
    }));
    return [...dynamicItems, ...REDE_APOIO_BASE];
  }, [remoteRedeApoio]);

  const filteredRede = useMemo(
    () => filterSupportNetwork(combinedRede, { categoria: redeCat, query: redeQuery }),
    [combinedRede, redeCat, redeQuery]
  );

  const filteredPractices = useMemo(
    () => filterPracticalActivities(ATIVIDADES_PRATICAS, pratIdade),
    [pratIdade]
  );

  if (pageId === 'biblioteca-digital') {
    const view=pdfId?'materials':libraryView;
    const libraryNav=<LibraryCollectionPicker view={view} onSelect={next=>{if(next==='materials')setLibKind('todos');onOpenRoute(next==='videos'?'pagina:biblioteca-digital:videos':'pagina:biblioteca-digital');}}/>;
    if(view==='videos')return <div className="library-sections">{libraryNav}<VideoLibrary/></div>;
    const kindLabels: Array<[LibraryDisplayItem['kind'] | 'todos', string]> = [
      ['todos', 'Todos'],
      ['artigo', '📝 Artigos'],
      ['livro', '📖 Livros'],
      ['estudo', '📄 Estudos'],
      ['cartilha', '📥 Cartilhas'],
      ['pdf', 'PDF'],
    ];

    return (
      <div style={{ display: 'grid', gap: 16 }}>
        {libraryNav}
        {pdfId && <PdfLibrary pdfId={pdfId} onClosePublished={() => onOpenRoute('pagina:biblioteca-digital')} />}
        <section className="filtros inner-panel" aria-labelledby="launch-library-search">
          <h2 id="launch-library-search">{tx(['Encontre um material','Find a resource','Encuentra un material'])}</h2>
          <label className="launch-collection-search">
            <span>{tx(['Buscar no acervo','Search library materials','Buscar en el catálogo'])}</span>
            <input
            type="search"
            ref={librarySearch}
            value={libQuery}
            onChange={(e) => setLibQuery(e.target.value)}
            lang={locale} maxLength={160} placeholder={tx(['Ex.: autismo, telas ou leitura','E.g. autism, screens or reading','Ej.: autismo, pantallas o lectura'])}
          />
          </label>
          {(libQuery || libArea !== 'todos' || libKind !== 'todos') && <button type="button" className="btn ghost sm launch-collection-reset" onClick={() => {
            setLibQuery(''); setLibArea('todos'); setLibKind('todos'); librarySearch.current?.focus();
          }}>{tx(['Limpar busca e filtros','Clear search and filters','Limpiar búsqueda y filtros'])}</button>}
          <p className="rot"><span lang={locale}>{tx(["Tipo de material","Material type","Tipo de material"])}</span></p>
          <div className="chips">
            {kindLabels.map(([id, label]) => (
              <button
                key={id}
                type="button"
                className="chip"
                aria-pressed={libKind === id}
                onClick={() => {
                  setLibKind(id);
                  onRecordInteraction('biblioteca-digital');
                }}
              >
                <span lang={locale}>{id==='pdf'?<><PortalIcon name="document"/> {controlText(locale,label)}</>:<IconText text={controlText(locale,label)}/>}</span>
              </button>
            ))}
          </div>
          <p className="rot"><span lang={locale}>{tx(["Área temática","Topic area","Área temática"])}</span></p>
          <div className="chips">
            <button
              type="button"
              className="chip"
              aria-pressed={libArea === 'todos'}
              onClick={() => setLibArea('todos')}
            >
              <span lang={locale}>{tx(["Todas as áreas","All areas","Todas las áreas"])}</span></button>
            {(Object.entries(AREAS) as Array<[AreaId, (typeof AREAS)[AreaId]]>).map(([k, v]) => (
              <button
                key={k}
                type="button"
                className="chip"
                aria-pressed={libArea === k}
                onClick={() => setLibArea(k)}
              >
                <SectionIcon symbol={v.e}/> <span lang={locale}>{tx(filterText[k] || filterText.todos)}</span>
              </button>
            ))}
          </div>
        </section>

        {!pdfId && <button type="button" className="btn ghost sm launch-pdf-jump" onClick={() => {
          const tools = document.getElementById('launch-pdf-tools');
          tools?.focus();
          tools?.scrollIntoView({ block: 'start', behavior: 'instant' });
        }}><PortalIcon name="document"/> {tx(['Leitor de PDF','PDF reader','Lector de PDF'])}</button>}

        <p className="contagem-ap tabular-nums" role="status">
          <span lang={locale}>{tx(["Mostrando","Showing","Mostrando"])}</span> {filteredLibrary.length} <span lang={locale}>{tx(["de","of","de"])}</span> {allLibraryItems.length} <span lang={locale}>{tx(["itens na biblioteca","items in the library","elementos en la biblioteca"])}</span></p>

        <div className="grid launch-collection-grid">
          {filteredLibrary.length === 0 ? (
            <div className="vazio"><span lang={locale}>{tx(["Nenhum material encontrado. Tente outro termo ou limpe os filtros.","No materials found. Try another term or clear the filters.","No se encontraron materiales. Prueba otro término o limpia los filtros."])}</span></div>
          ) : (
            filteredLibrary.map((item) => {
              const ar = AREAS[item.area] || AREAS.psicologia;
              const target = item.route ? readingTargetFromRoute(item.route) : null;
              const material = target ? resolveReading(target, remoteArtigos, remoteEstudos, remoteCartilhas) : null;
              return (
                <div key={`${item.kind}-${item.id}`} className="card" style={{ background: 'var(--card)' }}>
                  {item.cover && <img src={item.cover} alt="" loading="lazy" decoding="async" width={76} height={106} style={{objectFit:"contain", alignSelf:"start", borderRadius:8, marginBottom:8}}/>}
                  <div className="meta-inline" style={{ marginTop: 0, paddingTop: 0 }}>
                    <span><SectionIcon symbol={ar.e}/> {tx(filterText[item.area] || filterText.todos)}</span>
                    <span aria-hidden="true">·</span>
                    <span>{item.meta}</span>
                  </div>
                  <h3 lang="pt-BR">{item.titulo}</h3>
                  {item.autor ? <p style={{ fontWeight: 700, color: 'var(--ink)' }}>{item.autor}</p> : null}
                  <p lang="pt-BR">{item.resumo}</p>
                  {item.porQueLer ? <p className="nota" lang="pt-BR">{item.porQueLer}</p> : null}
                  <div className={material ? undefined : "btns"} style={{ marginTop: 'auto', paddingTop: material ? 0 : 8 }}>
                    {material && item.route ? (
                      <ReadingActions material={material} onOpen={() => onOpenRoute(item.route!)} />
                    ) : item.route ? (
                      <button
                        type="button"
                        className="btn sky sm"
                        onClick={() => onOpenRoute(item.route!)}
                      >
                        <span lang={locale}>{item.kind === 'pdf' ? tx(['Abrir PDF','Open PDF','Abrir PDF']) : tx(["Abrir leitura","Open reading","Abrir lectura"])}</span></button>
                    ) : item.link ? (
                      <a
                        href={item.link}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="btn coral sm"
                      >
                        <span lang={locale}>{tx(["Assistir vídeo ↗","Watch video ↗","Ver vídeo ↗"])}</span></a>
                    ) : (
                      <small>{tx(['Indicação de leitura. O livro completo não está disponível aqui.','Suggested reading. The full book is not available here.','Lectura recomendada. El libro completo no está disponible aquí.'])}</small>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>
        {!pdfId && <div id="launch-pdf-tools" tabIndex={-1}><PdfLibrary onClosePublished={() => onOpenRoute('pagina:biblioteca-digital')} /></div>}
      </div>
    );
  }

  if (pageId === 'formacao-familiar') {
    const toggleEnroll = (id: string) => {
      setEnrolledIds((prev) => {
        const exists = prev.includes(id);
        const next = exists ? prev.filter((x) => x !== id) : [...prev, id];
        try {
          localStorage.setItem(OFICINAS_KEY, JSON.stringify(next));
        } catch {
          // ignore
        }
        onToast(controlText(locale,exists ? 'Inscrição removida da sua lista.' : '🎓 Oficina adicionada ao seu plano!'));
        onRecordInteraction('formacao-familiar');
        return next;
      });
    };

    return (
      <div style={{ display: 'grid', gap: 16 }}>
        <div className="grid">
          {OFICINAS_CURSOS.map((of) => {
            const ar = AREAS[of.area];
            const isEnrolled = enrolledIds.includes(of.id);
            return (
              <div key={of.id} className="widget" style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  <div className="meta-inline" style={{ marginTop: 0, paddingTop: 0 }}>
                  <span>{of.formato}</span>
                  <span aria-hidden="true">·</span>
                  <span>{of.carga}</span>
                  <span aria-hidden="true">·</span>
                  <span>{ar.nome}</span>
                </div>
                <h3>{of.titulo}</h3>
                <p style={{ margin: 0, color: 'var(--muted)' }}>{of.resumo}</p>
                <p style={{ margin: '4px 0', fontSize: '0.9rem' }}>
                  <b><span lang={locale}>{tx(["Público:","Audience:","Público:"])}</span></b> {of.publico}
                </p>
                <ul style={{ margin: '4px 0', paddingLeft: 18, fontSize: '0.92rem' }}>
                  {of.modulos.map((m, i) => (
                    <li key={i}>{m}</li>
                  ))}
                </ul>
                <div className="btns" style={{ marginTop: 'auto', paddingTop: 8 }}>
                  <button
                    type="button"
                    className={`btn sm ${isEnrolled ? 'mint' : 'lav'}`}
                    onClick={() => toggleEnroll(of.id)}
                  >
                    <span lang={locale}><IconText text={controlText(locale,isEnrolled ? '✔ Salva no meu plano' : '🎓 Participar deste roteiro')}/></span>
                  </button>
                  <button
                    type="button"
                    className="btn ghost sm"
                    onClick={() => onOpenRoute(of.rotaRelacionada)}
                  >
                    <span lang={locale}>{tx(["Abrir material base","Open reference material","Abrir material de referencia"])}</span></button>
                </div>
              </div>
            );
          })}
        </div>

        <div className="widget">
          <h3><span lang={locale}><IconText text={tx(["📅 Encontros ao vivo e agenda de oficinas","📅 Live meetings and workshop schedule","📅 Encuentros en directo y agenda de talleres"])}/></span></h3>
          {eventos.length === 0 ? (
            <p className="sub">
              <span lang={locale}>{tx(["Os próximos encontros presenciais ou online aparecerão aqui assim que publicados pela equipe. Você também pode solicitar vaga na agenda individual.","Upcoming in-person and online meetings will appear here when published by the team. Individual appointment requests are also planned.","Los próximos encuentros presenciales o virtuales aparecerán aquí cuando el equipo los publique. También se prevén solicitudes de citas individuales."])}</span></p>
          ) : (
            <div style={{ display: 'grid', gap: 10, marginTop: 10 }}>
              {eventos.map((ev) => (
                <div key={ev.id} className="card" style={{ background: 'var(--bg)' }}>
                  <b>{ev.titulo}</b>
                  <p>
                    {ev.data} {ev.hora ? `às ${ev.hora}` : ''} · {ev.local || 'Portal Ludicamente'}
                  </p>
                  {ev.descricao ? <p>{ev.descricao}</p> : null}
                </div>
              ))}
            </div>
          )}
          <div className="btns" style={{ marginTop: 12 }}>
            <button type="button" className="btn coral sm" onClick={() => onOpenRoute('familia:agenda')}>
              <span lang={locale}><IconText text={tx(["📅 Agendar orientação ou grupo","📅 Schedule guidance or group session","📅 Reservar orientación o sesión grupal"])}/></span></button>
          </div>
        </div>
      </div>
    );
  }

  if (pageId === 'atividades-praticas') {
    const togglePractice = (id: string) => {
      setDonePraticas((prev) => {
        const exists = prev.includes(id);
        const next = exists ? prev.filter((x) => x !== id) : [...prev, id];
        try {
          localStorage.setItem(PRATICAS_KEY, JSON.stringify(next));
        } catch {
          // ignore
        }
        if (!exists) {
          onToast(controlText(locale,"⭐ Exercício marcado como praticado em casa!"));
          onRecordInteraction('atividades-praticas');
        }
        return next;
      });
    };

    return (
      <div style={{ display: 'grid', gap: 16 }}>
        <div className="filtros">
          <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8, alignItems: 'center' }}>
            <p className="rot"><span lang={locale}>{tx(["Filtrar por faixa etária da criança","Filter by child age group","Filtrar por edad del niño"])}</span></p>
            <span className="meta-inline tabular-nums" style={{ marginTop: 0, paddingTop: 0 }}>
              <span>{donePraticas.length} <span lang={locale}>{tx(["de","of","de"])}</span> {ATIVIDADES_PRATICAS.length} <span lang={locale}>{tx(["praticados pela família","completed by the family","realizados por la familia"])}</span></span>
            </span>
          </div>
          <div className="chips">
            {(
              [
                ['todos', 'Todas as idades'],
                ['2-5', '2 a 5 anos'],
                ['6-9', '6 a 9 anos'],
                ['10+', '10+ anos'],
              ] as const
            ).map(([val, label]) => (
              <button
                key={val}
                type="button"
                className="chip"
                aria-pressed={pratIdade === val}
                onClick={() => setPratIdade(val)}
              >
                <span lang={locale}><IconText text={controlText(locale,label)}/></span>
              </button>
            ))}
          </div>
        </div>

        <div className="grid">
          {filteredPractices.map((at) => {
            const done = donePraticas.includes(at.id);
            return (
              <div
                key={at.id}
                className="widget"
                style={{
                  background: done ? 'var(--mint-l)' : 'var(--card)',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 8,
                }}
              >
                  <div className="meta-inline" style={{ marginTop: 0, paddingTop: 0 }}>
                  <span className="tabular-nums">{at.duracao}</span>
                  <span aria-hidden="true">·</span>
                  <span><span lang={locale}>{at.idade==='todas'?controlText(locale,'Todas as idades'):tx([`${at.idade} anos`,`Ages ${at.idade}`,`${at.idade} años`])}</span></span>
                </div>
                <h3>{at.titulo}</h3>
                <p style={{ margin: 0, color: 'var(--muted)' }}>{at.objetivo}</p>
                <ol style={{ margin: '4px 0', paddingLeft: 20, display: 'grid', gap: 4 }}>
                  {at.passos.map((p, i) => (
                    <li key={i}>{p}</li>
                  ))}
                </ol>
                <p className="nota" style={{ marginTop: 4 }}>
                  <b><span lang={locale}>{tx(["Dica-chave:","Key tip:","Consejo clave:"])}</span></b> {at.dicaControle}
                </p>
                <div className="btns" style={{ marginTop: 'auto', paddingTop: 6 }}>
                  <button
                    type="button"
                    className={`btn sm ${done ? 'mint' : 'coral'}`}
                    onClick={() => togglePractice(at.id)}
                  >
                    <span lang={locale}><IconText text={controlText(locale,done ? '✔ Praticado em casa' : 'Marcar como praticado')}/></span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  if (pageId === 'rede-de-apoio') {
    const catLabels: Array<[RedeApoioItem['categoria'] | 'todos', string]> = [
      ['todos', 'Todos os pontos'],
      ['saude', '🏥 Saúde & Reabilitação'],
      ['educacao', '🏫 Educação & AEE'],
      ['direitos', '⚖️ Direitos & Assistência'],
      ['escuta', '💛 Escuta 24h'],
    ];
    const catNames: Record<RedeApoioItem['categoria'], string> = {
      saude: 'Saúde',
      educacao: 'Educação',
      direitos: 'Direitos',
      escuta: 'Escuta',
    };

    return (
      <div style={{ display: 'grid', gap: 16 }}>
        <div className="filtros">
          <input
            type="search"
            value={redeQuery}
            onChange={(e) => setRedeQuery(e.target.value)}
            lang={locale} aria-label={controlText(locale,"Buscar instituição, cidade, especialidade ou serviço (ex.: CER, CAPS, CRAS, 188)...")} placeholder={controlText(locale,"Buscar instituição, cidade, especialidade ou serviço (ex.: CER, CAPS, CRAS, 188)...")}
          />
          <div className="chips">
            {catLabels.map(([id, label]) => (
              <button
                key={id}
                type="button"
                className="chip"
                aria-pressed={redeCat === id}
                onClick={() => {
                  setRedeCat(id);
                  onRecordInteraction('rede-de-apoio');
                }}
              >
                <span lang={locale}><IconText text={controlText(locale,label)}/></span>
              </button>
            ))}
          </div>
        </div>

        <div className="grid">
          {filteredRede.length === 0 ? (
            <div className="vazio"><span lang={locale}>{tx(["Nenhum serviço encontrado na rede de apoio com esse filtro.","No support services match this filter.","No se encontraron servicios de apoyo con este filtro."])}</span></div>
          ) : (
            filteredRede.map((item) => (
              <div key={item.id} className="widget" style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                  <div className="meta-inline" style={{ marginTop: 0, paddingTop: 0 }}>
                  <span><span lang={locale}>{controlText(locale,catNames[item.categoria])}</span></span>
                  <span aria-hidden="true">·</span>
                  <span>{item.cidade}</span>
                </div>
                <h3>{item.nome}</h3>
                <p style={{ margin: 0, fontWeight: 700, color: 'var(--coral-text)' }}>{item.especialidade}</p>
                <p style={{ margin: 0, color: 'var(--muted)' }}>{item.descricao}</p>
                <p className="nota" style={{ marginTop: 'auto' }}>
                  <b><span lang={locale}>{tx(["Como acessar:","How to access:","Cómo acceder:"])}</span></b> {item.contato}
                </p>
              </div>
            ))
          )}
        </div>
      </div>
    );
  }

  // perguntas-frequentes
  const catsFaq: Array<FaqCategorizadoItem['categoria'] | 'todas'> = [
    'todas',
    'Portal e atendimento',
    'Desenvolvimento e diagnósticos',
    'Escola e direitos',
    'Rotina e controle parental',
  ];
  const filteredFaq = FAQ_CATEGORIZADO.filter((item) => {
    if (faqCat !== 'todas' && item.categoria !== faqCat) return false;
    if (!faqQuery.trim()) return true;
    const q = faqQuery.toLowerCase();
    return (
      item.pergunta.toLowerCase().includes(q) ||
      item.resposta.toLowerCase().includes(q)
    );
  });

  return (
    <div style={{ display: 'grid', gap: 16 }}>
      <div className="filtros">
        <input
          type="search"
          value={faqQuery}
          onChange={(e) => setFaqQuery(e.target.value)}
          lang={locale} aria-label={controlText(locale,"Buscar dúvida (ex.: laudo, PEI, telas, agendamento, CAA)...")} placeholder={controlText(locale,"Buscar dúvida (ex.: laudo, PEI, telas, agendamento, CAA)...")}
        />
        <div className="chips">
          {catsFaq.map((c) => (
            <button
              key={c}
              type="button"
              className="chip"
              aria-pressed={faqCat === c}
              onClick={() => setFaqCat(c)}
            >
              <span lang={locale}>{controlText(locale,c === 'todas' ? 'Todas as categorias' : c)}</span>
            </button>
          ))}
        </div>
      </div>

      <div>
        {filteredFaq.length === 0 ? (
          <div className="vazio"><span lang={locale}>{tx(["Nenhuma dúvida encontrada para essa busca.","No questions match this search.","No se encontraron preguntas para esta búsqueda."])}</span></div>
        ) : (
          filteredFaq.map((f, idx) => (
            <details key={idx} className="faq">
              <summary>
                <span>{f.pergunta}</span>
              </summary>
              <div className="r">
                <div className="meta-inline" style={{ marginBottom: 6, paddingTop: 0 }}>
                  <span><span lang={locale}>{controlText(locale,f.categoria)}</span></span>
                </div>
                <p style={{ margin: 0 }}>{f.resposta}</p>
              </div>
            </details>
          ))
        )}
      </div>

      <div className="widget" style={{ background: 'var(--pink-l)' }}>
        <h3><span lang={locale}><IconText text={tx(["💌 Não encontrou sua resposta?","💌 Didn't find an answer?","💌 ¿No encontraste la respuesta?"])}/></span></h3>
        <p className="sub" style={{ color: 'var(--ink)' }}>
          <span lang={locale}>{tx(["O assistente e o envio de mensagens estão em preparação. Consulte os materiais educativos disponíveis.","The assistant and messaging are in preparation. Browse the available educational materials.","El asistente y el envío de mensajes están en preparación. Consulta los materiales educativos disponibles."])}</span></p>
        <div className="btns">
          <button type="button" className="btn coral sm" disabled onClick={() => onOpenAiChat()}>
            <span lang={locale}><IconText text={tx(["🤖 IA em preparação","🤖 AI in preparation","🤖 IA en preparación"])}/></span></button>
          <button
            type="button"
            className="btn light sm"
            disabled onClick={() => onOpenRoute('familia:mensagem')}
          >
            <span lang={locale}><IconText text={tx(["💌 Mensagens em preparação","💌 Messaging in preparation","💌 Mensajes en preparación"])}/></span></button>
        </div>
      </div>
    </div>
  );
};
