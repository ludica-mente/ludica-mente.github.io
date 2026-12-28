import React,{useEffect,useMemo,useRef,useState} from 'react';
import {PortalIcon,type PortalIconName} from './PortalIcon';
import {revealAdminView} from './admin/navigation';
import {ModuleScreen} from './admin/ModuleScreen';
import {AccessScreen} from './admin/AccessScreen';
import {ContentGapScreen} from './admin/ContentGapScreen';
import {VideoAdmin} from './admin/VideoAdmin';
import {AdminGuide} from './admin/AdminGuide';
import './admin/workspace.css';
import './admin/console.css';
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
 {title:'Ludi e integrações',icon:'spark',description:'Provedores de IA, APIs, webhooks, cotas e disponibilidade.',items:['Provedores e modelos de IA','Cotas por conta e consumo','Balanceamento e contingência','Renovação por janela de cota','Integração com o acervo aprovado','Rotação e revogação de chaves','API e webhooks']},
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
 4:[extra('providers','Provedores e grupos de cotas','owner','Cadastrar, editar e rotacionar integrações.'),extra('ai-operations','Revisões e configuração global','ai','Cotas, estratégia e verificação de cobrança.'),extra('ai-monitor','Consumo e monitoramento','owner','Consultar consumo real e geração.'),extra('api-webhooks','API e webhooks','owner','Contratos e disponibilidade das integrações reais.'),extra('content-gaps','Lacunas e solicitações de conteúdo','owner','Aprovar ou recusar assuntos ausentes do acervo.')],
 5:[extra('accounts','Contas e acessos','owner','Consultar membros e alterar elegibilidade.'),extra('permissions','Convites e permissões','owner','Convites e papéis delegados.')],
 6:[extra('reports','Indicadores agregados','reports','Consultar e exportar os indicadores do servidor.')],
 7:[],
 8:[extra('certificates-ops','Emissão e verificação','certificates','Emitir, verificar, baixar e revogar certificados.')],
 9:[extra('maintenance-navigation','Aplicativo e cache','owner','Acessar diagnóstico do aplicativo instalado.')],
 10:[extra('diagnosis','Diagnóstico do dispositivo','owner','Verificar conexão, cache e exportar relatório local.')],
};
function panesFor(section:number):Pane[]{
 const modules=ADMIN_MODULES.filter(m=>m.section===section).map(m=>extra('record:'+m.id,m.title,'owner',m.description));
 if(section===4){const all=[...modules,...custom[4]];return [...all.filter(p=>p.id==='api-webhooks'),...all.filter(p=>p.id!=='api-webhooks')];}
 return section===6||section===0?[...custom[section],...modules]:[...modules,...(custom[section]||[])];
}
const navGroups=[{label:'Administração',sections:[0,3,4,5,6,10]},{label:'Espaço de trabalho',sections:[1,2,7,8]},{label:'Configuração',sections:[9]}];
const normalize=(s:string)=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim();
export function AdminWorkspace(){
 const {access}=useRemoteSession();
 const [update,setUpdate]=useState(updateState);useEffect(()=>subscribeUpdates(setUpdate),[]);
 const permitted=(p:Pane)=>p.role==='any'||access?.admin===true||(access?.roles||[]).includes(p.role);
 const allowedSections=sections.map((s,i)=>({s,i})).filter(({i})=>panesFor(i).some(permitted));
 const [active,setActive]=useState(0),[selected,setSelected]=useState(''),[query,setQuery]=useState(''),[collapsed,setCollapsed]=useState(false);
 const sectionHeading=useRef<HTMLHeadingElement>(null),menuHeading=useRef<HTMLHeadingElement>(null),menuRef=useRef<HTMLElement>(null),paneHeading=useRef<HTMLDivElement>(null);
 const available=panesFor(active).filter(permitted),current=available.find(p=>p.id===selected)||available[0];
 // Move focus after the view commits, but never steal focus from an interaction
 // that occurred while the animation frame was pending (including search typing).
 const revealFrame=useRef<number|null>(null);
 useEffect(()=>()=>{if(revealFrame.current!==null)cancelAnimationFrame(revealFrame.current);},[]);
 const scheduleReveal=(target:()=>HTMLElement|null,scroll=true)=>{const previous=document.activeElement;if(revealFrame.current!==null)cancelAnimationFrame(revealFrame.current);revealFrame.current=requestAnimationFrame(()=>{revealFrame.current=null;const focused=document.activeElement;if(focused&&focused!==previous&&focused!==document.body&&focused!==document.documentElement)return;if(scroll)revealAdminView(target());else target()?.focus({preventScroll:true});});};
 const openSection=(i:number,pane='')=>{if(!panesFor(i).some(permitted))return;setActive(i);setSelected(pane);setQuery('');scheduleReveal(()=>sectionHeading.current);};
 const openPane=(id:string)=>{setSelected(id);scheduleReveal(()=>paneHeading.current,false);};
 const globalSearch=useRef<HTMLInputElement>(null);useEffect(()=>{const shortcut=(e:KeyboardEvent)=>{if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k'){e.preventDefault();globalSearch.current?.focus();}};window.addEventListener('keydown',shortcut);return()=>window.removeEventListener('keydown',shortcut);},[]);
 const [catalogQuery,setCatalogQuery]=useState(''),[catalogKind,setCatalogKind]=useState('todos');
 const catalog=useMemo(()=>buildKnowledgeCatalog(),[]);
 const visibleCatalog=catalog.filter(d=>(catalogKind==='todos'||d.kind===catalogKind)&&normalize([d.title,d.area,d.kind].join(' ')).includes(normalize(catalogQuery)));
 const [diagnosis,setDiagnosis]=useState<string[]>([]),[diagnosing,setDiagnosing]=useState(false);
  const diagnose=async()=>{setDiagnosing(true);const lines=['Backend: sessão autorizada','Provedores: consultar monitoramento do servidor','Rede: '+(navigator.onLine?'online':'offline'),'Política de download: '+packMode()];try{const m=await loadPack();const s=await savedPack(m.entries);lines.push('Acervo autorizado: '+m.entries.length+' · armazenado: '+s.length);}catch{lines.push('Manifesto/cache indisponível');}try{const e=await navigator.storage?.estimate?.();if(e?.quota!==undefined&&e.usage!==undefined)lines.push('Armazenamento do navegador: '+Math.round(e.usage/1048576)+' MB utilizados; cota estimada '+Math.round(e.quota/1048576)+' MB');}catch{lines.push('Cota de armazenamento indisponível');}lines.push('Service worker: '+(navigator.serviceWorker?.controller?'controlando esta página':'não controla esta página'));setDiagnosis(lines);setDiagnosing(false);};
 const section=sections[active],record=ADMIN_MODULES.find(m=>'record:'+m.id===current?.id);
 const inventoryCounts=[{n:ARTIGOS.length,label:'Artigos',icon:'document'},{n:ESTUDOS_BASE.length,label:'Estudos',icon:'chart'},{n:CARTILHAS.length,label:'Cartilhas',icon:'book'},{n:approvedPdfRecords(PDF_CATALOG).length,label:'PDFs aprovados',icon:'folder'},{n:approvedOfflineMedia(OFFLINE_MEDIA).length,label:'Mídias autorizadas',icon:'video'},{n:FERRAMENTAS.length,label:'Ferramentas infantis',icon:'puzzle'},{n:SECOES_FAM.length,label:'Áreas familiares',icon:'heart'}] as const;
 const inventoryMax=Math.max(1,...inventoryCounts.map(v=>v.n));
 const total=inventoryCounts.reduce((a,b)=>a+b.n,0),pdfShare=Math.round(approvedPdfRecords(PDF_CATALOG).length/Math.max(1,PDF_CATALOG.length)*100);
 const chartPoints=inventoryCounts.map((v,i)=>[8+i*624/(inventoryCounts.length-1),183-v.n/inventoryMax*147]);
 const chartLine=chartPoints.map(([x,y],i)=>{if(!i)return `M ${x} ${y}`;const [a,b]=chartPoints[i-1],m=(a+x)/2;return `C ${m} ${b}, ${m} ${y}, ${x} ${y}`;}).join(' ');
 const colors=['#2ee59d','#f5b84c','#5ec8e6','#fb7185','#93b8a7','#17b57c','#8b9bdc'];
 let donutOffset=0;
 const exportInventory=()=>{const csv=['categoria,quantidade',...inventoryCounts.map(({n,label})=>`${label},${n}`)].join('\n');const url=URL.createObjectURL(new Blob([csv],{type:'text/csv;charset=utf-8'}));const a=document.createElement('a');a.href=url;a.download='ludicamente-acervo.csv';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);};
 const matchedSections=allowedSections.filter(({s,i})=>normalize([s.title,...s.items,...panesFor(i).filter(permitted).map(p=>p.title)].join(' ')).includes(normalize(query)));

 return <section className="admin-preview inner-hub ludi-console" lang="pt-BR" aria-labelledby="admin-preview-title">
  <header className="ludi-console-scene"><div className="ludi-console-wordmark" aria-hidden="true">Ludicamente<span>.</span></div><div className="ludi-console-scene-copy"><h1 id="admin-preview-title">Console de gestão<br className="ludi-console-mobile-br"/> Ludicamente</h1></div></header>
  {update==='ready'&&<div className="admin-update-notice" role="status"><PortalIcon name="reset"/><span><strong>Nova versão disponível</strong><br/>Salve suas alterações e use Atualizar página quando estiver pronta. Você precisará entrar novamente.</span></div>}
  <div className="admin-preview-layout" data-collapsed={collapsed}>
   <aside className="ludi-console-sidebar">
    <div className="ludi-console-sidebar-brand"><span className="ludi-console-brand-icon" aria-hidden="true">L</span><h2 ref={menuHeading} tabIndex={-1} className="admin-nav-title">Ludicamente</h2></div>
    <nav ref={menuRef} className="admin-preview-menu" aria-label="Menu administrativo">
     <div className="ludi-console-menu-groups">{navGroups.map(group=><div className="ludi-console-menu-group" key={group.label}>
      {group.sections.some(i=>allowedSections.some(x=>x.i===i))&&<h3>{group.label}</h3>}
      {group.sections.flatMap(i=>allowedSections.filter(x=>x.i===i)).map(({s,i})=><button key={s.title} data-admin-section={i} type="button" aria-pressed={active===i} aria-label={s.title} title={s.title} className="btn ghost admin-nav-item" onClick={()=>openSection(i)}><span className="admin-icon-tile"><PortalIcon name={s.icon}/></span><span className="admin-nav-copy"><span className="admin-nav-label">{s.title}</span></span></button>)}
     </div>)}</div>
    </nav>
    <div className="ludi-console-sidebar-footer"><button type="button" className="btn ghost ludi-console-subitem" aria-label="Abrir guia de administração" onClick={()=>openSection(0,'guide')}><PortalIcon name="book"/><span>Central de ajuda</span></button><div className="ludi-console-account"><span className="ludi-console-account-icon"><PortalIcon name="shield"/></span><span><strong>{access?.admin?'Administrador':'Acesso delegado'}</strong><small>Segundo fator confirmado</small></span></div><button type="button" className="btn ghost ludi-console-collapse" aria-label={collapsed?'Expandir menu':'Recolher menu'} aria-pressed={collapsed} onClick={()=>setCollapsed(v=>!v)}><PortalIcon name={collapsed?'chevronRight':'arrowLeft'}/>{!collapsed&&<span>Recolher</span>}</button></div>
   </aside>
   <section className="admin-preview-body" aria-labelledby="admin-preview-section">
    <div className="ludi-console-topbar"><div className="ludi-console-search"><PortalIcon name="search"/><input ref={globalSearch} type="search" aria-label="Buscar no painel" value={query} onChange={e=>setQuery(e.target.value)} placeholder="Buscar áreas e recursos…"/><kbd aria-hidden="true">⌘K</kbd>{query.trim()&&<div className="ludi-console-search-results">{matchedSections.length===0?<p>Nada encontrado</p>:matchedSections.map(({s,i})=><button type="button" key={i} onClick={()=>openSection(i)}><span>{s.title}</span><PortalIcon name="chevronRight"/></button>)}</div>}</div><div className="ludi-console-mode"><a href="#inicio">Portal</a><span aria-current="page">Admin</span></div><div className="ludi-console-tag"><span>PT-BR</span></div><div className="ludi-console-top-right"><span className="ludi-console-verified"><i aria-hidden="true"/>Sessão autorizada</span><button className="btn ghost admin-refresh" aria-label="Atualizar página" title="Atualizar página" type="button" onClick={()=>{if(window.confirm('Atualizar a página? Salve antes qualquer alteração em andamento. A atualização encerra esta sessão; será necessário entrar novamente.'))location.reload();}}><PortalIcon name="reset"/></button><button className="btn ghost admin-logout" aria-label="Sair da sessão" title="Sair da sessão" type="button" onClick={()=>void logout()}><PortalIcon name="shield"/></button></div></div>
    <div className="ludi-console-content">
    <div className="admin-section-heading"><div><h2 ref={sectionHeading} tabIndex={-1} id="admin-preview-section">{section.title}</h2><p>{section.description}</p></div>{current?.id==='overview'&&<div className="ludi-console-heading-actions"><span className="ludi-console-version"><PortalIcon name="clock"/>{currentRelease()?'v. '+currentRelease().slice(0,8):'Versão local'}</span><button className="btn" type="button" onClick={exportInventory}><PortalIcon name="download"/> Exportar</button></div>}</div>
    {available.length>1&&current?.id!=='overview'&&<nav className="admin-module-folders admin-pane-selector" aria-label="Recursos da área">{available.map(p=><button className="btn ghost admin-pane-card" type="button" key={p.id} aria-label={p.title} aria-pressed={current?.id===p.id} data-admin-pane={p.id} onClick={()=>openPane(p.id)}><span className="admin-pane-copy"><strong>{p.title}</strong><small>{p.description}</small></span><PortalIcon name="chevronRight"/></button>)}</nav>}
    <div ref={paneHeading} tabIndex={-1} className="admin-active-pane" data-active-pane={current?.id||''}>
    {current&&current.id!=='overview'&&<p className="admin-pane-intro">{current.description}</p>}
    {!current&&<p role="status">Não há recursos autorizados para esta conta.</p>}
    {record&&<ModuleScreen key={record.id} module={record}/>}
    {current?.id==='overview'&&<>
     <div className="ludi-console-reference-grid">
      <article className="card ludi-console-chart"><div className="ludi-console-chart-kpis"><div><small>REGISTROS DO ACERVO</small><strong>{total}</strong><span className="ludi-console-pill">Versão atual</span></div><div><small>PDFs APROVADOS</small><strong>{approvedPdfRecords(PDF_CATALOG).length}</strong></div><span className="ludi-console-chart-legend"><i/> Categorias</span></div><svg viewBox="0 0 640 200" className="ludi-console-area-chart" role="img" aria-label="Distribuição do acervo por categoria, não temporal" preserveAspectRatio="none"><defs><linearGradient id="ludi-chart-fill" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#2ee59d" stopOpacity=".38"/><stop offset="100%" stopColor="#2ee59d" stopOpacity="0"/></linearGradient></defs>{[50,100,150].map(y=><line key={y} x1="0" x2="640" y1={y} y2={y} stroke="rgba(255,255,255,.06)"/>)}<path d={`${chartLine} L 632 200 L 8 200 Z`} fill="url(#ludi-chart-fill)"/><path d={chartLine} stroke="#2ee59d" strokeWidth="2.5" fill="none"/>{chartPoints.map(([x,y],i)=><circle key={i} cx={x} cy={y} r="2.6" stroke="#2ee59d" strokeWidth="1.6" fill="#04120e"/>)}</svg><div className="ludi-console-axis">{inventoryCounts.map(({n,label})=><span key={label} title={`${label}: ${n}`}>{n}</span>)}</div><p>Categorias desta versão; sem série temporal ou visitantes únicos.</p></article>
      <article className="card ludi-console-gauge-card"><div className="ludi-console-gauge"><svg viewBox="0 0 190 120" role="img" aria-label={`${pdfShare}% dos PDFs do catálogo estão aprovados`}>{Array.from({length:40},(_,i)=>{const a=Math.PI-i/39*Math.PI;return <line key={i} x1={95+Math.cos(a)*74} y1={102-Math.sin(a)*74} x2={95+Math.cos(a)*86} y2={102-Math.sin(a)*86} stroke={i/39*100<=pdfShare?'#2ee59d':'rgba(255,255,255,.14)'} strokeWidth="4" strokeLinecap="round"/>;})}</svg><strong>{pdfShare}%</strong><span>PDFs aprovados</span><small>Catálogo da versão atual</small></div><div className="ludi-console-gauge-footer">PDFs do catálogo <b>{PDF_CATALOG.length}</b></div></article>
      <article className="card ludi-console-heatmap"><h3>Distribuição do acervo</h3><div className="ludi-console-heatmap-rows">{inventoryCounts.map(({label,n})=><div key={label}><span>{label}</span>{Array.from({length:9},(_,i)=><i aria-hidden="true" key={i} style={{background:i<Math.ceil(n/inventoryMax*9)?'rgba(46,229,157,.65)':'rgba(46,229,157,.08)'}}/>)}<b>{n}</b></div>)}</div><p>Escala relativa ao maior grupo da versão.</p></article>
      <article className="card ludi-console-donut-card"><h3>Composição do acervo</h3><div className="ludi-console-donut"><svg viewBox="0 0 120 120" role="img" aria-label="Participação de cada categoria no total"><g transform="rotate(-90 60 60)">{inventoryCounts.map(({n,label},i)=>{const length=n/Math.max(1,total)*301.6,start=donutOffset;donutOffset+=length;return <circle key={label} cx="60" cy="60" r="48" fill="none" stroke={colors[i]} strokeWidth="15" strokeDasharray={`${Math.max(0,length-1)} 301.6`} strokeDashoffset={-start}/>;})}</g><text x="60" y="62" textAnchor="middle" fill="currentColor" fontSize="20" fontWeight="700">{total}</text><text x="60" y="77" textAnchor="middle" fill="#93b8a7" fontSize="10">itens</text></svg><ul>{inventoryCounts.map(({n,label},i)=><li key={label}><i style={{background:colors[i]}}/><span>{label}</span><b>{(n/Math.max(1,total)*100).toFixed(1)}%</b></li>)}</ul></div></article>
     </div>
     <section className="card ludi-console-session"><h3>Estado da administração</h3><dl><div><dt>Segundo fator</dt><dd>Confirmado</dd></div><div><dt>Permissões</dt><dd>{access?.admin?'Administrador':'Delegadas'}</dd></div><div><dt>Conexão do navegador</dt><dd>{navigator.onLine?'Online':'Offline'}</dd></div><div><dt>Geração de IA desta sessão</dt><dd>{access?.aiEnabled?'Disponível':'Não disponível'}</dd></div></dl><p>Consumo real e registros estão nas áreas autorizadas.</p>{access?.admin&&<button type="button" className="btn ghost" onClick={()=>openSection(4,'ai-monitor')}>Consultar monitoramento</button>}</section>
     <section className="admin-dash-welcome"><h3>O que você quer fazer hoje?</h3><p>O conteúdo chega ao público após revisão e publicação.</p><div className="admin-quick-actions">{[1,3,6,10].filter(i=>panesFor(i).some(permitted)).map(i=><button className="btn ghost admin-task-card" key={i} type="button" aria-label={sections[i].title} onClick={()=>openSection(i)}><span className="admin-icon-tile"><PortalIcon name={sections[i].icon}/></span><span><strong>{sections[i].title}</strong><small>{sections[i].description}</small></span><PortalIcon name="chevronRight"/></button>)}<button className="btn ghost admin-task-card admin-help-card" type="button" aria-label="Abrir guia de uso" onClick={()=>openPane('guide')}><PortalIcon name="folder"/>Precisa de ajuda?</button></div></section>
    </>}
    {current?.id==='guide'&&<AdminGuide/>}
    {current?.id==='team-help'&&<AdminGuide teamOnly/>}
    {current?.id==='videos'&&<VideoAdmin/>}
    {current?.id==='texts'&&<AdminConnected key="texts" section={1}/>}
    {current?.id==='editorial'&&<OperationsScreen key="editorial" section={1}/>}
    {current?.id==='inventory'&&<>{true&&<article className="card"><h3>Inventário do catálogo público</h3><p>Somente leitura: conteúdo incluído no código. Cadastros privados não alteram automaticamente o catálogo publicado.</p><div className="admin-catalog-controls"><label>Filtrar catálogo<input type="search" value={catalogQuery} onChange={e=>setCatalogQuery(e.target.value)}/></label><label>Tipo<select value={catalogKind} onChange={e=>setCatalogKind(e.target.value)}><option value="todos">Todos</option>{[...new Set(catalog.map(d=>d.kind))].sort().map(k=><option key={k}>{k}</option>)}</select></label></div><p role="status">{visibleCatalog.length} registros · exibindo até 50</p><div className="admin-inventory">{visibleCatalog.slice(0,50).map(d=><div key={d.kind+':'+d.id+':'+d.route}><strong>{d.title}</strong><span>{d.badge}{d.area?' · '+d.area:''}</span></div>)}</div></article>}</>}
    {current?.id==='family-inventory'&&<>{true&&<article className="card"><h3>Inventário das ferramentas</h3><ul>{FERRAMENTAS.map(t=><li key={t.id}><strong>{t.t}</strong> · {t.d}</li>)}</ul><h3>Áreas de apoio familiar</h3><ul>{SECOES_FAM.map(t=><li key={t.id}>{t.t}</li>)}</ul></article>}</>}
    {current?.id==='api-webhooks'&&<section className="ludi-console-api" aria-label="API e webhooks">
      <div className="card ludi-console-api-table"><div className="ludi-console-table-scroll"><table><thead><tr><th>Item</th><th>Detalhe</th><th>Status</th><th>Ação</th></tr></thead><tbody>
        <tr><td><span className="ludi-console-table-item"><i><PortalIcon name="database"/></i><b>API Ludicamente</b></span></td><td>Operações do painel: <code>ludi-api</code>, sessão autenticada e permissões no servidor.</td><td><span className="ludi-console-pill">Sessão autorizada</span></td><td><button type="button" className="btn ghost" onClick={()=>openPane('ai-monitor')}>Ver consumo e monitoramento</button></td></tr>
        <tr><td><span className="ludi-console-table-item"><i><PortalIcon name="spark"/></i><b>Provedores de IA</b></span></td><td>Gerenciamento real de chaves, grupos, cotas, modelos e contingência. O teste de chave não confirma gratuidade de geração.</td><td><span className="ludi-console-pill">{access?.aiEnabled?'Disponível nesta sessão':'Geração não disponível'}</span></td><td><button type="button" className="btn ghost" onClick={()=>openPane('providers')}>Gerenciar integrações de IA</button></td></tr>
        <tr><td><span className="ludi-console-table-item"><i><PortalIcon name="activity"/></i><b>Webhooks</b></span></td><td>Nenhum gerenciamento de webhooks está habilitado no backend desta versão. Não há URL de entrega ou histórico confirmado.</td><td><span className="ludi-console-pill unavailable">Indisponível</span></td><td><button type="button" className="btn ghost" disabled>Cadastrar webhook</button></td></tr>
        <tr><td><span className="ludi-console-table-item"><i><PortalIcon name="lock"/></i><b>Chaves de API externas</b></span></td><td>Emissão e rotação de tokens externos não habilitadas. Segredos nunca são exibidos neste painel.</td><td><span className="ludi-console-pill unavailable">Indisponível</span></td><td><button type="button" className="btn ghost" disabled>Emitir chave externa</button></td></tr>
      </tbody></table></div></div>
      <div className="ludi-console-api-actions"><button type="button" className="btn" onClick={()=>openPane('providers')}>Gerenciar provedores</button><button type="button" className="btn ghost" onClick={()=>openPane('ai-operations')}>Revisões e cotas</button></div>
    </section>}
    {current?.id==='providers'&&<AdminConnected key="providers" section={4}/>}
    {current?.id==='ai-operations'&&<OperationsScreen key="ai" section={4}/>}
    {current?.id==='content-gaps'&&<ContentGapScreen/>}
    {current?.id==='ai-monitor'&&<AdminConnected key={current.id} section={4} monitorOnly/>}
    {current?.id==='accounts'&&<AccessScreen/>}
    {current?.id==='permissions'&&<OperationsScreen key="permissions" section={5}/>}
    {current?.id==='reports'&&<OperationsScreen key="reports" section={6}/>}
    {current?.id==='certificates-ops'&&<OperationsScreen key="certificates" section={8}/>}
    {current?.id==='maintenance-navigation'&&<article className="card"><h3>Aplicativo e cache</h3><p>As verificações do aplicativo estão reunidas na seção Diagnóstico e problemas, sem duplicar os controles.</p><button type="button" className="btn ghost" onClick={()=>openSection(10,'diagnosis')}>Abrir diagnóstico do aplicativo</button></article>}
    {current?.id==='diagnosis'&&<><article className="card"><h3>Monitoramento do servidor</h3><p>O consumo e os eventos registrados estão reunidos em Ludi e integrações.</p><button type="button" className="btn ghost" onClick={()=>openSection(4,'ai-monitor')}>Abrir monitoramento do servidor</button></article>{true&&<article className="card"><h3>Verificação do aplicativo e cache</h3><button className="btn ghost" type="button" disabled={diagnosing} onClick={()=>void diagnose()}>{diagnosing?'Verificando…':'Verificar agora'}</button>{diagnosis.length>0&&<ul>{diagnosis.map(line=><li key={line}>{line}</li>)}</ul>}</article>}{true&&<article className="card"><h3>Diagnóstico local (sem rede)</h3><p>Conexão Supabase: sessão autorizada.</p><p>APIs: operações sujeitas às permissões do servidor.</p><p>Conectividade do dispositivo: {navigator.onLine?'online':'offline'}.</p><button type="button" className="btn ghost" onClick={()=>{const url=URL.createObjectURL(new Blob([JSON.stringify({backend:'sessão autorizada',providers:'consultar servidor',online:navigator.onLine,timestamp:new Date().toISOString()},null,2)],{type:'application/json'}));const a=document.createElement('a');a.href=url;a.download='ludicamente-diagnostico-local.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}}>Baixar relatório local</button></article>}</>}
    </div>
    </div>
   </section>
  </div>
  <div className="ludi-console-footnote">ludica-mente.github.io</div>
 </section>;
}

