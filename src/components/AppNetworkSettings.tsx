import React,{useEffect,useState} from 'react';
import type {Locale} from '../utils/locale';
import {packMode,setPackMode,networkInfo,canAutoDownload,type PackMode} from '../utils/offlinePack';
export function AppNetworkSettings({locale}:{locale:Locale}){
 const t=(pt:string,en:string,es:string)=>locale==='en'?en:locale==='es'?es:pt;
 const [mode,setMode]=useState(packMode);
 const [network,setNetwork]=useState(()=>navigator.onLine?'online':'offline');
 useEffect(()=>{const sync=()=>setMode(packMode());const status=()=>setNetwork(!navigator.onLine?'offline':networkInfo()?.type||'unknown');const conn=networkInfo();status();window.addEventListener('ludi-pack-mode',sync);window.addEventListener('storage',sync);window.addEventListener('online',status);window.addEventListener('offline',status);conn?.addEventListener('change',status);return()=>{window.removeEventListener('ludi-pack-mode',sync);window.removeEventListener('storage',sync);window.removeEventListener('online',status);window.removeEventListener('offline',status);conn?.removeEventListener('change',status);};},[]);
 const change=(next:PackMode)=>{setPackMode(next);setMode(next);};
 return <section className="app-network-settings" aria-label={t('Configurações de download','Download settings','Configuración de descarga')}>
 <h3>{t('Configurações do aplicativo','App settings','Configuración de la aplicación')}</h3>
 <label className="app-switch"><span>{t('Atualizações e downloads automáticos','Automatic updates and downloads','Actualizaciones y descargas automáticas')}</span><input type="checkbox" role="switch" checked={mode!=='manual'} onChange={e=>change(e.target.checked?'wifi':'manual')}/></label>
 <label className="app-switch"><span>{t('Usar Wi-Fi automaticamente','Use Wi-Fi automatically','Usar Wi-Fi automáticamente')}</span><input type="checkbox" role="switch" checked={mode!=='manual'} onChange={e=>change(e.target.checked?'wifi':'manual')}/></label>
 <label className="app-switch"><span>{t('Permitir dados móveis','Allow mobile data','Permitir datos móviles')}</span><input type="checkbox" role="switch" checked={mode==='any'} disabled={mode==='manual'} onChange={e=>change(e.target.checked?'any':'wifi')}/></label>
 <p>{t('As duas primeiras opções controlam juntas a automação. Dados móveis são desativados por padrão.','The first two options jointly control automation. Mobile data is off by default.','Las dos primeras opciones controlan juntas la automatización. Los datos móviles están desactivados por defecto.')}</p>
 <p role="status">{network==='offline'?t('Sem internet.','Offline.','Sin conexión.'):network==='wifi'||network==='ethernet'?t('Rede Wi-Fi ou cabeada confirmada.','Wi-Fi or wired connection confirmed.','Red Wi-Fi o cable confirmada.'):network==='cellular'?t('Rede móvel detectada.','Mobile network detected.','Red móvil detectada.'):t('O navegador não identifica o tipo da rede.','Browser cannot identify network type.','El navegador no identifica el tipo de red.')}{' '}{canAutoDownload(mode,navigator.onLine,networkInfo())?t('Automação permitida.','Automation allowed.','Automatización permitida.'):t('Automação aguardando rede permitida.','Automation waiting for an allowed network.','Automatización esperando red permitida.')}</p>
 </section>;
}
