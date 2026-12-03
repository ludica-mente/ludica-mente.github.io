import { PageGuide } from './PageGuide';
import './public-everyday.css';
import {journeyProgress} from '../utils/journey';
import { IconText, PortalIcon, SectionIcon } from './PortalIcon';
import {controlText} from "../utils/controlLocale";
import { familyText } from '../utils/interfaceText';
import { useText,usePortal } from './PortalPreferences';
import React, { useMemo, useState } from 'react';
import { isGoal, parseStoredArray } from '../utils/localStorage';
import {
  CHECK_ITENS,
  DIREITOS,
  FAQ,
  GLOSSARIO,
  QUIZ,
  SECOES_FAM,
  TRILHAS,
} from '../data/portalData';
import {
  PREVIEW_MESSAGE,
  AgendamentoPublicoStatus,
  RemoteEvento,
  SiteConfigData,
  createAppointmentAtomic,
  lookupAppointmentByCode,
  submitSugestao,
  updatePublicAppointmentByCode,
} from '../services/preview';
import {
  SERVICE_OPTIONS,
  getAvailableSlotsForDate,
  getNextBusinessDays,
} from '../utils/appointmentRules';

interface FamiliaPageProps {
  activeSec: string | null;
  activeItem?: number | null;
  onSelectSec: (secId: string | null) => void;
  config: SiteConfigData | null;
  eventos: RemoteEvento[];
  busySlotIds: string[];
  readIds: string[];
  onOpenRoute: (route: string) => void;
  onOpenAiChat: (initialPrompt?: string) => void;
  onToast: (msg: string) => void;
}

const GOALS_KEY = 'ludicamente.metas';
const CHECK_KEY = 'ludicamente.check';
const NOTES_KEY = 'ludicamente.checknotes';

const MESES = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];

export const FamiliaPage: React.FC<FamiliaPageProps> = ({
  activeSec,
  activeItem,
  onSelectSec,
  config,
  eventos,
  busySlotIds,
  readIds,
  onOpenRoute,
  onOpenAiChat,
  onToast,
}) => {
  const tx=useText();const {locale}=usePortal();
  // Minha jornada state
  const [metas, setMetas] = useState<Array<{ id: string; text: string; done: boolean }>>(() => {
    try {
      const raw = localStorage.getItem(GOALS_KEY);
      return parseStoredArray(raw, isGoal);
    } catch {
      return [];
    }
  });
  const [newMeta, setNewMeta] = useState('');
  const journey=journeyProgress(readIds,metas);
  const [goalSaved,setGoalSaved]=useState(true);

  // Checklist da consulta permanece desativado na prévia; não carregar notas antigas.
  const [checkedItems, setCheckedItems] = useState<Record<number, boolean>>({});
  const [consultNotes, setConsultNotes] = useState('');

  // Glossário
  const [glosQuery, setGlosQuery] = useState('');

  // Quiz para os pais
  const [quizIdx, setQuizIdx] = useState(0);
  const [quizScore, setQuizScore] = useState(0);
  const [quizAnswer, setQuizAnswer] = useState<number | null>(null);
  const [quizFinished, setQuizFinished] = useState(false);

  // Mensagem anônima
  const [sugTipo, setSugTipo] = useState<'Dúvida' | 'Sugestão de tema' | 'Elogio' | 'Outro'>('Dúvida');
  const [sugTexto, setSugTexto] = useState('');
  const [sugSending, setSugSending] = useState(false);

  // Agenda & Agendamento Online
  const nextDays = useMemo(() => getNextBusinessDays(new Date(), 10), []);
  const [agNome, setAgNome] = useState('');
  const [agTel, setAgTel] = useState('');
  const [agIdade, setAgIdade] = useState('');
  const [agServico, setAgServico] = useState<string>(SERVICE_OPTIONS[0]);
  const [agData, setAgData] = useState<string>(nextDays[0] || new Date().toISOString().slice(0, 10));
  const [agHora, setAgHora] = useState<string>('09:00');
  const [agObs, setAgObs] = useState('');
  const [agSubmitting, setAgSubmitting] = useState(false);
  const [agResult, setAgResult] = useState<AgendamentoPublicoStatus | null>(null);

  // Consulta / Remarcação por código
  const [lookupCode, setLookupCode] = useState('');
  const [lookupResult, setLookupResult] = useState<AgendamentoPublicoStatus | null>(null);
  const [lookupLoading, setLookupLoading] = useState(false);
  const [reschedData, setReschedData] = useState(nextDays[1] || nextDays[0] || '');
  const [reschedHora, setReschedHora] = useState('14:00');

  const availableSlots = useMemo(
    () => getAvailableSlotsForDate(agData, busySlotIds),
    [agData, busySlotIds]
  );

  const reschedSlots = useMemo(
    () => getAvailableSlotsForDate(reschedData, busySlotIds),
    [reschedData, busySlotIds]
  );

  const todayIso = new Date().toLocaleDateString('sv-SE');
  const sortedEventos = useMemo(
    () =>
      [...eventos]
        .filter((e) => !e.data || e.data >= todayIso)
        .sort((a, b) => (a.data + (a.hora || '')).localeCompare(b.data + (b.hora || ''))),
    [eventos, todayIso]
  );

  const saveMetas = (next: Array<{ id: string; text: string; done: boolean }>) => {
    setMetas(next);
    try {
      localStorage.setItem(GOALS_KEY, JSON.stringify(next));setGoalSaved(true);
    } catch {
      setGoalSaved(false);
    }
  };

  const handleBookAppointment = async (e: React.FormEvent) => {
    e.preventDefault();
    setAgSubmitting(true);
    try {
      const chosenHora = availableSlots.includes(agHora) ? agHora : availableSlots[0] || agHora;
      const created = await createAppointmentAtomic(
        {
          nomeResponsavel: agNome,
          telefone: agTel,
          idadeCrianca: agIdade,
          servico: agServico,
          data: agData,
          hora: chosenHora,
          observacao: agObs,
        },
        'portal'
      );
      setAgResult(created);
      setLookupResult(created);
      setLookupCode(created.codigo);
      setAgObs('');
      onToast(`✅ Horário reservado! Código ${created.codigo}`);
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Não foi possível concluir o agendamento.');
    } finally {
      setAgSubmitting(false);
    }
  };

  const handleLookup = async (e: React.FormEvent) => {
    e.preventDefault();
    setLookupLoading(true);
    try {
      const found = await lookupAppointmentByCode(lookupCode);
      setLookupResult(found);
      if (!found) {
        onToast('Código não encontrado. Confira se digitou no formato LUD-XXXXXX.');
      }
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Erro ao consultar código.');
    } finally {
      setLookupLoading(false);
    }
  };

  const handleReschedule = async () => {
    if (!lookupResult) return;
    setLookupLoading(true);
    try {
      const chosen = reschedSlots.includes(reschedHora) ? reschedHora : reschedSlots[0] || reschedHora;
      const updated = await updatePublicAppointmentByCode(lookupResult.codigo, {
        data: reschedData,
        hora: chosen,
      });
      setLookupResult(updated);
      onToast(`🗓️ Remarcado para ${updated.data} às ${updated.hora}.`);
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Não foi possível remarcar.');
    } finally {
      setLookupLoading(false);
    }
  };

  const handleCancelAppointment = async () => {
    if (!lookupResult) return;
    setLookupLoading(true);
    try {
      const updated = await updatePublicAppointmentByCode(lookupResult.codigo, {
        status: 'cancelado',
      });
      setLookupResult(updated);
      onToast(`Agendamento ${updated.codigo} cancelado.`);
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Não foi possível cancelar.');
    } finally {
      setLookupLoading(false);
    }
  };

  if (activeSec && ['agenda', 'mensagem', 'checklist', 'contato'].includes(activeSec)) {
    return <section className="page"><button type="button" className="btn sm" onClick={() => onSelectSec(null)}><span lang={locale}>{tx(["← Voltar para Vida em família","← Back to Family life","← Volver a Vida en familia"])}</span></button><div className="widget"><h3><span lang={locale}>{tx(["Recurso em preparação","Resource in preparation","Recurso en preparación"])}</span></h3><p lang={locale}>{controlText(locale,PREVIEW_MESSAGE)}</p><p><span lang={locale}>{tx(["Não informe dados pessoais ou informações de saúde nesta prévia.","Do not enter personal or health information in this preview.","No introduzcas datos personales ni información de salud en esta versión preliminar."])}</span></p></div></section>;
  }

  const pageGroups = [
          {id: "family-support", title: ["Tirar dúvidas e conhecer direitos","Find answers and learn your rights","Resolver dudas y conocer tus derechos"] as const, ids: ["duvidas", "direitos", "glossario"]},
          {id: "family-journey", title: ["Acompanhar o dia a dia da família","Support your family day to day","Acompañar el día a día de tu familia"] as const, ids: ["jornada", "trilhas", "quiz"]},
          {id: "family-services", title: ["Recursos em preparação","Resources in preparation","Recursos en preparación"] as const, ids: ["agenda", "checklist", "mensagem", "contato"]}
        ];
  if (!activeSec) {
    const sections = SECOES_FAM;
    const planned = (id: string) => ['agenda', 'checklist', 'mensagem', 'contato'].includes(id);
    return (
      <section className="page inner-hub family-hub ludi-everyday" lang={locale} aria-label={tx(["Vida em família","Family life","Vida en familia"])}>
        <div className="banner ludi-everyday-banner">
          <div className="big"><PortalIcon name="heart"/></div>
          <div>
            <h1>{tx(["Vida em família","Family life","Vida en familia"])}</h1>
            <p>{tx(["Encontre orientações, conheça seus direitos ou organize os próximos passos da família.","Find guidance, learn about your rights or plan your family's next steps.","Encuentra orientación, conoce tus derechos u organiza los próximos pasos de tu familia."])}</p>
          </div>
        </div>
        <PageGuide steps={pageGroups.map(group => ({id:group.id,label:group.title}))}/>
        {pageGroups.map(group => (
          <section key={group.id} className="inner-panel" aria-labelledby={group.id}>
            <h2 id={group.id} className="page-guide-target" tabIndex={-1}>{tx(group.title)}</h2>
            <div className="fgrade ludi-everyday-grid">
              {group.ids.map(id => {
                const item = sections.find(entry => entry.id === id);
                if (!item) return null;
                const copy = familyText[item.id];
                return (
                  <button key={item.id} type="button" className="fcard ludi-everyday-card"
                    onClick={() => onSelectSec(item.id)}>
                    <span className="ico"><SectionIcon symbol={item.e}/></span>
                    <h3>{tx(copy.title)}</h3>
                    <p>{planned(item.id)
                      ? tx(["Ainda não disponível nesta prévia.","Not yet available in this preview.","Todavía no está disponible en esta versión preliminar."])
                      : tx(copy.description)}</p>
                  </button>
                );
              })}
            </div>
          </section>
        ))}
      </section>
    );
  }

  const currentMeta = SECOES_FAM.find((s) => s.id === activeSec);

  return (
    <section className="page" aria-label={currentMeta?tx(familyText[currentMeta.id].title):tx(['Para a família','For families','Para la familia'])}>
      <div className="voltar-bar">
        <button type="button" className="btn sm" onClick={() => onSelectSec(null)}>
          <span lang={locale}>{tx(["← Voltar para Vida em família","← Back to Family life","← Volver a Vida en familia"])}</span></button>
        {currentMeta ? (
          <span className="tag" style={{ background: `var(--${currentMeta.cor}-l)`, color: 'var(--ink)' }}>
            <SectionIcon symbol={currentMeta.e}/> <span lang={locale}>{tx(familyText[currentMeta.id].title)}</span>
          </span>
        ) : null}
      </div>

      {/* 1. Minha jornada */}
      {activeSec === 'jornada' && (
        <div className="widget">
          <h3><span className="icon-label" lang={locale}><PortalIcon name="spark"/>{tx(["Minha jornada", "My journey", "Mi recorrido"])}</span></h3>
          <p className="sub"><span lang={locale}>{tx(["Acompanhe leituras concluídas e metas práticas da sua família (salvas só no seu aparelho).","Track your family’s completed readings and practical goals (stored only on your device).","Sigue las lecturas completadas y metas prácticas de tu familia (guardadas solo en tu dispositivo)."])}</span></p>

          <div className="selos" style={{ marginBottom: 16 }}>
            <span><PortalIcon name="star"/> {journey.readings} <span lang={locale}>{tx(["artigos lidos","articles read","artículos leídos"])}</span></span>
            <span><PortalIcon name="compass"/> {journey.completed} <span lang={locale}>{tx(["metas concluídas","goals completed","metas completadas"])}</span></span>
          </div>

          <div className="journey-progress"><h4>{tx(['Estrelas da família','Family stars','Estrellas de la familia'])}: {journey.stars}</h4><p>{tx(['Uma estrela por leitura e meta concluída. Não é uma avaliação clínica.','One star for each completed reading and goal. Not a clinical assessment.','Una estrella por lectura y meta completada. No es una evaluación clínica.'])}</p><progress max={100} value={journey.percent} aria-label={tx(['Progresso das metas','Goal progress','Progreso de las metas'])}/><p>{journey.completed}/{journey.total} · {journey.percent}%</p>{!goalSaved&&<p role="status">{tx(['Não foi possível salvar neste dispositivo.','Unable to save on this device.','No se pudo guardar en este dispositivo.'])}</p>}</div>
          <p>{tx(['Use metas gerais, sem nomes ou dados de saúde.','Use general goals, without names or health data.','Usa metas generales, sin nombres ni datos de salud.'])}</p>
          <form
            className="form"
            onSubmit={(e) => {
              e.preventDefault();
              if (!newMeta.trim()||metas.length>=100) return;
              saveMetas([...metas, { id: `m-${crypto.randomUUID()}`, text: newMeta.trim().slice(0,160), done: false }]);
              setNewMeta('');
            }}
          >
            <div style={{ display: 'flex', gap: 8 }}>
              <input
                type="text"
                value={newMeta} maxLength={160}
                onChange={(e) => setNewMeta(e.target.value)}
                aria-label={tx(["Nova meta","New goal","Nueva meta"])} placeholder={tx(["Ex.: Testar o timer visual antes de desligar a TV...","E.g. Try the visual timer before turning off the TV...","Ej.: Probar el temporizador visual antes de apagar la TV..."])}
              />
              <button type="submit" className="btn pink sm" disabled={!newMeta.trim()||metas.length>=100}>
                <span lang={locale}>{tx(["+ Meta","+ Goal","+ Meta"])}</span></button>
            </div>
          </form>

          <div style={{ display: 'grid', gap: 8, marginTop: 14 }}>
            {metas.length === 0 ? (
              <div className="vazio"><span lang={locale}>{tx(["Nenhuma meta pessoal criada ainda.","No personal goals yet.","Aún no hay metas personales."])}</span></div>
            ) : (
              metas.map((m) => (
                <div
                  key={m.id}
                  className="card"
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    background: m.done ? 'var(--mint-l)' : 'var(--card)',
                  }}
                >
                  <label style={{ display: 'flex', gap: 10, alignItems: 'center', fontWeight: 700, cursor: 'pointer' }}>
                    <input
                      type="checkbox"
                      checked={m.done}
                      onChange={() =>
                        saveMetas(metas.map((x) => (x.id === m.id ? { ...x, done: !x.done } : x)))
                      }
                    />
                    <span style={{ textDecoration: m.done ? 'line-through' : 'none' }}>{m.text}</span>
                  </label>
                  <button
                    type="button"
                    className="btn ghost sm"
                    aria-label={`${controlText(locale,"Remover meta")}: ${m.text}`} onClick={() => saveMetas(metas.filter((x) => x.id !== m.id))}
                  >
                    ✕
                  </button>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* 2. Trilhas de aprendizado */}
      {activeSec === 'trilhas' && (
        <div className="grid">
          {TRILHAS.map((tr) => {
            const doneCount = tr.passos.filter(
              ([kind, targetId]) => kind === 'artigo' && readIds.includes(targetId)
            ).length;
            return (
              <div key={tr.id} className="widget">
                <span className="tag" style={{ background: `var(--${tr.cor}-l)` }}>
                  <SectionIcon symbol={tr.e}/> <span lang={locale}>{tx(["Trilha guiada","Guided path","Ruta guiada"])}</span></span>
                <h3 style={{ marginTop: 8 }}>{tr.nome}</h3>
                <p className="sub">{tr.desc}</p>
                <div style={{ display: 'grid', gap: 8 }}>
                  {tr.passos.map(([kind, targetId, label], i) => {
                    const isRead = kind === 'artigo' && readIds.includes(targetId);
                    return (
                      <button
                        key={i}
                        type="button"
                        className="atalho"
                        style={{ background: isRead ? 'var(--mint-l)' : 'var(--bg)' }}
                        onClick={() => {
                          if (kind === 'artigo') onOpenRoute(`artigo:${targetId}`);
                          else if (kind === 'hist') onOpenRoute('crianca:historias');
                          else if (kind === 'tab') onSelectSec(targetId);
                        }}
                      >
                        <span>{isRead ? <PortalIcon name="check"/> : `${i + 1}.`}</span>
                        <span>{label}</span>
                      </button>
                    );
                  })}
                </div>
                <p className="nota" style={{ marginBottom: 0 }}>
                  <span lang={locale}>{tx(["Progresso nesta trilha:","Progress on this path:","Progreso en esta ruta:"])}</span>{doneCount} <span lang={locale}>{tx(["de","of","de"])}</span>{tr.passos.length} <span lang={locale}>{tx(["passos","steps","pasos"])}</span></p>
              </div>
            );
          })}
        </div>
      )}

      {/* 3. Direitos */}
      {activeSec === 'direitos' && (
        <div className="grid">
          {DIREITOS.map((d) => (
            <div key={d.id} className="widget">
              <div style={{ fontSize: '2rem' }}><SectionIcon symbol={d.e}/></div>
              <h3>{d.titulo}</h3>
              <span className="tag" style={{ background: 'var(--sky-l)', marginBottom: 8 }}>
                {d.lei}
              </span>
              <p><b><span lang={locale}>{tx(["O que garante:","What it guarantees:","Qué garantiza:"])}</span></b> {d.oque}</p>
              <p><b><span lang={locale}>{tx(["Quem tem direito:","Who is eligible:","Quién tiene derecho:"])}</span></b> {d.quem}</p>
              <p><b><span lang={locale}>{tx(["Onde buscar:","Where to seek help:","Dónde buscar ayuda:"])}</span></b> {d.onde}</p>
              <div className="btns">
                {d.links.map(([label, url]) => (
                  <a
                    key={url}
                    href={url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn sky sm"
                  >
                    {label} ↗
                  </a>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* 4. Agenda & Agendamentos */}
      {activeSec === 'agenda' && (
        <div style={{ display: 'grid', gap: 18 }}>
          <div className="two">
            <div className="widget">
              <h3><PortalIcon name="calendar"/> Agendar atendimento</h3>
              <p className="sub">
                Reserve um horário diretamente no portal ou converse com o{' '}
                <button
                  type="button"
                  onClick={() => onOpenAiChat('Quero agendar um horário!')}
                  style={{ background: 'none', border: 'none', padding: 0, textDecoration: 'underline', fontWeight: 800, color: 'var(--coral-text)' }}
                >
                  Ludi IA pelo chatbot
                </button>.
              </p>

              <form className="form" onSubmit={handleBookAppointment}>
                <label>
                  Nome da mãe ou responsável *
                  <input
                    type="text"
                    required
                    value={agNome}
                    onChange={(e) => setAgNome(e.target.value)}
                    placeholder="Ex.: Maria Oliveira"
                  />
                </label>

                <div className="lin">
                  <label>
                    Telefone / WhatsApp *
                    <input
                      type="tel"
                      required
                      value={agTel}
                      onChange={(e) => setAgTel(e.target.value)}
                      placeholder="(91) 99999-9999"
                    />
                  </label>
                  <label>
                    Idade da criança
                    <input
                      type="text"
                      value={agIdade}
                      onChange={(e) => setAgIdade(e.target.value)}
                      placeholder="Ex.: 5 anos"
                    />
                  </label>
                </div>

                <label>
                  Tipo de atendimento *
                  <select value={agServico} onChange={(e) => setAgServico(e.target.value)}>
                    {SERVICE_OPTIONS.map((opt) => (
                      <option key={opt} value={opt}>
                        {opt}
                      </option>
                    ))}
                  </select>
                </label>

                <div className="lin">
                  <label>
                    Data *
                    <input
                      type="date"
                      required
                      min={todayIso}
                      value={agData}
                      onChange={(e) => setAgData(e.target.value)}
                    />
                  </label>
                  <label>
                    Horário disponível *
                    <select
                      value={availableSlots.includes(agHora) ? agHora : availableSlots[0] || ''}
                      onChange={(e) => setAgHora(e.target.value)}
                      disabled={availableSlots.length === 0}
                    >
                      {availableSlots.length === 0 ? (
                        <option value="">Sem horários livres neste dia</option>
                      ) : (
                        availableSlots.map((slot) => (
                          <option key={slot} value={slot}>
                            {slot}
                          </option>
                        ))
                      )}
                    </select>
                  </label>
                </div>

                <label>
                  Observação breve (opcional)
                  <textarea
                    rows={2}
                    value={agObs}
                    onChange={(e) => setAgObs(e.target.value)}
                    placeholder="Conte brevemente o motivo do atendimento..."
                  />
                </label>

                <button
                  type="submit"
                  className="btn coral"
                  disabled={agSubmitting || availableSlots.length === 0}
                >
                  <IconText text={agSubmitting ? 'Reservando...' : '✅ Confirmar solicitação de agendamento'}/>
                </button>
              </form>

              {agResult ? (
                <div className="dica" style={{ background: 'var(--mint-l)', marginBottom: 0 }}>
                  <PortalIcon name="check"/> Agendamento registrado! Guarde seu código: <b>{agResult.codigo}</b>
                  <br />
                  <small>
                    {agResult.servico} · {agResult.data} às {agResult.hora} · Status: {agResult.status}
                  </small>
                </div>
              ) : null}
            </div>

            <div className="widget">
              <h3><PortalIcon name="search"/> Consultar, remarcar ou cancelar</h3>
              <p className="sub">Informe o código LUD-XXXXXX recebido ao agendar.</p>
              <form className="form" onSubmit={handleLookup}>
                <div style={{ display: 'flex', gap: 8 }}>
                  <input
                    type="text"
                    value={lookupCode}
                    onChange={(e) => setLookupCode(e.target.value.toUpperCase())}
                    placeholder="Ex.: LUD-AB12CD"
                  />
                  <button type="submit" className="btn sky sm" disabled={lookupLoading}>
                    Buscar
                  </button>
                </div>
              </form>

              {lookupResult ? (
                <div style={{ background: 'var(--bg)', borderRadius: 18, padding: 14, marginTop: 14 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <b>Código: {lookupResult.codigo}</b>
                    <span className="tag" style={{ background: 'var(--card)' }}>
                      {lookupResult.status.toUpperCase()}
                    </span>
                  </div>
                  <p style={{ margin: '6px 0' }}>
                    <b>Serviço:</b> {lookupResult.servico}
                    <br />
                    <b>Quando:</b> {lookupResult.data} às {lookupResult.hora}
                  </p>

                  {lookupResult.status !== 'cancelado' && lookupResult.status !== 'concluido' ? (
                    <div style={{ marginTop: 10, display: 'grid', gap: 8 }}>
                      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                        <input
                          type="date"
                          min={todayIso}
                          value={reschedData}
                          onChange={(e) => setReschedData(e.target.value)}
                        />
                        <select
                          value={reschedSlots.includes(reschedHora) ? reschedHora : reschedSlots[0] || ''}
                          onChange={(e) => setReschedHora(e.target.value)}
                        >
                          {reschedSlots.map((s) => (
                            <option key={s} value={s}>
                              {s}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div className="btns" style={{ marginTop: 4 }}>
                        <button
                          type="button"
                          className="btn mint sm"
                          disabled={lookupLoading || reschedSlots.length === 0}
                          onClick={handleReschedule}
                        >
                          Remarcar
                        </button>
                        <button
                          type="button"
                          className="btn ghost sm"
                          disabled={lookupLoading}
                          onClick={handleCancelAppointment}
                        >
                          Cancelar horário
                        </button>
                      </div>
                    </div>
                  ) : null}
                </div>
              ) : null}
            </div>
          </div>

          <div className="widget">
            <h3><PortalIcon name="calendar"/> Próximos grupos e eventos do portal</h3>
            {sortedEventos.length === 0 ? (
              <div className="vazio" style={{ marginTop: 10 }}>
                Nenhum encontro coletivo publicado no momento. Você pode solicitar atendimento individual acima.
              </div>
            ) : (
              <div style={{ display: 'grid', gap: 10, marginTop: 12 }}>
                {sortedEventos.map((ev) => {
                  const [, m, d] = (ev.data || '').split('-');
                  return (
                    <div key={ev.id} className="evento">
                      <div className="dt">
                        <b>{d ? Number(d) : '•'}</b>
                        <small>{m ? MESES[Number(m) - 1] : ''}</small>
                      </div>
                      <div>
                        <h3>{ev.titulo}</h3>
                        {ev.hora ? <p><PortalIcon name="clock"/> {ev.hora}</p> : null}
                        {ev.local ? <p><PortalIcon name="pin"/> {ev.local}</p> : null}
                        {ev.descricao ? <p>{ev.descricao}</p> : null}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {/* 5. Checklist da consulta */}
      {activeSec === 'checklist' && (
        <div className="widget">
          <h3><PortalIcon name="list"/> Checklist da consulta</h3>
          <p className="sub">Marque o que já separou e anote suas perguntas antes da consulta.</p>
          <div style={{ display: 'grid', gap: 8 }}>
            {CHECK_ITENS.map((item, idx) => (
              <label
                key={idx}
                className="card"
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: 10,
                  background: checkedItems[idx] ? 'var(--mint-l)' : 'var(--bg)',
                  cursor: 'pointer',
                }}
              >
                <input
                  type="checkbox"
                  checked={!!checkedItems[idx]}
                  onChange={() => {
                    const next = { ...checkedItems, [idx]: !checkedItems[idx] };
                    setCheckedItems(next);
                    localStorage.setItem(CHECK_KEY, JSON.stringify(next));
                  }}
                />
                <span style={{ fontWeight: 700 }}>{item}</span>
              </label>
            ))}
          </div>
          <label style={{ display: 'grid', gap: 6, marginTop: 14, fontWeight: 800 }}>
            Minhas perguntas para a equipe:
            <textarea
              rows={4}
              value={consultNotes}
              onChange={(e) => {
                setConsultNotes(e.target.value);
                localStorage.setItem(NOTES_KEY, e.target.value);
              }}
              placeholder="Escreva aqui observações sobre sono, escola, crises ou alimentação..."
            />
          </label>
        </div>
      )}

      {/* 6. Dúvidas frequentes */}
      {activeSec === 'duvidas' && (
        <div className="widget">
          <h3><span lang={locale}><IconText text={tx(["💬 Dúvidas frequentes","💬 Frequently asked questions","💬 Preguntas frecuentes"])}/></span></h3>
          <p className="sub"><span lang={locale}>{tx(["Respostas diretas para as perguntas mais comuns das famílias.","Direct answers to common family questions.","Respuestas directas a las preguntas más comunes de las familias."])}</span></p>
          {FAQ.map(([q, r], idx) => (
            <details key={idx} className="faq" open={activeItem === idx ? true : undefined}>
              <summary>{q}</summary>
              <div className="r">{r}</div>
            </details>
          ))}
        </div>
      )}

      {/* 7. Glossário */}
      {activeSec === 'glossario' && (
        <div className="widget">
          <h3><span lang={locale}><IconText text={tx(["📘 Glossário","📘 Glossary","📘 Glosario"])}/></span></h3>
          <p className="sub"><span lang={locale}>{tx(["Termos técnicos explicados em linguagem simples.","Technical terms explained in plain language.","Términos técnicos explicados en lenguaje sencillo."])}</span></p>
          {activeItem != null && GLOSSARIO[activeItem] && <div className="card"><h3>{GLOSSARIO[activeItem][0]}</h3><p>{GLOSSARIO[activeItem][1]}</p></div>}
          <input
            type="search"
            value={glosQuery}
            onChange={(e) => setGlosQuery(e.target.value)}
            aria-label={tx(["Filtrar glossário","Filter glossary","Filtrar glosario"])} placeholder={tx(["Filtrar palavra (ex.: ABA, PEI, ecolalia, meltdown...)","Filter Portuguese terms (e.g. ABA, PEI, ecolalia, meltdown...)","Filtrar términos en portugués (ej.: ABA, PEI, ecolalia, meltdown...)"])}
            style={{ marginBottom: 14 }}
          />
          <div className="grid">
            {GLOSSARIO.filter(
              ([t, d]) =>
                !glosQuery.trim() ||
                t.toLowerCase().includes(glosQuery.toLowerCase()) ||
                d.toLowerCase().includes(glosQuery.toLowerCase())
            ).map(([term, desc]) => (
              <div key={term} className="card">
                <h3>{term}</h3>
                <p>{desc}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 8. Quiz para os pais */}
      {activeSec === 'quiz' && (
        <div className="widget">
          <h3><span lang={locale}><IconText text={tx(["🧠 Quiz para os pais","🧠 Parent quiz","🧠 Cuestionario para familias"])}/></span></h3>
          {quizFinished ? (
            <div style={{ textAlign: 'center', padding: 18 }}>
              <h2><span lang={locale}><IconText text={tx(["🎉 Você acertou","🎉 You got","🎉 Acertaste"])}/></span>{quizScore} <span lang={locale}>{tx(["de","of","de"])}</span>{QUIZ.length}!</h2>
              <p className="sub"><span lang={locale}>{tx(["Cada situação cotidiana é uma chance de aprender com afeto e segurança.","Every everyday situation is a chance to learn with care and safety.","Cada situación cotidiana es una oportunidad para aprender con afecto y seguridad."])}</span></p>
              <button
                type="button"
                className="btn lav"
                onClick={() => {
                  setQuizIdx(0);
                  setQuizScore(0);
                  setQuizAnswer(null);
                  setQuizFinished(false);
                }}
              >
                <span lang={locale}>{tx(["↺ Refazer quiz","↺ Try quiz again","↺ Repetir cuestionario"])}</span></button>
            </div>
          ) : (
            (() => {
              const q = QUIZ[quizIdx];
              return (
                <div>
                  <span className="tag" style={{ background: 'var(--lav-l)' }}>
                    <span lang={locale}>{tx(["Pergunta","Question","Pregunta"])}</span>{quizIdx + 1} <span lang={locale}>{tx(["de","of","de"])}</span>{QUIZ.length}
                  </span>
                  <h3 style={{ marginTop: 10 }}>{q.q}</h3>
                  <div style={{ display: 'grid', gap: 10, marginTop: 14 }}>
                    {q.ops.map((op, i) => {
                      const picked = quizAnswer === i;
                      const isRight = i === q.c;
                      return (
                        <button
                          key={i}
                          type="button"
                          className="card"
                          disabled={quizAnswer !== null}
                          style={{
                            background:
                              quizAnswer === null
                                ? 'var(--bg)'
                                : isRight
                                  ? 'var(--mint-l)'
                                  : picked
                                    ? 'var(--coral-l)'
                                    : 'var(--card)',
                            borderColor: picked ? 'var(--ink)' : 'transparent',
                          }}
                          onClick={() => {
                            setQuizAnswer(i);
                            if (i === q.c) setQuizScore((s) => s + 1);
                          }}
                        >
                          <b>{op}</b>
                        </button>
                      );
                    })}
                  </div>

                  {quizAnswer !== null ? (
                    <div className="dica">
                      <p style={{ margin: '0 0 8px' }}>{q.exp}</p>
                      <div className="btns" style={{ marginTop: 8 }}>
                        <button
                          type="button"
                          className="btn ghost sm"
                          onClick={() => onOpenRoute(`artigo:${q.ref}`)}
                        >
                          <span className="icon-label" lang={locale}><PortalIcon name="book"/>{tx(["Ler artigo:", "Read article:", "Leer artículo:"])}</span>{q.rt}
                        </button>
                        <button
                          type="button"
                          className="btn lav sm"
                          onClick={() => {
                            if (quizIdx + 1 >= QUIZ.length) {
                              setQuizFinished(true);
                            } else {
                              setQuizIdx((x) => x + 1);
                              setQuizAnswer(null);
                            }
                          }}
                        >
                          <span lang={locale}>{controlText(locale,quizIdx + 1 >= QUIZ.length ? 'Ver resultado' : 'Próxima pergunta →')}</span>
                        </button>
                      </div>
                    </div>
                  ) : null}
                </div>
              );
            })()
          )}
        </div>
      )}

      {/* 9. Mande sua dúvida ou sugestão */}
      {activeSec === 'mensagem' && (
        <div className="widget">
          <h3><PortalIcon name="chat"/> Mande sua dúvida ou sugestão</h3>
          <p className="sub">Mensagem anônima para a equipe preparar novos artigos ou responder nos grupos.</p>
          <form
            className="form"
            onSubmit={async (e) => {
              e.preventDefault();
              setSugSending(true);
              try {
                await submitSugestao(sugTipo, sugTexto);
                setSugTexto('');
                onToast('💌 Mensagem enviada! Muito obrigada por compartilhar.');
              } catch (err) {
                onToast(err instanceof Error ? err.message : 'Erro ao enviar.');
              } finally {
                setSugSending(false);
              }
            }}
          >
            <label>
              Tipo de mensagem
              <select
                value={sugTipo}
                onChange={(e) => setSugTipo(e.target.value as typeof sugTipo)}
              >
                <option value="Dúvida">Dúvida</option>
                <option value="Sugestão de tema">Sugestão de tema</option>
                <option value="Elogio">Elogio</option>
                <option value="Outro">Outro</option>
              </select>
            </label>
            <label>
              Sua mensagem (sem dados pessoais ou nome completo)
              <textarea
                rows={4}
                required
                value={sugTexto}
                onChange={(e) => setSugTexto(e.target.value)}
                placeholder="Escreva sua dúvida ou tema que gostaria de ver por aqui..."
              />
            </label>
            <button type="submit" className="btn pink" disabled={sugSending}>
              <IconText text={sugSending ? 'Enviando...' : '📨 Enviar mensagem anônima'}/>
            </button>
          </form>
        </div>
      )}

      {/* 10. Contato */}
      {activeSec === 'contato' && (
        <div className="widget">
          <h3 className="icon-label"><PortalIcon name="pin"/> Contato e locais de atendimento</h3>
          <p className="sub">Informações atualizadas pela equipe do portal.</p>
          <ul className="lista-ic">
            <li>
              <span className="i" style={{ background: 'var(--coral-l)' }}><PortalIcon name="pin"/></span>
              <span>
                <b>Onde atendemos</b>
                <br />
                {config?.local || 'Sala Multissensorial · Centro de Convivência Infantil · Nova Bandeirantes/MT'}
              </span>
            </li>
            <li>
              <span className="i" style={{ background: 'var(--sun-l)' }}><PortalIcon name="clock"/></span>
              <span>
                <b>Horários</b>
                <br />
                {config?.horario || 'Segunda a sexta, 07:00 às 17:00 (confirmar disponibilidade)'}
              </span>
            </li>
            {config?.whatsapp ? (
              <li>
                <span className="i" style={{ background: 'var(--mint-l)' }}><PortalIcon name="chat"/></span>
                <span>
                  <b>WhatsApp</b>
                  <br />
                  {config.whatsapp}
                </span>
              </li>
            ) : null}
            {config?.instagram ? (
              <li>
                <span className="i" style={{ background: 'var(--pink-l)' }}><PortalIcon name="device"/></span>
                <span>
                  <b>Instagram</b>
                  <br />
                  {config.instagram}
                </span>
              </li>
            ) : null}
          </ul>
          <div className="btns" style={{ marginTop: 16 }}>
            <button type="button" className="btn coral sm" onClick={() => onSelectSec('agenda')}>
              Agendar horário online
            </button>
            <button
              type="button"
              className="btn lav sm"
              onClick={() => onOpenAiChat('Quero agendar um horário de orientação parental.')}
            >
              Falar com Ludi IA
            </button>
          </div>
        </div>
      )}
    </section>
  );
};
