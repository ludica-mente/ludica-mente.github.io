import {IconText,SectionIcon,PortalIcon} from '../PortalIcon';
import {controlText,ageText} from "../../utils/controlLocale";
import {useText,usePortal} from '../PortalPreferences';
import React, { useState } from 'react';
import {
  AMBIENTE_ESCOLAR_GUIA,
  CONTROLE_PARENTAL_FAIXAS,
  FUNCIONAMENTO_EXECUTIVO_DICAS,
  PortalPageId,
} from '../../data/pagesData';
import { DIREITOS, MARCOS } from '../../data/portalData';

interface ThematicPagesProps {
  pageId: PortalPageId;
  onOpenRoute: (route: string) => void;
  onOpenAiChat: (prompt?: string) => void;
  onToast: (msg: string) => void;
  onRecordInteraction: (pageId: PortalPageId) => void;
}

export const ThematicPages: React.FC<ThematicPagesProps> = ({
  pageId,
  onOpenRoute,
  onOpenAiChat,
  onToast,
  onRecordInteraction,
}) => {
  const tx=useText();const {locale}=usePortal();
  const [selectedMarcoId, setSelectedMarcoId] = useState(MARCOS[2]?.id || '2a');
  const [criseFase, setCriseFase] = useState<'antes' | 'durante' | 'depois'>('durante');
  const [tdahChecks, setTdahChecks] = useState<Record<number, boolean>>({});
  const [escolaChecks, setEscolaChecks] = useState<Record<number, boolean>>({});

  if (pageId === 'desenvolvimento-infantil') {
    const activeMarco = MARCOS.find((m) => m.id === selectedMarcoId) || MARCOS[0];
    return (
      <div style={{ display: 'grid', gap: 16 }}>
        <div className="widget">
          <h3><span lang={locale}>{tx(["Selecione a idade da criança (Revisão CDC)","Select the child's age (CDC revision)","Selecciona la edad del niño (revisión de los CDC)"])}</span></h3>
          <p className="sub">
            Critérios baseados no que 75% ou mais das crianças já realizam em cada etapa, facilitando a observação precoce sem esperar para ver.
          </p>
          <div className="chips">
            {MARCOS.map((m) => (
              <button
                key={m.id}
                type="button"
                className="chip"
                aria-pressed={activeMarco.id === m.id}
                onClick={() => {
                  setSelectedMarcoId(m.id);
                  onRecordInteraction('desenvolvimento-infantil');
                }}
              >
                <SectionIcon symbol={m.e}/> <span lang={locale}>{ageText(locale,m.nome)}</span>
              </button>
            ))}
          </div>
        </div>

        <div className="two">
          <div className="idade-card">
            <h3>
              <span><SectionIcon symbol={activeMarco.e}/></span>
              <span><span lang={locale}>{tx(["O que costuma aparecer em","What typically emerges by","Lo que suele aparecer a los"])}</span><span lang={locale}>{ageText(locale,activeMarco.nome)}</span></span>
            </h3>
            {(Object.entries(activeMarco.itens) as Array<[string, string[]]>).map(([grupo, lista]) => (
              <div key={grupo}>
                <h3><span lang={locale}>{controlText(locale,grupo)}</span></h3>
                <ul>
                  {lista.map((item: string, idx: number) => (
                    <li key={idx}>{item}</li>
                  ))}
                </ul>
              </div>
            ))}
          </div>

          <div style={{ display: 'grid', gap: 14, alignContent: 'start' }}>
            <div className="idade-card alerta">
              <h3><span lang={locale}><IconText text={tx(["⚠️ Sinais que merecem conversa com a equipe","⚠️ Signs to discuss with the team","⚠️ Señales que conviene comentar con el equipo"])}/></span></h3>
              <ul>
                {activeMarco.alerta.map((al, idx) => (
                  <li key={idx}>{al}</li>
                ))}
              </ul>
              <p className="nota">
                Sinais isolados não fecham diagnóstico, mas observar cedo permite iniciar apoio no melhor momento do desenvolvimento.
              </p>
            </div>

            <div className="widget" style={{ background: 'var(--mint-l)' }}>
              <h3><span lang={locale}><IconText text={tx(["📄 Aprofundar e agir","📄 Learn more and take action","📄 Profundizar y actuar"])}/></span></h3>
              <p className="sub" style={{ color: 'var(--ink)' }}>
                Consulte o estudo completo sobre marcos do desenvolvimento ou use as brincadeiras para estimular em casa.
              </p>
              <div className="btns">
                <button
                  type="button"
                  className="btn mint sm"
                  onClick={() => onOpenRoute('estudo:est-cdc-marcos')}
                >
                  <span lang={locale}><IconText text={tx(["📄 Estudo CDC completo","📄 Full CDC study","📄 Estudio completo de los CDC"])}/></span></button>
                <button
                  type="button"
                  className="btn light sm"
                  onClick={() => onOpenRoute('artigo:aprender')}
                >
                  <span lang={locale}><IconText text={tx(["🍎 Aprender brincando","🍎 Learn through play","🍎 Aprender jugando"])}/></span></button>
                <button
                  type="button"
                  className="btn ghost sm"
                  disabled onClick={() =>
                    onOpenAiChat(
                      `Quais estímulos diários ajudam uma criança de $<span lang={locale}>{ageText(locale,activeMarco.nome)}</span> no desenvolvimento?`
                    )
                  }
                >
                  <span lang={locale}><IconText text={tx(["🤖 IA em preparação","🤖 AI in preparation","🤖 IA en preparación"])}/></span></button>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (pageId === 'autismo') {
    return (
      <div style={{ display: 'grid', gap: 16 }}>
        <div className="two">
          <div className="widget">
            <h3><span lang={locale}><IconText text={tx(["🧩 Compreendendo o Espectro (TEA)","🧩 Understanding the spectrum (ASD)","🧩 Comprender el espectro (TEA)"])}/></span></h3>
            <p className="sub">
              Cada pessoa autista possui um perfil único de comunicação, interesses e processamento sensorial. O foco do apoio é autonomia, respeito e redução de sobrecargas.
            </p>
            <div className="btns">
              <button type="button" className="btn lav sm" onClick={() => onOpenRoute('artigo:tea')}>
                <span lang={locale}><IconText text={tx(["📖 Ler: Autismo e espectro","📖 Read: Autism and the spectrum","📖 Leer: Autismo y espectro"])}/></span></button>
              <button
                type="button"
                className="btn sky sm"
                onClick={() => onOpenRoute('artigo:diagnostico')}
              >
                <span lang={locale}><IconText text={tx(["🧭 Recebi o diagnóstico","🧭 I received the diagnosis","🧭 Recibí el diagnóstico"])}/></span></button>
              <button
                type="button"
                className="btn mint sm"
                onClick={() => onOpenRoute('artigo:sensorial')}
              >
                <span lang={locale}><IconText text={tx(["🎧 Mundo intenso (sensorial)","🎧 An intense sensory world","🎧 Un mundo sensorial intenso"])}/></span></button>
            </div>
          </div>

          <div className="widget" style={{ background: 'var(--lav-l)' }}>
            <h3><span lang={locale}><IconText text={tx(["🗣️ Comunicação Alternativa (CAA) não atrasa a fala","🗣️ AAC does not delay speech","🗣️ La CAA no retrasa el habla"])}/></span></h3>
            <p className="sub" style={{ color: 'var(--ink)' }}>
              Revisões científicas (ASHA) confirmam: usar pranchas com figuras diminui a frustração e estimula novas vocalizações quando acompanhado da fala do adulto.
            </p>
            <div className="btns">
              <button
                type="button"
                className="btn lav sm"
                onClick={() => onOpenRoute('crianca:prancha')}
              >
                <span lang={locale}><IconText text={tx(["🗣️ Abrir Prancha que fala","🗣️ Open the speaking board","🗣️ Abrir el tablero que habla"])}/></span></button>
              <button
                type="button"
                className="btn light sm"
                onClick={() => onOpenRoute('estudo:est-caa-fala')}
              >
                <span lang={locale}><IconText text={tx(["📄 Ver estudo técnico (CAA)","📄 View technical study (AAC)","📄 Ver estudio técnico (CAA)"])}/></span></button>
              <button
                type="button"
                className="btn light sm"
                onClick={() => onOpenRoute('estudo:est-aba-naturalistica')}
              >
                <span lang={locale}><IconText text={tx(["📄 ABA Naturalística","📄 Naturalistic ABA","📄 ABA naturalista"])}/></span></button>
            </div>
          </div>
        </div>

        <div className="widget">
          <h3><span lang={locale}><IconText text={tx(["🧰 Recursos práticos para usar hoje em casa","🧰 Practical resources to use at home today","🧰 Recursos prácticos para usar hoy en casa"])}/></span></h3>
          <div className="grid" style={{ marginTop: 12 }}>
            <button type="button" className="card" onClick={() => onOpenRoute('crianca:rotina')}>
              <span className="ico" style={{ background: 'var(--sun-l)' }}><PortalIcon name="calendar"/></span>
              <h3><span lang={locale}>{tx(["Rotina visual","Visual routine","Rutina visual"])}</span></h3>
              <p>Antecipe as etapas do dia com figuras e diminua a ansiedade nas transições.</p>
            </button>
            <button type="button" className="card" onClick={() => onOpenRoute('crianca:historias')}>
              <span className="ico" style={{ background: 'var(--coral-l)' }}><PortalIcon name="book"/></span>
              <h3><span lang={locale}>{tx(["Histórias sociais","Social stories","Historias sociales"])}</span></h3>
              <p>Prepare a criança antes de médico, dentista, corte de cabelo ou escola.</p>
            </button>
            <button type="button" className="card" onClick={() => onOpenRoute('pagina:inclusao')}>
              <span className="ico" style={{ background: 'var(--sky-l)' }}><PortalIcon name="document"/></span>
              <h3><span lang={locale}>{tx(["CIPTEA e Lei 12.764/12","CIPTEA and Brazilian Law 12.764/12","CIPTEA y Ley brasileña 12.764/12"])}</span></h3>
              <p>Conheça os documentos, atendimento prioritário e direitos escolares.</p>
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (pageId === 'tdah') {
    const itensChecklist = [
      'Escolher horário e mesa fixa sem TV ou brinquedos no campo visual',
      'Dar 1 instrução curta por vez olhando nos olhos da criança',
      'Usar o Timer Visual em blocos de 10 a 20 min com pausa de movimento',
      'Começar a tarefa pelo item mais fácil para ganhar ritmo',
      'Elogiar o esforço específico logo após concluir cada bloco',
    ];
    const doneCount = Object.values(tdahChecks).filter(Boolean).length;

    return (
      <div style={{ display: 'grid', gap: 16 }}>
        <div className="grid">
          {FUNCIONAMENTO_EXECUTIVO_DICAS.map((d) => (
            <div key={d.titulo} className="widget">
              <div style={{ fontSize: '2rem', marginBottom: 6 }}><SectionIcon symbol={d.e}/></div>
              <h3>{d.titulo}</h3>
              <p style={{ margin: '6px 0 0', color: 'var(--muted)' }}>{d.comoAjuda}</p>
            </div>
          ))}
        </div>

        <div className="two">
          <div className="widget">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
              <h3><span lang={locale}><IconText text={tx(["✅ Checklist diário de apoio executivo","✅ Daily executive-function support checklist","✅ Lista diaria de apoyo a las funciones ejecutivas"])}/></span></h3>
              <span className="meta-inline tabular-nums" style={{ marginTop: 0 }}>
                <span>{doneCount}/{itensChecklist.length} <span lang={locale}>{tx(["ativos hoje","active today","activos hoy"])}</span></span>
              </span>
            </div>
            <p className="sub"><span lang={locale}>{tx(["Marque as estratégias que você aplicou na rotina de hoje.","Mark the strategies you used in today's routine.","Marca las estrategias que aplicaste en la rutina de hoy."])}</span></p>
            <div style={{ display: 'grid', gap: 8 }}>
              {itensChecklist.map((item, idx) => (
                <label
                  key={idx}
                  className="card"
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    gap: 10,
                    background: tdahChecks[idx] ? 'var(--mint-l)' : 'var(--bg)',
                    cursor: 'pointer',
                  }}
                >
                  <input
                    type="checkbox"
                    checked={!!tdahChecks[idx]}
                    onChange={() => {
                      setTdahChecks((prev) => ({ ...prev, [idx]: !prev[idx] }));
                      onRecordInteraction('tdah');
                    }}
                  />
                  <span style={{ fontWeight: 700 }}>{item}</span>
                </label>
              ))}
            </div>
          </div>

          <div className="widget" style={{ background: 'var(--sun-l)' }}>
            <h3><span lang={locale}><IconText text={tx(["⚡ Guias e ferramentas para foco","⚡ Focus guides and tools","⚡ Guías y herramientas de concentración"])}/></span></h3>
            <p className="sub" style={{ color: 'var(--ink)' }}>
              TDAH não é preguiça nem falta de limites: a regulação da atenção depende de previsibilidade externa, pausas ativas e vínculo.
            </p>
            <div className="btns">
              <button type="button" className="btn sun sm" onClick={() => onOpenRoute('artigo:tdah')}>
                <span lang={locale}><IconText text={tx(["⚡ Artigo: TDAH além da agitação","⚡ Article: ADHD beyond restlessness","⚡ Artículo: TDAH más allá de la inquietud"])}/></span></button>
              <button
                type="button"
                className="btn light sm"
                onClick={() => onOpenRoute('artigo:atencao')}
              >
                <span lang={locale}><IconText text={tx(["🎯 Atenção e concentração","🎯 Attention and concentration","🎯 Atención y concentración"])}/></span></button>
              <button
                type="button"
                className="btn light sm"
                onClick={() => onOpenRoute('cartilha:c-estudos')}
              >
                <span lang={locale}><IconText text={tx(["📥 Cartilha: Rotina de estudos","📥 Guide: Study routine","📥 Guía: Rutina de estudio"])}/></span></button>
              <button
                type="button"
                className="btn mint sm"
                onClick={() => onOpenRoute('crianca:timer')}
              >
                <span lang={locale}><IconText text={tx(["⏳ Abrir Timer Visual","⏳ Open visual timer","⏳ Abrir temporizador visual"])}/></span></button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (pageId === 'saude-emocional') {
    const fases = {
      antes: {
        titulo: 'Antes da crise (Prevenção e sinais precoces)',
        cor: 'var(--sun-l)',
        itens: [
          'Garanta necessidades básicas: fome, sono, sede e descanso após a escola.',
          'Avise com antecedência antes de encerrar brincadeiras ou trocar de ambiente.',
          'Observe os sinais iniciais (mãos agitadas, tapar ouvidos, respiração curta) e ofereça pausa cedo.',
        ],
      },
      durante: {
        titulo: 'Durante a crise (Proteção e co-regulação)',
        cor: 'var(--coral-l)',
        itens: [
          'Segurança primeiro: afaste objetos duros e reduza plateia, luz e barulho.',
          'Fale o mínimo possível, em tom baixo e calmo. Não dê sermão durante a sobrecarga.',
          'Fique por perto disponível, sem forçar abraço se a criança rejeitar o toque naquele instante.',
        ],
      },
      depois: {
        titulo: 'Depois da crise (Reconexão sem culpa)',
        cor: 'var(--mint-l)',
        itens: [
          'Ofereça água, silêncio ou colo quando o corpo começar a desacelerar.',
          'Nomeie com poucas palavras: "Foi difícil, já passou, estou com você."',
          'Anote o que antecedeu a sobrecarga para conversar com a equipe clínica ou escola.',
        ],
      },
    };
    const atual = fases[criseFase];

    return (
      <div style={{ display: 'grid', gap: 16 }}>
        <div className="widget">
          <h3><span lang={locale}><IconText text={tx(["🌋 Manejo de crises, ansiedade e autorregulação","🌋 Managing crises, anxiety and self-regulation","🌋 Manejo de crisis, ansiedad y autorregulación"])}/></span></h3>
          <p className="sub"><span lang={locale}>{tx(["Alterne entre os três momentos para ver o roteiro prático de acolhimento.","Switch between the three stages to view the practical support guide.","Alterna entre las tres etapas para ver la guía práctica de apoyo."])}</span></p>
          <div className="chips" style={{ marginBottom: 14 }}>
            {(
              [
                ['antes', '🌤️ Antes (Prevenir)'],
                ['durante', '🛡️ Durante (Proteger)'],
                ['depois', '💛 Depois (Reconectar)'],
              ] as const
            ).map(([k, label]) => (
              <button
                key={k}
                type="button"
                className="chip"
                aria-pressed={criseFase === k}
                onClick={() => {
                  setCriseFase(k);
                  onRecordInteraction('saude-emocional');
                }}
              >
                <span lang={locale}><IconText text={controlText(locale,label)}/></span>
              </button>
            ))}
          </div>
          <div style={{ background: atual.cor, borderRadius: 20, padding: 18 }}>
            <h4 style={{ fontSize: '1.2rem', marginBottom: 8 }}>{atual.titulo}</h4>
            <ul style={{ margin: 0, paddingLeft: 20, display: 'grid', gap: 6 }}>
              {atual.itens.map((it, idx) => (
                <li key={idx}>{it}</li>
              ))}
            </ul>
          </div>
        </div>

        <div className="two">
          <div className="widget">
            <h3><span lang={locale}><IconText text={tx(["📖 Leituras essenciais de saúde emocional","📖 Essential emotional-health readings","📖 Lecturas esenciales de salud emocional"])}/></span></h3>
            <div className="btns">
              <button type="button" className="btn coral sm" onClick={() => onOpenRoute('artigo:crise')}>
                <span lang={locale}><IconText text={tx(["🌋 Birra ou crise?","🌋 Tantrum or meltdown?","🌋 ¿Rabieta o crisis?"])}/></span></button>
              <button type="button" className="btn sky sm" onClick={() => onOpenRoute('artigo:ansiedade')}>
                <span lang={locale}><IconText text={tx(["🌧️ Ansiedade na infância","🌧️ Childhood anxiety","🌧️ Ansiedad infantil"])}/></span></button>
              <button type="button" className="btn sun sm" onClick={() => onOpenRoute('artigo:nomear')}>
                <span lang={locale}><IconText text={tx(["🏷️ Dar nome ao que se sente","🏷️ Naming feelings","🏷️ Poner nombre a lo que se siente"])}/></span></button>
              <button type="button" className="btn pink sm" onClick={() => onOpenRoute('artigo:cuidador')}>
                <span lang={locale}><IconText text={tx(["🫶 Cuidado com o cuidador","🫶 Caring for the caregiver","🫶 Cuidar a quien cuida"])}/></span></button>
            </div>
          </div>

          <div className="widget" style={{ background: 'var(--sky-l)' }}>
            <h3><span lang={locale}><IconText text={tx(["🌬️ Ferramentas imediatas de calma","🌬️ Tools for calming down","🌬️ Herramientas para calmarse"])}/></span></h3>
            <p className="sub" style={{ color: 'var(--ink)' }}>
              Pratique nos momentos tranquilos para que a criança reconheça os recursos quando precisar se regular.
            </p>
            <div className="btns">
              <button type="button" className="btn sky sm" onClick={() => onOpenRoute('crianca:respirar')}>
                <span lang={locale}><IconText text={tx(["🌬️ Respire com o Brotinho","🌬️ Breathe with Brotinho","🌬️ Respira con Brotinho"])}/></span></button>
              <button type="button" className="btn light sm" onClick={() => onOpenRoute('crianca:emocoes')}>
                <span lang={locale}><IconText text={tx(["🌡️ Termômetro das emoções","🌡️ Emotion thermometer","🌡️ Termómetro de las emociones"])}/></span></button>
              <button type="button" className="btn light sm" onClick={() => onOpenRoute('crianca:sons')}>
                <span lang={locale}><IconText text={tx(["🌙 Sons para acalmar","🌙 Calming sounds","🌙 Sonidos para calmar"])}/></span></button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (pageId === 'parentalidade') {
    return (
      <div style={{ display: 'grid', gap: 16 }}>
        <div className="widget">
          <h3><span lang={locale}><IconText text={tx(["📱 Controle parental saudável e tempo de tela por idade (SBP / OMS)","📱 Healthy parental controls and screen time by age (SBP / WHO)","📱 Control parental saludable y tiempo de pantalla por edad (SBP / OMS)"])}/></span></h3>
          <p className="sub">
            Limites funcionam melhor quando vêm acompanhados de diálogo, combinados visuais e alternativas lúdicas concretas.
          </p>
          <div className="grid" style={{ marginTop: 12 }}>
            {CONTROLE_PARENTAL_FAIXAS.map((f) => (
              <div key={f.faixa} className="card" style={{ background: 'var(--bg)' }}>
                <h3>{f.faixa}</h3>
                <p style={{ color: 'var(--coral-text)', fontWeight: 800 }}>{f.limite}</p>
                <p>{f.foco}</p>
              </div>
            ))}
          </div>
          <div className="btns" style={{ marginTop: 14 }}>
            <button
              type="button"
              className="btn coral sm"
              onClick={() => onOpenRoute('estudo:est-telas-sbp')}
            >
              <span lang={locale}><IconText text={tx(["📄 Ler Guia SBP de Telas","📄 Read the SBP screen guide","📄 Leer la guía de pantallas de la SBP"])}/></span></button>
            <button
              type="button"
              className="btn pink sm"
              onClick={() => onOpenRoute('artigo:limites')}
            >
              <span lang={locale}><IconText text={tx(["🤝 Limites com afeto","🤝 Caring boundaries","🤝 Límites con afecto"])}/></span></button>
            <button
              type="button"
              className="btn mint sm"
              onClick={() => onOpenRoute('pagina:atividades-praticas')}
            >
              <span lang={locale}><IconText text={tx(["🧩 Ver Ritual dos 5 Minutos","🧩 View the five-minute ritual","🧩 Ver el ritual de cinco minutos"])}/></span></button>
          </div>
        </div>

        <div className="two">
          <div className="widget">
            <h3><span lang={locale}><IconText text={tx(["💬 Como falar para ser ouvido","💬 How to speak so children listen","💬 Cómo hablar para que te escuchen"])}/></span></h3>
            <ul style={{ margin: '8px 0 0', paddingLeft: 20, display: 'grid', gap: 8 }}>
              <li>
                <b><span lang={locale}>{tx(["Troque a negação pela ação positiva:","Replace prohibitions with positive actions:","Cambia la prohibición por una acción positiva:"])}</span></b> em vez de &quot;Não corre!&quot;, diga &quot;Ande devagar pela sala&quot;.
              </li>
              <li>
                <b><span lang={locale}>{tx(["Ofereça escolha dentro do limite:","Offer a choice within the boundary:","Ofrece una elección dentro del límite:"])}</span></b> &quot;Quer vestir o pijama antes ou depois de escovar os dentes?&quot;
              </li>
              <li>
                <b><span lang={locale}>{tx(["Repare quando errar:","Make amends when you make a mistake:","Repara cuando te equivoques:"])}</span></b> se perdeu a paciência, peça desculpas — isso ensina autorregulação na prática.
              </li>
            </ul>
          </div>

          <div className="widget" style={{ background: 'var(--pink-l)' }}>
            <h3><span lang={locale}><IconText text={tx(["🧠 Teste situações reais do dia a dia","🧠 Practice real everyday situations","🧠 Practica situaciones reales del día a día"])}/></span></h3>
            <p className="sub" style={{ color: 'var(--ink)' }}>
              <span lang={locale}>{tx(["Pratique combinados e respostas acolhedoras no Quiz para os Pais.","Practice agreements and supportive responses in the parent quiz.","Practica acuerdos y respuestas comprensivas en el cuestionario para padres."])}</span></p>
            <div className="btns">
              <button type="button" className="btn pink sm" onClick={() => onOpenRoute('familia:quiz')}>
                <span lang={locale}><IconText text={tx(["🧠 Fazer Quiz para os pais","🧠 Take the parent quiz","🧠 Hacer el cuestionario para padres"])}/></span></button>
              <button
                type="button"
                className="btn light sm"
                disabled onClick={() =>
                  onOpenAiChat('Como criar um combinado diário de celular e TV sem brigas?')
                }
              >
                <span lang={locale}><IconText text={tx(["🤖 IA em preparação","🤖 AI in preparation","🤖 IA en preparación"])}/></span></button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (pageId === 'inclusao') {
    return (
      <div style={{ display: 'grid', gap: 16 }}>
        <div className="widget">
          <h3><span lang={locale}><IconText text={tx(["⚖️ Direitos, legislação brasileira e acessibilidade","⚖️ Rights, Brazilian law and accessibility","⚖️ Derechos, legislación brasileña y accesibilidad"])}/></span></h3>
          <p className="sub">
            Resumo em linguagem direta das principais garantias legais para crianças com TEA, deficiência ou necessidades específicas de apoio.
          </p>
          <div className="grid" style={{ marginTop: 12 }}>
            {DIREITOS.map((d) => (
              <div key={d.id} className="card" style={{ background: 'var(--bg)' }}>
                <div style={{ fontSize: '1.8rem' }}><SectionIcon symbol={d.e}/></div>
                <h3>{d.titulo}</h3>
                <div className="meta-inline" style={{ marginTop: 0, paddingTop: 0 }}>
                  <span>{d.lei}</span>
                </div>
                <p><b><span lang={locale}>{tx(["O que garante:","What it guarantees:","Qué garantiza:"])}</span></b> {d.oque}</p>
                <p><b><span lang={locale}>{tx(["Onde solicitar:","Where to apply:","Dónde solicitar:"])}</span></b> {d.onde}</p>
                <div className="btns" style={{ marginTop: 8 }}>
                  {d.links.map(([label, url]) => (
                    <a
                      key={url}
                      href={url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn sky sm"
                    >
                      <span lang={locale}><IconText text={controlText(locale,label)}/></span> ↗
                    </a>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  // ambiente-escolar
  const checklistEscola = [
    'Resumo de 1 página sobre como meu filho aprende melhor e o que o desregula',
    'Cópia de laudos ou relatórios clínicos (se a família optar por compartilhar)',
    'Solicitação de adaptações concretas (tempo estendido, enunciados curtos, apoio visual)',
    'Alinhamento sobre construção e revisão periódica do PEI',
    'Definição de canal semanal de comunicação respeitosa com a professora',
  ];

  const copyResumoEscola = async () => {
    const text = [
      'ROTEIRO DE REUNIÃO ESCOLAR — LUDICAMENTE',
      ...checklistEscola.map((c, i) => `${escolaChecks[i] ? '[x]' : '[ ]'} ${c}`),
      '',
      'Direitos de referência: Lei Brasileira de Inclusão (13.146/2015) e Lei 12.764/2012.',
    ].join('\n');
    try {
      await navigator.clipboard.writeText(text);
      onToast(controlText(locale,"📋 Roteiro copiado para levar à reunião escolar!"));
      onRecordInteraction('ambiente-escolar');
    } catch {
      onToast(controlText(locale,"Não foi possível copiar automaticamente; use os itens na tela."));
    }
  };

  return (
    <div style={{ display: 'grid', gap: 16 }}>
      <div className="grid">
        {AMBIENTE_ESCOLAR_GUIA.etapasReuniao.map((et) => (
          <div key={et.fase} className="widget">
            <div className="meta-inline" style={{ paddingTop: 0, marginBottom: 4 }}>
              <span>{et.fase}</span>
            </div>
            <h3>{et.titulo}</h3>
            <ul style={{ margin: '10px 0 0', paddingLeft: 20, display: 'grid', gap: 6 }}>
              {et.itens.map((it, idx) => (
                <li key={idx}>{it}</li>
              ))}
            </ul>
          </div>
        ))}
      </div>

      <div className="two">
        <div className="widget">
          <h3><span lang={locale}><IconText text={tx(["📋 Pauta pronta para reunião com a escola","📋 School meeting agenda","📋 Guion para la reunión escolar"])}/></span></h3>
          <p className="sub"><span lang={locale}>{tx(["Marque o que já organizou antes de conversar com a coordenação ou professora.","Mark what you have prepared before speaking to the school coordinator or teacher.","Marca lo que ya preparaste antes de hablar con la coordinación o el docente."])}</span></p>
          <div style={{ display: 'grid', gap: 8 }}>
            {checklistEscola.map((item, idx) => (
              <label
                key={idx}
                className="card"
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: 10,
                  background: escolaChecks[idx] ? 'var(--mint-l)' : 'var(--bg)',
                  cursor: 'pointer',
                }}
              >
                <input
                  type="checkbox"
                  checked={!!escolaChecks[idx]}
                  onChange={() => {
                    setEscolaChecks((prev) => ({ ...prev, [idx]: !prev[idx] }));
                    onRecordInteraction('ambiente-escolar');
                  }}
                />
                <span style={{ fontWeight: 700 }}>{item}</span>
              </label>
            ))}
          </div>
          <div className="btns" style={{ marginTop: 12 }}>
            <button type="button" className="btn sun sm" onClick={copyResumoEscola}>
              <span lang={locale}><IconText text={tx(["📋 Copiar roteiro da reunião","📋 Copy meeting agenda","📋 Copiar guion de la reunión"])}/></span></button>
            <button type="button" className="btn light sm" onClick={() => onOpenRoute('artigo:escola')}>
              <span lang={locale}><IconText text={tx(["🏫 Artigo: Família e escola","🏫 Article: Family and school","🏫 Artículo: Familia y escuela"])}/></span></button>
          </div>
        </div>

        <div className="widget" style={{ background: 'var(--sun-l)' }}>
          <h3><span lang={locale}><IconText text={tx(["⚖️ Garantias escolares importantes","⚖️ Important school rights","⚖️ Garantías escolares importantes"])}/></span></h3>
          <ul style={{ margin: '8px 0 0', paddingLeft: 20, display: 'grid', gap: 8 }}>
            {AMBIENTE_ESCOLAR_GUIA.direitosChave.map((d, idx) => (
              <li key={idx}>{d}</li>
            ))}
          </ul>
          <div className="btns" style={{ marginTop: 14 }}>
            <button type="button" className="btn sky sm" onClick={() => onOpenRoute('pagina:inclusao')}>
              <span lang={locale}><IconText text={tx(["⚖️ Ver leis e links oficiais","⚖️ View laws and official links","⚖️ Ver leyes y enlaces oficiales"])}/></span></button>
            <button type="button" className="btn light sm" onClick={() => onOpenRoute('crianca:historias')}>
              <span lang={locale}><IconText text={tx(["📖 História: Primeiro dia na escola","📖 Story: First day at school","📖 Historia: Primer día de escuela"])}/></span></button>
          </div>
        </div>
      </div>
    </div>
  );
};
