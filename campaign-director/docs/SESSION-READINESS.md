# CRIS · SESSION-RELIABILITY-01

Registro da implementação #43 de 01/12/2026. Base: `main` `54d411158d29056fa4fb1e1fe4638a53043f0022`. Branch: `feature/session-reliability-01`.

**Estado de liberação: BLOQUEADO. A troca real PC → notebook ainda NÃO está homologada.**
O código tem novas proteções e diagnósticos testados; a ausência de políticas no backend conectado e a falta de testes independentes autenticados são bloqueadores de liberação da sincronização privada. A apresentação real PC/celular tem relatos positivos anteriores do usuário, mas esta revisão não foi homologada em aparelhos físicos.

## Fechamento SESSION-RELEASE-CHECK — 01/12/2026

O PR #43 foi integrado à main `b591e6e`. A revisão focada de release não adiciona funcionalidades e **não libera a sessão por homologação real**.

| Categoria | Evidência / estado atualizado |
| --- | --- |
| Aprovado em ambiente real | Catálogo/configuração conferidos: estrutura/grants do workspace compatíveis, RPC invoker, buckets privados; consulta somente de metadados, sem ler campanhas |
| Aprovado somente em simulação | Nova execução: 737 testes Node/JSDOM aprovados, `check` e integração. Não substituem teste por JWT, dois navegadores ou aparelhos físicos |
| Bloqueado | As duas políticas do PR #33 e `cris_push_preferences` continuam ausentes. A função de notificações publicada é versão 4, sem `push-settings.js`/ações do PR #42. Só há produção conectada e nenhuma branch isolada |
| Requer ação manual | Homologar SQL/função em projeto isolado sem cobrança, testar dono/outro mestre/jogador/anon, A → B, restauração C, Windows e Android/PWA |

Procedimentos exatos, critérios e checklist ordenado: [SESSION-RELEASE-CHECK.md](SESSION-RELEASE-CHECK.md). Evidência sanitizada: [observations.json](validation/session-release-check/observations.json). Consulta de catálogo, fixture fictícia isolada, controle de publicação/RLS, comparador de backups e ficha por jogador estão na mesma pasta. As fixtures SQL **não foram executadas**; nenhum deploy, migração, upload ou criação de infraestrutura foi feito.

A cópia de homologação da função precisará permitir seu próprio endereço para push nativo: o contrato atual só aceita os endereços oficiais. Isso é pré-condição de teste, não autorização para alterar a allowlist de produção. A causa física da primeira reprodução continua aberta.

As seções seguintes preservam o relatório da implementação #43; os testes físicos e a migração real permanecem pendentes.

## 1. Matriz de prontidão

P0 = antes de confiar a sessão/dados a outro computador; P1 = antes de apresentar aos jogadores; P2 = polimento após os bloqueadores.

| Funcionalidade | Estado | Risco | Evidência | Ação necessária | Prioridade |
| --- | --- | --- | --- | --- | --- |
| PRs #33–#42 | Integrados à main | Merge não comprova deploy ou homologação | GitHub: todos `merged=true`; ancestralidade até `54d4111` | Testar a versão candidata, registrar build por aparelho | P0 |
| Roteiros/cues/timelines | Implementado; conflito/revisão testados | Escolha errada de versão ou edição concorrente | `WorkspaceSync`, RPC otimista, testes de conflito e preservação | PC A e perfil limpo B, mesma conta, alterações em ambos | P0 |
| Imagens/WebM na nuvem | Implementado, confirmação reforçada; homologação pendente | Referência sem bytes ou corrupção remota; upload TUS real não validado | `CloudWorkspace`/`CloudCinematicMedia`; A/B com caches independentes simulados | Aplicar SQL revisado em projeto isolado e executar roteiro abaixo | P0 |
| Storage privado | Buckets privados observados | Bucket privado sozinho não isola pastas do mestre de outras políticas permissivas | Catálogo real: `cris-images`/`cris-audio`, ambos `public=false` | Validar JWT de dono, outro mestre e jogador; objetos privados não podem ser liberados por publicação | P0 |
| Guardas do PR #33 | **Ausentes no projeto conectado** | Proteção adicional de pasta e imutabilidade não implantada | `pg_policies` não contém `director_cinematic_private_guard` nem `director_cinematic_immutable` | Revisar/aplicar `schema/cloud-cinematic-private.sql` primeiro em ambiente isolado; depois aprovação de operação | P0 |
| Áudios enviados | Implementado; nova conferência antes de revisão | Manifesto antigo podia mascarar arquivo apagado/corrompido no Storage | Novas regressões de reparo de ausência, corrupção e 403 | Homologar áudio enviado em B e falha de rede/quota | P0 |
| Backup/recuperação | Checkpoint completo com hash e importador existentes | Quota local; backup no mesmo disco não protege contra perda do aparelho | Exportação inclui mídias; teste de leitura/hash antes de upload | Baixar backup completo e ensaiar restauração em perfil descartável | P0 |
| Quadro multiplayer | Implementado; regressões preservadas | ICE/rede/PWA, reconexão e snapshot em aparelho real | LiveWire/hash/ACK reais em testes com rede simulada; relato histórico do usuário | PC + celular físico, conexão/reentrada/imagem/cursor | P1 |
| Reprodução remota | Implementado; diagnóstico ampliado | Primeira tentativa, decoder, autoplay e cliente antigo | Testes de preparo, início, substituição, fim e falhas tipadas | Primeira execução após abrir PWA, imagem e WebM | P1 |
| Preload atual + próxima | Implementado; fila/cache limitados | Preparação não equivale a decodificação; conteúdo futuro exige autorização | `CinematicPrewarm`, budget 24 MiB, regressões e benchmark | Validar rede lenta, WebM ativo, mudança de cena e conteúdo futuro bloqueado | P1 |
| Recuperação individual | Implementada nesta revisão | Tentativa antiga contaminar nova; reinício indevido dos demais | Dois participantes lógicos: novo sid/revisão só para um, cache reutilizado, outro não reinicia | Confirmar fisicamente com um jogador que falhou | P1 |
| Diagnóstico de frame | Corrigido e limitado | ACK/ready podem ser confundidos com imagem vista | `firstFrameMs` antigo descartado; observação passiva e confirmação humana separadas | Conferir API de vídeo no navegador e confirmação do jogador | P1 |
| PWA/rotação/enquadramento | Implementado anteriormente; físico pendente nesta revisão | Decoder, viewport e versões diferentes | PR #37/#41; diagnósticos `browser/standalone`; testes geométricos | Android/PWA, portrait/landscape, safe areas, primeira reprodução | P1 |
| WebM/fallback PR #40 | Integrado; regressões passam | Alpha/decoder variam por dispositivo | Parser, geração de fallback e composições existentes testados; relato anterior do usuário | Importar um WebM de teste e conferir fallback no app real | P1 |
| Studio/timeline PR #41 | Integrado; regressões passam | Gestos, foco, recortes e paridade visual | Testes de gestos/timeline/modos de prévia | Smoke visual no notebook e celular, mesma composição/instante | P2 |
| Notificações/menu/loader PR #42 | Integrado; SQL de preferência ausente | Onboarding durável não funciona sem migração/Edge Function compatível | `cris_push_preferences` ausente no catálogo; testes de DOM do hub | Homologar `schema/push-preferences.sql` e backend; verificar navegação/loader | P1 |
| Teste pré-sessão | Implementado, sem campanha/asset permanente | Mídia escolhida ainda precisa ser segura para todos | Mesmos `present`/prewarm/Frame/LiveWire; confirmação humana explícita | Mestre escolhe capa local e realiza teste físico | P1 |

## 2. O que foi inspecionado no backend

Único projeto Supabase conectado corresponde ao URL público já configurado no CRIS. Não há development branches (`list_branches=[]`). Não foram criados projeto, branch, conta ou custo novo.

Foi feita **somente leitura de catálogo e configuração**: tabelas/RLS, definição das políticas e atributos dos buckets. Não se consultaram payloads de campanha, arquivos, assinaturas push, credenciais ou dados de jogadores. Nenhuma alteração SQL/migração, deploy, exclusão ou gravação foi executada.

Observações reais:

- `director_workspaces` e `media_assets` existem com RLS. Workspace tem SELECT próprio e UPDATE próprio com `USING`/`WITH CHECK` por `auth.uid()`.
- `cris-images` e `cris-audio` são privados; `file_size_limit` e allowlist de MIME estão nulos no bucket. Limites do cliente continuam necessários; limites do plano não foram medidos.
- Políticas gerais de mestre e políticas de imagens publicadas existem. Não há as duas políticas restritivas previstas no PR #33. Isso não prova acesso indevido por JWT, mas comprova que a barreira adicional planejada não está instalada.
- `cris_push_preferences` não existe. Não concluir que o PR #42 está operacional em produção só porque foi integrado.
- O ledger contém 12 migrações históricas, até `consolidated_case_records`; o catálogo foi usado para confirmar as lacunas, pois SQL manual pode existir fora do ledger.

Não havia projeto isolado, Supabase local/psql/Docker disponíveis nem contas descartáveis autenticadas para o teste real A/B. Portanto **RLS, TUS e sincronização entre dois navegadores reais continuam não comprovados**. Nenhuma migração nova foi inventada; reutilizar os SQLs revisáveis dos PRs anteriores.

## 3. Correções de nuvem

### Confirmação de conteúdo

Antes, um áudio com hash presente no manifesto era aceito sem consultar seu objeto remoto. Uma imagem/WebM já catalogada podia ser aceita só por `info(size,contentType)`. Arquivo ausente ou bytes diferentes do mesmo tamanho podiam passar como revisão completa.

Agora:

1. Preserva o checkpoint completo existente antes de migrar/upload.
2. Reconfere o conteúdo remoto por SHA-256 antes de publicar a revisão.
3. Para áudio antigo ausente (404), envia novamente os bytes locais válidos sob o caminho de hash; não remove originais. 403/rede não são tratados como ausência.
4. Upload de áudio usa `upsert:false`; eventual duplicata é lida e validada, sem sobrescrever o objeto.
5. Corrupção bloqueia o RPC de revisão e mantém o documento/cache anterior. Não se substituem bytes divergentes silenciosamente.
6. Download em B continua validando todos os arquivos antes de liberar o documento, reutilizando o cache local válido e preservando IDs/cues/camadas. Reconfere a revisão no servidor após baixar e antes de gravar os arquivos: mudança concorrente interrompe a preparação e pede nova sincronização. A prontidão se refere à revisão conferida, não a alterações futuras.

**Custo:** salvamento de revisão que inclui mídia faz leitura verificada dos objetos remotos, inclusive mídia já catalogada. Isso aumenta bytes/tempo de confirmação. Não é transferência aos jogadores nem decodificação extra do player; não prometer upload/sync instantâneo. Otimizar essa leitura exige uma prova de integridade/imutabilidade do servidor que não estava disponível e não foi presumida.

## 4. Estados e métricas por participante

O painel existente mostra uma linha de estado e **Cinematic · detalhes** recolhível. O estado aberto é preservado quando a linha é atualizada. Não há painel permanente adicional.

| Sinal | Significado e limite |
| --- | --- |
| Conectado / desconectado | Transporte e presença existentes; histórico de desconexão limitado a 16 entradas e contagem na reentrada |
| Preparando / recebendo | Manifesto emitido, pedido de mídia e transferência em curso |
| Recepção e validação | Tempo do comando até conjunto recebido/cache conferido; **não é frame exibido** |
| Preparando decodificação | Receiver está validando/montando o player |
| Decodificação pronta · aguardando início | `frame.prepare` terminou e o coordenador ainda controla o início |
| Apresentando | O player confirmou início. Não prova que a pessoa viu a imagem |
| Frame de vídeo observado | `requestVideoFrameCallback`, quando disponível, após iniciar. Observa compositor do browser; não prova o instante físico da tela, a composição inteira nem a percepção humana |
| Imagem confirmada pelo jogador | No teste pré-sessão, a pessoa tocou **Consigo ver a imagem**. Separada de receipt/ready/player-start |
| Encerrado | Confirmação do encerramento, não somente envio do comando stop |

Métricas: preparo, envio incluindo confirmações (lado mestre), recepção/validação (lado jogador), cache reutilizado em bytes, decodificação pronta, duração da chamada de início, primeiro frame de vídeo **observado**, diferença do início do player para o deadline, eventos nativos `waiting/stalled/playing/error`, tempo em buffering, reconexões e recuperações manuais.

- A antiga métrica `firstFrameMs` era preenchida ao concluir preparo, antes do play: foi removida e é ignorada até quando enviada por cliente antigo. Não é reaproveitada como “primeiro frame”.
- Imagem estática sem API de observação e browser sem `requestVideoFrameCallback` ficam **Não medido**. Não se usa ACK ou dois `requestAnimationFrame` como prova visual.
- Diferença de início usa estimativa de relógio do coordenador, não medição física de sincronismo. RTT/assimetria e resolução de timers limitam a precisão. O valor é identificado como **relógio estimado**.
- `waiting/stalled` só contam quando o vídeo tenta reproduzir; não constituem medição de FPS ou detecção universal de travamento. Listeners/callbacks são removidos ao fim/cancelamento. Não há polling adicional.
- Logs mantêm códigos, fases, durações e contagens limitadas. Não incluem bytes/base64, imagem, URLs de mídia, credenciais ou mensagens brutas de erros. Diagnóstico já existente mantém identificação operacional dos participantes e build/ambiente sanitizados.

Erros distintos: manifesto/mídia inválida, integridade, timeout de transferência, transferência, decoder, timeout de decoder, reprodução bloqueada, identidade/cliente incompatível e timeout de encerramento. WebM que usa fallback continua identificado; erro de vídeo observado é consultável nos detalhes. `media-decode-timeout` distingue um `TimeoutError` exposto pelo preparo; o timeout interno que o player converte em fallback PNG não expõe hoje uma causa separada. Nesse caso, há evidência de fallback, sem atribuir uma causa não observada.

### Primeira reprodução

**Não foi confirmada a causa do episódio real do usuário.** Foram preservados prepare/ready/pré-roll e o fluxo de recuperação por gesto quando o browser bloqueia play. Falhas controladas de preparo e início foram reproduzidas em testes; isso não comprova que sejam a falha do celular.

Em uma ocorrência física, colher diagnóstico logo após falhar e antes de apresentar de novo: build/modo `standalone` ou `browser`, versão de capacidade, `verified`, `boardSynced`, fase/código, cache/bytes, decoder/fallback, timeout e player-start. Comparar primeira execução após abrir a PWA com a repetição na mesma sessão. Sem retries automáticos cegos.

## 5. Recuperação individual

**Tentar só neste jogador** aparece para falha recuperável quando o mestre está validado, a conexão está aberta e o quadro do participante está confirmado. A mesma apresentação precisa estar ativa e ainda ser temporalmente válida.

A tentativa individual recebe novo `sid` e revisão, reaproveita os hashes no cache e ignora mensagens do sid anterior. Não muda o deadline global, não reinicia o mestre nem os outros jogadores. Um clique durante tentativa em andamento não cria outra transferência. A fila de preload daquele participante é cancelada antes de priorizar a recuperação.

Limites:

- Desconectado: restaurar conexão/snapshot primeiro. Reconexão só recupera sessão ainda ativa, conforme o mecanismo existente.
- Cena já encerrada ou clipe automático cujo tempo acabou: requer **nova apresentação**, informada pelo estado/ação indisponível. Não se revive uma cena antiga.
- Autoplay bloqueado aguardando gesto: o jogador toca no próprio aparelho; não disparar nova transferência desnecessariamente.
- Sem decoder compatível: conferir fallback e usar PNG seguro; retries não adicionam codecs.

## 6. Teste pré-sessão com a capa original

Em **Mesa compartilhada → Teste pré-sessão**:

1. Selecionar localmente a capa original ou outra PNG/JPG/WebP sem spoilers.
2. A seleção **não envia**. O arquivo é temporário; nada é adicionado ao documento, biblioteca permanente, código-fonte ou GitHub. Não há compressão ou mudança de proporção/qualidade.
3. **Pré-carregar teste** é envio autorizado explícito, usando a fila/cache Live existentes, sem começar a reprodução.
4. **Apresentar teste** usa `RemoteCinematics.present`, `CinematicFrame`, preparo e pré-roll existentes. Composição sem movimento (intensidade zero), encerramento manual. O modo do modelo é `living` sem intensidade porque o modelo já permite loop nesse modo; não foi alterado para adicionar outro tipo.
5. Jogador toca **Consigo ver a imagem**. O mestre vê a confirmação humana, separada de mídia recebida e início do player. Não é confirmação automática ou telemetria de retina.
6. **Repetir teste só aqui** reapresenta só no participante selecionado, incluindo um teste já visível; os demais continuam.
7. **Encerrar teste** solicita fim e restaura o quadro do mestre; confirmações dos jogadores continuam individuais. Não interromper uma Cinematic normal para iniciar um teste: o fluxo recusa se outra apresentação está ativa.

A capa fornecida foi lida somente do anexo temporário e usada no ensaio lógico de transferência: WebP original, **305.188 bytes, 1672 × 941**, hash preservado após o ensaio. Não foi enviada ao Supabase/produção, inserida no repositório ou aberta em conta real. O teste de enquadramento visual dela em dispositivo físico permanece pendente.

## 7. Benchmark reproduzível e limites

Resultado bruto: `validation/session-reliability-01/benchmark.json` (somente métricas; sem imagem/hash privado/base64/caminho local).

Dois participantes lógicos em um processo Node, caches independentes, LiveWire/fragmentação/SHA/ACK reais, rede simulada 5/20 ms por sentido, decoder **stub de 25 ms**, pré-roll de 1800 ms. Uma execução de cada caso, sem estatística de percentis.

| Caso | Preparo antecipado | Clique → chamada simulada do player (A / B) | Cache reutilizado A / B | Dispersão das chamadas simuladas |
| --- | --- | --- | --- | --- |
| Sem preload | 0 ms | 2342 / 2342 ms | 0 / 0 bytes | 0 ms |
| Parcial | 525 ms | 2309 / 2309 ms | 305188 / 0 bytes | 0 ms |
| Completo | 2036 ms | 1908 / 1908 ms | 305188 / 305188 bytes | 0 ms |

Preload da próxima mídia durante reprodução simulada: 2009–2015 ms; nenhuma nova chamada de start nos players ativos. Cache monitorado dentro do orçamento de 24 MiB por receiver. Isso **não comprova FPS, buffering real de WebM, memória do decoder/GPU, primeiro frame físico ou sincronismo entre computadores**. A dispersão de zero é do agendamento no mesmo processo, não da sessão real. Preload completo ainda mantém o pré-roll e mensagens de coordenação; não promete início em 2 segundos com arquivos pendentes.

Reproduzir na raiz (o arquivo privado fica fora do checkout):

```sh
REFERENCE_IMAGE=/caminho/privado/capa.webp node campaign-director/tests/fixtures/session-reliability-benchmark.mjs
```

Sem `REFERENCE_IMAGE`, usa fixture sintética. Não adicionar a capa ao Git para executar o comando.

## 8. Verificações executadas

- `npm test`: **737 aprovados, 0 falhas** (base 727). Inclui nuvem A/B simulada, imagens/WebM/fallback, backup, conflitos, player, timeline/gizmos/prévias e hub.
- `npm run check`: aprovado.
- `node scripts/check-integration.mjs`: aprovado.
- Regressores novos: áudio ausente/corrompido/403; imagem de tamanho idêntico com bytes divergentes; recuperação de um participante/cache/sid antigo; ausência de frame fictício; eventos de vídeo/limpeza; imagem sem evidência inventada; teste temporário/repetição/encerramento; painel compacto/sem envio automático e confirmação humana.
- O teste anterior que aprovava validação só por metadados foi substituído por teste de corrupção. O teste de código genérico de preparo foi atualizado para o código específico de decoder. Testes de versionamento exigem os novos imports; não se relaxou identidade v4 do renderer.
- Cópias do quadro sincronizadas por `scripts/sync-live-board.mjs`. Imports afetados recebem `sessionreliability01` até as entradas do Director/quadro; nenhum purge de dados ou novo cache SW.
- Browser público real abriu a entrada do Director e exibiu login em 01/12/2026; nenhum login/campanha foi acessado. Chromium nativo não produziu janela. Isso só comprova shell público anterior, **não a interface candidata nem reprodução**. Sem teste com dispositivos físicos ou dois navegadores autenticados independentes.

Não houve merge, publicação, SQL de alteração, upload real ou exclusão de dados. Não foram modificados Audio Engine, autenticação, LiveWire, renderer/CinematicFrame, modelo de composição, cues ou campanhas reais.

## 9. Homologação obrigatória PC A → notebook B

Executar primeiro em projeto/cópia **isolados**, com contas e campanha fictícias. Nenhum passo abaixo foi declarado executado aqui.

1. Revisar o schema básico/Storage/RPC e os SQLs já existentes `schema/cloud-cinematic-private.sql` e, para notificações, `schema/push-preferences.sql` + Edge Function do PR #42. Um operador aplica manualmente no teste; não colar em produção por conveniência. Conferir RLS/grants/políticas após aplicar.
2. Criar mestre A, outro mestre O e jogador J de teste. A deve acessar o workspace próprio; O/J/anon não devem baixar/listar o prefixo privado de A, mesmo se uma publicação de quadro fictícia referenciar esse caminho. A pode INSERT/SELECT, mas UPDATE dos bytes no hash existente deve falhar. Quadro publicado normal continua acessível conforme autorização.
3. No perfil A, importar imagem, PNG com transparência, WebM e áudio fictícios; criar cues, luzes e timeline. Exportar backup completo, guardar em outro disco/local e conferir restauração num terceiro perfil descartável. Não apagar o original.
4. Salvar e aguardar **Salvo na nuvem · arquivos confirmados**. Conferir revisão/manifesto, tipos, tamanhos e hashes. Interromper upload >6 MiB, retomar e verificar offset TUS. Quota/rede/403 não podem confirmar revisão incompleta.
5. Em notebook/perfil B sem qualquer IndexedDB/localStorage de A, entrar na **mesma conta**; baixar automaticamente, selecionar **Preparar sessão neste computador**, conferir IDs/cues/fundo/camadas/WebM/áudio e reproduzir. Não importar backup ou reenviar arquivos para fazer o teste passar.
6. Fechar/reabrir B, confirmar reutilização local. Editar A, sincronizar B; provocar conflito concorrente em documento fictício e comprovar preservação das duas versões.
7. Remover/corromper objeto somente do backend de teste; garantir falha legível e ausência de “arquivos confirmados”. Recuperar do original preservado. Falha de download não deve substituir o documento local íntegro.
8. Só considerar troca de computador liberada após registrar OS/browser/build, revisões, hashes comparados, tempos e resultado de cada passo.

## 10. Checklist do mestre e recuperação

Antes da sessão:

- [ ] Backup completo baixado e recuperável; PC de origem preservado.
- [ ] Políticas/migrações e fluxo PC A → notebook B homologados.
- [ ] Notebook: mesma conta, sem conflito, **Pronto neste dispositivo**; áudios enviados reproduzem. Essa indicação prepara arquivos, **não promete shell/login/multiplayer/Spotify offline**.
- [ ] Cada jogador entrou na mesa correta e seu snapshot está sincronizado.
- [ ] Escolher a capa local em Teste pré-sessão; pré-carregar, apresentar e obter confirmação humana de todos.
- [ ] Verificar Android browser e PWA, portrait e landscape, primeira apresentação após abrir, mudança de orientação, retorno ao quadro e reconexão.
- [ ] Fazer um teste adicional com WebM/alpha/fallback autorizado, câmera/luzes, substituição e fim. A capa estática não testa decoder WebM.
- [ ] Encerrar o teste, conferir o quadro intacto e voltar ao roteiro/cues.

Durante falha:

| Situação | Ação segura |
| --- | --- |
| Arquivo ausente/falha de nuvem | Manter PC original e IndexedDB; salvar backup. Resolver upload no PC de origem e só então preparar B. Não escolher nuvem incompleta por impulso |
| Conflito | Comparar versões; o sistema preserva ambas. Escolher conscientemente, sem sobrescrever durante narração |
| Jogador desconectado | Conferir rede/mesa/build e aguardar snapshot. Só depois recuperar a sessão ativa |
| Transferência/integridade/timeout | Abrir detalhes e código, conferir conexão. Usar recuperação individual quando disponível; não reapresentar globalmente sem necessidade |
| Decoder | Conferir fallback, versão do navegador e WebM suportado; usar imagem estática se necessário |
| Autoplay bloqueado | Jogador toca no botão de reprodução. Não enviar a biblioteca nem reiniciar todos |
| Cena já encerrou | Nova apresentação explícita é necessária; explicar o reinício aos jogadores |
| Sem confirmação de frame | Não concluir sucesso pelo ACK. Pedir confirmação humana e verificar a tela do jogador |

## 11. Próximos passos e critério de liberação

1. **P0:** homologar as políticas ausentes e sincronização real A/B, com backup restaurado e RLS por JWT.
2. **P1:** testar primeira reprodução, recuperação individual, capa e WebM em Windows + Android/PWA; medir primeiro frame/latência real e registrar o build.
3. Confirmar PR #40/#41/#42 na aplicação candidata autenticada: importação/fallback, edição/preview, notificações/menu/loader.
4. Somente depois decidir integração/deploy. Esta entrega não altera produção e não declara sessão totalmente pronta.
