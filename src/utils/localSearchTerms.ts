export const localAliases:readonly (readonly string[])[]=[
 ['tea','autismo','autista'],['tdah','hiperatividade','adhd'],['caa','aac','comunicacao alternativa'],['birra','desregulacao'],['rotina visual','agenda visual'],['tela','telas','tempo de tela'],['sono','dormir'],['comunicacao','linguagem'],['sensorial','sensibilidade'],['alfabetizacao','leitura'],['inclusao','acessibilidade'],['escola','escolar'],['brincar','brincadeira','brincadeiras']
];
export function aliasesFor(term:string){return localAliases.filter(group=>group.includes(term)).flat().filter(x=>x!==term);}
export function oneEdit(a:string,b:string){if(a===b||Math.abs(a.length-b.length)>1||a.length<5||b.length<4)return false;let i=0,j=0,d=0;while(i<a.length&&j<b.length){if(a[i]===b[j]){i++;j++;continue;}if(++d>1)return false;if(a.length>b.length)i++;else if(b.length>a.length)j++;else{i++;j++;}}return d+a.length-i+b.length-j===1;}
export function wordMatch(text:string,term:string){return (' '+text.replace(/[^a-z0-9-]+/g,' ')+' ').includes(' '+term+' ');}
