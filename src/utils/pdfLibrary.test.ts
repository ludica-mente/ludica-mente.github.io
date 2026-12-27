import {test} from 'node:test';
import assert from 'node:assert/strict';
import {canPublishPdf, createDemoPdf, isPdfHeader, type PdfCatalogRecord} from './pdfLibrary';
const valid: PdfCatalogRecord = {id:'piloto',title:'Teste',author:'Autor',source:'Fonte',area:'brincar',audience:'Famílias',language:'pt-BR',version:'1',pages:2,tags:[],status:'approved',rights:'authorized',asset:'materiais/piloto.pdf'};
test('PDF catalogue requires review, rights and a safe asset',()=>{
  assert.equal(canPublishPdf(valid),true);
  assert.equal(canPublishPdf({...valid,status:'review'}),false);
  assert.equal(canPublishPdf({...valid,rights:'pending'}),false);
  for(const asset of ['https://example.org/file.pdf','../private.pdf','materiais/../private.pdf','materiais/x.pdf?secret=1','//example.org/test.pdf']) assert.equal(canPublishPdf({...valid,asset}),false);
  assert.equal(canPublishPdf({...valid,author:''}),false);
  assert.equal(canPublishPdf({...valid,pages:0}),false);
});
test('demo PDF has two pages and valid cross-reference offsets',()=>{
  const bytes=createDemoPdf(), text=new TextDecoder().decode(bytes);
  assert.equal(isPdfHeader(bytes),true);
  assert.equal(isPdfHeader(new TextEncoder().encode('<html>')),false);
  assert.equal(isPdfHeader(new Uint8Array()),false);
  assert.match(text,/\/Count 2/);
  const match=text.match(/startxref\n(\d+)/);
  assert.ok(match);
  const xref=text.slice(Number(match[1]));
  assert.ok(xref.startsWith('xref\n'));
  const lines=xref.split('\n').slice(3,10);
  lines.forEach((line,i)=>assert.ok(text.slice(Number(line.slice(0,10))).startsWith((i+1)+' 0 obj')));
});

import {buildKnowledgeCatalog, searchPortalContent} from './knowledgeSearch';
import {buildAllLibraryItems, filterLibraryItems} from './portalPages';
import {parseHash, catalogRouteToHash} from './routes';
test('only approved PDFs enter both indexes and exact reader routes',()=>{
  const material={...valid,title:'Exploradores',tags:['alfabetização']};
  const draft={...valid,id:'privado',status:'review' as const};
  const unauthorized={...valid,id:'sem-direitos',rights:'pending' as const};
  const records=[material,draft,unauthorized,material];
  const results=searchPortalContent('alfabetização',buildKnowledgeCatalog(undefined,records),'pdf');
  assert.deepEqual(results.map(r=>r.id),['piloto']);
  const items=filterLibraryItems(buildAllLibraryItems(undefined,records),{kind:'pdf',area:'brincar',query:'alfabetizacao'});
  assert.deepEqual(items.map(r=>r.id),['piloto']);
  const hash=catalogRouteToHash('pdf:piloto',records);
  assert.equal(hash,'#paginas/biblioteca-digital/piloto');
  assert.equal(parseHash(hash!,records).pdfId,'piloto');
  assert.equal(catalogRouteToHash('pdf:privado',records),null);
  assert.equal(catalogRouteToHash('pdf:sem-direitos',records),null);
  assert.equal(parseHash('#paginas/biblioteca-digital/privado',records).pdfId,undefined);
  assert.equal(catalogRouteToHash('pdf:piloto:extra',records),null);
  assert.equal(buildKnowledgeCatalog().filter(x=>x.kind==='pdf').length,36);
  assert.equal(catalogRouteToHash('pdf:telas-na-medida-certa-nota-de-atualizacao'),null);
});

import {localLibraryResults} from './ludiLibraryRouter';
import {PDF_CATALOG} from '../data/pdfCatalog';
test('three approved educational booklets are discoverable on local and library routes',()=>{
  const catalog=buildKnowledgeCatalog();
  for(const [query,id] of [
    ['altas habilidades','altas-habilidades-superdotacao'],
    ['dupla excepcionalidade','dupla-excepcionalidade'],
    ['integração sensorial','integracao-sensorial']
  ]){
    const record=PDF_CATALOG.find(x=>x.id===id);
    assert.ok(record&&canPublishPdf(record));
    assert.equal(record.pages,4);
    assert.ok(localLibraryResults(query,catalog,'pt-BR').some(x=>x.id===id));
    assert.ok(buildAllLibraryItems().some(x=>x.id===id));
    const route=catalogRouteToHash('pdf:'+id);
    assert.ok(route);
    assert.equal(parseHash(route).pdfId,id);
  }
});
