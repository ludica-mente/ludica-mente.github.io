import {test} from 'node:test';
import assert from 'node:assert/strict';
import { parseFavorites,toggleFavorite,contrastRatio,parseTransparency,DEFAULT_TRANSPARENCY,parseVolume,DEFAULT_VOLUME } from './preferences';
import { guidanceTopics,localize,ownedPages,pageOwner,pageNames } from './guidance';
import { PLATFORM_PAGES } from '../data/pagesData';
import { FERRAMENTAS,SECOES_FAM,TEMAS_AP,TIPOS_AP } from '../data/portalData';
import { parseHash,catalogRouteToHash,overlayHash } from './routes';
import { toolText,familyText,filterText } from './interfaceText';
import { resolveReading } from './readingMaterial';
import {readFileSync} from 'node:fs';
test('eight approved topics link only to existing destinations in three languages',()=>{assert.equal(guidanceTopics.length,8);assert.equal(new Set(guidanceTopics.map(x=>x.id)).size,8);for(const topic of guidanceTopics){for(const l of ['pt-BR','en','es'] as const){assert.ok(localize(l,topic.title));assert.ok(localize(l,topic.desc));for(const link of topic.links){assert.ok(localize(l,link.label));assert.ok(catalogRouteToHash(link.route),link.route);}}}});
test('all 15 pages have owners and old routes; new aliases retain deep links',()=>{for(const p of PLATFORM_PAGES){assert.ok(pageNames[p.id]);assert.ok(ownedPages(pageOwner(p.id)).includes(p));assert.equal(parseHash(`#paginas/${p.id}`).page,p.id);assert.equal(parseHash(`#orientacoes/${p.id}`).page,p.id);}assert.equal(parseHash('#orientacoes').tab,'paginas');assert.equal(parseHash(overlayHash('#busca','#orientacoes/autismo')).page,'autismo');assert.equal(pageOwner('biblioteca-digital'),'aprender');assert.equal(pageOwner('area-administrativa'),'admin');});
test('translated controls cover every tool, family section and filter',()=>{for(const x of FERRAMENTAS)assert.ok(toolText[x.id].title.every(Boolean)&&toolText[x.id].description.every(Boolean));for(const x of SECOES_FAM)assert.ok(familyText[x.id].title.every(Boolean)&&familyText[x.id].description.every(Boolean));for(const [id] of [...TEMAS_AP,...TIPOS_AP])assert.ok(filterText[id].every(Boolean));});
test('favorites validate real local reading routes and toggle idempotently',()=>{for(const raw of [null,'oops','{}','[null]'])assert.deepEqual(parseFavorites(raw),[]);assert.deepEqual(parseFavorites(JSON.stringify(['artigo:crise','artigo:crise','cartilha:invalid','https://example.org','pagina:autismo'])),['artigo:crise']);const r=resolveReading({kind:'artigo',id:'crise'})!;assert.equal(r.route,'artigo:crise');assert.deepEqual(toggleFavorite([],r.route!),['artigo:crise']);assert.deepEqual(toggleFavorite(['artigo:crise'],r.route!),[]);assert.deepEqual(toggleFavorite([],'javascript:alert(1)'),[]);});
test('core palette tokens meet 7:1 for normal text, 3:1 for boundary and focus in light/dark',()=>{const css=readFileSync('src/index.css','utf8');const parse=(s:string)=>Object.fromEntries([...s.matchAll(/--([\w-]+):\s*(#[a-fA-F0-9]{6})\b/g)].map(m=>[m[1],m[2]]));const light=parse(css.split(':root {')[1].split('}')[0]);const dark={...light,...parse(css.split(':root[data-theme="dark"] {')[1].split('}')[0])};for(const theme of [light,dark]){for(const surface of ['bg','card','coral-l','sun-l','mint-l','sky-l','lav-l','pink-l']){for(const text of ['ink','muted','coral-text','mint-text'])assert.ok(contrastRatio(theme[text],theme[surface])>=7,`${text}/${surface}`);for(const text of ['line','focus'])assert.ok(contrastRatio(theme[text],theme[surface])>=3,`${text}/${surface}`);}for(const accent of ['coral','sun','mint','sky','lav','pink'])assert.ok(contrastRatio(theme['on-accent'],theme[accent])>=7,accent);assert.ok(contrastRatio(theme.ink,theme['on-ink'])>=7);}});

test('transparency preference uses a safe bounded integer and sensible default',()=>{for(const raw of [null,'',' ','NaN','Infinity','invalid'])assert.equal(parseTransparency(raw),DEFAULT_TRANSPARENCY);for(const [raw,value] of [['-1',0],['101',100],['0',0],['75.7',76],['100',100]] as const)assert.equal(parseTransparency(raw),value);});

test("volume preference accepts mute and clamps invalid levels",()=>{for(const raw of [null,"", "NaN","Infinity","invalid"])assert.equal(parseVolume(raw),DEFAULT_VOLUME);for(const [raw,n] of [["0",0],["-1",0],["45.2",45],["105",100]] as const)assert.equal(parseVolume(raw),n);});

test('favorites accept approved PDF routes, reject missing IDs and preserve existing entries',()=>{
  const pdf='pdf:pequenos-exploradores';
  assert.deepEqual(parseFavorites(JSON.stringify(['artigo:crise',pdf,pdf,'pdf:invalid','pdf:../privado'])),['artigo:crise',pdf]);
  assert.deepEqual(toggleFavorite(['artigo:crise'],pdf),['artigo:crise',pdf]);
  assert.deepEqual(toggleFavorite([pdf],pdf),[]);
});
