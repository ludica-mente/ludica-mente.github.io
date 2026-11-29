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
 return <div id="pwa-install-panel" tabIndex={-1} className="card pwa-install-panel" style={{marginTop:12}} aria-label={t('Aplicativo Ludicamente','Ludicamente app','Aplicación Ludicamente')}>
 <p><strong>{t('Aplicativo Ludicamente','Ludicamente app','Aplicación Ludicamente')}</strong></p>
 <p role="status">{standalone?t('Modo aplicativo','App mode','Modo aplicación'):online?t('Disponível pelo navegador','Available in your browser','Disponible en el navegador'):t('Sem conexão: recursos locais disponíveis conforme o cache.','Offline: local features depend on the cache.','Sin conexión: recursos locales según la caché.')}</p>
 {!standalone&&<button data-pwa-install-action className="btn ghost sm" type="button" onClick={async()=>{if(!eligible){setHelp(true);return;}const result=await promptInstall();setMessage(result==='accepted'?t('Instalação solicitada ao navegador.','Installation requested.','Instalación solicitada.'):t('Instalação não confirmada.','Installation not confirmed.','Instalación no confirmada.'));}}><PortalIcon name="download"/>{t('Instalar aplicativo','Install app','Instalar aplicación')}</button>}
 {help&&<p>{t('Android: menu do navegador > Instalar aplicativo ou Adicionar à tela inicial. iPhone: Safari > Compartilhar > Adicionar à Tela de Início. No computador, procure o ícone de instalação na barra de endereço.','Android: browser menu > Install app. iPhone: Safari > Share > Add to Home Screen. Desktop: look for the install icon.','Android: menú > Instalar aplicación. iPhone: Safari > Compartir > Añadir a inicio. En ordenador, busca el icono de instalación.')}</p>}
 {message&&<p role="status">{message}</p>}
 {waiting&&<p role="status">{t('Nova versão preparada. Feche todas as abas e janelas do Ludicamente e abra novamente para atualizar.','New version ready. Close all Ludicamente tabs and reopen.','Nueva versión lista. Cierra todas las pestañas y vuelve a abrir.')}</p>}
 <label><input type="checkbox" checked={news} onChange={e=>{const next=e.target.checked;setNews(next);if(next)markSeen();try{localStorage.setItem('ludicamente.pwa.news',String(next));}catch{}}}/> {t('Mostrar avisos locais de atualização e novidades','Show local update and news notices','Mostrar avisos locales de actualización y novedades')}</label>
 {news&&seen!==editorialId&&<div role="status"><p>{t('Há novidades no acervo.','New resources in the library.','Hay novedades en la biblioteca.')}</p><a className="btn ghost sm" href="#aprender" onClick={markSeen}>{t('Ver acervo','View library','Ver biblioteca')}</a> <button className="btn ghost sm" type="button" onClick={markSeen}>{t('Dispensar aviso','Dismiss notice','Descartar aviso')}</button></div>}
 {news&&waiting&&<p>{t('Atualização disponível para instalação.','Update available.','Actualización disponible.')}</p>}
 <p>{t('Sem notificações push nesta versão. Não solicitamos permissão nem coletamos dados.','No push notifications yet. No permission or data collection.','Sin notificaciones push ni recogida de datos.')}</p>
 </div>;
}
