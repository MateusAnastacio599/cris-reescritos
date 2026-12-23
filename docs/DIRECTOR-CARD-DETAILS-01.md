# Cards: espaçamento, interpretação e ícones

Base: main `99f2cd6ef23b9ba48668066a214d7584f8eaea81`, com #72 integrado. Branch `feature/director-card-details-01`. Nenhuma campanha real foi modificada.

## Entrega

- Corrigida a regra das colunas que zerava as margens de todos os cards. Cards consecutivos na leitura passam a ter separação de 12 px, inclusive em colunas e contêineres aninhados. Galerias continuam usando seu próprio gap.
- Chevron vetorial discreto, consistente em edição e leitura; gira conforme a expansão e respeita movimento reduzido.
- NPC: a descrição existente é apresentada como **Aparência** na edição. Novo campo opcional **Como interpretar**, sempre em itálico na leitura e na edição. Ambos editáveis diretamente e pelo menu. Nenhuma descrição antiga é dividida, movida ou inferida automaticamente.
- Ponto de interesse: seletor pesquisável com **22 ícones Lucide**, nomes/termos em português, indicação da escolha e retorno ao padrão. Funciona pelo botão compacto no lugar do retrato vazio ou por `⋯ → Ícone do ponto de interesse`. Aceita teclado, busca com acentos e desfazer/refazer. Pontos com imagens conservam sua mídia.
- Expandir um card, escolher ícone e marcar descoberta continuam ações independentes; nenhum cue é executado automaticamente.

O subconjunto Lucide está incorporado no runtime, sem CDN, requests externos ou SVG fornecido pelo usuário. A origem é fixada no commit `92e9f3192b35c5ef10375626234e68bf29afde52` do repositório oficial. As licenças ISC/Feather MIT completas acompanham o pacote em `campaign-director/dist/licenses/lucide.json`. Não é uma instalação de todo o catálogo Lucide: o seletor oferece os 22 ícones listados no arquivo.

## Persistência e compatibilidade

`description` continua intacto. `portrayal` em personagens e `icon` em pontos de interesse são campos opcionais, criados mediante edição explícita. Documentos antigos sem esses campos mantêm seus formatos anteriores. Ícones desconhecidos são preservados no documento e usam um símbolo padrão na renderização, sem interpolar HTML externo.

Workspaces com os novos metadados usam schema 6 para impedir que clientes anteriores os interpretem como texto desconhecido e sobrescrevam o documento. Schemas 3/4/5 continuam aceitos; não há migration SQL. O cálculo de capacidade é monotônico, inclusive quando um grupo schema 5 aparece depois de um card schema 6. Backup/importação e a sincronização existente continuam utilizando a estrutura validada.

O cache é atualizado em 52 módulos dependentes e na entrada/CSS. Mudanças em módulos Cinematics são somente URLs de importação. O histórico corrigido no #72 permanece; a busca de ícones conserva seu histórico nativo sem desfazer o roteiro.

## Verificação

Sete novos testes cobrem descrições legadas, edição aninhada de aparência/interpretação, desfazer/refazer, escolha/busca/reset de ícones, separação entre ícone e descoberta, segurança do SVG, chevrons, regras de espaçamento, schema/backup e inclusão da licença no pacote.

Conjunto local: **107 testes aprovados**, incluindo regressões do editor, cards, histórico, mídias/backup da fixture Café des Lilas e grafo de cache. Validação global e pacote executados pelo workflow do PR em checkout completo; resultados registrados no próprio PR.

```sh
node --test campaign-director/tests/editor*.test.js campaign-director/tests/director-card-details.test.js campaign-director/tests/rich-scene-blocks.test.js campaign-director/tests/director-document-polish.test.js campaign-director/tests/rich-scene-release.test.js
```

A fixture Café des Lilas contém aparências e orientações separadas para os NPCs e exemplos de ícones nos pontos de interesse. Usa o armazenamento isolado existente; não entra em campanhas reais.

## Limitações visuais

O Chromium local segue sem `/usr/lib/chromium/chromium`. Também foi tentado o navegador de revisão na fixture servida localmente: ele retornou `ERR_CONNECTION_REFUSED`; a inspeção da página de erro foi recusada pela política do navegador. Não foi tentado contornar o bloqueio ou publicar a fixture para acessá-la por outra rota.

Portanto, **não há capturas novas nem homologação visual real**. O teste de espaçamento verifica a cascata CSS computada em jsdom, sem alegar prova de geometria/layout em Chrome, mobile ou toque. A conferência visual deve incluir dois NPCs consecutivos em uma coluna, pontos de interesse, um card aberto e outro fechado, alternância edição/leitura e tela estreita.

Entrega em PR próprio em rascunho. Sem merge, deploy, alterações de autorização, LIVE ou dados de produção.
