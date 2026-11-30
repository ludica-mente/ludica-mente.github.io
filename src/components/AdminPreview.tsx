import {revealAdminView} from './admin/navigation';
import {VideoAdmin} from './admin/VideoAdmin';
import {OperationsScreen} from './admin/OperationsScreen';
import {ModuleDirectory} from './admin/ModuleDirectory';
import {AdminConnected} from './AdminConnected';
import {remoteConfigured,logout} from '../utils/ludiRemote';
import {LudiRemoteSessionView,useRemoteSession} from './LudiRemoteSession';
import React, {useMemo,useRef,useState} from 'react';
import {createPortal} from 'react-dom';
import {PortalIcon, type PortalIconName} from './PortalIcon';
import {buildKnowledgeCatalog} from '../utils/knowledgeSearch';
import {FERRAMENTAS,SECOES_FAM} from '../data/portalData';
import {OFFLINE_MEDIA,approvedOfflineMedia} from '../data/offlineMedia';
import {loadPack,savedPack,packMode} from '../utils/offlinePack';
import {approvedPdfRecords} from '../utils/pdfLibrary';
import {PDF_CATALOG} from '../data/pdfCatalog';
import {ARTIGOS,ESTUDOS_BASE,CARTILHAS} from '../data/portalData';
import {createBackdropDismiss} from '../utils/dialogDismiss';
import {AI_PRESETS,AI_PROTOCOL_LABELS} from '../../shared/ai-provider-catalog.mjs';
const sections: {title:string;icon:PortalIconName;description:string;items:string[]}[] = [
 {title:'Visão geral',icon:'dashboard',description:'Acompanhe a plataforma, o acervo e os serviços.',items:['Acervo educativo','Estado das integrações','Publicações e revisão','Ações rápidas']},
 {title:'Biblioteca e conteúdos',icon:'folder',description:'Gerencie materiais e sua revisão profissional.',items:['Artigos e estudos','Cartilhas, PDFs e capas','Vídeos, áudios e links','Publicação e revisão','Catálogo geral e traduções','Lixeira e restauração']},
 {title:'Brincar e vida em família',icon:'puzzle',description:'Organize ferramentas e recursos de apoio.',items:['Atividades e jogos','Orientações familiares','Rede de apoio','Jornada familiar e recursos']},
 {title:'Equipe e atendimento',icon:'people',description:'Atualize perfis e informações institucionais.',items:['Fotografias e biografias','Locais e horários','Agenda']},
 {title:'Ludi e integrações',icon:'spark',description:'Provedores, limites e disponibilidade da assistente.',items:['Provedores e modelos de IA','Cotas por conta e consumo','Balanceamento e contingência','Renovação por janela de cota','Integração com o acervo aprovado','Rotação e revogação de chaves']},
 {title:'Usuários e segurança',icon:'shield',description:'Controle de acesso, permissões e privacidade.',items:['Administradores e convites','Permissões por módulo','Sessões e MFA','Privacidade e retenção']},
 {title:'Indicadores e histórico',icon:'chart',description:'Acompanhe alterações e indicadores agregados.',items:['Indicadores agregados','Histórico de alterações','Solicitações e publicações','Backups e restauração']},
 {title:'Projetos e parcerias',icon:'handshake',description:'Organize iniciativas, eventos e rede comunitária.',items:['Projetos e programas','Parceiros e comunidades','Eventos, oficinas e palestras']},
 {title:'Formações e participantes',icon:'graduation',description:'Planeje atividades formativas e gestão restrita de participantes.',items:['Cursos e trilhas','Matrículas e avaliações','Certificados']},
 {title:'Atualizações e manutenção',icon:'settings',description:'Acompanhe versões, sincronização e distribuição web.',items:['Versão do site e PWA','Integrações e sincronização','Publicação e atualização do backend','Tarefas administrativas']},
 {title:'Diagnóstico e problemas',icon:'activity',description:'Verificações de leitura e relatórios sem informações sensíveis.',items:['Estado do backend','Disponibilidade das integrações','Logs sanitizados e referências de erro','Exportação de diagnóstico']},
];
// Never mount the administrative workspace until the server confirms an authorized MFA session.
export function AdminPreview(){
 const session=useRemoteSession();
 const authorized=remoteConfigured&&session.authenticated&&session.access&&!session.access.mfaRequired&&(session.access.admin||(session.access.roles?.length??0)>0);
 if(!authorized)return <section className="admin-login inner-hub" lang="pt-BR" aria-labelledby="admin-login-title">
  <div className="admin-login-card">
   <img src={`${import.meta.env.BASE_URL}ludi-face.webp`} alt="" width={72} height={72}/>
   <p className="admin-login-kicker"><PortalIcon name="lock"/> Área restrita</p>
   <h1 id="admin-login-title">Administração do Ludicamente</h1>
   <p>Entre com sua conta autorizada para acessar o painel.</p>
   <LudiRemoteSessionView session={session} restricted/>
   <a className="btn ghost admin-login-back" href="#inicio"><PortalIcon name="arrowLeft"/> Voltar ao início</a>
  </div>
 </section>;
 return <AdminWorkspace/>;
}
function AdminWorkspace(){
 const [providerId,setProviderId]=useState('gemini'); const [strategy,setStrategy]=useState('quota-aware'); const preset=AI_PRESETS.find(p=>p.id===providerId);
 const [active,setActive]=useState(0);const [detailOpen,setDetailOpen]=useState(false);const sectionHeading=useRef<HTMLHeadingElement>(null);const menuHeading=useRef<HTMLHeadingElement>(null);const menuRef=useRef<HTMLElement>(null);
 const openSection=(i:number)=>{setActive(i);setDetailOpen(true);requestAnimationFrame(()=>revealAdminView(sectionHeading.current));};
 const backToMenu=()=>{setDetailOpen(false);requestAnimationFrame(()=>{const selected=menuRef.current?.querySelector<HTMLElement>('[data-admin-section="'+active+'"]');revealAdminView(selected||menuHeading.current);});};const [catalogQuery,setCatalogQuery]=useState('');const [catalogKind,setCatalogKind]=useState('todos');const [diagnosis,setDiagnosis]=useState<string[]>([]);const [diagnosing,setDiagnosing]=useState(false);const catalog=useMemo(()=>buildKnowledgeCatalog(),[]);const visibleCatalog=catalog.filter(d=>(catalogKind==='todos'||d.kind===catalogKind)&&[d.title,d.area,d.kind].join(' ').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().includes(catalogQuery.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase()));
 const diagnose=async()=>{setDiagnosing(true);const lines=['Backend: sessão autorizada','Provedores: consultar monitoramento do servidor','Rede: '+(navigator.onLine?'online':'offline'),'Política de download: '+packMode()];try{const m=await loadPack();const s=await savedPack(m.entries);lines.push('Acervo autorizado: '+m.entries.length+' · armazenado: '+s.length);}catch{lines.push('Manifesto/cache indisponível');}try{const e=await navigator.storage?.estimate?.();if(e?.quota!==undefined&&e.usage!==undefined)lines.push('Armazenamento do navegador: '+Math.round(e.usage/1048576)+' MB utilizados; cota estimada '+Math.round(e.quota/1048576)+' MB');}catch{lines.push('Cota de armazenamento indisponível');}lines.push('Service worker: '+(navigator.serviceWorker?.controller?'controlando esta página':'não controla esta página'));setDiagnosis(lines);setDiagnosing(false);}; const [query,setQuery]=useState(''); const dialog=useRef<HTMLDialogElement>(null);
 const dismiss=useMemo(()=>createBackdropDismiss(()=>dialog.current?.close()),[]); const section=sections[active];
 return <section className="admin-preview inner-hub" lang="pt-BR" aria-labelledby="admin-preview-title">
  <div className="inner-panel admin-preview-head"><img src={`${import.meta.env.BASE_URL}ludi-face.webp`} alt="" width={52} height={52}/><div><h1 id="admin-preview-title">Administração do Ludicamente</h1><p role="status">Sessão administrativa autorizada.</p></div><button className="btn ghost admin-logout" type="button" onClick={()=>void logout()}>Sair da sessão</button></div>
  <div className="admin-preview-layout" data-detail-open={detailOpen}><nav ref={menuRef} className="inner-panel admin-preview-menu" aria-label="Menu administrativo"><h2 ref={menuHeading} tabIndex={-1} className="admin-nav-title">Módulos administrativos</h2><p className="admin-nav-intro">Escolha uma área para abrir sua tela.</p><label><span className="admin-search-label"><PortalIcon name="search"/>Buscar módulos</span><input type="search" value={query} onChange={e=>setQuery(e.target.value)} placeholder="Nome ou recurso"/></label>{sections.map((s,i)=>({s,i})).filter(({s})=>[s.title,...s.items].join(" ").normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().includes(query.normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().trim())).map(({s,i})=><button key={s.title} data-admin-section={i} type="button" aria-pressed={active===i} className="btn ghost admin-nav-item" onClick={()=>openSection(i)}><span className="admin-icon-tile"><PortalIcon name={s.icon}/></span><span className="admin-nav-label">{s.title}</span><span className="admin-nav-arrow"><PortalIcon name="chevronRight"/></span></button>)}</nav>
   <section className="inner-panel admin-preview-body" aria-labelledby="admin-preview-section"><div className="admin-section-heading"><button className="btn ghost admin-back-modules" type="button" onClick={backToMenu}><PortalIcon name="arrowLeft"/> Voltar aos módulos</button><div className="admin-breadcrumb">Administração <PortalIcon name="chevronRight"/> {section.title}</div><h2 ref={sectionHeading} tabIndex={-1} id="admin-preview-section"><span className="admin-icon-tile"><PortalIcon name={section.icon}/></span>{section.title}</h2><p>{section.description}</p></div>
    {remoteConfigured&&<AdminConnected key={active} section={active}/>}
    <ModuleDirectory key={active} section={active}/>
    {active===1&&<VideoAdmin/>}
    <OperationsScreen key={'ops-'+active} section={active}/>
    {active===0&&<div className="admin-preview-metrics">{[[ARTIGOS.length,'Artigos'],[ESTUDOS_BASE.length,'Estudos'],[CARTILHAS.length,'Cartilhas'],[approvedPdfRecords(PDF_CATALOG).length,'PDFs aprovados'],[approvedOfflineMedia(OFFLINE_MEDIA).length,'Mídias autorizadas'],[FERRAMENTAS.length,'Ferramentas infantis'],[SECOES_FAM.length,'Áreas familiares'],[AI_PRESETS.length,'Integrações de IA previstas']].map(([n,label])=><article className="card" key={label}><strong>{n}</strong><span>{label}</span></article>)}</div>}
    {active===0&&<div className="admin-preview-metrics">{[1,4,9,10].map(i=><button className="btn ghost" key={i} type="button" onClick={()=>openSection(i)}><PortalIcon name={sections[i].icon}/>Abrir {sections[i].title}</button>)}</div>}
    {(active===9||active===10)&&<article className="card"><h3>Verificação do aplicativo e cache</h3><button className="btn ghost" type="button" disabled={diagnosing} onClick={()=>void diagnose()}>{diagnosing?'Verificando…':'Verificar agora'}</button>{diagnosis.length>0&&<ul>{diagnosis.map(line=><li key={line}>{line}</li>)}</ul>}</article>}
    {active===1&&<article className="card"><h3>Inventário do catálogo público</h3><p>Leitura local, sem dados privados. Edição e publicação aguardam autenticação.</p><div className="admin-catalog-controls"><label>Filtrar catálogo<input type="search" value={catalogQuery} onChange={e=>setCatalogQuery(e.target.value)}/></label><label>Tipo<select value={catalogKind} onChange={e=>setCatalogKind(e.target.value)}><option value="todos">Todos</option>{[...new Set(catalog.map(d=>d.kind))].sort().map(k=><option key={k}>{k}</option>)}</select></label></div><p role="status">{visibleCatalog.length} registros · exibindo até 50</p><div className="admin-inventory">{visibleCatalog.slice(0,50).map(d=><div key={d.kind+':'+d.id+':'+d.route}><strong>{d.title}</strong><span>{d.badge}{d.area?' · '+d.area:''}</span></div>)}</div></article>}
    {active===2&&<article className="card"><h3>Inventário das ferramentas</h3><ul>{FERRAMENTAS.map(t=><li key={t.id}><strong>{t.t}</strong> · {t.d}</li>)}</ul><h3>Áreas de apoio familiar</h3><ul>{SECOES_FAM.map(t=><li key={t.id}>{t.t}</li>)}</ul></article>}
    {active===10&&<article className="card"><h3>Diagnóstico local (sem rede)</h3><p>Conexão Supabase: sessão autorizada.</p><p>APIs: operações sujeitas às permissões do servidor.</p><p>Conectividade do dispositivo: {navigator.onLine?'online':'offline'}.</p><button type="button" className="btn ghost" onClick={()=>{const url=URL.createObjectURL(new Blob([JSON.stringify({backend:'sessão autorizada',providers:'consultar servidor',online:navigator.onLine,timestamp:new Date().toISOString()},null,2)],{type:'application/json'}));const a=document.createElement('a');a.href=url;a.download='ludicamente-diagnostico-local.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}}>Baixar relatório local</button></article>}
    {active===4&&<><article className="card"><h3>Provedores de inteligência artificial</h3><p>Nenhum provedor conectado. Cadastro, edição e exclusão dependem de sessão administrativa e armazenamento seguro no servidor.</p><p>{AI_PRESETS.length} modelos de integração no catálogo, nenhum ativado.</p><button className="btn" type="button" onClick={()=>dialog.current?.showModal()}>Visualizar cadastro de API</button><button className="btn ghost" type="button" onClick={()=>dialog.current?.showModal()} aria-label="Adicionar provedor de IA"><PortalIcon name="spark"/> + Adicionar provedor</button></article><article className="card"><h3>Cotas e consumo</h3><p>Mensagens restantes: indisponível</p><p>Requisições e tokens: aguardando conexão. Nenhum saldo é estimado sem dados do servidor.</p></article><article className="card"><h3>Roteamento e balanceamento</h3><p>Seleção por prioridade, saldo proporcional, concorrência ou latência; bloqueio por falha e renovação conforme política. As estratégias dependem de métricas persistidas e verificação do plano.</p><p>Tráfego real, disponibilidade e latência: indisponíveis.</p></article></>}
    <details className="admin-section-scope"><summary><PortalIcon name="list"/> Escopo e recursos desta área</summary><ul>{section.items.map(item=><li key={item}>{item}</li>)}</ul><p>Os recursos disponíveis estão nas telas acima. Os demais aguardam integração ou desenvolvimento complementar.</p></details>
   </section>
  </div>
  {createPortal(<dialog ref={dialog} className="admin-provider-dialog preferences-dialog" aria-labelledby="admin-provider-title" {...dismiss}>
   <div className="preferences-heading"><h2 id="admin-provider-title">Cadastro de provedor de IA</h2><button className="btn ghost" type="button" autoFocus aria-label="Fechar cadastro" onClick={()=>dialog.current?.close()}><PortalIcon name="close"/></button></div>
   <p>Prévia do formulário. Cadastro disponível após autenticação e conexão ao backend.</p>
   <label>Escolher modelo de integração<select value={providerId} onChange={e=>setProviderId(e.target.value)}>{AI_PRESETS.map(p=><option key={p.id} value={p.id}>{p.mark} · {p.name}</option>)}<option value="custom-compatible">+ Outro provedor compatível</option></select></label>
   <article className="card" style={{overflowWrap:'anywhere'}}><h3><span aria-hidden="true" style={{display:'inline-block',border:'1px solid currentColor',borderRadius:8,padding:'4px 8px',marginRight:8}}>{preset?.mark??'API'}</span>{preset?.name??'Provedor personalizado'}</h3><p>{preset?AI_PROTOCOL_LABELS[preset.protocol as keyof typeof AI_PROTOCOL_LABELS]:'OpenAI Chat Completions'} · {preset?.auth??'Autenticação conforme registro seguro'}</p>{preset?<><p>{preset.endpoint}</p><a href={preset.docs} target="_blank" rel="noopener noreferrer">Documentação oficial</a></>:<p>Selecione um destino previamente aprovado no servidor. Não são aceitas URLs livres, IPs privados ou serviços locais pelo gateway público.</p>}<p>Plano e cotas: confirmar no painel do fornecedor. Nenhum serviço é considerado gratuito automaticamente.</p></article>
   <label>Estratégia (simulação de configuração)<select value={strategy} onChange={e=>setStrategy(e.target.value)}><option value="quota-aware">Saldo proporcional</option><option value="least-busy">Menos ocupado</option><option value="latency">Menor latência</option></select></label>
   <fieldset className="admin-provider-fields" disabled><legend>Configuração do provedor</legend>
    <label>Nome da integração<input type="text" placeholder="Nome para identificar a integração"/></label>
    {!preset&&<label>Identificador do destino aprovado<input type="text" placeholder="Registro do servidor"/></label>}
    <label>Grupo de cota da conta<input type="text" placeholder="Mesmo grupo para chaves da mesma conta"/></label>
    <label>Modelo<input type="text" placeholder="Identificador do modelo"/></label>
    <label>{preset?.auth==='basic'?'Usuário e senha':'Chave de API / token'}<input type="password" placeholder="Campo seguro, somente gravação" autoComplete="off"/></label>{providerId==='anthropic'&&<label>Versão da API<input type="text" value="2023-06-01" readOnly/></label>}
    <label>Limite diário de requisições<input type="number" min="1" placeholder="Limite do provedor"/></label>
    <label>Limite diário de tokens<input type="number" min="1" placeholder="Limite do provedor"/></label>
    <label>Limite por minuto<input type="number" min="1"/></label>
    <label>Tokens por minuto<input type="number" min="1"/></label><label>Requisições por mês<input type="number" min="1"/></label><label>Tokens por mês<input type="number" min="1"/></label><label>Máximo de chamadas simultâneas<input type="number" min="1"/></label><label>Máximo de tokens de saída<input type="number" min="1" max="512"/></label><label>Prioridade<input type="number" min="1" max="1000"/></label><label>Tipo de janela<select><option>Calendário diário</option><option>Calendário mensal</option><option>Janela fixa verificada</option><option>Janela móvel (integração futura)</option></select></label>
    <label>Fuso IANA<input type="text" placeholder="Ex.: America/Cuiaba, somente se confirmado"/></label><label>Horário de renovação<input type="time"/></label><label><input type="checkbox"/> Plano gratuito e cobrança desabilitada, verificados</label>
   </fieldset>
   <p>As credenciais serão gravadas exclusivamente no servidor e nunca exibidas novamente.</p><button type="button" className="btn" disabled>Salvar provedor</button> <button type="button" className="btn ghost" disabled>Testar conexão</button>
  </dialog>,document.body)}
 </section>;
}
