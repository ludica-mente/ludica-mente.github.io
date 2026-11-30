import {checkUpdate,subscribeUpdates,updateState} from '../utils/pwaUpdates';
import {canAutoDownload,networkInfo,packMode} from '../utils/offlinePack';
import {OfflinePackPanel} from './OfflinePackPanel';
import React,{useEffect,useState} from 'react';
import {installationState,promptInstall,subscribeInstall} from '../utils/pwaInstall';
import type {Locale} from '../utils/locale';
import {PortalIcon} from './PortalIcon';
import {localNews} from '../data/novidades';

export function PwaInstallPanel({locale,onNavigate}:{locale:Locale;onNavigate?:()=>void}){
 const t=(pt:string,en:string,es:string)=>locale==='en'?en:locale==='es'?es:pt;
 const [installState,setInstallState]=useState(installationState);
 const standalone=installState==='standalone';
 const installed=standalone||installState==='known';
 const [online,setOnline]=useState(navigator.onLine);
 const [waiting,setWaiting]=useState(false);
 const [update,setUpdate]=useState(updateState);
 useEffect(()=>subscribeUpdates(setUpdate),[]);
 const manualUpdate=()=>{const conn=networkInfo();if(!canAutoDownload(packMode(),navigator.onLine,conn)&&conn?.type!=='cellular'&&!conn?.saveData&&navigator.onLine&&!window.confirm(t('Confirme que está conectado ao Wi-Fi para atualizar.','Confirm you are connected to Wi-Fi to update.','Confirma que estás conectado a Wi-Fi para actualizar.')))return;void checkUpdate(true);};
 const [help,setHelp]=useState(false);
  const [message,setMessage]=useState('');
 const editorial=localNews();
 const editorialId=JSON.stringify(editorial.map(item=>[item.kind,item.id,item.titulo,item.criadoEm]));
 const [seen,setSeen]=useState(()=>{try{return localStorage.getItem('ludicamente.pwa.newsSeen')||'';}catch{return '';}});
 const markSeen=()=>{setSeen(editorialId);try{localStorage.setItem('ludicamente.pwa.newsSeen',editorialId);}catch{}};
 const [news,setNews]=useState(()=>{try{return localStorage.getItem('ludicamente.pwa.news')==='true';}catch{return false;}});
 useEffect(()=>{const sync=()=>setInstallState(installationState());const stop=subscribeInstall(sync);sync();const connectivity=()=>setOnline(navigator.onLine);window.addEventListener('online',connectivity);window.addEventListener('offline',connectivity);return()=>{stop();window.removeEventListener('online',connectivity);window.removeEventListener('offline',connectivity);};},[]);
 useEffect(()=>{if(!standalone||!('serviceWorker' in navigator))return;let disposed=false;let registration:ServiceWorkerRegistration|undefined;const state=()=>{if(!disposed)setWaiting(!!registration?.waiting);};let timer:number|undefined;
 const check=()=>{void navigator.serviceWorker.getRegistration().then(r=>{if(disposed)return;registration=r;state();}).catch(()=>{});};
 check();timer=window.setInterval(check,5000);return()=>{disposed=true;window.clearInterval(timer);};},[standalone]);
 return <section id="pwa-install-panel" tabIndex={-1} className="pwa-install-panel" aria-labelledby="pwa-install-title">
 <h3 id="pwa-install-title"><PortalIcon name="device"/>{t('Aplicativo Ludicamente','Ludicamente app','Aplicación Ludicamente')}</h3>
 <p className="pwa-install-description">{standalone?t('Gerencie as atualizações e os materiais offline do seu aplicativo.','Manage app updates and offline resources.','Gestiona las actualizaciones y los materiales sin conexión.'):t('Tenha o Ludicamente na tela inicial, sem precisar da loja de aplicativos.','Add Ludicamente to your home screen, without an app store.','Ten Ludicamente en tu pantalla de inicio, sin pasar por la tienda de aplicaciones.')}</p>
 <p className="pwa-install-status" role="status">{standalone?t('Você está usando o aplicativo instalado.','You are using the installed app.','Estás usando la aplicación instalada.'):installed?t('Aplicativo já instalado nesta sessão.','App already installed in this session.','Aplicación instalada en esta sesión.'):online?t('Disponível pelo navegador','Available in your browser','Disponible en el navegador'):t('Sem conexão: recursos locais disponíveis conforme o cache.','Offline: local features depend on the cache.','Sin conexión: recursos locales según la caché.')}</p>
 <button data-pwa-install-action className="btn pwa-install-primary" type="button" onClick={async()=>{if(installed||installState!=='available'){setHelp(true);return;}const result=await promptInstall();setMessage(result==='accepted'?t('Instalação solicitada ao navegador.','Installation requested.','Instalación solicitada.'):t('Instalação não confirmada.','Installation not confirmed.','Instalación no confirmada.'));if(result==='unavailable')setHelp(true);}}><PortalIcon name={installed?'check':'download'}/>{installed?t('Ajuda do aplicativo','App help','Ayuda de la aplicación'):t('Instalar aplicativo','Install app','Instalar aplicación')}</button>
 {help&&<div className="pwa-install-help"><p>{standalone?t('Seu aplicativo já está instalado. Use este menu para atualizar e gerenciar o acervo offline.','Your app is installed. Use this menu to update and manage offline resources.','Tu aplicación ya está instalada. Usa este menú para actualizar y gestionar los recursos sin conexión.'):installed?t('Seu aplicativo já está instalado. Abra o Ludicamente pela tela inicial para gerenciar atualizações e materiais offline.','Your app is installed. Open Ludicamente from your home screen to manage updates and offline resources.','Tu aplicación ya está instalada. Abre Ludicamente desde la pantalla de inicio para gestionar actualizaciones y materiales sin conexión.'):t('Se o aplicativo já estiver instalado, não precisa instalar novamente. Abra-o pela tela inicial para atualizar. Se não estiver: Android: menu do navegador > Instalar aplicativo ou Adicionar à tela inicial. iPhone: Safari > Compartilhar > Adicionar à Tela de Início. No computador, procure o ícone de instalação na barra de endereço.','If already installed, open it from your home screen to update. Otherwise, Android: browser menu > Install app. iPhone: Safari > Share > Add to Home Screen. Desktop: look for the install icon.','Si ya está instalada, ábrela desde la pantalla de inicio para actualizar. Si no, Android: menú > Instalar aplicación. iPhone: Safari > Compartir > Añadir a inicio. En ordenador, busca el icono de instalación.')}</p><button className="btn ghost" type="button" onClick={()=>{setHelp(false);document.querySelector<HTMLButtonElement>('[data-pwa-install-action]')?.focus();}}>{t('Fechar instruções','Close instructions','Cerrar instrucciones')}</button></div>}
 {message&&<p role="status">{message}</p>}
 {standalone&&<><button type="button" className="btn pwa-install-primary" onClick={manualUpdate} disabled={!online||update==='checking'||update==='downloading'}><PortalIcon name="reset"/>{t('Atualizar aplicativo agora','Update app now','Actualizar aplicación ahora')}</button>
 {update!=='idle'&&<div className="pwa-update-progress" role="status"><p>{update==='checking'||update==='downloading'?t('Atualizando seu aplicativo…','Updating your app…','Actualizando tu aplicación…'):update==='ready'?t('Nova versão pronta.','New version ready.','Nueva versión lista.'):update==='current'?t('Aplicativo atualizado.','App up to date.','Aplicación actualizada.'):update==='paused'?t('Atualização aguardando Wi-Fi ou confirmação.','Update waiting for Wi-Fi or confirmation.','Actualización esperando Wi-Fi o confirmación.'):t('Não foi possível atualizar.','Unable to update.','No se pudo actualizar.')}</p>{(update==='checking'||update==='downloading')&&<progress aria-label={t('Atualizando aplicativo','Updating app','Actualizando aplicación')}/>}</div>}
 {waiting&&<p role="status">{t('Nova versão preparada. A atualização recarrega o aplicativo quando autorizada.','New version ready. The app reloads when the update is authorized.','Nueva versión lista. La aplicación se recarga cuando se autoriza.')}</p>}
 <OfflinePackPanel locale={locale} installed={standalone}/>
 <label className="pwa-install-news"><input type="checkbox" checked={news} onChange={e=>{const next=e.target.checked;setNews(next);if(next)markSeen();try{localStorage.setItem('ludicamente.pwa.news',String(next));}catch{}}}/> {t('Mostrar avisos locais de atualização e novidades','Show local update and news notices','Mostrar avisos locales de actualización y novedades')}</label>
 {news&&seen!==editorialId&&<div role="status"><p>{t('Há novidades no acervo.','New resources in the library.','Hay novedades en la biblioteca.')}</p><a className="btn ghost sm" href="#aprender" onClick={()=>{markSeen();onNavigate?.();}}>{t('Ver acervo','View library','Ver biblioteca')}</a> <button className="btn ghost sm" type="button" onClick={markSeen}>{t('Dispensar aviso','Dismiss notice','Descartar aviso')}</button></div>}
 {news&&waiting&&<p>{t('Atualização disponível para instalação.','Update available.','Actualización disponible.')}</p>}
 <p>{t('Sem notificações push nesta versão. Não solicitamos permissão nem coletamos dados.','No push notifications yet. No permission or data collection.','Sin notificaciones push ni recogida de datos.')}</p></>}
 </section>;
}
