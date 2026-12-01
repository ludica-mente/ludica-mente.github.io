import {aliasesFor,oneEdit,wordMatch} from './localSearchTerms';
import type { Locale } from './locale';
import { PDF_CATALOG } from '../data/pdfCatalog';
import { approvedPdfRecords, type PdfCatalogRecord } from './pdfLibrary';
import { localizedSearchDoc, searchAliases } from './searchLocale';
import {
  ARTIGOS,
  CARTILHAS,
  DIREITOS,
  ESTUDOS_BASE,
  FAQ,
  FERRAMENTAS,
  GLOSSARIO,
  HISTORIAS,
  SECOES_FAM,
} from '../data/portalData';
import {
  ATIVIDADES_PRATICAS,
  LIVROS_RECOMENDADOS,
  OFICINAS_CURSOS,
  PLATFORM_PAGES,
  REDE_APOIO_BASE,
} from '../data/pagesData';

export type KnowledgeItemKind =
  | 'pagina'
  | 'artigo'
  | 'livro'
  | 'estudo'
  | 'cartilha'
  | 'pdf'
  | 'video'
  | 'ferramenta'
  | 'familia'
  | 'faq'
  | 'glossario'
  | 'direito';

export interface KnowledgeDoc {
  id: string;
  kind: KnowledgeItemKind;
  title: string;
  area?: string;
  summary: string;
  body: string;
  route: string;
  badge: string;
  language?: Locale;
  audience?: string;
}

export interface DynamicPortalContent {
  artigos?: Array<{ id: string; area: string; titulo: string; resumo: string; idade?: string; emoji?: string; conteudo: string }>;
  estudos?: Array<{ id: string; area: string; titulo: string; autor?: string; ano?: string; fonte?: string; resumo: string; conteudo: string; tags?: string }>;
  cartilhas?: Array<{ id: string; area: string; titulo: string; resumo: string; emoji?: string; conteudo: string }>;
  videos?: Array<{ id: string; area: string; titulo: string; link: string; descricao?: string; duracao?: string }>;
}

export function normalizeText(text: string): string {
  return String(text || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
}

function flattenBlocos(blocos?: Array<['p' | 'h' | 'dica', string] | ['ul', string[]]>): string {
  if (!blocos) return '';
  return blocos
    .map((b) => (b[0] === 'ul' ? b[1].join(' ') : b[1]))
    .join('\n');
}

export function buildKnowledgeCatalog(dynamic?: DynamicPortalContent, pdfs: readonly PdfCatalogRecord[] = PDF_CATALOG): KnowledgeDoc[] {
  const docs: KnowledgeDoc[] = [];

  for (const a of ARTIGOS) {
    docs.push({
      id: a.id,
      kind: 'artigo',
      title: a.titulo,
      area: a.area,
      summary: a.resumo,
      body: flattenBlocos(a.blocos),
      audience: a.idade,
      route: `artigo:${a.id}`,
      badge: `${a.e} Artigo`,
    });
  }

  for (const e of ESTUDOS_BASE) {
    docs.push({
      id: e.id,
      kind: 'estudo',
      title: e.titulo,
      area: e.area,
      summary: `${e.resumo} (${e.autor}, ${e.ano})`,
      body: `${e.fonte}. ${e.tags}. ${e.conteudo}`,
      route: `estudo:${e.id}`,
      badge: '📄 Estudo/Doc',
    });
  }

  for (const c of CARTILHAS) {
    docs.push({
      id: c.id,
      kind: 'cartilha',
      title: c.titulo,
      area: c.area,
      summary: c.resumo,
      body: flattenBlocos(c.blocos),
      route: `cartilha:${c.id}`,
      badge: `${c.e} Cartilha`,
    });
  }

  for (const d of DIREITOS) {
    docs.push({
      id: d.id,
      kind: 'direito',
      title: `${d.titulo} (${d.lei})`,
      summary: d.oque,
      body: `${d.quem} ${d.onde}`,
      route: 'familia:direitos',
      badge: `${d.e} Direito`,
    });
  }

  FAQ.forEach(([q, a], idx) => {
    docs.push({
      id: `faq-${idx}`,
      kind: 'faq',
      title: q,
      summary: a,
      body: a,
      route: `familia:duvidas:${idx}`,
      badge: '💬 Dúvida frequente',
    });
  });

  GLOSSARIO.forEach(([term, desc], idx) => {
    docs.push({
      id: `glos-${idx}`,
      kind: 'glossario',
      title: term,
      summary: desc,
      body: desc,
      route: `familia:glossario:${idx}`,
      badge: '📘 Glossário',
    });
  });

  for (const f of FERRAMENTAS) {
    docs.push({
      id: f.id,
      kind: 'ferramenta',
      title: f.t,
      summary: f.d,
      body: f.d,
      route: `crianca:${f.id}`,
      badge: `${f.e} Com a criança`,
    });
  }

  for (const h of HISTORIAS) {
    docs.push({
      id: `hist-${h.id}`,
      kind: 'ferramenta',
      title: `História social: ${h.titulo}`,
      summary: h.q.map((x) => x[1]).join(' '),
      body: h.q.map((x) => x[1]).join(' '),
      route: 'crianca:historias',
      badge: `${h.e} História social`,
    });
  }

  for (const s of SECOES_FAM) {
    docs.push({
      id: s.id,
      kind: 'familia',
      title: s.t,
      summary: s.d,
      body: s.d,
      route: `familia:${s.id}`,
      badge: `${s.e} Para a família`,
    });
  }

  for (const pg of PLATFORM_PAGES) {
    docs.push({
      id: `page-${pg.id}`,
      kind: 'pagina',
      title: pg.titulo,
      summary: `${pg.subtitulo} — ${pg.resumo}`,
      body: `${pg.titulo} ${pg.subtitulo} ${pg.resumo}`,
      route: `pagina:${pg.id}`,
      badge: `${pg.e} Página`,
    });
  }

  for (const liv of LIVROS_RECOMENDADOS) {
    docs.push({
      id: liv.id,
      kind: 'livro',
      title: liv.titulo,
      area: liv.area,
      summary: `${liv.autor} · ${liv.resumo}`,
      body: `${liv.autor} ${liv.publico} ${liv.resumo} ${liv.porQueLer}`,
      route: 'pagina:biblioteca-digital',
      badge: '📖 Livro',
    });
  }

  for (const ofi of OFICINAS_CURSOS) {
    docs.push({
      id: ofi.id,
      kind: 'pagina',
      title: `${ofi.formato}: ${ofi.titulo}`,
      area: ofi.area,
      summary: ofi.resumo,
      body: `${ofi.publico} ${ofi.modulos.join(' ')}`,
      route: 'pagina:formacao-familiar',
      badge: '🎓 Formação',
    });
  }

  for (const at of ATIVIDADES_PRATICAS) {
    docs.push({
      id: at.id,
      kind: 'pagina',
      title: `Atividade prática: ${at.titulo}`,
      area: at.area,
      summary: at.objetivo,
      body: `${at.passos.join(' ')} ${at.dicaControle}`,
      route: 'pagina:atividades-praticas',
      badge: '🧩 Prática',
    });
  }

  for (const rd of REDE_APOIO_BASE) {
    docs.push({
      id: rd.id,
      kind: 'pagina',
      title: `Rede de apoio: ${rd.nome}`,
      summary: `${rd.especialidade} (${rd.cidade})`,
      body: `${rd.descricao} ${rd.contato}`,
      route: 'pagina:rede-de-apoio',
      badge: '🏥 Rede de apoio',
    });
  }

  if (dynamic?.artigos) {
    for (const a of dynamic.artigos) {
      docs.push({
        id: a.id,
        kind: 'artigo',
        title: a.titulo,
        area: a.area,
        summary: a.resumo,
        body: a.conteudo,
        route: `artigo-remoto:${a.id}`,
        badge: `${a.emoji || '📝'} Artigo`,
      });
    }
  }

  if (dynamic?.estudos) {
    for (const e of dynamic.estudos) {
      docs.push({
        id: e.id,
        kind: 'estudo',
        title: e.titulo,
        area: e.area,
        summary: e.resumo,
        body: `${e.autor || ''} ${e.fonte || ''} ${e.tags || ''} ${e.conteudo}`,
        route: `estudo-remoto:${e.id}`,
        badge: '📄 Estudo/Doc',
      });
    }
  }

  if (dynamic?.cartilhas) {
    for (const c of dynamic.cartilhas) {
      docs.push({
        id: c.id,
        kind: 'cartilha',
        title: c.titulo,
        area: c.area,
        summary: c.resumo,
        body: c.conteudo,
        route: `cartilha-remota:${c.id}`,
        badge: `${c.emoji || '📥'} Cartilha`,
      });
    }
  }

  if (dynamic?.videos) {
    for (const v of dynamic.videos) {
      docs.push({
        id: v.id,
        kind: 'video',
        title: v.titulo,
        area: v.area,
        summary: v.descricao || 'Vídeo educativo do portal.',
        body: `${v.descricao || ''} ${v.link}`,
        route: 'aprender:assistir',
        badge: '🎬 Vídeo',
      });
    }
  }

  for (const pdf of approvedPdfRecords(pdfs)) docs.push({
    id: pdf.id, kind: 'pdf', title: pdf.title, area: pdf.area,
    summary: `${pdf.author} · ${pdf.audience} · PDF (${pdf.pages} p.)`,
    body: `${pdf.source} ${pdf.version} ${pdf.language} ${pdf.tags.join(' ')} PDF`, audience:pdf.audience,
    route: `pdf:${pdf.id}`, badge: 'PDF',
  });
  return docs;
}

export function searchPortalContent(
  queryText: string,
  catalog: KnowledgeDoc[],
  kindFilter?: KnowledgeItemKind | 'todos',
  maxResults = 8,
  locale: Locale = 'pt-BR',
  options: {area?:string;allTerms?:boolean;expand?:boolean;audience?:string;strictWords?:boolean} = {}
): KnowledgeDoc[] {
  const q = normalizeText(queryText).replace(/[^a-z0-9-]+/g,' ').trim();
  const stop=new Set(['de','do','da','dos','das','um','uma','os','as','em','no','na','para','por','com','que','como','the','and','for','with','what','how','el','la','los','las','del','con']);
  const all=[...new Set(q.split(/\s+/).filter(w=>w.length>=2&&!stop.has(w)))];
  if(options.strictWords&&all.length>24)return [];
  const terms=all.slice(0,24);
  const filtered = kindFilter && kindFilter !== 'todos'
    ? catalog.filter((d) => d.kind === kindFilter)
    : catalog;
  const seen=new Set<string>();
  const scoped=filtered.filter(d=>{const key=d.kind+':'+d.id+':'+d.route;if(seen.has(key)||options.area&&d.area!==options.area||options.audience&&d.audience!==options.audience)return false;seen.add(key);return true;});

  if (!terms.length) return (queryText.trim()?[]:scoped).slice(0, maxResults).map(d=>localizedSearchDoc(d,locale));

  const scored = scoped
    .map((doc) => {
      const localized=localizedSearchDoc(doc,locale);
      const titleNorm = normalizeText(doc.title+' '+localized.title);
      const summaryNorm = normalizeText(doc.summary+' '+localized.summary);
      const bodyNorm = normalizeText(doc.body);
      let score = 0;let matched=0;
      for (const term of terms) {
        const before=score;
        const match=(value:string)=>wordMatch(value,term)||(!options.strictWords&&term.length>=5&&!term.includes('-')&&value.includes(term));
        if (match(titleNorm)) score += wordMatch(titleNorm,term)?9:6;
        if (match(summaryNorm)) score += wordMatch(summaryNorm,term)?4:3;
        if (match(bodyNorm)) score += 1;
        if(locale!=='pt-BR'&&!options.strictWords)for(const [pt,en,es] of searchAliases){const alias=normalizeText(locale==='en'?en:es).split(/\s+/);if(alias.includes(term)){const keys=normalizeText(pt).split(/\s+/);if(keys.some(k=>titleNorm.includes(k)))score+=4;else if(keys.some(k=>summaryNorm.includes(k)))score+=2;else if(keys.some(k=>bodyNorm.includes(k)))score+=1;}}

        if(score===before&&options.expand){
          const aliases=aliasesFor(term);
          if(aliases.some(a=>wordMatch(titleNorm,a)))score+=4;
          else if(aliases.some(a=>wordMatch(summaryNorm,a)))score+=2;
          else if(aliases.some(a=>wordMatch(bodyNorm,a)))score+=1;
          else if(!term.includes('-')&&term.length>=5){
            const words=[...new Set(titleNorm.split(/[^a-z0-9]+/))];
            if(words.some(w=>oneEdit(term,w)))score+=2;
          }
        }
        if(score>before)matched++;
      }
      if(!matched||(options.allTerms&&matched!==terms.length))return {doc,score:0};
      const phrase=terms.join(' ');
      if(terms.length>1&&titleNorm.includes(phrase))score+=5;
      if(terms.length>1&&summaryNorm.includes(phrase))score+=2;
      score+=matched/terms.length*4;
      if(matched===terms.length)score+=2;
      if (doc.kind === 'estudo' || doc.kind === 'artigo') score += 0.2;
      return { doc, score };
    })
    .filter((item) => item.score >= 1)
    .sort((a, b) => b.score - a.score||a.doc.title.localeCompare(b.doc.title,locale)||a.doc.id.localeCompare(b.doc.id));

  return scored.slice(0, maxResults).map((x) => localizedSearchDoc(x.doc,locale));
}
