import React,{useEffect,useRef,useState} from 'react';
import {parseProviderImport,providerImportTemplate,quotaKeys,type ProviderImportRow} from '../utils/providerImport';
import {remoteAction} from '../utils/ludiRemote';
type Group={id:string;label:string;caps:Record<string,number>};
type Provider={id:string;revoked:boolean;provider:Record<string,string|number>};
type PublicRow=Omit<ProviderImportRow,'apiKey'>&{hasKey:boolean};
const uuid=(v:unknown):v is string=>typeof v==='string'&&/^[a-f0-9-]{36}$/i.test(v);
type TestResult={status:string;keyValid:boolean|null;modelAvailable:boolean|null;zeroChargeVerified:false;activationAllowed:false};
const testLabels:Record<string,string>={valid:'Chave reconhecida e modelo disponível. Falta verificar custo e regras de uso.',model_unavailable:'Chave reconhecida, mas o modelo não está disponível.',invalid_key:'Chave não reconhecida.',forbidden:'O provedor negou acesso.',rate_limited:'Limite temporário atingido.',unavailable:'Teste automático ainda indisponível para este provedor.'};
async function createDraft(row:ProviderImportRow,active:()=>boolean){
 const result=await remoteAction<{data:{groups:Group[];providers:Provider[]}}>('providers');
 if(!active())throw Error('Sessão alterada.');
 if(result.data.providers.some(p=>!p.revoked&&p.provider.family===row.family&&p.provider.model===row.model))return 'exists';
 const matching=result.data.groups.filter(g=>g.label.trim().toLowerCase()===row.group.toLowerCase());
 if(matching.length>1)throw Error('Grupo ambíguo.');
 let groupId=matching[0]?.id;
 if(matching[0]&&!quotaKeys.every(k=>matching[0].caps?.[k]===row.caps[k]))throw Error('Cotas existentes diferentes.');
 if(!groupId){const created=await remoteAction<{data:{id:string}}>('create_group',{label:row.group,caps:row.caps});groupId=created.data?.id;}
 if(!uuid(groupId)||!active())throw Error('Grupo não confirmado.');
 const resultProvider=await remoteAction<{data:{id:string}}>('create_provider',{provider:{family:row.family,label:row.label,model:row.model,groupId,...row.caps,maxConcurrent:row.maxConcurrent,maxOutputTokens:row.maxOutputTokens,priority:row.priority},secret:row.apiKey});
 if(!uuid(resultProvider.data?.id))throw Error('Cadastro não confirmado.');
 return 'created';
}
function QuickProvider({row,disabled,onBusy,onReload,existing}:{row:ProviderImportRow;disabled:boolean;onBusy:(v:boolean)=>void;onReload:()=>Promise<void>;existing:boolean}){
 const key=useRef<HTMLInputElement>(null),active=useRef(true);const [status,setStatus]=useState(''),[busy,setBusy]=useState(false);
 useEffect(()=>{active.current=true;return()=>{active.current=false;};},[]);
 const act=async(test:boolean)=>{if(disabled||busy||existing)return;const apiKey=key.current?.value.trim()||'';if(apiKey.length<8||apiKey.length>4096||/[\r\n]/.test(apiKey)){setStatus('Informe uma chave de API válida.');return;}
  setBusy(true);onBusy(true);setStatus('');
  try{if(test){const result=await remoteAction<{data:TestResult}>('test_provider_key',{family:row.family,model:row.model,secret:apiKey});if(active.current)setStatus(testLabels[result.data?.status]||testLabels.unavailable);}
  else{const result=await createDraft({...row,apiKey},()=>active.current);if(key.current)key.current.value='';if(active.current){setStatus(result==='exists'?'Integração já cadastrada.':'Rascunho cadastrado. Ainda desativado.');await onReload().catch(()=>{});}}}
  catch{if(active.current)setStatus(test?'Não foi possível confirmar a chave. Nenhuma ativação realizada.':'Não foi possível concluir o cadastro. Confira a lista antes de tentar outra vez.');}
  finally{if(active.current){setBusy(false);onBusy(false);}}
 };
 return <article className="admin-preset-card"><header><div><strong>{row.label.replace(/^Ludi - /,'')}</strong><span>{row.model}</span></div><small>{existing?'Já cadastrado':'Preparado'}</small></header><dl className="admin-quota-summary"><div><dt>Por minuto</dt><dd>{row.caps.minuteRequests}</dd></div><div><dt>Por dia</dt><dd>{row.caps.dailyRequests}</dd></div><div><dt>Por mês</dt><dd>{row.caps.monthlyRequests}</dd></div></dl><p className="admin-import-note">{row.family==='sambanova'?'Somente avaliação, não produção.':row.family==='gemini'?'Somente avaliação adulta segregada, condicionada aos termos.':'Limites internos de piloto; confirmar plano gratuito.'}</p>{!existing&&<><label>Chave de API<input ref={key} type="password" autoComplete="new-password" maxLength={4096} onChange={()=>setStatus('')}/></label><div className="btns"><button type="button" className="btn ghost" onClick={()=>void act(true)} disabled={disabled||busy||row.family!=='groq'}>Testar chave</button><button type="button" className="btn" onClick={()=>void act(false)} disabled={disabled||busy}>Salvar rascunho</button></div>{row.family!=='groq'&&<small>Teste automático pendente de integração segura.</small>}</>}<p role="status">{status}</p></article>;
}
export function ProviderImport({disabled,onBusy,onReload,providers}:{disabled:boolean;onBusy:(v:boolean)=>void;onReload:()=>Promise<void>;providers:Provider[]}){
 const secrets=useRef<ProviderImportRow[]>([]),sequence=useRef(0),active=useRef(true);
 const [rows,setRows]=useState<PublicRow[]>([]),[status,setStatus]=useState(''),[busy,setBusy]=useState(false);
 useEffect(()=>{active.current=true;return()=>{active.current=false;sequence.current++;secrets.current=[];};},[]);
 const clear=()=>{sequence.current++;secrets.current=[];setRows([]);};
 const download=()=>{const url=URL.createObjectURL(new Blob([JSON.stringify(providerImportTemplate(),null,2)+'\n'],{type:'application/json'}));const a=document.createElement('a');a.href=url;a.download='ludicamente-provedores-modelo.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);};
 const importFile=async(file:File|undefined)=>{clear();setStatus('');const version=sequence.current;if(!file)return;try{if(file.size>128*1024)throw Error('Arquivo acima de 128 KB.');const parsed=parseProviderImport(await file.text());if(!active.current||version!==sequence.current)return;secrets.current=parsed;setRows(parsed.map(({apiKey,...rest})=>({...rest,hasKey:!!apiKey})));setStatus('Arquivo validado. Confira os rascunhos antes de gravar.');}catch(e){if(active.current&&version===sequence.current)setStatus(e instanceof Error?e.message:'Não foi possível ler o arquivo.');}};
 const save=async()=>{if(busy||disabled)return;const batch=secrets.current.filter(r=>r.apiKey);if(!batch.length)return;if(!window.confirm('Cadastrar '+batch.length+' integrações como rascunhos desativados? Nenhuma chamada a provedor será realizada.'))return;
  clear();setBusy(true);onBusy(true);let saved=0,skipped=0,failed=0;try{
   for(const row of batch){if(!active.current)break;
    try{const result=await createDraft(row,()=>active.current);if(result==='exists')skipped++;else saved++;
    }catch{failed++;break;}finally{row.apiKey='';}
   }
   if(active.current){await onReload().catch(()=>{});setStatus(saved+' cadastrada(s), '+skipped+' já existente(s), '+failed+' falha(s). '+(failed?'Lote interrompido; confira a lista antes de importar novamente. ':'')+'Integrações novas ficam desativadas até verificação de custo, cota, termos e privacidade.');}
  }finally{for(const row of batch)row.apiKey='';if(active.current){setBusy(false);onBusy(false);}}};
 return <><section className="admin-import-panel" aria-label="Configuração rápida de provedores"><h4>Configure a IA com sua chave</h4><p>Os campos já estão preenchidos. Teste a chave quando disponível e salve como rascunho. A ativação depende da verificação de custo e das regras de uso.</p><div className="admin-preset-grid">{providerImportTemplate().providers.map(row=><QuickProvider key={row.family} row={row} disabled={disabled||busy} onBusy={onBusy} onReload={onReload} existing={providers.some(p=>!p.revoked&&p.provider.family===row.family&&p.provider.model===row.model)}/>)}</div></section><section className="admin-import-panel" aria-label="Importação de provedores"><h4>Importar configuração em lote</h4><p>Baixe o modelo, preencha somente as chaves dos provedores que deseja cadastrar e selecione o arquivo JSON. As cotas iniciais são limites internos de piloto, não uma confirmação do plano gratuito.</p><div className="btns"><button type="button" className="btn ghost" disabled={busy||disabled} onClick={download}>Baixar modelo JSON</button><label className="admin-import-file">Selecionar arquivo JSON<input type="file" accept=".json,application/json" disabled={busy||disabled} onChange={e=>{const f=e.currentTarget.files?.[0];e.currentTarget.value='';void importFile(f);}}/></label></div><p className="admin-import-note">Não envie o arquivo com chaves pelo chat nem ao GitHub. O arquivo fica no seu dispositivo; apenas os cadastros confirmados são enviados ao servidor administrativo. As chaves não aparecem na prévia.</p>{rows.length>0&&<><ul className="admin-import-preview">{rows.map(r=><li key={r.family+'|'+r.model}><strong>{r.label}</strong><span>{r.model} · {r.caps.dailyRequests}/dia</span><small>{r.hasKey?'Chave preenchida':'Sem chave — ignorar'}</small></li>)}</ul><div className="btns"><button type="button" className="btn" disabled={disabled||busy||!rows.some(r=>r.hasKey)} onClick={()=>void save()}>Cadastrar rascunhos selecionados</button><button type="button" className="btn ghost" disabled={busy} onClick={()=>{clear();setStatus('Importação descartada.');}}>Cancelar importação</button></div></>}<p role="status">{status}</p>{busy&&<p role="status">Cadastrando integrações… mantenha a página aberta.</p>}</section></>;
}
