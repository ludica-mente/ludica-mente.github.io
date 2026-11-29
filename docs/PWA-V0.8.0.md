# V0.8.0 — PWA web (branch independente)

Instalação exclusivamente pelo navegador, sem Play Store, APK, AAB ou custos de loja. A versão da aplicação permanece V0.6.1 até integração coordenada.

- Manifesto relativo com modo standalone, nome e identidade existente (ícone 192 WebP e SVG 512/maskable gerado).
- Service worker produzido após o build, com cache versionado pelo conteúdo. Somente shell e assets públicos explicitamente listados; sem cache dinâmico, APIs, sessões, PDFs ou dados familiares. Fontes externas, vídeos e serviços remotos podem exigir conexão.
- Navegação inicial online; fallback à versão em cache quando desconectado, após a primeira instalação do cache. Atualização automática do worker sem skipWaiting; fechar as abas antigas para ativar a versão nova. Não substitui testes de segurança nem homologação em aparelhos físicos.
- Android/Chrome: menu > Instalar aplicativo (ou adicionar à tela inicial); iOS/Safari: Compartilhar > Adicionar à Tela de Início. Disponibilidade depende do navegador. Não há botão de instalação próprio nesta etapa.
- Verificar `bun run check` e teste PWA em build real, desktop e mobile; validar atualização, instalação e ausência de cache privado antes de integrar à main. Não ativar IA, push ou backend neste escopo.
