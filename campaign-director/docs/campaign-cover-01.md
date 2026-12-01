# CAMPAIGN-COVER-01 · Reescritos

A capa oficial vira um rascunho comum do Studio, com mídia própria por hash. Não altera campanhas existentes nem inicia sessão automaticamente. Sem migração, publicação, áudio ou spoiler.

## Usar e ajustar

1. No Director, abra a cena de pré-sessão e seu **Cinematic Studio**. Em **Geral**, clique **Usar capa-base de Reescritos**. A base abre como nova apresentação; versões já salvas continuam na cena.
2. Clique **Prévia local**, ajuste e **Salvar**. O botão prepara a composição; não salva nem apresenta sozinho.
3. Selecione **Chuva**, **Névoa** ou **Reflexos** na lista. Em **Transformar**, ajuste **Opacidade**; o olho oculta a camada. Em **Efeitos**, desligue ou troque o movimento. Na camada Chuva, os controles de WebM permitem mudar velocidade, desligar ou substituir o vídeo; mantenha um PNG alternativo compatível.
4. Em **Luzes**, ajuste o amarelo e o foco próximo ao lampião. Em **Câmera**, ajuste os pontos inicial/final; para imobilizar, desative a câmera e escolha **Estático** em Geral.
5. Para outra fase da história, salve e abra **••• → Duplicar apresentação salva**. Renomeie a cópia e edite. Os arquivos são compartilhados; parâmetros e camadas ficam independentes. O botão **Duplicar** na lista lateral duplica apenas uma camada.
6. No roteiro, vincule uma cue **Cinematic · iniciar** à apresentação salva e uma cue **Cinematic · encerrar**. Use o preparo/estado por participante e a apresentação sincronizada existentes. A prévia do Studio é apenas local.

Antes da sessão, conecte os dispositivos à mesa, apresente pela cue e confirme a recepção de cada jogador; encerre ao terminar. A base repete até encerrar. Não substitui a homologação em celulares/PWA reais. Para levar a outro computador, confira a sincronização das mídias ou use o backup completo com mídias.

## Composição inicial

| Elemento | Ajuste inicial | Edição |
| --- | --- | --- |
| Arte oficial | WebP original, 1672 × 941, bytes preservados | Fundo / substituir arquivo |
| Chuva fina | WebM VP9 com alpha, 960 × 540, 24 fps, 4 s, sem áudio; opacidade 0,22 | Camada + vídeo; PNG alternativo se indisponível |
| Névoa leve | Overlay existente, opacidade 0,09, balanço lento | Camada + Efeitos |
| Reflexos | Overlay transparente no chão, opacidade 0,18, pulso suave sem escala | Camada + Efeitos |
| Amarelo | Luz ambiente 0,008; foco 0,035 junto ao lampião | Luzes |
| Câmera | Centro fixo, zoom 1 → 1,012 em 24 s, ida/volta sem tremor | Câmera |
| Transporte | Loop contínuo, fades de 0,8 s | Geral / cue de encerramento |

As cinco mídias somam 608 KiB decodificadas (um único vídeo), com aproximadamente 790 KiB de transferência. Quatro mídias novas ficam empacotadas em Base64 textual para permitir envio pelo conector GitHub; a leitura restaura os bytes originais antes de validar hashes e salvar. A névoa permanece PNG. Nenhuma camada incorpora os efeitos à arte. Chuva e reflexos são overlays técnicos gerados por `scripts/generate-cover-overlays.py` (Pillow + ffmpeg); a imagem original nunca passa por esse script. A névoa reutiliza `assets/cinematic/fog.png`.

## Validação

- Testes de formato, hash, orçamento, alpha, duplicação com edição independente e backup/restauração completo em `tests/campaign-cover.test.js`.
- Fluxo real do Studio exercitado em navegador local: carregar base, prévia com vídeo transparente reproduzindo, salvar e duplicar.
- PR em rascunho; nenhuma alteração aplicada ao banco ou ao CRIS publicado. A base estará disponível no Studio ao executar esta branch (ou após integração futura).
