# LIVE-PERFORMANCE-01 · Auditoria, mudanças e evidências

Base auditada: `main` 6989516, incluindo os diagnósticos de SESSION-RELIABILITY-01 / PR #43. Branch em rascunho; sem merge, deploy ou migração. Nenhuma imagem privada de campanha é usada nos testes ou incluída no código.

## Resultado e alcance

O caminho antecipado conserva os hashes recebidos e pode preparar **o mesmo player ocioso**, pausado e invisível. A cue continua obrigatória. O download concluído é mostrado separadamente de decoder preparado e de fallback. A Cinematic em execução nunca é substituída por um preload.

Os ganhos abaixo são de transporte real do código com rede e decoder **simulados**, em um processo Node. Não são uma medição visual em celulares. O master ainda usa o preparo local existente após a cue; esse custo real deve ser medido na homologação. O benchmark usa preparo local sem decoder de browser.

## Auditoria antes de alterar

| Caminho | Constatação na base | Tratamento |
| --- | --- | --- |
| `CinematicSequence` | Carrega a principal atual, depois a próxima cena na ordem do roteiro; no máximo ativo + alvo; autorização explícita por item | Mesma ordem, autorização e revogação ao editar; rótulos de cache/decoder separados |
| `CinematicPrewarm` | Uma pessoa por vez; slices Base64 de 96 KiB; janela de ACK 1; `ready` significava somente bytes/validação | Até 2 transferências independentes; janela 4; um cliente lento não impede o outro de entrar quando elegível |
| `RemoteCinematics` | Mesmo com cache completo, preparava o player depois da cue; limpava o frame na promoção | Promoção somente de item+manifesto idênticos, dentro do prazo e com player válido; sem re-decode nesse caso |
| IndexedDB | Banco existente `cris-director-cinematic-media`, store `remote-cache`, escopo conta/campanha, TTL 15 min, orçamento global 24 MiB/64 entradas | Preservado; hash, MIME, tamanho e TTL continuam verificados; fallback normal se disco indisponível |
| `LiveWire` | Fragmentos de 12.000 caracteres; SHA do JSON; ACK final só após validar/aplicar; quadro usava janela 1 | Protocolo e serialização preservados; quadro atualizado negocia janela 4, cliente antigo mantém 1 |
| Pré-roll | Pelo menos 1.800 ms depois de todos prontos | Clientes atualizados, clocks recentes e todos prontos: 250–1.800 ms adaptativos; caso contrário, comportamento anterior |
| Imagens do quadro | Data URLs em `IMG`; `addImage` já reduz novas importações acima de 1.600 px; `loadImg` aguarda onload; full envia só estado público; hash por imagem evita reenvio no mesmo link | Nenhuma recompressão de campanhas; redução do custo RTT/ACK. Decoder/canvas de quadro e render inicial não foram alterados |
| Primeiro frame | PR #43 já distingue preparo, início do player e `requestVideoFrameCallback` | Probe preservado, com tempos cue→ready/player/frame quando observáveis. Imagem/fallback sem vídeo continuam sem prova de frame físico |

Também há 120 ms de coleta na descoberta local de receptor do Director quando não há apresentação ativa; esse custo **não está incluído** no benchmark de `RemoteCinematics.present`. Os traces `director-discovery`, `director-start-request`, `manifest-sent` e os diagnósticos existentes permitem separá-lo em navegador.

## Mudanças limitadas

- Uma única composição especulativa, no cache já existente. No máximo dois peers enviando e quatro fragmentos por peer, com pausa por canal congestionado/buffering. Toda mídia especulativa exige autorização e omite camadas ocultas.
- Preparo antecipado somente com player ocioso, documento visível, até 12 MiB de mídia e 8 megapixels ponderados (vídeo pesa ×3). Abaixo disso, usa o próprio `CinematicFrame.prepare`, sem renderer ou decoder paralelo. Acima disso, fica honestamente em **Arquivos em cache · decoder pendente**.
- Próxima Cinematic baixa durante a atual; seu decoder só pode ser preparado quando a atual terminar. Cancelamento, troca de item, expiração e desconexão liberam o player especulativo. Reconexão restaura hashes, sem replay. Documento oculto ou decoder suspenso impedem a promoção.
- Na cue, confere item, manifesto, prazo, identidade do player e estado de decoder. A promoção recoloca o elemento preparado no contêiner normal de apresentação e atualiza o encerramento. Autoplay bloqueado continua usando a recuperação individual existente.
- Novo metadado opcional `cinematicPerformance:1`, sem mudar o protocolo v4. Pré-roll adaptativo exige todos prontos, capacidade negociada e amostra de clock com menos de 30 s. Fórmula: `clamp(2×RTT máximo + 2×jitter máximo + 100 ms, 250 ms, 1800 ms)`. Clocks são renovados em idle; ausentes/antigos e clientes anteriores mantêm a espera antiga. A janela do quadro também depende da capacidade negociada.
- As URLs dos módulos e as três distribuições do quadro foram atualizadas; não há limpeza de cache válido, service worker novo ou migração.

## Benchmark comparativo

Mesmo runner `tests/fixtures/live-performance-benchmark.mjs` executado contra duas árvores: base 6989516 e implementação proposta. Três clientes lógicos; atrasos ordenados de 8/20/40 ms por sentido; decoder simulado de 40 ms; duas imagens técnicas com padding, total **786.432 bytes por cliente**. Cache parcial é RAM semeada; o caso heterogêneo tem um cliente completo, um parcial e outro frio.

“Início” é a chamada simulada de player mais tardia entre master e três clientes, contada da entrada em `RemoteCinematics.present`; não é primeiro frame nem clique da interface. Os JSONs brutos incluem bytes, ACKs, cache, validação e tempos por participante. Uma execução por cenário; não é distribuição p95 nem teste de largura de banda móvel.

| Cache | Início antes (ms) | Início depois (ms) | Mídia após cue antes/depois (bytes, total) | Cache reutilizado depois (bytes) | Spread depois (ms) |
| --- | ---: | ---: | ---: | ---: | ---: |
| Frio | 4072 | 2405 | 2359296 / 2359296 | 0 | 1 |
| Parcial (fundo em todos) | 2701 | 1159 | 786432 / 786432 | 1572864 | 0 |
| Preload completo | 2033 | 448 | 0 / 0 | 2359296 | 1 |
| Heterogêneo (completo/parcial/frio) | 3978 | 2405 | 1048576 / 1048576 | 1310720 | 1 |

No preload completo, a preparação dos três clientes caiu de **15293 ms para 3469 ms**. Antes havia um decode após a cue por cliente; depois houve **zero**, com a preparação promovida. A mídia transferida após cue já era zero na base com cache completo e continua zero. O ganho não é atribuído a uma economia de bytes inexistente.

O caso frio continua dependendo de transferência e decode após a cue. Para começar rapidamente, o mestre precisa autorizar o preload e esperar **Player preparado** (ou **Player preparado · fallback**) nos participantes. “Arquivos em cache” sozinho não comprova decoder preparado.

### Medições separadas

| Etapa | Evidência disponível |
| --- | --- |
| Tamanho / cache | `assetBytes`, `bytes`, `foregroundBytes`, `reusedBytes`; orçamento de 24 MiB mantido |
| Fila | Novo `LiveWire.stats.queueMs`; `prewarm.diagnostics().transfers[].queueMs` separa a espera pelo slot de envio |
| Base64 / JSON | `base64Ms`, `decodeBase64Ms`, `serializationMs` e comparação alternativa no JSON; o payload Base64 de 524.288 bytes ocupa 699.052 caracteres |
| Transferência / ACK | `transferMs`, `ackMs`, `maxAckMs`, `ackTotalMs`, `maxInFlight`, retries e caracteres transmitidos |
| Hash / validação | `hashMs`, `integrityMs`, `validationMs`; validações obrigatórias não foram removidas |
| IndexedDB | `cacheMs`, store/TTL/escopo e testes de corrupção, falha e reentrada; os benchmarks semeados não medem o disco real de um Android |
| Decoder / readiness | `preparation` = cached/decoding/decoded/fallback, `prepareMs`, `imageMs`, `videoMs`, `videoFallbacks`, `preparedReuse` |
| Pré-roll | `plannedPrerollMs`; depende do RTT/jitter medidos e da negociação |
| Início / frame | `cueToReadyMs`, `cueToPlayerMs`, `cueToVideoFrameMs`, `observedVideoFrameMs`, evidence e confirmação humana do PR #43 |

Tempos se sobrepõem. `ackTotalMs` soma esperas de fragmentos concorrentes e **não** deve ser somado ao wall time de transferência. Valores 0 com resolução de milissegundos não significam ausência absoluta de trabalho. Campos não instrumentados na base permanecem ausentes, em vez de virar medições inventadas. Cue→frame usa o relógio estimado e começa no pedido recebido pelo coordenador do quadro; traces do Director cobrem as etapas anteriores.

### Quadro e alternativa de transporte

`board-transport.json` usa três links simulados, o fluxo real full/ops/cursor e um Data URL técnico. Janela 1 versus 4: no link de 40 ms por sentido, o full passou de aproximadamente **3.522 ms para 873 ms**. O cursor ficou em aproximadamente **72 ms** nos dois; a atualização da mesma imagem enviou apenas **47 caracteres**, sem reenviar a imagem. Não mede paint/canvas/FPS ou o carregamento da aplicação.

A comparação de Base64 versus bytes brutos mostra o custo de aproximadamente 33% em caracteres, mas não prova compatibilidade binária entre PeerJS/clientes. O transporte binário não foi adotado: RTT/ACK, serialização de peers e pré-roll eram alvos menores e demonstráveis. Não há reescrita do LiveWire.

## Cópias de visualização com escolha explícita

No Studio, em Geral: escolha **Tela (até 1.920 px, WebP 90%)** ou **Leve (até 1.280 px, WebP 80%)** e clique **Baixar cópia de visualização**. É outro arquivo; o original, as referências e a Cinematic salva não mudam. Para usar a cópia, importe-a deliberadamente em uma versão duplicada. O status informa bytes antes/depois; uma cópia pode ser maior, dependendo da imagem.

`image-variants.json` é uma avaliação offline de codec com Pillow em ruído RGB sintético, não Canvas do navegador: PNG 6.230.664 B; WebP 90% 1.740.776 B; WebP 80%/1.280 px 487.620 B. O resultado depende do conteúdo e não garante qualidade visual ou tamanho de capas reais. Nenhum original de campanha foi recomprimido.

## O que foi testado e o que falta

- Executado em Node: suíte completa; protocolo/assinaturas/SHA/ACK reais sobre links simulados; rede com latência, congestionamento, múltiplos jogadores, cache frio/parcial/completo/heterogêneo, reconexão, invalidação e cancelamento; recuperação individual e WebM/fallback. As condições Android/PWA (documento oculto, decoder suspenso e NotAllowedError) são **simulações**, não aparelhos.
- Navegador real nesta rodada: **não executado**. A ferramenta de controle de navegador não está disponível na sessão. Não há afirmação de primeiro frame real ou performance física.
- Harness manual fornecido: `tests/fixtures/live-performance-browser.html`. Sirva o repositório localmente e abra esse arquivo no navegador. Ele usa três RTCDataChannels locais e o renderer/decoder reais, mídia técnica e diagnóstico JSON. Os três peers ainda compartilham o mesmo navegador; isso não substitui três aparelhos.
- Pendente obrigatório antes de publicação: Android físico + PWA instalada, background/foreground, autoplay, WebM alpha/fallback, memória, primeiro e segundo disparos; Wi-Fi e rede lenta, pelo menos três jogadores; cliente antigo misturado; quadro com imagens grandes; preparo da próxima durante execução e reconexão antes/depois da cue. Medir também o decoder local do master.

### Como repetir os benchmarks

Na raiz do repositório, com Node e dependências existentes:

```sh
node campaign-director/tests/fixtures/live-performance-benchmark.mjs
node campaign-director/tests/fixtures/live-performance-board-benchmark.mjs
npm --prefix campaign-director test
npm --prefix campaign-director run check
```

Para a base, aponte `PERF_ROOT` para o diretório `campaign-director` de um checkout separado do commit 6989516. O runner comum importa os módulos da árvore selecionada. Nenhum arquivo privado é necessário.

## Riscos e acompanhamento

O deadline de 250 ms precisa de homologação em redes com jitter assimétrico e dispositivos lentos; clocks ausentes/antigos e clientes sem capacidade usam o caminho anterior. Fallback preparado não garante vídeo. A preparação local do master, a decodificação de imagens do quadro e o primeiro frame físico continuam pontos de medição. Não é promessa de início instantâneo em cache frio ou sem autorização de preload.
