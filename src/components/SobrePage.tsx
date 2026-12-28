import { PageGuide } from './PageGuide';
import './public-everyday.css';
import React from 'react';
import {useText,usePortal} from './PortalPreferences';
import { SOBRE_PADRAO } from '../data/portalData';
import { SiteConfigData } from '../services/preview';
import { BrotinhoMascot } from './BrotinhoMascot';
import { PortalIcon, SectionIcon } from './PortalIcon';
import { PublicVideoFrame } from './PublicVideoFrame';

interface SobrePageProps {
  config: SiteConfigData | null;
}

export const SobrePage: React.FC<SobrePageProps> = ({ config }) => {
  const tx=useText();const {locale}=usePortal();
  const [videoOpen,setVideoOpen]=React.useState(false);
  const [online,setOnline]=React.useState(()=>navigator.onLine);
  const posterButton=React.useRef<HTMLButtonElement>(null),closeVideoButton=React.useRef<HTMLButtonElement>(null),moveVideoFocus=React.useRef(false);
  React.useEffect(()=>{if(moveVideoFocus.current){moveVideoFocus.current=false;(videoOpen?closeVideoButton.current:posterButton.current)?.focus({preventScroll:true});}},[videoOpen]);
  React.useEffect(()=>{const sync=()=>{const available=navigator.onLine;setOnline(available);if(!available)setVideoOpen(false);};window.addEventListener('online',sync);window.addEventListener('offline',sync);return()=>{window.removeEventListener('online',sync);window.removeEventListener('offline',sync);};},[]);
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
    <section className="page inner-hub responsible-hub ludi-about-layout" aria-label={tx(["Nossa equipe","Our team","Nuestro equipo"])}>
      <p className="sub"><span lang={locale}>{tx(["Prévia educativa. Confirme a disponibilidade antes de se deslocar.","Educational preview. Confirm availability before visiting.","Versión educativa preliminar. Confirma la disponibilidad antes de acudir."])}</span></p>
      <div className="perfil">
        <span className="blob" style={{ width: 200, height: 200, background: '#FFB938', right: -70, top: -80 }} />
        <div className="foto">
          <BrotinhoMascot width={130} />
        </div>
        <div style={{ position: 'relative' }}>
          <span className="tag" style={{ background: 'var(--card)' }}><span className="icon-label" lang={locale}><PortalIcon name="hand"/>{tx(["Conheça o projeto", "Get to know the project", "Conoce el proyecto"])}</span></span>
          <h1 style={{ marginTop: 8 }} lang={locale}>{tx(["Quem está por trás do Ludicamente","Meet the Ludicamente team","Quién está detrás de Ludicamente"])}</h1>
          <div style={{ fontWeight: 800, color: 'var(--muted)', margin: '4px 0 10px' }}>
            <span lang={locale}>{tx(["Orientação parental · Conteúdo educativo","Parenting guidance · Educational content","Orientación parental · Contenido educativo"])}</span></div>
          <p lang="pt-BR" style={{ margin: 0, whiteSpace: 'pre-line' }}>{getField('sobre')}</p>
          <div className="selos">
            <span><span className="icon-label" lang={locale}><PortalIcon name="spark"/>{tx(["Desenvolvimento infantil", "Child development", "Desarrollo infantil"])}</span></span>
            <span><span className="icon-label" lang={locale}><PortalIcon name="puzzle"/>{tx(["Inclusão", "Inclusion", "Inclusión"])}</span></span>
            <span><span className="icon-label" lang={locale}><PortalIcon name="people"/>{tx(["Crianças e adolescentes", "Children and adolescents", "Niños y adolescentes"])}</span></span>
          </div>
        </div>
      </div>

      <PageGuide steps={[
        {id:"ludi-story-video-title",icon:"video",label:["Assistir à história do projeto","Watch the project story","Ver la historia del proyecto"]},
        {id:"team-heading",icon:"people",label:["Conhecer a equipe","Meet the team","Conocer al equipo"]},
        {id:"team-story-title",icon:"book",label:["Ler a história do projeto","Read the project's story","Leer la historia del proyecto"]},
        {id:"ludi-contact-heading",icon:"chat",label:["Encontrar contatos e redes sociais","Find contact details and social media","Encontrar contactos y redes sociales"]},
      ]}/>

      <section className="inner-panel ludi-story-video" lang={locale} aria-labelledby="ludi-story-video-title">
        <h2 id="ludi-story-video-title" tabIndex={-1}><PortalIcon name="video"/> {tx(["Conheça a história do Ludicamente","Discover Ludicamente's story","Conoce la historia de Ludicamente"])}</h2>
        <p>{tx(["Vídeo narrado de apresentação do projeto, publicado pela Prefeitura Municipal de Nova Bandeirantes.","Narrated project introduction published by the Municipality of Nova Bandeirantes.","Video narrado de presentación del proyecto, publicado por la Municipalidad de Nova Bandeirantes."])}</p>
        <p id="ludi-story-video-notice" className="sub" role="status">{online?tx(["O player é carregado do YouTube somente quando você autoriza. Para assistir, é necessária conexão com a internet.","The YouTube player loads only when you authorize it. Internet access is required to watch.","El reproductor de YouTube se carga solo cuando lo autorizas. Se necesita internet para verlo."]):tx(["Você está offline. O vídeo não está disponível sem internet, mas os textos desta página continuam acessíveis.","You are offline. The video needs internet; this page's text remains available.","Estás sin conexión. El video necesita internet, pero los textos de esta página siguen accesibles."])}</p>
        <div id="ludi-story-video-player" className="ludi-story-video-stage">
          {videoOpen&&online?<PublicVideoFrame url="https://www.youtube-nocookie.com/embed/VdUScBtsk8M?autoplay=1" autoplay title={tx(["Apresentação narrada do Ludicamente","Narrated introduction to Ludicamente","Presentación narrada de Ludicamente"])}/>:<button type="button" ref={posterButton} className="ludi-story-video-poster" aria-label={tx(["Carregar vídeo aqui","Load video here","Cargar video aquí"])} aria-expanded={false} aria-describedby="ludi-story-video-notice" aria-controls="ludi-story-video-player" disabled={!online} onClick={()=>{moveVideoFocus.current=true;setVideoOpen(true);}}><span className="ludi-story-video-poster-art" aria-hidden="true"><img src={`${import.meta.env.BASE_URL}ludi-face.webp`} alt="" width={280} height={280} loading="lazy"/></span><span className="ludi-story-video-poster-copy"><small>{tx(["Apresentação em vídeo","Video presentation","Presentación en vídeo"])}</small><strong>{tx(["Conheça a história do Ludicamente","Discover Ludicamente's story","Conoce la historia de Ludicamente"])}</strong><span>{tx(["Orientação parental digital","Digital parenting guidance","Orientación parental digital"])}</span><span className="ludi-story-video-play"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5v14l11-7Z" fill="currentColor"/></svg>{online?tx(["Assistir ao vídeo","Watch video","Ver vídeo"]):tx(["Vídeo indisponível offline","Video unavailable offline","Vídeo no disponible sin conexión"])}</span></span></button>}
        </div>
        <div className="ludi-story-video-actions">
          {videoOpen&&online&&<button type="button" ref={closeVideoButton} className="btn" aria-expanded={true} aria-controls="ludi-story-video-player" aria-describedby="ludi-story-video-notice" onClick={()=>{moveVideoFocus.current=true;setVideoOpen(false);}}><PortalIcon name="close"/>{tx(["Fechar vídeo","Close video","Cerrar video"])}</button>}
          <a className="btn ghost" href="https://www.youtube.com/watch?v=VdUScBtsk8M" target="_blank" rel="noopener noreferrer">{tx(["Abrir no YouTube","Open on YouTube","Abrir en YouTube"])} <span aria-hidden="true">↗</span></a>
        </div>
        <p className="sub">{tx(["Use os controles do player para pausar ou abrir em tela cheia. Se o navegador impedir a reprodução automática com som, pressione play no player.","Use the player's controls to pause or switch to full screen. If your browser blocks autoplay with sound, press play in the player.","Usa los controles del reproductor para pausar o abrir en pantalla completa. Si el navegador bloquea la reproduccion automática con sonido, pulsa play en el reproductor."])}</p>
      </section>

      <section className="inner-panel" lang={locale} aria-labelledby="team-heading">
        <h2 id="team-heading" tabIndex={-1}>{tx(["Pessoas que fazem o Ludicamente","People behind Ludicamente","Personas detrás de Ludicamente"])}</h2>
        <p>{tx(["Duas trajetórias que se encontram na construção de uma plataforma mais acessível e acolhedora.","Two paths come together to build a more accessible and welcoming platform.","Dos trayectorias se encuentran para construir una plataforma más accesible y acogedora."])}</p>
        <div className="responsible-grid">
          <article className="card responsible-profile" aria-labelledby="psychologist-heading">
            <img className="team-photo" src={`${import.meta.env.BASE_URL}equipe-thaynara.webp`} alt={tx(["Foto profissional com a mascote Ludi","Professional photo with Ludi","Foto profesional con Ludi"])} width={600} height={700} loading="lazy" decoding="async"/>
            <h3 id="psychologist-heading">Thaynara Paula do Amaral</h3>
            <p lang="pt-BR"><strong>Psicóloga · CRP 18/8538</strong></p>
            <p lang="pt-BR">Psicóloga Clínica e Escolar, Neuropsicóloga, Neurocientista e Aplicadora ABA.</p>
            <dl lang="pt-BR" className="contact-reserved"><dt>Telefone</dt><dd><a href="tel:+5593991419095">(093) 99141-9095</a></dd><dt>E-mail</dt><dd><a href="mailto:psic.thaynara@outlook.com">psic.thaynara@outlook.com</a></dd></dl>
            <dl lang="pt-BR"><dt>Local de atendimento</dt><dd>Sala Multissensorial, Centro de Convivência Infantil, Nova Bandeirantes/MT</dd><dt>Horário informado</dt><dd>Segunda a sexta, 07:00 às 17:00. Confirme a disponibilidade.</dd></dl>
          </article>
          <article className="card responsible-profile" aria-labelledby="developer-heading">
            <img className="team-photo" src={`${import.meta.env.BASE_URL}equipe-marcos.webp`} alt={tx(["Fotografia do desenvolvedor","Developer portrait","Fotografía del desarrollador"])} width={600} height={630} loading="lazy" decoding="async"/>
            <h3 id="developer-heading">Marcos Lucas Pereira</h3>
            <p lang="pt-BR"><strong>Cientista da Computação · Desenvolvedor · Educador em Tecnologia</strong></p>
            <p lang="pt-BR">Bacharel em Ciência da Computação, atua com inteligência artificial, redes de computadores, desenvolvimento de sistemas, automação e ensino de informática e tecnologia.</p>
            <p lang="pt-BR">Autista, com nível 1 de suporte, TDAH de apresentação combinada e identificação de altas habilidades/superdotação, une sua vivência com a neurodivergência ao desenvolvimento de soluções digitais acessíveis.</p>
            <p lang="pt-BR">No Ludicamente, contribui para transformar conhecimento e tecnologia em ferramentas que respeitem as diferentes formas de aprender, comunicar e compreender o mundo.</p>
            <a className="btn ghost" href="https://www.linkedin.com/in/marcos-lucas-pereira/" target="_blank" rel="noopener noreferrer">LinkedIn <span aria-hidden="true">↗</span></a>
          </article>
        </div>
        <article className="card team-mission" lang="pt-BR" aria-labelledby="thaynara-message-title" style={{marginTop:20}}>
          <h3 id="thaynara-message-title"><span className="icon-label"><PortalIcon name="heart"/> Uma mensagem da Thaynara</span></h3>
          <p><strong>Olá! Que bom ter você aqui!</strong></p>
          <p>Meu nome é Thaynara, sou psicóloga clínica e escolar, neuropsicóloga, neurocientista e aplicadora ABA. Atuo no município de Nova Bandeirantes - MT através da Secretaria Municipal de Educação e Secretaria Municipal de Saúde. Minha trajetória profissional é marcada pelo compromisso com o desenvolvimento infantil, pela compreensão das diferentes formas de aprender, sentir, comunicar e perceber o mundo, e, sobretudo, pelo respeito à singularidade de cada pessoa.</p>
          <p>Ao longo da minha caminhada, acompanhando pessoas atípicas e suas famílias, percebi que, muitas vezes, os pais também precisam de acolhimento, informação e orientação. Afinal, ninguém nasce sabendo como lidar com todos os desafios da neurodiversidade, e cada família constrói sua própria história, com suas descobertas, dúvidas, conquistas e dificuldades.</p>
          <p>Foi desse olhar que nasceu este projeto: o desejo de aproximar o conhecimento científico da realidade das famílias, oferecendo orientações acessíveis, práticas e respeitosas, que possam fazer sentido no cotidiano.</p>
          <p>Idealizei a proposta e todo o conceito da plataforma, mas sua criação e desenvolvimento tecnológico foram realizados em parceria com Marcos, uma pessoa autista, cuja participação representa algo muito importante para mim: iniciativas voltadas à neurodiversidade precisam ser construídas com respeito, escuta e participação das próprias pessoas neurodivergentes. <strong>“Nada sobre eles sem eles”</strong> é o que eu acredito.</p>
          <p>Queremos que este seja um espaço de aprendizado, troca e acolhimento. Um lugar onde as famílias não se sintam sozinhas, culpadas ou julgadas, mas compreendidas e fortalecidas.</p>
          <p><strong>Thaynara Paula do Amaral · CRP 18/8538</strong></p>
        </article>
      </section>
      <div className="ludi-about-details">
      <section className="inner-panel team-story" aria-labelledby="team-story-title">
        <h2 id="team-story-title" tabIndex={-1} lang={locale}><PortalIcon name="heart"/> {tx(["Como nasceu nossa parceria","How our partnership began","Cómo nació nuestra colaboración"])}</h2>
        <p lang="pt-BR">O Ludicamente ganhou forma a partir do convite de Thaynara para que Marcos desenvolvesse a plataforma. A colaboração reúne psicologia, educação e tecnologia, aproximando a experiência profissional da vivência com a neurodiversidade.</p>
        <p lang="pt-BR">Para o desenvolvedor, o projeto é uma oportunidade de unir sua formação, seus interesses e seu desejo de construir recursos digitais inclusivos para crianças e famílias.</p>
      </section>
      <section className="inner-panel team-testimonial" aria-labelledby="testimonial-title">
        <h2 id="testimonial-title" lang={locale}><PortalIcon name="chat"/> {tx(["Meu encontro com o Ludicamente","My journey with Ludicamente","Mi encuentro con Ludicamente"])}</h2>
        <blockquote className="card" lang="pt-BR">
          <p>Conheci Thaynara em um momento desafiador da minha vida. Desde o primeiro encontro, encontrei um espaço de escuta, acolhimento e respeito à minha forma de pensar e sentir.</p>
          <p>Como adulto autista, com TDAH e altas habilidades, essa experiência também abriu espaço para uma parceria que reúne minha formação em Ciência da Computação, meu interesse por tecnologia e minha vivência com a neurodiversidade.</p>
          <p>Foi no nosso primeiro encontro que aceitei o convite para desenvolver o Ludicamente. Para mim, este projeto é muito mais do que escrever códigos: é uma oportunidade de transformar conhecimento e tecnologia em recursos acessíveis para crianças e famílias. Sou grato pela parceria e pela possibilidade de construir este trabalho ao lado de Thaynara.</p>
          <cite>Marcos Lucas Pereira · Desenvolvedor do Ludicamente</cite>
        </blockquote>
        <p lang="pt-BR" className="sub">Relato pessoal sobre a origem da parceria, não uma recomendação clínica nem promessa de resultados terapêuticos.</p>
      </section>
      </div>
      <section className="inner-panel team-mission" aria-labelledby="mission-title">
        <h2 id="mission-title"><PortalIcon name="spark"/> {tx(["Nossa proposta educativa","Our educational approach","Nuestra propuesta educativa"])}</h2>
        <p lang="pt-BR"><strong>Cada criança tem seu universo. Nosso propósito é ajudar você a descobri-lo.</strong></p>
        <p lang="pt-BR">No Ludicamente, acreditamos que existem muitas formas de aprender, comunicar, sentir e explorar o mundo. Cada criança possui habilidades, interesses, desafios e um ritmo próprio de desenvolvimento.</p>
        <p lang="pt-BR">Unimos psicologia, psicopedagogia, neurodiversidade, tecnologia e ludicidade para oferecer experiências educativas acessíveis, significativas e acolhedoras. Por meio de brincadeiras e pequenas experiências do cotidiano, buscamos favorecer a comunicação, a autonomia e o bem-estar, respeitando a individualidade de cada criança.</p>
        <p lang="pt-BR">A parceria entre família, escola e profissionais ajuda a construir ambientes seguros, inclusivos e preparados para acolher as diferenças. Mais do que disponibilizar informações, queremos caminhar ao lado das famílias, compartilhando conhecimento e construindo possibilidades.</p>
        <div className="grid" lang="pt-BR"><article className="card"><span className="ico"><PortalIcon name="heart"/></span><h3>Acolher</h3><p>Respeitar as diferenças e compreender necessidades.</p></article><article className="card"><span className="ico"><PortalIcon name="book"/></span><h3>Desenvolver</h3><p>Aprender, brincar e construir autonomia.</p></article><article className="card"><span className="ico"><PortalIcon name="spark"/></span><h3>Transformar</h3><p>Unir ciência, afeto, educação e tecnologia.</p></article></div>
        <p lang="pt-BR"><strong>Porque aprender pode ser divertido, cuidar pode transformar e cada pequena conquista merece ser celebrada.</strong></p>
      </section>
      <div className="secao">
        <div className="widget">
          <h3><span className="icon-label" lang={locale}><PortalIcon name="shield"/>{tx(["Como o portal pode ajudar", "How the portal can help", "Cómo puede ayudar el portal"])}</span></h3>
          <ul className="lista-ic">
            {toLines('atuacao').map((line, idx) => (
              <li key={line}>
                <span className="i" style={{ background: 'var(--coral-l)' }}><SectionIcon symbol={icA[idx % icA.length]}/></span>
                <span style={{ paddingTop: 6 }}>{line}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>

      <section className="inner-panel" aria-labelledby="ludi-contact-heading">
        <h2 id="ludi-contact-heading" tabIndex={-1} lang={locale}>{tx(["Contatos e redes sociais","Contact and social media","Contactos y redes sociales"])}</h2>
        <div className="grid ludi-about-contact">
          <div className="card">
            <h3><span className="icon-label" lang={locale}><PortalIcon name="pin"/>{tx(["Informações de atendimento", "Service information", "Información de atención"])}</span></h3>
          <ul className="lista-ic">
            {toLines('locais').map((line, idx) => (
              <li key={line}>
                <span className="i" style={{ background: 'var(--mint-l)' }}><SectionIcon symbol={icL[idx % icL.length]}/></span>
                <span style={{ paddingTop: 6 }}>{line}</span>
              </li>
            ))}
          </ul>
          <dl lang={locale} className="contact-reserved"><dt>{tx(["Endereço","Address","Dirección"])}</dt><dd>{config?.local || "Sala Multissensorial · Centro de Convivência Infantil · Nova Bandeirantes/MT"}</dd><dt>{tx(["Telefone","Phone","Teléfono"])}</dt><dd><a href="tel:+5593991419095">(093) 99141-9095</a></dd><dt>{tx(["E-mail","Email","Correo electrónico"])}</dt><dd><a href="mailto:psic.thaynara@outlook.com">psic.thaynara@outlook.com</a></dd><dt>{tx(["Horário","Hours","Horario"])}</dt><dd>{config?.horario || "Segunda a sexta, 07:00 às 17:00"}</dd></dl>
          </div>
          <div className="card" lang="pt-BR"><h3 className="icon-label"><PortalIcon name="pin"/> Rede de apoio: CRAS</h3><p>Rua Mato Grosso do Sul, 1160, Centro, Nova Bandeirantes/MT, CEP 78565-000 (endereço informado; confirme antes de ir).</p><p>Telefone institucional informado: <a href="tel:+556635721704">(66) 3572-1704</a>. Não é contato pessoal da psicóloga.</p><a href="https://www.novabandeirantes.mt.gov.br/Secretarias/Assistencia-social/" target="_blank" rel="noopener noreferrer">Consultar canais oficiais da assistência social</a></div>
          <div className="card" lang={locale}>
            <h3 className="icon-label"><PortalIcon name="instagram"/> {tx(["Redes sociais","Social media","Redes sociales"])}</h3>
            <p>{tx(["Acompanhe as novidades e os conteúdos do Ludicamente no Instagram.","Follow Ludicamente updates and content on Instagram.","Sigue las novedades y los contenidos de Ludicamente en Instagram."])}</p>
            <a className="btn ghost" href="https://www.instagram.com/ludiicamente/" target="_blank" rel="noopener noreferrer"><PortalIcon name="instagram"/> {tx(["Instagram oficial","Official Instagram","Instagram oficial"])}: @ludiicamente</a>
          </div>
        </div>
      </section>
    </section>
  );
};
