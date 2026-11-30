import React,{useEffect,useState} from 'react';
import {requestRecovery,completeAuthCode,remoteConfigured,signedIn,signIn,logout,signOut,subscribeRemote,remoteStatus,listTotpFactors,enrollTotp,verifyTotp,type RemoteStatus} from '../utils/ludiRemote';
export function useRemoteSession(){
 const [authenticated,setAuthenticated]=useState(signedIn);const [revision,setRevision]=useState(0);
 const [access,setAccess]=useState<RemoteStatus|null>(null);
 const [error,setError]=useState(false);
 const refresh=()=>{setAccess(null);setError(false);setAuthenticated(signedIn());setRevision(n=>n+1);};
 useEffect(()=>subscribeRemote(refresh),[]);
 useEffect(()=>{let active=true;if(authenticated)void remoteStatus().then(a=>{if(active)setAccess(a);}).catch(()=>{if(active){setAccess(null);setError(true);}});return()=>{active=false;};},[authenticated,revision]);
 useEffect(()=>{if(!authenticated)return;const id=window.setInterval(()=>{if(!signedIn())signOut();},1000);return()=>window.clearInterval(id);},[authenticated]);
 return {authenticated:authenticated&&signedIn(),access,error,retry:refresh};
}
export function LudiRemoteSession(){return <LudiRemoteSessionView session={useRemoteSession()}/>;}
export function LudiRemoteSessionView({session,restricted=false}:{session:ReturnType<typeof useRemoteSession>;restricted?:boolean}){
 const {authenticated,access,error,retry}=session;const [busy,setBusy]=useState(false);const [message,setMessage]=useState('');
 if(!remoteConfigured)return <p role="status">Servidor ainda não configurado. Nenhuma credencial será solicitada.</p>;
 if(authenticated)return <div className="admin-session-state"><p role="status">{error?'Não foi possível verificar as permissões.':!access?'Verificando permissões…':restricted&&!access.admin&&!access.mfaRequired&&!access.roles?.length?'Esta conta não possui autorização administrativa.':'Sessão autenticada.'}</p>{error&&<button className="btn" type="button" onClick={retry}>Tentar novamente</button>}{access?.mfaRequired&&<TotpStep/>}<button className="btn ghost" type="button" onClick={()=>void logout()}>Sair da sessão</button></div>;
 return <><form className="ludi-remote-form" onSubmit={async e=>{e.preventDefault();const form=e.currentTarget;const data=new FormData(form);setBusy(true);setMessage('');try{await signIn(String(data.get('email')),String(data.get('password')));form.reset();}catch{setMessage('Não foi possível autenticar. Confira sua conta.');}finally{form.reset();setBusy(false);}}}><label>E-mail<input name="email" type="email" autoComplete="username" placeholder="nome@exemplo.com" required maxLength={254}/></label><label>Senha<input name="password" type="password" autoComplete="current-password" placeholder="Digite sua senha" required maxLength={256}/></label><button className="btn" disabled={busy} type="submit">{busy?'Entrando…':'Entrar'}</button><p role="status">{message}</p><small>Sessão apenas em memória; fechar ou recarregar exige novo acesso. Acesso por convite.</small></form><AuthCodeForm/></>;
}

function TotpStep(){
 const [factors,setFactors]=useState<{id:string;label:string}[]|null>(null),[setup,setSetup]=useState<{id:string;secret:string}|null>(null),[selected,setSelected]=useState(''),[busy,setBusy]=useState(false),[message,setMessage]=useState('');
 useEffect(()=>{let active=true;void listTotpFactors().then(items=>{if(active){setFactors(items);setSelected(items[0]?.id||'');}}).catch(()=>{if(active)setMessage('Não foi possível consultar os fatores.');});return()=>{active=false;};},[]);
 return <div className="card"><h3>Confirmação de dois fatores</h3><p>Obrigatória para administrar o Ludicamente.</p>{factors?.length===0&&!setup&&<button type="button" className="btn" disabled={busy} onClick={async()=>{setBusy(true);try{const s=await enrollTotp();setSetup(s);setSelected(s.id);}catch{setMessage('Não foi possível cadastrar o fator.');}finally{setBusy(false);}}}>Configurar aplicativo autenticador</button>}
 {setup&&<p>Insira esta chave de configuração no seu aplicativo autenticador (TOTP) e não compartilhe: <code>{setup.secret}</code></p>}
 {!!factors?.length&&<label>Autenticador<select value={selected} onChange={e=>setSelected(e.target.value)}>{factors.map(f=><option key={f.id} value={f.id}>{f.label}</option>)}</select></label>}
 {selected&&<form className="ludi-remote-form" onSubmit={async e=>{e.preventDefault();const form=e.currentTarget;const d=new FormData(form);setBusy(true);setMessage('');try{await verifyTotp(selected,String(d.get('code')));setSetup(null);}catch{setMessage('Código não confirmado. Tente novamente.');}finally{form.reset();setBusy(false);}}}><label>Código de 6 dígitos<input name="code" inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6}" maxLength={6} required/></label><button type="submit" className="btn" disabled={busy}>Confirmar segundo fator</button></form>}<p role="status">{message}</p></div>;
}

function AuthCodeForm(){
 const [message,setMessage]=useState(''),[busy,setBusy]=useState(false);
 return <details><summary>Recuperar senha ou aceitar convite</summary><p>Use o código enviado pelo serviço de autenticação. Não compartilhe códigos ou senhas.</p><form className="ludi-remote-form" onSubmit={async e=>{e.preventDefault();const d=new FormData(e.currentTarget);setBusy(true);try{await requestRecovery(String(d.get('email')));}catch{}finally{setMessage('Se a conta estiver habilitada, confira a mensagem de recuperação.');setBusy(false);}}}><label>E-mail<input name="email" type="email" required maxLength={254}/></label><button className="btn" disabled={busy}>Solicitar recuperação</button></form><form className="ludi-remote-form" onSubmit={async e=>{e.preventDefault();const el=e.currentTarget,d=new FormData(el);setBusy(true);try{await completeAuthCode(String(d.get('email')),String(d.get('code')),d.get('type')==='invite'?'invite':'recovery',String(d.get('password')));setMessage('Senha definida. Entre com suas credenciais.');}catch{setMessage('Não foi possível confirmar o código.');}finally{el.reset();setBusy(false);}}}><label>E-mail<input name="email" type="email" required maxLength={254}/></label><label>Tipo<select name="type"><option value="recovery">Recuperação</option><option value="invite">Convite</option></select></label><label>Código<input name="code" autoComplete="one-time-code" required maxLength={12}/></label><label>Nova senha<input name="password" type="password" minLength={12} maxLength={256} autoComplete="new-password" required/></label><button className="btn" disabled={busy}>Definir senha</button></form><p role="status">{message}</p></details>;
}
