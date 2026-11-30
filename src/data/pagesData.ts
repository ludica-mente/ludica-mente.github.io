import { AreaId } from './portalData';

export type PortalPageId =
  | 'desenvolvimento-infantil'
  | 'autismo'
  | 'tdah'
  | 'saude-emocional'
  | 'parentalidade'
  | 'inclusao'
  | 'ambiente-escolar'
  | 'biblioteca-digital'
  | 'formacao-familiar'
  | 'atividades-praticas'
  | 'rede-de-apoio'
  | 'perguntas-frequentes'
  | 'area-das-familias'
  | 'area-administrativa'
  | 'indicadores';

export type PageGroup = 'eixos' | 'acervo' | 'gestao';

export interface PlatformPageMeta {
  id: PortalPageId;
  titulo: string;
  subtitulo: string;
  grupo: PageGroup;
  e: string;
  cor: 'coral' | 'sun' | 'mint' | 'sky' | 'lav' | 'pink';
  resumo: string;
}

export const PLATFORM_PAGES: PlatformPageMeta[] = [
  {
    id: 'desenvolvimento-infantil',
    titulo: 'Desenvolvimento infantil',
    subtitulo: 'Etapas do desenvolvimento e orientações',
    grupo: 'eixos',
    e: '🌱',
    cor: 'mint',
    resumo: 'Marcos por faixa etária (revisão CDC), sinais de alerta e estímulos recomendados.',
  },
  {
    id: 'autismo',
    titulo: 'Autismo',
    subtitulo: 'Informação e apoio familiar',
    grupo: 'eixos',
    e: '🧩',
    cor: 'lav',
    resumo: 'Compreendendo o espectro, comunicação alternativa (CAA), rotina visual e direitos.',
  },
  {
    id: 'tdah',
    titulo: 'TDAH',
    subtitulo: 'Organização, atenção e funcionamento executivo',
    grupo: 'eixos',
    e: '⚡',
    cor: 'sun',
    resumo: 'Estratégias práticas para foco, memória operacional, controle de impulsos e rotina.',
  },
  {
    id: 'saude-emocional',
    titulo: 'Saúde emocional',
    subtitulo: 'Ansiedade, emoções e autorregulação',
    grupo: 'eixos',
    e: '💗',
    cor: 'coral',
    resumo: 'Diferença entre birra e crise, manejo da ansiedade infantil e acolhimento do cuidador.',
  },
  {
    id: 'parentalidade',
    titulo: 'Parentalidade',
    subtitulo: 'Educação, limites e comunicação',
    grupo: 'eixos',
    e: '🤝',
    cor: 'pink',
    resumo: 'Limites com afeto, controle parental saudável de telas (SBP) e combinados diários.',
  },
  {
    id: 'inclusao',
    titulo: 'Inclusão',
    subtitulo: 'Direitos e acessibilidade',
    grupo: 'eixos',
    e: '⚖️',
    cor: 'sky',
    resumo: 'Leis brasileiras (12.764/12, LBI, CIPTEA, BPC), acessibilidade e encaminhamentos.',
  },
  {
    id: 'ambiente-escolar',
    titulo: 'Ambiente escolar',
    subtitulo: 'Relação entre família e escola',
    grupo: 'eixos',
    e: '🏫',
    cor: 'sun',
    resumo: 'PEI, adaptações pedagógicas, profissional de apoio e roteiro para reuniões escolares.',
  },
  {
    id: 'biblioteca-digital',
    titulo: 'Acervo de aprendizagem',
    subtitulo: 'Artigos, livros e materiais educativos',
    grupo: 'acervo',
    e: '📚',
    cor: 'sky',
    resumo: 'Acervo unificado com artigos, livros indicados, estudos técnicos, cartilhas e vídeos.',
  },
  {
    id: 'formacao-familiar',
    titulo: 'Formação familiar',
    subtitulo: 'Cursos e oficinas',
    grupo: 'acervo',
    e: '🎓',
    cor: 'lav',
    resumo: 'Oficinas temáticas, rodas de conversa, trilhas guiadas e agenda de encontros.',
  },
  {
    id: 'atividades-praticas',
    titulo: 'Atividades práticas',
    subtitulo: 'Exercícios educativos para responsáveis',
    grupo: 'acervo',
    e: '🧩',
    cor: 'mint',
    resumo: 'Exercícios práticos passo a passo para aplicar limites, calma, foco e vínculo em casa.',
  },
  {
    id: 'rede-de-apoio',
    titulo: 'Rede de apoio',
    subtitulo: 'Instituições e profissionais de referência',
    grupo: 'acervo',
    e: '🏥',
    cor: 'coral',
    resumo: 'Serviços públicos (CER, CAPS, CRAS), escuta 24h (CVV), conselhos e equipe clínica.',
  },
  {
    id: 'perguntas-frequentes',
    titulo: 'Perguntas frequentes',
    subtitulo: 'Orientações gerais',
    grupo: 'acervo',
    e: '💬',
    cor: 'pink',
    resumo: 'Respostas diretas sobre avaliação, terapias, escola, rotina e uso do portal.',
  },
  {
    id: 'area-das-familias',
    titulo: 'Área das famílias',
    subtitulo: 'Materiais individualizados, quando apropriado',
    grupo: 'gestao',
    e: '👨‍👩‍👧',
    cor: 'mint',
    resumo: 'Espaço com orientações enviadas para sua conta, trilhas personalizadas e metas.',
  },
  {
    id: 'area-administrativa',
    titulo: 'Área administrativa',
    subtitulo: 'Gestão e publicação de conteúdos',
    grupo: 'gestao',
    e: '🛠️',
    cor: 'lav',
    resumo: 'Painel de gestão para publicação com Copiloto IA, agendamentos e materiais.',
  },
  {
    id: 'indicadores',
    titulo: 'Indicadores',
    subtitulo: 'Acompanhamento do alcance educacional',
    grupo: 'gestao',
    e: '📊',
    cor: 'sky',
    resumo: 'Métricas reais de alcance educacional por página, acervo publicado e engajamento.',
  },
];

export interface LivroRecomendado {
  id: string;
  titulo: string;
  autor: string;
  area: AreaId;
  publico: string;
  resumo: string;
  porQueLer: string;
}

export const LIVROS_RECOMENDADOS: LivroRecomendado[] = [
  {
    id: 'liv-cerebro-crianca',
    titulo: 'O Cérebro da Criança',
    autor: 'Daniel J. Siegel & Tina Payne Bryson',
    area: 'psicologia',
    publico: 'Pais e cuidadores (2 a 12 anos)',
    resumo: 'Explica em linguagem acessível como o cérebro infantil amadurece e como transformar crises em oportunidades de conexão e autorregulação.',
    porQueLer: 'Ajuda a entender por que sermões não funcionam no pico da emoção e traz estratégias visuais.',
  },
  {
    id: 'liv-disciplina-sem-drama',
    titulo: 'Disciplina Sem Drama',
    autor: 'Daniel J. Siegel & Tina Payne Bryson',
    area: 'psicologia',
    publico: 'Famílias em busca de limites com afeto',
    resumo: 'Mostra como colocar limites firmes e respeitosos sem recorrer a gritos, ameaças ou castigos que desconectam.',
    porQueLer: 'Base prática para estabelecer combinados consistentes em casa.',
  },
  {
    id: 'liv-mundo-singular',
    titulo: 'Mundo Singular: Entenda o Autismo',
    autor: 'Ana Beatriz Barbosa Silva, Mayra Bonifácio Gaiato & Leandro Thadeu Reveles',
    area: 'neurodiversidade',
    publico: 'Famílias e educadores',
    resumo: 'Apresenta os sinais precoces do TEA, formas de comunicação e o papel decisivo da parceria entre família, clínica e escola.',
    porQueLer: 'Introdução acolhedora em português para os primeiros passos após suspeita ou diagnóstico.',
  },
  {
    id: 'liv-mente-inquieta',
    titulo: 'Mentes Inquietas: TDAH — Desatenção, Hiperatividade e Impulsividade',
    autor: 'Ana Beatriz Barbosa Silva',
    area: 'neurodiversidade',
    publico: 'Pais, professores e familiares',
    resumo: 'Desmistifica o TDAH mostrando como o funcionamento executivo impacta a escola, o tempo e as relações cotidianas.',
    porQueLer: 'Ajuda a diferenciar desatenção neurológica de preguiça ou falta de esforço.',
  },
  {
    id: 'liv-alfabetizacao-brincar',
    titulo: 'A Criança e a Leitura: Brincando com Sons e Histórias',
    autor: 'Referência Psicopedagógica Ludicamente',
    area: 'psicopedagogia',
    publico: '3 a 8 anos (pré-escola ao 2º ano)',
    resumo: 'Guia prático de consciência fonológica com jogos orais, rimas e leitura compartilhada sem pressão escolar precoce.',
    porQueLer: 'Fortalece pré-requisitos da alfabetização dentro da rotina doméstica.',
  },
  {
    id: 'liv-infancia-livre-consumo',
    titulo: 'Menos Telas, Mais Brincadeiras',
    autor: 'Síntese SBP & Guia Ludicamente',
    area: 'brincar',
    publico: 'Todas as idades (0 a 17 anos)',
    resumo: 'Reúne acordos familiares de controle parental, proteção do sono e repertório de brincadeiras analógicas de baixo custo.',
    porQueLer: 'Substitui a proibição abrupta por acordos claros e alternativas envolventes.',
  },
];

export interface OficinaCurso {
  id: string;
  titulo: string;
  formato: 'Oficina prática' | 'Curso modular' | 'Roda de conversa';
  carga: string;
  publico: string;
  area: AreaId;
  resumo: string;
  modulos: string[];
  rotaRelacionada: string;
}

export const OFICINAS_CURSOS: OficinaCurso[] = [
  {
    id: 'form-controle-parental',
    titulo: 'Controle Parental Saudável e Limites de Telas',
    formato: 'Curso modular',
    carga: '4 encontros · 45 min cada',
    publico: 'Responsáveis por crianças de 2 a 14 anos',
    area: 'psicologia',
    resumo: 'Como configurar acordos de tempo, filtrar estímulos rápidos e fazer transições tranquilas ao desligar dispositivos.',
    modulos: [
      'Módulo 1: O que a ciência (SBP/OMS) recomenda por idade',
      'Módulo 2: Combinados visuais e uso do Timer Visual antes de desligar',
      'Módulo 3: Como substituir vídeos curtos por brincadeiras curtas de 15 minutos',
      'Módulo 4: Proteção do sono e segurança digital na pré-adolescência',
    ],
    rotaRelacionada: 'estudo:est-telas-sbp',
  },
  {
    id: 'form-tea-casa',
    titulo: 'Primeiros Passos no Autismo: Rotina e Comunicação em Casa',
    formato: 'Oficina prática',
    carga: '3 módulos práticos',
    publico: 'Famílias em investigação ou pós-diagnóstico de TEA',
    area: 'neurodiversidade',
    resumo: 'Construção de pranchas de comunicação alternativa (CAA), quadro Primeiro-Depois e prevenção de sobrecargas sensoriais.',
    modulos: [
      'Módulo 1: Entendendo comunicação receptiva e expressiva',
      'Módulo 2: Montando sua primeira Rotina Visual em casa',
      'Módulo 3: Prevenção e acolhimento de crises e shutdown',
    ],
    rotaRelacionada: 'artigo:tea',
  },
  {
    id: 'form-tdah-executivo',
    titulo: 'Oficina de Organização e Funções Executivas no TDAH',
    formato: 'Oficina prática',
    carga: '2 horas · Roteiro aplicável',
    publico: 'Pais e cuidadores de crianças e jovens com TDAH',
    area: 'psicopedagogia',
    resumo: 'Divisão de tarefas em microetapas, checklists visuais de mochila/deveres e reforço positivo imediato.',
    modulos: [
      'Módulo 1: Memória operacional e por que instruções longas falham',
      'Módulo 2: Estação de estudos sem distratores + blocos de 15 min',
      'Módulo 3: Parceria objetiva com a coordenação escolar',
    ],
    rotaRelacionada: 'artigo:tdah',
  },
  {
    id: 'form-escola-inclusiva',
    titulo: 'Roda de Conversa: PEI, Adaptações e Direitos Escolares',
    formato: 'Roda de conversa',
    carga: 'Encontro guiado · 60 min',
    publico: 'Famílias e professores da rede pública e privada',
    area: 'psicopedagogia',
    resumo: 'Como solicitar o Plano Educacional Individualizado (PEI), alinhar relatórios clínicos e garantir acessibilidade sem conflito.',
    modulos: [
      'Módulo 1: O que a Lei Brasileira de Inclusão assegura na escola',
      'Módulo 2: Como preparar a pauta da reunião com a professora',
      'Módulo 3: Exemplos concretos de adaptações de prova e ambiente',
    ],
    rotaRelacionada: 'familia:direitos',
  },
];

export interface AtividadePratica {
  id: string;
  titulo: string;
  idade: '2-5' | '6-9' | '10+' | 'todas';
  duracao: string;
  area: AreaId;
  objetivo: string;
  passos: string[];
  dicaControle: string;
}

export const ATIVIDADES_PRATICAS: AtividadePratica[] = [
  {
    id: 'prat-aviso-transicao',
    titulo: 'Ritual dos 5 Minutos Antes de Desligar a Tela',
    idade: 'todas',
    duracao: '5 min',
    area: 'psicologia',
    objetivo: 'Reduzir birras e choros na transição entre tela e rotina (banho, jantar, sono).',
    passos: [
      'Avise 5 minutos antes mostrando o Timer Visual do portal na cor verde.',
      'Agache na altura da criança e valide: "Falta pouco para terminar o desenho; quando tocar o sinal, guardamos."',
      'Nos 30 segundos finais, ofereça a próxima atividade concreta ("Quer ir ao banho pulando igual sapo ou andando de costas?").',
      'Elogie imediatamente quando ela entregar o aparelho.',
    ],
    dicaControle: 'Nunca puxe o aparelho de surpresa no meio de um vídeo sem aviso prévio.',
  },
  {
    id: 'prat-instrucao-unica',
    titulo: 'Treino da Instrução Única com Contato Visual',
    idade: '6-9',
    duracao: '10 min/dia',
    area: 'neurodiversidade',
    objetivo: 'Apoiar crianças com TDAH ou sobrecarga a concluírem combinados sem frustração.',
    passos: [
      'Desligue TV ou som antes de falar.',
      'Chame pelo nome e toque suavemente no ombro até haver contato ou atenção.',
      'Dê apenas UM passo claro ("Guarde os tênis na sapateira") em vez de três ordens juntas.',
      'Peça para a criança repetir com as próprias palavras e comemore ao concluir.',
    ],
    dicaControle: 'Para tarefas com mais de 2 passos, use cartões visuais no quadro de rotina.',
  },
  {
    id: 'prat-nomear-emocao',
    titulo: 'Diário Visual das Emoções Antes de Dormir',
    idade: '2-5',
    duracao: '8 min',
    area: 'psicologia',
    objetivo: 'Ampliar vocabulário emocional e fortalecer vínculo afetivo no fim do dia.',
    passos: [
      'Abra o Termômetro das Emoções junto com a criança na cama.',
      'Conte primeiro uma emoção sua do dia ("Hoje fiquei cansada no trabalho, mas fiquei feliz de brincar com você").',
      'Convide a criança a apontar como se sentiu na escola ou em casa.',
      'Feche com 3 ciclos de respiração da flor e da vela.',
    ],
    dicaControle: 'Não corrija nem julgue a emoção escolhida; todas são bem-vindas.',
  },
  {
    id: 'prat-estacao-estudo',
    titulo: 'Montando a Estação de Estudo Sem Distratores',
    idade: '6-9',
    duracao: '15 min',
    area: 'psicopedagogia',
    objetivo: 'Organizar o ambiente doméstico para melhorar foco e funções executivas na tarefa escolar.',
    passos: [
      'Escolham juntos uma mesa limpa apenas com lápis, borracha, caderno e garrafa de água.',
      'Deixem celular, controle de TV e jogos fora do campo de visão.',
      'Dividam a lição em blocos de 15 minutos com pausa motora de 3 minutos.',
      'Ao final, marquem o checklist na folha ou no portal.',
    ],
    dicaControle: 'Comece pela questão mais simples para gerar sensação de capacidade.',
  },
  {
    id: 'prat-contrato-digital',
    titulo: 'Acordo Familiar de Uso Saudável de Celular e Jogos',
    idade: '10+',
    duracao: '20 min',
    area: 'psicologia',
    objetivo: 'Construir responsabilidade digital compartilhada com pré-adolescentes e adolescentes.',
    passos: [
      'Listem juntos os horários livres da casa (refeições, 1h antes de dormir, dever de casa).',
      'Definam a janela diária permitida para jogos e vídeos (SBP: 2h a 3h para 11+ anos, sem prejuízo do sono).',
      'Estabeleçam onde os aparelhos dormem à noite (fora do quarto, carregando na sala).',
      'Assinem juntos o combinado e revisem todo domingo.',
    ],
    dicaControle: 'O exemplo dos adultos nas refeições é a regra mais poderosa.',
  },
  {
    id: 'prat-cantinho-calma',
    titulo: 'Criando o Cantinho da Regulação Sensorial',
    idade: 'todas',
    duracao: '25 min',
    area: 'brincar',
    objetivo: 'Oferecer um espaço seguro para desacelerar antes que o desconforto vire crise.',
    passos: [
      'Escolham um canto silencioso com almofada, manta macia e pouca luz.',
      'Incluam 2 ou 3 recursos escolhidos pela criança (pote da calma, livro, fone abafador ou bichinho).',
      'Apresente o espaço em um momento tranquilo — nunca como castigo.',
      'Combine um sinal visual ou palavra curta ("pausa") para quando ela precisar ir até lá.',
    ],
    dicaControle: 'Cantinho da calma é refúgio de autorregulação, jamais "cantinho do pensamento" punitivo.',
  },
];

export interface RedeApoioItem {
  id: string;
  nome: string;
  categoria: 'saude' | 'educacao' | 'direitos' | 'escuta';
  especialidade: string;
  cidade: string;
  contato: string;
  descricao: string;
}

export const REDE_APOIO_BASE: RedeApoioItem[] = [
  {
    id: 'rede-capsi',
    nome: 'CAPS / CAPS Infantil (Rede SUS)',
    categoria: 'saude',
    especialidade: 'Saúde Mental Infantojuvenil e Acolhimento em Crise',
    cidade: 'Rede Municipal de Saúde (Brasil)',
    contato: 'Acesso porta aberta (sem necessidade de encaminhamento prévio)',
    descricao: 'Atendimento multiprofissional gratuito pelo SUS para sofrimento psíquico intenso, ansiedade grave e crises comportamentais.',
  },
  {
    id: 'rede-aee',
    nome: 'Sala de Recursos Multifuncionais / AEE Escolar',
    categoria: 'educacao',
    especialidade: 'Atendimento Educacional Especializado e PEI',
    cidade: 'Escolas Públicas e Privadas (MEC)',
    contato: 'Solicitar na coordenação pedagógica da escola da criança',
    descricao: 'Responsável por construir o Plano Educacional Individualizado (PEI), adaptar materiais e articular o profissional de apoio escolar.',
  },
  {
    id: 'rede-cras',
    nome: 'CRAS — Centro de Referência de Assistência Social',
    categoria: 'direitos',
    especialidade: 'CadÚnico, BPC/LOAS e Orientação de Benefícios',
    cidade: 'Rede Socioassistencial Municipal',
    contato: 'Procure a unidade do CRAS mais próxima com documentos familiares',
    descricao: 'Porta de entrada para inscrição no Cadastro Único, orientação sobre BPC/LOAS e programas de apoio à família.',
  },
  {
    id: 'rede-defensoria',
    nome: 'Defensoria Pública & Ministério Público',
    categoria: 'direitos',
    especialidade: 'Garantia de Matrícula Inclusiva, Profissional de Apoio e Saúde',
    cidade: 'Comarcas Estaduais e Núcleos Regionais',
    contato: 'Atendimento gratuito mediante comprovação de necessidade ou prioridade legal',
    descricao: 'Auxilia famílias quando há negativa de matrícula, cobrança abusiva, falta de mediador escolar ou demora em terapias essenciais.',
  },
  {
    id: 'rede-cvv',
    nome: 'CVV — Centro de Valorização da Vida',
    categoria: 'escuta',
    especialidade: 'Apoio Emocional e Escuta Acolhedora 24h para Cuidadores',
    cidade: 'Nacional (Todo o Brasil)',
    contato: 'Ligue 188 (gratuito, sigiloso, 24 horas) · cvv.org.br',
    descricao: 'Escuta ativa e sem julgamentos para mães, pais e cuidadores em momentos de esgotamento emocional intenso.',
  },
];

export const AMBIENTE_ESCOLAR_GUIA = {
  etapasReuniao: [
    {
      fase: 'Antes da reunião',
      titulo: 'Organize um resumo curto de 1 página',
      itens: [
        'Como a criança aprende melhor (apoio visual, instruções curtas, exemplos concretos).',
        'O que costuma desregular ou cansar (barulho alto, troca rápida de atividade, leitura em voz alta sem aviso).',
        'O que acalma e ajuda a retomar o foco (pausa de 2 minutos, sentar perto da professora, elogio específico).',
      ],
    },
    {
      fase: 'Durante a conversa',
      titulo: 'Construam combinados práticos (PEI)',
      itens: [
        'Peça adaptações objetivas: enunciados mais curtos, mais tempo nas atividades e lugar com menos distrações.',
        'Alinhem um canal rápido de comunicação semanal (agenda ou bilhete sem foco apenas em queixas).',
        'Quando houver laudo ou necessidade comprovada, verifique a previsão do Profissional de Apoio Escolar (LBI).',
      ],
    },
    {
      fase: 'Em casa',
      titulo: 'Espelhe a previsibilidade da escola',
      itens: [
        'Use a ferramenta Rotina Visual para preparar a mochila na noite anterior.',
        'Divida tarefas de casa em blocos de 10 a 20 minutos com pausas curtas.',
        'Celebre o esforço de tentar — nunca compare a criança com colegas de turma.',
      ],
    },
  ],
  direitosChave: [
    'Nenhuma escola (pública ou particular) pode recusar matrícula por autismo, TDAH ou deficiência (Lei 13.146/2015).',
    'É proibida qualquer cobrança adicional na mensalidade para cobrir adaptações ou apoio inclusivo.',
    'O Plano Educacional Individualizado (PEI) deve registrar metas e estratégias acessíveis ao estudante.',
  ],
};

export const FUNCIONAMENTO_EXECUTIVO_DICAS = [
  {
    titulo: 'Memória operacional',
    e: '🧠',
    comoAjuda: 'Instruções de 1 passo por vez + lista visual visível na parede ou mesa evitam esquecimentos no meio da tarefa.',
  },
  {
    titulo: 'Gestão do tempo',
    e: '⏳',
    comoAjuda: 'O cérebro com TDAH percebe o tempo como "agora" ou "depois". O Timer Visual torna o tempo concreto e visível.',
  },
  {
    titulo: 'Controle de impulsos',
    e: '🚦',
    comoAjuda: 'Combinados prévios curtos e brincadeiras de parar/esperar ("Estátua", "Seu mestre mandou") treinam o freio sem punição.',
  },
  {
    titulo: 'Iniciação de tarefas',
    e: '🚀',
    comoAjuda: 'Quebrar uma lição grande em 3 partes pequenas e começar pela mais fácil reduz a paralisia inicial.',
  },
];

export const CONTROLE_PARENTAL_FAIXAS = [
  {
    faixa: 'Menores de 2 anos',
    limite: 'Evitar telas (exceto videochamadas com familiares)',
    foco: 'Interação cara a cara, músicas, objetos concretos e exploração motora segura.',
  },
  {
    faixa: '2 a 5 anos',
    limite: 'Até 1 hora/dia com mediação adulta',
    foco: 'Conteúdos calmos e sem anúncios rápidos; conversar sobre o que estão vendo juntos.',
  },
  {
    faixa: '6 a 10 anos',
    limite: '1 a 2 horas/dia com supervisão ativa',
    foco: 'Controle de privacidade, horários fixos fora das refeições e 1h sem telas antes de dormir.',
  },
  {
    faixa: '11 a 18 anos',
    limite: '2 a 3 horas/dia em acordo compartilhado',
    foco: 'Diálogo sobre riscos digitais, proteção do sono, atividade física e equilíbrio social.',
  },
];

export interface FaqCategorizadoItem {
  categoria: 'Portal e atendimento' | 'Desenvolvimento e diagnósticos' | 'Escola e direitos' | 'Rotina e controle parental';
  pergunta: string;
  resposta: string;
}

export const FAQ_CATEGORIZADO: FaqCategorizadoItem[] = [
  {
    categoria: 'Portal e atendimento',
    pergunta: 'Este portal substitui avaliação psicológica ou psicopedagógica?',
    resposta: 'Não. O conteúdo do Ludicamente tem caráter educativo e orientador para o dia a dia das famílias, servindo como complemento — e não substituto — ao acompanhamento clínico.',
  },
  {
    categoria: 'Portal e atendimento',
    pergunta: 'Como funciona o agendamento pelo site ou pelo Ludi IA?',
    resposta: 'Você escolhe o tipo de atendimento, data e horário livre (em Família → Agenda ou diretamente no chat do Ludi IA) e recebe um código LUD-XXXXXX para consultar, remarcar ou cancelar.',
  },
  {
    categoria: 'Portal e atendimento',
    pergunta: 'Como o Ludi IA responde às dúvidas das famílias?',
    resposta: 'Ele consulta os artigos, estudos científicos (SBP, CDC, ASHA, NDBI) e cartilhas publicados aqui no portal para responder de forma acolhedora e citar as páginas recomendadas.',
  },
  {
    categoria: 'Desenvolvimento e diagnósticos',
    pergunta: 'Preciso esperar um diagnóstico fechado para começar a estimular meu filho?',
    resposta: 'Não. A intervenção e os ajustes na rotina podem começar assim que aparecem sinais de atraso na fala, socialização, aprendizagem ou regulação emocional.',
  },
  {
    categoria: 'Desenvolvimento e diagnósticos',
    pergunta: 'Usar prancha com figuras (CAA) vai fazer a criança deixar de falar?',
    resposta: 'Não. Revisões científicas mostram que a Comunicação Aumentativa e Alternativa reduz a frustração e frequentemente estimula o surgimento de mais vocalizações e palavras.',
  },
  {
    categoria: 'Desenvolvimento e diagnósticos',
    pergunta: 'Toda criança agitada ou distraída tem TDAH?',
    resposta: 'Não. Sono insuficiente, excesso de telas rápidas, ansiedade ou dificuldades escolares também geram inquietação. O diagnóstico considera múltiplos ambientes e impacto contínuo.',
  },
  {
    categoria: 'Escola e direitos',
    pergunta: 'A escola particular pode cobrar taxa extra por profissional de apoio ou adaptação?',
    resposta: 'Não. A Lei Brasileira de Inclusão (Lei 13.146/2015) proíbe recusa de matrícula e qualquer cobrança adicional relacionada à deficiência ou ao autismo.',
  },
  {
    categoria: 'Escola e direitos',
    pergunta: 'O que é o PEI e quem participa da construção?',
    resposta: 'É o Plano Educacional Individualizado, que define objetivos e adaptações pedagógicas para o estudante. Deve ser construído em diálogo entre professores, coordenação, família e equipe clínica.',
  },
  {
    categoria: 'Rotina e controle parental',
    pergunta: 'Como tirar a tela sem gerar briga todos os dias?',
    resposta: 'Combine o tempo antes de iniciar, use o Timer Visual para dar previsibilidade nos últimos minutos e ofereça uma opção lúdica concreta logo após desligar.',
  },
  {
    categoria: 'Rotina e controle parental',
    pergunta: 'Onde ficam salvas as metas e anotações de "Minha jornada"?',
    resposta: 'Ficam guardadas localmente no navegador do seu aparelho. Já os materiais individualizados da "Área das famílias" são acessados com segurança via conta Google verificada.',
  },
];
