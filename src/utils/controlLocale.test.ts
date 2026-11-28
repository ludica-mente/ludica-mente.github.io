import {test} from 'node:test';
import assert from 'node:assert/strict';
import {controlText,controls,ageText} from './controlLocale';
import {CORES_JOGO,BICHOS_JOGO,LETRAS_JOGO,FRUTAS_JOGO,TRANSP_JOGO,CORPO_JOGO,PROFS_JOGO,OPOSTOS_JOGO,PASSOS_ROTINA,EMOCOES,SONS} from '../data/portalData';
test('interface vocabulary has nonempty translations and preserves Portuguese',()=>{
 for(const [key,values] of Object.entries(controls)){assert.equal(values[0],key);assert.equal(values.length,3);assert.ok(values.every(v=>v.trim().length));}
 assert.equal(controlText('en','a user-entered value'),'a user-entered value');
 assert.equal(controlText('en','constructor'),'constructor');
});
test('interactive vocabulary has explicit translation entries',()=>{
 const words=[...CORES_JOGO.map(x=>x[0]),...[BICHOS_JOGO,LETRAS_JOGO,FRUTAS_JOGO,TRANSP_JOGO,CORPO_JOGO,PROFS_JOGO].flatMap(a=>a.map(x=>x[1])),...PROFS_JOGO.map(x=>x[2]),...OPOSTOS_JOGO.flatMap(p=>p.map(x=>x[1])),...PASSOS_ROTINA.map(x=>x[1]),...EMOCOES.map(x=>x.nome),...SONS.map(x=>x.nome)];
 for(const word of words)assert.ok(Object.hasOwn(controls,word),word);
});
test('localized vocabulary gives the correct first letter and age unit',()=>{
 assert.equal(controlText('en','Gato')[0],'C');assert.equal(controlText('es','Bola')[0],'P');assert.equal(ageText('en','1 ano'),'1 year');assert.equal(ageText('es','2 anos'),'2 años');
});
