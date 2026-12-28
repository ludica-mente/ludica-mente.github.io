import './AppInstallSettings.css';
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
 const canPrompt=installState==='available';
 const [prompting,setPrompting]=useState(false);
 const benefitTitle=t('Antes de instalar','Before installing','Antes de instalar');
 const [online,setOnline]=useState(navigator.onLine);
 const [waiting,setWaiting]=useState(false);
 const [update,setUpdate]=useState(updateState);
 useEffect(()=>subscribeUpdates(setUpdate),[]);
 const manualUpdate=()=>{const conn=networkInfo();if(!canAutoDownload(packMode(),navigator.onLine,conn)){if(!navigator.onLine||conn?.type==='cellular'||conn?.saveData){void checkUpdate();return;}if(!window.confirm(t('Confirme que está conectado ao Wi-Fi para atualizar.','Confirm you are connected to Wi-Fi to update.','Confirma que estás conectado a Wi-Fi para actualizar.')))return;}void checkUpdate(true);};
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
 <p className="pwa-install-status" role="status">{standalone?t('Você está usando o aplicativo instalado.','You are using the installed app.','Estás usando la aplicación instalada.'):online?t('Você pode continuar usando o site sem instalar.','You can keep using the site without installing it.','Puedes seguir usando el sitio sin instalarlo.'):t('Sem conexão. Você pode acessar materiais que estiverem salvos para uso offline.','Offline. You can access materials saved for offline use.','Sin conexión. Puedes acceder a materiales guardados para usarlos sin conexión.')}</p>
 {!standalone&&<aside className="pwa-install-benefits" aria-label={benefitTitle}>
  <strong>{benefitTitle}</strong>
  <ul>
   <li>{t('Cria um atalho na tela inicial.','Adds a shortcut to your home screen.','Crea un acceso directo en tu pantalla de inicio.')}</li>
   <li>{t('Instalar não baixa todos os PDFs. No aplicativo, você escolhe o que salvar para uso offline.','Installing does not download every PDF. In the app, you choose what to save for offline use.','Instalar no descarga todos los PDF. En la aplicación eliges qué guardar para usar sin conexión.')}</li>
  </ul>
 </aside>}
 {!standalone&&<button data-pwa-install-action className="btn pwa-install-primary" type="button" aria-disabled={prompting||undefined} aria-controls={canPrompt?undefined:'pwa-install-help'} aria-expanded={canPrompt?undefined:help} onClick={async()=>{if(prompting)return;if(!canPrompt){setHelp(!help);return;}setPrompting(true);try{const outcome=await promptInstall();setMessage(outcome==='accepted'?t('Pedido aceito. Aguarde a instalação do navegador e procure o Ludicamente na tela inicial.','Request accepted. Wait for your browser to finish, then look for Ludicamente on your home screen.','Solicitud aceptada. Espera a que termine el navegador y busca Ludicamente en la pantalla de inicio.'):outcome==='dismissed'?t('Instalação cancelada. Você pode continuar usando o site.','Installation cancelled. You can keep using the site.','Instalación cancelada. Puedes seguir usando el sitio.'):'');if(outcome==='unavailable')setHelp(true);}finally{setPrompting(false);}}}><PortalIcon name={canPrompt?'download':'device'}/>{prompting?t('Aguardando o navegador…','Waiting for your browser…','Esperando al navegador…'):canPrompt?t('Instalar aplicativo','Install app','Instalar aplicación'):help?t('Ocultar instruções','Hide instructions','Ocultar instrucciones'):t('Ver como instalar','See how to install','Ver cómo instalar')}</button>}
 {!standalone&&<div id="pwa-install-help" className="pwa-install-help" hidden={!help}>
  <p>{t('Escolha seu aparelho. Se já instalou, abra o Ludicamente pela tela inicial.','Choose your device. If already installed, open Ludicamente from your home screen.','Elige tu dispositivo. Si ya lo instalaste, abre Ludicamente desde la pantalla de inicio.')}</p>
  <dl className="ludi-install-steps">
   <div><dt>Android</dt><dd>{t('Abra o menu do navegador (⋮). Procure “Instalar aplicativo” ou “Adicionar à tela inicial”.','Open your browser menu (⋮). Look for “Install app” or “Add to Home screen”.','Abre el menú del navegador (⋮). Busca “Instalar aplicación” o “Añadir a pantalla de inicio”.')}</dd></div>
   <div><dt>iPhone / iPad</dt><dd>{t('No Safari, toque em Compartilhar e procure “Adicionar à Tela de Início”.','In Safari, tap Share and look for “Add to Home Screen”.','En Safari, toca Compartir y busca “Añadir a pantalla de inicio”.')}</dd></div>
   <div><dt>{t('Computador','Computer','Ordenador')}</dt><dd>{t('Procure o ícone de instalação na barra de endereço ou a opção de instalar no menu do navegador.','Look for the install icon in the address bar or the install option in your browser menu.','Busca el icono de instalación en la barra de direcciones o la opción de instalar en el menú del navegador.')}</dd></div>
  </dl>
  <p>{t('Se a opção não aparecer, não precisa instalar: o site continua funcionando no navegador.','If the option is missing, you can still use the site in your browser.','Si no aparece esa opción, puedes seguir usando el sitio en el navegador.')}</p>
 </div>}

 {message&&<p role="status">{message}</p>}
 {standalone&&<><button type="button" className="btn pwa-install-primary" onClick={manualUpdate} disabled={!online||update==='checking'||update==='downloading'}><PortalIcon name="reset"/>{t('Atualizar aplicativo agora','Update app now','Actualizar aplicación ahora')}</button>
 {update!=='idle'&&<div className="pwa-update-progress" role="status"><p>{update==='checking'||update==='downloading'?t('Atualizando seu aplicativo…','Updating your app…','Actualizando tu aplicación…'):update==='ready'?t('Nova versão pronta. Quando terminar sua atividade, recarregue a página para aplicar.','New version ready. Reload the page when you finish your activity to apply it.','Nueva versión lista. Cuando termines tu actividad, recarga la página para aplicarla.'):update==='current'?t('Aplicativo atualizado.','App up to date.','Aplicación actualizada.'):update==='paused'?t('Atualização aguardando Wi-Fi ou confirmação.','Update waiting for Wi-Fi or confirmation.','Actualización esperando Wi-Fi o confirmación.'):t('Não foi possível atualizar.','Unable to update.','No se pudo actualizar.')}</p>{(update==='checking'||update==='downloading')&&<progress aria-label={t('Atualizando aplicativo','Updating app','Actualizando aplicación')}/>}</div>}
 {waiting&&<p role="status">{t('Nova versão preparada. Sua atividade não será interrompida; recarregue quando terminar.','New version ready. Your activity will not be interrupted; reload when finished.','Nueva versión lista. Tu actividad no se interrumpirá; recarga al terminar.')}</p>}
 <OfflinePackPanel locale={locale} installed={standalone}/>
 <label className="pwa-install-news"><input type="checkbox" checked={news} onChange={e=>{const next=e.target.checked;setNews(next);if(next)markSeen();try{localStorage.setItem('ludicamente.pwa.news',String(next));}catch{}}}/> {t('Mostrar avisos locais de atualização e novidades','Show local update and news notices','Mostrar avisos locales de actualización y novedades')}</label>
 {news&&seen!==editorialId&&<div role="status"><p>{t('Há novidades no acervo.','New resources in the library.','Hay novedades en la biblioteca.')}</p><a className="btn ghost sm" href="#aprender" onClick={()=>{markSeen();onNavigate?.();}}>{t('Ver acervo','View library','Ver biblioteca')}</a> <button className="btn ghost sm" type="button" onClick={markSeen}>{t('Dispensar aviso','Dismiss notice','Descartar aviso')}</button></div>}
 {news&&waiting&&<p>{t('Atualização disponível para instalação.','Update available.','Actualización disponible.')}</p>}
 <p>{t('Sem notificações push nesta versão. Não solicitamos permissão nem coletamos dados.','No push notifications yet. No permission or data collection.','Sin notificaciones push ni recogida de datos.')}</p></>}
 </section>;
}
