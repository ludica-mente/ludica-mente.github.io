import { cachedPdf } from '../utils/offlinePack';
import React, { useEffect, useRef, useState } from 'react';
import { usePortal, useText } from './PortalPreferences';
import { PortalIcon } from './PortalIcon';
import { PDF_CATALOG } from '../data/pdfCatalog';
import { approvedPdfRecords, createDemoPdf, isPdfHeader, MAX_PDF_BYTES } from '../utils/pdfLibrary';

type Selection = { title: string; filename: string; url: string; local: boolean; demo: boolean };
export function PdfLibrary({pdfId, onClosePublished}: {pdfId?: string; onClosePublished: () => void}) {
  const tx = useText();
  const { locale } = usePortal();
  const [selected, setSelected] = useState<Selection | null>(null);
  const [message, setMessage] = useState('');
  const serial = useRef(0);
  const objectUrl = useRef<string | null>(null);
  const openButton = useRef<HTMLButtonElement>(null);
  const approved = approvedPdfRecords(PDF_CATALOG);
  const release = () => { if (objectUrl.current) URL.revokeObjectURL(objectUrl.current); objectUrl.current = null; };
  useEffect(() => () => { serial.current++; release(); }, []);
  useEffect(() => {
    serial.current++; release(); setMessage('');
    const record = approvedPdfRecords(PDF_CATALOG).find(p => p.id === pdfId);
    setSelected(null);const request=serial.current;
    if(record)void cachedPdf(record.asset).then(blob=>{
      if(request!==serial.current)return;
      const filename=record.asset.split('/').pop()!;
      if(blob){const url=URL.createObjectURL(blob);objectUrl.current=url;setSelected({title:record.title,filename,url,local:true,demo:false});}
      else setSelected({title:record.title,filename,url:new URL(record.asset,document.baseURI).href,local:false,demo:false});
    });
  }, [pdfId]);
  const close = () => { serial.current++; release(); setSelected(null); setMessage(''); if(pdfId) onClosePublished(); openButton.current?.focus(); };
  const openBlob = (blob: Blob, title: string, filename: string, demo: boolean) => {
    release();
    const url = URL.createObjectURL(blob);
    objectUrl.current = url;
    setSelected({ title, filename, url, local: true, demo });
    setMessage('');
  };
  const openDemo = () => {
    serial.current++;
    const bytes = createDemoPdf();
    openBlob(new Blob([bytes.buffer as ArrayBuffer], { type: 'application/pdf' }), 'Demonstração técnica do leitor PDF', 'ludicamente-demonstracao.pdf', true);
  };
  const openLocal = async (file?: File) => {
    if (!file) return;
    const request = ++serial.current;
    setMessage('');
    if (file.size > MAX_PDF_BYTES || file.size < 5) {
      setMessage(tx(['Selecione um PDF de até 25 MB.', 'Choose a PDF up to 25 MB.', 'Elige un PDF de hasta 25 MB.'])); return;
    }
    try {
      const header = new Uint8Array(await file.slice(0, 5).arrayBuffer());
      if (request !== serial.current) return;
      if (!isPdfHeader(header)) { setMessage(tx(['O arquivo não possui cabeçalho PDF válido.', 'The file has no valid PDF header.', 'El archivo no tiene una cabecera PDF válida.'])); return; }
      openBlob(new Blob([file], { type: 'application/pdf' }), file.name, file.name, false);
    } catch {
      if (request === serial.current) setMessage(tx(['Não foi possível ler o arquivo.', 'Could not read the file.', 'No se pudo leer el archivo.']));
    }
  };
  return (
    <section className="widget" lang={locale} aria-labelledby="pdf-library-heading">
      <h2 id="pdf-library-heading" className="icon-label"><PortalIcon name="document"/>{tx(['Biblioteca de PDFs', 'PDF library', 'Biblioteca de PDF'])}</h2>
      <p>{tx(['Leia materiais aprovados no portal ou avalie um PDF do seu dispositivo. Arquivos locais não são enviados, guardados nem compartilhados.', 'Read approved materials or review a PDF from your device. Local files are not uploaded, stored or shared.', 'Lee materiales aprobados o revisa un PDF de tu dispositivo. Los archivos locales no se envían, guardan ni comparten.'])}</p>
      {approved.length === 0 ? <p className="nota">{tx(['O acervo de PDFs está em revisão editorial. A demonstração abaixo é apenas um teste técnico.', 'The PDF collection is undergoing editorial review. The demo below is only a technical test.', 'La colección PDF está en revisión editorial. La demostración es solo una prueba técnica.'])}</p> : <p>{tx(['Encontre os PDFs aprovados nos filtros da biblioteca ou na busca do portal.', 'Find approved PDFs in the library filters or portal search.', 'Encuentra los PDF aprobados en los filtros de biblioteca o en la búsqueda del portal.'])}</p>}
      <div className="btns" style={{flexWrap:'wrap'}}>
        <button type="button" ref={openButton} className="btn ghost" onClick={openDemo}>{tx(['Testar leitor PDF', 'Test PDF reader', 'Probar lector PDF'])}</button>
        <label className="btn ghost" style={{display:'grid',gap:6,maxWidth:'100%',minWidth:0}}>
          <span>{tx(['Selecionar PDF do dispositivo', 'Choose PDF from device', 'Seleccionar PDF del dispositivo'])}</span>
          <input type="file" accept=".pdf,application/pdf" style={{width:'100%',maxWidth:'100%',minWidth:0}} onChange={e => { const file=e.currentTarget.files?.[0]; e.currentTarget.value=''; void openLocal(file); }}/>
        </label>
      </div>
      <p role="status" style={{overflowWrap:'anywhere'}}>{message || (selected ? tx(['PDF selecionado.', 'PDF selected.', 'PDF seleccionado.']) : '')}</p>
      {selected && <div className="inner-panel" aria-label={tx(['Leitor PDF', 'PDF reader', 'Lector PDF'])} style={{minWidth:0,overflowWrap:'anywhere'}}>
        <h3 lang={selected.demo?'pt-BR':undefined}>{selected.title}</h3>
        <p>{tx(['A paginação, o zoom e a impressão dependem do leitor nativo do navegador. Se não aparecer, abra em outra aba ou baixe o arquivo.', 'Pagination, zoom and printing depend on your browser PDF viewer. If it does not display, open a new tab or download it.', 'La paginación, el zoom y la impresión dependen del lector del navegador. Si no aparece, abre otra pestaña o descarga el archivo.'])}</p>
        <div className="btns" style={{flexWrap:'wrap'}}>
          <a className="btn ghost" href={selected.url} download={selected.filename}>{tx(['Baixar PDF', 'Download PDF', 'Descargar PDF'])}</a>
          <a className="btn ghost" href={selected.url} target="_blank" rel="noopener noreferrer">{tx(['Abrir / imprimir em nova aba', 'Open / print in new tab', 'Abrir / imprimir en otra pestaña'])}</a>
          <button type="button" className="btn ghost" onClick={close}>{tx(['Fechar PDF', 'Close PDF', 'Cerrar PDF'])}</button>
        </div>
        {selected.demo && <details><summary>{tx(['Alternativa textual da demonstração', 'Demo text alternative', 'Alternativa textual de la demostración'])}</summary><div lang="pt-BR"><p>Página 1: demonstração técnica do leitor PDF, sem conteúdo clínico. Use o leitor nativo para navegar e ampliar.</p><p>Página 2: exemplo de download e impressão. Nenhum documento privado foi publicado.</p></div></details>}
        <iframe title={tx(['Documento PDF selecionado', 'Selected PDF document', 'Documento PDF seleccionado'])} src={selected.url} style={{display:'block',width:'100%',maxWidth:'100%',height:'min(70vh, 850px)',minHeight:'320px',border:'1px solid var(--line)',marginTop:12}}/>
      </div>}
    </section>
  );
}
