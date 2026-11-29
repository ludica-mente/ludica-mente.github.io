import type { PdfCatalogRecord } from '../utils/pdfLibrary';

// Only add reviewed, authorized public records here. Drafts, Drive IDs, and private files
// stay in the private project inventory. No remote access or personal data.
export const PDF_CATALOG: readonly PdfCatalogRecord[] = [];
