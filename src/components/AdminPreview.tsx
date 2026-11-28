import React, {useMemo,useRef,useState} from 'react';
import {createPortal} from 'react-dom';
import {PortalIcon, type PortalIconName} from './PortalIcon';
import {ARTIGOS,ESTUDOS_BASE,CARTILHAS} from '../data/portalData';
import {createBackdropDismiss} from '../utils/dialogDismiss';
const sections: {title:string;icon:PortalIconName;description:string;items:string[]}[] = [
 {title:'Visão geral',icon:'home',description:'Acompanhe a plataforma, o acervo e os serviços.',items:['Acervo educativo','Estado das integrações','Publicações e revisão']},
 {title:'Biblioteca e conteúdos',icon:'book',description:'Gerencie materiais e sua revisão profissional.',items:['Artigos e estudos','Cartilhas, PDFs e capas','Vídeos e links','Publicação e revisão']},
 {title:'Brincar e vida em família',icon:'heart',description:'Organize ferramentas e recursos de apoio.',items:['Atividades e jogos','Orientações familiares','Rede de apoio']},
 {title:'Equipe e atendimento',icon:'people',description:'Atualize perfis e informações institucionais.',items:['Fotografias e biografias','Locais e horários','Agenda']},
 {title:'Ludi e integrações',icon:'spark',description:'Provedores, limites e disponibilidade da assistente.',items:['Provedores de IA','Cotas e consumo','Balanceamento e contingência']},
 {title:'Usuários e segurança',icon:'shield',description:'Controle de acesso, permissões e privacidade.',items:['Administradores','Permissões','Privacidade']},
 {title:'Indicadores e histórico',icon:'list',description:'Acompanhe alterações e indicadores agregados.',items:['Indicadores','Histórico de alterações','Diagnósticos e backups']},
];
export function AdminPreview(){
 const [active,setActive]=useState(0); const dialog=useRef<HTMLDialogElement>(null);
 const dismiss=useMemo(()=>createBackdropDismiss(()=>dialog.current?.close()),[]); const section=sections[active];
 return <section className="admin-preview inner-hub" lang="pt-BR" aria-labelledby="admin-preview-title">
  <div className="inner-panel admin-preview-head"><img src={`${import.meta.env.BASE_URL}ludi-face.webp`} alt="" width={52} height={52}/><div><h1 id="admin-preview-title">Administração do Ludicamente</h1><p role="status">Prévia administrativa · Supabase não conectado. Não insira chaves nem dados pessoais.</p></div></div>
  <div className="admin-preview-layout"><nav className="inner-panel admin-preview-menu" aria-label="Menu administrativo">{sections.map((s,i)=><button key={s.title} type="button" aria-pressed={active===i} className="btn ghost" onClick={()=>setActive(i)}><PortalIcon name={s.icon}/>{s.title}</button>)}</nav>
   <section className="inner-panel admin-preview-body" aria-labelledby="admin-preview-section"><h2 id="admin-preview-section">{section.title}</h2><p>{section.description}</p>
    {active===0&&<div className="admin-preview-metrics">{[[ARTIGOS.length,'Artigos'],[ESTUDOS_BASE.length,'Estudos'],[CARTILHAS.length,'Cartilhas']].map(([n,label])=><article className="card" key={label}><strong>{n}</strong><span>{label}</span></article>)}</div>}
    {active===4&&<><article className="card"><h3>Provedores de inteligência artificial</h3><p>Nenhum provedor conectado. Cadastro, edição e exclusão dependem de sessão administrativa e armazenamento seguro no servidor.</p><button className="btn" type="button" onClick={()=>dialog.current?.showModal()}>Visualizar cadastro de API</button></article><article className="card"><h3>Cotas e consumo</h3><p>Mensagens restantes: indisponível</p><p>Requisições e tokens: aguardando conexão. Nenhum saldo é estimado sem dados do servidor.</p></article></>}
    <div className="admin-preview-metrics">{section.items.map(item=><article className="card" key={item}><h3>{item}</h3><p>Gestão em preparação</p></article>)}</div>
   </section>
  </div>
  {createPortal(<dialog ref={dialog} className="admin-provider-dialog preferences-dialog" aria-labelledby="admin-provider-title" {...dismiss}>
   <div className="preferences-heading"><h2 id="admin-provider-title">Cadastro de provedor de IA</h2><button className="btn ghost" type="button" autoFocus aria-label="Fechar cadastro" onClick={()=>dialog.current?.close()}><PortalIcon name="close"/></button></div>
   <p>Prévia do formulário. Cadastro disponível após autenticação e conexão ao backend.</p>
   <fieldset className="admin-provider-fields" disabled><legend>Configuração do provedor</legend>
    <label>Nome da integração<input type="text" placeholder="Nome para identificar a integração"/></label>
    <label>Provedor<select defaultValue=""><option value="">Selecionar provedor</option><option>Google Gemini</option><option>OpenAI</option><option>xAI (Grok)</option></select></label>
    <label>Modelo<input type="text" placeholder="Identificador do modelo"/></label>
    <label>Chave de API<input type="password" placeholder="Campo seguro, somente gravação" autoComplete="off"/></label>
    <label>Limite diário de requisições<input type="number" min="1" placeholder="Limite do provedor"/></label>
    <label>Limite diário de tokens<input type="number" min="1" placeholder="Limite do provedor"/></label>
    <label>Limite por minuto<input type="number" min="1"/></label>
    <label>Prioridade<input type="number" min="1"/></label>
    <label>Fuso e horário de renovação<input type="text" placeholder="Conforme a conta do provedor"/></label>
   </fieldset>
   <p>As credenciais serão gravadas exclusivamente no servidor e nunca exibidas novamente.</p><button type="button" className="btn" disabled>Salvar provedor</button>
  </dialog>,document.body)}
 </section>;
}
