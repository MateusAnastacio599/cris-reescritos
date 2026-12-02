# LIVE-PERFORMANCE-02 — feedback, roteiro e vínculos

Base: `3a8135b`, merge do PR #47. Rascunho para revisão; sem merge, deploy, migração ou edição de campanhas reais. Audio Engine e desenho do renderer permanecem existentes. O quadro recebe apenas hooks de observação da montagem/decodificação; não há nova biblioteca de mídia ou segundo coordenador de readiness.

## Uso

- Na lateral do roteiro, **Direção · Trilha · Cinematic**. A bolinha de Cinematic continua atualizando quando outra aba está aberta. No mobile, abra **Direção da cena** para acessar as três abas.
- Em Cinematic: apresentação principal, contagem e estados dos jogadores, progresso dos arquivos quando existem bytes reais, **Preparar novamente**, Studio, encerramento e autorização de envio antecipado. O disparo continua na cue do roteiro. Preparar novamente reutiliza `CinematicSequence.refresh({retry:true})`; não concede autorização automaticamente.
- Cinza: sem apresentação/preparação informada ou sem jogadores. Amarelo: falta preparação efetiva, cache apenas ou fallback. Verde: todos os participantes esperados informaram player preparado/aguardando início/apresentando sem fallback. Vermelho: falha, bloqueio, desconexão de participante esperado ou preparo acima de 20 s. “Fallback preparado · WebM indisponível” fica explícito e nunca equivale a WebM preparado.
- O quadro reaproveita o requerimento/carimbos. Mostra conexão, sincronização, itens, imagens e falhas. Após começar a montar, o loading pode se recolher; o quadro permanece utilizável. A barra mede caracteres realmente recebidos no pacote do Wire, não porcentagem fictícia do trabalho total. Sem denominador real, fica indeterminada. A contagem de itens mede montagem/decodificação, não bytes.
- Uma imagem nova recebe um marcador provisório na sua posição antes de hash/transferência completa. Ele não é um item persistido/interativo. Passa por recebimento, validação e prévia até a imagem real decodificar. Fora do enquadramento atual, o aviso fixo informa que há arquivos chegando; a câmera do jogador não é movida. Uma `previewId` já fornecida pode aparecer antes do original, limitada a PNG/JPEG/WebP e 8 KiB totais por aviso. Não geramos nem recomprimimos arquivos automaticamente.
- Após a cue, o mesmo coordenador agenda um aviso temático mínimo de **1,5 s** no prazo compartilhado. Redes que exigem mais margem continuam respeitando o cálculo existente. Preparação anterior à cue não apresenta nem anuncia conteúdo. Countdown do mestre e recuperação de autoplay permanecem existentes; movimento reduzido é respeitado.

## Exclusão: causa e correção

A busca anterior percorria recursivamente `cues`, `triggers`, `timeline` e `onStart`, contando qualquer objeto com `type: cinematic-start`. Metadados antigos podiam bloquear a exclusão como se fossem ações executáveis. Uma cue salva sem bloco visível no roteiro, porém, continua sendo uma referência real nas configurações; não pode ser descartada silenciosamente.

Agora a auditoria identifica as ações executáveis em `scene.cues[].actions[]`, com nome, caminho, gatilhos e eventos da timeline. **Abrir vínculo** vai à cue real no editor. Principal e autorização de preload são identificadas como índices; não bloqueiam genericamente. As alternativas são auditadas na cena a que pertencem; metadados históricos não executáveis são separados.

A confirmação mostra por que está desabilitada. Havendo ação válida, escolha uma substituta ou marque explicitamente a remoção das ações Cinematic listadas. As cues, os gatilhos, o áudio e o texto permanecem. É possível limpar referências históricas e ações que apontam para IDs inexistentes; índices inválidos de principal/preload são normalizados. Ao excluir uma principal entre várias restantes, escolha a nova principal. Antes da mudança, o fluxo existente grava e verifica um backup completo; falha de backup/salvamento cancela ou reverte a exclusão. Blobs não são apagados.

## Protocolo e medições

`loadingFeedback:1` negocia os avisos visuais na conexão existente. Clientes antigos continuam usando fragmentos/hash/ACK, sem avisos adicionais. Avisos só vêm do host, na mesma sala/sessão/sequência, com geometria pública limitada; não entram no apply, snapshot, cache autoritativo ou persistência. A integridade completa continua obrigatória. Eventos de ping/presença não reiniciam o loading. Participantes esperados desconectados continuam no relatório; a reentrada pelo ID existente atualiza a mesma pessoa.

No diagnóstico existente `CRIS_LIVE_DIAGNOSTICS().loading`:

| Campo | Evidência |
| --- | --- |
| `snapshotValidatedMs` | Primeiro pacote validado antes do apply |
| `synchronizedMs` | Snapshot inicial aplicado; não é decodificação de todas as imagens |
| `firstItemDOMMs` | Primeiro item real montado no DOM |
| `firstImageReadyMs` | Primeira imagem com `decode()` concluído e dimensão válida |
| `firstImagePaintOpportunityMs` | Duas oportunidades de RAF com documento visível; não comprova tela física |
| `transfers[]` | Até 12 transferências: aviso, primeiro item, imagem pronta e aplicação, medidos desde cada aviso |
| `pendingImages`, `pendingTransfers` | Pendências atuais; impedem indicar conclusão global |

Cinematic reutiliza o diagnóstico do PR #43/#47: manifesto (`commandMs`), cache (`cacheMs`, `reusedBytes`), transferência/hash/validação, `decodeReadyMs`, `cueToReadyMs`, `cueToPlayerMs` e `cueToVideoFrameMs`. `rvfc` comprova callback de frame de vídeo no navegador; imagens usam decode/RAF, sem alegar confirmação física.

## Ensaio de navegador

Chrome 156 real, renderer/LiveWire/prova/hash/IndexedDB/decoder/player reais, mestre e dois jogadores em iframes, jogador 2 em viewport de 390 px e atraso **simulado de 600 ms por fragmento do quadro**. Contas, roteiro e desenhos são fictícios. Transporte BroadcastChannel simula PeerJS; não é benchmark de Internet/WebRTC. Amostras individuais, sem conclusão estatística de ganho de velocidade. O propósito é visibilidade, não promessa de reduzir duração da transferência.

Resultados e amostras: [browser-samples.json](evidence/live-performance-02/browser-samples.json).

| Etapa | Jogador 1 | Jogador 2 |
| --- | ---: | ---: |
| Snapshot inicial aplicado | 202 ms | 894 ms |
| Primeiro item no DOM | 193 ms | 881 ms |
| Primeira imagem pesada decodificada, desde seu aviso | 2.297 ms | 19.848 ms |
| Prewarm imagem: arquivos recebidos/validados | 664 ms | 732 ms |
| Player da imagem preparado, após cache | 95 ms | 80 ms |
| Manifesto da cue de imagem (`commandMs`) | 29,5 ms | 29,5 ms |
| Cache consultado na cue de imagem | 1 ms | 1 ms |
| Cue de imagem → player | 2.262 ms | 2.263 ms |
| WebM: decodificação pronta desde manifesto | 426 ms | 424 ms |
| WebM: cue → player | 3.211 ms | 3.251 ms |
| WebM: cue → frame observado (`rvfc`) | 3.272 ms | 3.304 ms |

As cues de imagem reutilizaram **12.179 bytes por jogador**, com **0 bytes de mídia retransmitidos**. WebM + imagens reutilizaram **545.394 bytes por jogador**, também sem retransmissão de mídia na cue. O aviso compartilhado foi 1.500 ms. Há custo de validação/controle/decodificação local além do aviso; não chamamos a apresentação inteira de instantânea.

Foram adicionadas três imagens durante o ensaio. A captura e a primeira amostra do jogador lento registram intencionalmente a fila ainda pendente: o indicador não a tratava como concluída. Em uma rodada completa posterior, ambos terminaram com **3 imagens, 0 placeholders e 0 transferências pendentes**. Desde cada aviso, as imagens levaram 1.817 / 1.821 / 1.538 ms no jogador 1 e 25.554 / 27.580 / 28.300 ms no jogador 2; não ocultamos esse custo da rede simulada. Os contadores cumulativos do Wire também estão no JSON, em caracteres de payload serializado, sem chamá-los de bytes de arquivo. Desconectar um jogador preparado produziu vermelho e **1/2**; ao voltar pela entrada existente, voltou a **2/2** e reutilizou 12.179 bytes do IndexedDB, sem baixar a imagem novamente. Confirmamos também a exclusão da única apresentação vinculada após consentimento explícito, backup e salvamento, e a navegação de “Abrir vínculo” à cue correta.

### Capturas antes/depois

Antes: seção Cinematic recolhível dentro de Direção, sem a terceira aba.

![Antes](evidence/live-performance-02/before-direction.jpg)

Depois: aba própria, estados individuais e bolinha verde; os mesmos controles do fluxo existente.

![Depois](evidence/live-performance-02/after-cinematic.jpg)

![Imagem pesada ainda recebendo](evidence/live-performance-02/loading-heavy-image.jpg)
![Pré-início temático](evidence/live-performance-02/announcement.jpg)
![Painel mobile](evidence/live-performance-02/mobile-cinematic.jpg)
![Participante esperado desconectado](evidence/live-performance-02/disconnected.jpg)
![Auditoria da exclusão](evidence/live-performance-02/delete-audit.jpg)
![WebM em apresentação](evidence/live-performance-02/webm-frame.jpg)

## Reproduzir e limites

```sh
npm --prefix campaign-director test
npm --prefix campaign-director run check
node campaign-director/tests/fixtures/live-performance-02-demo.mjs /diretorio-novo/qa
```

A fixture cria uma cópia isolada com os controles de dois jogadores, fila de imagens, vista mobile e diagnóstico. Não publicar essa cópia: ela substitui identidade/persistência por adaptadores fictícios. Use o preview local para abrir `performance-02.html`; conecte os jogadores, abra Cinematic e, se o Director já estava aberto antes da mesa, use Preparar novamente. Para a cue, use Direção → Apresentar; para reentrada, use Voltar à última mesa no jogador.

Testes automatizados cobrem os estados e a ausência de falso verde, fallback explícito, participantes esperados, mudança de alvo, progresso sem denominador inventado, isolamento dos avisos, imagens ainda decodificando, erro, cancelamento de render antigo, ping sem falso loading, vínculos residuais, preservação de áudio e rollback. A suíte anterior mantém rede lenta, múltiplos jogadores, reconexão, WebM/fallback e compatibilidade.

**Pendente de homologação física:** Android/PWA instalado, políticas reais de autoplay/fullscreen/rotação, dispositivos com pouca memória, rede móvel e múltiplos aparelhos por WebRTC. Viewport mobile e ambiente PWA simulado não substituem esses testes. Não foram usados Supabase, mídia privada ou campanhas reais no ensaio.
