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
