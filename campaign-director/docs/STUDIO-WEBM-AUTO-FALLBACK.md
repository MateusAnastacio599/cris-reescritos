# Studio · WebM direto com PNG automático

Base: `7c486199342461de014b8d4992530afc748b74df` (PR #39 já integrado). Branch: `feature/studio-webm-auto-fallback`. [PR #40, em rascunho](https://github.com/MateusAnastacio599/cris-reescritos/pull/40). Implementação: `0a340d64c4b0c14a5e1c99404f52266d808c4b10`.

## Fluxo

1. Em Camadas, **+ Imagem ou WebM** aceita o vídeo diretamente, sem criar uma camada de foto antes.
2. O importador valida o WebM, prepara um decoder temporário sem áudio/sem play e extrai um PNG transparente com as mesmas dimensões. O instante padrão é 0,5 s ou a metade da duração para vídeos menores que 1 s.
3. Só após preparar os dois arquivos, a camada recebe os hashes de imagem e vídeo no modelo existente. Salvar usa o IndexedDB, manifesto, upload privado e transporte já existentes. Nada é enviado à nuvem apenas por selecionar um arquivo.
4. A própria camada continua usando `CinematicFrame`, o renderer e o fallback existentes. O vídeo original não é convertido nem alterado.
5. **Mídia animada → Imagem alternativa · avançado** permite gerar o PNG de outro instante. O tempo é uma ferramenta de extração, não um novo campo persistido: o resultado persistido é o PNG e seu hash. Isso não muda delay, rate, loop, efeitos ou posição da camada.
6. Para usar uma imagem própria, é possível manter um PNG manual ao anexar o WebM ou substituir a imagem da camada depois. O PNG manual continua precisando da mesma proporção do vídeo; a extração automática elimina esse trabalho no fluxo padrão.

Quando o primeiro trecho do vídeo estiver vazio/transparente, escolha um instante posterior. Não há tentativa de adivinhar o melhor enquadramento nem varredura completa/decodificação permanente do vídeo.

## Segurança e recursos

- Mantidos limites de 2 vídeos, bytes/duração/dimensões/FPS, alpha obrigatório nas camadas, hashes e orçamento da composição. O limite de vídeos é conferido antes de alocar um decoder.
- Verificação de suporte a alpha reaproveita a probe existente. Se o navegador não conseguir extrair transparência, o importador informa a falha e orienta PNG manual/navegador compatível; não gera substituto preto silenciosamente.
- Leitura, seek e exportação têm timeout; reset/fechamento abortam a importação. O decoder é pausado/desanexado e a URL temporária revogada; canvas é liberado. Resultado antigo não entra em uma composição nova.
- Orçamento de 64 MiB do rascunho é conferido antes de inserir o par de arquivos. Falhas não deixam camada parcial e a troca recusada restaura imagem e vídeo anteriores. Arquivos antigos continuam disponíveis ao histórico; não se exclui mídia física.
- Geração acontece ao importar ou por ação explícita. O player não ganha outra instância permanente nem outro sistema de apresentação.
- Referências da camada/editor/entrada recebem `autofallback01`. Renderer, protocolo, Audio Engine, banco, autenticação, transporte e campanhas reais não foram modificados.

## Validação

- **684 testes aprovados**, `npm run check` e `node scripts/check-integration.mjs` aprovados.
- 14 regressões novas em `cinematic-video-import.test.js`: frame/alpha/canvas solicitado, recursos liberados, PNG com nome/hash, decoder indisponível, tempos inválidos, erro de decoder/dimensões/encoding/timeout, cancelamento, WebM direto, reabertura via repositório simulado, desfazer/refazer, contagem/orçamento, substituição, quadro alternativo e resultado obsoleto.
- Os testes usam bytes reais de WebM/PNG de fixture e DOM/decoder/canvas simulados. Isso testa integração de estado e cleanup, **não comprova decodificação/captura no navegador real**.
- `Teste.webm` do mestre: referência extraída via FFmpeg/libvpx-vp9 no instante 0,5 s, 1280×720 RGBA. A referência foi usada para verificar o par PNG/WebM e integridade com as funções reais de composição; não substitui um teste da extração via Canvas. Original e referência não foram incluídos no GitHub.
- Foi preparado um teste isolado com o módulo de produção, mas o Chrome automatizado recebeu `ERR_CONNECTION_REFUSED` no servidor local. Não houve execução browser, captura comparativa, validação PWA ou celular físico nesta entrega.
- A fixture `tests/fixtures/studio-workspace-qa.js` ganhou asserção de WebM direto + PNG persistido para o ensaio de workspace. Essa fixture foi atualizada, mas **não executada no navegador nesta entrega**.
- G-33 (SQL/RLS/sincronização real entre máquinas), homologações Windows/Android e demais itens UX continuam abertos.

## Homologação curta com dados fictícios

1. Abrir uma Cinematic de teste com fundo válido. Em **+ Imagem ou WebM**, selecionar `Teste.webm` sem criar uma imagem de camada antes.
2. Conferir PNG automático 16:9, nome/tamanho/disponibilidade e prévia com transparência. Salvar, fechar, reabrir e verificar persistência.
3. Em Mídia animada, gerar PNG de 1 s; conferir a imagem estática, desfazer/refazer e confirmar que velocidade, loop, câmera e luzes continuam iguais.
4. Substituir o vídeo por outro de proporção diferente: o PNG deve acompanhar automaticamente. Repetir com erro/arquivo inválido e confirmar preservação do par anterior.
5. Testar PNG manual compatível/incompatível, remoção de vídeo preservando PNG, compartilhamento de arquivos entre camadas, cancelar/fechar durante extração, limite de dois vídeos e arquivos ausentes.
6. Disparar pela cue existente, conferir jogador remoto e dispositivo com movimento reduzido/fallback. Repetir Windows e Android/PWA.

Referência técnica: [HTML Standard — Canvas e fontes de vídeo](https://html.spec.whatwg.org/dev/canvas.html). Nenhum merge ou publicação automática.
