// Field allowlist shared by UI and HTTP boundary. No clinical, child or credential data.
const field=(key,label,type='text',options=[])=>({key,label,type,options});
const module=(id,title,section,description,fields)=>({id,title,section,description,fields});
export const ADMIN_MODULES=[
 module('materials','Materiais educativos',1,'Inventário editorial, direitos e referência. Publicação e arquivos binários são etapas separadas.',[field('format','Formato','select',['PDF','Artigo','Áudio','Vídeo','Cartilha','Outro']),field('reference','Referência editorial'),field('rights','Direitos','select',['Pendente','Autorizado']),field('review','Parecer','select',['Pendente','Revisado'])]),
 module('activities','Atividades e recursos',2,'Planejamento de recursos educativos e ferramentas.',[field('audience','Público'),field('format','Formato','select',['Jogo','Atividade','Ferramenta','Orientação']),field('reference','Referência')]),
 module('team','Equipe institucional',3,'Perfis profissionais públicos. Não registrar prontuários ou dados de saúde.',[field('role','Função'),field('bio','Apresentação institucional','textarea'),field('reference','Referência pública')]),
 module('service','Atendimento institucional',3,'Locais, horários e informações gerais de atendimento, sem registros de pacientes.',[field('location','Local'),field('schedule','Horário'),field('channel','Canal institucional')]),
 module('events','Agenda e eventos',7,'Oficinas, palestras e atividades institucionais.',[field('date','Data','date'),field('location','Local'),field('description','Descrição','textarea')]),
 module('projects','Projetos e programas',7,'Planejamento e acompanhamento institucional.',[field('objective','Objetivo','textarea'),field('phase','Etapa','select',['Planejamento','Execução','Concluído']),field('reference','Referência')]),
 module('partners','Parcerias',7,'Organizações e iniciativas; sem contatos pessoais.',[field('organization','Organização'),field('scope','Escopo','textarea'),field('reference','Referência pública')]),
 module('courses','Cursos e formações',8,'Catálogo de cursos, carga horária e critérios.',[field('hours','Carga horária (horas)','number'),field('audience','Público'),field('criteria','Critérios de conclusão','textarea')]),
 module('enrollments','Matrículas',8,'Registro por código pseudônimo, sem nome ou dados de crianças. Vinculado a curso ativo.',[field('course','Curso (ID)','uuid'),field('participant','Código do participante'),field('date','Data','date')]),
 module('assessments','Avaliações',8,'Resultado de avaliação formativa, sem dados clínicos. Vinculado à matrícula.',[field('enrollment','Matrícula (ID)','uuid'),field('result','Resultado','select',['Pendente','Aprovado','Não aprovado']),field('date','Data','date')]),
 module('certificates','Certificados',8,'Controle de solicitações de certificado; emissão oficial e verificação pública ainda não habilitadas.',[field('assessment','Avaliação aprovada (ID)','uuid'),field('date','Data','date')]),
 module('backups','Backups e restauração',6,'Inventário de cópias e testes de restauração. Não executa dump nem restauração.',[field('date','Data','date'),field('reference','Identificador da cópia (sem segredo)'),field('verification','Verificação','select',['Pendente','Integridade verificada','Restauração testada'])]),
 module('maintenance','Tarefas e manutenção',9,'Acompanhe operações, versões e tarefas técnicas.',[field('reference','Versão ou referência'),field('description','Descrição','textarea'),field('date','Data','date')])
];
export const RECORD_STATES=['draft','active','archived'];
export const uuidValue=v=>typeof v==='string'&&/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(v);
export function validRecord(kind,title,values){
 const m=ADMIN_MODULES.find(x=>x.id===kind);
 if(!m||typeof title!=='string'||!title.trim()||title.length>180||!values||typeof values!=='object'||Array.isArray(values)||Object.keys(values).length!==m.fields.length)return null;
 const result={};
 for(const f of m.fields){
  const raw=values[f.key];
  if(typeof raw!=='string'||!raw.trim()||raw.length>(f.type==='textarea'?2000:300))return null;
  const v=raw.trim();
  if(f.type==='select'&&!f.options.includes(v))return null;
  if(f.type==='uuid'&&!uuidValue(v))return null;
  if(f.type==='number'&&(!/^\d+$/.test(v)||Number(v)<1||Number(v)>10000))return null;
  if(f.type==='date'&&(!/^\d{4}-\d{2}-\d{2}$/.test(v)||!Number.isFinite(Date.parse(v))||new Date(v).toISOString().slice(0,10)!==v))return null;
  if(f.key==='participant'&&!/^[a-zA-Z0-9-]{3,40}$/.test(v))return null;
  result[f.key]=v;
 }
 return {title:title.trim(),values:result};
}
