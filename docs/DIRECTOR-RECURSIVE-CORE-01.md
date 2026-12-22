# Director — base recursiva de edição, Etapa 1

Base: `main` em `50719eeaf3c112ecec967342d0cc76f1b925844f` (PR #68 integrado).
Branch: `feature/director-recursive-core-01`, criada diretamente dessa base, em worktree próprio.

## Arquitetura entregue

`campaign-director/dist/editor-tree.js` centraliza endereçamento, percurso e operações estruturais sobre os mesmos objetos de bloco que o Director já utiliza. Não é outro editor nem outra representação persistida.

Um caminho de bloco termina em um índice; um caminho de escopo termina no array de blocos do contêiner. Por exemplo, `[3,"columns",0,"blocks",0,"blocks",1]` identifica o segundo filho do recolhível da primeira coluna do quarto bloco. `scopeAt`, `blockAt` e `containerScopes` resolvem somente contêineres conhecidos; um tipo futuro com uma propriedade `blocks` permanece opaco.

As operações são:

- `patch`: altera conteúdo de um bloco, sem substituir seu tipo/contêiner.
- `splice`: insere, substitui ou remove um intervalo de um escopo; também atende à colagem.
- `move`: transfere o próprio objeto, preservando sua identidade e o `triggerId` de cues. Recusa movimentos para descendentes do próprio bloco e recalcula o endereço do destino quando a remoção desloca seus ancestrais.

Cada operação prepara e valida uma cópia antes de modificar referências vivas. O editor fornece seu serializador como barreira de formato; colunas validam o documento completo, incluindo as restrições de seu contêiner. Uma colagem incompatível é recusada inteira. Os blocos não envolvidos mantêm suas referências. Os resultados oferecem transformação de caminhos e de seleções para movimentações/remoções.

Essa base é utilizada por `BlockEditor`, divisão de parágrafos, substituição/colagem de trechos de texto e movimentação entre colunas. Os filhos dos recolhíveis existentes usam as mesmas operações; seu menu agora permite mover para cima/baixo. Não houve substituição do editor, dos gatilhos nem do renderizador de sessão.

## Seleção, histórico e apresentação

O histórico registra o caminho completo, campo de título/corpo e célula quando aplicável. Escopos e bookmarks são copiados, impedindo que modificações posteriores alterem uma entrada anterior. A coalescência de digitação distingue os campos.

Os campos editáveis recebem endereços de modelo, independentes de IDs de cues. Desfazer/refazer restaura a superfície correta, o filho, a célula, os extremos/direção da seleção e o cursor após uma movimentação. A abertura temporária de recolhíveis é guardada junto à apresentação do histórico, sem gerar alteração do roteiro. O foco restaurado usa `preventScroll`; isso reduz rolagens causadas pelo foco, mas não constitui comprovação visual de rolagem em navegador.

Seleções que atravessam superfícies de contêineres continuam protegidas contra corte/substituição que atinjam blocos especiais ou conteúdo de outro escopo.

## Persistência e compatibilidade

Os formatos permanecem `toggle:v1`, `toggle:v2`, `columns:v1` e workspace schema 3. Não há migration, conversão automática ou novo marcador nesta etapa.

- O recolhível v1 continua literal e editável como texto simples; `**texto**` continua literal em seu corpo.
- O v2 continua aceitando os mesmos filhos de texto/título. O núcleo suporta caminhos recursivos, mas a persistência de novos níveis/tipos continua bloqueada pelo formato atual, até a Etapa 2 ser autorizada e homologada.
- Marcadores desconhecidos/incompatíveis permanecem texto recuperável, inclusive um v1 com campos futuros que antes seriam ignorados.
- A serialização de objetos com tipos/campos desconhecidos falha explicitamente, em vez de descartar esses dados. Não há truncamento ou conversão silenciosa.
- Percursos recusam ciclos, referências de bloco compartilhadas, mais de 64 níveis de contêineres ou mais de 10.000 blocos. A leitura de Markdown/backup não foi migrada para outro formato.
- Backups e armazenamento local preservam os marcadores, os blocos antigos e os IDs de cues nos testes de ida e volta.

`setType` continua uma ação explícita. Ao converter entre tipos conhecidos, não carrega metadados exclusivos do tipo anterior para um formato que não os suporta. Recolhíveis ricos continuam protegidos contra achatamento pelo seletor de tipo.

## Homologação

Fixture: `campaign-director/tests/fixtures/cafe-des-lilas-core.js`. Contém título, cue de ambiente, recolhíveis antigos, conteúdo rico já suportado dentro de colunas, nota privada, cue de efeito, tabela e marcador futuro. Não implementa cards, descoberta ou um novo schema. Não é importada pela aplicação e não é inserida em campanhas.

17 testes novos:

- 9 de modelo: caminhos arbitrários, edição/colagem/remoção/reordenação, rebasing de seleção, validação atômica, ciclos/limites, histórico e compatibilidade/persistência.
- 8 com o `BlockEditor` real em jsdom: eventos em coluna → recolhível, seleção/cursor, Enter, colagem, remoção/reordenação pelo menu, desfazer/refazer, células de tabela, fronteiras entre superfícies e preview único de cue.

Comandos de reprodução, após `npm --prefix campaign-director ci`:

```sh
node --test campaign-director/tests/editor-tree.test.js campaign-director/tests/editor-nested-dom.test.js
npm --prefix campaign-director test
npm --prefix campaign-director run check
node campaign-director/scripts/check-integration.mjs
git diff --check
```

Resultado da suíte completa: **1.011 testes aprovados**. Verificações de módulos/imports/shell/CSS/assets e integração CRIS aprovadas.

Em execuções preliminares, o teste inalterado `cinematic-remote.test.js`, “falha real do player é confirmada como falhou sem desconectar o quadro”, apresentou falha intermitente. O teste passou isoladamente nesta entrega e em um worktree da `main` exata; a suíte completa posterior passou. A causa da intermitência não foi investigada nesta etapa e nenhum código de Cinematics/LIVE foi alterado.

## Limitações e próxima revisão

- jsdom comprova comportamento de DOM/eventos/seleção, não layout, rolagem real ou fidelidade visual. `chromium --version` falhou porque o wrapper instalado aponta para `/usr/lib/chromium/chromium`, ausente. Sem capturas reais ou alegação de homologação mobile/desktop.
- Nenhuma gravação em Supabase foi executada. O transporte de nuvem não foi alterado; os testes existentes e a preservação do payload local/backup passaram. Não foi comprovada sincronização real entre dispositivos nesta execução.
- O aninhamento mais profundo está coberto no núcleo de modelo. Sua exposição e persistência como novos recolhíveis ricos pertencem à Etapa 2. Cards, galerias e publicação seletiva no LIVE permanecem fora desta entrega.
- Homologação automatizada da Etapa 1 concluída; revisão visual real e revisão humana do PR permanecem pendentes. Não interpretar a suíte como homologação das etapas futuras.

Produção, roteiros reais, personagens, campanhas, NEX, recursos, autorizações, vocações e serviços remotos não foram modificados. Entrega somente por PR em rascunho, sem merge ou deploy.

## Homologação complementar do PR #69 — 22/12/2026

Conferência inicial: PR #69 aberto, em rascunho e sem merge; head `71df4099f5757285789fd4a9c89c1703005b955b`. A `main` continua em `50719ee`. O tree local testado coincide com o tree desse head (`de7651c655e36c4e963bf5de657c84d36711390a`). Esta atualização acrescenta somente evidência, teste e fixture de homologação; não altera código de execução do Director, LIVE, Cinematics ou schema.

| Solicitação | Resultado e limite da evidência |
| --- | --- |
| Visual desktop, colunas e recolhíveis | **Bloqueado em navegador real.** `chromium --version` novamente falhou com `exec: /usr/lib/chromium/chromium: not found`. `/usr/lib/chromium` é um link para `/opt/codex/browsers/chromium`, que não existe. Sem capturas nem inspeção visual real. |
| Rolagem e restauração de foco | **Rolagem real pendente.** Os testes de DOM verificam os endereços e offsets da seleção após editar/mover/desfazer/refazer, mas usam jsdom sem layout. Não comprovam visibilidade do caret ou posição da viewport no navegador. |
| Abrir, editar e recarregar cópia legada | **Aprovado em Node + jsdom, com recarga entre processos.** Uma cópia fictícia de Café des Lilas passa pelo `BlockEditor` atual; sua edição é salva e aberta por um processo novo. Isso não equivale a recarregar uma aba real. |
| Persistência isolada | **Aprovada em arquivo local temporário.** Node Web Storage nativo grava em disco, sem mock de `localStorage`. Outro processo lê o arquivo e um terceiro importa o backup em outro arquivo de armazenamento. Nuvem/Supabase e sincronização entre dispositivos continuam não homologados. |
| Limitações | Navegador real indisponível; sem homologação visual, de rolagem real, de mídia/IndexedDB ou de nuvem. Nenhum ambiente remoto foi provisionado ou utilizado. |

O novo teste `editor-legacy-disk.test.js` cria um diretório temporário e executa três processos independentes, usando Node **v24.24.0** com `--experimental-webstorage --localstorage-file=...`:

1. **write — PASS:** salva uma campanha exclusivamente fictícia, edita o corpo literal v1 e um filho de recolhível já suportado dentro de coluna, executa desfazer/refazer, persiste pelo `saveState` real e exporta backup de texto.
2. **reload — PASS:** lê o arquivo de armazenamento pelo `loadState` real, instancia novamente o editor e compara o documento completo com o resultado esperado.
3. **import — PASS:** importa o backup pelo `importWorkspace` real em armazenamento vazio separado; uma importação inválida posterior é recusada sem sobrescrever o conteúdo salvo.

As três fases confirmam o corpo v1 literal e seu formato original, as alterações no escopo correto, a preservação do marcador desconhecido e **zero disparos de cues**. A fixture original permanece intacta. O worker bloqueia `fetch`, não instancia transporte de nuvem e utiliza somente arquivos temporários, removidos ao final. Não inclui arquivos de áudio ou mídia no backup de homologação.

Reprodução:

```sh
npm --prefix campaign-director ci
node --test campaign-director/tests/editor-tree.test.js campaign-director/tests/editor-nested-dom.test.js campaign-director/tests/editor-legacy-disk.test.js
```

Resultado complementar: **18 testes aprovados, nenhum ignorado**, incluindo o teste novo com suas três fases de persistência. Se Node não oferecer Web Storage experimental, esse teste declara a limitação como `skip`; esta execução ofereceu o recurso e executou todas as fases.

O PR permanece em rascunho para decisão de integração. A autorização recebida cobre esta homologação complementar, sem merge. A revisão visual real continua sendo uma pendência explícita; os resultados de DOM e disco não a substituem.
