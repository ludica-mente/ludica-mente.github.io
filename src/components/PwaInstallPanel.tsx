import {OfflinePackPanel} from './OfflinePackPanel';
import React,{useEffect,useState} from 'react';
import {getInstallPrompt,promptInstall,subscribeInstall} from '../utils/pwaInstall';
import type {Locale} from '../utils/locale';
import {PortalIcon} from './PortalIcon';
import {localNews} from '../data/novidades';

export function PwaInstallPanel({locale}:{locale:Locale}){
 const t=(pt:string,en:string,es:string)=>locale==='en'?en:locale==='es'?es:pt;
 const [eligible,setEligible]=useState(!!getInstallPrompt());
 const [standalone,setStandalone]=useState(()=>matchMedia('(display-mode: standalone)').matches || (navigator as Navigator & {standalone?:boolean}).standalone===true);
 const [online,setOnline]=useState(navigator.onLine);
 const [waiting,setWaiting]=useState(false);
 const [help,setHelp]=useState(false);
 const [installedNow,setInstalledNow]=useState(false);
 useEffect(()=>{const done=()=>setInstalledNow(true);window.addEventListener('appinstalled',done);return()=>window.removeEventListener('appinstalled',done);},[]);
 const [message,setMessage]=useState('');
 const editorial=localNews();
 const editorialId=JSON.stringify(editorial.map(item=>[item.kind,item.id,item.titulo,item.criadoEm]));
 const [seen,setSeen]=useState(()=>{try{return localStorage.getItem('ludicamente.pwa.newsSeen')||'';}catch{return '';}});
 const markSeen=()=>{setSeen(editorialId);try{localStorage.setItem('ludicamente.pwa.newsSeen',editorialId);}catch{}};
 const [news,setNews]=useState(()=>{try{return localStorage.getItem('ludicamente.pwa.news')==='true';}catch{return false;}});
 useEffect(()=>{const sync=()=>{setEligible(!!getInstallPrompt());setStandalone(matchMedia('(display-mode: standalone)').matches || (navigator as Navigator & {standalone?:boolean}).standalone===true);};const stop=subscribeInstall(sync);sync();const connectivity=()=>setOnline(navigator.onLine);window.addEventListener('online',connectivity);window.addEventListener('offline',connectivity);return()=>{stop();window.removeEventListener('online',connectivity);window.removeEventListener('offline',connectivity);};},[]);
 useEffect(()=>{if(!('serviceWorker' in navigator))return;let disposed=false;let registration:ServiceWorkerRegistration|undefined;const state=()=>{if(!disposed)setWaiting(!!registration?.waiting);};let timer:number|undefined;
 const check=()=>{void navigator.serviceWorker.getRegistration().then(r=>{if(disposed)return;registration=r;state();}).catch(()=>{});};
 check();timer=window.setInterval(check,5000);return()=>{disposed=true;window.clearInterval(timer);};},[]);
 return <section id="pwa-install-panel" tabIndex={-1} className="pwa-install-panel" aria-labelledby="pwa-install-title">
 <h3 id="pwa-install-title"><PortalIcon name="device"/>{t('Aplicativo Ludicamente','Ludicamente app','Aplicación Ludicamente')}</h3>
 <p className="pwa-install-description">{t('Tenha o Ludicamente na tela inicial, sem precisar da loja de aplicativos.','Add Ludicamente to your home screen, without an app store.','Ten Ludicamente en tu pantalla de inicio, sin pasar por la tienda de aplicaciones.')}</p>
 <p className="pwa-install-status" role="status">{standalone?t('Você está usando o aplicativo instalado.','You are using the installed app.','Estás usando la aplicación instalada.'):online?t('Disponível pelo navegador','Available in your browser','Disponible en el navegador'):t('Sem conexão: recursos locais disponíveis conforme o cache.','Offline: local features depend on the cache.','Sin conexión: recursos locales según la caché.')}</p>
 <button data-pwa-install-action className="btn pwa-install-primary" type="button" onClick={async()=>{if(standalone||!eligible){setHelp(true);return;}const result=await promptInstall();setMessage(result==='accepted'?t('Instalação solicitada ao navegador.','Installation requested.','Instalación solicitada.'):t('Instalação não confirmada.','Installation not confirmed.','Instalación no confirmada.'));if(result==='accepted')setInstalledNow(true);if(result==='unavailable')setHelp(true);}}><PortalIcon name={standalone?'check':'download'}/>{standalone?t('Ajuda do aplicativo','App help','Ayuda de la aplicación'):t('Instalar aplicativo','Install app','Instalar aplicación')}</button>
 {help&&<div className="pwa-install-help"><p>{standalone?t('Seu aplicativo já está instalado. Para atualizar, feche todas as janelas do Ludicamente e abra novamente.','Your app is installed. To update, close all Ludicamente windows and reopen.','Tu aplicación ya está instalada. Para actualizar, cierra todas las ventanas y vuelve a abrir.'):t('Android: menu do navegador > Instalar aplicativo ou Adicionar à tela inicial. iPhone: Safari > Compartilhar > Adicionar à Tela de Início. No computador, procure o ícone de instalação na barra de endereço.','Android: browser menu > Install app. iPhone: Safari > Share > Add to Home Screen. Desktop: look for the install icon.','Android: menú > Instalar aplicación. iPhone: Safari > Compartir > Añadir a inicio. En ordenador, busca el icono de instalación.')}</p><button className="btn ghost" type="button" onClick={()=>{setHelp(false);document.querySelector<HTMLButtonElement>('[data-pwa-install-action]')?.focus();}}>{t('Fechar instruções','Close instructions','Cerrar instrucciones')}</button></div>}
 {message&&<p role="status">{message}</p>}
 {waiting&&<button type="button" className="btn pwa-install-primary" onClick={()=>{void navigator.serviceWorker.getRegistration().then(r=>r?.waiting?.postMessage({type:'LUDI_ACTIVATE_UPDATE'}));}}>{t('Atualizar aplicativo agora','Update app now','Actualizar aplicación ahora')}</button>}
 {waiting&&<p role="status">{t('Nova versão preparada. Feche todas as abas e janelas do Ludicamente e abra novamente para atualizar.','New version ready. Close all Ludicamente tabs and reopen.','Nueva versión lista. Cierra todas las pestañas y vuelve a abrir.')}</p>}
 <OfflinePackPanel locale={locale} installed={standalone||installedNow}/>
 <label className="pwa-install-news"><input type="checkbox" checked={news} onChange={e=>{const next=e.target.checked;setNews(next);if(next)markSeen();try{localStorage.setItem('ludicamente.pwa.news',String(next));}catch{}}}/> {t('Mostrar avisos locais de atualização e novidades','Show local update and news notices','Mostrar avisos locales de actualización y novedades')}</label>
 {news&&seen!==editorialId&&<div role="status"><p>{t('Há novidades no acervo.','New resources in the library.','Hay novedades en la biblioteca.')}</p><a className="btn ghost sm" href="#aprender" onClick={markSeen}>{t('Ver acervo','View library','Ver biblioteca')}</a> <button className="btn ghost sm" type="button" onClick={markSeen}>{t('Dispensar aviso','Dismiss notice','Descartar aviso')}</button></div>}
 {news&&waiting&&<p>{t('Atualização disponível para instalação.','Update available.','Actualización disponible.')}</p>}
 <p>{t('Sem notificações push nesta versão. Não solicitamos permissão nem coletamos dados.','No push notifications yet. No permission or data collection.','Sin notificaciones push ni recogida de datos.')}</p>
 </section>;
}
