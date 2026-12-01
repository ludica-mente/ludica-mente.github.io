# Administração: autenticação antes do painel

- 2026-11-30: capturas reais revelaram menu, métricas e formulários locais visíveis antes do login e autenticação repetida em módulos.
- A rota #admin passa a montar somente a tela de acesso até o backend confirmar sessão, autorização administrativa/delegada e MFA. A interface não substitui os controles server-side existentes.
- Campos de autenticação e recuperação usam superfícies opacas, bordas e foco visíveis. Sair ou expirar desmonta o painel. Sem configuração pública, não são solicitadas credenciais.
- Testes de navegador: build isolado, API fictícia interceptada, sem rede real ou dados pessoais; valida bloqueio, MFA, sessão autorizada, conta sem autorização, logout e recarga.
- Backend Ludicamente exclusivo: projeto ykaqppdkhknslurwwpmx, organização xzqjmesgopkizhcrfybs. Edge ludi-api v2 ativa; diagnóstico de configuração sincronizado com código. Teste anônimo real HTTP 401 confirmado em 2026-11-30. GitHub Pages run 46530516220 concluiu com sucesso antes desta correção. MFA real e acesso administrativo ainda dependem de homologação pelo titular. Não registrar senhas, tokens ou chaves privadas.
- Alpha e Ômega permanece separado; nenhuma alteração nesse projeto.

- Configuração TOTP: QR SVG retornado pelo próprio Supabase, renderizado em img local (data URL), alternativa manual recolhida, sem serviço externo e sem persistência do segredo. Teste de enrolamento fictício adicionado.

- Corrigido conflito de nome TOTP HTTP 422 após cadastro interrompido: ao solicitar uma nova configuração, a sessão autenticada consulta seus próprios fatores e usa a API Auth para remover somente fatores TOTP não verificados com nome Ludicamente. Fatores confirmados não são removidos. O teste simula cadastro pendente, exclusão restrita e novo QR. Nenhum segredo é registrado.

- QR de cadastro: logs reais confirmaram DELETE 200 do fator pendente e POST 200 do novo fator. Normalização de SVG ampliada para XML/DOCTYPE, data URLs UTF-8 e Base64, com teste unitário e casos distintos no navegador. Caso a imagem não carregue, mensagem explícita e chave manual. Sem leitura ou persistência de segredo.

- Cadastro TOTP: emissor (`issuer`) explicitamente Ludicamente, além de `friendly_name`, para identificar novos registros no aplicativo autenticador e evitar o nome padrão localhost:3000. Teste de navegador verifica o payload de cadastro. Fatores já verificados permanecem intactos; entradas existentes no autenticador não são renomeadas remotamente.

- Otimização de acesso: contexto único de sessão para portal, painel e assistente; consulta somente leitura dos fatores iniciada em paralelo com autorização após login restrito, cache efêmero em memória vinculado ao token (15s, consumo único), cadastro mantém leitura fresca e validações. Workspace administrativo separado em chunk carregado após autorização. Módulos consultam apenas dados relevantes e atualização não duplica a chamada de monitor. Teste de navegador verifica número de consultas e ausência de carregamento de provedores em outras telas. Não foram reduzidos MFA, RLS, verificação JWT, nem duração da sessão; sem persistência de dados privados. Tempo real depende da rede e do servidor; sem medição comparativa em dispositivo real.

- Auditoria 30/11: versão 02fc8ce bloqueada no teste (3 consultas de fatores em vez de 2), com assistente oculto montado simultaneamente. Assistente agora monta apenas quando aberto. Administração revisada: uma área e um recurso funcional por vez, 11 áreas, 13 cadastros privados, telas específicas de vídeos, textos, revisão, provedores, contas, convites, indicadores, certificados e diagnóstico. Eliminado formulário de IA simulado. Menu com 11 cores, palavras inteiras, temas claro/escuro e alto contraste. Inventários públicos permanecem somente leitura; não existe edição automática de conteúdo estático nem publicação sem revisão. SQL de leitura confirmou banco Ludicamente com 15 tabelas RLS, 1 admin ativo e 0 registros administrativos, textos, vídeos, provedores e grupos. Nenhuma alteração no banco. Testes de navegação com API fictícia ampliados; homologação real de gravação permanece pendente. Alpha e Ômega intocado.

- Piloto IA: primeira proposta GroqCloud Free, openai/gpt-oss-20b; preenchimento opcional de limites conservadores e IDs copiáveis no cadastro, sem ativação, sem chaves e sem chamadas reais. Ver docs/IA-PILOTO-GROQCLOUD.md.

- Ludi Guardian: escopo fechado, seleção de trechos, prioridade local, cotas justas e fila editorial. Ver docs/LUDI-GUARDIAN-ESCOPO-COTAS.md e backend/supabase-guardian-v086.sql. Sem ativação de IA externa.
