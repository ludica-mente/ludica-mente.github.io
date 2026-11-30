export function journeyProgress(readIds:readonly string[],goals:readonly {id:string;done:boolean}[]){
 const readings=new Set(readIds.filter(Boolean)).size;
 const unique=new Map(goals.map(g=>[g.id,g.done]));
 const completed=[...unique.values()].filter(Boolean).length;
 return {readings,completed,total:unique.size,stars:readings+completed,percent:unique.size?Math.round(completed/unique.size*100):0};
}
