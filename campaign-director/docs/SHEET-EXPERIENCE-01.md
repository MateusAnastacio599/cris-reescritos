# SHEET-EXPERIENCE-01 · auditoria e decisões

## Auditoria anterior à implementação

Base: main após PR #49 (`29f056d`). Nenhuma consulta a personagens reais nem alteração em produção.

- `backend/hub-integration.sql`: `character_sheets` usa **user_id como chave primária**, campaign_id, payload JSONB, revision e updated_at. Portanto há uma ficha por conta, não múltiplas fichas por campanha. Não mudar essa cardinalidade nesta entrega.
- RLS: proprietário membro pode inserir/editar/excluir sua ficha; operador autorizado pode ler fichas da campanha, sem permissão de editar as dos jogadores. `UPDATE` limitado a payload/revision. Preservar esse contrato, sem nova tabela/migration.
- `integration-bridge.js`: consultas Supabase, fila de saves e compare-and-swap em revision. Risco encontrado: revisão global mutável pelo último load e contexto de campanha não capturado no enfileiramento. O novo editor deve levar sua própria revisão e contexto; conflito nunca vira upsert/force-save.
- `cris.js`, `index.html#fichas`: wizard de sete etapas e ficha com import/export/retrato, salvamento local e cloud; normalizador legado descarta campos desconhecidos. Substituir o controlador de ficha dessa rota pelo mesmo componente utilizado no quadro; preservar rotas/login/personagens e nunca reaplicar o normalizador destrutivo ao payload novo.
- `sheet-model.js`: contrato de atributos, recursos, habilidades e itens já usado pelo quadro. Mantê-lo; extensões em `payload.sheetExperience` com snapshot versionado de regras e apresentação separados. Campos desconhecidos devem sobreviver a carregar/editar/salvar.
- `quadro/board-sheet.js`: drawer Minha ficha, editor de inventário/habilidades, retrato e recursos; `board-session.js` abre o drawer sem alterar snapshot do quadro. Reutilizar essa entrada para o mesmo componente compartilhado, sem mexer no estado/renderização/transporte do quadro.
- Não há assinatura realtime da ficha nem histórico de versões do payload no servidor. Revisão é controle de concorrência, não auditoria histórica. Histórico de evolução será explícito no payload, editável pelo proprietário como o restante da ficha; não é log antifraude.

## Fontes lidas integralmente

Leitura de todos os parágrafos, inclusive tabelas e trechos antigos ao final:

- **ORDEM PARANORMAL II - TEORIAS E HOMEBREW'S(1).docx**: 209 parágrafos; SHA-256 `587fd439059b2b9c8b0d902dedeefdfc6425d3de77c51764f4aacb57c49980c0`.
- **Le ordem 2.docx**: 1.767 parágrafos; SHA-256 `096812d89c98a66cae35d40918e00b6e5cb7035f2c1aa6b848402cdfa4503d5c`. Contém APRIMORADO seguido da versão antiga “Le ordem 2” e notas posteriores. Não misturar as versões como um conjunto oficial.
- Duas referências visuais inspecionadas: retrato destacado, tipografia expressiva, contraste alto, PV/PD e dados próximos da identidade. Usar componentes responsivos e rolagem vertical; não embutir as imagens privadas no GitHub nem comprimir toda a ficha em um 9:16 fixo.

| Regra | Teorias e homebrews | Le aprimorado | Le antigo, no mesmo arquivo |
| --- | --- | --- | --- |
| Atributos iniciais | d6 +1 passo, reduzir a d4 dá outro; máximo d8 | d6 +2 passos | d6 +2 passos |
| Aumentos | 2/5/8 no texto inicial; **2/5/8/10** na tabela e seção específica | 4/8 | 4/8 |
| Patamares | 1/3/6/9 | 1/2/5/8 | sem mesma tabela de patamares |
| Habilidades/treinamento | 3/6/9; texto ainda propõe melhoria por patamar | 3/5/7/9, adquirir ou melhorar | 3/5/7/9 |
| Perícias iniciais | pontos iguais à Mente; +2 por nível, ambíguo no primeiro | Mente +2 por nível, incluindo primeiro | metade da Mente; +4 nos níveis pares |
| PV/PD | Físico/Emoção +6 distribuíveis por nível | Forte 4/2, Equilibrado 3/3, Resoluto 2/4 | distribuições iguais; exemplo explícito de nível 2 |
| NEX | proposta independente altamente especulativa | +2 PV/PD por dezena e alterações | repete ganhos de nível/perícias, limite até d20 |
| Habilidades | melhorias especulativas | diferenças de custo/efeito e homebrews | versões anteriores incompatíveis de Analista/Vigilante |

Nenhum documento constitui fonte oficial verificada, mesmo quando chama algo de “oficial”. Classificação: relato do documento sem verificação primária, reconstrução especulativa ou homebrew. Nenhum conteúdo inicial marcado confirmado. NEX será registrado sem automatizar ganhos conflitantes. Catálogo inicial curado e parafraseado, com os custos e efeitos concretos da proposta escolhida; demais habilidades/vocações entram como conteúdo personalizado, sem efeitos passivos invisíveis.

## Arquitetura e sequência

Esta entrega prioriza um ciclo completo: criação guiada → salvar rascunho → concluir → consultar no celular → editar → evoluir um nível com prévia e histórico. Componente compartilhado na rota #fichas e no drawer existente do quadro; serviço testável de persistência sobre a mesma tabela e bridge. Regras puras, snapshots por ficha, configuração opcional e identificada como homebrew. Nenhum ruleset selecionado automaticamente para fichas antigas; valores existentes são mantidos.

Escopo posterior separado: múltiplos personagens por conta (exigiria rever PK/RLS), catálogo completo/admin de campanha, automação de NEX/rituais/combate/economia e exportação ilustrada. Esta primeira entrega não cria menus ou tabelas para essas expansões.

## Entrega implementada

### Contrato e componentes

- `quadro/sheet-rules.js`: comandos puros de criação, limites/orçamentos, recursos, classificação de origem, snapshots de propostas, configuração e evolução. O catálogo inicial é intencionalmente pequeno; habilidade, vocação, equipamento, história e notas aceitam conteúdo próprio. Mantém o catálogo de perícias/aptidões já existente no CRIS. Sugestões são aditivas/idempotentes e não apagam textos personalizados.
- `quadro/sheet-store.js`: adaptador da tabela existente, CAS por **user_id + campaign_id + revisão do editor**, validação de contexto antes/depois da rede, tratamento de colisão do primeiro insert e exclusão também condicionada à revisão. Não troca a campanha de uma ficha existente. Sessões de edição não compartilham uma revisão global mutável.
- `quadro/sheet-experience.js/.css`: um único componente, montado em `#fichas` e pelo drawer nativo do quadro. Conceito/regras → perfil → vocação → atributos → perícias → PV/PD → habilidades → equipamentos → revisão. Consulta vertical com retrato, recursos, atributos, busca, seções recolhíveis, personalização e histórico. Não é imagem fixa, e não força todo o conteúdo a caber em 9:16.
- `integration-bridge.js`: mantém métodos legados e acrescenta o contrato com envelope da revisão. O componente usa o novo contrato; os fluxos de board, áudio e Cinematics continuam existentes.
- `cris.js/index.html`: controlador/markup antigo da ficha substituído na mesma rota. Login, perfis estáticos dos jogadores, demais seções e dados reais não foram alterados. As três distribuições de runtime receberam as mesmas alterações e os imports afetados mudaram de versão para evitar misturar bridges em cache.

### Payload compatível

Campos anteriores (`name`, `player`, `type`, `profile`, `occupation`, `level`, `nex`, `portrait`, `attributes`, `resources`, `skills`, `aptidoes`, `abilities`, `inventory`, história e notas) permanecem no lugar. Campos desconhecidos também são preservados. IDs auxiliares estáveis são atribuídos a habilidades antigas sem ID para permitir melhorias, preservando seus textos e propriedades.

`sheetExperience` contém `version`, `status`, `step`, marcador de criação, `rules` (snapshot completo com ID/versão/origem), `initialMind`, `resourcePlan`, `vocationId`, `theme` e `progression`. A aparência não altera dados mecânicos. A mente inicial é registrada para não gerar pontos de perícia retroativos quando o atributo muda em outro nível.

Os dois presets iniciais são reconstrução **Le aprimorado** e adaptação **Teorias**; há também criação livre homebrew. O preset Teorias assume a tabela 2/5/8/**10**, explicita os limites adaptados de perícia e oferece três distribuições de seis pontos. Não implementa silenciosamente a versão antiga do segundo documento, treinamentos extras ambíguos de patamar, passivas de habilidades ou progressão de NEX. Informações adicionais podem ser anotadas como conteúdo personalizado. Mudanças de configuração criam nova versão homebrew e evento; não reescrevem recursos/histórico anteriores.

A distribuição de recursos do preset Le é mantida nos níveis seguintes. Para permitir trocas por nível, configure isso explicitamente em uma nova versão homebrew. Propostas com distribuição flexível usam a escolha registrada na evolução. Personagens antigos não têm recursos recalculados ao vincular um preset. Evoluir aumenta os máximos e os atuais apenas pelo ganho, mantendo o déficit de ferimentos.

Categorias aceitas: relato não verificado, reconstrução especulativa, homebrew e confirmado com fonte primária/data registradas. **Nenhum conteúdo dos documentos foi promovido a confirmado.** O editor de configuração sempre produz homebrew; metadados de fonte não equivalem a certificação ou fiscalização de regras pelo servidor.

### Rascunho, sincronização e conflitos

Digitar guarda um rascunho local por **conta + campanha + sessão de edição**. Duas abas não escrevem por cima do mesmo rascunho. “Salvar rascunho” envia o payload à nuvem com a revisão de origem; “Concluir ficha” valida a construção antes de confirmar. O registro continua sendo uma ficha por conta, conforme a PK atual.

Reabrir oferece retomar o rascunho ou usar a nuvem. Se a revisão mudou, retomar não rebaseia a revisão em silêncio: o save será recusado, mantendo as escolhas para exportar/reconciliar. Não há force-save ou merge automático. Falta de rede/quota não é apresentada como sucesso; exportação JSON continua disponível. Chaves antigas do navegador não são apagadas: uma ficha antiga só entra pela ação explícita de revisão/importação, com aviso sobre o dono quando não há escopo de conta. Importação JSON também só substitui a nuvem depois de revisão e salvamento explícitos.

Retratos usam a imagem escolhida pelo jogador; PNG/JPEG/WebP até 8 MB/24 MP geram uma cópia WebP de visualização de até 720 px no payload protegido pela mesma RLS. Nenhuma arte de referência privada ou original dos documentos foi adicionada ao código-fonte. O retrato genérico de QA é apenas um pictograma feito para teste.

Exportação JSON e exclusão continuam disponíveis. Ao apagar, o usuário recebe confirmação, uma cópia local verificada antes da operação e download JSON; o delete verifica a revisão do editor. A cópia local permanece após limpar o rascunho ativo, e pode ser retomada explicitamente se a nuvem estiver vazia. O backup é uma recuperação manual via importação, não uma lixeira no servidor. Nenhuma exclusão de ficha real foi executada nesta entrega.

## Guia curto

1. Entre no CRIS e abra **Fichas**, ou **Minha ficha** no menu do quadro.
2. Escolha com a mesa uma proposta identificada como não oficial. Preencha as etapas, acompanhe os orçamentos e use **Salvar rascunho** quando quiser interromper.
3. Na revisão, resolva pendências e conclua. Consulte PV/PD, atributos, perícias, habilidades e inventário na ficha vertical. **Editar ficha** permite ajustes posteriores.
4. Em **Regras e personalização**, escolha cor, enquadramento do retrato e primeira seção; salve as alterações. Configurações de regras criam versões homebrew; não migram números anteriores automaticamente.
5. Use **Evoluir personagem** com a ficha salva. Revise as escolhas e os ganhos, confirme e consulte o histórico. Evoluções são sequenciais até o nível 10; fichas antigas podem começar no nível em que já estavam, sem história inventada.
6. Se houver conflito, exporte as escolhas, recarregue a nuvem e reconcilie. O sistema não sobrescreve outro dispositivo em silêncio.

## Validação

Resultado final: **794 testes aprovados**, verificação estática aprovada e pacote público validado sem referências ausentes. A geração e auditoria do artefato foram locais, sem publicação.

Testes automatizados cobrem propostas divergentes, limites e alocação, PV/PD, evolução e snapshots, orçamento de perícia sem ganho retroativo, configuração versionada, melhorias em habilidades legadas, textos personalizados preservados, criação/reabertura, conflito, falta de rede/quota, rascunhos independentes, troca de conta/campanha durante rede, exclusão concorrente, versão futura, JSON malformado e retratos inválidos. A suíte anterior verifica os contratos existentes do quadro, LiveWire, Cinematics e áudio.

**Navegador real:** Chrome, produção do componente em viewport de 390 e 320 px, sem overflow horizontal; rota real `#fichas` do CRIS com identidade fictícia e menu/drawer do motor real do quadro com snapshot fictício. Criamos a ficha, reabrimos rascunho salvo, importamos o retrato pelo seletor, alteramos cor/ordem, evoluímos de 1 para 2 e recusamos uma edição concorrente. Após fechar o drawer, os dois itens do quadro permaneceram. A persistência usa o adaptador real `SheetRepository` com servidor Supabase simulado em armazenamento isolado; não foi usado backend de campanhas reais.

[Amostra estruturada da validação](evidence/sheet-experience-01/browser-validation.json).

![Ficha mobile em 390 px](evidence/sheet-experience-01/mobile-390.jpg)
![Ficha em 320 px](evidence/sheet-experience-01/mobile-320.jpg)
![Rota original do CRIS em 320 px](evidence/sheet-experience-01/cris-route-320.jpg)
![Drawer nativo do quadro](evidence/sheet-experience-01/board-drawer.jpg)
![Proteção contra edição concorrente](evidence/sheet-experience-01/concurrent-edit.jpg)

**Limites de homologação:** Supabase autenticado/RLS em ambiente de teste, dispositivos Android/PWA físicos, teclado virtual e cotas reais de armazenamento ainda precisam ser homologados. Não há assinatura realtime: a recarga é explícita e a revisão detecta concorrência. Os históricos no payload são registros do jogador, não logs imutáveis de auditoria. Catálogo completo/admin por campanha, NEX automatizado, múltiplas fichas por conta e exportação ilustrada ficam para entregas posteriores. Esta entrega funciona sem esses itens.

Para reproduzir com dados fictícios:

```sh
npm --prefix campaign-director test
npm --prefix campaign-director run check
node campaign-director/tests/fixtures/sheet-experience-demo.mjs /diretorio-novo/qa
```

Abra `sheet-qa.html` no preview local. A fixture oferece a rota integrada e o quadro nativo, com adaptadores fictícios. **Não publicar a cópia de QA.** O empacotamento do PR #49 continua excluindo testes, documentos, fixtures e backend do Pages. Nenhuma migration, merge, publicação ou alteração de campanhas reais foi executada.

## Hotfix de preview para navegador HTTP local

A prévia de QA aberta em HTTP LAN apresentou `crypto.randomUUID is not a function`, impedindo a construção do `SheetDraftJournal`. `Crypto.randomUUID()` requer contexto seguro; em acesso por IP da rede local sem HTTPS, pode estar indisponível. A correção substitui chamadas diretas por `makeSheetId`: prefere `randomUUID` quando presente e, de outra forma, usa somente `crypto.getRandomValues` para montar um UUID v4 com bits de versão/variante corretos. Não usa `Math.random` ou geradores previsíveis.

Cobertura nova verifica formato, unicidade, indisponibilidade de entropia segura e as três distribuições do runtime. QA precisa ser reextraído de um artefato produzido após esta correção; ZIPs antigos continuam com o erro. Abrir no `http://127.0.0.1:8000/sheet-qa.html` evita dependências de contexto da rede local quando feito no mesmo computador. A homologação de Android/PWA e Supabase autenticado continua pendente. Sem merge ou deploy nesta alteração.
