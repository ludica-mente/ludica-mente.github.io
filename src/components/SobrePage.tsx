import React from 'react';
import {useText,usePortal} from './PortalPreferences';
import { SOBRE_PADRAO } from '../data/portalData';
import { SiteConfigData } from '../services/preview';
import { BrotinhoMascot } from './BrotinhoMascot';
import { PortalIcon } from './PortalIcon';

interface SobrePageProps {
  config: SiteConfigData | null;
}

export const SobrePage: React.FC<SobrePageProps> = ({ config }) => {
  const tx=useText();const {locale}=usePortal();
  const getField = (k: keyof typeof SOBRE_PADRAO) => {
    const val = config?.[k];
    return val && val.trim() ? val.trim() : SOBRE_PADRAO[k];
  };

  const toLines = (k: keyof typeof SOBRE_PADRAO) =>
    getField(k)
      .split(/\n+/)
      .map((x) => x.trim())
      .filter(Boolean);

  const icA = ['💗', '📚', '♾️', '👨‍👩‍👧', '🏫', '🌱'];
  const icL = ['🏥', '🌼', '📍', '📍'];

  return (
    <section className="page inner-hub responsible-hub" aria-label={tx(["Nossa equipe","Our team","Nuestro equipo"])}>
      <p className="sub"><span lang={locale}>{tx(["Prévia educativa. Identificação profissional e atendimento serão divulgados após confirmação.","Educational preview. Professional identification and services will be published after confirmation.","Versión educativa preliminar. La identificación profesional y los servicios se publicarán tras su confirmación."])}</span></p>
      <div className="perfil">
        <span className="blob" style={{ width: 200, height: 200, background: '#FFB938', right: -70, top: -80 }} />
        <div className="foto">
          <BrotinhoMascot width={130} />
        </div>
        <div style={{ position: 'relative' }}>
          <span className="tag" style={{ background: 'var(--card)' }}><span lang={locale}>{tx(["👋 Conheça o projeto","👋 Get to know the project","👋 Conoce el proyecto"])}</span></span>
          <h1 style={{ marginTop: 8 }} lang={locale}>{tx(["Quem está por trás do Ludicamente","Meet the Ludicamente team","Quién está detrás de Ludicamente"])}</h1>
          <div style={{ fontWeight: 800, color: 'var(--muted)', margin: '4px 0 10px' }}>
            <span lang={locale}>{tx(["Orientação parental · Conteúdo educativo","Parenting guidance · Educational content","Orientación parental · Contenido educativo"])}</span></div>
          <p style={{ margin: 0, whiteSpace: 'pre-line' }}>{getField('sobre')}</p>
          <div className="selos">
            <span><span lang={locale}>{tx(["🌱 Desenvolvimento infantil","🌱 Child development","🌱 Desarrollo infantil"])}</span></span>
            <span><span lang={locale}>{tx(["🧩 Inclusão","🧩 Inclusion","🧩 Inclusión"])}</span></span>
            <span><span lang={locale}>{tx(["👧 Crianças e adolescentes","👧 Children and adolescents","👧 Niños y adolescentes"])}</span></span>
          </div>
        </div>
      </div>

      <section className="inner-panel" lang={locale} aria-labelledby="team-heading">
        <h2 id="team-heading">{tx(["Pessoas que fazem o Ludicamente","People behind Ludicamente","Personas detrás de Ludicamente"])}</h2>
        <p>{tx(["Os perfis e contatos serão publicados após confirmação dos responsáveis.","Profiles and contact information will be published after confirmation.","Los perfiles y contactos se publicarán tras su confirmación."])}</p>
        <div className="responsible-grid">
          <article className="card responsible-profile" aria-labelledby="developer-heading">
            <span className="profile-placeholder" aria-hidden="true"><PortalIcon name="settings"/></span>
            <h3 id="developer-heading">{tx(["Desenvolvedor","Developer","Desarrollador"])}</h3>
            <p>{tx(["Desenvolvimento e manutenção da plataforma digital.","Development and maintenance of the digital platform.","Desarrollo y mantenimiento de la plataforma digital."])}</p>
            <dl><dt>{tx(["Nome","Name","Nombre"])}</dt><dd>{tx(["A informar","To be provided","Por informar"])}</dd><dt>{tx(["Apresentação e experiência","Profile and experience","Presentación y experiencia"])}</dt><dd>{tx(["A informar","To be provided","Por informar"])}</dd><dt>{tx(["Contato profissional","Professional contact","Contacto profesional"])}</dt><dd>{tx(["A informar","To be provided","Por informar"])}</dd></dl>
          </article>
          <article className="card responsible-profile" aria-labelledby="psychologist-heading">
            <span className="profile-placeholder" aria-hidden="true"><PortalIcon name="heart"/></span>
            <h3 id="psychologist-heading">{tx(["Psicóloga","Psychologist","Psicóloga"])}</h3>
            <p>{tx(["Espaço reservado à apresentação profissional e à orientação parental.","Space reserved for the professional profile and parenting guidance.","Espacio reservado para la presentación profesional y orientación parental."])}</p>
            <dl><dt>{tx(["Nome","Name","Nombre"])}</dt><dd>{tx(["A informar","To be provided","Por informar"])}</dd><dt>{tx(["Formação e registro profissional (CRP)","Qualifications and professional registration","Formación y registro profesional"])}</dt><dd>{tx(["A informar","To be provided","Por informar"])}</dd><dt>{tx(["Áreas de atuação e contato","Areas of practice and contact","Áreas de actuación y contacto"])}</dt><dd>{tx(["A informar","To be provided","Por informar"])}</dd></dl>
          </article>
        </div>
      </section>
      <div className="secao two">
        <div className="widget">
          <h3><span lang={locale}>{tx(["💼 Como o portal pode ajudar","💼 How the portal can help","💼 Cómo puede ayudar el portal"])}</span></h3>
          <ul className="lista-ic">
            {toLines('atuacao').map((line, idx) => (
              <li key={line}>
                <span className="i" style={{ background: 'var(--coral-l)' }}>{icA[idx % icA.length]}</span>
                <span style={{ paddingTop: 6 }}>{line}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>

      <div className="secao two">
        <div className="widget">
          <h3><span lang={locale}>{tx(["🌱 Nossa proposta educativa","🌱 Our educational approach","🌱 Nuestra propuesta educativa"])}</span></h3>
          <p style={{ margin: '0 0 10px', color: 'var(--muted)' }}>
            <span lang={locale}>{tx(["A criança pode aprender brincando, dentro da rotina e a partir de seus interesses. O conteúdo incentiva comunicação, autonomia e bem-estar, respeitando o tempo de cada criança.","Children can learn through play, within routines and through their interests. The content encourages communication, independence and well-being, respecting each child's pace.","El niño puede aprender jugando, dentro de la rutina y a partir de sus intereses. El contenido fomenta la comunicación, la autonomía y el bienestar, respetando el ritmo de cada niño."])}</span></p>
          <p style={{ margin: 0, color: 'var(--muted)' }}>
            <span lang={locale}>{tx(["A família e a escola fazem parte do processo: orientação aos pais e parceria com os professores ajudam a criança a levar o que aprende para a vida.","Families and schools are part of the process: guidance for parents and partnership with teachers help children apply what they learn in daily life.","La familia y la escuela forman parte del proceso: la orientación a los padres y la colaboración con los docentes ayudan al niño a aplicar lo que aprende en su vida."])}</span></p>
        </div>

        <div className="widget">
          <h3><span lang={locale}>{tx(["📍 Informações de atendimento","📍 Service information","📍 Información de atención"])}</span></h3>
          <ul className="lista-ic">
            {toLines('locais').map((line, idx) => (
              <li key={line}>
                <span className="i" style={{ background: 'var(--mint-l)' }}>{icL[idx % icL.length]}</span>
                <span style={{ paddingTop: 6 }}>{line}</span>
              </li>
            ))}
          </ul>
          <dl lang={locale} className="contact-reserved"><dt>{tx(["Endereço","Address","Dirección"])}</dt><dd>{config?.local || tx(["A informar","To be provided","Por informar"])}</dd><dt>{tx(["Telefone / WhatsApp","Phone / WhatsApp","Teléfono / WhatsApp"])}</dt><dd>{config?.whatsapp || tx(["A informar","To be provided","Por informar"])}</dd><dt>{tx(["E-mail","Email","Correo electrónico"])}</dt><dd>{tx(["A informar","To be provided","Por informar"])}</dd><dt>{tx(["Horário","Hours","Horario"])}</dt><dd>{config?.horario || tx(["A informar","To be provided","Por informar"])}</dd></dl>
          {config?.instagram ? (
            <div className="nota" style={{ marginTop: 14 }}>
              {config.local ? <div>📍 {config.local}</div> : null}
              {config.horario ? <div>🕘 {config.horario}</div> : null}
              {config.whatsapp ? <div>💬 WhatsApp: {config.whatsapp}</div> : null}
              {config.instagram ? <div>📸 Instagram: {config.instagram}</div> : null}
            </div>
          ) : null}
        </div>
      </div>
    </section>
  );
};
