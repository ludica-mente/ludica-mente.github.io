import { PLATFORM_PAGES, type PortalPageId } from '../data/pagesData';
import { PDF_CATALOG } from '../data/pdfCatalog';
import { approvedPdfRecords, type PdfCatalogRecord } from './pdfLibrary';
import { ARTIGOS, ESTUDOS_BASE, CARTILHAS, FERRAMENTAS, SECOES_FAM, TIPOS_AP, FAQ, GLOSSARIO } from '../data/portalData';
export type MainTab = 'inicio' | 'paginas' | 'aprender' | 'crianca' | 'familia' | 'sobre' | 'admin';
type ContentKind = 'artigo' | 'estudo' | 'cartilha';
export type RouteState = {tab: MainTab; page: PortalPageId | null; pdfId?: string; libraryView?: 'materials'|'videos'; tool: string | null; section: string | null; item: number | null; returnHash?: string; filter: string; modal: {kind:'busca'} | {kind:ContentKind;id:string} | null};
const home = (): RouteState => ({tab:'inicio',page:null,tool:null,section:null,item:null,filter:'todos',modal:null});
const contents = {artigo: ARTIGOS, estudo: ESTUDOS_BASE, cartilha: CARTILHAS};
export function parseHash(hash: string, pdfs: readonly PdfCatalogRecord[] = PDF_CATALOG): RouteState {
  const result = home();
  const [path, query] = hash.split('?', 2);
  const base = new URLSearchParams(query || '').get('from');
  // A return route may be a plain local tab only, never an external URL or nested overlay.
  const safeBase = base && /^#(?:inicio|paginas|orientacoes|aprender|crianca|familia|sobre|responsaveis)(?:\/[a-zA-Z0-9-]+){0,2}$/.test(base) ? base : null;
  const background = safeBase ? parseHash(safeBase, pdfs) : null;
  let parts: string[];
  try { parts = path.replace(/^#\/?/, '').split('/').map(decodeURIComponent); } catch { return result; }
  const [rawTab, sub, id] = parts;
  const tab = rawTab === 'orientacoes' ? 'paginas' : rawTab === 'responsaveis' ? 'sobre' : rawTab;
  if (tab === 'busca' && parts.length === 1) return {...(background || result),returnHash:safeBase || '#inicio',modal:{kind:'busca'}};
  if (tab === 'conteudo' && parts.length === 3 && Object.hasOwn(contents,sub)) {
    const kind = sub as ContentKind;
    if (contents[kind].some(x=>x.id===id)) return {...(background || {...result,tab:'aprender' as const}),returnHash:safeBase || '#aprender',modal:{kind,id}};
    return {...result,tab:'aprender'};
  }
  if (!['inicio','paginas','aprender','crianca','familia','sobre','admin'].includes(tab)) return result;
  result.tab=tab as MainTab;
  if (tab==='paginas' && parts.length===2 && PLATFORM_PAGES.some(p=>p.id===sub)) result.page=sub as PortalPageId;
  if (tab==='paginas' && parts.length===3 && sub==='biblioteca-digital' && id==='videos') { result.page='biblioteca-digital'; result.libraryView='videos'; }
  else if (tab==='paginas' && parts.length===3 && sub==='biblioteca-digital' && approvedPdfRecords(pdfs).some(p=>p.id===id)) { result.page='biblioteca-digital'; result.pdfId=id; }
  if (tab==='crianca' && parts.length===2 && FERRAMENTAS.some(x=>x.id===sub)) result.tool=sub;
  if (tab==='familia' && parts.length<=3 && SECOES_FAM.some(x=>x.id===sub)) {
    result.section=sub;
    const max=sub==='duvidas'?FAQ.length:sub==='glossario'?GLOSSARIO.length:0;
    if (/^\d+$/.test(id||'') && Number(id)<max) result.item=Number(id);
  }
  if (tab==='aprender' && parts.length===2 && (sub==='favoritos'||TIPOS_AP.some(x=>x[0]===sub))) result.filter=sub;
  // Legacy audiovisual URLs now resolve to the same thematic video collection.
  if (tab==='aprender' && parts.length===2 && sub==='assistir') {result.tab='paginas';result.page='biblioteca-digital';result.libraryView='videos';}
  return result;
}
export function catalogRouteToHash(route: string, pdfs: readonly PdfCatalogRecord[] = PDF_CATALOG): string | null {
  const [kind,id,detail] = route.split(':');
  if (kind==='pdf') return !detail && route.split(':').length===2 && approvedPdfRecords(pdfs).some(p=>p.id===id) ? `#paginas/biblioteca-digital/${id}` : null;
  if (kind==='pagina' && id==='biblioteca-digital' && detail==='videos' && route.split(':').length===3) return '#paginas/biblioteca-digital/videos';
  if (kind==='pagina') return PLATFORM_PAGES.some(x=>x.id===id)?`#paginas/${id}`:null;
  if (Object.hasOwn(contents,kind)) return contents[kind as ContentKind].some(x=>x.id===id)?`#conteudo/${kind}/${id}`:null;
  if (kind==='crianca' && FERRAMENTAS.some(x=>x.id===id)) return `#crianca/${id}`;
  if (kind==='familia' && SECOES_FAM.some(x=>x.id===id)) return `#familia/${id}${(id==='duvidas'||id==='glossario')&&/^\d+$/.test(detail||'')?`/${detail}`:''}`;
  if (kind==='aprender' && id==='assistir' && route.split(':').length===2) return '#paginas/biblioteca-digital/videos';
  if (kind==='aprender' && (id==='favoritos'||TIPOS_AP.some(x=>x[0]===id))) return `#aprender/${id}`;
  return null;
}

export function overlayHash(hash: string, current: string): string {
  if (!/^#(?:busca|conteudo\/)/.test(hash)) return hash;
  const state = parseHash(current);
  const base = state.modal ? state.returnHash : current;
  if (!base || !/^#(?:inicio|paginas|orientacoes|aprender|crianca|familia|sobre|responsaveis)(?:\/[a-zA-Z0-9-]+){0,2}$/.test(base)) return hash;
  return `${hash}?from=${encodeURIComponent(base)}`;
}
