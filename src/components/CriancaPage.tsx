import { PageGuide } from './PageGuide';
import './public-everyday.css';
import {VolumeControl} from './VolumeControl';
import { IconText, PortalIcon, SectionIcon, type PortalIconName } from './PortalIcon';
import {controlText} from "../utils/controlLocale";
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { boardClip, BoardVoice, BOARD_VOICE_KEY, parseBoardVoice } from '../utils/pranchaVoices';
import { isRoutineStep, parseStoredArray } from '../utils/localStorage';
import { nextBubbleNumber, chooseQuizOptions, pictureName, shuffleCards, clampDrawPoint, sequencePress, MAX_SEQUENCE_LENGTH } from '../utils/childGames';
import {
  ALFABETO,
  BICHOS_JOGO,
  BRINCADEIRAS,
  CORES_JOGO,
  CORPO_JOGO,
  EMOCOES,
  FERRAMENTAS,
  FRUTAS_JOGO,
  HISTORIAS,
  IMPRIMIVEIS,
  LETRAS_JOGO,
  MITOS,
  OPOSTOS_JOGO,
  PADROES_EMO,
  PASSOS_ROTINA,
  PRANCHA,
  PROFS_JOGO,
  SOMBRAS_JOGO,
  SONS,
  TRANSP_JOGO,
} from '../data/portalData';
import { toolText } from '../utils/interfaceText';
import { resolveBoardDeviceVoice } from '../utils/voicePreference';
import { boardCategories, boardText, voicesForLocale } from '../utils/boardLocale';
import { useText, usePortal } from './PortalPreferences';
import { BrotinhoMascot } from './BrotinhoMascot';

interface CriancaPageProps {
  activeTool: string | null;
  onSelectTool: (toolId: string | null) => void;
  onToast: (msg: string) => void;
}

interface RotinaStep {
  id: string;
  e: string;
  t: string;
  done?: boolean;
}

const ROTINA_KEY = 'ludicamente.rotina';
const DEFAULT_ROTINA: RotinaStep[] = [
  { id: 'r1', e: '☀️', t: 'Acordar', done: false },
  { id: 'r2', e: '🪥', t: 'Escovar os dentes', done: false },
  { id: 'r3', e: '🥣', t: 'Café da manhã', done: false },
  { id: 'r4', e: '🏫', t: 'Escola', done: false },
  { id: 'r5', e: '🧸', t: 'Brincar', done: false },
  { id: 'r6', e: '🌙', t: 'Dormir', done: false },
];

function speakAtVolume(text: string, locale: import("../utils/locale").Locale = "pt-BR", volume=0.5) {
  try {
    if (!('speechSynthesis' in window)) return;
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = locale;
    u.rate = 0.95; u.volume=volume;
    if(volume>0)window.speechSynthesis.speak(u);
  } catch {
    // ignore speech errors
  }
}

function toneAtVolume(freq: number, dur = 0.35, type: OscillatorType = 'sine', vol = 0.16) {
  if(vol<=0)return;
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(vol, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + dur);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + dur);
    setTimeout(() => {
      ctx.close().catch(() => {});
    }, dur * 1000 + 80);
  } catch {
    // ignore Web Audio block
  }
}

export const CriancaPage: React.FC<CriancaPageProps> = ({
  activeTool,
  onSelectTool,
  onToast,
}) => {
  // Prancha AAC
  const [pranchaCat, setPranchaCat] = useState(PRANCHA[0].id);
  const [lastSpoken, setLastSpoken] = useState('');
  const [expanded,setExpanded]=useState(false);const toolRef=useRef<HTMLElement>(null);const tx=useText();const {locale,volume,setVolume}=usePortal();
  const volumeRef=useRef(volume);volumeRef.current=volume;
  const speakPt=(text:string,language:import("../utils/locale").Locale=locale)=>speakAtVolume(text,language,volumeRef.current/100);
  const playTone=(freq:number,dur=.35,type:OscillatorType='sine',vol=.16)=>toneAtVolume(freq,dur,type,vol*volumeRef.current/100);
  const localeRef=useRef(locale);localeRef.current=locale;
  const closeExpanded=()=>{setExpanded(false);if(document.fullscreenElement===toolRef.current && document.exitFullscreen)void document.exitFullscreen().catch(()=>{});};
  const toggleExpanded=()=>{if(expanded){closeExpanded();return;}setExpanded(true);const el=toolRef.current;if(el?.requestFullscreen)void el.requestFullscreen().catch(()=>{/* in-page expanded mode */});};
  useEffect(()=>{setExpanded(false);const el=toolRef.current;return()=>{if(document.fullscreenElement===el && document.exitFullscreen)void document.exitFullscreen().catch(()=>{});};},[activeTool]);
  useEffect(()=>{if(!expanded)return;document.documentElement.dataset.toolExpanded='true';let enteredNative=!!document.fullscreenElement;const change=()=>{if(document.fullscreenElement===toolRef.current)enteredNative=true;else if(enteredNative)setExpanded(false);};const esc=(e:KeyboardEvent)=>{if(e.key==='Escape')closeExpanded();};document.addEventListener('fullscreenchange',change);document.addEventListener('keydown',esc);return()=>{delete document.documentElement.dataset.toolExpanded;document.removeEventListener('keydown',esc);document.removeEventListener('fullscreenchange',change);};},[expanded]);
  useEffect(()=>{const sync=()=>{stopBoard();setBoardStatus('');try{setBoardVoice(parseBoardVoice(localStorage.getItem(BOARD_VOICE_KEY)));}catch{/* optional */}};window.addEventListener('ludicamente-voice',sync);return()=>window.removeEventListener('ludicamente-voice',sync);},[]);
  const [boardVoice, setBoardVoice] = useState<BoardVoice>(() => {
    try { return parseBoardVoice(localStorage.getItem(BOARD_VOICE_KEY)); } catch { return 'feminina'; }
  });
  const [deviceVoices, setDeviceVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [foreignVoice,setForeignVoice]=useState('');
  useEffect(()=>{try{setForeignVoice(localStorage.getItem(BOARD_VOICE_KEY+'.'+locale)||'');}catch{setForeignVoice('');}},[locale]);
  const [boardStatus, setBoardStatus] = useState('');
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const speechRef = useRef<SpeechSynthesisUtterance | null>(null);
  useEffect(()=>{if(audioRef.current)audioRef.current.volume=volume/100;},[volume]);
  const playbackId = useRef(0);
  const stopBoard = () => {
    playbackId.current++;
    if (audioRef.current) { audioRef.current.pause(); audioRef.current = null; }
    if (speechRef.current && 'speechSynthesis' in window) window.speechSynthesis.cancel();
    speechRef.current = null;
  };
  useEffect(() => {
    if (!('speechSynthesis' in window)) return;
    const synth = window.speechSynthesis;
    const refresh = () => setDeviceVoices(voicesForLocale(synth.getVoices(),locale));
    refresh(); synth.addEventListener('voiceschanged', refresh);
    return () => synth.removeEventListener('voiceschanged', refresh);
  }, [locale]);
  useEffect(() => {
    setBoardStatus(''); setLastSpoken('');
    return () => stopBoard();
  }, [activeTool,locale]);
  const selectBoardVoice = (voice: BoardVoice) => {
    stopBoard(); setBoardVoice(voice); setBoardStatus('');
    try { localStorage.setItem(BOARD_VOICE_KEY, voice); } catch { /* storage optional */ }
    window.dispatchEvent(new Event('ludicamente-voice'));
  };
  const playBoard = (phrase: string) => {
    stopBoard(); const ticket = playbackId.current;
    const spoken=boardText(phrase,locale).phrase;
    setLastSpoken(spoken);
    if(volumeRef.current===0){setBoardStatus(tx(['Áudio silenciado.','Audio muted.','Audio silenciado.']));return;}
    setBoardStatus(tx(['Reproduzindo…','Playing…','Reproduciendo…']));
    const status = (message: string) => { if (ticket === playbackId.current) setBoardStatus(message); };
    const selected = resolveBoardDeviceVoice(boardVoice, deviceVoices);
    if(locale!=='pt-BR'){
      const voice=deviceVoices.find(v=>v.voiceURI===foreignVoice)||deviceVoices[0];
      if(!voice||!('speechSynthesis' in window)){status(tx(['Voz indisponível.','No voice for this language is installed. The phrase is shown above.','No hay voz instalada para este idioma. La frase aparece arriba.']));return;}
      const u=new SpeechSynthesisUtterance(spoken);u.voice=voice;u.lang=voice.lang;u.rate=.95;u.volume=volumeRef.current/100;speechRef.current=u;u.onend=()=>status('');u.onerror=()=>status(tx(['Áudio indisponível.','Unable to play audio.','No se pudo reproducir el audio.']));
      try{window.speechSynthesis.speak(u);}catch{status(tx(['Áudio indisponível.','Unable to play audio.','No se pudo reproducir el audio.']));}return;
    }
    const playLocal = (voice: 'feminina' | 'masculina') => {
      const clip = boardClip(voice, phrase);
      if (!clip) { status('Áudio indisponível para esta frase.'); return; }
      const audio = new Audio(clip); audio.volume=volumeRef.current/100; audioRef.current = audio;
      audio.onended = () => status(''); audio.onerror = () => status('Não foi possível reproduzir o áudio.');
      audio.play().catch(() => status('Não foi possível reproduzir o áudio. Toque novamente.'));
    };
    if (selected && 'speechSynthesis' in window) {
      const u = new SpeechSynthesisUtterance(phrase); u.voice = selected; u.lang = selected.lang; u.rate = 0.95; u.volume=volumeRef.current/100;
      speechRef.current = u; u.onend = () => status('');
      u.onerror = () => { if (ticket === playbackId.current) { status('Voz do dispositivo indisponível. Usando voz feminina local.'); playLocal('feminina'); } };
      try { window.speechSynthesis.speak(u); } catch { playLocal('feminina'); }
    } else {
      if(boardVoice==='device'||boardVoice.startsWith('device:')) status('Voz do dispositivo indisponível. Usando voz feminina local.');
      playLocal(boardVoice === 'masculina' ? 'masculina' : 'feminina');
    }
  };


  // Timer visual
  const [timerTotal, setTimerTotal] = useState(300);
  const [timerLeft, setTimerLeft] = useState(300);
  const [timerRunning, setTimerRunning] = useState(false);
  const [timerDone, setTimerDone] = useState(false);
  const timerDeadline=useRef(0);

  // Histórias sociais
  const [openHistId, setOpenHistId] = useState<string>(HISTORIAS[0].id);
  const [histSlide, setHistSlide] = useState(0);

  // Rotina visual
  const [rotina, setRotina] = useState<RotinaStep[]>(() => {
    try {
      const raw = localStorage.getItem(ROTINA_KEY);
      return parseStoredArray(raw, isRoutineStep, DEFAULT_ROTINA);
    } catch {
      // ignore
    }
    return DEFAULT_ROTINA;
  });
  const [customRotText, setCustomRotText] = useState('');
  const [routineStored,setRoutineStored]=useState(true);

  // Emoções
  const [selectedEmoIdx, setSelectedEmoIdx] = useState(0);

  // Respiração
  const [respRunning, setRespRunning] = useState(false);
  const [respPhase, setRespPhase] = useState<'in' | 'out'>('in');
  const [respCycle, setRespCycle] = useState(0);

  // Sons para acalmar
  const [activeSound, setActiveSound] = useState<string | null>(null);
  const soundVol=volume/100;
  const [soundTimerMin, setSoundTimerMin] = useState(0);
  const audioNodeRef = useRef<{ ctx: AudioContext; gain: GainNode; stop: () => void } | null>(null);

  // Mitos
  const [flippedMitos, setFlippedMitos] = useState<Record<number, boolean>>({});

  // Brincadeiras & Roleta
  const [ageFilter, setAgeFilter] = useState<'todas' | '2-5' | '6-9' | '10+'>('todas');
  const [roletaIdx, setRoletaIdx] = useState(0);
  const [spinning, setSpinning] = useState(false);
  const eligibleWheel=useMemo(()=>BRINCADEIRAS.map((b,i)=>({b,i})).filter(({b})=>ageFilter==='todas'||b.idades.includes(ageFilter)).map(({i})=>i),[ageFilter]);
  useEffect(()=>{setSpinning(false);setRoletaIdx(eligibleWheel[0]??0);},[eligibleWheel]);
  useEffect(()=>{
    if(!spinning || activeTool!=='brincadeiras'||!eligibleWheel.length)return;
    let count=0;
    const id=window.setInterval(()=>{setRoletaIdx(eligibleWheel[Math.floor(Math.random()*eligibleWheel.length)]);if(++count>=10){window.clearInterval(id);setSpinning(false);}},80);
    return()=>window.clearInterval(id);
  },[spinning,activeTool,eligibleWheel]);
  useEffect(()=>{setSpinning(false);},[activeTool]);

  // Joguinhos state
  type MiniGameId =
    | 'cores'
    | 'bichos'
    | 'sombras'
    | 'letras'
    | 'frutas'
    | 'transporte'
    | 'corpo'
    | 'profissoes'
    | 'opostos'
    | 'padroes'
    | 'memoria'
    | 'bolhas'
    | 'contar'
    | 'sequencia'
    | 'desenho'
    | 'piano';
  const [miniGame, setMiniGame] = useState<MiniGameId>('cores');
  const [quizRound, setQuizRound] = useState(0);
  const [quizLimit,setQuizLimit]=useState(4);
  const [shadowNames,setShadowNames]=useState(false);
  const [pianoNote,setPianoNote]=useState('');
  const [memPairCount,setMemPairCount]=useState(6);
  const [quizFeedback, setQuizFeedback] = useState<string | null>(null);
  useEffect(()=>setQuizFeedback(null),[locale]);
  const [bolhas, setBolhas] = useState<Array<{ id: number; popped: boolean; cor: string; num: number }>>(() =>
    Array.from({ length: 12 }, (_, i) => ({
      id: i,
      popped: false,
      cor: CORES_JOGO[i % CORES_JOGO.length][1],
      num: i + 1,
    }))
  );
  const [bubbleFeedback,setBubbleFeedback]=useState('');
  const nextBubble=nextBubbleNumber(bolhas);
  const [memCards, setMemCards] = useState<Array<{ id: number; e: string; flipped: boolean; matched: boolean }>>(() => {
    const base = EMOCOES.map((x) => x.e);
    return shuffleCards([...base, ...base])
      .map((e, id) => ({ id, e, flipped: false, matched: false }));
  });
  const [memOpen, setMemOpen] = useState<number[]>([]);
  const [seqTarget, setSeqTarget] = useState<number[]>([0, 2, 1]);
  const [seqInput, setSeqInput] = useState<number[]>([]);
  const [seqPlaying, setSeqPlaying] = useState<number | null>(null);
  const [seqPresenting,setSeqPresenting]=useState(false);
  const [seqComplete,setSeqComplete]=useState(false);
  const [seqFeedback,setSeqFeedback]=useState('');
  const sequenceTimers=useRef<number[]>([]);
  const cancelSequence=()=>{sequenceTimers.current.forEach(id=>window.clearTimeout(id));sequenceTimers.current=[];};
  useEffect(()=>{setSeqPlaying(null);setSeqPresenting(false);setSeqInput([]);setSeqFeedback('');return cancelSequence;},[activeTool,miniGame,locale]);
  useEffect(()=>setBubbleFeedback(''),[locale]);
  const canvasDrawRef = useRef<HTMLCanvasElement | null>(null);
  const [drawColor, setDrawColor] = useState('#FF5A5A');
  const drawingPointer=useRef<number|null>(null);
  useEffect(()=>{drawingPointer.current=null;setPenDown(false);setCursor({x:320,y:160});},[activeTool,miniGame]);
  const [cursor,setCursor]=useState({x:320,y:160});
  const [penDown,setPenDown]=useState(false);
  const moveDraw=(dx:number,dy:number)=>{const next=clampDrawPoint(cursor.x+dx,cursor.y+dy);const ctx=canvasDrawRef.current?.getContext('2d');if(ctx&&penDown){ctx.strokeStyle=drawColor;ctx.lineWidth=8;ctx.lineCap='round';ctx.beginPath();ctx.moveTo(cursor.x,cursor.y);ctx.lineTo(next.x,next.y);ctx.stroke();}setCursor(next);};

  useEffect(()=>{return()=>{try{window.speechSynthesis?.cancel();}catch{/* unavailable */}setTimerRunning(false);setRespRunning(false);if(audioNodeRef.current){audioNodeRef.current.stop();audioNodeRef.current=null;}setActiveSound(null);setSoundTimerMin(0);};},[activeTool]);
  // Persist rotina
  useEffect(() => {
    try {
      localStorage.setItem(ROTINA_KEY, JSON.stringify(rotina));setRoutineStored(true);
    } catch {
      setRoutineStored(false);
    }
  }, [rotina]);

  // Timer tick
  useEffect(() => {
    if (!timerRunning) return;
    const tick=()=>setTimerLeft(Math.max(0,Math.ceil((timerDeadline.current-Date.now())/1000)));
    tick();const id=window.setInterval(tick,200);document.addEventListener('visibilitychange',tick);
    return ()=>{window.clearInterval(id);document.removeEventListener('visibilitychange',tick);};
  }, [timerRunning]);
  // Keep the updater pure; audio and state changes happen after commit.
  const timerSignal=useRef<number|null>(null);
  useEffect(()=>{
    if(activeTool!=='timer'||!timerRunning||timerLeft!==0)return;
    setTimerRunning(false);setTimerDone(true);
    playTone(587,.25);
    timerSignal.current=window.setTimeout(()=>{timerSignal.current=null;playTone(784,.45);},180);
    speakPt(controlText(localeRef.current,'O tempo acabou! Muito bem!'),localeRef.current);
  },[activeTool,timerRunning,timerLeft]);
  useEffect(()=>()=>{if(timerSignal.current!==null)window.clearTimeout(timerSignal.current);timerSignal.current=null;},[activeTool]);

  // Breathing loop
  useEffect(() => {
    if (!respRunning) return;
    setRespPhase('in');
    setRespCycle(1);
    let step = 0;
    const id = window.setInterval(() => {
      step += 1;
      if (step >= 10) {
        setRespRunning(false);
        setRespCycle(0);
        onToast(controlText(localeRef.current,"🌸 Respiração concluída! Corpo mais calminho."));
        return;
      }
      const isIn = step % 2 === 0;
      setRespPhase(isIn ? 'in' : 'out');
      setRespCycle(Math.floor(step / 2) + 1);
    }, 4000);
    return () => window.clearInterval(id);
  }, [respRunning, onToast]);

  // Sound synthesizer cleanup
  useEffect(() => {
    return () => {
      if (audioNodeRef.current) {
        audioNodeRef.current.stop();
        audioNodeRef.current = null;
      }
    };
  }, []);

  // Sleep timer for soothing sounds
  useEffect(() => {
    if (!activeSound || soundTimerMin <= 0) return;
    const id = window.setTimeout(() => {
      if (audioNodeRef.current) {
        audioNodeRef.current.stop();
        audioNodeRef.current = null;
      }
      setActiveSound(null);
      setSoundTimerMin(0);
      onToast(controlText(localeRef.current,"🌙 Som desligado automaticamente."));
    }, soundTimerMin * 60000);
    return () => window.clearTimeout(id);
  }, [activeSound, soundTimerMin, onToast]);

  const toggleSound = (soundId: string) => {
    if (audioNodeRef.current) {
      audioNodeRef.current.stop();
      audioNodeRef.current = null;
    }
    if (activeSound === soundId) {
      setActiveSound(null);
      return;
    }
    setActiveSound(null);
    let createdContext: AudioContext | undefined;
    let intervalId: number | undefined;
    try {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      const ctx = new AudioCtx();
      createdContext=ctx;
      const master = ctx.createGain();
      master.gain.value = soundVol;
      master.connect(ctx.destination);

      if (soundId === 'coracao') {
        const beat = () => {
          const now = ctx.currentTime;
          const osc = ctx.createOscillator();
          const g = ctx.createGain();
          osc.type = 'sine';
          osc.frequency.setValueAtTime(62, now);
          osc.frequency.exponentialRampToValueAtTime(34, now + 0.18);
          g.gain.setValueAtTime(0.45, now);
          g.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
          osc.connect(g);
          g.connect(master);
          osc.start(now);
          osc.stop(now + 0.24);
        };
        beat();
        intervalId = window.setInterval(beat, 920);
      } else {
        const bufferSize = ctx.sampleRate * 2;
        const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
        const output = buffer.getChannelData(0);
        let b0 = 0;
        for (let i = 0; i < bufferSize; i++) {
          const white = Math.random() * 2 - 1;
          b0 = 0.96 * b0 + white * 0.04;
          output[i] = soundId === 'branco' ? white * 0.22 : b0 * 0.9;
        }
        const noise = ctx.createBufferSource();
        noise.buffer = buffer;
        noise.loop = true;

        const filter = ctx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.value = soundId === 'chuva' ? 1100 : soundId === 'mar' ? 520 : 1800;

        noise.connect(filter);
        filter.connect(master);
        noise.start();
      }

      audioNodeRef.current = {
        ctx,
        gain:master,
        stop: () => {
          if (intervalId) window.clearInterval(intervalId);
          ctx.close().catch(() => {});
        },
      };
      setActiveSound(soundId);
    } catch {
      if(intervalId!==undefined)window.clearInterval(intervalId);
      if(createdContext)void createdContext.close().catch(()=>{});
      onToast(controlText(locale,"Não foi possível iniciar o áudio neste aparelho."));
    }
  };

  // Apply volume to the active gain node without restarting the sound.
  useEffect(() => {
    const audio=audioNodeRef.current;
    if(audio&&audio.ctx.state!=='closed')audio.gain.gain.setTargetAtTime(soundVol,audio.ctx.currentTime,.04);
  }, [soundVol]);

  // Helper: Download Rotina PNG
  const baixarRotinaPng = () => {
    const c = document.createElement('canvas');
    c.width = 960;
    c.height = Math.max(1280,180+Math.ceil(rotina.length/2)*210);
    const ctx = c.getContext('2d');
    if (!ctx) return;
    ctx.fillStyle = '#FFF8EF';
    ctx.fillRect(0, 0, c.width, c.height);
    ctx.fillStyle = '#2D2A4A';
    ctx.font = 'bold 44px sans-serif';
    ctx.fillText(tx(['Minha rotina do dia · Ludicamente','My daily routine · Ludicamente','Mi rutina del día · Ludicamente']), 60, 88, 840);
    rotina.forEach((step, idx) => {
      const col = idx % 2;
      const row = Math.floor(idx / 2);
      const x = 60 + col * 430;
      const y = 140 + row * 210;
      ctx.fillStyle = step.done ? '#DDF6EC' : '#FFFFFF';
      ctx.strokeStyle = '#F0E6D8';
      ctx.lineWidth = 4;
      ctx.fillRect(x, y, 400, 180);
      ctx.strokeRect(x, y, 400, 180);
      ctx.fillStyle = '#2D2A4A';
      ctx.font = 'bold 54px sans-serif';
      ctx.fillText(step.e, x + 28, y + 95);
      ctx.font = 'bold 28px sans-serif';
      ctx.fillText(`${idx + 1}. ${controlText(locale,step.t)}`, x + 108, y + 92, 270);
      if(step.done){ctx.font='bold 26px sans-serif';ctx.fillText('✓',x+340,y+150);}
    });
    const a = document.createElement('a');
    a.href = c.toDataURL('image/png');
    a.download = 'rotina-visual-ludicamente.png';
    a.click();
    onToast(controlText(locale,"📥 Imagem da rotina salva!"));
  };

  // Helper: Download A4 Printable PNG
  const baixarImprimivel = (id: string, title: string) => {
    const c = document.createElement('canvas');
    c.width = 1240;
    c.height = 1754;
    const ctx = c.getContext('2d');
    if (!ctx) return;
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, c.width, c.height);
    ctx.fillStyle = '#FFF8EF';
    ctx.fillRect(40, 40, c.width - 80, 160);
    ctx.fillStyle = '#2D2A4A';
    ctx.font = 'bold 50px sans-serif';
    ctx.fillText(title, 80, 120,1080);
    ctx.font = '28px sans-serif';
    ctx.fillStyle = '#6B6785';
    ctx.fillText(tx(['Ludicamente · Material educativo para famílias','Ludicamente · Educational resource for families','Ludicamente · Material educativo para familias']),80,168,1080);

    if (id === 'emocoes') {
      EMOCOES.forEach((em, idx) => {
        const col = idx % 2;
        const row = Math.floor(idx / 2);
        const x = 60 + col * 570;
        const y = 230 + row * 470;
        ctx.strokeStyle = '#2D2A4A';
        ctx.lineWidth = 5;
        ctx.strokeRect(x, y, 540, 430);
        ctx.font = '140px sans-serif';
        ctx.fillText(em.e, x + 190, y + 200);
        ctx.fillStyle = '#2D2A4A';
        ctx.font = 'bold 46px sans-serif';
        ctx.fillText(controlText(locale,em.nome), x + 36, y + 300,468);
        ctx.font = '26px sans-serif';
        ctx.fillStyle = '#6B6785';
        ctx.fillText(em.frase, x + 36, y + 370, 468);
      });
    } else if (id === 'primeiro') {
      ['PRIMEIRO...', 'DEPOIS!'].forEach((label, idx) => {
        const x = 80;
        const y = 280 + idx * 680;
        ctx.fillStyle = idx === 0 ? '#FFE9E6' : '#DDF6EC';
        ctx.fillRect(x, y, 1080, 580);
        ctx.strokeStyle = '#2D2A4A';
        ctx.lineWidth = 6;
        ctx.strokeRect(x, y, 1080, 580);
        ctx.fillStyle = '#2D2A4A';
        ctx.font = 'bold 58px sans-serif';
        ctx.fillText(label, x + 40, y + 86);
      });
    } else if (id === 'termometro') {
      const levels = [
        ['1 — Calmo e tranquilo', '#DDF6EC'],
        ['2 — Um pouco agitado', '#FFF3D6'],
        ['3 — Precisando de pausa', '#FFE9E6'],
        ['4 — Perto de explodir', '#FF7A6B'],
      ];
      levels.forEach(([txt, bg], idx) => {
        const y = 260 + idx * 340;
        ctx.fillStyle = bg;
        ctx.fillRect(90, y, 1060, 290);
        ctx.strokeStyle = '#2D2A4A';
        ctx.lineWidth = 4;
        ctx.strokeRect(90, y, 1060, 290);
        ctx.fillStyle = '#2D2A4A';
        ctx.font = 'bold 44px sans-serif';
        ctx.fillText(txt, 130, y + 100);
        ctx.font = '28px sans-serif';
        ctx.fillText('O que combinamos fazer neste nível: ____________________________________', 130, y + 200);
      });
    } else {
      for (let i = 0; i < 8; i++) {
        const col = i % 2;
        const row = Math.floor(i / 2);
        const x = 70 + col * 560;
        const y = 260 + row * 350;
        ctx.strokeStyle = '#2D2A4A';
        ctx.lineWidth = 4;
        ctx.strokeRect(x, y, 520, 310);
        ctx.fillStyle = '#6B6785';
        ctx.font = 'bold 34px sans-serif';
        ctx.fillText(id === 'estrelas' ? `Meta ${i + 1}: ⭐ ⭐ ⭐ ⭐ ⭐` : `Passo ${i + 1}:`, x + 28, y + 64);
      }
    }

    const a = document.createElement('a');
    a.href = c.toDataURL('image/png');
    a.download = `${id}-para-imprimir-ludicamente.png`;
    a.click();
    onToast(`📥 "${title}" pronto para imprimir!`);
  };

  // Current active story
  const currentStory = useMemo(
    () => HISTORIAS.find((h) => h.id === openHistId) || HISTORIAS[0],
    [openHistId]
  );

  // Filtered brincadeiras
  const filteredBrincadeiras = useMemo(
    () =>
      ageFilter === 'todas'
        ? BRINCADEIRAS
        : BRINCADEIRAS.filter((b) => b.idades.includes(ageFilter)),
    [ageFilter]
  );

  // Quiz round choices derived deterministically from round + miniGame
  const activeQuizData = useMemo(() => {
    const r = quizRound;
    const word=(text:string)=>controlText(locale,text);
    if (miniGame === 'cores') {
      const target = CORES_JOGO[r % CORES_JOGO.length];
      const ops = [target, ...CORES_JOGO.filter((x) => x[0] !== target[0]).slice(0, 3)].sort(
        (a, b) => a[0].localeCompare(b[0])
      );
      return {
        prompt: tx([`Toque na cor ${target[0]}!`,`Tap the color ${word(target[0])}!`,`¡Toca el color ${word(target[0])}!`]),
        voice: tx([`Toque na cor ${target[0]}`,`Tap the color ${word(target[0])}`,`Toca el color ${word(target[0])}`]),
        answer: target[0],
        options: ops.map(([nome, hex]) => ({ key: nome, label: word(nome), swatch: hex })),
      };
    }
    if (miniGame === 'bichos') {
      const target = BICHOS_JOGO[r % BICHOS_JOGO.length];
      const ops = [target, ...BICHOS_JOGO.filter((x) => x[1] !== target[1]).slice(0, 3)];
      return {
        prompt: tx([`Qual é o(a) ${target[1]}?`,`Which one is the ${word(target[1])}?`,`¿Cuál es ${word(target[1])}?`]),
        voice: tx([`Encontre ${target[1]}`,`Find ${word(target[1])}`,`Encuentra ${word(target[1])}`]),
        answer: target[1],
        options: ops.map(([e, nome]) => ({ key: nome, emoji: e, label: word(nome) })),
      };
    }
    if (miniGame === 'sombras') {
      const target = SOMBRAS_JOGO[r % SOMBRAS_JOGO.length];
      const ops = [target, ...SOMBRAS_JOGO.filter((x) => x !== target).slice(0, 3)];
      return {
        prompt: shadowNames?tx([`Encontre: ${pictureName(target,locale)}`,`Find: ${pictureName(target,locale)}`,`Encuentra: ${pictureName(target,locale)}`]):tx(["Encontre a figura igual à sombra:","Find the matching shadow:","Encuentra la figura que coincide con la sombra:"]),
        targetShadow: shadowNames?null:target,
        voice: shadowNames?pictureName(target,locale):tx(["Encontre a figura igual à sombra. Use a alternativa por nomes se preferir.","Find the matching shadow. Use the names alternative if you prefer.","Encuentra la figura que coincide con la sombra. Usa la alternativa por nombres si lo prefieres."]),
        answer: target,
        options: ops.map((e) => ({ key: e, emoji: e, label: pictureName(e,locale) })),
      };
    }
    if (miniGame === 'letras') {
      const target = LETRAS_JOGO[r % LETRAS_JOGO.length];
      const translated=word(target[1]);
      const firstLetter = translated[0].toUpperCase();
      const alphabet=locale==="es"?"ABCDEFGHIJKLMNÑOPQRSTUVWXYZ":locale==="en"?"ABCDEFGHIJKLMNOPQRSTUVWXYZ":ALFABETO;
      const extra = Array.from(alphabet).filter((l) => l !== firstLetter).slice(0, 3);
      const ops = [firstLetter, ...extra].sort();
      return {
        prompt: tx([`${target[0]} ${translated} começa com qual letra?`,`${target[0]} ${translated} starts with which letter?`,`¿Con qué letra empieza ${target[0]} ${translated}?`]),
        voice: tx([`${translated} começa com qual letra?`,`${translated} starts with which letter?`,`¿Con qué letra empieza ${translated}?`]),
        answer: firstLetter,
        options: ops.map((l) => ({ key: l, label: l, big: true })),
      };
    }
    if (miniGame === 'frutas') {
      const target = FRUTAS_JOGO[r % FRUTAS_JOGO.length];
      const ops = [target, ...FRUTAS_JOGO.filter((x) => x[1] !== target[1]).slice(0, 3)];
      return {
        prompt: tx([`Onde está: ${target[1]}?`,`Where is the ${word(target[1])}?`,`¿Dónde está ${word(target[1])}?`]),
        voice: tx([`Toque em ${target[1]}`,`Tap ${word(target[1])}`,`Toca ${word(target[1])}`]),
        answer: target[1],
        options: ops.map(([e, nome]) => ({ key: nome, emoji: e, label: word(nome) })),
      };
    }
    if (miniGame === 'transporte') {
      const target = TRANSP_JOGO[r % TRANSP_JOGO.length];
      const ops = [target, ...TRANSP_JOGO.filter((x) => x[1] !== target[1]).slice(0, 3)];
      return {
        prompt: tx([`Qual transporte é o ${target[1]}?`,`Which vehicle is the ${word(target[1])}?`,`¿Cuál es ${word(target[1])}?`]),
        voice: tx([`Qual transporte é o ${target[1]}?`,`Which vehicle is the ${word(target[1])}?`,`¿Cuál es ${word(target[1])}?`]),
        answer: target[1],
        options: ops.map(([e, nome]) => ({ key: nome, emoji: e, label: word(nome) })),
      };
    }
    if (miniGame === 'corpo') {
      const target = CORPO_JOGO[r % CORPO_JOGO.length];
      const ops = [target, ...CORPO_JOGO.filter((x) => x[1] !== target[1]).slice(0, 3)];
      return {
        prompt: tx([`Toque na parte do corpo: ${target[1]}`,`Tap the body part: ${word(target[1])}`,`Toca la parte del cuerpo: ${word(target[1])}`]),
        voice: tx([`Toque em ${target[1]}`,`Tap ${word(target[1])}`,`Toca ${word(target[1])}`]),
        answer: target[1],
        options: ops.map(([e, nome]) => ({ key: nome, emoji: e, label: word(nome) })),
      };
    }
    if (miniGame === 'profissoes') {
      const target = PROFS_JOGO[r % PROFS_JOGO.length];
      const ops = [target, ...PROFS_JOGO.filter((x) => x[1] !== target[1]).slice(0, 3)];
      return {
        prompt: tx([`Quem ${target[2]}?`,`Who ${word(target[2])}?`,`¿Quién ${word(target[2])}?`]),
        voice: tx([`Quem ${target[2]}?`,`Who ${word(target[2])}?`,`¿Quién ${word(target[2])}?`]),
        answer: target[1],
        options: ops.map(([e, nome]) => ({ key: nome, emoji: e, label: word(nome) })),
      };
    }
    if (miniGame === 'opostos') {
      const pair = OPOSTOS_JOGO[r % OPOSTOS_JOGO.length];
      const other = OPOSTOS_JOGO[(r + 1) % OPOSTOS_JOGO.length];
      const ops = [pair[1], pair[0], other[0], other[1]];
      return {
        prompt: tx([`Qual é o oposto de ${pair[0][0]} ${pair[0][1]}?`,`What is the opposite of ${pair[0][0]} ${word(pair[0][1])}?`,`¿Cuál es lo contrario de ${pair[0][0]} ${word(pair[0][1])}?`]),
        voice: tx([`Qual é o oposto de ${pair[0][1]}?`,`What is the opposite of ${word(pair[0][1])}?`,`¿Cuál es lo contrario de ${word(pair[0][1])}?`]),
        answer: pair[1][1],
        options: ops.map(([e, nome]) => ({ key: nome, emoji: e, label: word(nome) })),
      };
    }
    if (miniGame === 'padroes') {
      const a = PADROES_EMO[r % PADROES_EMO.length];
      const b = PADROES_EMO[(r + 1) % PADROES_EMO.length];
      const c = PADROES_EMO[(r + 2) % PADROES_EMO.length];
      return {
        prompt: tx([`Complete a sequência: ${a} ${b} ${a} ${b} ${a} ...?`,`Complete the pattern: ${a} ${b} ${a} ${b} ${a} ...?`,`Completa la secuencia: ${a} ${b} ${a} ${b} ${a} ...?`]),
        voice: tx(['Complete a sequência:','Complete the pattern:','Completa la secuencia:'])+' '+[a,b,a,b,a].map(e=>pictureName(e,locale)).join(', '),
        answer: b,
        options: [
          { key: b, emoji: b, label: pictureName(b,locale) },
          { key: a, emoji: a, label: pictureName(a,locale) },
          { key: c, emoji: c, label: pictureName(c,locale) },
        ],
      };
    }
    if (miniGame === 'contar') {
      const count = (r % 5) + 1;
      const emoji = PADROES_EMO[r % PADROES_EMO.length];
      return {
        prompt: tx([`Quantas figuras tem aqui? ${Array(count).fill(emoji).join(" ")}`,`How many pictures are here? ${Array(count).fill(emoji).join(" ")}`,`¿Cuántas figuras hay? ${Array(count).fill(emoji).join(" ")}`]),
        voice: tx(['Quantas figuras?','How many pictures?','¿Cuántas figuras?'])+' '+Array(count).fill(pictureName(emoji,locale)).join(', '),
        answer: String(count),
        options: [1, 2, 3, 4, 5].map((n) => ({ key: String(n), label: String(n), big: true })),
      };
    }
    return null;
  }, [miniGame, quizRound, locale,shadowNames]);

  const handleQuizOption = (key: string) => {
    if (!activeQuizData || quizFeedback?.startsWith('🌟')) return;
    if (key === activeQuizData.answer) {
      playTone(660, 0.25);
      speakPt(controlText(locale,'Muito bem! Você acertou!'),locale);
      setQuizFeedback(tx(['🌟 Muito bem! Você acertou!','🌟 Well done! Correct!','🌟 ¡Muy bien! ¡Acertaste!']));

    } else {
      playTone(240, 0.2);
      setQuizFeedback(tx(['💛 Quase! Tente outro cartão.','💛 Almost! Try another card.','💛 ¡Casi! Prueba otra tarjeta.']));
    }
  };

  // Menu view when no specific tool is selected
  const pageGroups = [
          {id: "child-play", title: ["Brincar e aprender","Play and learn","Jugar y aprender"] as const, ids: ["jogos", "brincadeiras", "imprimir", "mitos"]},
          {id: "child-communication", title: ["Comunicar e organizar o dia","Communicate and plan the day","Comunicarse y organizar el día"] as const, ids: ["prancha", "rotina", "timer", "historias"]},
          {id: "child-regulation", title: ["Fazer uma pausa","Take a break","Hacer una pausa"] as const, ids: ["emocoes", "respirar", "sons"]}
        ];
  if (!activeTool) {
    return (
      <section className="page inner-hub child-hub ludi-everyday" lang={locale} aria-label={tx(["Brincar juntos","Play together","Jugar juntos"])}>
        <div className="banner ludi-everyday-banner">
          <div className="big"><PortalIcon name="play"/></div>
          <div>
            <h1>{tx(["Brincar juntos","Play together","Jugar juntos"])}</h1>
            <p>{tx(["Escolham juntos: brincar, fazer uma pausa ou organizar o dia. Cada criança pode participar no seu ritmo.","Choose together: play, take a break or plan the day. Every child can join at their own pace.","Elijan juntos: jugar, hacer una pausa u organizar el día. Cada niño puede participar a su ritmo."])}</p>
          </div>
        </div>
        <PageGuide steps={pageGroups.map(group => ({id:group.id,label:group.title}))}/>
        {pageGroups.map(group => (
          <section key={group.id} className="inner-panel" aria-labelledby={group.id}>
            <h2 id={group.id} className="page-guide-target" tabIndex={-1}>{tx(group.title)}</h2>
            <div className="fgrade ludi-everyday-grid">
              {group.ids.map(id => {
                const item = FERRAMENTAS.find(entry => entry.id === id);
                if (!item) return null;
                const copy = toolText[item.id];
                return (
                  <button key={item.id} type="button" className="fcard ludi-everyday-card"
                    onClick={() => onSelectTool(item.id)}>
                    <span className="ico"><SectionIcon symbol={item.e}/></span>
                    <h3>{tx(copy.title)}</h3>
                    <p>{tx(copy.description)}</p>
                  </button>
                );
              })}
            </div>
          </section>
        ))}
      </section>
    );
  }

  const currentMeta = FERRAMENTAS.find((f) => f.id === activeTool);

  return (
    <section className="page" ref={toolRef} aria-label={currentMeta?tx(toolText[currentMeta.id].title):tx(["Ferramenta infantil","Child tool","Herramienta infantil"])}>
      <div className="voltar-bar">
        <button type="button" className="btn sm" onClick={() => onSelectTool(null)}>
          {tx(["← Voltar para Brincar juntos","← Back to Play together","← Volver a Jugar juntos"])}
        </button>
        <button type="button" className="btn ghost sm" lang={locale} aria-pressed={expanded} onClick={toggleExpanded}><PortalIcon name={expanded?'arrowLeft':'device'}/> {expanded?tx(["Sair da tela cheia","Exit full screen","Salir de pantalla completa"]):tx(["Tela cheia","Full screen","Pantalla completa"])}</button>
        {currentMeta ? (
          <span className="tag" style={{ background: `var(--${currentMeta.cor}-l)`, color: 'var(--ink)' }}>
            <SectionIcon symbol={currentMeta.e}/> {tx(toolText[currentMeta.id].title)}
          </span>
        ) : null}
      </div>

      {['prancha','timer','historias','emocoes','sons','jogos'].includes(activeTool||'') && <VolumeControl/>}

      {/* 1. Prancha de Comunicação */}
      {activeTool === 'prancha' && (
        <div className="widget" lang={locale}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
            <div>
              <h3 className="icon-label" lang={locale}><PortalIcon name="chat"/> {tx(toolText.prancha.title)}</h3>
              <p className="sub" lang={locale} style={{ margin: 0 }}>{tx(["Toque em um cartão para falar em voz alta.","Tap a card to speak aloud.","Toca una tarjeta para hablar en voz alta."] )}</p>
            </div>

          </div>

          <div style={{ margin: '14px 0', display: 'grid', gap: 8, justifyItems: 'center' }}>
            <b id="board-voice-label" lang={locale}>{tx(["Voz da prancha","Board voice","Voz del tablero"])}</b>
            {locale==='pt-BR' && <div className="chips" role="group" aria-labelledby="board-voice-label" style={{ justifyContent: 'center' }}>
              <button type="button" className="chip" aria-pressed={boardVoice === 'feminina'} onClick={() => selectBoardVoice('feminina')} lang={locale}><PortalIcon name="personFemale"/> {tx(["Feminina","Female","Femenina"])}</button>
              <button type="button" className="chip" aria-pressed={boardVoice === 'device'} onClick={() => selectBoardVoice('device')} lang={locale}><PortalIcon name="device"/> {tx(['Voz do dispositivo','Device voice','Voz del dispositivo'])}</button>
              <button type="button" className="chip" aria-pressed={boardVoice === 'masculina'} onClick={() => selectBoardVoice('masculina')} lang={locale}><PortalIcon name="personMale"/> {tx(["Masculina","Male","Masculina"])}</button>
            </div>}
            <label htmlFor="board-device-voice" lang={locale}>{tx(["Outras vozes em português","Device voices in English","Voces del dispositivo en español"])}</label>
            <select id="board-device-voice" value={locale==='pt-BR'?(boardVoice==='device'?'device':deviceVoices.some(v=>`device:${v.voiceURI}`===boardVoice)?boardVoice:''):(deviceVoices.some(v=>v.voiceURI===foreignVoice)?`device:${foreignVoice}`:'')} onChange={e=>{if(locale==='pt-BR')selectBoardVoice(e.target.value?parseBoardVoice(e.target.value):'feminina');else{stopBoard();const v=e.target.value.replace(/^device:/,'');setForeignVoice(v);try{localStorage.setItem(BOARD_VOICE_KEY+'.'+locale,v);}catch{/* optional */}}}} style={{maxWidth: '100%', minWidth: 0, padding: '9px 12px', border: '1px solid var(--line)', borderRadius: 12, background: 'var(--card)', color: 'var(--ink)'}}>
              <option value="">{deviceVoices.length ? tx(['Escolher voz do dispositivo','Select device voice','Elegir voz del dispositivo']) : tx(['Nenhuma outra voz disponível','No other voices available','No hay otras voces disponibles'])}</option>
              {locale==='pt-BR'&&<option value="device">Voz padrão do dispositivo</option>}
              {deviceVoices.map(v => <option key={v.voiceURI} value={`device:${v.voiceURI}`}>{v.name} ({v.lang}){v.localService ? '' : tx([' · serviço online',' · online service',' · servicio en línea'])}</option>)}
            </select>
            <p className="sub" style={{margin: 0, textAlign: 'center'}}>{tx(['Feminina e masculina são vozes sintetizadas em português brasileiro, disponíveis sem serviço externo. Outras vozes dependem do dispositivo; algumas podem usar a internet.','English audio uses voices available on your device. If no voice is installed, the written phrase remains available. Some voices may use the internet.','El audio en español usa las voces disponibles en tu dispositivo. Si no hay una voz instalada, la frase escrita sigue disponible. Algunas voces pueden usar internet.'])}</p>
            <div className="btns" style={{justifyContent: 'center', marginTop: 0}}>
              <button type="button" className="btn ghost sm" onClick={() => playBoard('Quero água')} lang={locale}><PortalIcon name="voice"/> {tx(["Testar voz","Test voice","Probar voz"])}</button>
              <button type="button" className="btn ghost sm" onClick={() => { stopBoard(); setBoardStatus(''); }} lang={locale}><PortalIcon name="close"/> {tx(["Parar áudio","Stop audio","Detener audio"])}</button>
            </div>
            <span role="status" aria-live="polite">{boardStatus}</span>
          </div>
          <div className="chips" style={{ margin: '14px 0' }}>
            {PRANCHA.map((cat) => (
              <button
                key={cat.id}
                type="button"
                className="chip"
                aria-pressed={pranchaCat === cat.id}
                onClick={() => setPranchaCat(cat.id)}
              >
                <PortalIcon name={({necessidades:"hand",sentimentos:"smile",pessoas:"people",atividades:"play",respostas:"check"} as Record<string,PortalIconName>)[cat.id]||"chat"}/> {tx(boardCategories[cat.id])}
              </button>
            ))}
          </div>

          {lastSpoken ? (
            <div className="dica" role="status" style={{ marginTop: 0 }}>
              <IconText text={tx(["🔊 Última frase:","🔊 Last phrase:","🔊 Última frase:"])}/> &quot;{lastSpoken}&quot;
            </div>
          ) : null}

          <div className="pgrade">
            {(PRANCHA.find((c) => c.id === pranchaCat) || PRANCHA[0]).itens.map(([em, label, fala], idx) => {
              const cat = PRANCHA.find((c) => c.id === pranchaCat) || PRANCHA[0];
              return (
                <button
                  key={idx}
                  type="button"
                  className="pcard"
                  style={{
                    background: `var(--${cat.cor}-l)`,
                    borderColor: `var(--${cat.cor})`,
                  }}
                  onClick={() => {
                    playBoard(fala);
                  }}
                >
                  <span className="pe" aria-hidden="true">{em}</span>
                  <span className="pt">{boardText(fala,locale).label}</span>
                </button>
              );
            })}
          </div>
          <p className="dica" style={{marginTop: 14}}><PortalIcon name="heart"/> {tx(['Para as famílias: a prancha ajuda a criança a expressar necessidades, sentimentos e escolhas. Modelem o uso apontando o cartão e dizendo a frase, respeitem o tempo da criança e valorizem suas tentativas de comunicação.','For families: the board helps children express needs, feelings and choices. Model its use by pointing to a card and saying the phrase. Respect the child’s pace and value their attempts to communicate.','Para las familias: el tablero ayuda a los niños a expresar necesidades, sentimientos y elecciones. Modelen su uso señalando una tarjeta y diciendo la frase. Respeten el ritmo del niño y valoren sus intentos de comunicación.'])}</p>
        </div>
      )}

      {/* 2. Timer Visual */}
      {activeTool === 'timer' && (
        <div className="widget">
          <h3><span lang={locale}><IconText text={tx(["⏳ Timer visual","⏳ Visual timer","⏳ Temporizador visual"])}/></span></h3>
          <p className="sub"><span lang={locale}>{tx(["Mostra o tempo acabando aos poucos — ótimo para avisar trocas de atividade ou hora de desligar as telas.","Shows time gradually running out, useful for preparing transitions or turning off screens.","Muestra cómo se agota el tiempo poco a poco, útil para avisar de cambios de actividad o apagar las pantallas."])}</span></p>

          <div className="chips" style={{ justifyContent: 'center', marginBottom: 12 }}>
            {[1, 2, 3, 5, 10, 15].map((min) => (
              <button
                key={min}
                type="button"
                className="chip"
                aria-pressed={timerTotal === min * 60 && !timerDone}
                onClick={() => {
                  setTimerRunning(false);
                  setTimerDone(false);
                  setTimerTotal(min * 60);
                  setTimerLeft(min * 60);
                }}
              >
                {min} min
              </button>
            ))}
          </div>

          {timerDone ? (
            <div style={{ textAlign: 'center', padding: '18px 0' }}>
              <BrotinhoMascot width={140} />
              <h2 style={{ marginTop: 10 }}><span lang={locale}><IconText text={tx(["🎉 O tempo acabou!","🎉 Time is up!","🎉 ¡Se acabó el tiempo!"])}/></span></h2>
              <p style={{ color: 'var(--muted)' }}><span lang={locale}>{tx(["Hora combinada concluída com sucesso.","The agreed time has finished.","El tiempo acordado ha terminado."])}</span></p>
              <button
                type="button"
                className="btn mint"
                onClick={() => {
                  setTimerDone(false);
                  setTimerLeft(timerTotal);
                }}
              >
                <span lang={locale}>{tx(["↺ Recomeçar","↺ Start again","↺ Empezar de nuevo"])}</span></button>
            </div>
          ) : (
            <div className="timer">
              <div className="anel">
                <svg viewBox="0 0 120 120">
                  <circle className="fundo" cx="60" cy="60" r="50" />
                  <circle
                    className="prog"
                    cx="60"
                    cy="60"
                    r="50"
                    strokeDasharray={314.16}
                    strokeDashoffset={314.16 * (1 - timerLeft / Math.max(1, timerTotal))}
                    style={{
                      stroke: timerLeft <= 20 ? 'var(--coral)' : timerLeft <= 60 ? 'var(--sun)' : 'var(--mint)',
                    }}
                  />
                </svg>
                <div className="miolo" role="timer" aria-label={tx(['Tempo restante','Remaining time','Tiempo restante'])}>
                  <b>
                    {String(Math.floor(timerLeft / 60)).padStart(2, '0')}:
                    {String(timerLeft % 60).padStart(2, '0')}
                  </b>
                </div>
              </div>

              <div className="btns" style={{ justifyContent: 'center' }}>
                <button
                  type="button"
                  className={`btn ${timerRunning ? 'sun' : 'mint'}`}
                  onClick={() => {if(timerRunning){setTimerLeft(Math.max(0,Math.ceil((timerDeadline.current-Date.now())/1000)));setTimerRunning(false);}else{timerDeadline.current=Date.now()+timerLeft*1000;setTimerRunning(true);}}}
                >
                  <span lang={locale}><IconText text={timerRunning?tx(['⏸ Pausar','⏸ Pause','⏸ Pausar']):tx(['▶ Iniciar','▶ Start','▶ Iniciar'])}/></span>
                </button>
                <button
                  type="button"
                  className="btn ghost"
                  onClick={() => {
                    setTimerRunning(false);
                    setTimerLeft(timerTotal);
                  }}
                >
                  <span lang={locale}>{tx(["↺ Zerar","↺ Reset","↺ Reiniciar"])}</span></button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* 3. Histórias Sociais */}
      {activeTool === 'historias' && (
        <div className="widget">
          <h3><span className="icon-label" lang={locale}><PortalIcon name="book"/>{tx(["Histórias sociais", "Social stories", "Historias sociales"])}</span></h3>
          <p className="sub"><span lang={locale}>{tx(["Textos curtos com figuras para preparar a criança para situações novas.","Short texts with pictures to prepare children for new situations.","Textos breves con imágenes para preparar a los niños para situaciones nuevas."])}</span></p>

          <div className="chips" style={{ marginBottom: 16 }}>
            {HISTORIAS.map((h) => (
              <button
                key={h.id}
                type="button"
                className="chip"
                aria-pressed={openHistId === h.id}
                onClick={() => {
                  setOpenHistId(h.id);
                  setHistSlide(0);
                }}
              >
                <SectionIcon symbol={h.e}/> {h.titulo}
              </button>
            ))}
          </div>

          <div
            style={{
              background: `var(--${currentStory.cor}-l)`,
              borderRadius: 24,
              padding: 24,
              textAlign: 'center',
            }}
          >
            <div className="meta-inline" style={{ justifyContent: 'center', paddingTop: 0 }}>
              <span>{currentStory.titulo}</span>
              <span>·</span>
              <span>
                <span lang={locale}>{tx(["Quadro","Frame","Viñeta"])}</span>{histSlide + 1} <span lang={locale}>{tx(["de","of","de"])}</span>{currentStory.q.length}
              </span>
            </div>
            <div style={{ fontSize: '4rem', margin: '10px 0' }}>
              {currentStory.q[histSlide]?.[0]}
            </div>
            <p style={{ fontSize: '1.22rem', fontWeight: 800, maxWidth: 520, margin: '0 auto' }}>
              {currentStory.q[histSlide]?.[1]}
            </p>
            <div className="btns" style={{ justifyContent: 'center', marginTop: 18 }}>
              <button
                type="button"
                className="btn light sm"
                disabled={histSlide === 0}
                onClick={() => setHistSlide((s) => Math.max(0, s - 1))}
              >
                <span lang={locale}>{tx(["← Anterior","← Previous","← Anterior"])}</span></button>
              <button
                type="button"
                className="btn lav sm"
                onClick={() => speakPt(currentStory.q[histSlide]?.[1] || '')}
              >
                <span lang={locale}><IconText text={tx(["🔊 Ouvir quadro","🔊 Listen to frame (Portuguese)","🔊 Escuchar viñeta (portugués)"])}/></span></button>
              <button
                type="button"
                className="btn coral sm"
                disabled={histSlide >= currentStory.q.length - 1}
                onClick={() => setHistSlide((s) => Math.min(currentStory.q.length - 1, s + 1))}
              >
                <span lang={locale}>{tx(["Próximo →","Next →","Siguiente →"])}</span></button>
            </div>
          </div>
        </div>
      )}

      {/* 4. Rotina Visual */}
      {activeTool === 'rotina' && (
        <div className="widget">
          <h3><span lang={locale}><IconText text={tx(["🗓️ Rotina visual","🗓️ Visual routine","🗓️ Rutina visual"])}/></span></h3>
          <p className="sub"><span lang={locale}>{tx(["Toque nos cartões abaixo para adicionar à rotina do dia. Toque em um item da lista para marcar como feito.","Tap the cards below to add to the daily routine. Tap a list item to mark it done.","Toca las tarjetas para añadirlas a la rutina diaria. Toca un elemento de la lista para marcarlo como hecho."])}</span></p>

          <div className="rot-paleta">
            {PASSOS_ROTINA.map(([em, label]) => (
              <button
                key={label}
                type="button"
                className="passo"
                disabled={rotina.length>=40}
                onClick={() =>
                  setRotina((prev) => [
                    ...prev,
                    { id: `r-${Date.now()}-${Math.random()}`, e: em, t: label, done: false },
                  ])
                }
              >
                <span>{em}</span>
                <span lang={locale}><IconText text={controlText(locale,label)}/></span>
              </button>
            ))}
          </div>

          <div style={{ display: 'flex', gap: 8, marginTop: 12 }}>
            <input
              type="text"
              value={customRotText} maxLength={100}
              onChange={(e) => setCustomRotText(e.target.value)}
              aria-label={tx(["Passo personalizado da rotina","Custom routine step","Paso personalizado de la rutina"])} placeholder={tx(["Ou digite um passo personalizado...","Or enter a custom step...","O escribe un paso personalizado..."])}
            />
            <button
              type="button"
              className="btn sun sm"
              onClick={() => {
                if (!customRotText.trim()||rotina.length>=40) return;
                setRotina((prev) => [
                  ...prev,
                  { id: `rc-${crypto.randomUUID()}`, e: '⭐', t: customRotText.trim(), done: false },
                ]);
                setCustomRotText('');
              }}
            >
              <span lang={locale}>{tx(["+ Adicionar","+ Add","+ Añadir"])}</span></button>
          </div>

          <p role="status">{rotina.filter(r=>r.done).length}/{rotina.length} {tx(['etapas concluídas','steps completed','pasos completados'])}{!routineStored?' · '+tx(['Não foi possível salvar neste dispositivo.','Unable to save on this device.','No se pudo guardar en este dispositivo.']):''}</p>
          <div className="rot-lista">
            {rotina.map((item, idx) => (
              <div key={item.id} className={`rot-item ${item.done ? 'ok' : ''}`}>
                <button type="button" className="routine-toggle" aria-pressed={!!item.done} onClick={()=>setRotina(prev=>prev.map(x=>x.id===item.id?{...x,done:!x.done}:x))}>
                  <span className="n">{idx+1}</span><span className="em" aria-hidden="true">{item.e}</span><span className="lb" lang={item.id.startsWith("rc-")?undefined:locale}>{item.id.startsWith("rc-")?item.t:controlText(locale,item.t)}</span><span><span lang={locale}>{item.done?tx(['Concluído','Done','Completado']):tx(['Marcar como concluído','Mark done','Marcar como completado'])}</span></span>
                </button>
                <div className="ctr">
                  <button type="button" disabled={idx===0} aria-label={`${controlText(locale,"Mover para esquerda")}: ${item.t}`} onClick={()=>{if(idx===0)return;const copy=[...rotina];[copy[idx-1],copy[idx]]=[copy[idx],copy[idx-1]];setRotina(copy);}}>←</button>
                  <button type="button" disabled={idx===rotina.length-1} aria-label={`${controlText(locale,"Mover para direita")}: ${item.t}`} onClick={()=>{if(idx>=rotina.length-1)return;const copy=[...rotina];[copy[idx+1],copy[idx]]=[copy[idx],copy[idx+1]];setRotina(copy);}}>→</button>
                  <button type="button" aria-label={`${controlText(locale,"Remover")}: ${item.t}`} onClick={()=>setRotina(prev=>prev.filter(x=>x.id!==item.id))}>✕</button>
                </div>
              </div>
            ))}
          </div>

          <div className="btns" style={{ marginTop: 16 }}>
            <button type="button" className="btn mint sm" onClick={baixarRotinaPng}>
              <span lang={locale}><IconText text={tx(["📥 Baixar rotina como imagem","📥 Download routine as image","📥 Descargar rutina como imagen"])}/></span></button>
            <button
              type="button"
              className="btn ghost sm"
              onClick={() => setRotina(DEFAULT_ROTINA)}
            >
              <span lang={locale}>{tx(["↺ Restaurar padrão","↺ Restore defaults","↺ Restaurar valores iniciales"])}</span></button>
          </div>
        </div>
      )}

      {/* 5. Termômetro das Emoções */}
      {activeTool === 'emocoes' && (
        <div className="widget">
          <h3><span lang={locale}><IconText text={tx(["🌡️ Termômetro das emoções","🌡️ Emotion thermometer","🌡️ Termómetro de las emociones"])}/></span></h3>
          <p className="sub"><span lang={locale}>{tx(["Qual carinha mostra como você está agora?","Which face shows how you feel now?","¿Qué cara muestra cómo te sientes ahora?"])}</span></p>
          <div className="emocoes">
            {EMOCOES.map((em, idx) => (
              <button
                key={em.nome}
                type="button"
                className="emo"
                aria-pressed={selectedEmoIdx === idx}
                onClick={() => {
                  setSelectedEmoIdx(idx);
                  speakPt(controlText(locale,em.nome),locale);
                }}
              >
                <span className="f">{em.e}</span>
                <span lang={locale}>{controlText(locale,em.nome)}</span>
              </button>
            ))}
          </div>

          {(() => {
            const em = EMOCOES[selectedEmoIdx];
            return (
              <div className="emo-res" style={{ background: em.cor }}>
                <h4>
                  {em.e} {controlText(locale,em.nome)}
                </h4>
                <p style={{ margin: '4px 0' }}>
                  <b><span lang={locale}>{tx(["No corpo:","In the body:","En el cuerpo:"])}</span></b> {em.corpo}
                </p>
                <b><span lang={locale}>{tx(["Como ajudar:","How to help:","Cómo ayudar:"])}</span></b>
                <ul>
                  {em.ajuda.map((a, i) => (
                    <li key={i}>{a}</li>
                  ))}
                </ul>
                <div className="frase"><span lang={locale}><IconText text={tx(["💬 Dica de frase:","💬 Suggested phrase:","💬 Frase sugerida:"])}/></span>{em.frase}</div>
              </div>
            );
          })()}
        </div>
      )}

      {/* 6. Respire com Ludi */}
      {activeTool === 'respirar' && (
        <div className="widget">
          <h3><span lang={locale}><IconText text={tx(["🌬️ Respire com Ludi","🌬️ Breathe with Ludi","🌬️ Respira con Ludi"])}/></span></h3>
          <p className="sub"><span lang={locale}>{tx(["Puxe o ar devagar cheirando a flor 🌸 e solte soprando a vela 🕯️.","Breathe in slowly as if smelling a flower 🌸 and breathe out as if blowing out a candle 🕯️.","Inhala despacio como si olieras una flor 🌸 y exhala como si soplaras una vela 🕯️."])}</span></p>
          <div className="resp">
            <div lang={locale} className={`bola ${respRunning && respPhase === 'in' ? 'in' : ''}`}>
              {!respRunning
                ? tx(['Toque abaixo para começar','Tap below to begin','Toca abajo para empezar'])
                : respPhase === 'in'
                  ? tx(['Cheire a flor 🌸 (Puxe o ar)','Smell the flower 🌸 (Breathe in)','Huele la flor 🌸 (Inhala)'])
                  : tx(['Sopre a vela 🕯️ (Solte o ar)','Blow out the candle 🕯️ (Breathe out)','Sopla la vela 🕯️ (Exhala)'])}
            </div>
            {respRunning&&<p>{tx(['Respire naturalmente. Pare se sentir desconforto.','Breathe naturally. Stop if uncomfortable.','Respira con naturalidad. Detente si sientes molestias.'])}</p>}
            {respRunning ? (
              <span className="tag"><span lang={locale}>{tx(["Ciclo","Cycle","Ciclo"])}</span>{respCycle} <span lang={locale}>{tx(["de 5","of 5","de 5"])}</span></span>
            ) : null}
            <div className="btns" style={{ justifyContent: 'center' }}>
              <button
                type="button"
                className={`btn ${respRunning ? 'coral' : 'sky'}`}
                onClick={() => setRespRunning((r) => !r)}
              >
                <span lang={locale}><IconText text={respRunning?tx(['⏹ Parar respiração','⏹ Stop breathing exercise','⏹ Detener respiración']):tx(['▶ Começar (5 ciclos)','▶ Start (5 cycles)','▶ Empezar (5 ciclos)'])}/></span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 7. Sons para Acalmar */}
      {activeTool === 'sons' && (
        <div className="widget">
          <h3><span lang={locale}><IconText text={tx(["🌙 Sons para acalmar","🌙 Calming sounds","🌙 Sonidos para calmar"])}/></span></h3>
          <p className="sub"><span lang={locale}>{tx(["Sons contínuos gerados no aparelho — sem propaganda e sem telas piscando.","Continuous sounds generated on your device, without ads or flashing screens.","Sonidos continuos generados en el dispositivo, sin anuncios ni pantallas parpadeantes."])}</span></p>

          <div className="sgrade">
            {SONS.map((s) => (
              <button
                key={s.id}
                type="button"
                className="scard"
                aria-pressed={activeSound === s.id}
                onClick={() => toggleSound(s.id)}
              >
                <span style={{ fontSize: '2.2rem' }}><SectionIcon symbol={s.e}/></span>
                <span lang={locale}>{controlText(locale,s.nome)}</span>
                <small style={{ color: 'var(--muted)' }}>
                  <span lang={locale}><IconText text={activeSound===s.id?tx(['🔊 Tocando','🔊 Playing','🔊 Reproduciendo']):tx(['Tocar','Play','Reproducir'])}/></span>
                </small>
              </button>
            ))}
          </div>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 16, alignItems: 'center' }}>
            <label style={{ fontWeight: 800, fontSize: '0.9rem', display: 'flex', gap: 8, alignItems: 'center' }}>
              <span lang={locale}><IconText text={tx(["🔉 Volume:","🔉 Volume:","🔉 Volumen:"])}/></span><input
                type="range"
                min={0}
                max={1}
                step={0.05}
                value={soundVol}
                onChange={(e) => setVolume(Math.round(Number(e.target.value)*100))}
              />
            </label>
            <div className="chips">
              {[0, 5, 15, 30].map((m) => (
                <button
                  key={m}
                  type="button"
                  className="chip"
                  aria-pressed={soundTimerMin === m}
                  onClick={() => setSoundTimerMin(m)}
                >
                  <span lang={locale}>{m===0?tx(['Sem timer','No timer','Sin temporizador']):tx([`Desligar em ${m} min`,`Stop in ${m} min`,`Apagar en ${m} min`])}</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* 8. Joguinhos */}
      {activeTool === 'jogos' && (
        <div className="widget">
          <h3><span lang={locale}><IconText text={tx(["🎮 Joguinhos educativos","🎮 Educational games","🎮 Juegos educativos"])}/></span></h3>
          <p className="sub"><span lang={locale}>{tx(["Escolha um joguinho simples e sem propaganda para explorar juntos.","Choose a simple, ad-free game to explore together.","Elige un juego sencillo y sin anuncios para explorar juntos."])}</span></p>

          <div className="chips" style={{ marginBottom: 14 }}>
            {(
              [
                ['cores', '🎨 Cores'],
                ['bichos', '🐮 Bichinhos'],
                ['sombras', '👥 Sombras'],
                ['letras', '🔤 Letras'],
                ['frutas', '🍎 Alimentos'],
                ['transporte', '🚗 Transportes'],
                ['corpo', '🖐️ Corpo'],
                ['profissoes', '👩‍🚒 Profissões'],
                ['opostos', '🔥❄️ Opostos'],
                ['padroes', '🔴🔵 Padrões'],
                ['contar', '🔢 Contar'],
                ['memoria', '🧠 Memória'],
                ['bolhas', '🫧 Bolhas'],
                ['sequencia', '🎵 Sequência'],
                ['desenho', '🖍️ Desenhar'],
                ['piano', '🎹 Pianinho'],
              ] as Array<[MiniGameId, string]>
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                className="chip"
                aria-pressed={miniGame === id}
                onClick={() => {
                  if(id===miniGame)return;
                  setMiniGame(id);
                  setQuizRound(0);
                  setQuizFeedback(null);setPianoNote('');try{window.speechSynthesis?.cancel();}catch{/* unavailable */}
                }}
              >
                <span lang={locale}><IconText text={controlText(locale,label)}/></span>
              </button>
            ))}
          </div>

          {activeQuizData ? (
            <div style={{ textAlign: 'center', background: 'var(--bg)', borderRadius: 22, padding: 20 }}>
              <div className="btns" lang={locale}>
                <button type="button" className="btn ghost sm" aria-pressed={quizLimit===2} onClick={()=>{setQuizLimit(2);setQuizFeedback(null);}}>{tx(['2 alternativas','2 choices','2 opciones'])}</button>
                <button type="button" className="btn ghost sm" aria-pressed={quizLimit===4} onClick={()=>{setQuizLimit(4);setQuizFeedback(null);}}>{tx(['Até 4 alternativas','Up to 4 choices','Hasta 4 opciones'])}</button>
                <button type="button" className="btn ghost sm" onClick={()=>{setQuizRound(0);setQuizFeedback(null);}}>{tx(['Reiniciar perguntas','Restart questions','Reiniciar preguntas'])}</button>
                {miniGame==='sombras'&&<button type="button" className="btn ghost sm" aria-pressed={shadowNames} onClick={()=>{setShadowNames(v=>!v);setQuizFeedback(null);}}>{tx(['Alternativa por nomes','Names alternative','Alternativa por nombres'])}</button>}
              </div>
              <p lang={locale}>{tx(['Pergunta','Question','Pregunta'])}: {quizRound+1}</p>
              <h4 lang={locale} style={{ fontSize: '1.35rem' }}>{activeQuizData.prompt}</h4>
              {'targetShadow' in activeQuizData && activeQuizData.targetShadow ? (
                <div
                  style={{
                    fontSize: '4rem',
                    filter: 'brightness(0) drop-shadow(0 0 1px white)',
                    margin: '8px 0',
                  }}
                >
                  {activeQuizData.targetShadow}
                </div>
              ) : null}
              <button
                type="button"
                className="btn ghost sm"
                style={{ marginTop: 8 }}
                onClick={() => speakPt(activeQuizData.voice,locale)}
              >
                <span lang={locale}><IconText text={tx(["🔊 Ouvir pergunta","🔊 Listen to question","🔊 Escuchar pregunta"])}/></span></button>

              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%,120px), 1fr))',
                  gap: 12,
                  marginTop: 16,
                }}
              >
                {chooseQuizOptions<(typeof activeQuizData.options)[number]>(activeQuizData.options,activeQuizData.answer,quizRound,quizLimit).map((op) => (
                  <button
                    key={op.key}
                    type="button"
                    aria-label={op.label}
                    data-game-option={op.key}
                    className="pcard"
                    style={{
                      background: 'swatch' in op && op.swatch ? op.swatch : 'var(--card)',
                      color: 'var(--ink)',
                      borderColor: 'var(--line)',
                      textShadow: 'none',
                    }}
                    disabled={quizFeedback?.startsWith('🌟')===true}
                    onClick={() => handleQuizOption(op.key)}
                  >
                    {'emoji' in op && op.emoji ? <span aria-hidden="true" className="pe">{op.emoji}</span> : null}
                    {'big' in op && op.big ? (
                      <span style={{ fontSize: '2.4rem', fontWeight: 900 }}>{op.label}</span>
                    ) : op.label ? (
                      <span lang={locale} className={'swatch' in op && op.swatch ? "pt game-label" : "pt"}>{op.label}</span>
                    ) : null}
                  </button>
                ))}
              </div>
              {quizFeedback ? (
                <div className="dica" role="status" lang={locale} style={{ marginBottom: 0 }}>
                  <IconText text={quizFeedback}/>
                  {quizFeedback.startsWith('🌟')&&<button className="btn ghost sm" type="button" onClick={()=>{setQuizFeedback(null);setQuizRound(v=>v+1);}} lang={locale}>{tx(["Próxima pergunta","Next question","Siguiente pregunta"])}</button>}
                </div>
              ) : null}
            </div>
          ) : null}

          {miniGame === 'memoria' && (
            <div>
              <div className="btns" lang={locale}>{[3,6].map(n=><button key={n} type="button" className="btn ghost sm" aria-pressed={memPairCount===n} onClick={()=>{setMemPairCount(n);const base=EMOCOES.slice(0,n).map(x=>x.e);setMemCards(shuffleCards([...base,...base]).map((e,id)=>({id,e,flipped:false,matched:false})));setMemOpen([]);}}>{n} {tx(['pares','pairs','pares'])}</button>)}</div>
              <p role="status" lang={locale}>{tx(['Pares encontrados','Pairs found','Parejas encontradas'])}: {memCards.filter(c=>c.matched).length/2} / {memCards.length/2}. {memCards.every(c=>c.matched)?tx(['Você encontrou todos os pares!','You found all the pairs!','¡Encontraste todas las parejas!']):memOpen.length===2?tx(['Compare as cartas e vire-as quando quiser.','Compare the cards and turn them over when ready.','Compara las cartas y voltéalas cuando quieras.']):''}</p>
              <div className="game-grid">
                {memCards.map((card, idx) => (
                  <button
                    key={card.id}
                    type="button"
                    aria-label={`${controlText(locale,'Carta')} ${idx+1}: ${card.flipped||card.matched?(controlText(locale,EMOCOES.find(e=>e.e===card.e)?.nome||card.e)):controlText(locale,'virada para baixo')}${card.matched?controlText(locale,', par encontrado'):''}`}
                    aria-disabled={card.flipped||card.matched||memOpen.length>=2}
                    className="pcard"
                    style={{
                      minHeight: 84,
                      background: card.matched ? 'var(--mint-l)' : card.flipped ? 'var(--card)' : 'var(--lav-l)',
                      borderColor: card.matched ? 'var(--mint)' : 'var(--lav)',
                    }}
                    onClick={() => {
                      if (card.flipped || card.matched || memOpen.length >= 2) return;
                      const next = memCards.map((c, i) => (i === idx ? { ...c, flipped: true } : c));
                      const openNext = [...memOpen, idx];
                      setMemCards(next);
                      setMemOpen(openNext);
                      if(openNext.length===2 && next[openNext[0]].e===next[openNext[1]].e){
                        playTone(680,0.25);setMemCards(next.map((c,i)=>openNext.includes(i)?{...c,matched:true}:c));setMemOpen([]);
                      }
                    }}
                  >
                    <span style={{ fontSize: '2.2rem' }}>{card.flipped || card.matched ? card.e : '❓'}</span>
                  </button>
                ))}
              </div>
              <div className="btns">
                {memOpen.length===2&&<button type="button" className="btn ghost sm" onClick={()=>{setMemCards(curr=>curr.map((c,i)=>memOpen.includes(i)?{...c,flipped:false}:c));setMemOpen([]);}} lang={locale}>{tx(['Virar cartas e continuar','Turn cards over and continue','Dar vuelta a las cartas y continuar'])}</button>}
                <button
                  type="button"
                  className="btn lav sm"
                  onClick={() => {
                    const base = EMOCOES.slice(0,memPairCount).map((x) => x.e);
                    setMemCards(
                      shuffleCards([...base, ...base])
                        .map((e, id) => ({ id, e, flipped: false, matched: false }))
                    );
                    setMemOpen([]);
                  }}
                >
                  <span lang={locale}>{tx(["↺ Embaralhar","↺ Shuffle","↺ Barajar"])}</span></button>
              </div>
            </div>
          )}

          {miniGame === 'bolhas' && (
            <div style={{ textAlign: 'center' }}>
              <p className="sub"><span lang={locale}>{tx(["Toque para estourar as bolhas na ordem!","Tap the bubbles in order!","¡Toca las burbujas en orden!"])}</span></p>
              <p role="status" lang={locale}>{nextBubble===null?tx(['Todas as bolhas foram estouradas!','All bubbles popped!','¡Todas las burbujas explotaron!']):`${tx(['Próximo número','Next number','Próximo número'])}: ${nextBubble}.`} {bubbleFeedback}</p>
              <div className="game-grid">
                {bolhas.map((b) => (
                  <button
                    key={b.id}
                    type="button"
                    className="pcard"
                    disabled={b.popped}
                    aria-label={`${tx(['Bolha','Bubble','Burbuja'])} ${b.num}${b.popped?tx([': estourada',': popped',': explotada']):''}`}
                    style={{
                      borderRadius: '50%',
                      aspectRatio: '1',
                      minHeight: 74,
                      background: b.popped ? 'var(--bg)' : b.cor,
                      color: 'var(--ink)',
                      borderColor: 'var(--line)',
                      opacity: b.popped ? 0.3 : 1,
                    }}
                    onClick={() => {
                      if(b.num!==nextBubble){setBubbleFeedback(tx(['Tente o próximo número indicado.','Try the next number shown.','Prueba el siguiente número indicado.']));return;}
                      setBubbleFeedback('');playTone(380 + b.num * 30, 0.14);
                      setBolhas(prev=>nextBubbleNumber(prev)===b.num?prev.map(x=>x.id===b.id?{...x,popped:true}:x):prev);
                    }}
                  >
                    <span className="game-label" style={{ fontSize: '1.5rem' }}>{b.popped ? '✨' : b.num}</span>
                  </button>
                ))}
              </div>
              <div className="btns" style={{ justifyContent: 'center' }}>
                <button
                  type="button"
                  className="btn sky sm"
                  onClick={() => {
                    setBubbleFeedback('');setBolhas(
                      Array.from({ length: 12 }, (_, i) => ({
                        id: i,
                        popped: false,
                        cor: CORES_JOGO[i % CORES_JOGO.length][1],
                        num: i + 1,
                      }))
                    );
                  }}
                >
                  <span lang={locale}><IconText text={tx(["🫧 Encher mais bolhas","🫧 Fill more bubbles","🫧 Llenar más burbujas"])}/></span></button>
              </div>
            </div>
          )}

          {miniGame === 'sequencia' && (
            <div style={{ textAlign: 'center' }}>
              <p className="sub"><span lang={locale}>{tx(["Toque em Ouvir sequência e depois repita as cores!","Tap Listen to the sequence, then repeat the colors!","¡Toca Escuchar secuencia y después repite los colores!"])}</span></p>
              <button
                type="button"
                className="btn lav sm"
                disabled={seqPresenting||seqComplete}
                onClick={() => {
                  cancelSequence();setSeqInput([]);setSeqPlaying(null);setSeqPresenting(true);setSeqFeedback('');
                  seqTarget.forEach((pad, idx) => {
                    sequenceTimers.current.push(window.setTimeout(() => {
                      setSeqPlaying(pad);
                      playTone(330 + pad * 110, 0.28);
                    }, idx * 520));
                    sequenceTimers.current.push(window.setTimeout(()=>setSeqPlaying(null),idx*520+260));
                  });
                  sequenceTimers.current.push(window.setTimeout(()=>{setSeqPresenting(false);sequenceTimers.current=[];},seqTarget.length*520));
                }}
              >
                <span lang={locale}><IconText text={tx(["▶ Ouvir sequência (","▶ Listen to sequence (","▶ Escuchar secuencia ("])}/></span>{seqTarget.length} <span lang={locale}>{tx(["notas)","notes)","notas)"])}</span></button>
              <button type="button" className="btn ghost sm" onClick={()=>{cancelSequence();setSeqPlaying(null);setSeqPresenting(false);setSeqInput([]);setSeqTarget([0,2,1]);setSeqComplete(false);setSeqFeedback('');}} lang={locale}>{tx(['Reiniciar sequência','Restart sequence','Reiniciar secuencia'])}</button>
              <p role="status" lang={locale}>{seqPresenting?tx(['Aguarde a apresentação.','Wait for the sequence.','Espera la secuencia.']):seqComplete?tx(['Sequência concluída!','Sequence completed!','¡Secuencia completada!']):`${tx(['Respostas','Answers','Respuestas'])}: ${seqInput.length}/${seqTarget.length}.`} {seqPlaying!==null?controlText(locale,CORES_JOGO[seqPlaying][0]):''} {seqFeedback}</p>
              <details lang={locale}><summary>{tx(['Ver sequência sem limite de tempo','View sequence without a time limit','Ver secuencia sin límite de tiempo'])}</summary><p lang={locale}>{seqTarget.map(pad=>controlText(locale,CORES_JOGO[pad][0])).join(' · ')}</p></details>
              <div className="game-grid" style={{marginTop:14}}>
                {[0, 1, 2, 3].map((pad) => (
                  <button
                    key={pad}
                    type="button"
                    disabled={seqPresenting||seqComplete}
                    className="pcard"
                    style={{
                      background: CORES_JOGO[pad][1],
                      color: 'var(--ink)',
                      borderColor: seqPlaying === pad ? '#2D2A4A' : '#fff',
                      outline: seqPlaying === pad ? '3px solid var(--ink)' : undefined,
                    }}
                    onClick={() => {
                      const outcome=sequencePress(seqTarget,seqInput,pad,seqPresenting||seqComplete);
                      if(outcome==='ignored')return;
                      playTone(330 + pad * 110, 0.25);
                      if(outcome==='retry'){setSeqInput([]);setSeqFeedback(tx(['Tente novamente no seu ritmo.','Try again at your pace.','Intenta de nuevo a tu ritmo.']));return;}
                      if(outcome==='complete'){
                        setSeqInput([]);
                        if(seqTarget.length>=MAX_SEQUENCE_LENGTH){setSeqComplete(true);setSeqFeedback('');}
                        else{setSeqTarget([...seqTarget,Math.floor(Math.random()*4)]);setSeqFeedback(tx(['Muito bem! A sequência ganhou mais uma nota.','Well done! One more note added.','¡Muy bien! Se añadió una nota.']));}
                      }else{setSeqFeedback('');setSeqInput([...seqInput,pad]);}
                    }}
                  >
                    <span lang={locale} className="pt game-label">{controlText(locale,CORES_JOGO[pad][0])}</span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {miniGame === 'desenho' && (
            <div>
              <div className="chips" style={{ marginBottom: 10 }}>
                {CORES_JOGO.map(([nome, hex]) => (
                  <button
                    key={nome}
                    type="button"
                    className="chip"
                    aria-pressed={drawColor === hex}
                    onClick={() => setDrawColor(hex)}
                    style={{ background: hex, color: 'var(--ink)', borderColor: drawColor === hex ? '#2D2A4A' : 'transparent' }}
                  >
                    <span lang={locale} className="game-label">{controlText(locale,nome)}</span>
                  </button>
                ))}
                <button
                  type="button"
                  className="chip"
                  onClick={() => {
                    const c = canvasDrawRef.current;
                    if (!c) return;
                    const ctx = c.getContext('2d');
                    ctx?.clearRect(0, 0, c.width, c.height);setCursor({x:320,y:160});setPenDown(false);drawingPointer.current=null;
                  }}
                >
                  <span lang={locale}><IconText text={tx(["🧹 Limpar","🧹 Clear","🧹 Limpiar"])}/></span></button>
              </div>
              <p className="sub" lang={locale}>{tx(['Use o toque, mouse ou as setas. Espaço alterna entre mover e desenhar.','Use touch, mouse or arrow keys. Space toggles moving and drawing.','Usa el tacto, el ratón o las flechas. Espacio alterna entre mover y dibujar.'])}</p>
              <div className="btns" lang={locale}>
                <button type="button" className="btn ghost sm" aria-pressed={penDown} onClick={()=>setPenDown(v=>!v)}>{tx(['Lápis','Pen','Lápiz'])}: {penDown?tx(['ativo','down','activo']):tx(['levantado','up','levantado'])}</button>
                {([['↑',0,-10],['←',-10,0],['↓',0,10],['→',10,0]] as const).map(([arrow,dx,dy])=><button key={arrow} className="btn ghost sm" type="button" aria-label={arrow==='↑'?tx(['Mover para cima','Move up','Mover arriba']):arrow==='↓'?tx(['Mover para baixo','Move down','Mover abajo']):arrow==='←'?tx(['Mover para a esquerda','Move left','Mover a la izquierda']):tx(['Mover para a direita','Move right','Mover a la derecha'])} onClick={()=>moveDraw(dx,dy)}>{arrow}</button>)}
              </div>
              <p role="status" lang={locale}>{tx(['Posição do lápis','Pen position','Posición del lápiz'])}: {cursor.x}, {cursor.y}</p>
              <canvas
                ref={canvasDrawRef}
                aria-label={tx(["Desenho livre. Use as setas e a barra de espaço para desenhar.","Free drawing. Use arrow keys and Space to draw.","Dibujo libre. Usa las flechas y la barra espaciadora para dibujar."])} role="img" tabIndex={0}
                onKeyDown={e=>{const d:Record<string,[number,number]>={ArrowUp:[0,-10],ArrowDown:[0,10],ArrowLeft:[-10,0],ArrowRight:[10,0]};if(d[e.key]){e.preventDefault();moveDraw(...d[e.key]);}else if(e.key===' '){e.preventDefault();setPenDown(v=>!v);}}}
                width={640}
                height={320}
                style={{
                  width: '100%',
                  height: 'auto',
                  aspectRatio: '2 / 1',
                  background: '#fff',
                  border: '3px solid var(--line)',
                  borderRadius: 18,
                  touchAction: 'none',
                }}
                onPointerDown={(e) => {
                  if(drawingPointer.current!==null||!e.isPrimary||e.button!==0)return;
                  const canvas=e.currentTarget,ctx=canvas.getContext('2d');if(!ctx)return;
                  drawingPointer.current=e.pointerId;canvas.setPointerCapture(e.pointerId);
                  const r=canvas.getBoundingClientRect(),p=clampDrawPoint((e.clientX-r.left)/r.width*canvas.width,(e.clientY-r.top)/r.height*canvas.height);
                  setCursor(p);ctx.fillStyle=drawColor;ctx.beginPath();ctx.arc(p.x,p.y,4,0,Math.PI*2);ctx.fill();
                  ctx.strokeStyle=drawColor;ctx.lineWidth=8;ctx.lineCap='round';ctx.beginPath();ctx.moveTo(p.x,p.y);
                }}
                onPointerMove={(e) => {
                  if(drawingPointer.current!==e.pointerId)return;
                  const canvas=e.currentTarget,ctx=canvas.getContext('2d');if(!ctx)return;
                  const r=canvas.getBoundingClientRect(),p=clampDrawPoint((e.clientX-r.left)/r.width*canvas.width,(e.clientY-r.top)/r.height*canvas.height);
                  ctx.lineTo(p.x,p.y);ctx.stroke();ctx.beginPath();ctx.moveTo(p.x,p.y);setCursor(p);
                }}
                onPointerCancel={e=>{if(drawingPointer.current===e.pointerId)drawingPointer.current=null;}}
                onLostPointerCapture={e=>{if(drawingPointer.current===e.pointerId)drawingPointer.current=null;}}
                onPointerUp={e=>{if(drawingPointer.current===e.pointerId)drawingPointer.current=null;}}
              />
            </div>
          )}

          {miniGame === 'piano' && (
            <div><p lang={locale}>{tx(['Explore as notas no seu ritmo. Você pode silenciar o áudio no controle de volume.','Explore notes at your own pace. You can mute the audio with the volume control.','Explora las notas a tu ritmo. Puedes silenciar el audio con el control de volumen.'])}</p><p role="status" lang={locale}>{pianoNote?tx(['Nota selecionada:','Selected note:','Nota seleccionada:'])+' '+pianoNote:''}</p><div className="game-grid">
              {[
                ['Dó', 261.63, '#FF5A5A'],
                ['Ré', 293.66, '#FF9F43'],
                ['Mi', 329.63, '#FFD43B'],
                ['Fá', 349.23, '#2EBF91'],
                ['Sol', 392.0, '#4A9FF5'],
                ['Lá', 440.0, '#9B7BF5'],
                ['Si', 493.88, '#F06BA8'],
              ].map(([nota, freq, hex]) => (
                <button
                  key={String(nota)}
                  type="button"
                  className="pcard"
                  style={{
                    minHeight: 150,
                    background: String(hex),
                    color: 'var(--ink)',
                    borderColor: 'var(--line)',
                  }}
                  onClick={() => {setPianoNote(String(nota));playTone(Number(freq), 0.45, 'triangle');}}
                >
                  <span className="pt game-label">{nota}</span>
                </button>
              ))}
            </div></div>
          )}
        </div>
      )}

      {/* 9. Mito ou Verdade */}
      {activeTool === 'mitos' && (
        <div className="widget">
          <h3><span lang={locale}><IconText text={tx(["🤔 Mito ou verdade?","🤔 Myth or fact?","🤔 ¿Mito o verdad?"])}/></span></h3>
          <p className="sub">
            <span lang={locale}>{tx(["Toque nos cartões para virar e descobrir (","Tap the cards to reveal (","Toca las tarjetas para descubrir ("])}</span>{Object.keys(flippedMitos).length} <span lang={locale}>{tx(["de","of","de"])}</span>{MITOS.length} <span lang={locale}>{tx(["descobertos).","revealed).","descubiertas)."])}</span></p>
          <div className="mitos">
            {MITOS.map((m, idx) => {
              const flipped = !!flippedMitos[idx];
              return (
                <button
                  key={idx}
                  type="button"
                  className={`flip ${flipped ? 'virado' : ''}`} aria-pressed={flipped} aria-label={flipped?`${controlText(locale,m.v?'Verdade':'Mito')}: ${m.x}`:m.t}
                  onClick={() => setFlippedMitos((prev) => ({ ...prev, [idx]: !prev[idx] }))}
                >
                  <div className="in">
                    <div className="fr">
                      <span>{m.t}</span>
                      <small><span lang={locale}>{tx(["Toque para descobrir ↻","Tap to reveal ↻","Toca para descubrir ↻"])}</span></small>
                    </div>
                    <div className={`vs ${m.v ? 'verdade' : 'mito'}`}>
                      <b><span lang={locale}><IconText text={m.v?tx(['✔ Verdade!','✔ Fact!','✔ ¡Verdad!']):tx(['✖ Mito!','✖ Myth!','✖ ¡Mito!'])}/></span></b>
                      <span>{m.x}</span>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* 10. Roleta e Brincadeiras */}
      {activeTool === 'brincadeiras' && (
        <div style={{ display: 'grid', gap: 18 }}>
          <div className="roleta">
            <span className="tag" style={{ background: 'var(--card)' }}><span lang={locale}><IconText text={tx(["🎡 Roleta do brincar sem tela","🎡 Screen-free activity wheel","🎡 Ruleta de juegos sin pantallas"])}/></span></span>
            <div className="disp">
              <span><SectionIcon symbol={BRINCADEIRAS[roletaIdx].e}/></span>
              <span>{BRINCADEIRAS[roletaIdx].nome}</span>
            </div>
            <p style={{ maxWidth: 520, margin: 0 }}>{BRINCADEIRAS[roletaIdx].como}</p>
            <div className="meta-inline" style={{ justifyContent: 'center' }}>
              <span>{BRINCADEIRAS[roletaIdx].area}</span>
              <span>·</span>
              <span><span lang={locale}>{tx(["Material:","Materials:","Material:"])}</span>{BRINCADEIRAS[roletaIdx].mat}</span>
            </div>
            <button
              type="button"
              className="btn coral"
              disabled={spinning||!eligibleWheel.length}
              onClick={() => setSpinning(true)}
            >
              <span lang={locale}><IconText text={tx(["🎲 Sortear brincadeira","🎲 Pick an activity","🎲 Elegir un juego"])}/></span></button>
          </div>

          <div className="widget">
            <h3><span lang={locale}>{tx(["Todas as brincadeiras (","All activities (","Todos los juegos ("])}</span>{filteredBrincadeiras.length})</h3>
            <div className="chips" style={{ margin: '10px 0 14px' }}>
              {(
                [
                  ['todas', 'Todas as idades'],
                  ['2-5', '2 a 5 anos'],
                  ['6-9', '6 a 9 anos'],
                  ['10+', '10+ anos'],
                ] as const
              ).map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  className="chip"
                  aria-pressed={ageFilter === id}
                  onClick={() => setAgeFilter(id)}
                >
                  <span lang={locale}><IconText text={controlText(locale,label)}/></span>
                </button>
              ))}
            </div>

            {filteredBrincadeiras.map((b, i) => (
              <details key={i} className="faq">
                <summary>
                  <span>
                    <SectionIcon symbol={b.e}/> {b.nome} · <small style={{ color: 'var(--muted)' }}>{b.area}</small>
                  </span>
                </summary>
                <div className="r">
                  <p><b><span lang={locale}>{tx(["Como brincar:","How to play:","Cómo jugar:"])}</span></b> {b.como}</p>
                  <p><b><span lang={locale}>{tx(["Material:","Materials:","Material:"])}</span></b> {b.mat}</p>
                  <p><b><span lang={locale}>{tx(["Desenvolve:","Develops:","Desarrolla:"])}</span></b> {b.obj}</p>
                </div>
              </details>
            ))}
          </div>
        </div>
      )}

      {/* 11. Materiais para imprimir */}
      {activeTool === 'imprimir' && (
        <div className="widget">
          <h3><span className="icon-label" lang={locale}><PortalIcon name="printer"/>{tx(["Materiais para imprimir", "Printable materials", "Materiales para imprimir"])}</span></h3>
          <p className="sub"><span lang={locale}>{tx(["Toque em baixar para gerar a folha pronta para impressão A4.","Tap download to generate a sheet ready for A4 printing.","Toca descargar para generar una hoja lista para imprimir en A4."])}</span></p>
          <div className="grid">
            {IMPRIMIVEIS.map((item) => (
              <div key={item.id} className="card">
                <span className="ico" style={{ background: 'var(--sky-l)' }}><SectionIcon symbol={item.e}/></span>
                <h3>{item.t}</h3>
                <p>{item.d}</p>
                <div className="btns" style={{ marginTop: 10 }}>
                  <button
                    type="button"
                    className="btn sky sm"
                    onClick={() => baixarImprimivel(item.id, item.t)}
                  >
                    <span lang={locale}><IconText text={tx(["📥 Baixar folha A4","📥 Download A4 sheet","📥 Descargar hoja A4"])}/></span></button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </section>
  );
};
