import test from 'node:test';
import assert from 'node:assert/strict';
import { buildKnowledgeCatalog, searchPortalContent, normalizeText } from './knowledgeSearch';

test('normalizeText removes Portuguese diacritics and lowercases', () => {
  assert.equal(normalizeText('Atenção, Emoções e Diagnóstico!'), 'atencao, emocoes e diagnostico!');
});

test('buildKnowledgeCatalog indexes built-in and dynamic articles and studies', () => {
  const catalog = buildKnowledgeCatalog({
    artigos: [
      {
        id: 'art-dyn-1',
        area: 'psicologia',
        titulo: 'Sono tranquilo na infância',
        resumo: 'Rotina noturna acolhedora sem telas antes de dormir.',
        conteudo: 'Desligar telas uma hora antes ajuda na produção de melatonina.',
      },
    ],
    estudos: [
      {
        id: 'est-dyn-1',
        area: 'neurodiversidade',
        titulo: 'Estudo sobre integração sensorial escolar',
        autor: 'Equipe Ludicamente',
        ano: '2026',
        resumo: 'Adaptações simples na sala de aula reduzem sobrecarga.',
        conteudo: 'Uso de abafadores e pausas sensoriais melhora foco.',
      },
    ],
  });

  assert.ok(catalog.some((d) => d.id === 'crise' && d.kind === 'artigo'));
  assert.ok(catalog.some((d) => d.id === 'est-telas-sbp' && d.kind === 'estudo'));
  assert.ok(catalog.some((d) => d.id === 'art-dyn-1' && d.route === 'artigo-remoto:art-dyn-1'));
  assert.ok(catalog.some((d) => d.id === 'est-dyn-1' && d.route === 'estudo-remoto:est-dyn-1'));
});

test('searchPortalContent finds matching studies, articles, and tools', () => {
  const catalog = buildKnowledgeCatalog();
  const telaResults = searchPortalContent('controle parental telas sono', catalog);
  assert.ok(telaResults.length > 0);
  assert.equal(telaResults[0].id, 'est-telas-sbp');

  const criseResults = searchPortalContent('crise birra desregulacao', catalog);
  assert.ok(criseResults.some((d) => d.id === 'crise'));
  assert.ok(criseResults.some((d) => d.id === 'c-crise'));

  const pageResults = searchPortalContent('indicadores alcance educacional', catalog);
  assert.ok(pageResults.some((d) => d.route === 'pagina:indicadores'));

  const redeResults = searchPortalContent('rede de apoio instituicoes', catalog);
  assert.ok(redeResults.some((d) => d.route === 'pagina:rede-de-apoio'));
});


test('new family planning drafts are indexed', () => {
  const catalog=buildKnowledgeCatalog();
  for (const id of ['c-combinados','c-preferencias-brincar']) assert.ok(catalog.some(d=>d.kind==='cartilha'&&d.id===id));
});

test('local search filters area, format and all terms and ignores question punctuation',()=>{
 const catalog=[{id:'a',kind:'artigo' as const,title:'Rotina visual',summary:'Escola',body:'Comunicação',area:'escola',route:'artigo:a',badge:'Artigo'},{id:'b',kind:'cartilha' as const,title:'Rotina',summary:'Sono',body:'Noite',area:'familia',route:'cartilha:b',badge:'Cartilha'}];
 assert.deepEqual(searchPortalContent('Como rotina visual?',catalog,'todos',10,'pt-BR',{allTerms:true}).map(x=>x.id),['a']);
 assert.deepEqual(searchPortalContent('rotina',catalog,'cartilha',10,'pt-BR',{area:'familia'}).map(x=>x.id),['b']);
 assert.equal(searchPortalContent('xyzxyz',catalog).length,0);
});

test('hyphenated unmatched input does not create broad unrelated hits',()=>{assert.equal(searchPortalContent('zzzz-sem-resultado-ludicamente',buildKnowledgeCatalog()).length,0);});

test('optional local expansion handles aliases and single-character typos without replacing original ranking',()=>{const docs=[{id:'a',kind:'artigo' as const,title:'Autismo e comunicação',summary:'Orientação',body:'',route:'artigo:a',badge:'Artigo'},{id:'b',kind:'artigo' as const,title:'Sono',summary:'Descanso',body:'',route:'artigo:b',badge:'Artigo'}];assert.equal(searchPortalContent('tea',docs,'todos',5,'pt-BR',{expand:true})[0]?.id,'a');assert.equal(searchPortalContent('autizmo',docs,'todos',5,'pt-BR',{expand:true})[0]?.id,'a');assert.equal(searchPortalContent('zzzz-sem-resultado-ludicamente',docs,'todos',5,'pt-BR',{expand:true}).length,0);});

test('search matches acronym boundaries, audience and deduplicates repeated records',()=>{const a={id:'a',kind:'artigo' as const,title:'TEA e rotina',summary:'',body:'',route:'artigo:a',badge:'Artigo',audience:'Família'};const b={...a,id:'b',route:'artigo:b',title:'Teatro',audience:'Escola'};assert.deepEqual(searchPortalContent('tea',[a,a,b],'todos',10,'pt-BR',{expand:true}).map(x=>x.id),['a']);assert.equal(searchPortalContent('tea',[a,b],'todos',10,'pt-BR',{audience:'Escola'}).length,0);assert.equal(searchPortalContent('como de',[a]).length,0);});
