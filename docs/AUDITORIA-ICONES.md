# Auditoria visual dos ícones antigos
Revisão dos componentes de navegação, páginas temáticas, biblioteca, aprender, família, criança, início, equipe, administração, PWA e leitor PDF. Corrigido o estado vazio de Materiais e estudos em pt-BR/en/es, removendo o broto emoji. Prefixos decorativos de controles localizados passam pelo componente IconText, com SVG PortalIcon/SectionIcon e texto acessível; chaves de tradução e lógica de feedback permanecem intactas. Pictogramas de comunicação, cartões de emoção, rotina, jogos, ilustrações e recompensas pedagógicas não são substituídos indiscriminadamente. Preservados tema, mascote e conteúdo. Não alterar Supabase.

## Checklist de regressão — 30/11/2026
- [x] Cabeçalho de retorno e atalhos de todas as páginas temáticas: SectionIcon em vez de emoji bruto (regressão confirmada por captura móvel).
- [x] Cartões de materiais para imprimir: ícone decorativo SVG; preservados pictogramas de rotina, emoções, comunicação e respostas de jogos.
- [x] Seletor da biblioteca com superfícies opacas, ícones e estado selecionado visível; filtro Vídeos abre a videoteca por rota própria.
- [x] Acesso Videoteca no menu de aprendizagem, leitor PDF com ações distintas, campo de arquivo sem aparência de botão gigante.
- [x] Testes de regressão adicionados ao smoke e à auditoria de rotas (SVG, ausência de emoji no cabeçalho, navegação, recarga, estados selecionados).
- [ ] Confirmar CI/Pages do novo commit e homologação visual em dispositivo real; não confundir testes automáticos com auditoria visual integral.

- Auditoria do menu: cinco destinos explícitos, videoteca ativa na rota direta, uma linha desktop, foco visível no seletor. A contagem antiga de quatro links bloqueou o primeiro CI da revisão; corrigida sem remover o teste.
