# Administração: autenticação antes do painel

- 2026-11-30: capturas reais revelaram menu, métricas e formulários locais visíveis antes do login e autenticação repetida em módulos.
- A rota #admin passa a montar somente a tela de acesso até o backend confirmar sessão, autorização administrativa/delegada e MFA. A interface não substitui os controles server-side existentes.
- Campos de autenticação e recuperação usam superfícies opacas, bordas e foco visíveis. Sair ou expirar desmonta o painel. Sem configuração pública, não são solicitadas credenciais.
- Testes de navegador: build isolado, API fictícia interceptada, sem rede real ou dados pessoais; valida bloqueio, MFA, sessão autorizada, conta sem autorização, logout e recarga.
- Backend Ludicamente exclusivo: projeto ykaqppdkhknslurwwpmx, organização xzqjmesgopkizhcrfybs. Edge ludi-api v2 ativa; diagnóstico de configuração sincronizado com código. Teste anônimo real HTTP 401 confirmado em 2026-11-30. GitHub Pages run 46530516220 concluiu com sucesso antes desta correção. MFA real e acesso administrativo ainda dependem de homologação pelo titular. Não registrar senhas, tokens ou chaves privadas.
- Alpha e Ômega permanece separado; nenhuma alteração nesse projeto.

- Configuração TOTP: QR SVG retornado pelo próprio Supabase, renderizado em img local (data URL), alternativa manual recolhida, sem serviço externo e sem persistência do segredo. Teste de enrolamento fictício adicionado.

- Corrigido conflito de nome TOTP HTTP 422 após cadastro interrompido: ao solicitar uma nova configuração, a sessão autenticada consulta seus próprios fatores e usa a API Auth para remover somente fatores TOTP não verificados com nome Ludicamente. Fatores confirmados não são removidos. O teste simula cadastro pendente, exclusão restrita e novo QR. Nenhum segredo é registrado.
