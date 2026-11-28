import {VolumeControl} from './VolumeControl';
import { PortalIcon } from './PortalIcon';
import {createBackdropDismiss} from '../utils/dialogDismiss';
import {controlText} from "../utils/controlLocale";
import React, { useEffect, useState, useRef, useMemo } from 'react';
import { resolveReading, downloadReading, printReading } from '../utils/readingMaterial';
import {
  RemoteArtigo,
  RemoteCartilha,
  RemoteEstudo,
} from '../services/preview';
import { KnowledgeDoc, searchPortalContent } from '../utils/knowledgeSearch';

import { FavoriteButton, usePortal, useText } from './PortalPreferences';
export type ModalTarget =
  | { kind: 'artigo'; id: string }
  | { kind: 'estudo'; id: string }
  | { kind: 'cartilha'; id: string }
  | { kind: 'artigo-remoto'; id: string }
  | { kind: 'estudo-remoto'; id: string }
  | { kind: 'cartilha-remota'; id: string }
  | { kind: 'busca' }
  | null;

interface ContentModalProps {
  target: ModalTarget;
  onClose: () => void;
  remoteArtigos: RemoteArtigo[];
  remoteEstudos: RemoteEstudo[];
  remoteCartilhas: RemoteCartilha[];
  catalog: KnowledgeDoc[];
  readIds: string[];
  onToggleRead: (id: string) => void;
  onSelectRoute: (route: string) => void;
  onToast: (msg: string) => void;
  onOpenAiWithQuestion: (question: string) => void;
}

export const ContentModal: React.FC<ContentModalProps> = ({
  target,
  onClose,
  remoteArtigos,
  remoteEstudos,
  remoteCartilhas,
  catalog,
  readIds,
  onToggleRead,
  onSelectRoute,
  onToast,
  onOpenAiWithQuestion,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [speaking, setSpeaking] = useState(false);
  const {locale,readingMode,setReadingMode,volume}=usePortal();const t=useText();
  const dialogRef=useRef<HTMLDivElement>(null);const closeRef=useRef(onClose);closeRef.current=onClose;
  const backdrop=useMemo(()=>createBackdropDismiss(()=>closeRef.current(),()=>dialogRef.current),[]);
  const modalKey=target ? (target.kind==='busca'?'busca':`${target.kind}:${target.id}`) : '';
  useEffect(()=>{if(!modalKey)return;const dialog=dialogRef.current;if(!dialog)return;
    const getFocusable=()=>Array.from(dialog.querySelectorAll<HTMLElement>('button:not([disabled]),a[href],input:not([disabled]),select:not([disabled]),textarea:not([disabled]),[tabindex="0"]')).filter(e=>e.getClientRects().length>0);
    (dialog.querySelector<HTMLElement>('input[type="search"]')||getFocusable()[0]||dialog).focus();
    const handle=(e:KeyboardEvent)=>{if(e.key==='Escape'){e.preventDefault();closeRef.current();return;}if(e.key==='Tab'){const list=getFocusable();const first=list[0],last=list[list.length-1];if(!first){e.preventDefault();dialog.focus();}else if(e.shiftKey&&(document.activeElement===first||!dialog.contains(document.activeElement))){e.preventDefault();last.focus();}else if(!e.shiftKey&&(document.activeElement===last||!dialog.contains(document.activeElement))){e.preventDefault();first.focus();}}};
    document.addEventListener('keydown',handle);const overflow=document.body.style.overflow;document.body.style.overflow='hidden';
    return()=>{document.removeEventListener('keydown',handle);document.body.style.overflow=overflow;};
  },[modalKey]);

  useEffect(() => {
    setSpeaking(false);
    return () => {
      try {
        window.speechSynthesis?.cancel();
      } catch {
        // ignore
      }
    };
  }, [target]);

  if (!target) return null;

  if (target.kind === 'busca') {
    const hits = searchPortalContent(searchQuery, catalog, 'todos', 14,locale);
    return (
      <div
        className="modal"
        {...backdrop}
      >
        <div className="folha" ref={dialogRef} tabIndex={-1} role="dialog" lang={locale} aria-modal="true" aria-label={t(["Buscar no portal","Search the portal","Buscar en el portal"])}>
          <div className="cab" style={{ background: 'var(--sky-l)' }}>
            <button type="button" className="fechar" onClick={onClose} aria-label={t(["Fechar busca","Close search","Cerrar búsqueda"])} lang={locale}>
              ✕
            </button>
            <h2 lang={locale}>🔍 {t(["Buscar no portal","Search the portal","Buscar en el portal"])}</h2>
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              lang={locale} placeholder={t(["Digite um tema: crise, telas, escola, TDAH...","Enter a topic: autism, ADHD, school, screens...","Introduce un tema: autismo, TDAH, escuela, pantallas..."])}
              aria-label={t(["Campo de busca","Search field","Campo de búsqueda"])}
              style={{ marginTop: 10 }}
            />
          </div>
          <p className="sub" role="status" lang={locale}>{hits.length} {t(["resultados","results","resultados"])}</p><div className="busca-res" style={{ padding: '12px 22px 22px' }}>
            {hits.map((h) => (
              <button
                key={`${h.kind}-${h.id}`}
                type="button"
                onClick={() => {
                  onSelectRoute(h.route);
                }}
              >
                <span style={{ fontSize: '1.3rem' }}>{h.badge.split(' ')[0]}</span>
                <span style={{ flex: 1 }}>
                  <b lang={h.language||'pt-BR'}>{h.title}</b>
                  <small lang={h.language||'pt-BR'}>{h.summary}</small>
                </span>
              </button>
            ))}
            {hits.length === 0 ? (
              <div className="vazio" style={{ marginTop: 10 }}>
                <span lang={locale}>{t(["Nenhum resultado encontrado para","No results found for","No se encontraron resultados para"])} &quot;{searchQuery}&quot;.</span>
                <div className="btns" style={{ justifyContent: 'center', marginTop: 10 }}>
                  <button
                    type="button"
                    className="btn coral sm"
                    disabled onClick={() => {
                      onClose();
                      onOpenAiWithQuestion(searchQuery);
                    }}
                  >
                    <span lang={locale}>{t(["🤖 IA em preparação","🤖 AI in preparation","🤖 IA en preparación"])}</span></button>
                </div>
              </div>
            ) : null}
          </div>
        </div>
      </div>
    );
  }

  const material = resolveReading(target, remoteArtigos, remoteEstudos, remoteCartilhas);
  if (!material) return null;
  const { title, emoji, areaCor, subtitle, paragraphs, markReadId } = material;

  const fullSpeakText = `${title}. ${paragraphs
    .map((b) => (b[0] === 'ul' ? b[1].join('. ') : b[1]))
    .join('. ')}`;

  const handleToggleSpeak = () => {
    if (!('speechSynthesis' in window)) {
      onToast(t(['Áudio de leitura não disponível neste navegador.','Reading audio is unavailable in this browser.','El audio de lectura no está disponible en este navegador.']));
      return;
    }
    if (speaking) {
      window.speechSynthesis.cancel();
      setSpeaking(false);
      return;
    }
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(fullSpeakText);
    u.lang = 'pt-BR';
    u.rate = 0.95;
    u.volume=volume/100;
    u.onend = () => setSpeaking(false);
    u.onerror = () => setSpeaking(false);
    if(volume===0){onToast(t(['Áudio silenciado.','Audio muted.','Audio silenciado.']));return;}
    try{setSpeaking(true);window.speechSynthesis.speak(u);}catch{setSpeaking(false);onToast(t(['Áudio indisponível.','Audio unavailable.','Audio no disponible.']));}
  };


  return (
    <div
      className="modal"
      {...backdrop}
    >
      <div className={`folha ${readingMode?'reading-mode':''}`} ref={dialogRef} tabIndex={-1} role="dialog" aria-modal="true" aria-label={title}>
        <div className="cab" style={{ background: `var(--${areaCor}-l)` }}>
          <button type="button" className="fechar" onClick={onClose} aria-label={t(["Fechar leitura","Close reading","Cerrar lectura"])} lang={locale}>
            ✕
          </button>
          <div className="meta-inline" style={{ paddingTop: 0 }}>
            <span>{subtitle}</span>
          </div>
          <h2>
            {emoji} {title}
          </h2>
        </div>

        <div className="corpo">
          {paragraphs.map((b, i) => {
            if (b[0] === 'h') return <h3 key={i}>{b[1]}</h3>;
            if (b[0] === 'dica') return <div key={i} className="dica">{b[1]}</div>;
            if (b[0] === 'ul') {
              return (
                <ul key={i}>
                  {b[1].map((li, j) => (
                    <li key={j}>{li}</li>
                  ))}
                </ul>
              );
            }
            return <p key={i}>{b[1]}</p>;
          })}

          <p className="sub" lang={locale}>{t(["Avaliações online em preparação.","Online ratings in preparation.","Valoraciones en línea en preparación."])}</p>
        </div>

        <VolumeControl/>
        <div className="acoes" lang={locale}><button type="button" className="btn ghost sm" lang={locale} aria-pressed={readingMode} onClick={()=>setReadingMode(!readingMode)}>{t(['Modo leitura','Reading mode','Modo lectura'])}</button><FavoriteButton material={material}/>
          {markReadId ? (
            <button
              type="button"
              className={`btn sm ${readIds.includes(markReadId) ? 'mint' : 'sun'}`}
              onClick={() => onToggleRead(markReadId!)}
            >
              {readIds.includes(markReadId) ? t(['✔ Lido na jornada','✔ Read in journey','✔ Leído en el recorrido']) : t(['⭐ Marcar como lido','⭐ Mark as read','⭐ Marcar como leído'])}
            </button>
          ) : null}
          <button type="button" className="btn lav sm" onClick={handleToggleSpeak}>
            {speaking ? t(['⏸ Parar leitura','⏸ Stop reading','⏸ Detener lectura']) : t(['🔊 Ouvir','🔊 Listen (Portuguese)','🔊 Escuchar (portugués)'])}
          </button>
          <button type="button" className="btn sky sm" onClick={() => downloadReading(material)}>
            <PortalIcon name="download"/> {t(["Baixar texto","Download text","Descargar texto"])}
          </button>
          <button type="button" className="btn ghost sm" onClick={() => { if (!printReading(material)) onToast(controlText(locale,"Permita abrir a prévia de impressão no navegador.")); }} lang={locale}><PortalIcon name="printer"/> {t(["Imprimir","Print","Imprimir"])}</button>
          <button
            type="button"
            className="btn coral sm"
            disabled onClick={() => {
              onClose();
              onOpenAiWithQuestion(`Li "${title}". Pode me dar um exemplo prático para aplicar em casa?`);
            }}
          >
            <span lang={locale}>{t(["🤖 IA em preparação","🤖 AI in preparation","🤖 IA en preparación"])}</span></button>
          <button type="button" className="btn ghost sm" lang={locale} onClick={onClose}>
            {t(["Fechar","Close","Cerrar"])}
          </button>
        </div>
      </div>
    </div>
  );
};
