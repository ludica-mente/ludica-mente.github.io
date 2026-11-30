import {AppNetworkSettings} from './AppNetworkSettings';
import React,{useCallback,useEffect,useRef,useState} from 'react';
import type {Locale} from '../utils/locale';
import {PortalIcon} from './PortalIcon';
import {canAutoDownload,canContinueDownload,networkInfo,packMode,setPackMode,loadPack,savedPack,downloadEntry,cachedPackBlob,clearPack,removeObsolete,persistWorkerMode,registerBackground,type PackEntry} from '../utils/offlinePack';
export function OfflinePackPanel({locale,installed}:{locale:Locale;installed:boolean}){
 const t=(pt:string,en:string,es:string)=>locale==='en'?en:locale==='es'?es:pt;
 const [mode,setMode]=useState(packMode);const [entries,setEntries]=useState<PackEntry[]|null>(null);const [saved,setSaved]=useState<PackEntry[]>([]);const [busy,setBusy]=useState(false);const [status,setStatus]=useState('');const [networkTick,setNetworkTick]=useState(0);
 const [background,setBackground]=useState(false);
 useEffect(()=>{const sync=()=>{const next=packMode();if(next!==mode){controller.current?.abort();attempted.current='';setMode(next);}};window.addEventListener('ludi-pack-mode',sync);window.addEventListener('storage',sync);return()=>{window.removeEventListener('ludi-pack-mode',sync);window.removeEventListener('storage',sync);};},[mode]);
 useEffect(()=>{if(!installed)return;void persistWorkerMode(mode);void registerBackground(mode).then(setBackground);},[installed,mode]);
 const [view,setView]=useState<{url:string;entry:PackEntry}|null>(null);
 const controller=useRef<AbortController|null>(null);const permitted=useRef<()=>boolean>(()=>false);const attempted=useRef('');const mounted=useRef(true);const viewUrl=useRef('');
 const load=useCallback(async()=>{try{const m=await loadPack();await removeObsolete(m.entries);const s=await savedPack(m.entries);if(mounted.current){setEntries(m.entries);setSaved(s);}}catch{if(mounted.current)setEntries(null);}},[]);
 useEffect(()=>{mounted.current=true;void load();const changed=()=>{setNetworkTick(n=>n+1);if(controller.current&&!permitted.current())controller.current.abort();if(navigator.onLine&&!controller.current)void load();};const conn=networkInfo();const visible=()=>{if(document.visibilityState==='visible')void load();};document.addEventListener('visibilitychange',visible);window.addEventListener('online',changed);window.addEventListener('offline',changed);conn?.addEventListener('change',changed);return()=>{mounted.current=false;controller.current?.abort();document.removeEventListener('visibilitychange',visible);window.removeEventListener('online',changed);window.removeEventListener('offline',changed);conn?.removeEventListener('change',changed);if(viewUrl.current)URL.revokeObjectURL(viewUrl.current);};},[load]);
 const run=async(auto:boolean)=>{
  if(!entries||!entries.length||controller.current||!navigator.onLine)return;
  if(!auto&&(networkInfo()?.saveData||(mode!=='any'&&networkInfo()?.type==='cellular'))){setStatus('paused');return;}
  if(!auto&&mode!=='any'&&!canAutoDownload('wifi',navigator.onLine,networkInfo())&&!window.confirm(t('Confirme que você está conectado ao Wi-Fi. O navegador não consegue verificar a rede.','Confirm that you are connected to Wi-Fi. The browser cannot verify the network.','Confirma que estás conectado a Wi-Fi. El navegador no puede verificar la red.')))return;
  const confirmed=!auto&&mode!=='any'&&!canAutoDownload('wifi',navigator.onLine,networkInfo());
  const allowed=()=>canContinueDownload(packMode(),navigator.onLine,networkInfo(),auto,confirmed);permitted.current=allowed;
  if(!allowed()){setStatus('paused');return;}
  const abort=new AbortController();controller.current=abort;setBusy(true);setStatus('');
  try{
   const current=await savedPack(entries);const have=new Set(current.map(x=>x.path));const missing=entries.filter(x=>!have.has(x.path));
   const estimate=await navigator.storage?.estimate?.().catch(()=>undefined);
   if(estimate?.quota!==undefined&&estimate.usage!==undefined&&missing.reduce((n,e)=>n+e.bytes,0)>estimate.quota-estimate.usage){setStatus('space');return;}
   for(const entry of missing){if(abort.signal.aborted||!allowed()){setStatus('paused');return;}await downloadEntry(entry,abort.signal,document.baseURI,allowed);if(mounted.current)setSaved(await savedPack(entries));}
   if(mounted.current)setStatus('ready');
  }catch{if(mounted.current)setStatus(abort.signal.aborted?'paused':'error');}
  finally{controller.current=null;if(mounted.current){setBusy(false);try{setSaved(await savedPack(entries));}catch{}}}
 };
 useEffect(()=>{if(busy||!entries||!installed||mode==='manual'||!canAutoDownload(mode,navigator.onLine,networkInfo()))return;const key=mode+':'+networkTick+':'+entries.map(e=>e.sha256).join(',');if(attempted.current===key)return;attempted.current=key;void run(true);},[entries,installed,mode,networkTick,busy]);
 const total=entries?.reduce((n,e)=>n+e.bytes,0)||0;const local=saved.reduce((n,e)=>n+e.bytes,0);const mb=(n:number)=>(n/1048576).toLocaleString(locale,{maximumFractionDigits:1})+' MB';
 const open=async(entry:PackEntry)=>{try{const blob=await cachedPackBlob(entry);if(!blob){setStatus('error');return;}if(viewUrl.current)URL.revokeObjectURL(viewUrl.current);viewUrl.current=URL.createObjectURL(blob);setView({entry,url:viewUrl.current});}catch{setStatus('error');}};
 const close=()=>{if(viewUrl.current)URL.revokeObjectURL(viewUrl.current);viewUrl.current='';setView(null);};
 return <section className="offline-pack" aria-labelledby="offline-pack-title">
 <h3 id="offline-pack-title"><PortalIcon name="download"/>{t('Acervo offline','Offline library','Biblioteca sin conexión')}</h3>
 <p>{t('Baixe os materiais autorizados para usar sem internet. O download automático ocorre com o aplicativo aberto.','Download authorized materials for offline use. Automatic downloads run while the app is open.','Descarga materiales autorizados. Las descargas automáticas se realizan con la aplicación abierta.')}</p>
 <AppNetworkSettings locale={locale}/>
 {mode==='wifi'&&!canAutoDownload('wifi',true,networkInfo())&&<p>{t('O navegador não confirma Wi-Fi. Conecte-se ao Wi-Fi e use Baixar tudo manualmente.','Browser cannot confirm Wi-Fi. Connect to Wi-Fi and use Download all manually.','El navegador no confirma Wi-Fi. Conéctate al Wi-Fi y usa Descargar todo manualmente.')}</p>}
 <p role="status">{entries===null?t('Acervo ainda indisponível neste dispositivo.','Library not yet available on this device.','Biblioteca aún no disponible en este dispositivo.'):entries.length===0?t('Nenhum arquivo liberado para download no momento.','No files released for download yet.','No hay archivos disponibles para descargar aún.'):saved.length+' / '+entries.length+' · '+mb(local)+' / '+mb(total)}</p>
 {entries!==null&&entries.length>0&&<progress aria-label={t('Progresso do acervo','Library progress','Progreso de la biblioteca')} max={entries.length} value={saved.length}/>}
 <div className="btns"><button type="button" className="btn pwa-install-primary" disabled={busy||!entries?.length||saved.length===entries.length||!navigator.onLine} onClick={()=>{void navigator.storage?.persist?.().catch(()=>false);void run(false);}}>{t('Baixar tudo','Download all','Descargar todo')}</button>
 {busy&&<button type="button" className="btn ghost" onClick={()=>controller.current?.abort()}>{t('Pausar','Pause','Pausar')}</button>}
 <button type="button" className="btn ghost" disabled={busy||!saved.length} onClick={async()=>{close();setPackMode('manual');setMode(packMode());try{await clearPack();setSaved([]);setStatus('');}catch{setStatus('error');}}}>{t('Remover downloads','Remove downloads','Eliminar descargas')}</button></div>
 {status&&<p role="status">{status==='ready'?t('Acervo baixado.','Library downloaded.','Biblioteca descargada.'):status==='space'?t('Espaço insuficiente no dispositivo.','Not enough device storage.','Espacio insuficiente.'):status==='paused'?t('Download pausado.','Download paused.','Descarga pausada.'):t('Download incompleto. Tente novamente.','Download incomplete. Try again.','Descarga incompleta. Inténtalo de nuevo.')}</p>}
 {entries!==null&&entries.length>0&&<ul>{entries.map(e=><li key={e.path}><span>{e.title} · {mb(e.bytes)}</span> {saved.some(s=>s.path===e.path)?<button type="button" className="btn ghost" onClick={()=>void open(e)}>{t('Abrir offline','Open offline','Abrir sin conexión')}</button>:<span>{t('Pendente','Pending','Pendiente')}</span>}</li>)}</ul>}
 {view&&<div className="offline-view"><h4>{view.entry.title}</h4>{view.entry.kind==='video'?<video controls src={view.url}/>:view.entry.kind==='pdf'?<iframe title={view.entry.title} src={view.url}/>:<audio controls src={view.url}/>}<a href={view.url} download={view.entry.path.split('/').pop()} className="btn ghost">{t('Salvar arquivo','Save file','Guardar archivo')}</a><button type="button" className="btn ghost" onClick={close}>{t('Fechar','Close','Cerrar')}</button></div>}
 {installed&&<p>{background?t('Sincronização periódica permitida; o horário depende do sistema.','Periodic sync allowed; timing depends on the system.','Sincronización periódica permitida; el horario depende del sistema.'):t('Sincronização com o aplicativo fechado indisponível ou não autorizada. Abra o aplicativo no Wi-Fi para atualizar.','Closed-app sync unavailable or not authorized. Open the app on Wi-Fi to update.','Sincronización cerrada no disponible o autorizada. Abre la aplicación con Wi-Fi.')}</p>}
 <p>{t('Os arquivos ficam neste navegador e podem ser removidos pelo sistema se faltar espaço.','Files stay in this browser and may be removed by the system if storage is low.','Los archivos permanecen en este navegador y el sistema puede eliminarlos si falta espacio.')}</p>
 </section>;
}
