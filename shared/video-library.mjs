// Topic taxonomy, not a catalogue of approved health claims or videos.
export const VIDEO_TOPICS=[
 ['autismo','Autismo: conceitos e diversidade','Autism: concepts and diversity','Autismo: conceptos y diversidad'],
 ['tea-suporte-1','Autismo: nível 1 de suporte','Autism: support level 1','Autismo: nivel 1 de apoyo'],
 ['tea-suporte-2','Autismo: nível 2 de suporte','Autism: support level 2','Autismo: nivel 2 de apoyo'],
 ['tea-suporte-3','Autismo: nível 3 de suporte','Autism: support level 3','Autismo: nivel 3 de apoyo'],
 ['tea-tdah','Autismo e TDAH','Autism and ADHD','Autismo y TDAH'],
 ['tdah','TDAH: apresentações e avaliação','ADHD: presentations and assessment','TDAH: presentaciones y evaluación'],
 ['altas-habilidades','Altas habilidades e superdotação','Giftedness and high abilities','Altas capacidades y superdotación'],
 ['dupla-excepcionalidade','Dupla excepcionalidade','Twice exceptionality','Doble excepcionalidad'],
 ['avaliacao-cognitiva','QI e avaliação cognitiva','IQ and cognitive assessment','CI y evaluación cognitiva'],
 ['identificacao','Identificação e avaliação profissional','Identification and professional assessment','Identificación y evaluación profesional'],
 ['desenvolvimento','Desenvolvimento infantil','Child development','Desarrollo infantil'],
 ['comunicacao','Comunicação e linguagem','Communication and language','Comunicación y lenguaje'],
 ['sensorial','Processamento sensorial','Sensory processing','Procesamiento sensorial'],
 ['aprendizagem','Aprendizagem e dificuldades escolares','Learning and school difficulties','Aprendizaje y dificultades escolares'],
 ['inclusao','Inclusão, escola e acessibilidade','Inclusion, school and accessibility','Inclusión, escuela y accesibilidad'],
 ['emocoes','Saúde emocional e autorregulação','Emotional health and self-regulation','Salud emocional y autorregulación'],
 ['parentalidade','Parentalidade e relações familiares','Parenting and family relationships','Parentalidad y relaciones familiares'],
 ['rotina','Rotina, sono e autonomia','Routines, sleep and autonomy','Rutinas, sueño y autonomía'],
 ['brincar','Brincadeiras e atividades educativas','Play and educational activities','Juegos y actividades educativas'],
 ['direitos','Direitos e rede de apoio','Rights and support networks','Derechos y redes de apoyo'],
 ['producao','Produções do Ludicamente','Ludicamente productions','Producciones de Ludicamente']
].map(([id,pt,en,es])=>({id,pt,en,es}));
const videoId=/^[A-Za-z0-9_-]{11}$/;
const playlistId=/^[A-Za-z0-9_-]{12,100}$/;
export function parseYouTubeLink(raw,kind){
 if(typeof raw!=='string'||raw.length>1000||!['video','playlist'].includes(kind))return null;
 let u;try{u=new URL(raw.trim());}catch{return null;}
 if(u.protocol!=='https:'||u.username||u.password||u.port||!['youtube.com','www.youtube.com','m.youtube.com','youtu.be','www.youtube-nocookie.com'].includes(u.hostname))return null;
 if(kind==='playlist'){
  if(u.hostname==='youtu.be'||!['/playlist','/watch','/embed/videoseries'].includes(u.pathname)||u.searchParams.getAll('list').length!==1)return null;
  const id=u.searchParams.get('list');
  return id&&playlistId.test(id)?{kind,youtubeId:id}:null;
 }
 let id=null;
 if(u.hostname==='youtu.be')id=/^\/([A-Za-z0-9_-]{11})\/?$/.exec(u.pathname)?.[1];
 else if(u.pathname==='/watch'&&u.searchParams.getAll('v').length===1)id=u.searchParams.get('v');
 else id=/^\/(?:shorts|live|embed)\/([A-Za-z0-9_-]{11})\/?$/.exec(u.pathname)?.[1];
 return id&&videoId.test(id)?{kind,youtubeId:id}:null;
}
export function youtubeUrls(kind,id){
 if(typeof id!=='string')return null;
 if(kind==='playlist'&&playlistId.test(id))return {watch:'https://www.youtube.com/playlist?list='+id,embed:'https://www.youtube-nocookie.com/embed/videoseries?list='+id+'&autoplay=0'};
 if(kind==='video'&&videoId.test(id))return {watch:'https://www.youtube.com/watch?v='+id,embed:'https://www.youtube-nocookie.com/embed/'+id+'?autoplay=0'};
 return null;
}
export function videoDraft(b){
 const link=parseYouTubeLink(b?.url,b?.kind);
 if(!link||!VIDEO_TOPICS.some(t=>t.id===b.topic)||!['curated','original'].includes(b.origin))return null;
 const fields={title:180,channel:120,description:600};
 const result={...link,topic:b.topic,origin:b.origin};
 for(const [k,n] of Object.entries(fields)){
  if(typeof b[k]!=='string'||!b[k].trim()||b[k].length>n)return null;
  result[k]=b[k].trim();
 }
 return result;
}
export function safePublicVideos(rows){
 if(!Array.isArray(rows))return [];
 return rows.slice(0,200).filter(r=>r&&r.status==='approved'&&VIDEO_TOPICS.some(t=>t.id===r.topic)&&['curated','original'].includes(r.origin)&&youtubeUrls(r.kind,r.youtube_id)&&['id','title','channel','description'].every(k=>typeof r[k]==='string'&&r[k].length>0&&r[k].length<=600));
}
