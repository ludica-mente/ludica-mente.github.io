# Revisão dos jogos — rodada 02 (29/11/2026)

Base main bd60ec8f516e5d3d60cd539ecbb7b33fc98209be; primeira rodada 4f9067cdc3327908fa5fe66775f6b2c60d9635ff, CI 46302647443 e 46302641547 aprovados. Integrados os dois históricos preservando mudanças PWA/rodapé e testes da main. Sem alterar package.json, serviços, PDFs ou main.

- Onze quizzes: controles 2/até 4 alternativas, reinício, progresso, nomes acessíveis e feedback anterior preservado. Sombras: alternativa por nomes (objetivo distinto da discriminação visual); padrões e contagem: verbalização das figuras; nomes de imagens em pt-BR/en/es.
- Memória: 3/6 pares, Fisher-Yates, estados acessíveis. Bolhas e sequência: regras da rodada 01 mantidas. Desenho: ponteiro primário, captura, cancelamento e limites; proporção original, reinício do lápis. Pianinho: feedback textual inclusive sem áudio.
- Testes de regras e regressões individuais dos 16 jogos no Chromium adicionados. Não implica validação clínica, equivalência sensorial, WCAG AAA, leitor de tela real ou aparelhos físicos; revisar após CI. Dificuldade por opções, não classificação clínica por idade. Manter parecer dos PDFs aguardando.
