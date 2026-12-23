# Director — proteção de desfazer, formatação e divisórias

Base verificada: `main 3cdaae4c4aa72219f9a2b0f09c97e3700814cfb9`, com PR #71 integrado. Branch própria `feature/director-history-repair-01`. Nenhuma campanha real foi aberta ou editada.

## Falhas reproduzidas

Uma fixture fictícia contém título, parágrafos, listas, numeração, negrito, itálico, sublinhado e cue. Contra o código anterior, quatro regressões automatizadas falham:

1. Um `beforeinput` de histórico não cancelável seguido de `input` podia ler e salvar o DOM já alterado pelo histórico do navegador. A simulação remove a formatação e concatena trechos dentro de um campo; o valor degradado chegava ao callback de salvamento.
2. Um `input` de histórico sem `beforeinput` podia sobrescrever o modelo, inclusive quando o histórico próprio estava no limite.
3. Uma alteração dos identificadores/ordem das linhas sem aviso de `beforeinput` não passava sempre pela validação estrutural.
4. Transformar um parágrafo preenchido em divisória mantinha o texto apenas no objeto, mas a serialização da divisória o descartava.

Também foi identificado que os atalhos locais não cobriam a barra de ferramentas externa à superfície editável. A imagem enviada é compatível com essas classes de falha; não prova qual sequência nativa específica ocorreu no computador do usuário. Não foi feita reprodução em navegador real.

## Correção funcional

- Um único controlador de histórico por editor raiz captura Ctrl/⌘+Z, Ctrl/⌘+Shift+Z e Ctrl/⌘+Y na superfície, barra associada e menus do editor. Filhos aninhados não processam o mesmo evento novamente. Campos externos e a busca do menu mantêm seu próprio histórico nativo.
- Desfazer/refazer pelo menu do navegador usa o histórico de blocos. Eventos não canceláveis são tratados no `input`, reconstruindo a superfície a partir do modelo/histórico, sem ler nem salvar o DOM corrompido. No limite do histórico, a reconstrução ocorre sem criar uma edição ou salvar texto degradado.
- Integridade de identificadores e ordem das linhas é conferida em todo `input` de um trecho compartilhado, mesmo quando não houve `beforeinput`.
- Negrito, itálico e sublinhado de uma seleção de um só bloco passam pelo mesmo transformador validado usado em seleções de vários blocos. Não dependem mais de `execCommand` nesse caso. Com cursor sem seleção, os controles existentes de estilo de digitação permanecem.
- Uma divisória solicitada em um bloco com conteúdo é inserida depois dele, preservando o original. A conversão de marcador vazio continua disponível. Não são criados parágrafos extras para essa operação.
- Desfazer/refazer evita reconstruções redundantes da superfície e preserva os mecanismos existentes de posição de leitura, seleção, foco e abertura dos contêineres.
- Cache atualizado até a entrada: `historyrepair01` para controlador, editor e app. Sem alteração do schema, LIVE, Cinematics ou mecanismos de nuvem.

## Verificação

`editor-history-repair.test.js` adiciona oito cenários de integração DOM: atalhos na barra, menu nativo, evento não cancelável, histórico sem `beforeinput`, corrupção estrutural, histórico aninhado, divisória sem perda e quebras com Enter/Shift+Enter. Os testes conferem o Markdown salvo, não só a aparência do DOM, e verificam ausência de disparos de cues.

Comandos locais aprovados:

```sh
node --test campaign-director/tests/editor*.test.js campaign-director/tests/rich-scene-blocks.test.js campaign-director/tests/director-document-polish.test.js
node --test campaign-director/tests/rich-scene-release.test.js
node --check campaign-director/dist/editor.js
node --check campaign-director/dist/editor-history-events.js
```

Resultado: **99 testes funcionais + 1 teste do grafo de cache aprovados**, zero falhas nesses conjuntos. A suíte completa foi tentada, mas este checkout parcial, reconstruído pelo conector após a manutenção do workspace, não contém vários módulos/áudios/fixtures da ficha e do quadro. Ela não foi declarada aprovada localmente; o workflow do PR executará a suíte e a verificação do pacote em checkout completo.

O clone por Git falhou na verificação TLS; não foi desabilitada a verificação. Fontes recuperadas pelo conector GitHub foram conferidas contra os hashes da árvore da main. Somente os arquivos da correção são enviados ao PR; os assets originais recuperados para testes não são alterações da entrega.

`chromium --version` continua falhando com binário `/usr/lib/chromium/chromium` ausente. jsdom valida os fluxos de eventos, persistência e seleção, mas não é evidência de comportamento nativo de Chrome/Edge, layout ou rolagem real. Essa homologação permanece pendente.

## Conferência manual em cópia isolada

Abrir a fixture Café des Lilas com servidor local e uma cópia limpa. Formatar trechos de um bloco e vários blocos; clicar na barra e desfazer/refazer; repetir dentro de NPC/recolhível/coluna; inserir divisória; pressionar Enter e Shift+Enter; desfazer/refazer; apresentar, salvar/reabrir e exportar/importar a cópia. Conferir títulos, listas, ênfases, número de blocos, foco e ausência de disparos automáticos. Não usar roteiro real como fixture.

A correção previne novas gravações por esses caminhos. Ela **não reconstrói automaticamente a formatação já sobrescrita**: para isso é necessária uma cópia/backup/revisão anterior. Nenhum roteiro foi inferido ou reformatado a partir da captura.

Entrega em PR em rascunho, sem merge, deploy ou mudanças em produção.
