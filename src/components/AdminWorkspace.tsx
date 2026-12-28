import React,{useEffect,useMemo,useRef,useState} from 'react';
import {PortalIcon,type PortalIconName} from './PortalIcon';
import {revealAdminView} from './admin/navigation';
import {ModuleScreen} from './admin/ModuleScreen';
import {AccessScreen} from './admin/AccessScreen';
import {ContentGapScreen} from './admin/ContentGapScreen';
import {VideoAdmin} from './admin/VideoAdmin';
import {AdminGuide} from './admin/AdminGuide';
import './admin/workspace.css';
import {OperationsScreen} from './admin/OperationsScreen';
import {AdminConnected} from './AdminConnected';
import {useRemoteSession} from './LudiRemoteSession';
import {logout} from '../utils/ludiRemote';
import {ADMIN_MODULES} from '../../shared/admin-modules.mjs';
import {buildKnowledgeCatalog} from '../utils/knowledgeSearch';
import {FERRAMENTAS,SECOES_FAM,ARTIGOS,ESTUDOS_BASE,CARTILHAS} from '../data/portalData';
import {OFFLINE_MEDIA,approvedOfflineMedia} from '../data/offlineMedia';
import {loadPack,savedPack,packMode} from '../utils/offlinePack';
import {approvedPdfRecords} from '../utils/pdfLibrary';
import {subscribeUpdates,updateState,currentRelease} from '../utils/pwaUpdates';
import {PDF_CATALOG} from '../data/pdfCatalog';
const sections: {title:string;icon:PortalIconName;description:string;items:string[]}[] = [
 {title:'Visão geral',icon:'dashboard',description:'Acompanhe a plataforma, o acervo e os serviços.',items:['Acervo educativo','Estado das integrações','Publicações e revisão','Ações rápidas']},
 {title:'Biblioteca e conteúdos',icon:'folder',description:'Gerencie materiais e sua revisão profissional.',items:['Artigos e estudos','Cartilhas, PDFs e capas','Vídeos, áudios e links','Publicação e revisão','Catálogo geral e traduções','Lixeira e restauração']},
 {title:'Brincar e vida em família',icon:'puzzle',description:'Organize ferramentas e recursos de apoio.',items:['Atividades e jogos','Orientações familiares','Rede de apoio','Jornada familiar e recursos']},
 {title:'Equipe e atendimento',icon:'people',description:'Organize perfis e atendimento institucional.',items:['Perfis profissionais','Locais e horários','Informações públicas']},
 {title:'Ludi e integrações',icon:'spark',description:'Provedores, limites e disponibilidade da assistente.',items:['Provedores e modelos de IA','Cotas por conta e consumo','Balanceamento e contingência','Renovação por janela de cota','Integração com o acervo aprovado','Rotação e revogação de chaves']},
 {title:'Usuários e segurança',icon:'shield',description:'Controle de acesso, permissões e privacidade.',items:['Administradores e convites','Permissões por módulo','Sessões e MFA','Privacidade e retenção']},
 {title:'Indicadores e histórico',icon:'chart',description:'Acompanhe alterações e indicadores agregados.',items:['Indicadores agregados','Histórico de alterações','Solicitações e publicações','Backups e restauração']},
 {title:'Projetos e parcerias',icon:'handshake',description:'Organize iniciativas, eventos e rede comunitária.',items:['Projetos e programas','Parceiros e comunidades','Eventos, oficinas e palestras']},
 {title:'Formações e participantes',icon:'graduation',description:'Planeje atividades formativas e gestão restrita de participantes.',items:['Cursos e trilhas','Matrículas e avaliações','Certificados']},
 {title:'Atualizações e manutenção',icon:'settings',description:'Acompanhe versões, sincronização e distribuição web.',items:['Versão do site e PWA','Integrações e sincronização','Publicação e atualização do backend','Tarefas administrativas']},
 {title:'Diagnóstico e problemas',icon:'activity',description:'Verificações de leitura e relatórios sem informações sensíveis.',items:['Estado do backend','Disponibilidade das integrações','Logs sanitizados e referências de erro','Exportação de diagnóstico']},
];
type Pane={id:string;title:string;role:string;description:string};
const extra=(id:string,title:string,role:string,description:string):Pane=>({id,title,role,description});
const custom:Record<number,Pane[]>={
 0:[extra('overview','Resumo do portal','any','Indicadores do acervo e atalhos.'),extra('guide','Como usar a administração','any','Passo a passo para quem cuida do portal.')],
 1:[extra('videos','Vídeos e playlists','editorial','Cadastrar, editar, revisar e arquivar links.'),extra('texts','Textos educativos','owner','Criar e editar textos para revisão.'),extra('editorial','Revisão editorial e PDFs','editorial','Aprovação, arquivos privados e manifesto.'),extra('inventory','Catálogo publicado','owner','Inventário do código, somente leitura.')],
 2:[extra('family-inventory','Ferramentas publicadas','owner','Consultar ferramentas e áreas familiares existentes.')],
 3:[extra('team-help','Fotos, redes e depoimentos','owner','Veja o que pode ser atualizado com segurança.')] ,
 4:[extra('providers','Provedores e grupos de cotas','owner','Cadastrar, editar e rotacionar integrações.'),extra('ai-operations','Revisões e configuração global','ai','Cotas, estratégia e verificação de cobrança.'),extra('ai-monitor','Consumo e monitoramento','owner','Consultar consumo real e geração.'),extra('content-gaps','Lacunas e solicitações de conteúdo','owner','Aprovar ou recusar assuntos ausentes do acervo.')],
 5:[extra('accounts','Contas e acessos','owner','Consultar membros e alterar elegibilidade.'),extra('permissions','Convites e permissões','owner','Convites e papéis delegados.')],
 6:[extra('reports','Indicadores agregados','reports','Consultar e exportar os indicadores do servidor.')],
 7:[],
 8:[extra('certificates-ops','Emissão e verificação','certificates','Emitir, verificar, baixar e revogar certificados.')],
 9:[extra('cache','Aplicativo e cache','owner','Diagnóstico do aplicativo instalado.')],
 10:[extra('diagnosis','Diagnóstico do dispositivo','owner','Verificar conexão, cache e exportar relatório local.'),extra('server-monitor','Monitoramento do servidor','owner','Consultar consumo e eventos registrados.')],
};
function panesFor(section:number):Pane[]{
 const modules=ADMIN_MODULES.filter(m=>m.section===section).map(m=>extra('record:'+m.id,m.title,'owner',m.description));
 return section===6||section===0?[...custom[section],...modules]:[...modules,...(custom[section]||[])];
}
const normalize=(s:string)=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim();
export function AdminWorkspace(){
 const {access}=useRemoteSession();
 const [update,setUpdate]=useState(updateState);useEffect(()=>subscribeUpdates(setUpdate),[]);
 const permitted=(p:Pane)=>p.role==='any'||access?.admin===true||(access?.roles||[]).includes(p.role);
 const allowedSections=sections.map((s,i)=>({s,i})).filter(({i})=>panesFor(i).some(permitted));
 const [active,setActive]=useState(0),[selected,setSelected]=useState(''),[detailOpen,setDetailOpen]=useState(false),[query,setQuery]=useState('');
 const sectionHeading=useRef<HTMLHeadingElement>(null),menuHeading=useRef<HTMLHeadingElement>(null),menuRef=useRef<HTMLElement>(null),paneHeading=useRef<HTMLDivElement>(null);
 const available=panesFor(active).filter(permitted),current=available.find(p=>p.id===selected)||available[0];
 const openSection=(i:number)=>{if(!panesFor(i).some(permitted))return;setActive(i);setSelected('');setDetailOpen(true);requestAnimationFrame(()=>revealAdminView(sectionHeading.current));};
 const backToMenu=()=>{setDetailOpen(false);requestAnimationFrame(()=>revealAdminView(menuRef.current?.querySelector<HTMLElement>('[data-admin-section="'+active+'"]')||menuHeading.current));};
 const openPane=(id:string)=>{setSelected(id);requestAnimationFrame(()=>revealAdminView(paneHeading.current));};
 const [catalogQuery,setCatalogQuery]=useState(''),[catalogKind,setCatalogKind]=useState('todos');
 const catalog=useMemo(()=>buildKnowledgeCatalog(),[]);
 const visibleCatalog=catalog.filter(d=>(catalogKind==='todos'||d.kind===catalogKind)&&normalize([d.title,d.area,d.kind].join(' ')).includes(normalize(catalogQuery)));
 const [diagnosis,setDiagnosis]=useState<string[]>([]),[diagnosing,setDiagnosing]=useState(false);
  const diagnose=async()=>{setDiagnosing(true);const lines=['Backend: sessão autorizada','Provedores: consultar monitoramento do servidor','Rede: '+(navigator.onLine?'online':'offline'),'Política de download: '+packMode()];try{const m=await loadPack();const s=await savedPack(m.entries);lines.push('Acervo autorizado: '+m.entries.length+' · armazenado: '+s.length);}catch{lines.push('Manifesto/cache indisponível');}try{const e=await navigator.storage?.estimate?.();if(e?.quota!==undefined&&e.usage!==undefined)lines.push('Armazenamento do navegador: '+Math.round(e.usage/1048576)+' MB utilizados; cota estimada '+Math.round(e.quota/1048576)+' MB');}catch{lines.push('Cota de armazenamento indisponível');}lines.push('Service worker: '+(navigator.serviceWorker?.controller?'controlando esta página':'não controla esta página'));setDiagnosis(lines);setDiagnosing(false);};
 const section=sections[active],record=ADMIN_MODULES.find(m=>'record:'+m.id===current?.id);
 const matchedSections=allowedSections.filter(({s,i})=>normalize([s.title,...s.items,...panesFor(i).filter(permitted).map(p=>p.title)].join(' ')).includes(normalize(query)));

 return <section className="admin-preview inner-hub" lang="pt-BR" aria-labelledby="admin-preview-title">
  <div className="inner-panel admin-preview-head"><img src={`${import.meta.env.BASE_URL}${import.meta.env.DEV ? "ludi-face.webp" : "pwa-icon-192.png"}`} alt="" width={64} height={64}/><div><span className="admin-kicker">LUDICAMENTE · PAINEL DE GESTÃO{currentRelease()?' · versão '+currentRelease().slice(0,8):''}</span><h1 id="admin-preview-title">Administração do Ludicamente</h1><p role="status" className="admin-session-status"><PortalIcon name="shield"/> Acesso autorizado · segundo fator confirmado</p></div><div className="admin-header-actions"><button className="btn ghost admin-refresh" type="button" onClick={()=>{if(window.confirm('Atualizar a página? Salve antes qualquer alteração em andamento.'))location.reload();}}><PortalIcon name="reset"/> Atualizar página</button><button className="btn ghost admin-logout" type="button" onClick={()=>void logout()}>Sair da sessão</button></div></div>
  {update==='ready'&&<div className="admin-update-notice" role="status"><PortalIcon name="reset"/><span><strong>Nova versão disponível</strong><br/>Salve suas alterações e use Atualizar página quando estiver pronta.</span></div>}
  <div className="admin-preview-layout" data-detail-open={detailOpen}>
   <nav ref={menuRef} className="inner-panel admin-preview-menu" aria-label="Menu administrativo"><h2 ref={menuHeading} tabIndex={-1} className="admin-nav-title">Áreas de trabalho</h2><p className="admin-nav-intro">Escolha o que deseja fazer.</p><label><span className="admin-search-label"><PortalIcon name="search"/>Buscar uma área</span><input type="search" value={query} onChange={e=>setQuery(e.target.value)} placeholder="Ex.: cartilhas ou vídeos"/></label><p className="admin-results-count" role="status">{matchedSections.length===1?"1 área encontrada":matchedSections.length+" áreas encontradas"}</p>
   {matchedSections.map(({s,i})=><button key={s.title} data-admin-section={i} type="button" aria-pressed={active===i} aria-label={s.title} className="btn ghost admin-nav-item" onClick={()=>openSection(i)}><span className="admin-icon-tile"><PortalIcon name={s.icon}/></span><span className="admin-nav-copy"><span className="admin-nav-label">{s.title}</span><small>{s.description}</small></span><span className="admin-nav-arrow" aria-hidden="true"><PortalIcon name="chevronRight"/></span></button>)}
   {!matchedSections.length&&<p>Nenhum área encontrada.</p>}
   </nav>
   <section className="inner-panel admin-preview-body" aria-labelledby="admin-preview-section">
    <div className="admin-section-heading"><button className="btn ghost admin-back-modules" type="button" onClick={backToMenu}><PortalIcon name="arrowLeft"/> Voltar aos módulos</button><div className="admin-breadcrumb">Administração <PortalIcon name="chevronRight"/> {section.title}</div><h2 ref={sectionHeading} tabIndex={-1} id="admin-preview-section"><span className="admin-icon-tile"><PortalIcon name={section.icon}/></span>{section.title}</h2><p>{section.description}</p></div>
    {available.length>1&&<nav className="admin-module-folders admin-pane-selector" aria-label="Recursos da área">{available.map(p=><button className="btn ghost admin-pane-card" type="button" key={p.id} aria-label={p.title} aria-pressed={current?.id===p.id} data-admin-pane={p.id} onClick={()=>openPane(p.id)}><span className="admin-pane-copy"><strong>{p.title}</strong><small>{p.description}</small></span><PortalIcon name="chevronRight"/></button>)}</nav>}
    <div ref={paneHeading} tabIndex={-1} className="admin-active-pane" data-active-pane={current?.id||''}>
    {current&&current.id!=='overview'&&<p className="admin-pane-intro">{current.description}</p>}
    {!current&&<p role="status">Não há recursos autorizados para esta conta.</p>}
    {record&&<ModuleScreen key={record.id} module={record}/>}
    {current?.id==='overview'&&<>
     <section className="admin-dash-welcome"><h3>O que você quer fazer hoje?</h3><p>O conteúdo chega ao público só depois de passar pela revisão e pela etapa de publicação.</p><div className="admin-quick-actions">
      {[1,3,6,10].filter(i=>panesFor(i).some(permitted)).map(i=><button className="btn ghost admin-task-card" key={i} type="button" aria-label={sections[i].title} onClick={()=>openSection(i)}><span className="admin-icon-tile"><PortalIcon name={sections[i].icon}/></span><span><strong>{sections[i].title}</strong><small>{sections[i].description}</small></span><PortalIcon name="chevronRight"/></button>)}
      <button className="btn ghost admin-task-card admin-help-card" type="button" aria-label="Abrir guia de uso" onClick={()=>openPane('guide')}><span className="admin-icon-tile"><PortalIcon name="folder"/></span><span><strong>Precisa de ajuda?</strong><small>Veja como usar cada área do painel.</small></span><PortalIcon name="chevronRight"/></button>
     </div></section>
     <section className="admin-dash-data" aria-label="Inventário incorporado ao site">
      <h3>Acervo incorporado ao site</h3><p>Contagem desta versão do portal. Não inclui rascunhos, cadastros privados ou acessos de visitantes.</p>
      <dl className="admin-stats">{[[ARTIGOS.length,'Artigos'],[ESTUDOS_BASE.length,'Estudos'],[CARTILHAS.length,'Cartilhas'],[approvedPdfRecords(PDF_CATALOG).length,'PDFs aprovados'],[approvedOfflineMedia(OFFLINE_MEDIA).length,'Mídias autorizadas'],[FERRAMENTAS.length,'Ferramentas infantis'],[SECOES_FAM.length,'Áreas familiares']].map(([n,label])=><div key={label}><dt>{label}</dt><dd>{n}</dd></div>)}</dl>
     </section>
    </>}
    {current?.id==='guide'&&<AdminGuide/>}
    {current?.id==='team-help'&&<AdminGuide teamOnly/>}
    {current?.id==='videos'&&<VideoAdmin/>}
    {current?.id==='texts'&&<AdminConnected key="texts" section={1}/>}
    {current?.id==='editorial'&&<OperationsScreen key="editorial" section={1}/>}
    {current?.id==='inventory'&&<>{true&&<article className="card"><h3>Inventário do catálogo público</h3><p>Somente leitura: conteúdo incluído no código. Cadastros privados não alteram automaticamente o catálogo publicado.</p><div className="admin-catalog-controls"><label>Filtrar catálogo<input type="search" value={catalogQuery} onChange={e=>setCatalogQuery(e.target.value)}/></label><label>Tipo<select value={catalogKind} onChange={e=>setCatalogKind(e.target.value)}><option value="todos">Todos</option>{[...new Set(catalog.map(d=>d.kind))].sort().map(k=><option key={k}>{k}</option>)}</select></label></div><p role="status">{visibleCatalog.length} registros · exibindo até 50</p><div className="admin-inventory">{visibleCatalog.slice(0,50).map(d=><div key={d.kind+':'+d.id+':'+d.route}><strong>{d.title}</strong><span>{d.badge}{d.area?' · '+d.area:''}</span></div>)}</div></article>}</>}
    {current?.id==='family-inventory'&&<>{true&&<article className="card"><h3>Inventário das ferramentas</h3><ul>{FERRAMENTAS.map(t=><li key={t.id}><strong>{t.t}</strong> · {t.d}</li>)}</ul><h3>Áreas de apoio familiar</h3><ul>{SECOES_FAM.map(t=><li key={t.id}>{t.t}</li>)}</ul></article>}</>}
    {current?.id==='providers'&&<AdminConnected key="providers" section={4}/>}
    {current?.id==='ai-operations'&&<OperationsScreen key="ai" section={4}/>}
    {current?.id==='content-gaps'&&<ContentGapScreen/>}
    {(current?.id==='ai-monitor'||current?.id==='server-monitor')&&<AdminConnected key={current.id} section={4} monitorOnly/>}
    {current?.id==='accounts'&&<AccessScreen/>}
    {current?.id==='permissions'&&<OperationsScreen key="permissions" section={5}/>}
    {current?.id==='reports'&&<OperationsScreen key="reports" section={6}/>}
    {current?.id==='certificates-ops'&&<OperationsScreen key="certificates" section={8}/>}
    {current?.id==='cache'&&<>{true&&<article className="card"><h3>Verificação do aplicativo e cache</h3><button className="btn ghost" type="button" disabled={diagnosing} onClick={()=>void diagnose()}>{diagnosing?'Verificando…':'Verificar agora'}</button>{diagnosis.length>0&&<ul>{diagnosis.map(line=><li key={line}>{line}</li>)}</ul>}</article>}</>}
    {current?.id==='diagnosis'&&<>{true&&<article className="card"><h3>Verificação do aplicativo e cache</h3><button className="btn ghost" type="button" disabled={diagnosing} onClick={()=>void diagnose()}>{diagnosing?'Verificando…':'Verificar agora'}</button>{diagnosis.length>0&&<ul>{diagnosis.map(line=><li key={line}>{line}</li>)}</ul>}</article>}{true&&<article className="card"><h3>Diagnóstico local (sem rede)</h3><p>Conexão Supabase: sessão autorizada.</p><p>APIs: operações sujeitas às permissões do servidor.</p><p>Conectividade do dispositivo: {navigator.onLine?'online':'offline'}.</p><button type="button" className="btn ghost" onClick={()=>{const url=URL.createObjectURL(new Blob([JSON.stringify({backend:'sessão autorizada',providers:'consultar servidor',online:navigator.onLine,timestamp:new Date().toISOString()},null,2)],{type:'application/json'}));const a=document.createElement('a');a.href=url;a.download='ludicamente-diagnostico-local.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}}>Baixar relatório local</button></article>}</>}
    </div>
   </section>
  </div>
 </section>;
}
