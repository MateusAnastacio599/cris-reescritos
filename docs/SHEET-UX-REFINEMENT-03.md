# SHEET-UX-REFINEMENT-03 — implementação e checkpoint

Estado inicial em 22/12/2026: investigação iniciada; implementação de UI ainda não executada. Retomada agendada para 14h20 (America/Sao_Paulo). Branch: `feature/sheet-ux-refinement-03`, baseada na main `8e271ac` (PR #64 integrado). Este checkpoint não é homologação nem entrega funcional concluída.

## Evidências das capturas e do código

- O menu global do CRIS usa `.menu-toggle` fixo em `bottom:16px`, `right:16px`, `z-index:1000` no breakpoint mobile de `cris.css`. Ele ocupa a região da app bar da ficha. O grid final do topo reserva notificações, mas não resolve esse posicionamento fixo.
- `cris.js` fecha a sidebar ao selecionar links; faltam política comum de clique fora, Escape, foco e integração com Voltar do Android. Notificações já usam dialog próprio; preservar seu funcionamento e fechamento de outros menus ao abrir.
- O menu individual de `sheet-vulcan-ui.js` alterna estado no botão; não há fechamento universal para suas ações. O atalho Vocação chama o mesmo renderer, mas ainda cria um acesso separado desnecessário.
- Condições estão em `CONDITIONS`, em `quadro/sheet-vulcan-catalog.js`, com id, nome, resumo, cumulatividade e página. A interface ainda seleciona nomes em dropdown; não oferece consulta contextual completa antes de aplicar.
- Condições/lesões/traumas ficam no payload existente de `character_sheets`, em `sheetExperience.vulcan.conditions`, `.injuries` e `.traumas`. Preservar schema desconhecido, autosave, CAS/revisões, journal e autorização especializada.

### Falsa pendência: reprodução fictícia

Executada com `sheet-test-support.mjs`, sem Supabase ou personagens reais:

1. Ficha concluída: revisão 1.
2. Abrir edição por etapas: `creation=false`, `status=complete`, `dirty=false`, porém indicador visual `sync=draft`.
3. Navegar para Revisão e concluir sem mudar conteúdo: revisão 2 e mais um evento no histórico.

Portanto, o dado de conclusão não é necessariamente apagado ao abrir. O defeito observado é a falsa indicação de rascunho e a gravação/histórico por navegação ou conclusão sem mudança. Não corrigir isso simplesmente marcando toda ficha como concluída ou descartando rascunhos efetivos.

## Fontes localizadas e lacunas

Os documentos privados continuam fora do repositório público. Referências abaixo identificam fontes; não autorizam apresentá-las todas como oficiais.

| Fonte disponível | Conferência | Consequência para implementação |
| --- | --- | --- |
| Homebrews de ORDEM II — VULCAN, v8, 09/12/2026 | A abertura declara conteúdo não oficial. Condições nas páginas 99–101; lesões alternativas 103–105; traumas alternativos 106–107. Conteúdo dessas páginas lido nesta auditoria. | É a fonte do catálogo adotado. Não rotular suas tabelas alternativas como oficiais. |
| Ordem Paranormal II — Playtest Alpha v1.1, sobreviventes | Arquivo de 66 páginas. Página 26 lida: regras simplificadas de ferimentos e traumas; busca no texto não encontrou as tabelas completas de consequências pretendidas. | Confirma uma fonte oficial disponível, mas não atende por si só a importação das tabelas completas. |
| Playtest Alpha sobreviventes anterior | Localizado por título, ainda não conferido integralmente nesta etapa. | Não presumir que contém a tabela de uma edição posterior. |
| a engenharia reversa definitiva.pdf | Localizado, não validado como oficial. | Pode servir como comparação; não usar sua tabela como oficial sem comprovação. |
| Código de ficha externa enviado como referência estética | Busca encontrou tabelas no texto enviado. Autoria e versão de regra ainda não verificadas. | Não tratar implementação de terceiro como fonte normativa. |

A busca por títulos de Ordem/playtest na Library não localizou de forma inequívoca o PDF oficial beta/agentes que contenha as tabelas citadas. Isto é uma lacuna de identificação, não prova de que o documento não exista em outra pasta ou fonte. Na retomada, continuar a busca antes de implementar tabelas oficiais.

### Diferenças já identificadas no conteúdo

O resumo atual de Dano Contínuo omite detalhes presentes na fonte adotada, incluindo proteção/RD e duração padrão; Fascinado tem outras formas de encerramento além dos sucessos de Disciplina; Escondido e Inconsciente também têm interações que o resumo não explica. A extração textual perde símbolos de dados em alguns trechos: conferir imagens das páginas antes de transcrever esses números.

As regras alternativas de lesão e de trauma do homebrew diferem declaradamente do playtest. Há recuperação/superação de lesão no homebrew e encerramento próprio de efeitos de trauma; não aplicar essas propostas a registros anteriores ou acionar ajustes de máximos automaticamente.

Se a fonte oficial completa continuar ausente, concluir apenas as partes independentes e preservar registros livres. Não inventar resultados ou publicar a tabela alternativa como oficial para preencher a lacuna.

## Organização visual proposta

1. **Topo do CRIS:** hamburger ao lado do sino; remover posição fixa sobre a app bar. Reutilizar shell/sidebar existentes, com ações contextuais da ficha agrupadas. Evitar dois menus concorrentes. Avaliar separadamente a rota Fichas do hub e a ficha aberta pelo Quadro; não presumir que os dois têm o mesmo host de cabeçalho.
2. **Ações principais:** visualizar ficha, editar personagem por etapas, evoluir e regras rápidas. **Secundárias:** aparência, máximos e gerenciamento. Remover atalho independente Vocação e encaminhar escolhas, substituições e revisão do mestre à etapa Vocação existente. Preservar a capability, reconciliação, prévia e RPCs de B3.
3. **Condições e consequências:** manter os acessos Condições/Lesões/Traumas da ficha. Apresentar cards com nome, ícone acompanhado de texto, resumo e consulta completa antes de registrar. Separar ativos de disponíveis. Ações de aplicar, remover e ajustar acúmulos devem usar a persistência atual.
4. **Fonte e duração:** metadados versionados por definição; mostrar duração, término e interações somente quando comprovados. Usar “conforme o efeito que aplicou” quando essa for a regra, sem inventar duração universal. Ícones não substituem nomes acessíveis.
5. **Lesões/traumas:** consulta e registro ficam juntos, preservando entrada livre e históricos. Novos registros podem referenciar definição/versão confirmadas sem converter registros antigos. Registrar consequência não deve aplicar penalidades ou recuperação automaticamente sem autorização própria.
6. **Edição:** separar modo de consulta de estado persistido. Abrir/percorrer etapas não cria edição real. Detectar diferença de conteúdo, desconsiderando passo, modo de tela e outras preferências de navegação; não ignorar escolhas/associações ou extensões desconhecidas. Sem alterações, sair/concluir não grava nem cria evento. Com alterações, preservar rascunho e recuperação, mantendo conclusão original até uma ação explícita pertinente.

## Entregas para retomada

- **03-A:** menus e integração de cabeçalhos, foco/rolagem/safe area, fechamento por seleção/fora/Escape/navegação e história do navegador. Voltar do Android deve fechar primeiro o menu, sem consumir indevidamente a navegação anterior ou abandonar rascunhos.
- **03-B:** edição por etapas sem falsa pendência; testes de abrir/sair, navegar/concluir sem mudança, editar/reverter, recuperação, concorrência e fichas especializadas.
- **03-C:** condições contextualizadas com conferência fonte→catálogo, acúmulos e preservação de registros desconhecidos. Não expandir efeitos automáticos.
- **03-D:** tabelas de consequências somente após confirmar documento e versão; caso contrário, registrar bloqueio e melhorar os registros livres sem afirmar que o catálogo oficial foi concluído.

## Critérios de verificação

Testes automatizados: fechamento e foco dos menus; ausência de sobreposição prevista no CSS; history/popstate simulado; notificações intactas; vocações especializadas autorizadas pela mesma estrutura; recursos/NEX/Grimório preservados; round-trip de condições/acúmulos; lesões/traumas legados intocados; navegação sem escritas; autosave e conflitos com mudanças reais.

Navegador real: desktop e mobile vertical, inclusive menor largura; menu junto ao sino e fora da app bar; clique fora, Escape, seleção, notificações, rolagem e retorno de foco. Android/PWA físico deve ser explicitamente distinguido de popstate simulado. Não declarar homologação visual se a política do ambiente continuar bloqueando o preview. Não contornar bloqueios.

## Limites deste checkpoint

Somente este plano foi acrescentado. Nenhuma UI, regra, migration, ficha real ou campanha foi modificada. Nenhum teste de implementação foi alegado como aprovado; a reprodução acima usou dados descartáveis. O PR deve permanecer em rascunho, sem merge ou publicação, para continuar na retomada.


## Retomada e resultado — 22/12/2026

Remoto conferido pelo conector GitHub: main `8e271ac8652e52ff66e5dab8f1128251c35984b6`, PR #64 integrado, PR #65 aberto em rascunho, branch `feature/sheet-ux-refinement-03` no checkpoint `56c93621546d83d4a1cbea35c6c531c451fe005d`. Working tree inicialmente limpo. `git fetch origin` falhou com certificado autoassinado; nenhuma verificação TLS foi desativada. A leitura e a atualização autorizada do PR usam o conector GitHub.

### Implementação

- O hamburger mobile ocupa um slot ao lado do sino no cabeçalho, sem posição fixa sobre a app bar. Sidebar respeita altura do cabeçalho e safe area. Hub e ficha usam o mesmo controlador de menus transitórios: seleção, clique fora, Escape, navegação e popstate fecham; Escape/Voltar devolvem foco. Abrir outro menu transfere a entrada temporária do histórico. Notificações mantêm dialog, conteúdo, funções e autorizações; sua abertura fecha menus concorrentes.
- Ações da ficha: visualizar, retomar/editar por etapas, evoluir e regras rápidas. Aparência, máximos, importação/exportação/exclusão ficam em gerenciamento. O acesso separado a Vocação foi retirado do menu; a edição de vocação encaminha à etapa 2. Consulta paranormal permanece na app bar. Títulos recebem foco ao mudar de tela.
- Edição concluída abre como salva. Snapshots dos campos impedem coleta de valores apenas por navegação. Comparação de conteúdo ignora exclusivamente a etapa e a marca local de edição, preservando escolhas, associações e extensões desconhecidas. Navegar, sair ou concluir sem mudança não cria revisão/evento/journal. Editar/reverter volta ao estado limpo. Mudanças reais seguem locais até confirmação; criação mantém rascunhos reais, e CAS, recuperação, conflito e preservação de recursos continuam existentes.
- Solicitação de vocação feita na edição por etapas fica no rascunho até **Concluir alterações**, conforme a orientação já existente na etapa. Não concede benefício antes da aprovação. Capabilities, revisão do mestre, RPCs, marcos e concessões protegidas de B3 não foram modificados.
- Condições ativas separadas do catálogo pesquisável. Cada definição tem consulta expansível, efeito, acúmulos, duração/término e interações documentadas, origem homebrew, versão e página. Novos registros guardam referência da definição e contexto. Dano contínuo exige tipo informado e soma acúmulos apenas ao mesmo tipo; registros antigos sem tipo não são convertidos. Acúmulos podem ser ajustados explicitamente; não há dano ou penalidade automáticos.
- Lesões/traumas têm consulta dos registros e formulário livre na mesma tela, incluindo edição. Campos desconhecidos e fonte dos registros anteriores são conservados. Condições com identificador anterior desconhecido também podem ser reabertas/preservadas, sem inventar definição. Nenhuma tabela alternativa de consequências foi importada como oficial.

### Fontes novamente conferidas

| Fonte | Conferência desta retomada | Limite |
| --- | --- | --- |
| Ordem Paranormal II — Alpha v1.1, sobreviventes | Página 26 lida integralmente: o próprio texto define ferimentos/traumas como simplificados. | Não contém ali as tabelas completas pretendidas. |
| Homebrews de ORDEM II — VULCAN, v8 | Páginas 99–101 de condições e 103–107 de regras opcionais/lesões/traumas lidas. | Lesões e traumas são explicitamente alternativas às regras do playtest; não são fonte oficial dessas tabelas. |
| Busca em arquivos salvos e web | Sem documento oficial beta/agentes completo identificado e conferido. Resultados de terceiros não foram adotados como regra. | Lacuna de identificação permanece; ausência de resultado não comprova inexistência. |

A leitura com imagens de página não devolveu renderizações. Os símbolos de dados do VULCAN continuam ambíguos na extração textual: os resumos com dados já existentes não foram reescritos com valores supostos. A consulta informa a ressalva para Dano Contínuo/Vulnerável. Não foi aplicado qualquer ajuste automático de máximos, recuperação ou penalidade de lesão/trauma. PDFs privados permanecem fora do Git.

### Validação e limitações

Os testes usam fichas descartáveis e bridge/localStorage/CAS simulados. Há regressões específicas para navegação/conclusão sem escrita, edição/reversão, rascunho real, preservação de metadados, condições/contexto/acúmulos, tipos de dano, edição de registros e histórico/foco/coordenação dos menus. A ficha especializada B3 também percorre todas as etapas sem gerar revisão nem alterar concessões ou recursos.

A tentativa de navegador real em `http://localhost:8765/sheet-qa.html` retornou `ERR_CONNECTION_REFUSED`. Ao adquirir a aba para verificar a falha, a política de URL do navegador negou acesso. A tentativa foi encerrada; não houve troca de rota, túnel, certificado, CDP alternativo ou contorno. **Não há homologação visual desta entrega**, nem captura nova apresentada como evidência. JSDOM/popstate não equivalem a Android/PWA/iOS físicos, teclado, safe areas reais ou Supabase autenticado.

NEX, Grimório, recursos, B3 e autorização continuam cobertos pelas regressões existentes. Nenhuma migration/SQL, dependência, campanha ou personagem real foi alterado. Sem merge, deploy ou publicação. Apenas o PR #65 deve ser atualizado e permanecer em rascunho.


Resultado final local: **992/992 testes**, `check.mjs`, `check-integration.mjs` e `git diff --check` aprovados. Pacote estático: **419 arquivos**, **1.616 referências**, nenhuma ausência; hashes e rotas aprovados. Os checks foram executados localmente, sem deploy. Detalhes em `campaign-director/docs/validation/sheet-ux-refinement-03/validation.json`.

A ancestralidade da main conferida inclui #61 (`8a459d0`), #62 (`9763144`), #63 (`e16c84a`) e #64 (`8e271ac`). Os outros PRs em rascunho encontrados na busca de abertos não pertencem a esta entrega e não foram modificados.
