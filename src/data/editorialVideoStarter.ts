// Explicit starter projection for editorial use. No request, credentials or media files.
// YouTube public metadata and embedding verified on 3 Dec 2026; embeds can change.
// This module is data only: callers must opt in. Do not use it as a remote error fallback.
type EditorialVideo = Readonly<{
 id:string;
 kind:'video';
 youtube_id:string;
 topic:'parentalidade'|'comunicacao'|'brincar'|'aprendizagem';
 origin:'curated';
 title:string;
 channel:string;
 description:string;
 status:'approved';
 durationSeconds:number;
 sourceUrl:`https://www.youtube.com/watch?v=${string}`;
 institutionalSourceUrl?:`https://${string}`;
}>;

export const publicEditorialVideos = [
 {
  id:'editorial-yt-sr-V2XIQjcE',
  kind:'video',youtube_id:'sr-V2XIQjcE',topic:'parentalidade',origin:'curated',
  title:'Amar, Brincar e Cuidar: ABC para a Primeira Infância - Episódio 1',
  channel:'UNICEF Brasil',
  description:'Primeiro episódio da campanha de orientações para famílias e responsáveis por crianças de até seis anos.',
  status:'approved',durationSeconds:118,
  sourceUrl:'https://www.youtube.com/watch?v=sr-V2XIQjcE',
  institutionalSourceUrl:'https://www.unicef.org/brazil/abc-para-primeira-infancia'
 },
 {
  id:'editorial-yt-iCA51ATlcmk',
  kind:'video',youtube_id:'iCA51ATlcmk',topic:'comunicacao',origin:'curated',
  title:'Prancha de Comunicação Alternativa',
  channel:'TV TRE-RJ',
  description:'O TRE-RJ apresenta uma prancha com símbolos, usada como recurso de acessibilidade para quem tem dificuldade de comunicação oral ou escrita.',
  status:'approved',durationSeconds:143,
  sourceUrl:'https://www.youtube.com/watch?v=iCA51ATlcmk'
 },
 {
  id:'editorial-yt-rcBvsH7jqnc',
  kind:'video',youtube_id:'rcBvsH7jqnc',topic:'brincar',origin:'curated',
  title:'Palavra Cantada | Yapo',
  channel:'Palavra Cantada Oficial',
  description:'Brincadeira musical com gestos e ritmo para acompanhar com a criança, no tempo dela.',
  status:'approved',durationSeconds:146,
  sourceUrl:'https://www.youtube.com/watch?v=rcBvsH7jqnc'
 },
 {
  id:'editorial-yt-0_1774C7eiE',
  kind:'video',youtube_id:'0_1774C7eiE',topic:'aprendizagem',origin:'curated',
  title:'Todo mundo é rei! — Podcast Leia com uma criança #2',
  channel:'Itaú Social',
  description:'Um episódio para famílias e mediadores sobre o papel das ilustrações na leitura de histórias com crianças.',
  status:'approved',durationSeconds:884,
  sourceUrl:'https://www.youtube.com/watch?v=0_1774C7eiE',
  institutionalSourceUrl:'https://www.itausocial.org.br/noticias/segundo-episodio-do-podcast-leia-com-uma-crianca-discute-a-importancia-das-ilustracoes-na-literatura-infantil/'
 },
 {
  id:'editorial-yt-QBjeNEtmdi0',
  kind:'video',youtube_id:'QBjeNEtmdi0',topic:'aprendizagem',origin:'curated',
  title:'O fabuloso tempo da espera — Podcast Leia com uma criança #5',
  channel:'Itaú Social',
  description:'Episódio da série de mediação de leitura, destinada a famílias e a quem lê histórias com crianças.',
  status:'approved',durationSeconds:1244,
  sourceUrl:'https://www.youtube.com/watch?v=QBjeNEtmdi0',
  institutionalSourceUrl:'https://www.itausocial.org.br/noticias/podcast-leia-com-uma-crianca/'
 }
] as const satisfies readonly EditorialVideo[];
