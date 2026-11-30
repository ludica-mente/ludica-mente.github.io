# Implantação futura (não executada)
1. Criar projeto exclusivo Ludicamente, verificar referência e plano; não usar projeto Alpha e Ômega.
2. Em ambiente local descartável, gerar migração com CLI e validar backend/supabase-install-v085.sql. O fixture SQL não é migração.
3. Configurar Auth por convite, desligar inscrições públicas e anônimas, exigir MFA administrativo, rever recuperação, sessões, políticas de dados e retenção. Criar primeira conta pelo operador. Revisar RLS e advisors.
4. Gerar pacote Edge com node scripts/stage-edge.mjs supabase-stage. Revisar CLI atual e executar deno check no entrypoint. verify_jwt=false é intencional para compatibilidade de chaves; o handler valida JWT via Auth /user antes de cada RPC e exige aal2 para administração. Não desabilitar autenticação no handler.
5. No projeto dedicado, configurar somente no servidor LUDI_PROJECT_REF, LUDI_MASTER_KEY (32 bytes aleatórios em base64), LUDI_AUTH_PUBLIC_KEY e LUDI_SERVER_KEY (chave de serviço privada), LUDI_AI_ENABLED=false. Nunca registrar valores no Git, no navegador ou em logs.
6. Implantar a função ludi-api no projeto conferido. Conferir o CORS oficial, negar usuário sem papel, testar autenticação e MFA; simular solicitações sem autorização e perda de sessão. Criar membros autorizados pelo operador com papel e elegibilidade explícitos.
7. Somente depois, cadastrar no GitHub as variáveis públicas LUDI_SUPABASE_URL e LUDI_SUPABASE_PUBLISHABLE_KEY. O build usa exclusivamente publishable. Testar interface real, inclusive expiração, logout, revogação, limites e falta de internet. O acervo offline continua independente.
8. Cadastrar grupos/integrações como rascunhos. Aprovação de conteúdo depende de parecer e direitos. Validar provedor, modelo, política de dados, desativação de cobranças e limites; verificar limite superior de tokens para a solicitação completa e janela UTC compatível. Não ativar chamadas reais sem esses requisitos. Validar egress fixo, latência, concorrência, reserva e recuperação de tentativas incertas. Ativação é gate separado, não automática.
9. Homologar segurança, acessibilidade e dispositivos físicos. V0.9 e V1.0 ficam posteriores.
Não foram criados recursos de produção, nenhum segredo foi armazenado e nenhuma API paga foi chamada.

A instalação SQL inclui os cadastros administrativos privados. Validar o fixture atualizado, autorização MFA, vínculos de cursos e avaliações e revisão concorrente. Registros de materiais, certificados e backups não equivalem a publicação, emissão ou restauração efetiva.

Complementos V0.8.8: instalar o SQL atualizado e revisar supabase-storage-preparation.sql somente no projeto dedicado. LUDI_UPLOAD_ENABLED=false e LUDI_INVITES_ENABLED=false até habilitação explícita; configurar bucket privado e SMTP/templates de código, testar sessões, convites, recuperação, upload, permissões delegadas, emissão/revogação e auditoria. Não abrir bucket ao público. Análise antimalware e publicação somente após liberação editorial. Ver docs/ADMINISTRACAO-FINAL-V088.md e docs/OPERACAO-BACKUPS-LUDI.md.

Biblioteca: download privado com verificação SHA-256, aprovação por revisão exata e manifesto interno. Publicação em Git é etapa editorial separada. Backup ampliado e ensaio local: docs/OPERACAO-BACKUPS-LUDI.md. Não conectar serviços reais antes de conferir projeto dedicado e permissões.
