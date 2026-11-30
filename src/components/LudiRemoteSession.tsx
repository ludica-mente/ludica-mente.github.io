import React,{useEffect,useState} from 'react';
import {remoteConfigured,signedIn,signIn,signOut,subscribeRemote,remoteStatus,type RemoteStatus} from '../utils/ludiRemote';
export function useRemoteSession(){
 const [authenticated,setAuthenticated]=useState(signedIn);
 const [access,setAccess]=useState<RemoteStatus|null>(null);
 useEffect(()=>subscribeRemote(()=>{setAccess(null);setAuthenticated(signedIn());}),[]);
 useEffect(()=>{let active=true;if(authenticated)void remoteStatus().then(a=>{if(active)setAccess(a);}).catch(()=>{if(active)setAccess(null);});return()=>{active=false;};},[authenticated]);
 return {authenticated,access};
}
export function LudiRemoteSession(){
 const {authenticated,access}=useRemoteSession();const [busy,setBusy]=useState(false);const [message,setMessage]=useState('');
 if(!remoteConfigured)return <p role="status">Servidor ainda não configurado. Nenhuma credencial será solicitada.</p>;
 if(authenticated)return <div><p role="status">{access?'Sessão autenticada.':'Verificando permissões…'}</p><button className="btn ghost" type="button" onClick={signOut}>Sair da sessão</button></div>;
 return <form className="ludi-remote-form" onSubmit={async e=>{e.preventDefault();const form=e.currentTarget;const data=new FormData(form);setBusy(true);setMessage('');try{await signIn(String(data.get('email')),String(data.get('password')));form.reset();}catch{setMessage('Não foi possível autenticar. Confira sua conta.');}finally{form.reset();setBusy(false);}}}><label>E-mail<input name="email" type="email" autoComplete="username" required maxLength={254}/></label><label>Senha<input name="password" type="password" autoComplete="current-password" required maxLength={256}/></label><button className="btn" disabled={busy} type="submit">{busy?'Entrando…':'Entrar'}</button><p role="status">{message}</p><small>Sessão apenas em memória; fechar ou recarregar exige novo acesso. Acesso por convite.</small></form>;
}
