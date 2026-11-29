# Revisão funcional dos jogos — rodada 01

Base: d6c51fb116eeb3d142030887e93f58482cb4509e, merge da preparação PWA/IA. Sem alterar o número de versão existente, sem ativar serviços ou publicar PDFs. Branch de desenvolvimento separada para revisão e CI.

- Quiz: rotação determinística das alternativas, reinício de rodada ao trocar de jogo e bloqueio de respostas após acerto.
- Bolhas: ordem numérica obrigatória, resposta textual gentil, indicação do próximo número, conclusão e reinício.
- Sequência: bloqueio durante apresentação, cancelamento ao trocar de jogo/idioma, reinício explícito, feedback textual, progressão até oito notas, indicação textual e sem escala animada; alternativa de sequência visível mantida.
- Memória: número de pares encontrados, orientação de virada no ritmo da criança e conclusão textual.
- Testes unitários de regras e regressões Chromium adicionados. Avaliação completa dos 16 jogos, tecnologias assistivas reais, demais ferramentas e jornada continuam abertas.
