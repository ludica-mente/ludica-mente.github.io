import './library-launch.css';
import { IconText, PortalIcon, SectionIcon, type PortalIconName } from './PortalIcon';
import {controlText,ageText} from "../utils/controlLocale";
import { filterText } from '../utils/interfaceText';
import { useText,usePortal } from './PortalPreferences';
import React, { useRef, useState } from 'react';
import { resolveReading } from '../utils/readingMaterial';
import { ReadingActions } from './ReadingActions';
import { PDF_CATALOG } from '../data/pdfCatalog';
import { approvedPdfRecords } from '../utils/pdfLibrary';
import { LibraryCollectionPicker } from './LibraryCollectionPicker';
import { PageGuide } from './PageGuide';
import {
  AREAS,
  ARTIGOS,
  CARTILHAS,
  ESTUDOS_BASE,
  MARCOS,
  TEMAS_AP,
  TIPOS_AP,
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
  onChangeTipo: (t: string) => void;
  remoteArtigos: RemoteArtigo[];
  remoteEstudos: RemoteEstudo[];
  remoteCartilhas: RemoteCartilha[];
  remoteVideos: RemoteVideo[];
  readIds: string[];
  onOpenModalItem: (
    kind: 'artigo' | 'estudo' | 'cartilha' | 'artigo-remoto' | 'estudo-remoto' | 'cartilha-remota',
    id: string
  ) => void;
  onOpenTool: (toolId: string) => void;
  onOpenCollection: (view: 'materials'|'videos') => void;
}

const filterIcons:Record<string,PortalIconName>={todos:'list',psicologia:'heart',psicopedagogia:'school',neurodiversidade:'infinity',brincar:'play',idade:'people',ler:'notebook',estudo:'document',assistir:'video',baixar:'download',pdf:'document'};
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
  tipo,
  query,
  onQueryChange: setQuery,
  onOpenPdf,
  onChangeTema,
  onChangeTipo,
  remoteArtigos,
  remoteEstudos,
  remoteCartilhas,
  remoteVideos,
  readIds,
  onOpenModalItem,
  onOpenTool,
  onOpenCollection,
}) => {
  const tx=useText(); const {locale}=usePortal();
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

  const areaObj = AREAS[tema as keyof typeof AREAS];
  const nomeTema = tx(filterText[tema] || filterText.todos);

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
      meta: ['PDF', pdf.author, ...pdf.tags],
    })),
    ...remoteVideos.map((v) => ({
      key: `vid-${v.id}`,
      id: v.id,
      kind: 'video' as const,
      tipo: 'assistir',
      area: v.area,
      e: '🎬',
      titulo: v.titulo,
      resumo: v.descricao || 'Vídeo educativo.',
      meta: [AREAS[v.area]?.nome || v.area, v.duracao || 'Vídeo'],
      link: v.link,
    })),
  ];

  const filtered =
    tema === 'idade'
      ? []
      : items.filter(
          (x) => (tema === 'todos' || x.area === tema) && (tipo === 'todos' || x.tipo === tipo) &&
            (!searchTerm || normalizeSearch([x.titulo, x.resumo, ...x.meta].join(' ')).includes(searchTerm))
        );

  const mostraMarcos = tema === 'idade' && (tipo === 'todos' || tipo === 'ler');
  const mostraCardMarcos = !searchTerm && tema === 'todos' && (tipo === 'todos' || tipo === 'ler');
  const marcoAtual = MARCOS.find((m) => m.id === idadeSel) || MARCOS[0];

  return (
    <section className="page inner-hub learn-hub" aria-label={tx(["Aprender","Learn","Aprender"])}>
      <div
        className="banner"
        style={{
          background: areaObj
            ? `var(--${areaObj.cor}-l)`
            : tema === 'idade'
              ? 'var(--sun-l)'
              : 'linear-gradient(135deg, var(--sky-l), var(--lav-l))',
        }}
      >
        <span className="big"><PortalIcon name="book"/></span>
        <div>
          <h1 lang={locale}>{tx(["Explore e aprenda","Explore and learn","Explora y aprende"])}</h1>
          <p>
            {tema === 'todos'
              ? tx(['Encontre materiais educativos, estudos e orientações. Escolha o acervo para ler PDFs ou assistir a vídeos e playlists.','Find educational materials, studies and guidance. Choose a collection to read PDFs or watch videos and playlists.','Encuentra materiales educativos, estudios y orientaciones. Elige una colección para leer PDF o ver vídeos y listas.'])
              : `${nomeTema}${areaObj ? ' — ' + areaObj.desc : ''}`}
          </p>
        </div>
      </div>

      <LibraryCollectionPicker onSelect={onOpenCollection}/>
      <PageGuide steps={[
        {id:"learn-filters",icon:"search",label:["Buscar por tema ou formato","Search by topic or format","Buscar por tema o formato"]},
        {id:mostraMarcos?"learn-milestones":"learn-results",icon:"book",label:["Ver materiais","See materials","Ver materiales"]},
      ]}/>
      <section className="filtros inner-panel" aria-labelledby="learn-filters"><h2 id="learn-filters" lang={locale} className="page-guide-target" tabIndex={-1}>{tx(["Encontre o que precisa","Find what you need","Encuentra lo que necesitas"])}</h2>
        {tema !== 'idade' && <label className="launch-collection-search">
          <span>{tx(['Buscar em Aprender','Search learning resources','Buscar recursos de aprendizaje'])}</span>
          <input ref={searchInput} type="search" value={query} maxLength={160} onChange={e => setQuery(e.target.value)}
            placeholder={tx(['Ex.: rotina, escola ou leitura','E.g. routine, school or reading','Ej.: rutina, escuela o lectura'])}/>
        </label>}
        {(query || tema !== 'todos' || tipo !== 'todos') && <button type="button" className="btn ghost sm launch-collection-reset" onClick={resetFilters}>
          {tx(['Limpar busca e filtros','Clear search and filters','Limpiar búsqueda y filtros'])}
        </button>}
        <p className="rot" lang={locale}>{tx(["Tema","Topic","Tema"])}</p>
        <div className="chips" lang={locale} role="group" aria-label={tx(["Filtrar por tema","Filter by topic","Filtrar por tema"])}>
          {TEMAS_AP.map(([k, label]) => (
            <button
              key={k}
              type="button"
              className="chip"
              aria-pressed={k === tema}
              onClick={() => onChangeTema(k)}
            >
              <PortalIcon name={filterIcons[k]||"list"}/> {tx(filterText[k])}
            </button>
          ))}
        </div>

        <p className="rot" lang={locale}>{tx(["Tipo","Type","Tipo"])}</p>
        <div className="chips" lang={locale} role="group" aria-label={tx(["Filtrar por tipo","Filter by type","Filtrar por tipo"])}>
          {TIPOS_AP.map(([k, label]) => (
            <button
              key={k}
              type="button"
              className="chip"
              aria-pressed={k === tipo}
              onClick={() => onChangeTipo(k)}
            >
              <PortalIcon name={filterIcons[k]||"list"}/> {tx(filterText[k])}
            </button>
          ))}
        </div>
      </section>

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
      ) : tema === 'idade' ? (
        <div className="secao">
          <div className="vazio" style={{ padding: 26 }}>
            <span lang={locale}>{tx(["Use o filtro Ler para visualizar os marcos por idade.","Use the Read filter to view age milestones.","Usa el filtro Leer para ver los hitos por edad."])}</span><br />
            <button
              type="button"
              className="btn sun sm"
              style={{ marginTop: 10 }}
              onClick={() => onChangeTipo('ler')}
            >
              <span lang={locale}><IconText text={tx(["📝 Ver os marcos por idade","📝 View milestones by age","📝 Ver hitos por edad"])}/></span></button>
          </div>
        </div>
      ) : (
        <section className="inner-panel learn-results-panel" aria-labelledby="learn-results"><h2 id="learn-results" lang={locale} className="page-guide-target" tabIndex={-1}>{tx(["Materiais e estudos","Materials and studies","Materiales y estudios"])}</h2>
          <p className="contagem-ap" role="status">
            <span lang={locale}>{filtered.length===1?controlText(locale,'1 conteúdo'):tx([`${filtered.length} conteúdos`,`${filtered.length} items`,`${filtered.length} contenidos`])}</span>
          </p>
          <div className="grid library-grid launch-collection-grid">
            {mostraCardMarcos ? (
              <button
                type="button"
                className="card"
                style={{ background: 'var(--sun-l)' }}
                onClick={() => onChangeTema('idade')}
              >
                <span className="ico" style={{ background: 'var(--card)' }}><PortalIcon name="notebook"/></span>
                <h3><span lang={locale}>{tx(["Desenvolvimento por idade","Development by age","Desarrollo por edad"])}</span></h3>
                <p><span lang={locale}>{tx(["O que esperar em cada fase, de 1 a 10 anos.","What to expect at each stage, ages 1 to 10.","Qué esperar en cada etapa, de 1 a 10 años."])}</span></p>
                <div className="meta-inline">
                  <span><span lang={locale}>{tx(["Marcos CDC","CDC milestones","Hitos de los CDC"])}</span></span>
                  <span aria-hidden="true">·</span>
                  <span><span lang={locale}><PortalIcon name="notebook"/> {tx(["Ler","Read","Leer"])}</span></span>
                </div>
              </button>
            ) : null}

            {filtered.map((item) => {
              const ar = AREAS[item.area as keyof typeof AREAS] || AREAS.psicologia;
              if (item.kind === 'pdf') return (
                <article key={item.key} className="card">
                  <span className="ico" style={{ background: `var(--${ar.cor}-l)` }}><PortalIcon name="document"/></span>
                  <h3 lang="pt-BR">{item.titulo}</h3>
                  <p lang="pt-BR">{item.resumo}</p>
                  <div className="meta-inline"><span>PDF</span><span lang="pt-BR">{item.meta[1]}</span></div>
                  <button type="button" className="btn ghost sm" onClick={() => onOpenPdf(item.id)}>
                    <PortalIcon name="document"/> {tx(['Abrir PDF','Open PDF','Abrir PDF'])}
                  </button>
                </article>
              );
              if (item.kind === 'video') {
                return (
                  <a
                    key={item.key}
                    href={item.link}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="card click"
                    style={{ textDecoration: 'none' }}
                  >
                    <span className="ico" style={{ background: `var(--${ar.cor}-l)` }}>
                      <SectionIcon symbol={item.e}/>
                    </span>
                    <h3 lang="pt-BR">{item.titulo}</h3>
                    <p lang="pt-BR">{item.resumo}</p>
                    <div className="meta-inline">
                      {item.meta.map((m, idx) => (
                        <React.Fragment key={m}>
                          {idx > 0 ? <span aria-hidden="true">·</span> : null}
                          <span>{m}</span>
                        </React.Fragment>
                      ))}
                    </div>
                  </a>
                );
              }
              const material = resolveReading({kind: item.kind, id: item.id}, remoteArtigos, remoteEstudos, remoteCartilhas);
              return (
                <div key={item.key} className="card">
                  <span className="ico" style={{ background: `var(--${ar.cor}-l)` }}>
                    <SectionIcon symbol={item.e}/>
                  </span>
                  <h3 lang="pt-BR">{item.titulo}</h3>
                  <p lang="pt-BR">{item.resumo}</p>
                  <div className="meta-inline">
                    {item.meta.map((m, idx) => (
                      <React.Fragment key={m}>
                        {idx > 0 ? <span aria-hidden="true">·</span> : null}
                        <span>{m}</span>
                      </React.Fragment>
                    ))}
                  </div>
                  {material && <ReadingActions material={material} onOpen={() => onOpenModalItem(item.kind, item.id)} />}
                </div>
              );
            })}

            {filtered.length === 0 && !mostraCardMarcos ? (
              <div className="vazio" style={{ padding: 26 }}>
                <span lang={locale}>{tx(["Nenhum material encontrado. Tente outro termo ou limpe os filtros.","No materials found. Try another term or clear the filters.","No se encontraron materiales. Prueba otro término o limpia los filtros."])}</span></div>
            ) : null}
          </div>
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
