import { AREAS, type AreaId } from '../data/portalData';

export interface PdfCatalogRecord {
  id: string;
  title: string;
  author: string;
  source: string;
  area: AreaId;
  audience: string;
  language: string;
  version: string;
  pages: number;
  tags: readonly string[];
  status: 'draft' | 'review' | 'approved';
  rights: 'pending' | 'authorized';
  asset: string;
  cover?: string;
  bytes?: number;
}
export const MAX_PDF_BYTES = 25 * 1024 * 1024;
// Only approved, explicitly authorized, same-origin static assets enter the public catalogue.
export function canPublishPdf(record: PdfCatalogRecord): boolean {
  return record.status === 'approved' && record.rights === 'authorized' &&
    /^[a-z0-9-]+$/.test(record.id) && /^materiais\/[a-z0-9][a-z0-9-]*\.pdf$/.test(record.asset) &&
    [record.title, record.author, record.source, record.area, record.audience, record.language, record.version].every(x => x.trim().length > 0) &&
    Object.hasOwn(AREAS, record.area) && Number.isInteger(record.pages) && record.pages > 0;
}
export function isPdfHeader(bytes: Uint8Array): boolean {
  return bytes.length >= 5 && bytes[0] === 37 && bytes[1] === 80 && bytes[2] === 68 && bytes[3] === 70 && bytes[4] === 45;
}
// Original technical specimen, not an educational or clinical publication.
// ASCII keeps PDF cross-reference byte offsets deterministic.
export function createDemoPdf(): Uint8Array {
  const streams = [
    'BT /F1 24 Tf 50 760 Td (Ludicamente) Tj 0 -40 Td /F1 16 Tf (Demonstracao tecnica do leitor PDF) Tj 0 -32 Td /F1 12 Tf (Pagina 1 de 2. Exemplo sem conteudo clinico.) Tj 0 -24 Td (Use o leitor nativo para navegar e ampliar.) Tj ET',
    'BT /F1 24 Tf 50 760 Td (Pagina 2 de 2) Tj 0 -40 Td /F1 12 Tf (Exemplo de download e impressao.) Tj 0 -24 Td (Nenhum documento privado foi publicado.) Tj ET'
  ];
  const objects = [
    '<< /Type /Catalog /Pages 2 0 R >>',
    '<< /Type /Pages /Kids [3 0 R 4 0 R] /Count 2 >>',
    '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 5 0 R >> >> /Contents 6 0 R >>',
    '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 5 0 R >> >> /Contents 7 0 R >>',
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>',
    ...streams.map(s => '<< /Length ' + s.length + ' >>\nstream\n' + s + '\nendstream')
  ];
  let pdf = '%PDF-1.4\n';
  const offsets = [0];
  objects.forEach((object, i) => {
    offsets.push(pdf.length);
    pdf += (i + 1) + ' 0 obj\n' + object + '\nendobj\n';
  });
  const start = pdf.length;
  pdf += 'xref\n0 ' + offsets.length + '\n0000000000 65535 f \n' +
    offsets.slice(1).map(x => String(x).padStart(10, '0') + ' 00000 n \n').join('') +
    'trailer\n<< /Size ' + offsets.length + ' /Root 1 0 R >>\nstartxref\n' + start + '\n%%EOF\n';
  return new TextEncoder().encode(pdf);
}

export function approvedPdfRecords(records: readonly PdfCatalogRecord[]): PdfCatalogRecord[] {
  const ids = new Set<string>();
  return records.filter(record => { if (!canPublishPdf(record) || ids.has(record.id)) return false; ids.add(record.id); return true; });
}
