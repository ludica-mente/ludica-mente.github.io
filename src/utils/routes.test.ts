import test from 'node:test';
import assert from 'node:assert/strict';
import {parseHash,catalogRouteToHash,overlayHash} from './routes';
import {buildKnowledgeCatalog} from './knowledgeSearch';
import {PLATFORM_PAGES} from '../data/pagesData';
import {FERRAMENTAS,SECOES_FAM} from '../data/portalData';
test('empty, malformed and unknown routes recover safely',()=>{for(const h of ['', '#inexistente','#%zz','#conteudo/__proto__/x'])assert.equal(parseHash(h).tab,'inicio');});
test('all 15 portal pages retain their ids',()=>{for(const p of PLATFORM_PAGES)assert.equal(parseHash(`#paginas/${p.id}`).page,p.id);});
test('all 11 tools and 10 family sections retain their ids',()=>{for(const p of FERRAMENTAS)assert.equal(parseHash(`#crianca/${p.id}`).tool,p.id);for(const p of SECOES_FAM)assert.equal(parseHash(`#familia/${p.id}`).section,p.id);});
test('FAQ and glossary deep links preserve the third segment',()=>{assert.equal(parseHash(catalogRouteToHash('familia:duvidas:0')!).item,0);assert.equal(parseHash(catalogRouteToHash('familia:glossario:1')!).item,1);assert.equal(parseHash('#familia/glossario/9999').item,null);});
test('all local catalog routes resolve to a valid destination',()=>{for(const d of buildKnowledgeCatalog({})){const hash=catalogRouteToHash(d.route);assert.ok(hash,`${d.id} ${d.route}`);assert.notEqual(parseHash(hash!).tab,'inicio');}});
test('remote documents and unknown ids cannot be opened in preview',()=>{assert.equal(catalogRouteToHash('artigo-remoto:private'),null);assert.equal(catalogRouteToHash('artigo:unknown'),null);assert.equal(parseHash('#conteudo/artigo/unknown').modal,null);});
test('modal and filter are recoverable on reload',()=>{assert.equal(parseHash('#busca').modal?.kind,'busca');assert.deepEqual(parseHash('#conteudo/artigo/crise').modal,{kind:'artigo',id:'crise'});assert.equal(parseHash('#aprender/assistir').filter,'assistir');});

test('overlay keeps a safe return route and rejects external destinations',()=>{const h=overlayHash('#conteudo/artigo/crise','#familia/jornada'); const r=parseHash(h);assert.equal(r.tab,'familia');assert.equal(r.section,'jornada');assert.equal(r.returnHash,'#familia/jornada');assert.equal(parseHash('#busca?from=https%3A%2F%2Fexample.org').returnHash,'#inicio');assert.equal(parseHash(overlayHash('#busca',h)).returnHash,'#familia/jornada');});
test('unexpected trailing segments do not activate a specific page or tool',()=>{assert.equal(parseHash('#paginas/autismo/extra').page,null);assert.equal(parseHash('#crianca/prancha/extra').tool,null);assert.equal(parseHash('#aprender/ler/extra').filter,'todos');assert.equal(parseHash('#familia/duvidas/0/extra').section,null);});

test('search and article overlays preserve the Home or inner-page background',()=>{for(const overlay of ['#busca','#conteudo/artigo/crise']){for(const base of ['#inicio','#aprender']){const state=parseHash(overlayHash(overlay,base));assert.equal(state.tab,base.slice(1));assert.equal(state.returnHash,base);assert.ok(state.modal);}}assert.equal(parseHash('#busca').tab,'inicio');assert.equal(parseHash('#conteudo/artigo/crise').tab,'aprender');});

test('responsaveis aliases the existing institutional page and preserves overlay return',()=>{assert.equal(parseHash('#responsaveis').tab,'sobre');const h=overlayHash('#busca','#responsaveis');assert.equal(parseHash(h).tab,'sobre');assert.equal(parseHash(h).returnHash,'#responsaveis');});

test('favorites is an independent learning route with overlay return',()=>{assert.equal(parseHash('#aprender/favoritos').filter,'favoritos');assert.equal(catalogRouteToHash('aprender:favoritos'),'#aprender/favoritos');const r=parseHash(overlayHash('#conteudo/artigo/crise','#aprender/favoritos'));assert.equal(r.filter,'favoritos');assert.equal(r.returnHash,'#aprender/favoritos');});


test('videoteca has a direct route, including reload and overlay return',()=>{const h=catalogRouteToHash('pagina:biblioteca-digital:videos');assert.equal(h,'#paginas/biblioteca-digital/videos');assert.equal(parseHash(h!).page,'biblioteca-digital');assert.equal(parseHash(h!).libraryView,'videos');assert.equal(parseHash('#paginas/biblioteca-digital').libraryView,undefined);assert.equal(parseHash(overlayHash('#busca',h!)).libraryView,'videos');});


test('legacy watch routes and catalog shortcuts open the same thematic video collection',()=>{const legacy=parseHash('#aprender/assistir');assert.equal(legacy.tab,'paginas');assert.equal(legacy.page,'biblioteca-digital');assert.equal(legacy.libraryView,'videos');assert.equal(catalogRouteToHash('aprender:assistir'),'#paginas/biblioteca-digital/videos');assert.equal(parseHash(overlayHash('#busca','#aprender/assistir')).libraryView,'videos');});
