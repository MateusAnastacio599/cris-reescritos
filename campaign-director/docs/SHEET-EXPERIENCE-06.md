# SHEET-EXPERIENCE-06 · criação e consulta com a mesma estética

Refinamento da ficha integrada no PR #54. A apresentação agora se estende ao criador, catálogo, evolução, revisão e demais formulários, com hierarquia de ações e tipografia coerentes. O contrato de persistência, o catálogo de regras e o motor de evolução permanecem os existentes.

## Para jogar

- O nome usa **branco quente**. A cor escolhida continua nas faixas, dados e detalhes; o fundo padrão é mais escuro e menos saturado.
- Os botões inferiores perderam o bloco preenchido; a aba atual tem um indicador fino e o ícone destacado.
- Em **Equipamento → Adicionar**, há cartões com categoria, custo e carga. Busque por nome ou efeito e combine com o filtro de categoria. A contagem é o número real de itens encontrados. Abrir o menu não perde a busca.
- Montar arma, proteção e item personalizado aparecem no início do catálogo, em atalhos com ícone e descrição. As demais ações usam espaçamento e hierarquia compartilhados; nenhum builder foi substituído.
- **Evoluir personagem** reúne recursos/atributos, aprendizado e, quando aplicável, habilidade/aprimoramento. Revisar não grava a evolução. A confirmação continua explícita e preserva os ferimentos.
- **Regras rápidas** organiza os oito tópicos existentes por situações de jogo, em cartões com pergunta, explicações curtas, busca sem distinção de acentos e páginas da referência. PC e NR são apresentados por extenso. A fórmula de perícias está explícita: `Mente + (2 × nível)`, com exemplo e limites por nível.
- O menu principal deixa Aparência, Evoluir, PV/PD e Regras rápidas em destaque. Cópia, importação e exclusão continuam em **Gerenciar ficha**, recolhido. A página isolada “Sobre as regras” saiu do menu; autoria, versão e ajustes continuam no final do guia, em **Base de regras e acordos da mesa**.

## Criação guiada

O fluxo continua com nove etapas e os mesmos validadores: identidade, perfil, vocação/antecedentes, atributos, perícias, Vida/Determinação, habilidades, equipamento e revisão.

Cada etapa agora tem uma orientação curta, progresso legível, indicação do próximo passo e ações fixadas na parte inferior. A navegação normal da ficha não compete com os passos durante a criação. **Consultar rascunho** abre a ficha e mostra **Retomar criação**, que devolve à etapa salva sem reiniciar as escolhas.

A criação aparece para personagens novos e rascunhos existentes. Fichas concluídas não são colocadas novamente em modo de criação, pois isso poderia recalcular valores antigos. A edição e a evolução continuam pelos controles próprios. Mudar de tela de edição/revisão volta ao topo; trocar entre as abas de consulta mantém a memória de posição existente.

## O fundo da referência

O ZIP fornecido como referência continha o retrato e o selo do site, sem o arquivo da paisagem de fundo. Essa paisagem não havia sido incorporada ao CRIS: o fundo anterior era um gradiente. Não há restauração fictícia da arte original neste PR.

O gradiente padrão foi escurecido e sua cor ficou mais contida. A imagem escolhida em **Aparência → Imagem de fundo** continua no payload do personagem e agora é pintada em uma camada explícita, abaixo do token e dos textos. Isso corrige a composição anterior com índice negativo, que tornava o fundo pouco visível. O escurecimento continua ajustável. Nenhuma arte privada foi adicionada ao repositório.

## Implementação e limites

- `sheet-experience-06.css` define a tipografia e os componentes visuais compartilhados. Regras escopadas à ficha; sem alteração do quadro, Audio Engine ou renderer de Cinematics.
- `sheet-guide.js` contém orientações e resumos de leitura. Não calcula ganhos, aplica consequências ou substitui o catálogo VULCAN. Os tópicos correspondem a `RULE_REFERENCE`, inclusive ressalvas sobre Professor, partes incompletas e acordos de mesa.
- `sheet-vulcan-ui.js` mantém o mesmo controlador, handlers e autosave/CAS. Os filtros do catálogo vivem só na UI e não geram gravações. Botões de formulário são agrupados preservando seus handlers e o submit nativo.
- Cinzel nos títulos e Barlow nos textos/controles são servidas localmente, com `font-display: swap`, sem requisições a provedores de fontes. Três arquivos, 337.884 bytes no total (aproximadamente 330 KiB), além das licenças SIL OFL. Origem e licenças em `quadro/fonts`; uma cópia HTML das licenças acompanha o pacote público, que não inclui `.txt`.
- Fonte, `integration-main` e `dist/cris` sincronizados; entrada e UI usam `v=506`. Sem dependência nova, tabela, migration, mudança de payload ou recalculo de personagens existentes.

## Validação

**863 testes automatizados aprovados.** Cinco testes novos verificam busca combinada e preservada após menu sem gravação, correspondência/busca dos resumos de regras, retomada do criador sem reset, evolução somente após confirmação e organização progressiva dos controles. Os 858 testes anteriores continuam aprovados.

No **Chrome real**, com UI e SheetRepository/CAS reais e servidor/autenticação simulados:

- Criação completa nas nove etapas a 320 px: Helena, Executor/Cientista, Físico d8, Mente/Emoção d6, quatro perícias d8, antecedentes, PV 11/PD 9 e incenso. Após concluir e reabrir, manteve carga 1/8 e 4 PC.
- Consulta de rascunho e retomada na etapa Perfil sem perder identidade ou progresso.
- Catálogo filtrado por categoria e nome; cartões e ações conferidos em mobile e desktop.
- Evolução de Elias: nível 1 → 2, Mente d6 → d8 e Disciplina d4 → d6. PV 8/11 → 11/14: os três pontos de ferimento foram preservados; confirmação separada da revisão.
- Imagem PNG fictícia importada pelo seletor real como fundo, decodificada e visível em camada 0 com opacidade 0,48. Nome computado em `rgb(243, 238, 229)`. Cinzel e Barlow carregadas.
- Sem overflow horizontal no criador e nas regras em largura útil de 305 px (iframe de 320 px com scrollbar) e no desktop de 1.348 px.

Android/PWA, iOS, teclado/safe areas físicos e Supabase de produção **não foram homologados**. Os arquivos de servidor simulado e as artes da campanha não integram a entrega. Sem merge, publicação ou migrations automáticas.

[Registro detalhado](validation/sheet-experience-06/browser-validation.json).

| Tela | Captura |
| --- | --- |
| Catálogo e filtros | [Desktop](validation/sheet-experience-06/catalog-desktop.jpg) · [Busca por incenso](validation/sheet-experience-06/catalog-search.jpg) |
| Guia de regras | [Desktop](validation/sheet-experience-06/rules-desktop.jpg) |
| Criação guiada | [Perfil em 320 px](validation/sheet-experience-06/creation-320.jpg) |
| Formulário de evolução | [Desktop](validation/sheet-experience-06/evolution-desktop.jpg) |
| Prova de fundo importado | [Imagem geométrica fictícia](validation/sheet-experience-06/background-proof.jpg) |

Comparação anterior: [consulta e aparência no PR #54](SHEET-EXPERIENCE-05.md). As capturas novas usam personagens fictícios, sem retratos ou histórias privados da campanha.
