# STUDIO-UX-02 · edição visual e tempo

[PR #41, em rascunho](https://github.com/MateusAnastacio599/cris-reescritos/pull/41). Commits: Etapa A `c1f4a0b18ebef930fa9cea3572b45347bd522a9e`; Etapa B `e87dae40e10d3fa3f2d499946e8119d01e172888`.

Base auditada: `eae377a` (main após #38–#40). Escopo exclusivo UX-009–012; sem mudanças no modelo persistido, renderer compartilhado, Audio Engine, autenticação ou transporte.

## Auditoria e reutilização

- `cinematic-layers-editor.js`: seleção, zoom/pan, arraste, escala e câmera já existentes. Alça antiga só alterava escala pelo deslocamento horizontal; cancelamento concluía o gesto em vez de revertê-lo.
- `changeLayerAnchor`: operação existente conserva a imagem ao mudar pivô; reutilizada nos gestos.
- `StudioHistory`: snapshots deduplicados e pool de mídia separado; commit único no término do arraste.
- `renderLights`, `mountLighting`, `mountDirectorLights`: modelo/campos e iluminação existentes; controles de edição exclusivos do Studio.
- `temporalTracks`, `renderWindows`, `windowRange`, `sceneSpan`: inventário e janelas já existentes. A evolução usa essas mesmas referências, sem keyframes novos.
- `CinematicFrame`: prepare/seek/play/pause e fit existentes; paridade deve utilizar o mesmo player e cálculo de cover/rotação.

## Etapa A

Alças de escala radial proporcional, rotação e âncora; movimento com coordenadas relativas ao mundo já ajustado por zoom/pan. Modo Luzes com seleção, posição, alcance e direção de feixe; campos e sliders de intensidade/suavidade mantêm valores do modelo. Luz global continua com propriedades não espaciais, conforme seu renderer. Guias podem ser ocultadas e não fazem parte dos dados enviados ao jogador.

Gestos usam pointer capture e commit único. Cancelamento/perda de captura/Escape restauram os valores exatos. Controles aceitam setas e Shift para precisão. Imagens/PNG/WebM preservam proporções, âncoras e parallax. A iluminação estática reaproveita os montadores existentes sem recarregar imagens durante cada movimento.

Verificação da etapa: 696 testes aprovados antes da etapa B, incluindo 12 regressões novas de geometria, limites, cancelamento, múltiplos pointers e histórico; check aprovado. Registros completos da fase e homologações serão acrescentados ao concluir a etapa B.

## Etapa B

A timeline inferior agora oferece régua, playhead, zoom de 1–8×, seleção, movimento de barras e ajuste de extremidades. `temporalTracks` fornece o inventário comum à timeline e aos campos de `renderWindows`; o renderer antigo de barras `renderTemporalDock` foi removido. Não existem janelas paralelas ou keyframes novos.

Leitura de legado não modifica dados. Somente editar uma barra converte seu intervalo em janela explícita; atrasos de FX/vídeo e fades normalizados da instabilidade são normalizados uma vez, evitando atraso duplicado. Mover preserva duração; resize ajusta fades ao espaço disponível. Sobreposições são independentes; clique sem arraste não migra o modelo; cancelamento restaura campos e objeto anteriores.

Scrubbing coalescido usa `CinematicFrame.seek`; a primeira navegação prepara uma prévia pausada, e as seguintes reutilizam o frame. Alterar dados pode reconstruir a prévia uma vez preservando o instante; scrub e mudança de dispositivo não a reconstruem.

Prévia original com proporção real/contain, desktop cover (1920×1080, 1366×768, 1440×900), mobile portrait 390×844/412×915 com palco a 90°, e landscape 844×390/915×412. A troca ajusta viewport e `fitComposition` do mesmo frame, preservando tempo, vídeo e animações. Dimensões locais evitam usar novamente o retângulo já rotacionado (MOBILE-FIT-01). O indicador de recorte se refere à tela antes do zoom de câmera.

Imports/entradas/CSS do grafo de edição receberam `studioux02`. Os módulos compartilhados de renderer, fit mobile, player, protocolo, Audio Engine e LiveWire têm diff vazio contra a base.

## Validação executada

- **712/712 testes aprovados**, `npm run check` e `node scripts/check-integration.mjs` aprovados.
- 28 regressões novas na suíte: 12 espaciais e 16 de tempo/dispositivo. Incluem gesto único, cancelamento, múltiplos pointers, rotação/âncora, limites de luz, janelas/legado/fades/sobreposição, seek coalescido, mesma instância e eixos corretos de viewport. Roundtrip JSON/modelo e hashes de mídia PNG/WebM reais após rotação, feixe e janela; undo/redo conserva mídias.
- **JSDOM PASS, 7 grupos** em `tests/fixtures/studio02-dom-qa.mjs`: eventos e propagação, rotação/campo/histórico, cancelamento de toque, bloqueio/visibilidade, seleção/arraste de feixe mantendo referência, resize da janela da luz, seek sem histórico e modo de dispositivo preservando instância/tempo.
- DOM e eventos foram executados; **layout, mídia, rendering e pointer capture são simulados**. JSDOM foi instalado em diretório temporário, sem dependência nova no produto. Não são testes de dispositivo nem comparações visuais.

## Limitações e aceitação pendente

O desktop apresentou superfície preta/sem janelas mesmo após iniciar Chromium. O navegador remoto recebeu `ERR_CONNECTION_REFUSED` para o servidor isolado. **Não existem capturas novas do Studio nem demonstração visual gravada nesta entrega.** Nenhuma imagem antiga foi reutilizada como evidência atual.

| Caso | Evidência disponível | Homologação restante |
| --- | --- | --- |
| PNG, rotação/escala/âncora fora do centro, zoom/pan | Geometria e eventos DOM | Pixels, ergonomia e alvos de toque junto às bordas |
| Bloqueio/visibilidade, Escape/cancelamento/múltiplos pointers | Restauração exata e um commit em testes | Mouse/toque e captura nativos |
| Luz circular/feixe, raio/direção/intensidade/suavidade | Modelo, campos, helpers existentes e DOM | Feedback visual e paridade com apresentação |
| Timeline/legado/sobreposição/fades/loops | Modelo, conversão explícita, histórico e hashes | Arraste/zoom e reprodução nativos |
| Scrub pausado/reproduzindo | Seek coalescido e mesma instância | Decoder, WAAPI e autoplay nativos |
| Original/desktop/mobile | Eixos, contain/cover, preservação de player/tempo | Capturas no mesmo instante e comparação Studio/quadro |
| WebM/fallback/salvar/reabrir | Bytes de fixture reais e roundtrip de metadados/mídia | UI de salvar/reabrir e sessão remota em aparelhos físicos |

**UX-009/010/011/012 permanecem Parciais, implementados para revisão.** Windows/Android/PWA, notebook/mobile, FPS, safe areas, barras do navegador e paridade visual continuam pendentes. Luzes globais continuam nos controles não espaciais, conforme o renderer; não foram inventadas transformações sem efeito. G-33 e os demais itens do backlog não foram encerrados. Sem merge/publicação, campanhas reais ou SQL.

## Reprodução

```sh
cd campaign-director
npm test
npm run check
node scripts/check-integration.mjs
```

Ensaio DOM opcional, sem alterar dependências do produto:

```sh
npm install --prefix /tmp/studio02-dom --no-audit --no-fund jsdom@26.1.0
node tests/fixtures/studio02-dom-qa.mjs /tmp/studio02-dom/node_modules/jsdom/lib/api.js
```

Para visualizar o **app real com dados descartáveis**, reutilize `tests/fixtures/studio-workspace-demo.mjs` em diretório novo, sirva seu `public` localmente e use “Abrir cena de captura”. Nunca publique a fixture. Ela abre o Studio real, com backend/rede de teste simulados.

## Homologação visual

1. Em PNG/WebM fictício, mover, escalar rotacionado, girar e mudar pivô. Conferir campos, zoom/pan, seleção e bloqueio/visibilidade. Testar undo único, Escape e perda de captura.
2. Em Luzes, selecionar no palco e arrastar centro/alcance/feixe; ajustar intensidade/suavidade. Ocultar guias e verificar que não aparecem na prévia ou quadro.
3. Selecionar trilha, mover e redimensionar na timeline; conferir os mesmos valores em Tempo. Testar sobreposição/fades curtos/loops/legado e cancelamento sem conversão.
4. Navegar pausado/reproduzindo. Trocar original/desktop/mobile no mesmo instante e confirmar que câmera/vídeo não reiniciam.
5. Salvar, fechar e reabrir; repetir notebook 1366×768, mobile e Windows/Android físicos com toque.
6. Disparar pela cue existente. Comparar Studio/quadro no mesmo instante com luz, vinheta, atmosfera, parallax, PNG/WebM e fallback; capturar antes de aceitar os critérios finais.
