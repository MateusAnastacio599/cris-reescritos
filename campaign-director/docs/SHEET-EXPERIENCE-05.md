# SHEET-EXPERIENCE-05 · uma ficha para criar, consultar e jogar

A ficha usa a experiência cinematográfica nas duas entradas existentes: **Fichas** no CRIS e **Minha ficha** no Quadro Investigativo. O VULCAN v8 já é a base da mesa. Não existe mais uma ação de vincular regras nem um caminho para editar em outra ficha.

## Como usar

- A navegação inferior reúne **Ficha**, **Habilidades**, **Equipamento** e **História**. História inclui antecedentes, relações e evolução.
- **Editar**, no cabeçalho, abre identidade/antecedentes na Ficha e os controles de edição da seção selecionada nas demais abas. Formulários usam o mesmo tema.
- Toque no número de **PV ou PD** para ajustar o valor atual. Os máximos ficam em **⋮ → Editar PV e PD máximos**.
- Em **Perícias**, escolha **A–Z** ou **Treinamento**, filtre **Treinadas** e use a busca. Treinamento ordena pelo dado real, com desempate alfabético em português. A ficha não rola dados.
- Em **⋮ → Aparência**, ajuste retrato, fundo, cor de destaque, intensidade e as cores d4/d6/d8/d10/d12 das perícias. O tema é salvo por personagem; não muda os valores mecânicos.
- As alterações válidas são salvas automaticamente depois de uma pausa de 650 ms. A bolinha discreta indica pendência/salvamento. Erros mostram ações de recuperação; campos inválidos ficam no rascunho local até serem corrigidos. Adições de itens, compras e evolução continuam com confirmação explícita da escolha.
- No quadro, a **seta de voltar** retorna à mesa. A aba e a posição de consulta são lembradas enquanto a página está aberta. O rascunho de criação retoma a etapa salva mesmo após reabrir.
- **⋮ → Baixar cópia** exporta JSON. Importar pede confirmação e, depois dela, salva automaticamente. Em conflito, baixe a cópia local e abra a versão salva para reconciliar as alterações; não há sobrescrita forçada.

## Regras e recursos disponíveis

Mantidos o criador de nove etapas, 33 vocações, catálogo de 74 poderes, 77 registros de itens, montagem de armas/proteções, proficiências, aprimoramentos, evolução e histórico. Há registros de condições, lesões, traumas, relações, antecedentes e conteúdos personalizados. A proveniência e a versão continuam no payload e em **Sobre as regras**, sem avisos de migração ocupando a consulta.

Os marcadores do perfil ficam dentro da habilidade inicial. **Análise concede dois marcadores como ação, sem custo automático de 2 PD**, conforme VULCAN; esse custo da referência estética não foi copiado. Ímpeto, Análise e Versatilidade usam os limites já definidos para o perfil/aprimoramento. Registrar uso de outro poder desconta somente o recurso e o custo explicitamente informados. Não interpreta texto para causar dano, rolar ou aplicar efeitos arbitrários.

Equipamento mostra PC, carga, estado equipado, usos e pontos de proteção. Consumir reduz um uso quando o catálogo informa explicitamente usos/ataques; um conjunto de unidades separa a unidade parcialmente usada. A carga diminui apenas quando a descrição afirma isso. Há desfazer do último consumo durante a consulta; não devolve PC. Recuperações que envolvem dados continuam sob decisão da mesa. Não foi inventada uma mecânica de Pavor a partir da imagem de referência.

Esta entrega melhora a experiência sobre o catálogo existente. Não significa que todas as interações possíveis das 179 páginas do homebrew foram automatizadas.

## Auditoria e decisões de arquitetura

| Parte existente | Decisão |
| --- | --- |
| `character_sheets`, payload JSON, identidade/campanha, revisão e CAS de `sheet-store.js` / bridge | Reutilizados. Sem tabela, RPC ou migration nova; permissões existentes permanecem na camada de persistência. |
| `sheet-experience.js`, `cris.js` e entrada do quadro | Mesmo componente público nas duas rotas. O drawer perdeu cabeçalho externo/X duplicados; usa o cabeçalho compacto da ficha. |
| `sheet-vulcan-ui.js` e `sheet-vulcan.js` | Um controlador de tela, com criação/edição/consulta e o motor existente. Sem segundo renderer ou segundo modelo de ficha. |
| `sheet-legacy.js` e `board-sheet.js` | Helpers antigos permanecem para compatibilidade/testes e callers históricos. A UI ativa não monta o editor legado nem oferece troca de sistema. |
| Leitura de fichas anteriores | `sheet-unified.js` adiciona os metadados da base em memória. Abrir uma ficha não grava nem migra a nuvem. A próxima edição usa o mesmo CAS. |
| Valores anteriores | Atributos, perícias/aptidões, PV/PD, nível, NEX, inventário, retrato, ocupação e campos desconhecidos são preservados. Dados d20 anteriores continuam legíveis/editáveis sem serem recalculados; novos personagens seguem d4–d12. |
| Habilidades anteriores | Correspondência por ID/nome para a descrição VULCAN. Texto anterior, perfil e ID de vocação ficam arquivados em `sheetExperience.compatibility`. Habilidades pessoais e IDs são mantidos. Vocação desconhecida não recebe poder adivinhado nem dinheiro novo. |
| Salvamento | `sheet-autosave.js`: uma requisição por vez, revisão capturada, coalescimento de digitação, snapshot mais recente mantido durante requisição lenta. Resposta antiga nunca substitui o estado local. |
| Falha, conflito e troca de conta | Journal existente por usuário/campanha, retomada de conexão, conflito suspende a fila, guardas antes/depois da gravação. Versão futura é recusada. Nenhum retry transforma conflito em sobrescrita. |
| Retrato | Decoder existente extraído para `sheet-media.js`, compartilhado com compatibilidade. PNG/JPEG/WebP até 8 MB, limite de pixels, WebP limitado a 720 px e transparência preservada. Hero contém pintura; recursos ficam fora do recorte e sobre fundo opaco. |
| Apresentação | `sheet-experience-05.css` é escopado à ficha; cabeçalho de 50 px e navegação de 57 px medidos no ensaio de 320 px. Sem novas dependências. |
| Distribuições | Fonte, `integration-main` e `dist/cris` sincronizados. Cadeia da ficha usa `v=505`. |

A fila não é sincronização colaborativa em tempo real. Outro dispositivo é protegido pela revisão CAS, com recuperação explícita; não foi acrescentado polling ou Realtime paralelo ao mecanismo existente. Fechar aba/navegador com pendência depende da recuperação local, pois não há garantia de completar uma requisição durante encerramento do navegador.

## Validação

**858 testes automatizados aprovados** na suíte completa. Os testes da antiga interface de vinculação/salvamento manual foram substituídos pelos contratos da experiência unificada; os testes do motor e de persistência foram mantidos. Incluídos 36 testes novos de fila, conta/campanha, conflito, falha de rede, validação, adoção sem recálculo, d20 anterior, ordenação, cores, consumo, marcadores, custos explícitos, criação e retomada.

Uma primeira execução paralela apresentou falha transitória no teste preexistente `session-reliability` (estado encerrando/encerrado). Ele passou isolado junto dos novos testes e a suíte completa seguinte passou 857/857; após a cobertura adicional do seletor d20, a suíte final passou 858/858. Nenhuma alteração foi feita no transporte para mascarar o resultado.

No **Chrome real**, com servidor/autenticação simulados e a UI/repositório CAS reais, foram exercitados PV/PD com reabertura, filtros e cores, importação de PNG, compra/consumo de incenso, conflito e recuperação, formulário de antecedentes pela rota Fichas, criação em rascunho e fechar/reabrir pelo quadro. Duas notas do quadro permaneceram visíveis. Nenhuma campanha ou conta de produção foi usada.

As larguras do iframe foram 320, 390 e 1200 px; a área útil desconta 15 px de scrollbar. Não houve overflow horizontal nas medições. A cor d6 personalizada foi confirmada no estilo computado do SVG; isso revelou e corrigiu uma regra antiga que forçava verde em todas as perícias treinadas. A validação do quadro também revelou e corrigiu o salvamento da etapa anterior à navegação.

**Não homologado em aparelho físico:** Android/PWA, teclado móvel, iOS/Safari e safe areas. O fluxo completo das nove etapas está coberto por automação JSDOM; no navegador foram exercitados rascunho, perfil, retomada e edição. Autenticação/RLS e conexão entre dispositivos contra Supabase real não foram exercitadas nesta entrega.

### Evidências

[Registro da validação](validation/sheet-experience-05/browser-validation.json).

| Antes (PR #53) | Depois |
| --- | --- |
| [Consulta mobile anterior](validation/sheet-cinematic-04/cris-cinematic-mobile-390.jpg) | [Consulta e navegação mobile](validation/sheet-experience-05/mobile-390.jpg) |
| [Editor de aparência anterior](validation/sheet-cinematic-04/cris-cinematic-appearance.jpg) | [Cores dos dados e prévia](validation/sheet-experience-05/appearance.jpg) |
| [Desktop anterior](validation/sheet-cinematic-04/cris-cinematic-amber-desktop-final.jpg) | [Desktop com perícias ordenadas/coloridas](validation/sheet-experience-05/desktop.jpg) |

Outras capturas: [equipamento em 320 px](validation/sheet-experience-05/equipment-320.jpg), [editor na rota CRIS](validation/sheet-experience-05/editor-hub.jpg), [conflito](validation/sheet-experience-05/conflict.jpg), [retomada no quadro](validation/sheet-experience-05/board-resume.jpg).

Os retratos das capturas são geométricos e fictícios. Arte privada, credenciais e os arquivos de servidor simulado não integram o artefato publicado. O PR deve permanecer em rascunho até revisão, sem merge, deploy ou execução de migrations.
