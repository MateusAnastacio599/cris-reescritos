# Director — Rich Scene Blocks

Implementação sobre a `main` `4545ec479e2ca5f8cbd9f040265044c21336998a`, com o PR #69 integrado. Branch própria: `feature/director-rich-scene-blocks`.

## Funcionalidades disponíveis na interface

| Recurso | Uso no Director |
| --- | --- |
| Recolhível completo | `+`, `/` ou seletor de bloco → **Recolhível completo**. O atalho `> ` também cria o formato completo. |
| Conteúdo interno | O mesmo `BlockEditor` do roteiro, com menu completo: textos, títulos, listas, tarefas, tabela, separador, imagem, OFF CAM, pistas, cues, NPCs, pontos, galerias e colunas. |
| NPC | **Card de personagem**; cabeçalho editável com retrato, nome, idade/função opcionais e descrição curta. Corpo livre, sem campos obrigatórios de interpretação. |
| Ponto de interesse | Nome, imagem/descrição opcionais e corpo livre. Em Opções, escolher disponibilidade inicial. **Marcar descoberto**, **Ocultar** e **Restaurar estado inicial** são controles próprios do mestre. |
| Galeria | **Galeria**, apresentação em grade/lista e adição de vários arquivos por seleção. Também aceita cards e outros blocos pelo editor compartilhado. |
| Imagens | **Imagem** ou botão de retrato nos cards. Anexar/substituir arquivo local, editar legenda/descrição e remover. O menu do bloco permite excluir o item da galeria. |
| Apresentação | **Ao apresentar → Começar aberto/fechado** em cada recolhível/card; leitura com expansão individual. A expansão não executa cues nem altera a descoberta. |
| Reordenação | Menu do bloco → mover para cima/baixo; arrastar pela alça também move entre escopos completos, com validação do destino. |
| Formatação | Recursos existentes de seleção e cores, com sublinhado adicional no toolbar principal, na barra de seleção e em Ctrl+U. |
| Legado | Continua no formato original. **Usar editor completo neste recolhível** faz a conversão explícita. Colunas legadas têm ação equivalente em suas opções. |

As galerias, os cards e os recolhíveis usam a mesma árvore e o mesmo editor, inclusive quando aninhados. Não há um editor interno limitado a parágrafos. O menu normal do bloco continua disponível em cada nível, com duplicação, remoção e movimentação.

Pistas e cues internos conservam seus IDs e os mesmos callbacks da aplicação. O seletor de Cinematic insere a cue na superfície que abriu o comando. A coleta de pistas/cues da cena agora percorre os contêineres. Nenhum efeito é executado por expandir, converter, reabrir, revelar um ponto ou restaurar o histórico.

## Cena Café des Lilas: demonstração isolada

Arquivos em `campaign-director/tests/fixtures/cafe-des-lilas-rich*`. Não são importados por `campaign-data.js` nem inseridos nas campanhas reais. O empacotamento de produção continua excluindo os testes.

Para abrir em desenvolvimento, a partir da raiz do checkout:

```sh
python -m http.server 8765 --bind 127.0.0.1
```

Abrir `http://127.0.0.1:8765/campaign-director/tests/fixtures/cafe-des-lilas-rich.html`.

A página usa os componentes reais do Director e inclui:

- Narração introdutória e cue de ambiente, reproduzida somente por clique.
- Colette Bernard e Hugo Mercier com retratos ilustrativos, informações formatadas e OFF CAM.
- Uma pista dentro de um recolhível de conversa e outro recolhível contendo cue de efeito.
- Balcão, quadro de avisos e Mesa de Íris com estados de descoberta independentes.
- Galeria com imagens e bloco de anotações contendo checklist, listas, tabela e colunas.
- Recolhível antigo que permanece literal e pode ser convertido explicitamente.

**Editar**, **Apresentar**, **Inserir**, **Reabrir cópia**, **Exportar backup completo** e **Importar backup da demonstração** exercitam a experiência sem abrir serviços remotos. O backup de demonstração pode ser importado somente nessa cópia. O importador usa armazenamento prefixado; não escreve nem temporariamente no workspace normal do Director.

Os retratos/imagens são assets ilustrativos já existentes no repositório, reutilizados somente pela fixture. O mestre pode substituí-los pelo seletor de arquivos. A pista da demonstração não envia comando ao quadro. A inserção de Cinematics no Director normal utiliza as cenas já configuradas; a fixture não simula uma transmissão ou um player Cinematic.

## Persistência e segurança de conteúdo

- Novos blocos usam o marcador versionado `cris:block:v1`. Formatos `toggle:v1/v2` e `columns:v1` permanecem suportados sem migração automática. As colunas completas usam a mesma estrutura com `version:2`.
- Marcadores futuros/incompatíveis permanecem recuperáveis como texto. Validações recusam ciclos, movimentação para descendente e conteúdo que não possa ser serializado inteiro.
- O histórico e os caminhos recursivos do #69 são reutilizados. Superfícies internas compartilham histórico, seleção, estados temporários de expansão, mídia e callbacks com a raiz.
- O foco usa `preventScroll`; a reconstrução também captura/restaura posições dos ancestrais e cancela uma restauração tardia quando o foco/usuário já deslocou a rolagem. A eficácia visual em navegador real permanece pendente.
- Roteiros com blocos novos/sublinhado recebem **workspace schema 4** ao salvar/validar/exportar. Workspaces exclusivamente legados continuam no schema 3. Clientes antigos recusam o schema novo, evitando abrir e sobrescrever um workspace cujo conteúdo/mídia não entendem. Não existe downgrade automático.
- A RPC de workspace existente recebe JSON e controle de revisão; não foi necessário alterar SQL. Nenhuma migration foi executada.

As imagens usam o armazenamento IndexedDB existente do CRIS (`cinematicImages`), com IDs de conteúdo e validação de hash, MIME e dimensões. Elas não usam URLs externas, base64 no texto do roteiro ou links públicos do Supabase. Os arquivos antigos não são apagados ao remover uma referência, permitindo desfazer e preservar backups.

O backup completo inclui `scriptMedia`. A importação valida todos os arquivos antes de escrever mídia/workspace. Um backup sem mídia pode ser restaurado somente se as imagens verificadas já estiverem no dispositivo; caso contrário, a importação falha com indicação do arquivo ausente. PNG/JPG/WebP seguem os limites de imagem existentes; o conjunto de imagens do roteiro no backup tem limite de 64 MB, com erro explícito em vez de truncamento.

A integração de nuvem coleta as referências aninhadas e usa o namespace existente `cris-images/<campanha>/director-private/<mestre>/<hash>`, com manifesto separado `media.scripts`. O download é preparado e validado antes da revisão final e das gravações locais. O envio confirma os bytes remotos antes da publicação da revisão. Mantidos a autenticação do proprietário, checkpoint e CAS do workspace.

Essa sincronização depende das políticas privadas já previstas em `campaign-director/schema/cloud-cinematic-private.sql`. Nenhuma política foi instalada nesta execução. Os testes de nuvem usam cliente isolado, não comprovam a instalação/RLS do Supabase real.

Não há integração dos novos pontos com LIVE, nem projeção pública ou anúncio de compartilhamento com jogadores. OFF CAM e corpos dos cards permanecem no roteiro do mestre. Os arquivos de Cinematics que aparecem no diff receberam somente versões de importações para atualizar dependências; protocolos, renderizadores e comportamento não foram modificados. As cópias do LIVE/Quadro permaneceram intactas.

## Validação e limites da evidência

Os testes específicos usam o `BlockEditor` real em jsdom e exercitam menu completo, escrita, metadata, aninhamento profundo com colunas, seleção/histórico, transferência entre escopos, recusa de ciclos, descoberta, conversão explícita, upload/substituição/remoção, backup e a própria entrada da demonstração.

O teste da demonstração carrega quatro imagens reais do repositório, insere um terceiro NPC pelos controles, apresenta, reabre a cópia e exporta o backup com os bytes. As imagens são fornecidas por um adaptador isolado nesses testes; isso não é uma homologação de IndexedDB em navegador real.

Testes de cache verificam a propagação de `richsceneblocks01` até a entrada da aplicação, para que módulos antigos não mantenham o editor ou o validador anterior. A suíte de compatibilidade continua verificando os builds/protocolos de Cinematics e as cópias do LIVE.

Comandos de reprodução:

```sh
npm --prefix campaign-director ci
node --test campaign-director/tests/rich-scene-blocks.test.js campaign-director/tests/rich-scene-release.test.js
npm --prefix campaign-director test
npm --prefix campaign-director run check
node campaign-director/scripts/check-integration.mjs
node campaign-director/scripts/build-pages-artifact.mjs
node campaign-director/scripts/verify-pages-artifact.mjs
node campaign-director/scripts/audit-pages-links.mjs
```

O empacotamento foi executado apenas localmente, sem publicação. As verificações conferem que os módulos/CSS novos acompanham o pacote e que não existem imports ou assets locais ausentes.

Resultados: **1.028 testes da suíte completa aprovados**; **16 testes específicos aprovados**, sem ignorados. As verificações de sintaxe/imports/CSS, integração CRIS, pacote e auditoria de links passaram. O pacote contém **430 arquivos**, com **zero referências locais ausentes**; a fixture fica fora do artefato de produção. Após os últimos ajustes de apresentação da galeria e cobertura de substituição de imagem, os 16 testes específicos foram executados novamente e passaram.

**Limitação visual real:** `chromium --version` falhou: `/usr/lib/chromium/chromium` não existe; o link aponta para `/opt/codex/browsers/chromium`, também ausente. Não houve capturas reais, validação de rolagem/viewport, teste de file picker nativo ou avaliação visual desktop/mobile. jsdom e a página de demonstração não são apresentados como substitutos dessas evidências.

**Limitação de nuvem real:** nenhum Supabase real foi utilizado para homologação. Permanecem pendentes upload/download com Auth/RLS reais e sincronização entre dispositivos. A integração funcional está implementada e os contratos/bytes foram testados em isolamento.

Entrega por PR em rascunho. Sem merge, deploy, alterações em campanhas/personagens reais ou envio ao LIVE.
