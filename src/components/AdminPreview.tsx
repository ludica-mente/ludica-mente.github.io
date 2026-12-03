import React,{lazy,Suspense} from 'react';
import {PortalIcon} from './PortalIcon';
import {remoteConfigured} from '../utils/ludiRemote';
import {LudiRemoteSessionView,useRemoteSession} from './LudiRemoteSession';
const AdminWorkspace=lazy(()=>import('./AdminWorkspace').then(m=>({default:m.AdminWorkspace})));
// Never mount the administrative workspace until the server confirms an authorized MFA session.
export function AdminPreview(){
 const session=useRemoteSession();
 const authorized=remoteConfigured&&session.authenticated&&session.access&&!session.access.mfaRequired&&(session.access.admin||(session.access.roles?.length??0)>0);
 if(remoteConfigured&&session.authenticated&&!session.access&&!session.error)return <section className="admin-login inner-hub" aria-busy="true" lang="pt-BR"><div className="admin-login-card"><h1>Administração do Ludicamente</h1><p role="status">Validando a sessão…</p></div></section>;
 if(!authorized)return <section className="admin-login inner-hub" lang="pt-BR" aria-labelledby="admin-login-title">
  <div className="admin-login-card">
   <img src={`${import.meta.env.BASE_URL}${import.meta.env.DEV ? "ludi-face.webp" : "pwa-icon-192.png"}`} alt="" width={72} height={72}/>
   <p className="admin-login-kicker"><PortalIcon name="lock"/> Área restrita</p>
   <h1 id="admin-login-title">Administração do Ludicamente</h1>
   <p>Entre com sua conta autorizada para acessar o painel.</p>
   <LudiRemoteSessionView session={session} restricted/>
   <a className="btn ghost admin-login-back" href="#inicio"><PortalIcon name="arrowLeft"/> Voltar ao início</a>
  </div>
 </section>;
 return <Suspense fallback={<p data-loading="page" role="status">Carregando painel administrativo…</p>}><AdminWorkspace/></Suspense>;
}
