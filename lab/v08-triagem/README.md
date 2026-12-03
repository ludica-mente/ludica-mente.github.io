# V0.8 · Triagem de compatibilidade · 03/12/2026

Esta rodada mede a **busca local sem IA**, não qualidade de modelo. Base do portal: commit `1fef503ab9765e9fec43a41f3045b43a27e89cd4`, compilado e servido apenas em localhost. Laboratório WebLLM inspecionado em `4e5e5508e7985fa104a0f1d07a62d469589fb055`: o catálogo de modelos aprovados está vazio. O Chromium 151 do laboratório não é um navegador de 2017, Android ou Safari; usamos a mesma engine em três perfis aproximados de tela, toque e CPU. Não houve limitação de RAM no sistema nem simulação de bateria.

| Perfil | Tela | CPU relativa | WebGPU | Busca: faixa observada | Busca após recarga offline |
|---|---:|---:|---|---:|---|
| A, restrito | 320 × 568 | 6× mais lenta | API ocultada pelo teste | 89–193 ms | Passou |
| B, intermediário | 390 × 844 | 3× mais lenta | API presente, sem adaptador | 47–69 ms | Passou |
| C, atual | 430 × 932 | Sem redução | API presente, sem adaptador | 18–42 ms | Passou |

Uma execução por perfil, três termos sintéticos em português: “autismo”, “rotina” e “brincar”. Checamos presença de resultados, não sua relevância clínica. Os atalhos de IA não apareceram. Heap JS ao fim de aproximadamente 11,2 MB, que não equivale ao consumo total de RAM. A primeira renderização da área principal demorou 1.409, 630 e 220 ms, respectivamente. Estes tempos não são garantia para aparelhos físicos. Bloqueamos toda tentativa de rede externa no teste; apenas a folha de fontes do portal foi solicitada (duas tentativas bloqueadas por perfil). Não houve execução de modelo, avaliação de qualidade de IA, teste físico ou alteração em produção.

**Decisão:** manter a busca sem IA como opção verificável. Os perfis B e C não homologam carregamento ou inferência. Antes de medir IA, precisamos de um artefato aprovado (licença e bytes fixados, cache isolado) e uma máquina onde o navegador detecte um adaptador compatível. O histórico L9 do Firefox 52 continua separado; esta prova não corrige nem repete seu teste offline.

Para reproduzir a triagem em um ambiente local com Playwright: `python lab/v08-triagem/triagem.py --dist dist --chromium /caminho/do/chromium --out /tmp/ludi-v08.json`. Rode sobre o build fixado acima. A evidência original está em `resultado-triagem.json`.
