import React,{useEffect,useRef,useState} from 'react';
import type {Locale} from '../utils/locale';
import {boundedSpeech} from '../utils/ludiLibraryRouter';
import {RESOURCE_LIMITS,snapshot,watchResources,remotePermitted} from '../utils/resourcePolicy';
type RecognitionEvent={results:ArrayLike<ArrayLike<{transcript:string}>>};
type Recognition={lang:string;continuous:boolean;interimResults:boolean;processLocally?:boolean;start:()=>void;abort:()=>void;onresult:((e:RecognitionEvent)=>void)|null;onend:(()=>void)|null;onerror:(()=>void)|null};
type RecognitionClass={new():Recognition;available?:(options:{langs:string[];processLocally:boolean})=>Promise<string>};
const recognitionClass=()=>{const w=window as unknown as {SpeechRecognition?:RecognitionClass;webkitSpeechRecognition?:RecognitionClass};return w.SpeechRecognition||w.webkitSpeechRecognition;};
export function LudiVoice({locale,onTranscript,text,busy}:{locale:Locale;onTranscript:(s:string)=>void;text:string;busy:boolean}){
 const t=(pt:string,en:string,es:string)=>locale==='en'?en:locale==='es'?es:pt;
 const lang=locale==='en'?'en-US':locale==='es'?'es-ES':'pt-BR';
 const [autoRead,setAutoRead]=useState(false);const lastRead=useRef('');
 const [listening,setListening]=useState(false),[speaking,setSpeaking]=useState(false),[checking,setChecking]=useState(false),[message,setMessage]=useState(''),[allowRemote,setAllowRemote]=useState(false);
 const ref=useRef<Recognition|null>(null),serial=useRef(0),speechRef=useRef<SpeechSynthesisUtterance|null>(null),timer=useRef<ReturnType<typeof setTimeout>|null>(null);
 const stop=()=>{if(timer.current!==null){clearTimeout(timer.current);timer.current=null;}serial.current++;const r=ref.current;ref.current=null;if(r){r.onend=null;r.onresult=null;r.onerror=null;try{r.abort();}catch{}}setListening(false);setChecking(false);};
 const stopSpeech=()=>{if(speechRef.current){speechRef.current=null;window.speechSynthesis?.cancel();}setSpeaking(false);};
 useEffect(()=>()=>{if(timer.current!==null)clearTimeout(timer.current);serial.current++;const r=ref.current;ref.current=null;if(r){r.onend=null;r.onresult=null;r.onerror=null;try{r.abort();}catch{}}if(speechRef.current){speechRef.current=null;window.speechSynthesis?.cancel();}},[]);
 useEffect(()=>{stop();stopSpeech();setAllowRemote(false);setAutoRead(false);lastRead.current='';},[lang]);
 useEffect(()=>{if(busy){stop();stopSpeech();}},[busy]);
 useEffect(()=>watchResources((event)=>{const s=snapshot();if(event?.type==='pagehide'||!s.visible||!s.online||s.saveData||event?.type==='change'){stop();stopSpeech();setAllowRemote(false);setAutoRead(false);}}),[]);
 const listen=async()=>{
  if(busy||listening||checking||document.visibilityState!=='visible')return;
  const C=recognitionClass();if(!C){setMessage(t('Reconhecimento de voz não disponível. Digite sua busca.','Speech recognition unavailable. Type your search.','Reconocimiento no disponible. Escribe tu búsqueda.'));return;}
  stopSpeech();setMessage('');setChecking(true);const token=++serial.current;timer.current=setTimeout(()=>{if(token===serial.current){stop();setMessage(t('Tempo de escuta encerrado.','Listening timed out.','Tiempo de escucha agotado.'));}},RESOURCE_LIMITS.voiceCheckTimeoutMs);
  try{
   const local=typeof C.available==='function'&&(await C.available({langs:[lang],processLocally:true}))==='available';
   if(token!==serial.current)return;
   if(!local&&(!allowRemote||!remotePermitted(snapshot(),true))){setMessage(t('Pacote de voz local não disponível. Use o teclado ou autorize o serviço de voz do navegador quando online.','Local language pack unavailable. Type or authorize the browser speech service when online.','Paquete local no disponible. Escribe o autoriza el servicio de voz en línea.'));return;}
   const r=new C();r.lang=lang;r.continuous=false;r.interimResults=false;
   if(local){if(!('processLocally' in r))throw Error('local speech unsupported');r.processLocally=true;}else if('processLocally' in r)r.processLocally=false;
   ref.current=r;if(timer.current!==null)clearTimeout(timer.current);timer.current=setTimeout(()=>{if(token===serial.current)stop();},RESOURCE_LIMITS.voiceTimeoutMs);
   r.onresult=e=>{if(token!==serial.current)return;const s=Array.from(e.results).map(v=>v[0]?.transcript||'').join(' ').trim().slice(0,300);if(s)onTranscript(s);setMessage(t('Confira o texto reconhecido antes de consultar.','Review the transcript before searching.','Revisa el texto antes de consultar.'));};
   r.onend=()=>{if(token===serial.current){ref.current=null;if(timer.current!==null){clearTimeout(timer.current);timer.current=null;}setListening(false);}};
   r.onerror=()=>{if(token===serial.current){stop();setMessage(t('Reconhecimento interrompido. Confira as permissões do microfone.','Recognition interrupted. Check microphone permissions.','Reconocimiento interrumpido. Revisa los permisos.'));}};
   r.start();setListening(true);setMessage(local?t('Ouvindo no dispositivo…','Listening on device…','Escuchando en el dispositivo…'):t('Ouvindo pelo serviço do navegador…','Listening through the browser service…','Escuchando mediante el navegador…'));
  }catch{if(token===serial.current){stop();setMessage(t('Não foi possível iniciar a escuta.','Could not start listening.','No se pudo iniciar la escucha.'));}}finally{if(token===serial.current){setChecking(false);if(!ref.current&&timer.current!==null){clearTimeout(timer.current);timer.current=null;}}}
 };
 const speak=()=>{if(!text||busy||document.visibilityState!=='visible')return;stop();const synth=window.speechSynthesis;if(!synth||typeof SpeechSynthesisUtterance==='undefined'){setMessage(t('Leitura de voz indisponível.','Speech playback unavailable.','Lectura de voz no disponible.'));return;}
  const voice=synth.getVoices().find(v=>v.localService&&v.lang.toLowerCase()===lang.toLowerCase())||synth.getVoices().find(v=>v.localService&&v.lang.toLowerCase().split('-')[0]===lang.split('-')[0]);
  if(!voice){setMessage(t('Nenhuma voz local disponível neste idioma.','No local voice available for this language.','No hay voz local en este idioma.'));return;}
  stopSpeech();const utterance=new SpeechSynthesisUtterance(boundedSpeech(text));utterance.voice=voice;utterance.lang=voice.lang;utterance.rate=1;speechRef.current=utterance;utterance.onend=utterance.onerror=()=>{if(speechRef.current===utterance){speechRef.current=null;setSpeaking(false);}};try{synth.speak(utterance);setSpeaking(true);setMessage('');}catch{speechRef.current=null;setSpeaking(false);setMessage(t('Não foi possível ler a resposta.','Could not read the response.','No se pudo leer la respuesta.'));}
 };
 useEffect(()=>{if(!text){lastRead.current='';return;}if(autoRead&&!busy&&!listening&&!checking&&lastRead.current!==text&&document.visibilityState==='visible'){lastRead.current=text;speak();}},[text,autoRead,busy,listening,checking]);
 return <div className="ludi-voice-controls"><h4>{t('Pesquisa e resposta por voz','Voice search and playback','Búsqueda y respuesta por voz')}</h4><p>{t('Fale um assunto, confira a transcrição e consulte o acervo. O microfone só liga ao tocar em ouvir. Sem gravação pelo Ludicamente.','Speak a topic, review the transcript and search. The microphone starts only when requested. Ludicamente does not record audio.','Habla un tema, revisa la transcripción y consulta. El micrófono solo se activa al solicitarlo. Ludicamente no graba audio.')}</p>
 <label><input type="checkbox" checked={allowRemote} disabled={listening||checking||busy||!navigator.onLine} onChange={e=>setAllowRemote(e.target.checked)}/>{t('Se não houver reconhecimento local, autorizo o serviço de voz do navegador (pode enviar áudio ao fornecedor).','If local recognition is unavailable, allow the browser voice service (audio may be sent to its provider).','Si no hay reconocimiento local, autorizo el servicio del navegador (puede enviar audio al proveedor).')}</label>
 <label><input type="checkbox" checked={autoRead} disabled={busy||listening||checking} onChange={e=>{lastRead.current=text;setAutoRead(e.target.checked);if(!e.target.checked)stopSpeech();}}/>{t('Ler automaticamente as próximas respostas com voz local','Read the next answers automatically using local voice','Leer las próximas respuestas con voz local')}</label>
 <div className="btns"><button type="button" className="btn ghost" disabled={busy||speaking} aria-pressed={listening} onClick={()=>listening||checking?stop():void listen()}>{listening||checking?t('Parar escuta','Stop listening','Detener escucha'):t('Ouvir pergunta','Listen to question','Escuchar pregunta')}</button><button type="button" className="btn ghost" disabled={!text||busy} onClick={()=>speaking?stopSpeech():speak()}>{speaking?t('Parar leitura','Stop playback','Detener lectura'):t('Ler resposta','Read response','Leer respuesta')}</button></div><p role="status">{message}</p></div>;
}
