// Pure rules shared by the educational games and regression tests.
export const MAX_SEQUENCE_LENGTH=8;
export function nextBubbleNumber(bubbles: readonly {num:number;popped:boolean}[]): number|null {
  const remaining=bubbles.filter(b=>!b.popped).map(b=>b.num);
  return remaining.length?Math.min(...remaining):null;
}
export function rotateQuizOptions<T>(options: readonly T[], round:number): T[] {
  if(!options.length)return [];
  const offset=((round+1)%options.length+options.length)%options.length;
  return [...options.slice(offset),...options.slice(0,offset)];
}
export function sequencePress(target:readonly number[],input:readonly number[],pad:number,locked:boolean):'ignored'|'retry'|'advance'|'complete' {
  if(locked||!target.length||input.length>=target.length)return 'ignored';
  if(target[input.length]!==pad)return 'retry';
  return input.length+1===target.length?'complete':'advance';
}

export type GameLocale = 'pt-BR'|'en'|'es';
const pictureNames: Record<string,readonly [string,string,string]> = {
 '🐘':['Elefante','Elephant','Elefante'],'🦒':['Girafa','Giraffe','Jirafa'],'🐢':['Tartaruga','Turtle','Tortuga'],
 '🐟':['Peixe','Fish','Pez'],'🦋':['Borboleta','Butterfly','Mariposa'],'🐞':['Joaninha','Ladybug','Mariquita'],
 '🚗':['Carro','Car','Coche'],'✈️':['Avião','Airplane','Avión'],'🍎':['Maçã','Apple','Manzana'],
 '🏠':['Casa','House','Casa'],'⭐':['Estrela','Star','Estrella'],'🎈':['Balão','Balloon','Globo'],
 '🐧':['Pinguim','Penguin','Pingüino'],'🦆':['Pato','Duck','Pato'],'🚲':['Bicicleta','Bicycle','Bicicleta'],
 '🌳':['Árvore','Tree','Árbol'],'🔴':['Círculo vermelho','Red circle','Círculo rojo'],
 '🔵':['Círculo azul','Blue circle','Círculo azul'],'🍌':['Banana','Banana','Plátano'],
 '🐶':['Cachorro','Dog','Perro'],'🐱':['Gato','Cat','Gato'],'🌸':['Flor','Flower','Flor']
};
export function pictureName(symbol:string,locale:GameLocale):string{
 const i=locale==='en'?1:locale==='es'?2:0;
 return pictureNames[symbol]?.[i]??symbol;
}
export function chooseQuizOptions<T extends {key:string}>(options:readonly T[],answer:string,round:number,limit:number):T[]{
 const target=options.find(o=>o.key===answer);
 if(!target)return [];
 const other=options.filter(o=>o.key!==answer);
 return rotateQuizOptions([target,...rotateQuizOptions(other,round).slice(0,Math.max(1,limit-1))],round);
}
export function shuffleCards<T>(items:readonly T[],random:()=>number=Math.random):T[]{
 const result=[...items];
 for(let i=result.length-1;i>0;i--){const j=Math.floor(random()*(i+1));[result[i],result[j]]=[result[j],result[i]];}
 return result;
}
export function clampDrawPoint(x:number,y:number,width=640,height=320){
 return {x:Math.max(0,Math.min(width,x)),y:Math.max(0,Math.min(height,y))};
}
