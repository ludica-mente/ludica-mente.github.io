# Piloto de IA — Ludicamente
Data: 2026-11-30. Projeto exclusivo ykaqppdkhknslurwwpmx (organização xzqjmesgopkizhcrfybs).
## Estado verificado
Banco operacional; zero provedores, grupos, textos e membros ativos elegíveis. Geração desativada. Nenhuma chave, chamada real ou cobrança autorizada.
## Primeiro provedor proposto
GroqCloud Free, modelo openai/gpt-oss-20b. Fontes oficiais https://console.groq.com/docs/rate-limits , https://console.groq.com/docs/model/openai/gpt-oss-20b , https://console.groq.com/docs/billing-faqs , https://console.groq.com/docs/your-data . A conta deve comprovar plano Free, modelo disponível, cotas e ausência de cobrança; conferir Data Controls/ZDR. Não contratar plano ou cadastrar meio de pagamento. Somente conteúdo público aprovado e perguntas educativas não pessoais, de adultos autorizados.
## Ordem
1. Criar conta e chave dedicada no console Groq. Inserir chave somente na administração autenticada do Ludicamente.
2. Preencher grupo piloto, ajustar aos limites reais, salvar rascunho; preencher provedor e associar grupo, salvar rascunho. A interface oferece preenchimento local opcional e IDs copiáveis; sem aprovação automática.
3. Verificar plano, política de dados, janela de quota, modelo, tamanho completo da requisição e reserva superior de tokens com tokenizador/fronteira conservadora; revisar grupo e provedor com evidência real. Não marcar verificações não realizadas.
4. Inserir textos educativos públicos e obter revisão editorial profissional e autorização de direitos. Não publicar material automaticamente. Criar conta adulta piloto elegível ou autorizar administrador pelo operador em procedimento explícito, sem contornar MFA. A própria interface não permite autoelegibilidade.
5. Configurar cotas globais/sessão, mantendo geração desativada até finalizar os testes. Só habilitar LUDI_AI_ENABLED e geração após verificar todos os pré-requisitos, testar chamada controlada, consentimento, limites, erros e desligamento. Preservar gates de upload e convite.
## Limites internos sugeridos (rascunho, NÃO cotas oficiais)
1 requisição/minuto, 8000 tokens/minuto; 10 requisições/dia, 80000 tokens/dia; 100 requisições/mês, 800000 tokens/mês; concorrência 1, saída 512, prioridade 100. Não constitui verificação de reserva máxima por chamada; se a reserva segura não couber, reduzir contexto ou escolher outro provedor. Ajustar valores de acordo com conta e limites reais.
Nenhuma modificação no Supabase, Alpha e Ômega ou segredos nesta etapa.