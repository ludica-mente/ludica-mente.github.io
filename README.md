# Ludicamente – Orientação Parental | V0.6.0

**Licença do software:** [AGPL-3.0-only](LICENSE). Consulte [escopo, direitos de terceiros e orientações para contribuições](LICENSING.md).

**Prévia técnica de desenvolvimento, não homologada para produção.** Base: ZIP V0.0, preservado separadamente. Referência de desenvolvimento: Relatório Mestre RM 1.0 e Kanban Ludicamente. A identidade visual definitiva e as funcionalidades faltantes serão implementadas nas próximas versões.

## Executar em ambiente de desenvolvimento

Pré-requisitos: Node.js 22 (>=22.12), Bun instalado, acesso ao registry das dependências. O manifesto foi reduzido a 11 dependências diretas e o lockfile foi revisado offline a partir das resoluções originais. A instalação congelada ainda não foi validada pelo Bun. Não misture npm e Bun.

```bash
bun --version
node --version
bun install --frozen-lockfile
bun run verify:preview
bun run dev
```

Abra o endereço exibido pelo Vite. Para verificar e gerar os arquivos estáticos:

```bash
bun run check
bun run preview
```

`check` roda verificação de isolamento, typecheck, testes, build e verificação do resultado. O workflow `.github/workflows/ci.yml` gera um artefato de CI. O workflow `.github/workflows/pages.yml` publica a prévia na branch main após as verificações. Confirme a versão de Bun que passar no CI e fixe-a em etapa posterior. Não há `dist` pré-compilado nesta entrega, pois não foi possível instalar as dependências.

## Navegação para hospedagem estática

Vite `base: './'`, navegação por hash e arquivo `.nojekyll`. Exemplos após instalação:

- `#inicio`, `#paginas`, `#paginas/autismo`
- `#crianca/prancha`, `#familia/jornada`
- `#familia/duvidas/0`, `#familia/glossario/1`
- `#aprender/ler`, `#conteudo/artigo/crise`, `#busca`

Configure Pages com GitHub Actions para servir o `dist/` gerado pelo workflow de publicação após os testes e valide URLs de projeto, recarga, voltar/avançar e recursos em subdiretório. A prévia pública foi autorizada para testes, sem dados pessoais ou serviços de backend. `noindex` e `robots.txt` não são controle de acesso. Repositório: https://github.com/ludica-mente/ludica-mente.github.io.

## Backend

A prévia não inicializa Firebase nem executa Express ou APIs de IA. As integrações antigas foram retiradas da árvore ativa e permanecem no ZIP V0.0 privado. A camada `src/services/preview.ts` rejeita operações remotas, sem sucesso fictício. Administração, acesso restrito de famílias, indicadores remotos, agendamentos, mensagens, avaliações online, checklist de consulta e IA ficam indisponíveis. Não introduzir chaves de IA ou credenciais no frontend. A arquitetura Supabase e o roteador de cotas permanecem etapas futuras, com autorização e validação próprias. Não insira dados pessoais nesta prévia. Links e fontes externos do conteúdo podem exigir rede.

Os relatórios internos de auditoria e continuidade são preservados no Drive privado do projeto. Os materiais educativos exigem revisão editorial e de autoria; o visualizador será implementado na V0.6.

## Teste adicional de navegador (após build)

```bash
python -m pip install playwright==1.57.0
python -m playwright install chromium
python scripts/browser-smoke.py
```

A suíte utiliza o dist local sob um subdiretório, bloqueia chamadas externas e não publica o site. Em ambiente offline, com TypeScript global disponível: `TYPESCRIPT_PATH=$(npm root -g)/typescript node scripts/test-offline.cjs`. Isso não substitui o build nem o typecheck.

## Prévia pública
Os cinco PDFs originais permanecem no cofre privado até a integração e revisão editorial. A apresentação profissional e os locais de atendimento específicos estão pendentes de confirmação. Esta prévia não oferece atendimento clínico ou agendamento.

## V0.4.2
Novidades com seis destaques do acervo inicial e suporte a publicações datadas futuras; nenhum vídeo inventado. Prancha com 28 frases em duas vozes sintetizadas pt-BR (eSpeak, variantes f3/m3, MP3 incorporado) e seleção de vozes portuguesas oferecidas pelo dispositivo; preferência local. As duas vozes embutidas não são gravações humanas. Testes de navegação e build permanecem obrigatórios.

## V0.4.3
Ações Abrir, Baixar texto e Imprimir nos materiais de leitura e cartilhas em Aprender e Biblioteca Digital; impressão A4 isolada, com opção de salvar PDF pelo navegador. PDF original ainda não integrado. Estrutura da aba Páginas mantida até validação da proposta de navegação.

## V0.4.4
Correção solicitada nos cartões da seção Novidades da página inicial: ações Abrir, Baixar (TXT) e Imprimir (A4 / salvar PDF) em cada material de leitura, usando o componente compartilhado. Vídeos mantêm somente ação de assistir; acervo e PDFs privados preservados.

## V0.4.5

Tema claro, escuro e sistema, com preferência local, tokens de superfície e contraste, sem alterar os materiais impressos. Meta WCAG 2.2 AAA; auditoria integral ainda pendente.

Internacionalização inicial: Português (Brasil), English e Español na navegação, controles, aviso técnico e rodapé. O seletor salva a preferência; conteúdo interno e diálogos ainda são pt-BR, marcados com `lang` e aviso de tradução em andamento. Tradução integral de páginas, jogos, busca, áudios e acervo, com revisão editorial, é pendente. Não declarar a plataforma integralmente trilíngue.

## V0.4.6
Orientações com oito temas, redistribuição por atalhos e rotas antigas preservadas. Central de preferências, contraste, movimento, fonte, favoritos locais, modo leitura, expansão das ferramentas e caminho de navegação. Traduções parciais e meta AAA; ver relatório e testes, sem declaração de conformidade.

## V0.4.7
Controles de aparência, idioma, fonte, contraste, movimento, leitura e voz visíveis diretamente no cabeçalho, sem menu expansível. Reflow, nomes acessíveis, alternativa de teclado no desenho, tradução ampliada da interface, prancha de 28 frases em três idiomas e busca por termos traduzidos. Vozes portuguesas existentes preservadas; inglês e espanhol usam vozes compatíveis do dispositivo, quando disponíveis. Testes de regressão de rotas, árvore de acessibilidade e largura em Chromium; não substituem teste manual com leitores de tela nem certificam WCAG. O conteúdo educativo ainda exige tradução e revisão editorial; não afirmar conformidade AAA ou localização integral.

## V0.4.8
Hotfix de reflow no cabeçalho aberto: largura explícita, grid de coluna com minmax(0, 1fr) em telas estreitas, seletores com largura limitada e rótulos quebráveis. CI V0.4.7 compilou, mas bloqueou deploy no teste CSS de 320 px / fonte 200% (337 px de largura real). Gates preservados; testes de regressão ampliados.

## V0.4.9
Restaura a largura original de 1100 px e tamanhos de grade no desktop; cabeçalho compacto com preferências visíveis, fonte escalável e alvos mínimos de 44 px. Corrige rodapé escuro, opções de voz e superfícies selecionadas. Papel de desenho e impressão preservados. Atualiza a versão exibida.

## V0.4.10
Ampliação da localização pt-BR/en/es nos controles das páginas temáticas, biblioteca, rede de apoio, FAQ, jogos, rotina, emoções, sons e mensagens de erro. Questões de letras calculam a resposta a partir da palavra localizada, com vocabulário verificado em testes unitários e testes de interação. Mantém rotas, arquivos de áudio pt-BR e preferências visuais. Não altera textos editoriais originais, materiais impressos, nem serviços indisponíveis na prévia. Ainda há metadados, textos educativos e controles de seções futuras que exigem tradução/revisão; não declarar localização integral.

## V0.4.10-1
Assistente IA flutuante global, sem duplicação no cabeçalho, hero ou rodapé. Abre diálogo informativo acessível enquanto o backend permanece indisponível; nenhum dado coletado. Cabeçalho e navegação fixos durante a rolagem quando ocupam até 45% da altura útil; em telas pequenas ou zoom alto, a navegação permanece fixa se couber e as preferências não bloqueiam a leitura. Preserva layout, idiomas e alvos de interação.

## V0.4.10-2
Cabeçalho completo em fluxo normal; somente navegação compacta fixa quando cabe na altura útil, com acesso rápido à busca, fonte, tema e preferências. Fundo discretamente translúcido na rolagem, sólido em alto contraste ou redução de transparência. Sem colapso dinâmico de altura, preservando reflow e foco. Leitor PDF completo permanece V0.6.

## V0.4.10-3
Correção do gate de publicação: V0.4.10-2 passou no build e fixture CSS, mas browser-smoke procurava os rótulos antigos Aparência e Alto contraste. Atualizados para Tema e Contraste alto, preservando ações e verificações de acessibilidade. Teste adicional do vidro fosco durante rolagem e da superfície opaca em alto contraste. Layout aprovado V0.4.10-2 preservado, sem mudanças no leitor PDF futuro.

## V0.4.10-4
Barra compacta com busca identificada, grupo de tamanho de texto, tema claro/escuro, retorno ao topo e engrenagem. Preferências em diálogo lateral acessível, com controles verticais, Escape, foco restaurado e persistência. Voz do dispositivo sempre disponível como escolha, com seleção automática de voz portuguesa do navegador e fallback local se indisponível.

## V0.4.10-5
Barra única com quatro abas e rótulos completos; Aprender reúne Biblioteca digital, Orientações e pesquisa no catálogo em menu lateral adaptável. Links antigos preservados. Marca e especialidade na Home; Quem sou acessível em Para a família e rodapé. Fonte com percentual na barra; preferências e IA preservadas.

## V0.5.0
Identidade visual verde aprovada, arte de Lud em pelúcia derivada da referência aprovada e sem textos rasterizados, Home com busca real e três caminhos, tokens verdes globais nos temas claro/escuro e ícones de navegação SVG. Configurações, rotas, IA em preparação, controles de acessibilidade e acervo preservados. Material educativo permanece em revisão, auditoria AAA integral pendente.

## V0.5.1
Reconstrói a Home em largura integral com cenário decorativo sem textos, onda contínua, Lud integrada, marca L em SVG, navegação leve, busca e três caminhos funcionais. Mantém preferências, rotas, conteúdo e configuração de tema; o cenário de marca verde permanece nos dois temas, com superfícies escuras nas demais áreas quando selecionado. Ajusta contraste por texto verde escuro e mantém alto contraste e reflow. Os avisos de prévia continuam disponíveis abaixo da apresentação. Não declara equivalência pixel a pixel nem conformidade AAA integral.

### V0.5.1 — hotfix de homologação
A publicação foi bloqueada na rota de busca porque a auditoria aplicava o limite de 1100 px a uma sobreposição sobre a Home de largura integral. Corrige a expectativa por rota de fundo, testa busca e artigo sobre Home e Aprender e mantém os limites de largura, reflow e demais gates. Nenhuma alteração de aparência ou de comportamento do portal neste hotfix.

## V0.5.2
Refina a composição segundo o último mockup aprovado 1672 × 941, preservando o enquadramento sem recorte. Cabeçalho branco, título branco com contorno de contraste, busca creme e rosa, cartões proporcionais à largura; textos localizados, quatro abas reais e controles de acessibilidade preservados. Alto contraste mantém superfícies sólidas. Não constitui conformidade AAA integral ou reprodução pixel a pixel.

A Lud exibe um balão de convite desde a abertura da Home; cada ativação por toque, clique ou teclado alterna as dicas localizadas. A mensagem é uma região de status anunciada de forma não intrusiva. Testes de regressão verificam convite, ciclo, teclado e visibilidade.

## V0.5.3
Refina cabeçalho e busca conforme referências de comparação: barra superior de altura constante mais baixa, gradiente alinhado à arte, vidro com opacidade progressiva em 360 px de rolagem, sem saltos de layout; redução de movimentos e transparência preservadas. Busca com peso tipográfico 500, proporções reduzidas, texto verde e seta SVG arredondada. Mantém mascote, balão, rotas e preferências.

## V0.5.4
Home: tema escuro próprio, fonte proporcional à preferência, leitura simplificada, redução de movimento sem alteração abrupta do vidro e barra única. Lud reinicia o convite ao entrar/recarregar a Home (inclusive restauração de página); quatro cartões de atalho para seções reais, sem duplicar o menu. Cartões fluidos, composição adaptada a telas baixas, botão IA com nome completo e tela cheia do portal disponível nas configurações quando suportada pelo navegador. Ir ao conteúdo continua visível ao receber foco por teclado. Vozes e funções educativas preservadas; IA continua em preparação. Testes locais isolados não equivalem a build React/CI nem auditoria WCAG integral.

## V0.5.5
Refina a Home conforme referência visual: transição cromática entre cena e cartões, gradientes, bordas claras, proporções dos ícones e busca, tipografia e distribuição do título. Quatro atalhos reais, Lud, idiomas, preferências e alto contraste preservados.

## V0.5.6
Refina o cabeçalho com marca vetorial baseada na referência, proporções e gradiente contínuo. Controles, temas e acessibilidade preservados. Comparação local não comprova igualdade pixel a pixel; build e deploy dependem do CI.

### V0.5.6 hotfix
Corrige a transição de 0,01 ms introduzida pela regra global de movimento reduzido, que mantinha temporariamente o filtro anterior no cabeçalho. Verifica a remoção imediata e o retorno do vidro nas preferências do portal e do sistema; auditoria real preservada.

## V0.5.7
Home: navegação branca com fonte maior e divisória, gradiente suave sem escurecer a Lud, cartões e ícones harmonizados, rodapé compacto com botão voltar ao topo. Mantém preferências e testes anteriores.

## V0.5.8
Home: fundo fixo decorativo da Lud (imagem fornecida pelo responsável, WebP local), superfícies foscas translúcidas e paleta dos temas preservada. A abertura aprovada permanece opaca; alto contraste, modo leitura, transparência reduzida e impressão não exibem o fundo.

## V0.5.9
Substitui o fundo decorativo da Home por uma família de dinossauros segurando um coração multicolorido em tons pastéis, arte aprovada pelo responsável. Fundo fixo em largura integral, composição sem recorte em celular, transparência suave nos dois temas. Mantém a abertura da Lud, cartões foscos, modo leitura, alto contraste e impressão.

## V0.5.10
Reorganiza apenas a parte inferior da Home em seções semânticas orientadas às famílias; prioriza caminhos e ferramentas, amplia tipografia e contraste, usa painéis foscos mais legíveis, preserva família Dino no fundo, atalhos, idiomas e preferências.

## V0.5.11
Rodapé opaco em verde escuro, tipografia maior e contraste reforçado; a família Dino existente passa a decorar as rotas internas, sem alterar a Home aprovada. Fundo omitido no modo leitura, alto contraste, transparência reduzida e impressão. Administração permanece em preparação, sem ativação; implementação administrativa adiada a pedido do responsável.

## V0.5.12
Reorganiza Aprender (filtros e materiais), Com a criança (11 ferramentas em três grupos) e Para a família (10 recursos em três grupos). Nova aba Responsáveis reutiliza a rota institucional #sobre e aceita #responsaveis; perfis do desenvolvedor e da psicóloga e contatos aguardam dados confirmados. Home e rodapé preservados, com nova aba na navegação; estilos internos seguem a paleta e tipografia aprovadas. Administração e serviços dinâmicos continuam desativados. Nenhum dado profissional novo publicado.

### V0.5.12 hotfix — cabeçalho compacto
O CI identificou quebra do cabeçalho após a inclusão da quinta aba. Ajustados espaços horizontais e largura da marca em desktops intermediários, sem reduzir a fonte ou os alvos de interação. Fixture inclui o ícone de busca e verifica fontes alternativas e rótulos PT/EN/ES a 1280 px. O limite de 90 px foi preservado. Homologação remota depende do CI.

## V0.5.13
Configurações em painel lateral arredondado, com grupos verdes, tipografia ampliada e contraste nos temas claro/escuro. Configurações, aviso de IA, busca e leitor fecham por clique/toque no fundo externo; cliques internos, arrastos iniciados no painel e gestos cancelados não fecham. Escape, botão Fechar, foco e histórico preservados. IA e administração continuam desativadas.

Cabeçalho: rótulos e ícones verde-claro em todas as rotas, destaque selecionado claro com texto escuro; alto contraste preservado.

## V0.5.14
Paleta verde pastel mais firme nos painéis e cartões da Home e páginas internas; tema escuro com fundo suave e abertura escura sem apagar Lud. Transparência ajustável (0–100, padrão 50), persistência local, restauração e limites de contraste. Modos leitura, alto contraste, impressão e redução de transparência mantêm superfícies sólidas. Ícone SVG de voltar ao topo compartilhado no rodapé e cabeçalho. Sem upload de fotos ou alterações na administração.

## V0.5.15
Identidade de navegação própria: Descobrir, Brincar juntos, Vida em família e Nossa equipe; rotas anteriores mantidas. Biblioteca em largura maior, índice horizontal, favoritos independentes, novos ícones SVG, caminhos na Home e prévia de chat Converse com a Lud sem backend ou envio de dados. Paleta V0.5.14 preservada; sem publicação de dados profissionais.

V0.5.15: vidro de rolagem também nas rotas internas e superfícies foscas ajustáveis nas seções; mantém cores RGB da V0.5.14, controle de transparência, fundos e alternativas de alto contraste/leitura/impressão.

Ajuste final V0.5.15: vidro suave em conteúdos e cartões internos, com composição de transparência em camadas (painel + cartão), preservação do contraste de texto e alternativas opacas de acessibilidade.

## V0.5.16 — auditoria e estabilidade
- Uma camada de vidro por painel, cartões translúcidos sem segundo desfoque. A auditoria da aplicação e a fixture verificam o mesmo botão Conheça o projeto, os extremos do controle e os fallbacks opacos.
- Corrige volume ao vivo dos sons, cancelamento de sequências e roleta ao sair, e efeitos colaterais do timer fora do atualizador de estado.
- Valida datas/horas reais na rotina de agendamento ainda desativada; calcula dias úteis no calendário local. Preserva rotina visual vazia após recarregar.
- Mantém paleta, rotas, favoritos, IA e administração desativadas. O build, browser-smoke e browser-audit completos continuam obrigatórios no CI/Pages.

- Controle compartilhado de volume de 0 a 100%, botões −/+ nas seis ferramentas sonoras e no leitor; preferência local, ajuste imediato para gravações e áudio contínuo, próximas falas para síntese de voz. Vídeos externos usam seu próprio player.

## V0.5.17 — busca unificada com a Lud
- Diálogo responsivo, temas clicáveis, resultados com links reais para rotas locais e sugestões do acervo. Cabeçalho e chamada da Home compartilham a busca.
- Contrato opcional `SearchProvider`: distingue cota, indisponibilidade e resposta, aceita cancelamento, limita sugestões às rotas do catálogo, preserva busca local. Sem provedor configurado na prévia, sem transmissão de perguntas. A integração real depende de backend autenticado com cotas e proteção de dados; não inserir informações pessoais ou clínicas. A busca local não é apresentada como IA.

## V0.5.18
Nome Ludi, transparência relativa de seções +20% mantendo alfas dos cards, menu da biblioteca compacto, ícones de interface e perfil profissional informado. Pictogramas da prancha preservados. A cartilha de brincadeiras recebe rascunho educativo sinalizado para revisão. Sem novos serviços, dados pessoais de visitantes ou administração ativa. Foto e PDFs ainda precisam de confirmação de disponibilidade/uso.

### V0.5.18 — revisão de interface, equipe e acervo
- Corrigida referência residual `onOpenAiWithQuestion` (TS2304); a assistência externa continua desativada.
- Nome público Ludi, ícones SVG decorativos, favicon Dino e navegação da biblioteca; os pictogramas funcionais da prancha permanecem.
- Transparência adicional apenas nos painéis, limitada pelo teste conservador de contraste >= 7:1; os valores alfa dos cartões não foram alterados.
- Equipe: fotografias fornecidas para publicação, perfis e dados informados, proposta educativa e história da parceria. Depoimento clínico reservado para avaliação ética. CRAS separado do local de atendimento, dados institucionais a confirmar.
- Acervo estático existente: 16 artigos, 4 resumos de estudos e 5 cartilhas. Acrescentadas duas fichas educativas em revisão, indexadas no leitor local. PDFs originais no Drive não foram copiados nem tornados públicos; é necessária revisão de autoria, duplicatas, referências e acesso antes de integração. Conteúdo clínico existente requer validação profissional, e referências científicas ainda precisam de conferência bibliográfica.
- Fluxo futuro: administração autorizada cadastra título, tema, autoria, revisão, capa e arquivo ou URL pública permitida; PDF local ou armazenamento próprio pode ser aberto em leitor interno. Manter pesquisa e catálogo independentes de IA. Agenda, mensagens, IA externa e administração sem operações reais.
- CI obrigatório: compilação TypeScript/Vite com dependências travadas, smoke e auditoria React. Teste offline isolado não substitui typecheck.

### V0.5.18 — hotfix da homologação
O CI de 28/11/2026 avançou até browser-smoke.py e falhou na linha 200: os botões de voz receberam SVG decorativo, mas o teste ainda exigia emojis nos nomes acessíveis. Seletores atualizados para o grupo Voz da prancha e os três nomes atuais. Mantidos os testes de seleção, recarga, sincronização com preferências e adicionada verificação da seleção feminina e do SVG aria-hidden. Sem alteração da interface ou do áudio. Build e auditoria real devem passar no CI antes do deploy.

### V0.5.19
Paleta escura sálvia, seções mais translúcidas sem alterar alpha dos cartões, menu Descobrir em grade compacta, marca com retrato Ludi e wallpaper recomprimido a partir da arte original. Relato pessoal da origem da parceria; sem promessa clínica. Administração e IA externa permanecem desativadas.


### V0.5.20
Tema escuro em verde-folha natural, cartões mais claros que o fundo, transparência ampliada exclusivamente nas seções; alpha dos cartões V0.5.19 preservado. Tema claro preservado, exceto avatar circular compartilhado. Autorização de publicação recebida; CI e deploy sujeitos à homologação. Ajuste mínimo de 45 px no botão fechar busca, para evitar arredondamento abaixo de 44 px.

### V0.5.21
Corrige contraste de opções selecionadas (CI V0.5.20: 6,986:1; mínimo 7:1). Reforça a hierarquia do tema escuro com cartões verde-folha mais claros e seções translúcidas, mantendo os alphas e o tema claro. Testes adicionais verificam as opções de voz e a separação luminosa entre cartão e seção.

### V0.5.22
Ajuste fino dos verdes dos cartões nos dois temas, com alpha preservado. Prévia navegável do painel administrativo e cadastro de provedor, sem operações reais. Chat indica cota indisponível. Núcleo servidor isolado de roteamento, cotas e contingência com testes; sem transporte, persistência ou credenciais. Instruções de implantação em `docs/SUPABASE-LUDI.md`. PGE consultada apenas para referência. Não ativar IA externa antes de homologar o Supabase exclusivo e a segurança.

### V0.5.23
Atualização editorial da página Nossa equipe: mensagem autoral de Thaynara Paula do Amaral, telefone e e-mail profissionais informados para publicação. Mantém foto, CRP, perfil do desenvolvedor e contatos institucionais separados. Sem alterações no backend ou na paleta.

### V0.5.23 — hotfix de homologação
O teste browser-smoke falhava em strict mode ao encontrar dois blocos .contact-reserved após a atualização editorial. Verifica agora os dois blocos separadamente, seus links tel/mailto e a mensagem autoral. Permite quebra de linha de contatos longos em telas estreitas. Seis cenários isolados Chromium (320px com fonte 32, 390px e 1280px, nos dois temas) aprovados; homologação real permanece obrigatória no CI.

### V0.5.24
Instagram oficial @ludiicamente no rodapé global e na página Nossa equipe, com ícone SVG e links externos seguros. Testes de navegador verificam ambos os links. Sem alteração de cores ou backend.

### V0.5.25
Fundo vertical dedicado para celulares (800 × 2000 WebP), derivado da arte original sem redesenhar a família. Camada fixa em 100lvh nos dispositivos móveis, sem máscara e com cobertura integral; paisagem e desktop mantêm a arte horizontal. Mantém controle de transparência e fallbacks de acessibilidade. Teste isolado scripts/test-mobile-wallpaper.py aprovado em 16 cenários Chromium. Homologação integral e validação em aparelho físico pendentes.

### V0.5.26 — continuidade e homologação
Inclui o teste isolado de regressão do fundo responsivo (`scripts/test-mobile-wallpaper.py`) nos workflows de CI e Pages, antes dos testes da aplicação. Base V0.5.25 com CI e Pages aprovados. Nenhuma mudança visual, editorial ou ativação de serviço remoto. A homologação desta versão depende dos novos workflows.

### V0.6.0 — biblioteca de PDFs (primeira etapa)
Modelo editorial de catálogo com autorização de direitos, revisão e metadados obrigatórios. Leitor nativo integrado, demonstração técnica original de duas páginas, seleção de PDF local sem upload, download, nova aba para impressão e alternativa textual da demonstração. Nenhum PDF do acervo original publicado; revisão editorial, direitos, acessibilidade do documento e validação em aparelhos reais continuam pendentes. Não representa encerramento da V0.5 ou V0.6. Sem ativar backend.

### V0.6.1 — PDFs na busca e nos filtros
PDFs autorizados e aprovados passam a integrar o índice global e os filtros existentes da biblioteca, com identificador deduplicado e rota direta para o leitor. Busca por título, autoria, público, fonte, idioma e palavras-chave; rascunhos e materiais privados não são indexados. O catálogo público continua vazio durante a avaliação editorial do piloto. Nenhum áudio ou serviço remoto ativado.

Hotfix V0.6.1: fechamento da expressão JSX no aviso da biblioteca; preserva a integração e os gates.

### Build PWA
Antes de `bun run check`, instale o gerador de ícones PNG com `python3 -m pip install -r requirements-build.txt` em um ambiente virtual. Use `PYTHON` se precisar indicar outro interpretador. Não são necessários serviços externos de imagem.
