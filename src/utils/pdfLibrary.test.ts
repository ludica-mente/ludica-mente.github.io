import {test} from 'node:test';
import assert from 'node:assert/strict';
import {canPublishPdf, createDemoPdf, isPdfHeader, type PdfCatalogRecord} from './pdfLibrary';
const valid: PdfCatalogRecord = {id:'piloto',title:'Teste',author:'Autor',source:'Fonte',area:'Brincar',audience:'Famílias',language:'pt-BR',version:'1',pages:2,tags:[],status:'approved',rights:'authorized',asset:'materiais/piloto.pdf'};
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
