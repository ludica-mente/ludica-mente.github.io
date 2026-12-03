// Dados oficiais do portal Ludicamente, Orientação Parental (migrados integralmente + Estudos & Documentos)
export type AreaId = "psicologia" | "psicopedagogia" | "neurodiversidade" | "brincar";

export interface BlocoConteudo {
  tipo: "p" | "h" | "ul" | "dica";
  texto?: string;
  itens?: string[];
}

export interface ArtigoItem {
  id: string;
  area: AreaId;
  e: string;
  titulo: string;
  idade: string;
  resumo: string;
  blocos: Array<["p" | "h" | "dica", string] | ["ul", string[]]>;
}

export interface EstudoItem {
  id: string;
  area: AreaId;
  titulo: string;
  autor: string;
  ano: string;
  fonte: string;
  resumo: string;
  tags: string;
  conteudo: string;
}

export interface CartilhaItem {
  id: string;
  area: AreaId;
  e: string;
  titulo: string;
  resumo: string;
  blocos?: Array<["p" | "h" | "dica", string] | ["ul", string[]]>;
  gerada?: boolean;
}

export const AREAS = {
  "psicologia": {
    "nome": "Psicologia",
    "e": "💗",
    "cor": "coral",
    "hex": "#E8604F",
    "desc": "Emoções, comportamento, vínculo e cuidado com quem cuida."
  },
  "psicopedagogia": {
    "nome": "Psicopedagogia",
    "e": "📚",
    "cor": "sun",
    "hex": "#E0921A",
    "desc": "Como a criança aprende — e como ajudar em casa, brincando."
  },
  "neurodiversidade": {
    "nome": "Neurodiversidade",
    "e": "♾️",
    "cor": "lav",
    "hex": "#7E5CE0",
    "desc": "Autismo, TDAH e outras formas de ser e perceber o mundo."
  },
  "brincar": {
    "nome": "Brincar",
    "e": "🧸",
    "cor": "mint",
    "hex": "#1E9C74",
    "desc": "Brincadeiras simples que ensinam, acalmam e aproximam."
  }
} as const;
export const ARTIGOS: ArtigoItem[] = [
  {
    "id": "crise",
    "area": "psicologia",
    "e": "🌋",
    "titulo": "Quando a emoção transborda",
    "idade": "Todas as idades",
    "resumo": "Birra ou crise? Entenda a diferença e saiba o que fazer antes, durante e depois.",
    "blocos": [
      [
        "p",
        "Toda criança tem momentos em que a emoção fica maior do que ela consegue segurar. Isso não é falta de educação: o cérebro dela ainda está aprendendo a se acalmar — e aprende com a gente."
      ],
      [
        "h",
        "Birra ou crise?"
      ],
      [
        "ul",
        [
          "Na birra, a criança quer alguma coisa e costuma observar a sua reação. Quando consegue o que quer ou muda o foco, passa rápido.",
          "Na crise (também chamada de desregulação), ela perdeu o controle: pode não ouvir, chorar muito, se jogar ou se machucar. Não é escolha — é sobrecarga."
        ]
      ],
      [
        "h",
        "Durante a crise"
      ],
      [
        "ul",
        [
          "Garanta a segurança: afaste objetos perigosos e outras pessoas.",
          "Fale pouco, com voz baixa e calma. Menos palavras ajudam mais.",
          "Diminua os estímulos: luz forte, barulho, gente olhando.",
          "Fique por perto, sem forçar abraço ou contato.",
          "Não é hora de ensinar nem de dar sermão."
        ]
      ],
      [
        "h",
        "Depois que passar"
      ],
      [
        "ul",
        [
          "Ofereça água, colo ou um tempo de descanso.",
          "Quando ela estiver calma, converse com poucas palavras: \"Você ficou muito bravo. Já passou. Eu estou aqui.\"",
          "Pense no que veio antes: fome, sono, barulho, mudança na rotina?"
        ]
      ],
      [
        "h",
        "Antes (prevenção)"
      ],
      [
        "ul",
        [
          "Avise as mudanças com antecedência.",
          "Use uma rotina visual (tem a ferramenta Rotina visual em \"Com a criança\").",
          "Observe os primeiros sinais — mãos agitadas, choro baixinho, querer fugir — e ofereça ajuda cedo."
        ]
      ],
      [
        "dica",
        "Se as crises forem frequentes, longas ou com risco de machucar, converse com a equipe que acompanha a criança. Juntos dá para entender o que provoca as crises."
      ]
    ]
  },
  {
    "id": "nomear",
    "area": "psicologia",
    "e": "🏷️",
    "titulo": "Dar nome ao que se sente",
    "idade": "2 a 10 anos",
    "resumo": "Crianças que conseguem nomear emoções se acalmam com mais facilidade. Veja como ensinar no dia a dia.",
    "blocos": [
      [
        "p",
        "Antes de controlar uma emoção, a criança precisa reconhecê-la. Quando a gente dá nome ao que ela sente, o sentimento fica menos assustador."
      ],
      [
        "h",
        "Como fazer"
      ],
      [
        "ul",
        [
          "Narre as emoções: \"Você está triste porque o passeio acabou.\"",
          "Fale das suas também: \"A mamãe está cansada, vou respirar um pouco.\"",
          "Use livros, desenhos e bonecos para conversar sobre sentimentos.",
          "Aceite todas as emoções — o que a gente orienta é o comportamento: \"Pode ficar com raiva. Bater, não.\""
        ]
      ],
      [
        "h",
        "Para quem ainda não fala"
      ],
      [
        "ul",
        [
          "Use figuras de carinhas ou cartões de emoções para a criança apontar.",
          "Observe o corpo: ela também se comunica pelo movimento, pelo choro e pelo olhar."
        ]
      ],
      [
        "dica",
        "Experimente o Termômetro das emoções, em \"Com a criança\", para brincar de reconhecer sentimentos juntos."
      ]
    ]
  },
  {
    "id": "ansiedade",
    "area": "psicologia",
    "e": "🌧️",
    "titulo": "Ansiedade na infância",
    "idade": "4 a 17 anos",
    "resumo": "Sentir medo faz parte da vida. Mas, quando ele atrapalha a rotina, merece atenção.",
    "blocos": [
      [
        "p",
        "Sentir medo é natural e até protege. A ansiedade preocupa quando é muito forte, dura muito tempo ou impede a criança de fazer coisas da idade, como ir à escola, dormir sozinha ou brincar com outras crianças."
      ],
      [
        "h",
        "Sinais que merecem atenção"
      ],
      [
        "ul",
        [
          "Dor de barriga ou de cabeça frequente, sem causa médica.",
          "Preocupação demais, muitas perguntas do tipo \"e se...?\".",
          "Dificuldade para dormir, pesadelos.",
          "Fugir de lugares, pessoas ou situações.",
          "Irritação e choro fácil."
        ]
      ],
      [
        "h",
        "Como ajudar"
      ],
      [
        "ul",
        [
          "Escute sem diminuir: evite dizer \"isso é bobagem\".",
          "Acolha e encoraje: \"Eu sei que dá medo. Você consegue tentar um pouquinho.\"",
          "Enfrentem o medo aos poucos, em passos pequenos, em vez de fugir sempre.",
          "Ensine a respirar: cheirar a flor (puxar o ar) e soprar a vela (soltar o ar).",
          "Cuide do sono e diminua as telas à noite."
        ]
      ],
      [
        "dica",
        "Se os sinais duram semanas e atrapalham o dia a dia, procure uma avaliação psicológica."
      ]
    ]
  },
  {
    "id": "limites",
    "area": "psicologia",
    "e": "🤝",
    "titulo": "Limites com afeto",
    "idade": "2 a 12 anos",
    "resumo": "Dá para ser firme e carinhoso ao mesmo tempo. Limite claro traz segurança.",
    "blocos": [
      [
        "p",
        "Limite não é castigo: é uma forma de mostrar à criança como o mundo funciona e de deixá-la segura. Ela precisa saber o que esperar de nós."
      ],
      [
        "h",
        "Dicas práticas"
      ],
      [
        "ul",
        [
          "Combine poucas regras, claras e possíveis de cumprir.",
          "Diga o que fazer, e não só o que não fazer: \"Ande devagar\" funciona melhor que \"Não corre!\".",
          "Ofereça escolhas: \"Quer escovar os dentes antes ou depois de vestir o pijama?\"",
          "Seja constante: o que vale hoje, vale amanhã.",
          "Elogie o esforço e os bons momentos — a criança repete aquilo que recebe atenção."
        ]
      ],
      [
        "h",
        "Evite"
      ],
      [
        "ul",
        [
          "Gritos, ameaças e palmadas: ensinam medo, não autocontrole.",
          "Prometer castigos que você não vai cumprir."
        ]
      ],
      [
        "dica",
        "Ninguém acerta sempre. Se perdeu a paciência, peça desculpas — isso também ensina."
      ]
    ]
  },
  {
    "id": "cuidador",
    "area": "psicologia",
    "e": "🫶",
    "titulo": "E quem cuida de quem cuida?",
    "idade": "Para os responsáveis",
    "resumo": "O seu bem-estar também faz parte do cuidado com a criança.",
    "blocos": [
      [
        "p",
        "Cuidar de uma criança que precisa de mais apoio cansa. É comum sentir culpa, medo, solidão e exaustão. Isso não faz de você uma mãe, um pai ou um cuidador pior — faz de você humano."
      ],
      [
        "h",
        "Pequenos cuidados que fazem diferença"
      ],
      [
        "ul",
        [
          "Peça e aceite ajuda de familiares e amigos.",
          "Separe alguns minutos do dia só para você, nem que sejam 10.",
          "Converse com outras famílias que vivem algo parecido.",
          "Durma e coma o melhor que puder.",
          "Comemore as pequenas conquistas — as suas também."
        ]
      ],
      [
        "h",
        "Procure ajuda se"
      ],
      [
        "ul",
        [
          "A tristeza ou o cansaço não passam.",
          "Você sente que não dá mais conta.",
          "Perdeu o interesse pelas coisas de que gostava."
        ]
      ],
      [
        "dica",
        "Você pode procurar a Unidade Básica de Saúde da sua cidade. Em momentos difíceis, o CVV atende pelo telefone 188, 24 horas, de graça. Pedir ajuda é um ato de cuidado."
      ]
    ]
  },
  {
    "id": "aprender",
    "area": "psicopedagogia",
    "e": "🍎",
    "titulo": "Aprender brincando no dia a dia",
    "idade": "2 a 10 anos",
    "resumo": "A casa é cheia de oportunidades de aprendizado — sem precisar de material caro.",
    "blocos": [
      [
        "p",
        "A criança aprende melhor quando está envolvida e se divertindo. Tarefas simples da rotina viram ótimas atividades."
      ],
      [
        "h",
        "Ideias para hoje"
      ],
      [
        "ul",
        [
          "Na cozinha: contar colheres, separar frutas por cor, ler a receita juntos.",
          "No mercado: procurar letras nas embalagens, comparar o que é maior e o que é menor.",
          "Guardando roupas: separar por tipo, formar os pares de meias.",
          "Na rua: contar carros vermelhos, ler placas, procurar formas.",
          "Na hora do banho: afunda ou flutua? Cheio ou vazio?"
        ]
      ],
      [
        "dica",
        "Faça menos \"perguntas de prova\" (\"Que cor é essa?\") e mais conversa (\"Olha que vermelho bonito esse tomate!\")."
      ]
    ]
  },
  {
    "id": "estudos",
    "area": "psicopedagogia",
    "e": "⏰",
    "titulo": "Rotina de estudos em casa",
    "idade": "6 a 14 anos",
    "resumo": "Pouco tempo, todo dia, do jeito certo, rende mais que horas de briga.",
    "blocos": [
      [
        "h",
        "Organizando"
      ],
      [
        "ul",
        [
          "Escolha sempre o mesmo horário e o mesmo lugar, com pouca distração.",
          "Divida a tarefa em partes pequenas, com pausas curtas.",
          "Use um cronômetro: de 10 a 20 minutos de foco e 5 de descanso (ajuste à idade).",
          "Comece pelo mais fácil para ganhar confiança.",
          "Deixe à vista só o material que vai usar."
        ]
      ],
      [
        "h",
        "O seu papel"
      ],
      [
        "ul",
        [
          "Ajude a organizar, mas deixe a criança tentar sozinha.",
          "Valorize o esforço, e não só a nota.",
          "Se a tarefa vira briga todo dia, converse com a escola e com a equipe."
        ]
      ],
      [
        "dica",
        "Baixe a cartilha \"Rotina de estudos em casa\" em \"Aprender\", no filtro 📥 Baixar, e cole na geladeira."
      ]
    ]
  },
  {
    "id": "leitura",
    "area": "psicopedagogia",
    "e": "🔤",
    "titulo": "A leitura começa antes de ler",
    "idade": "3 a 7 anos",
    "resumo": "Brincar com os sons das palavras prepara o caminho para a alfabetização.",
    "blocos": [
      [
        "p",
        "Consciência fonológica é perceber que as palavras são feitas de sons. Ela ajuda muito na alfabetização e pode ser trabalhada com brincadeiras."
      ],
      [
        "h",
        "Brincadeiras com sons"
      ],
      [
        "ul",
        [
          "Rimas: \"O que rima com pão? Mão, chão, avião!\"",
          "Bater palmas para as sílabas: ca-va-lo (3 palmas).",
          "Adivinha do primeiro som: \"Que coisa aqui em casa começa com /mmm/?\"",
          "Ler histórias todos os dias, mostrando as figuras e apontando as palavras.",
          "Cantar músicas e parlendas."
        ]
      ],
      [
        "dica",
        "Se a criança continua com muita dificuldade com sons e letras depois dos 7 anos, vale uma avaliação psicopedagógica."
      ]
    ]
  },
  {
    "id": "atencao",
    "area": "psicopedagogia",
    "e": "🎯",
    "titulo": "Atenção e concentração",
    "idade": "4 a 14 anos",
    "resumo": "Como ajudar a criança a manter o foco sem desgastar a relação.",
    "blocos": [
      [
        "h",
        "Em casa"
      ],
      [
        "ul",
        [
          "Dê uma instrução de cada vez, olhando nos olhos.",
          "Peça para ela repetir o que entendeu.",
          "Use listas e quadros com figuras para tarefas com várias etapas.",
          "Desligue a TV e diminua o barulho durante as atividades.",
          "Movimente-se: pausas com pulos e alongamento ajudam a voltar ao foco."
        ]
      ],
      [
        "h",
        "Jogos que treinam a atenção"
      ],
      [
        "ul",
        [
          "Jogo da memória",
          "Jogo dos sete erros",
          "Quebra-cabeça",
          "Seu mestre mandou",
          "Estátua"
        ]
      ],
      [
        "dica",
        "Telas muito rápidas por muito tempo dificultam atividades mais lentas, como a leitura. Combine o tempo de tela de acordo com a idade."
      ]
    ]
  },
  {
    "id": "escola",
    "area": "psicopedagogia",
    "e": "🏫",
    "titulo": "Família e escola: uma parceria",
    "idade": "Todas as idades",
    "resumo": "Quando a casa e a escola falam a mesma língua, a criança avança mais.",
    "blocos": [
      [
        "ul",
        [
          "Converse com a professora no início do ano sobre como o seu filho aprende melhor.",
          "Compartilhe relatórios e orientações da equipe de saúde, se você quiser.",
          "Pergunte sobre adaptações: atividades adaptadas, mais tempo nas provas, profissional de apoio quando necessário.",
          "Combinem estratégias iguais em casa e na escola.",
          "Anote conquistas e dificuldades para levar nas consultas."
        ]
      ],
      [
        "dica",
        "O Centro de Reabilitação pode enviar um Protocolo de Observação Escolar para a escola preencher. Pergunte à equipe."
      ]
    ]
  },
  {
    "id": "neuro",
    "area": "neurodiversidade",
    "e": "🌈",
    "titulo": "O que é neurodiversidade?",
    "idade": "Para todos",
    "resumo": "Cérebros funcionam de jeitos diferentes. E está tudo bem ser diferente.",
    "blocos": [
      [
        "p",
        "Neurodiversidade é a ideia de que existem várias formas de o cérebro funcionar, perceber o mundo e aprender. Autismo, TDAH, dislexia e outras condições fazem parte dessa diversidade."
      ],
      [
        "p",
        "Isso não quer dizer que não existam dificuldades. Quer dizer que o objetivo do cuidado não é \"consertar\" a pessoa, e sim dar apoio para que ela se desenvolva, tenha autonomia e qualidade de vida — do jeito dela."
      ],
      [
        "h",
        "Na prática"
      ],
      [
        "ul",
        [
          "Valorize os interesses e as habilidades da criança.",
          "Adapte o ambiente, e não só a criança.",
          "Respeite o jeito dela de se comunicar, brincar e se acalmar.",
          "Fale sobre a condição com naturalidade, inclusive com ela."
        ]
      ]
    ]
  },
  {
    "id": "tea",
    "area": "neurodiversidade",
    "e": "🧩",
    "titulo": "Autismo: entendendo o espectro",
    "idade": "Para todos",
    "resumo": "Cada pessoa autista é única. Conheça sinais e formas de apoio.",
    "blocos": [
      [
        "p",
        "O Transtorno do Espectro Autista (TEA) é uma condição do neurodesenvolvimento que afeta a comunicação, a interação social e o comportamento. Por ser um espectro, cada pessoa precisa de níveis diferentes de apoio."
      ],
      [
        "h",
        "Sinais que podem aparecer"
      ],
      [
        "ul",
        [
          "Pouco contato visual ou pouca resposta quando é chamada pelo nome.",
          "Atraso ou diferença na fala.",
          "Interesses muito intensos e específicos.",
          "Movimentos repetitivos, como balançar o corpo ou bater as mãos.",
          "Muita dificuldade com mudanças.",
          "Sensibilidade a sons, texturas, cheiros ou luzes."
        ]
      ],
      [
        "h",
        "Como apoiar"
      ],
      [
        "ul",
        [
          "Rotina previsível e aviso antes das mudanças.",
          "Comunicação com apoio visual (figuras, gestos).",
          "Respeitar os momentos de pausa.",
          "Usar os interesses da criança para ensinar.",
          "Intervenção precoce: quanto antes começar, melhor."
        ]
      ],
      [
        "dica",
        "Os sinais sozinhos não fecham diagnóstico. Só uma avaliação profissional pode confirmar."
      ]
    ]
  },
  {
    "id": "tdah",
    "area": "neurodiversidade",
    "e": "⚡",
    "titulo": "TDAH: muito além da agitação",
    "idade": "Para todos",
    "resumo": "Desatenção, impulsividade e agitação que atrapalham a vida em mais de um lugar.",
    "blocos": [
      [
        "p",
        "O Transtorno de Déficit de Atenção e Hiperatividade (TDAH) afeta a atenção, o controle dos impulsos e o nível de agitação. Não é falta de limite nem preguiça."
      ],
      [
        "h",
        "Pode aparecer como"
      ],
      [
        "ul",
        [
          "Esquecer e perder coisas com frequência.",
          "Dificuldade para terminar tarefas.",
          "Falar muito, interromper, agir sem pensar.",
          "Dificuldade de esperar a vez.",
          "Inquietação constante."
        ]
      ],
      [
        "h",
        "O que ajuda"
      ],
      [
        "ul",
        [
          "Rotina e combinados com apoio visual.",
          "Tarefas curtas, com pausas.",
          "Elogio logo em seguida e bem específico: \"Você guardou todos os brinquedos!\"",
          "Atividade física regular.",
          "Parceria com a escola."
        ]
      ],
      [
        "dica",
        "Para o diagnóstico, os sinais precisam aparecer em mais de um ambiente (em casa e na escola, por exemplo) e atrapalhar o dia a dia."
      ]
    ]
  },
  {
    "id": "sensorial",
    "area": "neurodiversidade",
    "e": "🎧",
    "titulo": "Quando o mundo é intenso demais",
    "idade": "Para todos",
    "resumo": "Barulho, roupas, comidas... Entenda as diferenças sensoriais.",
    "blocos": [
      [
        "p",
        "Algumas crianças sentem os estímulos de forma mais forte (hipersensibilidade) ou mais fraca (hipossensibilidade). Isso muda muito o comportamento delas."
      ],
      [
        "h",
        "Pode ser uma questão sensorial quando a criança"
      ],
      [
        "ul",
        [
          "Tapa os ouvidos com barulhos comuns.",
          "Recusa roupas com etiqueta ou certas texturas.",
          "Come poucos alimentos, sempre os mesmos.",
          "Busca muito movimento: pula, gira, se joga.",
          "Parece não sentir dor ou frio como os outros."
        ]
      ],
      [
        "h",
        "Como ajudar"
      ],
      [
        "ul",
        [
          "Abafador de ruído em lugares barulhentos.",
          "Um \"cantinho da calma\" em casa.",
          "Apresentar novidades aos poucos, sem forçar.",
          "Oferecer atividades de movimento ao longo do dia."
        ]
      ],
      [
        "dica",
        "A terapia ocupacional ajuda muito nessas questões. Converse com a equipe."
      ]
    ]
  },
  {
    "id": "caa",
    "area": "neurodiversidade",
    "e": "🗣️",
    "titulo": "Toda forma de comunicação vale",
    "idade": "Para todos",
    "resumo": "Gestos, figuras e aplicativos ajudam a criança a se expressar.",
    "blocos": [
      [
        "p",
        "A Comunicação Alternativa e Aumentativa (CAA) usa figuras, gestos, pranchas ou aplicativos para ajudar quem não fala, ou fala pouco, a se expressar."
      ],
      [
        "h",
        "Uma dúvida muito comum"
      ],
      [
        "p",
        "\"Se usar figuras, meu filho vai deixar de falar?\" Não. As pesquisas mostram que a CAA não atrapalha a fala — muitas vezes até ajuda, porque diminui a frustração e mostra para a criança que se comunicar funciona."
      ],
      [
        "h",
        "Em casa"
      ],
      [
        "ul",
        [
          "Valorize toda tentativa de comunicação.",
          "Dê tempo para a criança responder.",
          "Use as figuras junto com a fala.",
          "Deixe a prancha sempre ao alcance."
        ]
      ]
    ]
  },
  {
    "id": "diagnostico",
    "area": "neurodiversidade",
    "e": "🧭",
    "titulo": "Recebi o diagnóstico. E agora?",
    "idade": "Para os responsáveis",
    "resumo": "Um caminho possível para os primeiros passos, sem desespero.",
    "blocos": [
      [
        "p",
        "Receber um diagnóstico mexe com muitos sentimentos: alívio, medo, tristeza, dúvida. Todos são válidos. O seu filho continua sendo a mesma criança de antes."
      ],
      [
        "h",
        "Primeiros passos"
      ],
      [
        "ul",
        [
          "Tire suas dúvidas com a equipe — anote as perguntas antes da consulta.",
          "Organize os documentos: laudos, relatórios, cartão do SUS.",
          "Conheça os direitos: a pessoa com autismo é considerada pessoa com deficiência para todos os efeitos legais (Lei 12.764/2012) e pode pedir a CIPTEA, a carteira de identificação da pessoa com autismo (Lei 13.977/2020).",
          "Informe a escola e combine as adaptações.",
          "Busque informação em fontes confiáveis.",
          "Cuide de você também."
        ]
      ],
      [
        "dica",
        "Vá um passo de cada vez. Você não precisa saber tudo hoje."
      ]
    ]
  }
];
export const ESTUDOS_BASE: EstudoItem[] = [
  {
    "id": "est-telas-sbp",
    "area": "psicologia",
    "titulo": "Guia de Controle Parental e Uso Saudável de Telas na Infância",
    "autor": "Sociedade Brasileira de Pediatria (SBP) & OMS",
    "ano": "2024",
    "fonte": "Documento Científico SBP · #MenosTelasMaisSaúde",
    "resumo": "Recomendações oficiais sobre limites de tempo de tela por idade, supervisão parental ativa e substituição por brincadeiras lúdicas.",
    "tags": "controle parental, telas, sono, limites, atenção",
    "conteudo": "Menores de 2 anos: evitar exposição a telas (exceto videochamadas com familiares).\nDe 2 a 5 anos: limitar a no máximo 1 hora por dia, sempre com mediação de um adulto e conteúdos educativos adequados.\nDe 6 a 10 anos: limitar entre 1 e 2 horas por dia, com controle parental ativo sobre horários, aplicativos e privacidade.\nDe 11 a 18 anos: combinar regras claras de 2 a 3 horas por dia, preservando sono (desligar telas 1 a 2 horas antes de dormir), refeições sem aparelhos e atividade física.\nPor que o controle parental com afeto importa: telas com estímulos muito rápidos (vídeos curtos) sobrecarregam o sistema de recompensa e dificultam a atenção sustentada em tarefas como leitura e brincadeiras livres. O controle parental funciona melhor quando vem acompanhado de rotina visual, combinados claros e alternativas lúdicas."
  },
  {
    "id": "est-cdc-marcos",
    "area": "psicopedagogia",
    "titulo": "Estudo de Marcos do Desenvolvimento Infantil (Revisão CDC)",
    "autor": "Centers for Disease Control and Prevention (CDC) & AAP",
    "ano": "2022",
    "fonte": "Pediatrics · Revisão dos Marcos do Desenvolvimento",
    "resumo": "Critérios atualizados baseados no que 75% ou mais das crianças já realizam em cada idade para facilitar a identificação precoce.",
    "tags": "desenvolvimento, marcos, linguagem, intervenção precoce",
    "conteudo": "A revisão dos marcos do CDC elevou o critério de referência para o percentil de 75% das crianças, evitando o \"esperar para ver\" quando há sinais de atraso na fala, socialização ou motricidade.\nPrincipais achados para famílias:\n1. A observação dos pais é um dos indicadores mais confiáveis de necessidade de avaliação.\n2. Marcos sociais e de comunicação (apontar, responder ao nome, imitar, olhar compartilhado) devem ser acompanhados desde os 12 meses.\n3. Quanto mais cedo começa o apoio interdisciplinar (psicologia, psicopedagogia, fonoaudiologia, terapia ocupacional), maiores os ganhos de autonomia."
  },
  {
    "id": "est-aba-naturalistica",
    "area": "neurodiversidade",
    "titulo": "Evidências da ABA Naturalística e Brincadeira Mediada no TEA",
    "autor": "Revisão Clínica em Análise do Comportamento Aplicada",
    "ano": "2023",
    "fonte": "Journal of Autism and Developmental Disorders / NDBI",
    "resumo": "Como intervenções naturalísticas baseadas no brincar e na rotina familiar fortalecem comunicação, autonomia e vínculo.",
    "tags": "ABA naturalística, TEA, autismo, brincar, família",
    "conteudo": "As Intervenções Comportamentais Naturalísticas de Desenvolvimento (NDBI / ABA naturalística) combinam a ciência do comportamento com o interesse espontâneo da criança durante a brincadeira e a rotina da casa.\nResultados observados em estudos clínicos:\n- Maior generalização de habilidades de comunicação para o ambiente familiar e escolar.\n- Redução da frustração quando a família usa reforço positivo específico e previsibilidade visual (quadros de Primeiro-Depois e Rotina Visual).\n- A participação ativa dos pais como co-reguladores emociona e multiplica as oportunidades de aprendizado no dia a dia."
  },
  {
    "id": "est-caa-fala",
    "area": "neurodiversidade",
    "titulo": "Documento Técnico: Comunicação Alternativa (CAA) não atrasa a fala",
    "autor": "ASHA & Pesquisas em Linguagem Infantil",
    "ano": "2023",
    "fonte": "American Speech-Language-Hearing Association · Revisão Sistemática",
    "resumo": "Evidências científicas mostrando que pranchas de comunicação com figuras reduzem crises por frustração e frequentemente estimulam a fala.",
    "tags": "CAA, prancha de comunicação, fala, autismo, linguagem",
    "conteudo": "Mito comum: muitas famílias temem que usar figuras ou pranchas de voz faça a criança ficar \"preguiçosa\" para falar.\nO que os estudos mostram:\n- Revisões sistemáticas demonstram que nenhuma pesquisa encontrou redução na produção oral após introdução de CAA.\n- Pelo contrário, grande parte das crianças apresenta aumento de vocalizações e palavras quando o apoio visual é associado ao modelo falado pelo adulto.\n- Ao reduzir a frustração de não ser compreendida, a criança se regula melhor e se engaja mais na interação social."
  }
];
export const CARTILHAS: CartilhaItem[] = [
  {
    "id": "c-crise",
    "area": "psicologia",
    "e": "🌋",
    "titulo": "Guia da crise: antes, durante e depois",
    "resumo": "Um guia de bolso para os momentos de crise e desregulação.",
    "blocos": [
      [
        "p",
        "Crise não é manha: é um momento em que a criança perde o controle porque a emoção ou os estímulos ficaram grandes demais. O nosso papel é dar segurança."
      ],
      [
        "h",
        "ANTES: prevenir"
      ],
      [
        "ul",
        [
          "Mantenha uma rotina previsível e avise sobre as mudanças.",
          "Observe os sinais de alerta: agitação, choro baixinho, tapar os ouvidos, querer fugir.",
          "Cuide do básico: sono, fome, sede e cansaço.",
          "Tenha um cantinho da calma com objetos que acalmam."
        ]
      ],
      [
        "h",
        "DURANTE: proteger"
      ],
      [
        "ul",
        [
          "Segurança em primeiro lugar: afaste objetos e pessoas.",
          "Fale pouco, com voz baixa.",
          "Diminua barulho, luz e plateia.",
          "Fique por perto, sem forçar contato.",
          "Não discuta, não ameace, não dê sermão."
        ]
      ],
      [
        "h",
        "DEPOIS: reconectar"
      ],
      [
        "ul",
        [
          "Ofereça água, colo ou descanso.",
          "Converse com poucas palavras quando ela estiver calma.",
          "Pense no que aconteceu antes da crise e anote.",
          "Leve as anotações para a equipe."
        ]
      ],
      [
        "h",
        "Minhas anotações"
      ],
      [
        "ul",
        [
          "O que aconteceu antes? ______________________",
          "Quanto tempo durou? ______________________",
          "O que ajudou a acalmar? ______________________"
        ]
      ],
      [
        "dica",
        "Se houver risco de a criança se machucar ou machucar alguém, procure orientação da equipe o quanto antes."
      ]
    ]
  },
  {
    "id": "c-respirar",
    "area": "psicologia",
    "e": "🌬️",
    "titulo": "Respirar para acalmar",
    "resumo": "5 jeitos divertidos de ensinar a criança a respirar e se acalmar.",
    "blocos": [
      [
        "p",
        "Respirar devagar ajuda o corpo a sair do modo de alerta. Treine nos momentos calmos, para a criança conseguir usar nos momentos difíceis."
      ],
      [
        "h",
        "1. Flor e vela"
      ],
      [
        "p",
        "Cheire a flor (puxe o ar pelo nariz) e sopre a vela (solte o ar devagar pela boca)."
      ],
      [
        "h",
        "2. Balão na barriga"
      ],
      [
        "p",
        "Mão na barriga: ao puxar o ar, a barriga enche como um balão; ao soltar, o balão murcha."
      ],
      [
        "h",
        "3. Estrela da mão"
      ],
      [
        "p",
        "Abra a mão. Com o dedo da outra mão, suba pelo dedão puxando o ar e desça soltando. Faça em todos os dedos."
      ],
      [
        "h",
        "4. Ursinho dormindo"
      ],
      [
        "p",
        "Deitada, a criança coloca um bichinho de pelúcia na barriga e faz ele subir e descer devagar, como se estivesse ninando."
      ],
      [
        "h",
        "5. Quadrado (para os maiores)"
      ],
      [
        "p",
        "Puxe o ar contando até 4, segure até 4, solte até 4, espere até 4. Desenhe um quadrado no ar enquanto conta."
      ],
      [
        "dica",
        "Faça junto! A criança aprende muito mais quando vê você fazendo."
      ]
    ]
  },
  {
    "id": "c-estudos",
    "area": "psicopedagogia",
    "e": "⏰",
    "titulo": "Rotina de estudos em casa",
    "resumo": "Passo a passo e checklist para a hora da tarefa.",
    "blocos": [
      [
        "h",
        "Antes de começar"
      ],
      [
        "ul",
        [
          "[ ] Mesmo horário todos os dias",
          "[ ] Lugar calmo, TV desligada",
          "[ ] Só o material necessário na mesa",
          "[ ] Água e lanche antes, não durante"
        ]
      ],
      [
        "h",
        "Durante"
      ],
      [
        "ul",
        [
          "[ ] Tarefa dividida em partes pequenas",
          "[ ] Cronômetro: foco de 10 a 20 minutos",
          "[ ] Pausa de 5 minutos com movimento",
          "[ ] Começar pelo mais fácil"
        ]
      ],
      [
        "h",
        "No final"
      ],
      [
        "ul",
        [
          "[ ] Guardar o material juntos",
          "[ ] Elogiar o esforço: \"Você se dedicou muito hoje!\"",
          "[ ] Anotar dúvidas para levar à professora"
        ]
      ],
      [
        "dica",
        "Se a tarefa vira briga todos os dias, converse com a escola e com a equipe. Às vezes é preciso adaptar a atividade."
      ]
    ]
  },
  {
    "id": "c-diag",
    "area": "neurodiversidade",
    "e": "🧭",
    "titulo": "Primeiros passos após o diagnóstico",
    "resumo": "Um roteiro para organizar a cabeça e os papéis.",
    "blocos": [
      [
        "p",
        "Receber um diagnóstico traz muitos sentimentos. Todos são válidos. Vá um passo de cada vez."
      ],
      [
        "h",
        "Checklist"
      ],
      [
        "ul",
        [
          "[ ] Anotar as dúvidas para a próxima consulta",
          "[ ] Guardar cópias do laudo e dos relatórios",
          "[ ] Ter em mãos o cartão do SUS e os documentos da criança",
          "[ ] Conversar com a escola sobre adaptações",
          "[ ] Pedir a CIPTEA (carteira da pessoa com autismo), quando for o caso",
          "[ ] Entrar em contato com outras famílias",
          "[ ] Reservar um tempo para cuidar de mim"
        ]
      ],
      [
        "h",
        "Direitos para conhecer"
      ],
      [
        "ul",
        [
          "A pessoa com autismo é considerada pessoa com deficiência para todos os efeitos legais (Lei 12.764/2012).",
          "A CIPTEA é a carteira de identificação da pessoa com autismo (Lei 13.977/2020) e ajuda no atendimento prioritário.",
          "Na escola, a criança tem direito à educação inclusiva e, quando necessário, a profissional de apoio."
        ]
      ],
      [
        "dica",
        "Informe-se sempre com fontes confiáveis e com a equipe. Cada família tem o seu tempo."
      ]
    ]
  },
  {
    "id": "c-brincar",
    "area": "brincar",
    "e": "🧸",
    "titulo": "Brincadeiras para fazer em casa",
    "resumo": "Sugestões de brincadeiras em casa. Material educativo em revisão editorial.",
    "blocos": [["dica", "Rascunho educativo para revisão da psicóloga. Não é protocolo terapêutico nem orientação clínica individualizada."], ["h", "Antes de começar"], ["p", "Convide a criança a escolher uma atividade. Use materiais adequados à idade e mantenha supervisão de um adulto. Respeite recusas, pausas e preferências sensoriais."], ["h", "Ideias para brincar juntos"], ["ul", ["Desenho livre com papel e lápis adequados à idade.", "Histórias inventadas em turnos: cada pessoa acrescenta uma ideia.", "Classificação de objetos grandes e seguros por cor ou forma.", "Passeio de observação: encontrar cores e formas no ambiente.", "Brincadeira de imitação, se a criança quiser participar.", "Montagem com blocos grandes, sem exigir um resultado específico."]], ["h", "Acompanhe sem pressionar"], ["p", "Observe o que desperta interesse e ofereça alternativas. A diversão e o vínculo são objetivos suficientes. Se houver desconforto, interrompa ou adapte a atividade."]],
    "gerada": true
  },
  {
    "id": "c-combinados",
    "area": "psicologia",
    "e": "📋",
    "titulo": "Caderno de combinados da família",
    "resumo": "Uma folha de planejamento familiar para registrar escolhas e combinar atividades. Material educativo em revisão editorial.",
    "gerada": true,
    "blocos": [
      [
        "dica",
        "Material educativo em revisão editorial pela psicóloga. Não constitui orientação clínica individualizada."
      ],
      [
        "h",
        "Planejar juntos"
      ],
      [
        "p",
        "Escolham um momento tranquilo e uma atividade cotidiana que queiram organizar. Convidem todas as pessoas envolvidas a participar, respeitando a forma de comunicação de cada uma."
      ],
      [
        "h",
        "Ficha para imprimir"
      ],
      [
        "ul",
        [
          "Atividade que queremos organizar: __________________",
          "O que cada pessoa prefere: __________________",
          "Combinado escolhido em conjunto: __________________",
          "Quando vamos experimentar: __________________",
          "O que funcionou bem: __________________",
          "O que podemos adaptar: __________________"
        ]
      ],
      [
        "p",
        "Revisitem o combinado quando for necessário. Não utilizem esta ficha para registrar dados pessoais no portal; preencham apenas na cópia que guardarem em casa."
      ]
    ]
  },
  {
    "id": "c-preferencias-brincar",
    "area": "brincar",
    "e": "🧸",
    "titulo": "Meu mapa de brincadeiras favoritas",
    "resumo": "Ficha para conversar sobre preferências de brincadeira e planejar momentos juntos. Material educativo em revisão editorial.",
    "gerada": true,
    "blocos": [
      [
        "dica",
        "Material educativo em revisão editorial pela psicóloga. Não constitui avaliação do desenvolvimento nem protocolo terapêutico."
      ],
      [
        "h",
        "Escolher o que fazer"
      ],
      [
        "p",
        "Convidem a criança a mostrar ou dizer quais atividades prefere. Podem oferecer desenhos, objetos seguros ou palavras como opções, sem exigir resposta. Respeitem a escolha de não participar."
      ],
      [
        "h",
        "Mapa para preencher em família"
      ],
      [
        "ul",
        [
          "Gosto de brincar com: __________________",
          "Prefiro brincar em: __________________",
          "Gosto de brincar sozinho(a) ou acompanhado(a): __________________",
          "Quando quero fazer uma pausa, posso indicar: __________________",
          "Uma brincadeira que quero experimentar: __________________"
        ]
      ],
      [
        "p",
        "Guardem a ficha em casa e revisitem quando os interesses mudarem. Usem materiais adequados à idade, com supervisão de um adulto quando necessário."
      ]
    ]
  }
];
export const BRINCADEIRAS = [
  {
    "e": "🔴",
    "nome": "Caça ao tesouro das cores",
    "idades": [
      "2-5",
      "6-9"
    ],
    "area": "Atenção e linguagem",
    "mat": "Objetos da casa",
    "como": "Escolha uma cor e peça para a criança encontrar 5 coisas dessa cor pela casa. Para os maiores, troque a cor por \"coisas que começam com a letra B\".",
    "obj": "Atenção, vocabulário e seguir instruções."
  },
  {
    "e": "🗿",
    "nome": "Estátua das emoções",
    "idades": [
      "2-5",
      "6-9"
    ],
    "area": "Emoções",
    "mat": "Música",
    "como": "Coloque uma música para dançar. Quando parar, diga uma emoção (\"feliz!\", \"bravo!\") e todos viram estátua fazendo a cara daquela emoção.",
    "obj": "Reconhecer e expressar emoções, controle do corpo."
  },
  {
    "e": "🟣",
    "nome": "Massinha caseira",
    "idades": [
      "2-5",
      "6-9"
    ],
    "area": "Sensorial e coordenação",
    "mat": "2 xícaras de farinha, 1 de sal, 1 de água, 1 colher de óleo, corante",
    "como": "Misturem juntos os ingredientes até dar o ponto. Depois é só modelar bolinhas, cobras e bichinhos. Guarde num pote fechado.",
    "obj": "Força das mãos, coordenação e experiência sensorial."
  },
  {
    "e": "💨",
    "nome": "Futebol de sopro",
    "idades": [
      "2-5",
      "6-9",
      "10+"
    ],
    "area": "Respiração e calma",
    "mat": "Bolinha de papel e canudo",
    "como": "Faça um \"gol\" com dois copos. Cada um sopra a bolinha de papel com o canudo até fazer gol.",
    "obj": "Controle da respiração (ajuda a acalmar) e musculatura da boca."
  },
  {
    "e": "🃏",
    "nome": "Jogo da memória caseiro",
    "idades": [
      "2-5",
      "6-9",
      "10+"
    ],
    "area": "Atenção e memória",
    "mat": "Papelão e desenhos ou figuras recortadas",
    "como": "Façam juntos os pares de cartas. Comece com poucos pares (4 ou 5) e vá aumentando.",
    "obj": "Memória, atenção e esperar a vez."
  },
  {
    "e": "🛤️",
    "nome": "Circuito motor",
    "idades": [
      "2-5",
      "6-9"
    ],
    "area": "Coordenação",
    "mat": "Almofadas, cadeiras, fita no chão",
    "como": "Monte um caminho: pular almofadas, passar por baixo da cadeira, andar na linha de fita. Cronometre e tentem bater o recorde!",
    "obj": "Equilíbrio, planejamento motor e gasto de energia."
  },
  {
    "e": "🛒",
    "nome": "Mercadinho",
    "idades": [
      "2-5",
      "6-9"
    ],
    "area": "Matemática e linguagem",
    "mat": "Embalagens vazias, papel para dinheiro",
    "como": "Montem um mercado com embalagens. Um é o caixa, o outro é o cliente. Coloquem preços simples e façam as contas juntos.",
    "obj": "Números, conversa, troca de papéis."
  },
  {
    "e": "👑",
    "nome": "Seu mestre mandou",
    "idades": [
      "2-5",
      "6-9"
    ],
    "area": "Atenção e regras",
    "mat": "Nenhum",
    "como": "Um é o mestre e dá ordens: \"Seu mestre mandou pular num pé só!\". Depois troquem quem é o mestre.",
    "obj": "Atenção, controle dos impulsos e seguir regras."
  },
  {
    "e": "📦",
    "nome": "Caixa surpresa",
    "idades": [
      "2-5",
      "6-9"
    ],
    "area": "Sensorial e linguagem",
    "mat": "Caixa com furo, objetos de texturas diferentes",
    "como": "A criança coloca a mão na caixa sem olhar e tenta adivinhar o objeto. Pergunte: é mole ou duro? liso ou áspero?",
    "obj": "Percepção pelo tato e vocabulário."
  },
  {
    "e": "🎲",
    "nome": "Histórias com dado",
    "idades": [
      "6-9",
      "10+"
    ],
    "area": "Linguagem e criatividade",
    "mat": "Um dado e uma lista de 6 personagens e 6 lugares",
    "como": "Jogue o dado para sortear o personagem e depois o lugar. Juntos, inventem uma história com começo, meio e fim.",
    "obj": "Organizar ideias, imaginação e linguagem."
  },
  {
    "e": "🎵",
    "nome": "Rima-rima",
    "idades": [
      "2-5",
      "6-9"
    ],
    "area": "Consciência fonológica",
    "mat": "Nenhum",
    "como": "Diga uma palavra e quem achar uma rima ganha um ponto: gato… pato, sapato, rato!",
    "obj": "Perceber os sons das palavras (base para a leitura)."
  },
  {
    "e": "🎣",
    "nome": "Pescaria de letras",
    "idades": [
      "2-5",
      "6-9"
    ],
    "area": "Letras",
    "mat": "Letras de papel com clipe, vareta com ímã ou gancho",
    "como": "A criança pesca uma letra e fala uma palavra que começa com ela. Os maiores podem montar palavras com as letras pescadas.",
    "obj": "Reconhecer letras e coordenação."
  },
  {
    "e": "✏️",
    "nome": "Desenho às cegas em dupla",
    "idades": [
      "6-9",
      "10+"
    ],
    "area": "Comunicação",
    "mat": "Papel e lápis",
    "como": "Um descreve uma figura sem mostrar (\"faça um círculo grande, embaixo um quadrado...\") e o outro desenha. No final comparem!",
    "obj": "Comunicação clara, escuta e paciência."
  },
  {
    "e": "🫙",
    "nome": "Pote da calma",
    "idades": [
      "2-5",
      "6-9",
      "10+"
    ],
    "area": "Calma",
    "mat": "Garrafa transparente, água, cola com glitter",
    "como": "Monte o pote junto com a criança. Quando ela estiver agitada, sacudam e respirem juntos olhando o glitter descer.",
    "obj": "Autorregulação e respiração."
  },
  {
    "e": "🧁",
    "nome": "Culinária juntos",
    "idades": [
      "2-5",
      "6-9",
      "10+"
    ],
    "area": "Sequência e autonomia",
    "mat": "Uma receita simples",
    "como": "Leiam a receita, separem os ingredientes e façam por etapas. Deixe a criança medir, misturar e contar.",
    "obj": "Seguir sequência, medidas, autonomia."
  },
  {
    "e": "🔢",
    "nome": "Bingo de figuras",
    "idades": [
      "2-5",
      "6-9",
      "10+"
    ],
    "area": "Atenção",
    "mat": "Cartelas com figuras ou palavras, papel para sortear",
    "como": "Sorteie e mostre a figura (ou fale a palavra). Quem tiver na cartela marca. Quem completar grita \"Bingo!\".",
    "obj": "Atenção, discriminação visual e lidar com ganhar e perder."
  },
  {
    "e": "🎭",
    "nome": "Mímica",
    "idades": [
      "6-9",
      "10+"
    ],
    "area": "Expressão",
    "mat": "Papeizinhos com ações ou animais",
    "como": "Sorteie um papel e faça a mímica sem falar. Os outros tentam adivinhar.",
    "obj": "Comunicação sem palavras e interpretação de gestos."
  },
  {
    "e": "♟️",
    "nome": "Jogos de tabuleiro",
    "idades": [
      "6-9",
      "10+"
    ],
    "area": "Regras e emoções",
    "mat": "Qualquer jogo de tabuleiro ou cartas",
    "como": "Joguem em família. Antes de começar, combinem o que fazer se alguém perder (\"respirar e dizer: boa partida!\").",
    "obj": "Esperar a vez, planejar e lidar com a frustração."
  }
];
export const EMOCOES = [
  {
    "e": "😄",
    "nome": "Alegria",
    "cor": "var(--sun-l)",
    "corpo": "Sorriso, pulos, vontade de compartilhar, falar mais alto.",
    "ajuda": [
      "Compartilhe a alegria: \"Que legal ver você feliz!\"",
      "Pergunte o que deixou a criança assim.",
      "Registre o momento para lembrar depois."
    ],
    "frase": "\"Eu adoro ver você feliz assim!\""
  },
  {
    "e": "😌",
    "nome": "Calma",
    "cor": "var(--mint-l)",
    "corpo": "Corpo solto, respiração devagar, brincadeira tranquila.",
    "ajuda": [
      "Aproveite para conversar e se conectar.",
      "Mostre como ela se sente quando está calma: \"Seu corpo está tranquilo\".",
      "Esses momentos são ótimos para aprender coisas novas."
    ],
    "frase": "\"Que gostoso esse momento juntinhos.\""
  },
  {
    "e": "😢",
    "nome": "Tristeza",
    "cor": "var(--sky-l)",
    "corpo": "Choro, cabeça baixa, quietude, querer colo.",
    "ajuda": [
      "Fique por perto e ofereça colo.",
      "Não apresse: \"Pare de chorar\" não ajuda.",
      "Ofereça algo que conforta: um paninho, um brinquedo."
    ],
    "frase": "\"Tudo bem ficar triste. Eu fico aqui com você.\""
  },
  {
    "e": "😨",
    "nome": "Medo",
    "cor": "var(--lav-l)",
    "corpo": "Corpo encolhido, olhos arregalados, querer fugir ou se esconder.",
    "ajuda": [
      "Dê segurança com a sua presença.",
      "Não ria nem diminua o medo.",
      "Explique o que vai acontecer, com calma."
    ],
    "frase": "\"Você está seguro. Vamos juntos.\""
  },
  {
    "e": "😠",
    "nome": "Raiva",
    "cor": "var(--coral-l)",
    "corpo": "Rosto vermelho, mãos fechadas, gritar, empurrar.",
    "ajuda": [
      "Fique calmo: a sua calma acalma.",
      "Proteja: não deixe bater nem se machucar.",
      "Ofereça uma saída: apertar uma almofada, respirar, ir para o cantinho da calma."
    ],
    "frase": "\"Você está com muita raiva. Eu vou te ajudar a se acalmar.\""
  },
  {
    "e": "🤯",
    "nome": "Sobrecarga",
    "cor": "var(--pink-l)",
    "corpo": "Tapar os ouvidos, se jogar, correr, chorar muito — tudo ao mesmo tempo.",
    "ajuda": [
      "Diminua barulho, luz e pessoas em volta.",
      "Fale bem pouco.",
      "Leve para um lugar tranquilo e espere passar."
    ],
    "frase": "\"Muita coisa ao mesmo tempo, né? Vamos para um lugar mais calmo.\""
  }
];
export const MITOS = [
  {
    "t": "Vacina causa autismo.",
    "v": false,
    "x": "Grandes pesquisas, com milhões de crianças, não encontraram nenhuma relação entre vacinas e autismo. Vacinar protege!"
  },
  {
    "t": "Toda pessoa autista tem um \"superpoder\".",
    "v": false,
    "x": "Algumas têm habilidades muito desenvolvidas, mas cada pessoa é única. Não existe um único jeito de ser autista."
  },
  {
    "t": "A criança com TDAH consegue prestar atenção no que gosta.",
    "v": true,
    "x": "O TDAH é uma dificuldade de regular a atenção, principalmente em tarefas pouco interessantes ou longas."
  },
  {
    "t": "Usar figuras para comunicar atrasa a fala.",
    "v": false,
    "x": "A comunicação alternativa não atrapalha a fala e muitas vezes ajuda a criança a falar mais."
  },
  {
    "t": "O autismo acompanha a pessoa a vida toda, mas o apoio muda muito o desenvolvimento.",
    "v": true,
    "x": "Com estímulo e apoio adequados, a pessoa autista ganha muitas habilidades e autonomia."
  },
  {
    "t": "Meninas também podem ser autistas.",
    "v": true,
    "x": "Sim! Em meninas, os sinais às vezes são mais discretos e o diagnóstico costuma vir mais tarde."
  },
  {
    "t": "TDAH é falta de limite.",
    "v": false,
    "x": "É uma condição do neurodesenvolvimento. Limites ajudam, mas não \"curam\" o TDAH."
  },
  {
    "t": "Dislexia não tem a ver com inteligência.",
    "v": true,
    "x": "A dislexia é uma dificuldade específica com a leitura. A inteligência pode ser igual à de qualquer pessoa."
  },
  {
    "t": "Pessoas autistas não sentem carinho.",
    "v": false,
    "x": "Elas sentem e dão carinho — às vezes de um jeito diferente do que esperamos."
  }
];
export const FAQ: [string, string][] = [
  [
    "Este site substitui a consulta?",
    "Não. Os conteúdos são educativos e ajudam no dia a dia, mas não substituem a avaliação e o acompanhamento com os profissionais. Leve as suas dúvidas para a equipe."
  ],
  [
    "Qual a diferença entre psicologia e psicopedagogia?",
    "A psicologia cuida das emoções, do comportamento e das relações. A psicopedagogia olha para o jeito como a criança aprende e ajuda nas dificuldades de aprendizagem, como leitura, escrita, matemática e atenção."
  ],
  [
    "Como sei se o meu filho precisa de avaliação?",
    "Se você percebe atraso na fala, dificuldade para brincar com outras crianças, crises frequentes, muita dificuldade na escola ou algo que preocupa você, converse com o pediatra ou com a equipe. Na dúvida, é melhor avaliar."
  ],
  [
    "O que é ABA?",
    "ABA (Análise do Comportamento Aplicada) é uma abordagem baseada na ciência do comportamento. Ela ensina habilidades de forma individual, com incentivo positivo. No formato naturalístico, o aprendizado acontece dentro das brincadeiras e da rotina da criança."
  ],
  [
    "Posso fazer as brincadeiras do site em casa?",
    "Pode! São atividades simples e seguras. Adapte ao jeito do seu filho e, se tiver dúvida, pergunte à equipe como usar no plano dele."
  ],
  [
    "Como baixo as cartilhas?",
    "Vá em 📚 Aprender e toque em \"📥 Baixar\" para ver todas as cartilhas. Depois, toque em \"Baixar PDF\" — ou em \"Ler aqui\" para ler no próprio site."
  ],
  [
    "O que eu escrevo em \"Minha jornada\" fica salvo onde?",
    "Fica salvo só neste celular ou computador, no seu navegador. Ninguém mais vê. Por isso, evite colocar nome completo ou dados de saúde."
  ],
  [
    "Quanto tempo dura o tratamento?",
    "Depende de cada criança e dos objetivos do plano terapêutico. A equipe faz reavaliações e conversa com a família sobre os avanços."
  ]
];
export const PASSOS_ROTINA: [string, string][] = [
  [
    "☀️",
    "Acordar"
  ],
  [
    "🚽",
    "Banheiro"
  ],
  [
    "🪥",
    "Escovar os dentes"
  ],
  [
    "🛁",
    "Banho"
  ],
  [
    "👕",
    "Vestir a roupa"
  ],
  [
    "🥣",
    "Café da manhã"
  ],
  [
    "🎒",
    "Arrumar a mochila"
  ],
  [
    "🏫",
    "Escola"
  ],
  [
    "🍽️",
    "Almoço"
  ],
  [
    "🧩",
    "Terapia"
  ],
  [
    "✏️",
    "Tarefa"
  ],
  [
    "🧸",
    "Brincar"
  ],
  [
    "🍎",
    "Lanche"
  ],
  [
    "📱",
    "Tela"
  ],
  [
    "🌳",
    "Passear"
  ],
  [
    "🍲",
    "Jantar"
  ],
  [
    "🌙",
    "Pijama"
  ],
  [
    "📖",
    "História"
  ],
  [
    "😴",
    "Dormir"
  ]
];
export const MARCOS = [
  {
    "id": "12m",
    "nome": "1 ano",
    "e": "🍼",
    "itens": {
      "Comunicação": [
        "Dá tchau com a mão",
        "Chama os pais de \"mamã\", \"papá\" ou de outro nome especial",
        "Entende o \"não\" (para um instante ou olha para você)"
      ],
      "Social e emoções": [
        "Brinca de joguinhos com você, como bater palminhas"
      ],
      "Pensamento e brincar": [
        "Coloca coisas dentro de um pote",
        "Procura coisas que viu você esconder"
      ],
      "Movimento": [
        "Fica em pé se apoiando",
        "Anda segurando nos móveis",
        "Pega coisas pequenas com o polegar e o indicador (movimento de pinça)"
      ]
    },
    "alerta": [
      "Não balbucia (não faz sons como \"bababa\", \"dadada\")",
      "Não aponta, não dá tchau e não atende quando é chamado pelo nome"
    ]
  },
  {
    "id": "18m",
    "nome": "1 ano e meio",
    "e": "🧸",
    "itens": {
      "Comunicação": [
        "Tenta falar 3 ou mais palavras além de \"mamã\" e \"papá\"",
        "Segue pedidos simples sem gestos, como \"me dá o brinquedo\""
      ],
      "Social e emoções": [
        "Aponta para mostrar algo interessante",
        "Se afasta de você, mas olha para ver se você está por perto",
        "Olha algumas páginas de livro com você"
      ],
      "Pensamento e brincar": [
        "Imita você nas tarefas da casa, como varrer",
        "Brinca de forma simples, como empurrar um carrinho"
      ],
      "Movimento": [
        "Anda sozinho",
        "Rabisca",
        "Come com os dedos e tenta usar a colher"
      ]
    },
    "alerta": [
      "Ainda não fala nenhuma palavra",
      "Não aponta para mostrar coisas a você"
    ]
  },
  {
    "id": "2a",
    "nome": "2 anos",
    "e": "🚂",
    "itens": {
      "Comunicação": [
        "Junta pelo menos duas palavras, como \"mais leite\"",
        "Aponta figuras no livro quando você pede",
        "Mostra pelo menos duas partes do corpo"
      ],
      "Social e emoções": [
        "Percebe quando alguém está triste ou machucado",
        "Olha para o seu rosto para saber como reagir numa situação nova"
      ],
      "Pensamento e brincar": [
        "Brinca com mais de um brinquedo ao mesmo tempo",
        "Tenta usar botões e alavancas dos brinquedos"
      ],
      "Movimento": [
        "Chuta bola",
        "Corre",
        "Come com colher"
      ]
    },
    "alerta": [
      "Não junta duas palavras com sentido (sem ser repetição)",
      "Não imita ações nem palavras"
    ]
  },
  {
    "id": "3a",
    "nome": "3 anos",
    "e": "🎨",
    "itens": {
      "Comunicação": [
        "Conversa com você, com pelo menos duas trocas de fala",
        "Faz perguntas como \"quem?\", \"o quê?\", \"onde?\", \"por quê?\"",
        "Diz o próprio nome quando perguntam",
        "Fala de um jeito que os outros entendem na maior parte do tempo"
      ],
      "Social e emoções": [
        "Se acalma em até 10 minutos depois que você sai (na creche, por exemplo)",
        "Percebe outras crianças e se junta a elas para brincar"
      ],
      "Pensamento e brincar": [
        "Desenha um círculo quando você mostra como faz",
        "Evita mexer em coisas quentes quando você avisa"
      ],
      "Movimento": [
        "Coloca algumas roupas sozinho",
        "Usa o garfo",
        "Enfia contas grandes num cordão"
      ]
    },
    "alerta": [
      "Fala de um jeito que quase ninguém entende",
      "Não brinca de faz de conta nem se interessa por outras crianças"
    ]
  },
  {
    "id": "4a",
    "nome": "4 anos",
    "e": "🦸",
    "itens": {
      "Comunicação": [
        "Fala frases com 4 palavras ou mais",
        "Conta pelo menos uma coisa que aconteceu no dia",
        "Responde perguntas simples, como \"para que serve o casaco?\""
      ],
      "Social e emoções": [
        "Brinca de faz de conta (professor, super-herói, cachorro)",
        "Consola quem está triste ou machucado",
        "Gosta de ser \"ajudante\""
      ],
      "Pensamento e brincar": [
        "Fala o nome de algumas cores",
        "Desenha uma pessoa com 3 ou mais partes do corpo"
      ],
      "Movimento": [
        "Pega uma bola grande na maioria das vezes",
        "Abre alguns botões",
        "Segura o lápis com os dedos, e não com a mão fechada"
      ]
    },
    "alerta": [
      "Não forma frases",
      "Não se interessa em brincar com outras crianças"
    ]
  },
  {
    "id": "5a",
    "nome": "5 anos",
    "e": "✏️",
    "itens": {
      "Comunicação": [
        "Conta uma história com pelo menos dois acontecimentos",
        "Responde perguntas simples sobre uma história que ouviu",
        "Mantém uma conversa com mais de três trocas"
      ],
      "Social e emoções": [
        "Segue regras e espera a vez nas brincadeiras",
        "Ajuda em pequenas tarefas de casa"
      ],
      "Pensamento e brincar": [
        "Conta até 10",
        "Presta atenção por 5 a 10 minutos numa atividade",
        "Escreve algumas letras do próprio nome"
      ],
      "Movimento": [
        "Pula num pé só",
        "Abotoa alguns botões"
      ]
    },
    "alerta": [
      "Muita dificuldade para seguir regras simples ou esperar a vez",
      "Não consegue contar o que aconteceu no dia"
    ]
  },
  {
    "id": "6a",
    "nome": "6 a 10 anos",
    "e": "🎒",
    "itens": {
      "Escola e aprendizagem": [
        "Vai aprendendo a ler e escrever — a BNCC prevê que a alfabetização aconteça até o fim do 2º ano",
        "Consegue fazer tarefas por um tempo maior, com pausas",
        "Começa a organizar o material com ajuda"
      ],
      "Social e emoções": [
        "Faz amizades e brinca em grupo",
        "Lida melhor com a frustração e com as regras",
        "Começa a entender o ponto de vista do outro"
      ],
      "Autonomia": [
        "Toma banho, se veste e come com pouca ajuda",
        "Cumpre pequenas responsabilidades combinadas"
      ]
    },
    "alerta": [
      "Muita dificuldade para ler e escrever depois do 2º ano",
      "Problemas frequentes de comportamento, atenção ou amizade na escola"
    ]
  }
];
export const PRANCHA = [
  {
    "id": "necessidades",
    "nome": "Necessidades",
    "e": "🙋",
    "cor": "coral",
    "itens": [
      [
        "💧",
        "Quero água",
        "Quero água"
      ],
      [
        "🍽️",
        "Comer",
        "Quero comer"
      ],
      [
        "🚽",
        "Banheiro",
        "Quero ir ao banheiro"
      ],
      [
        "😴",
        "Dormir",
        "Quero dormir"
      ],
      [
        "🆘",
        "Ajuda",
        "Preciso de ajuda"
      ],
      [
        "✋",
        "Parar",
        "Quero parar"
      ],
      [
        "➕",
        "Mais",
        "Quero mais"
      ]
    ]
  },
  {
    "id": "sentimentos",
    "nome": "Sentimentos",
    "e": "💗",
    "cor": "sun",
    "itens": [
      [
        "😄",
        "Feliz",
        "Estou feliz"
      ],
      [
        "😢",
        "Triste",
        "Estou triste"
      ],
      [
        "😠",
        "Bravo",
        "Estou bravo"
      ],
      [
        "😨",
        "Com medo",
        "Estou com medo"
      ],
      [
        "🤕",
        "Com dor",
        "Estou com dor"
      ],
      [
        "🥱",
        "Cansado",
        "Estou cansado"
      ]
    ]
  },
  {
    "id": "pessoas",
    "nome": "Pessoas",
    "e": "👨‍👩‍👧",
    "cor": "pink",
    "itens": [
      [
        "👩",
        "Mamãe",
        "Mamãe"
      ],
      [
        "👨",
        "Papai",
        "Papai"
      ],
      [
        "👵",
        "Vovó",
        "Vovó"
      ],
      [
        "👴",
        "Vovô",
        "Vovô"
      ],
      [
        "👩‍🏫",
        "Professora",
        "Professora"
      ],
      [
        "🧒",
        "Amigo",
        "Amigo"
      ]
    ]
  },
  {
    "id": "atividades",
    "nome": "Atividades",
    "e": "🎈",
    "cor": "mint",
    "itens": [
      [
        "🧸",
        "Brincar",
        "Quero brincar"
      ],
      [
        "🖍️",
        "Desenhar",
        "Quero desenhar"
      ],
      [
        "🎵",
        "Música",
        "Quero música"
      ],
      [
        "🌳",
        "Passear",
        "Quero passear"
      ],
      [
        "📺",
        "Assistir",
        "Quero assistir"
      ],
      [
        "🤗",
        "Colo",
        "Quero colo"
      ]
    ]
  },
  {
    "id": "respostas",
    "nome": "Respostas",
    "e": "💬",
    "cor": "sky",
    "itens": [
      [
        "👍",
        "Sim",
        "Sim"
      ],
      [
        "👎",
        "Não",
        "Não"
      ],
      [
        "🤷",
        "Não sei",
        "Não sei"
      ]
    ]
  }
];
export const HISTORIAS = [
  {
    "id": "medico",
    "e": "🩺",
    "titulo": "Vou ao médico",
    "cor": "sky",
    "q": [
      [
        "🏠",
        "Hoje eu vou ao médico. Um adulto da minha família vai comigo."
      ],
      [
        "🚗",
        "Vamos até o consultório de carro, de ônibus ou a pé."
      ],
      [
        "🪑",
        "Lá, eu espero a minha vez sentado. Às vezes a espera é um pouco longa."
      ],
      [
        "👩‍⚕️",
        "O médico conversa comigo e olha o meu corpo. Ele pode ouvir o meu coração e olhar a minha garganta."
      ],
      [
        "🗣️",
        "Se eu tiver uma dúvida ou não gostar de alguma coisa, posso falar ou pedir ajuda ao adulto que está comigo."
      ],
      [
        "🏡",
        "Quando a consulta acaba, a gente vai embora. Eu fiz uma coisa importante para cuidar de mim."
      ]
    ]
  },
  {
    "id": "dentista",
    "e": "🦷",
    "titulo": "Vou ao dentista",
    "cor": "mint",
    "q": [
      [
        "🦷",
        "Hoje eu vou ao dentista. O dentista cuida dos dentes das pessoas."
      ],
      [
        "🪑",
        "Eu me sento numa cadeira que pode se mexer devagar. Tem uma luz forte em cima."
      ],
      [
        "👀",
        "O dentista usa um espelhinho e outros instrumentos para olhar os meus dentes. Eu abro bem a boca."
      ],
      [
        "🔊",
        "Alguns aparelhos fazem barulho. Eu posso sentir coisas diferentes na boca."
      ],
      [
        "✋",
        "Se eu precisar de uma pausa, posso levantar a mão. Posso combinar isso com o dentista antes de começar."
      ],
      [
        "😁",
        "Quando termina, o dentista me avisa. Cuidar dos dentes ajuda a sorrir e a comer."
      ]
    ]
  },
  {
    "id": "cabelo",
    "e": "✂️",
    "titulo": "Vou cortar o cabelo",
    "cor": "sun",
    "q": [
      [
        "💇",
        "Hoje eu vou cortar o cabelo. Muitas pessoas cortam o cabelo de vez em quando."
      ],
      [
        "🪑",
        "Eu me sento numa cadeira. A pessoa pode colocar uma capa em mim para os fios de cabelo não caírem na roupa."
      ],
      [
        "✂️",
        "Ela usa tesoura ou máquina. A máquina faz barulho e pode fazer cócegas."
      ],
      [
        "💨",
        "Alguns fios podem cair no meu rosto ou no meu pescoço. Posso fechar os olhos."
      ],
      [
        "✋",
        "Se eu me sentir incomodado, posso pedir uma pausa e respirar fundo."
      ],
      [
        "🪞",
        "Quando termina, a capa sai e eu posso me olhar no espelho. O cabelo cresce de novo com o tempo."
      ]
    ]
  },
  {
    "id": "vacina",
    "e": "💉",
    "titulo": "Vou tomar vacina",
    "cor": "coral",
    "q": [
      [
        "💉",
        "Hoje eu vou tomar vacina. A vacina ajuda o meu corpo a ficar protegido de algumas doenças."
      ],
      [
        "🏥",
        "Vamos ao posto de saúde ou à clínica. Posso levar um brinquedo ou objeto de que eu gosto, se puder."
      ],
      [
        "🧑‍⚕️",
        "Uma pessoa da saúde vai limpar um pedacinho do meu braço ou da minha perna."
      ],
      [
        "😬",
        "Depois vem a picada. Eu posso sentir uma beliscada ou um incômodo por um momento. Cada pessoa sente de um jeito."
      ],
      [
        "🌬️",
        "Eu posso respirar fundo, olhar para outro lado e segurar a mão do adulto. Se eu quiser chorar, tudo bem."
      ],
      [
        "🩹",
        "Depois, a pessoa pode colocar um curativo. O lugar pode ficar sensível por um tempo."
      ],
      [
        "💛",
        "Quando termina, o adulto fica comigo. Eu fiz uma coisa importante para cuidar da minha saúde."
      ]
    ]
  },
  {
    "id": "escola",
    "e": "🏫",
    "titulo": "Meu primeiro dia na escola",
    "cor": "lav",
    "q": [
      [
        "🏫",
        "Hoje é o meu primeiro dia na escola. Tudo é novo: o lugar, as pessoas e a rotina."
      ],
      [
        "🎒",
        "Eu levo a minha mochila. Um adulto da minha família me leva até a escola."
      ],
      [
        "👩‍🏫",
        "Uma professora vai me receber. Ela cuida das crianças e me ajuda."
      ],
      [
        "🧒",
        "Tem outras crianças na sala. Algumas eu ainda não conheço. Com o tempo, posso conhecer."
      ],
      [
        "🕒",
        "Na escola tem hora de atividade, de lanche, de brincar e de ir ao banheiro. Posso perguntar para a professora quando eu não souber."
      ],
      [
        "🙋",
        "Se eu ficar com medo, triste ou com saudade, posso pedir ajuda à professora. Sentir isso é normal."
      ],
      [
        "🏡",
        "Quando a aula acaba, a minha família vem me buscar. Aos poucos eu posso me acostumar com a escola."
      ]
    ]
  },
  {
    "id": "bravo",
    "e": "😠",
    "titulo": "Quando eu fico bravo",
    "cor": "pink",
    "q": [
      [
        "😠",
        "Às vezes eu fico bravo. Ficar bravo é um sentimento normal. Todo mundo sente."
      ],
      [
        "💥",
        "Quando eu fico bravo, o meu corpo pode mudar. O coração fica rápido, o rosto fica quente e as mãos podem ficar fechadas."
      ],
      [
        "🛑",
        "Bater ou jogar coisas pode machucar alguém. Eu posso tentar outras coisas."
      ],
      [
        "🌬️",
        "Eu posso respirar fundo: cheirar a flor e soprar a vela."
      ],
      [
        "🧸",
        "Eu posso abraçar o meu bichinho, apertar uma almofada ou ir para um cantinho calmo."
      ],
      [
        "🗣️",
        "Eu posso dizer: \"Estou bravo\". Também posso pedir ajuda a um adulto."
      ],
      [
        "💛",
        "Depois de um tempo, o meu corpo vai ficando mais calmo. Os adultos que gostam de mim me ajudam."
      ]
    ]
  },
  {
    "id": "vez",
    "e": "⏳",
    "titulo": "Esperar a minha vez",
    "cor": "sun",
    "q": [
      [
        "👫",
        "Às vezes muitas pessoas querem a mesma coisa: um brinquedo, o escorregador ou a atenção de alguém."
      ],
      [
        "⏳",
        "Quando é assim, cada um espera a sua vez. Esperar pode ser difícil."
      ],
      [
        "🔢",
        "Enquanto espero, eu posso contar, olhar um timer ou pensar em algo de que eu gosto."
      ],
      [
        "👀",
        "Eu posso ver o outro brincar. Quando a vez dele termina, chega a vez de outra pessoa."
      ],
      [
        "🙋",
        "Se esperar ficar muito difícil, posso pedir ajuda a um adulto."
      ],
      [
        "🎉",
        "Quando chega a minha vez, eu posso brincar. Eu esperei e consegui!"
      ]
    ]
  }
];
export const GLOSSARIO: [string, string][] = [
  [
    "TEA (autismo)",
    "TEA quer dizer Transtorno do Espectro Autista. É uma forma diferente de o cérebro funcionar, que influencia a comunicação, o jeito de se relacionar e os interesses. Fala-se em \"espectro\" porque aparece de jeitos muito diferentes em cada pessoa. Só um profissional pode avaliar e fazer o diagnóstico."
  ],
  [
    "TDAH",
    "Transtorno do Déficit de Atenção com Hiperatividade. Envolve dificuldade de manter a atenção, agitação e impulsividade, de um jeito que atrapalha o dia a dia. Nem toda criança agitada tem TDAH: a avaliação é feita por um profissional."
  ],
  [
    "Neurodiversidade",
    "É a ideia de que os cérebros funcionam de jeitos diferentes e que essas diferenças fazem parte da variedade humana. Autismo, TDAH e dislexia são exemplos. Isso não quer dizer que a pessoa não precise de apoio: quer dizer respeitar e apoiar cada um do seu jeito."
  ],
  [
    "Neurotípico",
    "Pessoa cujo cérebro funciona de um jeito considerado comum para a maioria, sem as diferenças do autismo, do TDAH e de outras condições. É um termo usado em contraste com \"neurodivergente\"."
  ],
  [
    "CAA (comunicação alternativa)",
    "Quer dizer Comunicação Aumentativa e Alternativa. São recursos que ajudam quem tem dificuldade para falar a se comunicar, como figuras, pranchas, gestos e aplicativos. Ela não atrapalha a fala e pode até apoiá-la."
  ],
  [
    "ABA",
    "Análise do Comportamento Aplicada. É uma abordagem que estuda como o ambiente e as situações influenciam o comportamento, usada em algumas intervenções. Existem formas diferentes de aplicá-la: converse com a equipe sobre o que faz sentido para a sua criança."
  ],
  [
    "Ecolalia",
    "É repetir palavras ou frases que ouviu, na hora ou algum tempo depois. Pode ser uma forma de se comunicar, de aprender a falar ou de se acalmar. Vale observar em que momentos acontece."
  ],
  [
    "Estereotipia (stim)",
    "São movimentos, sons ou gestos repetidos, como balançar as mãos ou o corpo. Muitas vezes ajudam a pessoa a lidar com emoções e sensações. Em geral não precisam ser impedidos, a não ser que machuquem. Se tiver dúvida, converse com a equipe."
  ],
  [
    "Hiperfoco",
    "É um interesse muito forte e profundo por um assunto ou uma atividade, com muita concentração e, às vezes, perda da noção do tempo. Pode ser usado como ponte para aprender e se conectar."
  ],
  [
    "Seletividade alimentar",
    "É comer poucos tipos de alimentos e recusar muitos outros, por causa de textura, cheiro, cor ou sabor. Não é \"manha\". Se a alimentação ficar muito limitada, vale conversar com o pediatra, com a nutrição ou com a equipe."
  ],
  [
    "Processamento sensorial",
    "É o jeito como o cérebro recebe e organiza o que vem dos sentidos, como sons, luz, toque, cheiros e movimento. Algumas crianças sentem tudo mais forte, outras menos. Um profissional da terapia ocupacional pode avaliar."
  ],
  [
    "Crise (meltdown)",
    "É a perda de controle quando tudo fica demais para a criança, por excesso de emoções ou de estímulos. Não é birra nem tentativa de manipular. Ajuda manter a segurança, diminuir o barulho e os estímulos e acolher com calma."
  ],
  [
    "Shutdown",
    "É quando o excesso de estímulos ou de emoções faz a pessoa \"desligar\": ficar muito quieta, se afastar ou parar de responder. É diferente da crise, mas também mostra que ela precisa de calma e de um lugar tranquilo."
  ],
  [
    "Rotina visual",
    "São imagens ou desenhos que mostram a sequência do dia, como acordar, escovar os dentes e ir à escola. Ajudam a criança a saber o que vem depois e a ficar mais tranquila."
  ],
  [
    "Reforço positivo",
    "É reconhecer um comportamento bom logo depois que ele acontece, com elogio, carinho ou algo de que a criança gosta. Isso aumenta a chance de ele acontecer de novo."
  ],
  [
    "Intervenção precoce",
    "É o apoio e o acompanhamento iniciados cedo, quando aparecem sinais de atraso ou de diferença no desenvolvimento. Nos primeiros anos a criança aprende muito. A família pode buscar orientação sem esperar um diagnóstico fechado."
  ],
  [
    "PEI (Plano Educacional Individualizado)",
    "É um documento da escola que define como adaptar o ensino às necessidades de cada aluno, com objetivos, estratégias e apoios. Costuma ser construído em conjunto por escola, família e profissionais."
  ],
  [
    "Profissional de apoio escolar",
    "É a pessoa que ajuda estudantes com deficiência na escola em atividades como alimentação, higiene e locomoção, quando isso for necessário. Ele não substitui o professor."
  ],
  [
    "Dislexia",
    "É uma dificuldade específica de aprendizagem da leitura e da escrita. Não tem relação com inteligência. A criança pode ler devagar, trocar letras e ter dificuldade com os sons das palavras. Precisa de avaliação e de apoio adequado."
  ],
  [
    "Discalculia",
    "É uma dificuldade específica de aprendizagem em matemática, como entender números, quantidades e cálculos. Não é preguiça nem falta de inteligência. Com avaliação e apoio, a criança pode aprender por outros caminhos."
  ],
  [
    "TOD",
    "Transtorno Opositor Desafiador. É um padrão frequente de irritação, de desafio às regras e de conflito com os adultos, que dura meses e atrapalha a vida. Toda criança desafia às vezes: só um profissional pode avaliar."
  ],
  [
    "Laudo",
    "É um documento escrito por um profissional de saúde, como um médico, com o resultado de uma avaliação. Pode trazer o diagnóstico e recomendações. A família pode precisar dele para buscar apoios, por exemplo na escola. O laudo não define quem a criança é."
  ]
];
export const DIREITOS = [
  {
    "id": "lei12764",
    "e": "💙",
    "titulo": "Pessoa com autismo é pessoa com deficiência",
    "lei": "Lei 12.764/2012 (Lei Berenice Piana)",
    "oque": "Essa lei criou a Política Nacional de Proteção dos Direitos da Pessoa com Transtorno do Espectro Autista. Ela diz que a pessoa com autismo é considerada pessoa com deficiência para todos os efeitos legais. Por isso, ela tem os direitos previstos para pessoas com deficiência.",
    "quem": "Pessoas com diagnóstico de autismo (TEA).",
    "onde": "Na assistência social do seu município (CRAS), na unidade de saúde e na escola. Se um direito não for respeitado, a família pode procurar a Defensoria Pública ou o Ministério Público.",
    "links": [
      [
        "Ler a Lei 12.764/2012 no Planalto",
        "https://www.planalto.gov.br/ccivil_03/_ato2011-2014/2012/lei/l12764.htm"
      ]
    ]
  },
  {
    "id": "ciptea",
    "e": "🪪",
    "titulo": "Carteira de identificação (CIPTEA)",
    "lei": "Lei 13.977/2020 (Lei Romeo Mion)",
    "oque": "A CIPTEA é a Carteira de Identificação da Pessoa com Transtorno do Espectro Autista. Ela ajuda a mostrar que a pessoa tem autismo e a garantir atenção e atendimento prioritário em serviços públicos e privados, principalmente na saúde, na educação e na assistência social.",
    "quem": "Pessoas com diagnóstico de autismo. Em geral, o pedido é feito pela família, com um relatório médico.",
    "onde": "Nos órgãos do seu estado ou município que emitem a carteira. Eles variam de lugar para lugar. Pergunte na assistência social ou na secretaria de saúde da sua cidade como fazer o pedido.",
    "links": [
      [
        "Ler a Lei 13.977/2020 no Planalto",
        "https://www.planalto.gov.br/ccivil_03/_ato2019-2022/2020/lei/l13977.htm"
      ]
    ]
  },
  {
    "id": "bpc",
    "e": "🏦",
    "titulo": "BPC/LOAS (benefício assistencial)",
    "lei": "Lei 8.742/1993 (Lei Orgânica da Assistência Social)",
    "oque": "O BPC é um benefício pago pelo INSS, de um salário mínimo por mês, a pessoas com deficiência (e a idosos) que tenham renda familiar muito baixa. Não é aposentadoria. Existem regras sobre renda e sobre a avaliação da deficiência, e elas podem mudar.",
    "quem": "Pessoas com deficiência de longo prazo, incluindo o autismo, cuja família tenha renda baixa. A família precisa estar inscrita no CadÚnico. Confirme no INSS os critérios atuais.",
    "onde": "No CRAS, para fazer ou atualizar o CadÚnico. O pedido do benefício é feito no INSS, pelo aplicativo ou site Meu INSS ou pelo telefone 135.",
    "links": [
      [
        "Site oficial do INSS",
        "https://www.gov.br/inss/pt-br"
      ],
      [
        "Ler a Lei 8.742/1993 no Planalto",
        "https://www.planalto.gov.br/ccivil_03/leis/l8742.htm"
      ]
    ]
  },
  {
    "id": "prioridade",
    "e": "⭐",
    "titulo": "Atendimento prioritário",
    "lei": "Lei 10.048/2000 e Lei 13.146/2015",
    "oque": "Pessoas com deficiência têm direito a atendimento prioritário em lugares como repartições públicas, bancos, serviços de saúde e transporte. Também têm direito a filas e assentos adequados. Em alguns lugares, pode ser pedido um documento que comprove a condição, como a CIPTEA ou o laudo.",
    "quem": "Pessoas com deficiência, incluindo pessoas com autismo, e quem as acompanha, conforme as regras de cada serviço.",
    "onde": "No próprio local de atendimento. Se o direito for negado, a família pode reclamar na ouvidoria do serviço ou procurar a Defensoria Pública.",
    "links": [
      [
        "Ler a Lei 10.048/2000 no Planalto",
        "https://www.planalto.gov.br/ccivil_03/leis/l10048.htm"
      ],
      [
        "Ler a Lei 13.146/2015 no Planalto",
        "https://www.planalto.gov.br/ccivil_03/_ato2015-2018/2015/lei/l13146.htm"
      ]
    ]
  },
  {
    "id": "escola",
    "e": "🏫",
    "titulo": "Direitos na escola",
    "lei": "Lei 12.764/2012 e Lei 13.146/2015",
    "oque": "A educação deve ser inclusiva. A escola não pode recusar a matrícula de uma criança por causa da deficiência ou do autismo. Em escola particular, não pode cobrar valor extra por isso. Quando a criança precisar, ela tem direito a um profissional de apoio escolar e às adaptações necessárias.",
    "quem": "Estudantes com deficiência, incluindo estudantes com autismo, em escolas públicas e particulares.",
    "onde": "Primeiro converse com a direção e a coordenação da escola. Se não resolver, procure a secretaria de educação do seu município ou estado, a Defensoria Pública ou o Ministério Público.",
    "links": [
      [
        "Ministério da Educação (gov.br)",
        "https://www.gov.br/mec/pt-br"
      ],
      [
        "Ler a Lei 13.146/2015 no Planalto",
        "https://www.planalto.gov.br/ccivil_03/_ato2015-2018/2015/lei/l13146.htm"
      ]
    ]
  },
  {
    "id": "lbi",
    "e": "📜",
    "titulo": "Lei Brasileira de Inclusão",
    "lei": "Lei 13.146/2015 (Estatuto da Pessoa com Deficiência)",
    "oque": "É a lei que reúne os direitos das pessoas com deficiência. Ela trata de saúde, educação, trabalho, assistência social, transporte, acessibilidade e outros temas. Seu objetivo é garantir igualdade e inclusão.",
    "quem": "Pessoas com deficiência, incluindo pessoas com autismo.",
    "onde": "No CRAS e na assistência social do seu município, que podem orientar a família. Os órgãos que cuidam dos direitos da pessoa com deficiência também ajudam.",
    "links": [
      [
        "Ler a Lei 13.146/2015 no Planalto",
        "https://www.planalto.gov.br/ccivil_03/_ato2015-2018/2015/lei/l13146.htm"
      ],
      [
        "Ministério dos Direitos Humanos (gov.br)",
        "https://www.gov.br/mdh/pt-br"
      ]
    ]
  }
];
export const TRILHAS = [
  {
    "id": "diagnostico",
    "e": "🧭",
    "cor": "lav",
    "nome": "Recebi um diagnóstico",
    "desc": "Primeiros passos, sem pressa.",
    "passos": [
      [
        "artigo",
        "diagnostico",
        "Recebi o diagnóstico. E agora?"
      ],
      [
        "artigo",
        "neuro",
        "O que é neurodiversidade?"
      ],
      [
        "artigo",
        "tea",
        "Autismo: entendendo o espectro"
      ],
      [
        "artigo",
        "caa",
        "Comunicação alternativa"
      ],
      [
        "tab",
        "direitos",
        "Direitos da família"
      ]
    ]
  },
  {
    "id": "crises",
    "e": "🌋",
    "cor": "coral",
    "nome": "Lidando com crises",
    "desc": "Entender, acalmar e se preparar.",
    "passos": [
      [
        "artigo",
        "crise",
        "Quando a emoção transborda"
      ],
      [
        "artigo",
        "nomear",
        "Dar nome ao que se sente"
      ],
      [
        "artigo",
        "c-crise",
        "Cartilha: guia da crise"
      ],
      [
        "artigo",
        "c-respirar",
        "Respirar para acalmar"
      ],
      [
        "hist",
        "bravo",
        "História social: Quando eu fico bravo"
      ]
    ]
  },
  {
    "id": "escola",
    "e": "🏫",
    "cor": "sun",
    "nome": "Ajudando na escola",
    "desc": "Estudo, atenção e parceria com a escola.",
    "passos": [
      [
        "artigo",
        "estudos",
        "Rotina de estudos em casa"
      ],
      [
        "artigo",
        "atencao",
        "Atenção e concentração"
      ],
      [
        "artigo",
        "leitura",
        "A leitura começa antes de ler"
      ],
      [
        "artigo",
        "escola",
        "Família e escola: uma parceria"
      ]
    ]
  }
];
export const CHECK_ITENS: string[] = [
  "Cartão do SUS",
  "Documentos de identificação (da criança e do responsável)",
  "Relatórios da escola",
  "Lista dos medicamentos em uso",
  "Anotar as dúvidas que eu quero perguntar",
  "Anotar o que mudou desde a última consulta"
];
export const QUIZ = [
  {
    "q": "Seu filho está em plena crise no mercado, chorando muito e se jogando no chão. O que fazer?",
    "ops": [
      "Garantir a segurança, falar pouco com voz calma e diminuir os estímulos",
      "Explicar com firmeza por que ele não deveria chorar",
      "Ameaçar tirar o brinquedo favorito dele"
    ],
    "c": 0,
    "exp": "Na crise, a criança perdeu o controle e não é hora de ensinar nem de dar sermão. Ajuda: segurança, poucas palavras, voz baixa e menos barulho e gente olhando.",
    "ref": "crise",
    "rt": "Quando a emoção transborda"
  },
  {
    "q": "A crise já passou e a criança está calma. E agora?",
    "ops": [
      "Dar uma bronca para ela não repetir",
      "Oferecer água ou colo e conversar com poucas palavras, e pensar no que veio antes",
      "Fingir que nada aconteceu e nunca mais falar nisso"
    ],
    "c": 1,
    "exp": "Depois da crise, acolha e converse pouco: \"Você ficou muito bravo. Já passou. Eu estou aqui.\" Também vale pensar se havia fome, sono, barulho ou mudança na rotina.",
    "ref": "crise",
    "rt": "Quando a emoção transborda"
  },
  {
    "q": "Seu filho corre dentro de casa. Qual frase costuma funcionar melhor?",
    "ops": [
      "\"Não corre!\"",
      "\"Ande devagar.\"",
      "\"Se correr de novo, vai ficar de castigo o mês todo!\""
    ],
    "c": 1,
    "exp": "Dizer o que fazer funciona melhor do que dizer só o que não fazer. Evite prometer castigos que você não vai cumprir.",
    "ref": "limites",
    "rt": "Limites com afeto"
  },
  {
    "q": "Seu filho não quer escovar os dentes antes de dormir. O que pode ajudar?",
    "ops": [
      "Oferecer uma escolha: \"Quer escovar antes ou depois de vestir o pijama?\"",
      "Gritar até ele obedecer",
      "Deixar sem escovar para evitar briga"
    ],
    "c": 0,
    "exp": "Oferecer escolhas dá um pouco de controle à criança e mantém o limite. Combine poucas regras, claras, e seja constante.",
    "ref": "limites",
    "rt": "Limites com afeto"
  },
  {
    "q": "Seu filho usa figuras para se comunicar e você teme que ele deixe de falar. O que fazer?",
    "ops": [
      "Esconder as figuras para ele ter que falar",
      "Usar as figuras junto com a fala e valorizar toda tentativa de comunicação",
      "Só deixar as figuras quando ele pedir com palavras"
    ],
    "c": 1,
    "exp": "A comunicação alternativa não atrapalha a fala e muitas vezes até ajuda, porque diminui a frustração. Deixe a prancha ao alcance e dê tempo para a criança responder.",
    "ref": "caa",
    "rt": "Toda forma de comunicação vale"
  },
  {
    "q": "Seu filho chora porque o passeio acabou. Como ajudar a nomear o que ele sente?",
    "ops": [
      "\"Pare de chorar, não foi nada.\"",
      "\"Você está triste porque o passeio acabou.\"",
      "\"Se parar de chorar, amanhã tem outro passeio.\""
    ],
    "c": 1,
    "exp": "Dar nome ao que a criança sente deixa o sentimento menos assustador. Aceite a emoção e oriente o comportamento: \"Pode ficar triste.\"",
    "ref": "nomear",
    "rt": "Dar nome ao que se sente"
  },
  {
    "q": "A tarefa de casa vira briga todos os dias. O que ajuda?",
    "ops": [
      "Estudar por horas seguidas até terminar",
      "Mesmo horário e lugar, tarefa em partes pequenas, com pausas curtas",
      "Fazer a tarefa por ela para acabar logo"
    ],
    "c": 1,
    "exp": "Pouco tempo, todo dia, do jeito certo, rende mais do que horas de briga. Valorize o esforço e, se a briga continuar, converse com a escola e com a equipe.",
    "ref": "estudos",
    "rt": "Rotina de estudos em casa"
  },
  {
    "q": "Seu filho passa muito tempo em telas rápidas e tem dificuldade em atividades mais lentas, como a leitura. O que fazer?",
    "ops": [
      "Combinar o tempo de tela de acordo com a idade e oferecer atividades mais calmas",
      "Aumentar o tempo de tela para ele se acalmar",
      "Proibir todas as telas de uma vez, sem conversar"
    ],
    "c": 0,
    "exp": "Telas muito rápidas por muito tempo podem dificultar atividades mais lentas. Combinar o tempo de acordo com a idade, desligar a TV durante tarefas e fazer pausas com movimento ajuda.",
    "ref": "atencao",
    "rt": "Atenção e concentração"
  }
];
export const IMPRIMIVEIS = [
  {
    "id": "emocoes",
    "e": "😊",
    "t": "Cartões das emoções",
    "d": "6 cartões para recortar. A criança aponta como está se sentindo."
  },
  {
    "id": "primeiro",
    "e": "➡️",
    "t": "Quadro \"Primeiro… depois…\"",
    "d": "Ajuda a criança a aceitar uma tarefa sabendo o que vem depois."
  },
  {
    "id": "termometro",
    "e": "🌡️",
    "t": "Termômetro da calma",
    "d": "Do \"calmo\" ao \"explodindo\", com espaço para combinar o que fazer."
  },
  {
    "id": "rotina",
    "e": "🗓️",
    "t": "Rotina em branco",
    "d": "8 quadros para desenhar ou colar as figuras da rotina."
  },
  {
    "id": "estrelas",
    "e": "⭐",
    "t": "Quadro de conquistas",
    "d": "Metas da semana com estrelinhas para pintar ou colar."
  }
];
export const SOBRE_PADRAO = {
  "sobre": "O Ludicamente é um portal educativo de orientação parental em desenvolvimento. Cada criança tem seu jeito e seu tempo de crescer.",
  "formacoes": "Equipe de psicologia e desenvolvimento de tecnologia.",
  "atuacao": "Materiais educativos para famílias e cuidadores / Atividades de aprendizagem e desenvolvimento",
  "locais": "Sala Multissensorial, Centro de Convivência Infantil, Nova Bandeirantes/MT. Confirme a disponibilidade antes de se deslocar."
};
export const CORES_JOGO: [string, string][] = [
  [
    "Vermelho",
    "#FF5A5A"
  ],
  [
    "Amarelo",
    "#FFD43B"
  ],
  [
    "Azul",
    "#4A9FF5"
  ],
  [
    "Verde",
    "#2EBF91"
  ],
  [
    "Roxo",
    "#9B7BF5"
  ],
  [
    "Laranja",
    "#FF9F43"
  ],
  [
    "Rosa",
    "#F06BA8"
  ]
];
export const BICHOS_JOGO: [string, string, string][] = [
  [
    "🐮",
    "Vaca",
    "vaca"
  ],
  [
    "🐶",
    "Cachorro",
    "cachorro"
  ],
  [
    "🐱",
    "Gato",
    "gato"
  ],
  [
    "🐷",
    "Porquinho",
    "porco"
  ],
  [
    "🐑",
    "Ovelha",
    "ovelha"
  ],
  [
    "🐔",
    "Galo",
    "galo"
  ],
  [
    "🦆",
    "Pato",
    "pato"
  ],
  [
    "🐴",
    "Cavalo",
    "cavalo"
  ],
  [
    "🐸",
    "Sapo",
    "sapo"
  ],
  [
    "🐝",
    "Abelha",
    "abelha"
  ]
];
export const SOMBRAS_JOGO: string[] = [
  "🐘",
  "🦒",
  "🐢",
  "🐟",
  "🦋",
  "🐞",
  "🚗",
  "✈️",
  "🍎",
  "🏠",
  "⭐",
  "🎈",
  "🐧",
  "🦆",
  "🚲",
  "🌳"
];
export const LETRAS_JOGO: [string, string][] = [
  [
    "🍌",
    "Banana"
  ],
  [
    "🐱",
    "Gato"
  ],
  [
    "🏠",
    "Casa"
  ],
  [
    "🌞",
    "Sol"
  ],
  [
    "🐟",
    "Peixe"
  ],
  [
    "🦆",
    "Pato"
  ],
  [
    "🍇",
    "Uva"
  ],
  [
    "🚗",
    "Carro"
  ],
  [
    "🌙",
    "Lua"
  ],
  [
    "⚽",
    "Bola"
  ],
  [
    "🎲",
    "Dado"
  ],
  [
    "🚢",
    "Navio"
  ],
  [
    "🐭",
    "Rato"
  ],
  [
    "🐮",
    "Vaca"
  ],
  [
    "🦓",
    "Zebra"
  ],
  [
    "🍰",
    "Bolo"
  ]
];
export const ALFABETO: string[] = [
  "A",
  "B",
  "C",
  "D",
  "E",
  "F",
  "G",
  "H",
  "I",
  "J",
  "L",
  "M",
  "N",
  "O",
  "P",
  "R",
  "S",
  "T",
  "U",
  "V",
  "Z"
];
export const FRUTAS_JOGO: [string, string][] = [
  [
    "🍎",
    "Maçã"
  ],
  [
    "🍌",
    "Banana"
  ],
  [
    "🍇",
    "Uva"
  ],
  [
    "🍊",
    "Laranja"
  ],
  [
    "🍓",
    "Morango"
  ],
  [
    "🍉",
    "Melancia"
  ],
  [
    "🍍",
    "Abacaxi"
  ],
  [
    "🥕",
    "Cenoura"
  ],
  [
    "🍞",
    "Pão"
  ],
  [
    "🥛",
    "Leite"
  ],
  [
    "🧀",
    "Queijo"
  ],
  [
    "🥚",
    "Ovo"
  ],
  [
    "🍅",
    "Tomate"
  ],
  [
    "🥦",
    "Brócolis"
  ]
];
export const TRANSP_JOGO: [string, string][] = [
  [
    "🚗",
    "Carro"
  ],
  [
    "🚌",
    "Ônibus"
  ],
  [
    "🚲",
    "Bicicleta"
  ],
  [
    "✈️",
    "Avião"
  ],
  [
    "🚂",
    "Trem"
  ],
  [
    "🚢",
    "Navio"
  ],
  [
    "🚁",
    "Helicóptero"
  ],
  [
    "🚑",
    "Ambulância"
  ],
  [
    "🛵",
    "Moto"
  ],
  [
    "🚜",
    "Trator"
  ]
];
export const CORPO_JOGO: [string, string][] = [
  [
    "👁️",
    "Olho"
  ],
  [
    "👂",
    "Orelha"
  ],
  [
    "👃",
    "Nariz"
  ],
  [
    "👄",
    "Boca"
  ],
  [
    "✋",
    "Mão"
  ],
  [
    "🦶",
    "Pé"
  ],
  [
    "🦷",
    "Dente"
  ],
  [
    "👅",
    "Língua"
  ],
  [
    "🦵",
    "Perna"
  ],
  [
    "💪",
    "Braço"
  ]
];
export const PROFS_JOGO: [string, string, string][] = [
  [
    "🧑‍🚒",
    "Bombeiro(a)",
    "apaga o fogo"
  ],
  [
    "🧑‍⚕️",
    "Médico(a)",
    "cuida da nossa saúde"
  ],
  [
    "🧑‍🏫",
    "Professor(a)",
    "ensina na escola"
  ],
  [
    "🧑‍🍳",
    "Cozinheiro(a)",
    "faz a comida"
  ],
  [
    "👮",
    "Policial",
    "ajuda a proteger as pessoas"
  ],
  [
    "🧑‍🌾",
    "Agricultor(a)",
    "planta os alimentos"
  ],
  [
    "🧑‍✈️",
    "Piloto",
    "voa o avião"
  ],
  [
    "🧑‍🔧",
    "Mecânico(a)",
    "conserta carros"
  ],
  [
    "🧑‍🎨",
    "Artista",
    "pinta quadros"
  ],
  [
    "🧑‍🚀",
    "Astronauta",
    "viaja pelo espaço"
  ]
];
export const OPOSTOS_JOGO: [[string, string], [string, string]][] = [
  [
    [
      "🔥",
      "Quente"
    ],
    [
      "❄️",
      "Frio"
    ]
  ],
  [
    [
      "🐘",
      "Grande"
    ],
    [
      "🐭",
      "Pequeno"
    ]
  ],
  [
    [
      "☀️",
      "Dia"
    ],
    [
      "🌙",
      "Noite"
    ]
  ],
  [
    [
      "⬆️",
      "Em cima"
    ],
    [
      "⬇️",
      "Embaixo"
    ]
  ],
  [
    [
      "🔓",
      "Aberto"
    ],
    [
      "🔒",
      "Fechado"
    ]
  ],
  [
    [
      "🐇",
      "Rápido"
    ],
    [
      "🐢",
      "Devagar"
    ]
  ],
  [
    [
      "😀",
      "Feliz"
    ],
    [
      "😢",
      "Triste"
    ]
  ],
  [
    [
      "🌞",
      "Claro"
    ],
    [
      "🌚",
      "Escuro"
    ]
  ]
];
export const PADROES_EMO: string[] = [
  "🔴",
  "🔵",
  "🍎",
  "🍌",
  "⭐",
  "🐶",
  "🐱",
  "🌸"
];

export const SONS = [
  { id: "chuva", e: "🌧️", nome: "Chuva" },
  { id: "mar", e: "🌊", nome: "Mar" },
  { id: "branco", e: "☁️", nome: "Ruído branco suave" },
  { id: "coracao", e: "💓", nome: "Batidinha do coração" },
] as const;

export const TEMAS_AP: [string, string][] = [
  ["todos", "Todos"],
  ["psicologia", "💗 Emoções e comportamento"],
  ["psicopedagogia", "📚 Aprendizagem e escola"],
  ["neurodiversidade", "♾️ Autismo, TDAH e neurodiversidade"],
  ["brincar", "🧸 Brincar e desenvolver"],
  ["idade", "👶 Desenvolvimento por idade"],
];

export const TIPOS_AP: [string, string][] = [
  ["todos", "Todos"],
  ["ler", "📝 Ler"],
  ["estudo", "📄 Estudos e docs"],
  ["assistir", "🎬 Assistir"],
  ["pdf", "PDF"],
  ["baixar", "📥 Baixar"],
];

export const FERRAMENTAS = [
  { id: "prancha", e: "🗣️", cor: "lav", t: "Prancha de comunicação", d: "Cartões que falam em voz alta." },
  { id: "timer", e: "⏳", cor: "mint", t: "Timer visual", d: "A criança vê o tempo passar." },
  { id: "historias", e: "📖", cor: "coral", t: "Histórias sociais", d: "Para se preparar para o que vem." },
  { id: "rotina", e: "🗓️", cor: "sun", t: "Rotina visual", d: "Monte a rotina do dia com figuras." },
  { id: "emocoes", e: "🌡️", cor: "pink", t: "Termômetro das emoções", d: "Como a criança está se sentindo?" },
  { id: "respirar", e: "🌬️", cor: "sky", t: "Respire com Ludi", d: "Respirar juntos para acalmar." },
  { id: "sons", e: "🌙", cor: "lav", t: "Sons para acalmar", d: "Chuva, mar e outros sons suaves." },
  { id: "jogos", e: "🎮", cor: "mint", t: "Joguinhos", d: "Jogos para a criança tocar na tela." },
  { id: "mitos", e: "🤔", cor: "sun", t: "Mito ou verdade?", d: "Cartões para virar e descobrir." },
  { id: "brincadeiras", e: "🎡", cor: "coral", t: "Roleta e brincadeiras", d: "Ideias para brincar junto, sem tela." },
  { id: "imprimir", e: "🖍️", cor: "sky", t: "Materiais para imprimir", d: "Cartões das emoções, primeiro/depois e mais." },
] as const;

export const SECOES_FAM = [
  { id: "jornada", e: "🌱", cor: "pink", t: "Minha jornada", d: "Estrelas, metas e conquistas." },
  { id: "trilhas", e: "🧭", cor: "lav", t: "Trilhas de aprendizado", d: "Um passo de cada vez." },
  { id: "direitos", e: "⚖️", cor: "sky", t: "Direitos", d: "Leis e benefícios, em linguagem simples." },
  { id: "agenda", e: "📅", cor: "coral", t: "Agenda e Agendamentos", d: "Encontros e marcação de horários." },
  { id: "checklist", e: "📋", cor: "mint", t: "Checklist da consulta", d: "O que levar e o que perguntar." },
  { id: "duvidas", e: "💬", cor: "sun", t: "Dúvidas frequentes", d: "Respostas rápidas." },
  { id: "glossario", e: "📘", cor: "sky", t: "Glossário", d: "Palavras difíceis, explicadas." },
  { id: "quiz", e: "🧠", cor: "lav", t: "Quiz para os pais", d: "O que fazer quando...?" },
  { id: "mensagem", e: "💌", cor: "pink", t: "Mande sua dúvida ou sugestão", d: "Mensagem anônima para a equipe." },
  { id: "contato", e: "📞", cor: "mint", t: "Contato", d: "Onde e como falar com a equipe." },
] as const;
