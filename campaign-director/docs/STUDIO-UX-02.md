# STUDIO-UX-02 · edição visual e tempo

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
