# CAMPAIGN-COVER-01 · Composição atmosférica

Preset reutilizável aplicado a uma imagem escolhida no Cinematic Studio. O projeto fornece somente overlays técnicos genéricos. Selecione sua capa privada pelo Studio; ela não integra código, assets, demonstrações ou testes.

## Criar sua Cinematic-base

1. Abra a cena no Director e entre no **Cinematic Studio → Geral**.
2. Em **Imagem**, selecione a capa original pelo seletor de arquivos existente. Para reutilizar uma mídia já associada, selecione a apresentação que a utiliza: o preset usa seu fundo atual, no armazenamento existente do Studio.
3. Clique **Aplicar composição atmosférica**. Sem imagem, o Studio pede um fundo. Com apresentação existente ou camadas no rascunho, confirme a criação de uma **nova apresentação**: os efeitos do rascunho serão substituídos; a versão salva anterior permanece intacta.
4. Renomeie, use **Prévia local** e **Salvar**. O preset não salva, envia nem apresenta sozinho.
5. Selecione **Chuva**, **Névoa** ou **Reflexos**. Em **Transformar**, ajuste **Opacidade**; o olho oculta a camada. Em **Efeitos**, desligue ou troque o movimento. A Chuva usa os controles existentes de vídeo para velocidade, troca ou desativação, mantendo um PNG alternativo.
6. Em **Luzes**, ajuste cor/intensidade e reposicione o foco amarelo conforme o fundo. Em **Câmera**, ajuste os pontos inicial/final. Para imobilizar, desative a câmera e escolha **Estático** em Geral.
7. Para versões futuras, salve e use **••• → Duplicar apresentação salva**. Renomeie e edite a cópia: os parâmetros são independentes e os arquivos compartilhados. O botão lateral **Duplicar** duplica somente a camada.
8. No roteiro, vincule cues **Cinematic · iniciar** e **Cinematic · encerrar**. A prévia é local; o preparo e a apresentação aos jogadores seguem o fluxo normal do Director.

Escolher e salvar a imagem no CRIS não faz commit no GitHub. A sincronização normal da campanha e o backup completo podem incluir essa mídia: mantenha esses destinos e backups privados. Não adicione a capa ao repositório ou às fixtures de teste.

## Ajustes iniciais

| Elemento | Ajuste inicial | Edição |
| --- | --- | --- |
| Fundo | Imagem escolhida, bytes e hash preservados | Seletor existente |
| Chuva | WebM transparente 960 × 540, 24 fps, 4 s, sem áudio; opacidade 0,22 | Camada e vídeo; PNG alternativo |
| Névoa | Overlay existente, opacidade 0,09, balanço lento | Camada e Efeitos |
| Reflexos | Overlay genérico no chão, opacidade 0,18, pulso sem escala | Camada e Efeitos; posição ajustável |
| Amarelo | Ambiente 0,008; foco 0,035 | Luzes; posição livre |
| Câmera | Zoom 1 → 1,012 em 24 s, ida/volta sem tremor | Câmera |
| Transporte | Loop até encerrar; fades de 0,8 s | Geral e cue |

Quatro overlays somam aproximadamente 310 KiB decodificados / 391 KiB transferidos, além da imagem escolhida. Chuva e reflexos usam Base64 textual restaurado antes da validação e do armazenamento normal por hash. A névoa reutiliza o PNG existente. Não há renderer novo nem biblioteca paralela. `scripts/generate-cover-overlays.py` gera somente chuva e reflexos (Pillow + ffmpeg).

## Validação

Os testes usam imagens técnicas existentes, nunca a capa privada. Cobrem dois fundos distintos, ausência de imagem, bytes/hash preservados, falhas sem escrita, limites de mídia, duplicação independente e backup/restauração. Para homologar, conecte os dispositivos à mesa, apresente pela cue, confira os participantes e encerre. Celulares/PWAs físicos ainda exigem essa conferência.

## Histórico público anterior

Excluir o arquivo em um commit remove somente a versão atual. A branch limpa deve partir da `main` anterior à inclusão, sem cherry-pick dos commits contaminados. A branch limpa não apaga a branch antiga, objetos Git, referências internas do PR ou caches do GitHub.

A remoção de referências/caches pode exigir GitHub Support, sujeito à avaliação deles. Não declare a arte expurgada sem verificar também commits antigos e referências do PR. Orientação oficial: https://docs.github.com/en/authentication/keeping-your-account-and-data-secure/removing-sensitive-data-from-a-repository . Não mescle branches antigas contendo a arte na branch limpa.
