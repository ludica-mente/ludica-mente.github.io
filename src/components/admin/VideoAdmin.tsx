import React,{useEffect,useState} from 'react';
import {VIDEO_TOPICS,parseYouTubeLink,videoDraft,youtubeUrls} from '../../../shared/video-library.mjs';
import {remoteConfigured,remoteAction} from '../../utils/ludiRemote';
import {useRemoteSession} from '../LudiRemoteSession';
import {PortalIcon} from '../PortalIcon';
type Row={id:string;revision:number;kind:string;youtube_id:string;topic:string;origin:string;title:string;channel:string;description:string;status:string};
const statusLabels:Record<string,string>={draft:'Rascunho',approved:'Aprovado',archived:'Arquivado'};
type Candidate={kind:'video'|'playlist';youtubeId:string};
type Suggestion=Candidate&{title:string;channel:string;description:string;watch:string};
type Exclusion={kind:Candidate['kind'];youtube_id:string;blocked_at:string};
const keyOf=(kind:string,id:string)=>kind+':'+id;
export function VideoAdmin(){
 const {access}=useRemoteSession(),allowed=remoteConfigured&&(access?.admin===true||(access?.roles||[]).includes('editorial'));
 const [rows,setRows]=useState<Row[]>([]),[editing,setEditing]=useState<Row|null>(null),[message,setMessage]=useState(''),[busy,setBusy]=useState(false),[review,setReview]=useState<Row|null>(null),[filter,setFilter]=useState('all');
 const [lookup,setLookup]=useState(''),[topic,setTopic]=useState('autismo'),[source,setSource]=useState(''),[candidates,setCandidates]=useState<Candidate[]>([]),[ignored,setIgnored]=useState<Candidate[]>([]),[selected,setSelected]=useState<Candidate|null>(null),[ready,setReady]=useState(false),[catalogQuery,setCatalogQuery]=useState('');
 const [discovery,setDiscovery]=useState(false),[scopeKind,setScopeKind]=useState<Candidate['kind']>('video'),[suggestions,setSuggestions]=useState<Suggestion[]>([]),[next,setNext]=useState<string|null>(null),[discoveryBusy,setDiscoveryBusy]=useState(false),[discoveryMessage,setDiscoveryMessage]=useState(''),[exclusions,setExclusions]=useState<Exclusion[]>([]),[exclusionPage,setExclusionPage]=useState(0),[selectedSuggestion,setSelectedSuggestion]=useState<Suggestion|null>(null);
 const selectedDetails=selected&&selectedSuggestion&&keyOf(selected.kind,selected.youtubeId)===keyOf(selectedSuggestion.kind,selectedSuggestion.youtubeId)?selectedSuggestion:null;
 useEffect(()=>{let active=true;setDiscovery(false);setSuggestions([]);setExclusions([]);setNext(null);
  if(allowed)void remoteAction<{data:{enabled:boolean}}>('video_discovery_state').then(r=>{if(active)setDiscovery(r.data.enabled===true);}).catch(()=>{});
  return()=>{active=false;};
 },[allowed]);
 async function discover(cursor?:string){
  if(!discovery||discoveryBusy)return;
  setDiscoveryBusy(true);setDiscoveryMessage('');
  try{const result=await remoteAction<{data:Suggestion[];nextCursor:string|null}>('video_discover',{kind:scopeKind,topic,cursor});setSuggestions(result.data);setNext(result.nextCursor);setDiscoveryMessage(result.data.length+' sugestão(ões) nesta página, sem os links já conhecidos.');}
  catch{setDiscoveryMessage('Não foi possível buscar. Aguarde antes de tentar novamente ou use a busca manual.');}
  finally{setDiscoveryBusy(false);}
 }
 async function listExclusions(offset=0){
  const r=await remoteAction<{data:Exclusion[]}>('video_exclusion_list',{offset});
  setExclusions(r.data);setExclusionPage(offset);
 }
 async function exclusion(item:Candidate,operation:'add'|'restore'){
  if(!discovery||discoveryBusy)return;
  setDiscoveryBusy(true);setDiscoveryMessage('');
  try{
   await remoteAction('video_exclusion_'+operation,{kind:item.kind,youtubeId:item.youtubeId});
   if(operation==='add')setSuggestions(rows=>rows.filter(x=>keyOf(x.kind,x.youtubeId)!==keyOf(item.kind,item.youtubeId)));
   setDiscoveryMessage(operation==='add'?'Link excluído das buscas futuras.':'Link voltou a ficar disponível para descoberta.');
   try{await listExclusions();}catch{setDiscoveryMessage('Alteração registrada; não foi possível atualizar a lista agora.');}
  }catch{setDiscoveryMessage('Não foi possível registrar a alteração.');}
  finally{setDiscoveryBusy(false);}
 }
 const known=new Set(rows.map(r=>keyOf(r.kind,r.youtube_id)));
 const remaining=candidates.filter(v=>!known.has(keyOf(v.kind,v.youtubeId))&&!ignored.some(i=>keyOf(i.kind,i.youtubeId)===keyOf(v.kind,v.youtubeId)));
 const load=async()=>{setRows((await remoteAction<{data:Row[]}>('video_list')).data);setReady(true);};
 useEffect(()=>{let current=true;setRows([]);setEditing(null);setReview(null);setReady(false);setSource('');setCandidates([]);setIgnored([]);setSelected(null);if(allowed)void remoteAction<{data:Row[]}>('video_list').then(r=>{if(current){setRows(r.data);setReady(true);}}).catch(()=>{if(current)setMessage('Consulta não concluída.');});return()=>{current=false;};},[allowed]);
 const run=async(action:string,payload:Record<string,unknown>)=>{if(!allowed||busy)return false;setBusy(true);setMessage('');try{await remoteAction(action,payload);await load();setMessage('Operação registrada.');return true;}catch{setMessage('Operação não concluída. Confira permissões, duplicidade e revisão.');return false;}finally{setBusy(false);}};
 function importLinks(){
  const found=new Map<string,Candidate>();
  let invalid=0;
  for(const link of source.trim().split(/\s+/).filter(Boolean).slice(0,100)){
   const parsed=parseYouTubeLink(link,'playlist')||parseYouTubeLink(link,'video');
   if(!parsed){invalid++;continue;}
   const kind=parsed.kind==='video'?'video':'playlist';const item:Candidate={kind,youtubeId:parsed.youtubeId};
   found.set(keyOf(kind,item.youtubeId),item);
  }
  setCandidates(prev=>[...new Map([...prev.map(x=>[keyOf(x.kind,x.youtubeId),x] as const),...found]).values()].slice(0,100));
  setSource('');setMessage(invalid?invalid+' endereço(s) inválido(s) ignorado(s).':'Fila atualizada. Links já cadastrados ou arquivados não aparecem.');
 }
 return <section className="card video-admin" aria-label="Administração da videoteca"><h3><PortalIcon name="video"/> Vídeos e playlists do YouTube</h3><p>Cadastre links específicos. A aprovação libera a coleção no catálogo online quando a integração estiver habilitada. A playlist inclui os itens futuros do mesmo endereço: use somente curadoria confiável e monitore mudanças.</p><p>{allowed?'Sessão editorial autorizada.':'Prévia: cadastros e publicação exigem Supabase e autenticação editorial com MFA.'}</p>
 {allowed&&<section className="admin-video-discovery" aria-label="Descobrir vídeos">
  <h4>Encontrar conteúdo novo</h4><p>Abra uma busca no YouTube e cole os links aqui. Nada é publicado por essa busca. {discovery?'Use a busca automática por tema ou cole links manualmente.':'A pesquisa automática no painel ainda não está conectada.'}</p>
  <label>Buscar no YouTube<input type="search" value={lookup} maxLength={150} onChange={e=>setLookup(e.target.value)} placeholder="Ex.: Comunicação e autismo"/></label>
  {lookup.trim()&&<a className="btn ghost" href={'https://www.youtube.com/results?search_query='+encodeURIComponent(lookup.trim())} target="_blank" rel="noopener noreferrer">Abrir resultados no YouTube (nova aba)</a>}
  <label>Tema para os novos rascunhos<select value={topic} disabled={discoveryBusy} onChange={e=>{setTopic(e.target.value);setSuggestions([]);setNext(null);}}>{VIDEO_TOPICS.map(t=><option key={t.id} value={t.id}>{t.pt}</option>)}</select></label>
  {discovery&&topic!=='producao'&&<div className="admin-video-discovery" aria-label="Pesquisa oficial do YouTube">
   <p>Pesquisa editorial em lotes pequenos, com limite diário. Nenhum resultado é publicado sem revisão. Não use nomes ou dados pessoais nas buscas.</p>
   <label>Tipo da busca oficial<select value={scopeKind} disabled={discoveryBusy} onChange={e=>{setScopeKind(e.target.value==='playlist'?'playlist':'video');setSuggestions([]);setNext(null);}}><option value="video">Vídeos avulsos</option><option value="playlist">Playlists</option></select></label>
   <div className="btns"><button className="btn" type="button" disabled={discoveryBusy} onClick={()=>void discover()}>Pesquisar por tema</button>{next&&<button className="btn ghost" type="button" disabled={discoveryBusy} onClick={()=>void discover(next)}>Próxima página de sugestões</button>}</div>
   <p role="status">{discoveryBusy?'Consultando…':discoveryMessage}</p>
   <ul>{suggestions.filter(item=>!known.has(keyOf(item.kind,item.youtubeId))).map(item=><li key={keyOf(item.kind,item.youtubeId)}><strong>{item.title}</strong><p>{item.channel}</p><a href={youtubeUrls(item.kind,item.youtubeId)?.watch} target="_blank" rel="noopener noreferrer">Conferir no YouTube</a><div className="btns"><button className="btn ghost" type="button" disabled={discoveryBusy} onClick={()=>{setEditing(null);setSelected(item);setSelectedSuggestion(item);}}>Preparar rascunho</button><button className="btn ghost" type="button" disabled={discoveryBusy} onClick={()=>void exclusion(item,'add')}>Excluir das sugestões futuras</button></div></li>)}</ul>
   <button type="button" className="btn ghost" disabled={discoveryBusy} onClick={()=>{setDiscoveryBusy(true);void listExclusions().catch(()=>setDiscoveryMessage('Lista indisponível.')).finally(()=>setDiscoveryBusy(false));}}>Ver exclusões salvas</button>
   {!!exclusions.length&&<><ul>{exclusions.map(item=><li key={keyOf(item.kind,item.youtube_id)}>{item.youtube_id} · {item.kind==='video'?'Vídeo':'Playlist'} <button className="btn ghost" disabled={discoveryBusy} type="button" onClick={()=>void exclusion({kind:item.kind,youtubeId:item.youtube_id},'restore')}>Restaurar na busca</button></li>)}</ul><div className="btns">{exclusionPage>0&&<button type="button" className="btn ghost" disabled={discoveryBusy} onClick={()=>{setDiscoveryBusy(true);void listExclusions(Math.max(0,exclusionPage-100)).catch(()=>setDiscoveryMessage('Lista indisponível.')).finally(()=>setDiscoveryBusy(false));}}>Exclusões anteriores</button>}{exclusionPage<900&&exclusions.length===100&&<button type="button" className="btn ghost" disabled={discoveryBusy} onClick={()=>{setDiscoveryBusy(true);void listExclusions(exclusionPage+100).catch(()=>setDiscoveryMessage('Lista indisponível.')).finally(()=>setDiscoveryBusy(false));}}>Mais exclusões</button>}</div></>}
  </div>}
  <label>Links para revisar (até 100)<textarea value={source} maxLength={40000} onChange={e=>setSource(e.target.value)} placeholder="Cole um endereço por linha" rows={3}/></label>
  <button type="button" className="btn ghost" disabled={!ready||busy||!source.trim()} onClick={importLinks}>Separar links novos</button>
  <p>{remaining.length} links novos nesta sessão. Cadastros existentes, inclusive arquivados, ficam fora da fila.</p>
  <ul>{remaining.map(item=><li key={keyOf(item.kind,item.youtubeId)}><a target="_blank" rel="noopener noreferrer" href={youtubeUrls(item.kind,item.youtubeId)?.watch}>{item.kind==='video'?'Vídeo':'Playlist'} · {item.youtubeId}</a><div className="btns"><button type="button" className="btn ghost" onClick={()=>{setEditing(null);setSelectedSuggestion(null);setSelected(item);}}>Preparar rascunho</button><button type="button" className="btn ghost" onClick={()=>{setIgnored(x=>[...x,item]);if(selected===item)setSelected(null);}}>Ignorar nesta sessão</button></div></li>)}</ul>
  {!!ignored.length&&<details><summary>Ignorados nesta sessão ({ignored.length})</summary><ul>{ignored.map(item=><li key={keyOf(item.kind,item.youtubeId)}>{item.youtubeId} <button type="button" className="btn ghost" onClick={()=>setIgnored(x=>x.filter(i=>i!==item))}>Recolocar na fila</button></li>)}</ul><p>Esta lista não é compartilhada nem salva. Arquive cadastros para manter sua exclusão nas buscas em sessões futuras.</p></details>}
 </section>}
 <form className="ludi-remote-form" key={editing?.id??(selected?keyOf(selected.kind,selected.youtubeId):'new')} onSubmit={async e=>{e.preventDefault();const el=e.currentTarget,d=new FormData(el);const payload=Object.fromEntries(d);const draft=videoDraft(payload);if(!draft){setMessage('Confira o tipo, o link HTTPS do YouTube e os campos obrigatórios.');return;}if(rows.some(r=>r.id!==editing?.id&&keyOf(r.kind,r.youtube_id)===keyOf(draft.kind,draft.youtubeId))){setMessage('Este endereço já consta da biblioteca, inclusive entre os arquivados.');return;}if(await run('video_save',{...payload,id:editing?.id,revision:editing?.revision})){setEditing(null);setSelected(null);el.reset();}}}><fieldset disabled={!allowed||busy}><legend>{editing?'Editar link (retorna a rascunho)':'Cadastrar link'}</legend><label>Título<input name="title" required maxLength={180} defaultValue={editing?.title??selectedDetails?.title}/></label><label>Tipo<select name="kind" defaultValue={editing?.kind??selected?.kind??'video'}><option value="playlist">Playlist dinâmica</option><option value="video">Vídeo individual</option></select></label><label>Link HTTPS do YouTube<input name="url" type="url" required maxLength={1000} defaultValue={editing?youtubeUrls(editing.kind,editing.youtube_id)?.watch:selected?youtubeUrls(selected.kind,selected.youtubeId)?.watch:''}/></label><label>Canal / autoria<input name="channel" required maxLength={120} defaultValue={editing?.channel??selectedDetails?.channel}/></label><label>Tema<select name="topic" required defaultValue={editing?.topic??topic}>{VIDEO_TOPICS.map(t=><option key={t.id} value={t.id}>{t.pt}</option>)}</select></label><label>Origem<select name="origin" defaultValue={editing?.origin??'curated'}><option value="curated">Curadoria de terceiros</option><option value="original">Produção do Ludicamente</option></select></label><label>Descrição editorial<textarea name="description" required maxLength={600} defaultValue={editing?.description??selectedDetails?.description}/></label><button className="btn" type="submit">Salvar link como rascunho</button>{editing&&<button type="button" className="btn ghost" onClick={()=>setEditing(null)}>Cancelar edição</button>}</fieldset></form>
 {allowed&&<><div className="admin-catalog-controls"><label>Buscar entre os cadastrados<input value={catalogQuery} onChange={e=>setCatalogQuery(e.target.value)} type="search" placeholder="Título, canal ou ID"/></label><label>Situação<select value={filter} onChange={e=>setFilter(e.target.value)}><option value="all">Todas</option>{Object.entries(statusLabels).map(([k,v])=><option key={k} value={k}>{v}</option>)}</select></label></div>{ready&&rows.length===0&&<p>Nenhum vídeo ou playlist cadastrado.</p>}<div className="admin-inventory">{rows.filter(r=>(filter==='all'||r.status===filter)&&[r.title,r.channel,r.youtube_id].some(v=>v.toLocaleLowerCase('pt-BR').includes(catalogQuery.trim().toLocaleLowerCase('pt-BR')))).map(r=><article key={r.id} className="card"><h4>{r.title}</h4><p>{r.channel} · {statusLabels[r.status]} · revisão {r.revision}</p><a href={youtubeUrls(r.kind,r.youtube_id)?.watch} rel="noopener noreferrer" target="_blank">Conferir no YouTube</a><div className="btns">{r.status!=='archived'&&<button type="button" className="btn ghost" disabled={busy} onClick={()=>{setEditing(r);setReview(null);setSelected(null);}}>Editar</button>}{r.status==='draft'&&<button type="button" className="btn" disabled={busy} onClick={()=>setReview(r)}>Revisar e aprovar</button>}{r.status!=='archived'?<button type="button" className="btn ghost" disabled={busy} onClick={()=>{if(window.confirm('Retirar este link do catálogo e arquivar?'))void run('video_archive',{id:r.id,revision:r.revision});}}>Arquivar e excluir da busca</button>:<button type="button" className="btn ghost" disabled={busy} onClick={()=>void run('video_restore',{id:r.id,revision:r.revision})}>Restaurar rascunho</button>}</div></article>)}</div>{review&&<form className="ludi-remote-form" key={review.id} onSubmit={async e=>{e.preventDefault();const d=new FormData(e.currentTarget);if(await run('video_approve',{id:review.id,revision:review.revision,evidence:String(d.get('evidence')),reviewed:d.has('reviewed'),trusted:d.has('trusted')}))setReview(null);}}><fieldset disabled={busy}><legend>Aprovar: {review.title}</legend><label>Referência da revisão profissional/editorial<textarea name="evidence" required maxLength={500}/></label><label><input type="checkbox" name="reviewed" required/> Conteúdo, autoria, público e adequação revisados</label><label><input type="checkbox" name="trusted" required/> {review.kind==='playlist'?'Curador confiável; aceito que itens futuros da playlist apareçam automaticamente e assumo sua revisão periódica.':'Link e autorização de incorporação conferidos.'}</label><button className="btn">Confirmar aprovação</button><button className="btn ghost" type="button" onClick={()=>setReview(null)}>Cancelar</button></fieldset></form>}<button className="btn ghost" type="button" disabled={busy} onClick={()=>void load().catch(()=>setMessage('Consulta não concluída.'))}>Atualizar cadastros</button></>}<p role="status">{message}</p>
 </section>;
}
