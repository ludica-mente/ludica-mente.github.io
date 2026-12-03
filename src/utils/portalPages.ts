import {
  ATIVIDADES_PRATICAS,
  AtividadePratica,
  LIVROS_RECOMENDADOS,
  PLATFORM_PAGES,
  PortalPageId,
  REDE_APOIO_BASE,
  RedeApoioItem,
} from '../data/pagesData';
import { ARTIGOS, AreaId, CARTILHAS, ESTUDOS_BASE } from '../data/portalData';
import { PDF_CATALOG } from '../data/pdfCatalog';
import { approvedPdfRecords, type PdfCatalogRecord } from './pdfLibrary';

export interface LibraryDisplayItem {
  id: string;
  kind: 'artigo' | 'livro' | 'estudo' | 'cartilha' | 'video' | 'pdf';
  area: AreaId;
  titulo: string;
  resumo: string;
  meta: string;
  route?: string;
  link?: string;
  autor?: string;
  porQueLer?: string;
  keywords?: string;
  cover?: string;
}

export interface FamilyRecommendationProfile {
  idade: '0-3' | '4-6' | '7-11' | '12+';
  desafio: 'crises' | 'telas' | 'autismo' | 'tdah' | 'escola' | 'emocoes';
}

export interface PageReachRaw {
  pageId: string;
  visualizacoes?: number;
  interacoes?: number;
  atualizadoEm?: number;
}

export interface PageIndicatorRow {
  pageId: PortalPageId;
  titulo: string;
  subtitulo: string;
  grupo: string;
  visualizacoes: number;
  interacoes: number;
  totalEngajamento: number;
}

export function isPortalPageId(value: string | null | undefined): value is PortalPageId {
  if (!value) return false;
  return PLATFORM_PAGES.some((p) => p.id === value);
}

function normalize(text: string): string {
  return String(text || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
}

export function filterLibraryItems(
  items: LibraryDisplayItem[],
  opts: {
    kind?: LibraryDisplayItem['kind'] | 'todos';
    area?: AreaId | 'todos';
    query?: string;
  }
): LibraryDisplayItem[] {
  const q = normalize(opts.query || '').trim();
  return items.filter((item) => {
    if (opts.kind && opts.kind !== 'todos' && item.kind !== opts.kind) return false;
    if (opts.area && opts.area !== 'todos' && item.area !== opts.area) return false;
    if (!q) return true;
    const hay = normalize(`${item.titulo} ${item.resumo} ${item.meta} ${item.autor || ''} ${item.keywords || ''}`);
    return hay.includes(q);
  });
}

export function buildAllLibraryItems(dynamic?: {
  artigos?: Array<{ id: string; area: AreaId; titulo: string; resumo: string; idade?: string }>;
  estudos?: Array<{ id: string; area: AreaId; titulo: string; resumo: string; autor?: string; ano?: string }>;
  cartilhas?: Array<{ id: string; area: AreaId; titulo: string; resumo: string }>;
  videos?: Array<{ id: string; area: AreaId; titulo: string; link: string; descricao?: string }>;
}, pdfs: readonly PdfCatalogRecord[] = PDF_CATALOG): LibraryDisplayItem[] {
  const list: LibraryDisplayItem[] = [
    ...ARTIGOS.map((a) => ({
      id: a.id,
      kind: 'artigo' as const,
      area: a.area,
      titulo: a.titulo,
      resumo: a.resumo,
      meta: `Artigo · ${a.idade}`,
      route: `artigo:${a.id}`,
    })),
    ...LIVROS_RECOMENDADOS.map((l) => ({
      id: l.id,
      kind: 'livro' as const,
      area: l.area,
      titulo: l.titulo,
      resumo: l.resumo,
      meta: `Livro indicado · ${l.publico}`,
      autor: l.autor,
      porQueLer: l.porQueLer,
    })),
    ...ESTUDOS_BASE.map((e) => ({
      id: e.id,
      kind: 'estudo' as const,
      area: e.area,
      titulo: e.titulo,
      resumo: e.resumo,
      meta: `Estudo · ${e.autor} (${e.ano})`,
      route: `estudo:${e.id}`,
    })),
    ...CARTILHAS.map((c) => ({
      id: c.id,
      kind: 'cartilha' as const,
      area: c.area,
      titulo: c.titulo,
      resumo: c.resumo,
      meta: 'Cartilha para ler ou baixar',
      route: `cartilha:${c.id}`,
    })),
  ];

  if (dynamic?.artigos) {
    for (const a of dynamic.artigos) {
      list.push({
        id: a.id,
        kind: 'artigo',
        area: a.area,
        titulo: a.titulo,
        resumo: a.resumo,
        meta: `Artigo novo · ${a.idade || 'Famílias'}`,
        route: `artigo-remoto:${a.id}`,
      });
    }
  }
  if (dynamic?.estudos) {
    for (const e of dynamic.estudos) {
      list.push({
        id: e.id,
        kind: 'estudo',
        area: e.area,
        titulo: e.titulo,
        resumo: e.resumo,
        meta: `Estudo novo · ${e.autor || 'Equipe'} ${e.ano || ''}`.trim(),
        route: `estudo-remoto:${e.id}`,
      });
    }
  }
  if (dynamic?.cartilhas) {
    for (const c of dynamic.cartilhas) {
      list.push({
        id: c.id,
        kind: 'cartilha',
        area: c.area,
        titulo: c.titulo,
        resumo: c.resumo,
        meta: 'Cartilha publicada',
        route: `cartilha-remota:${c.id}`,
      });
    }
  }
  if (dynamic?.videos) {
    for (const v of dynamic.videos) {
      list.push({
        id: v.id,
        kind: 'video',
        area: v.area,
        titulo: v.titulo,
        resumo: v.descricao || 'Vídeo educativo selecionado pela equipe.',
        meta: 'Vídeo educativo',
        link: v.link,
      });
    }
  }

  for (const pdf of approvedPdfRecords(pdfs)) list.push({
    id: pdf.id, kind: 'pdf', area: pdf.area, titulo: pdf.title,
    resumo: pdf.audience, meta: `PDF · ${pdf.pages} p. · ${pdf.version}${pdf.bytes ? ` · ${(pdf.bytes / 1048576).toFixed(1).replace(".", ",")} MB` : ""}`, autor: pdf.author,
    cover: pdf.cover === `capas/${pdf.id}.jpg` ? pdf.cover : undefined,
    keywords: `${pdf.source} ${pdf.language} ${pdf.tags.join(' ')}`, route: `pdf:${pdf.id}`,
  });
  return list;
}

export function filterSupportNetwork(
  items: RedeApoioItem[],
  opts: {
    categoria?: RedeApoioItem['categoria'] | 'todos';
    query?: string;
  }
): RedeApoioItem[] {
  const q = normalize(opts.query || '').trim();
  return items.filter((item) => {
    if (opts.categoria && opts.categoria !== 'todos' && item.categoria !== opts.categoria) {
      return false;
    }
    if (!q) return true;
    return normalize(`${item.nome} ${item.especialidade} ${item.cidade} ${item.contato} ${item.descricao}`).includes(q);
  });
}

export function filterPracticalActivities(
  items: AtividadePratica[] = ATIVIDADES_PRATICAS,
  idade: 'todos' | '2-5' | '6-9' | '10+' = 'todos'
): AtividadePratica[] {
  if (idade === 'todos') return items;
  return items.filter((a) => a.idade === 'todas' || a.idade === idade);
}

export function buildIndividualizedRecommendations(profile: FamilyRecommendationProfile): {
  titulo: string;
  resumo: string;
  passos: Array<{ label: string; route: string }>;
} {
  const mapByChallenge: Record<
    FamilyRecommendationProfile['desafio'],
    { titulo: string; resumo: string; passos: Array<{ label: string; route: string }> }
  > = {
    crises: {
      titulo: 'Trilha de Acolhimento em Crises e Sobrecarga',
      resumo: 'Sequência focada em prevenção antes da crise, proteção segura durante e reconexão afetiva depois.',
      passos: [
        { label: 'Artigo: Quando a emoção transborda', route: 'artigo:crise' },
        { label: 'Cartilha de bolso: Guia da crise', route: 'cartilha:c-crise' },
        { label: 'Ferramenta: Respire com Ludi', route: 'crianca:respirar' },
        { label: 'Página: Saúde emocional', route: 'pagina:saude-emocional' },
      ],
    },
    telas: {
      titulo: 'Trilha de Controle Parental e Uso Saudável de Telas',
      resumo: 'Combinados claros sem punição, limites recomendados pela SBP e transições tranquilas com Timer Visual.',
      passos: [
        { label: 'Estudo SBP: Tempo de tela por idade', route: 'estudo:est-telas-sbp' },
        { label: 'Artigo: Limites com afeto', route: 'artigo:limites' },
        { label: 'Ferramenta: Timer Visual para transições', route: 'crianca:timer' },
        { label: 'Página: Atividades práticas (Ritual dos 5 min)', route: 'pagina:atividades-praticas' },
      ],
    },
    autismo: {
      titulo: 'Trilha de Apoio Familiar no Espectro Autista',
      resumo: 'Previsibilidade no dia a dia, comunicação alternativa (CAA) sem mitos e garantia de direitos.',
      passos: [
        { label: 'Página: Autismo — Informação e apoio', route: 'pagina:autismo' },
        { label: 'Estudo técnico: CAA não atrasa a fala', route: 'estudo:est-caa-fala' },
        { label: 'Ferramenta: Prancha de comunicação', route: 'crianca:prancha' },
        { label: 'Página: Inclusão e direitos (CIPTEA / Lei 12.764)', route: 'pagina:inclusao' },
      ],
    },
    tdah: {
      titulo: 'Trilha de Organização e Funcionamento Executivo (TDAH)',
      resumo: 'Estratégias para atenção sustentada, estação de estudos em blocos curtos e parceria escolar.',
      passos: [
        { label: 'Página: TDAH e funções executivas', route: 'pagina:tdah' },
        { label: 'Artigo: Atenção e concentração', route: 'artigo:atencao' },
        { label: 'Cartilha: Rotina de estudos em casa', route: 'cartilha:c-estudos' },
        { label: 'Ferramenta: Rotina visual diária', route: 'crianca:rotina' },
      ],
    },
    escola: {
      titulo: 'Trilha de Parceria Família e Escola',
      resumo: 'Como organizar reunião com a escola, solicitar PEI e apoiar a aprendizagem em casa.',
      passos: [
        { label: 'Página: Ambiente escolar (guia PEI)', route: 'pagina:ambiente-escolar' },
        { label: 'Artigo: Família e escola — uma parceria', route: 'artigo:escola' },
        { label: 'Artigo: A leitura começa antes de ler', route: 'artigo:leitura' },
        { label: 'Página: Inclusão e legislação escolar', route: 'pagina:inclusao' },
      ],
    },
    emocoes: {
      titulo: 'Trilha de Educação Emocional e Vínculo',
      resumo: 'Como dar nome ao que a criança sente, lidar com ansiedade e fortalecer o cuidado de quem cuida.',
      passos: [
        { label: 'Artigo: Dar nome ao que se sente', route: 'artigo:nomear' },
        { label: 'Artigo: Ansiedade na infância', route: 'artigo:ansiedade' },
        { label: 'Ferramenta: Termômetro das emoções', route: 'crianca:emocoes' },
        { label: 'Artigo: E quem cuida de quem cuida?', route: 'artigo:cuidador' },
      ],
    },
  };

  const base = mapByChallenge[profile.desafio];
  const ageNote =
    profile.idade === '0-3'
      ? 'Indicado para primeira infância (0 a 3 anos): priorize brincadeiras sensoriais e zero telas passivas.'
      : profile.idade === '4-6'
        ? 'Indicado para 4 a 6 anos: combine apoio visual com histórias sociais e limite máximo de 1h de tela mediada.'
        : profile.idade === '7-11'
          ? 'Indicado para 7 a 11 anos: fortaleça autonomia na rotina de estudos e combinados visuais claros.'
          : 'Indicado para 12+ anos: construa combinados compartilhados de sono, estudos e saúde digital.';

  return {
    titulo: base.titulo,
    resumo: `${base.resumo} ${ageNote}`,
    passos: base.passos,
  };
}

export function computeEducationalIndicators(input: {
  reachDocs: PageReachRaw[];
  totalCatalogItems: number;
  remotePublishedCount: number;
  readCount: number;
  completedPracticesCount: number;
  eventsCount: number;
  supportNodesCount?: number;
}): {
  rows: PageIndicatorRow[];
  totalViews: number;
  totalInteractions: number;
  topPage: PageIndicatorRow | null;
  totalCatalogItems: number;
  remotePublishedCount: number;
  readCount: number;
  completedPracticesCount: number;
  eventsCount: number;
  supportNodesCount: number;
} {
  const byId = new Map<string, PageReachRaw>();
  for (const r of input.reachDocs) {
    byId.set(r.pageId, r);
  }

  const rows: PageIndicatorRow[] = PLATFORM_PAGES.map((p) => {
    const raw = byId.get(p.id);
    const visualizacoes = Math.max(0, Number(raw?.visualizacoes || 0));
    const interacoes = Math.max(0, Number(raw?.interacoes || 0));
    return {
      pageId: p.id,
      titulo: p.titulo,
      subtitulo: p.subtitulo,
      grupo: p.grupo,
      visualizacoes,
      interacoes,
      totalEngajamento: visualizacoes + interacoes,
    };
  });

  const totalViews = rows.reduce((acc, r) => acc + r.visualizacoes, 0);
  const totalInteractions = rows.reduce((acc, r) => acc + r.interacoes, 0);
  const sorted = [...rows].sort((a, b) => b.totalEngajamento - a.totalEngajamento);
  const topPage = sorted[0] && sorted[0].totalEngajamento > 0 ? sorted[0] : null;

  return {
    rows,
    totalViews,
    totalInteractions,
    topPage,
    totalCatalogItems: input.totalCatalogItems,
    remotePublishedCount: input.remotePublishedCount,
    readCount: input.readCount,
    completedPracticesCount: input.completedPracticesCount,
    eventsCount: input.eventsCount,
    supportNodesCount: input.supportNodesCount ?? REDE_APOIO_BASE.length,
  };
}
