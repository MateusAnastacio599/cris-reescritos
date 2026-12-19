# OP2 — Auditoria, plano incremental e início da progressão paranormal

Primeira entrega da especificação **Reescritos v0.1**, com o ajuste final de Descarnar: **23 PA original, custo especial de 4 PD e 30 pontos de dano**. São regras próprias da mesa, não regras oficiais de Ordem 2.

Esta entrega conclui a auditoria e começa a Etapa 2. Reutiliza a ficha única existente. A conjuração por ações, Forçar, Descontrole e as habilidades exclusivas ficam para as etapas seguintes; não há botões de execução sem motor correspondente.

## Auditoria anterior à implementação

Referência: `main` após PR #56, commit `120dd9d`. Foram lidos modelo, normalização, regras, catálogo, criação, edição guiada, evolução, consumo de itens, recursos, armazenamento, autosave e entradas do CRIS/Quadro. A distribuição de recursos existente é **livre a cada nível, seis pontos entre PV e PD**, inclusive no nível inicial. Forte 4/2, Equilibrado 3/3 e Resoluto 2/4 são sugestões; não se tornaram escolhas fixas nesta entrega.

| Área | Estado encontrado | Decisão |
| --- | --- | --- |
| Ficha / construtor | `sheet-experience.js` monta o mesmo `mountVulcanSheet` na rota Fichas e no drawer do quadro; nove etapas, edição guiada, aparências e evolução | Reutilizar o controlador e suas quatro abas. Progressão paranormal dentro de Habilidades e do menu da ficha |
| Contrato | `sheet-model.js`: atributos, recursos, nível, NEX, habilidades, inventário e campos narrativos; extensões em `sheetExperience` | Namespace opcional `sheetExperience.paranormal`, sem tabela nova |
| Regras atuais | `sheet-vulcan.js`: cálculos puros, validação, escolha por nível, vocações, treinamento e histórico | Somar parcela paranormal ao cálculo existente; preservar os cálculos de nível e passivos |
| NEX | Número independente do nível; sem ganhos automáticos no fluxo ativo | Ganhos +2/+2 por dezena, com ativação explícita em fichas anteriores |
| Persistência | `SheetRepository`, `SheetAutosave`, `SheetDraftJournal`; CAS por revisão; journal por conta/campanha | Mesmos serviços e limite de payload; prévia antes de aplicar mudanças |
| Compatibilidade | `unifiedSheet` conserva números, equipamentos, retratos, habilidades e extensões; não salva apenas por abrir | Não ativar progressão paranormal nem recalcular fichas antigas na leitura |
| Testes de perfil | Análise e Ímpeto têm contadores; Prontidão e efeitos estão descritos no catálogo | Adaptar o resolver comum nas próximas etapas; não inferir bônus a partir de texto |
| Rolagens | `roll()` existente gera os dados básicos e informa total/maior/menor; não está exposto como rolagem na ficha atual. Dados genéricos no quadro não resolvem testes OP2 | Reutilizar/estender o resolver da ficha, sem introduzir outro motor no quadro |
| Pavor / Trauma | Referências textuais, condições e registros narrativos; não foi encontrado um pipeline completo que aplique Pavor, falhas críticas e testes de Trauma | A integração exigirá um adaptador compartilhado e homologação. Não declarar que já existe nem implementar uma cópia paralela |
| Interlúdios | Guia de consulta e efeitos textuais; sem automação geral de descanso luxuoso ou recuperação de fim de combate | Não criar recuperação total ou números novos. Homologar descanso pela regra adotada antes da automação |
| Resistência Elemental | Não encontrada como poder automatizado; a especialidade de Ocultista menciona resistências, mas não fornece um sistema numérico geral | Manter a especialidade existente. Não inventar valores para um poder novo |
| Retaliação | Não encontrada no catálogo ativo de Executor | Confirmar efeito/requisitos e encaixar no catálogo normal na etapa de Matias; não criar passivo gratuito |

### Banco: confirmação somente de leitura

Consulta de metadados, políticas e agregados em 19/12/2026, sem carregar nomes, retratos ou conteúdos narrativos dos personagens. **Nenhuma escrita, migration ou alteração de campanha.**

- `public.character_sheets`: `user_id uuid` PK, `campaign_id uuid` FK, `payload jsonb`, `revision bigint` e `updated_at timestamptz`; todas não nulas. Uma ficha por conta, não várias por campanha.
- RLS habilitada. INSERT/UPDATE/DELETE exigem proprietário e acesso à campanha; UPDATE possui `USING` e `WITH CHECK`. SELECT também permite acesso do mestre conforme a função de acesso à campanha existente.
- Existem **3 fichas**, todas com payload objeto e NEX; **2** indicam o ruleset atual e **0** possuem `sheetExperience.paranormal`. Revisões observadas de **3 a 99**. Não é possível concluir, só por esses agregados, se os máximos já incluem NEX.
- Não há trigger não interno em `character_sheets`. A revisão usada no CAS é a referência de concorrência; `updated_at` não substitui esse controle. O histórico no JSON não é um log antifraude ou uma coleção de snapshots no servidor.
- O carregamento consulta a ficha uma vez; não há assinatura realtime própria da ficha. Autosave serializado e CAS protegem contra sobrescrita concorrente, mas não constituem atualização remota em tempo real.

## Arquitetura aplicada

`sheet-paranormal.js` é uma extensão de regras puras da ficha existente, não uma segunda ficha ou um construtor independente. `sheet-vulcan.js` continua sendo a entrada para os recursos totais e validação. O controlador existente fornece o painel, as prévias e o salvamento.

```mermaid
flowchart TD
  F["Ficha existente"] --> P["Painel paranormal e prévia"]
  P --> R["Regras de progressão"]
  R --> C["Cálculo e validação da ficha"]
  C --> S["Autosave, journal e CAS existentes"]
```

O novo namespace contém schema, versão das regras da mesa, referência dos valores anteriores, maior NEX registrado, rituais conhecidos, Afinidade e poderes adquiridos. Cada aquisição registra oportunidade usada, sacrifício, nível e NEX da aquisição. Versões futuras incompatíveis geram erro legível, sem descartar seus dados.

- **Leitura de fichas anteriores:** ausência do namespace mantém o comportamento anterior, sem conceder recursos. A ativação pede escolher entre ganhos de NEX já incluídos ou ainda não somados; a prévia mostra ambos os máximos e atuais.
- **Criação nova:** namespace inicial vazio, sem poderes ou rituais gratuitos. Os ganhos naturais entram no cálculo do NEX escolhido, sem reaplicar parcelas em cada renderização.
- **Aumento de NEX:** é uma operação explícita, independente de nível, que soma apenas a diferença de dezenas aos máximos e registra histórico. Não recupera os valores atuais. Reduzir/corrigir NEX não ganhou uma regra implícita: o fluxo desta entrega é de aumento.
- **Transcender:** usa uma oportunidade disponível de 20/40/60/80%, com sacrifícios permanentes de 3/4/5/6 PD máximos. As oportunidades podem ficar guardadas. A mesma oportunidade não pode ser usada duas vezes. Aquisições não consomem treinamento de perfil nem descontam novamente os ganhos de nível/NEX.
- **PD atual no sacrifício:** não é descontado como um segundo custo. Se ultrapassar o novo máximo, é limitado ao novo teto; abaixo dele permanece igual. A prévia mostra explicitamente os atuais antes/depois. Não se dispara Trauma ou qualquer consequência de gasto voluntário.
- **Afinidade:** escolha opcional a partir de 50%, sem inferir o elemento da vocação. Nesta entrega, seu efeito automatizado é substituir o −2 de Ritual Favorito por −4 total quando o elemento coincide. Não foram inventadas alterações paranormais dos demais marcos.
- **PV/PD por origem:** atributos, parcelas registradas por nível, passivos/ajustes, NEX, sacrifícios e valores anteriores preservados. Níveis sem divisão registrada aparecem com “—”; a parcela desconhecida fica agrupada nos valores anteriores, sem fingir uma divisão histórica 3/3.
- **Compatibilidade:** inventário, PC, habilidades, ferimentos, atributos, nível e campos desconhecidos permanecem. O CAS e journal anteriores guardam a tentativa local se outra aba ou dispositivo vencer a revisão.

Os eventos de NEX, Transcender, Afinidade e aprendizado usam o histórico já existente. A progressão pode ser consultada, exportada e importada junto da própria ficha; não há um segundo documento ou armazenamento paralelo.

### Rituais e poderes disponíveis nesta primeira entrega

Apenas **Descarnar**, com os valores completos aprovados, entra como ritual aprendível. Aprender não conjura, não causa dano e não gasta PD. A tela mostra efeito completo, efeito antecipado, PA original, reduções e PA final.

**Ritual Favorito** é o único novo poder liberado. Exige ritual conhecido; não é concedido automaticamente nem pode ser duplicado sem uma regra de repetição aprovada. Afinidade correspondente substitui −2 por −4. **Domínio depende exclusivamente de Ocultismo d4/d6/d8/d10/d12 → 0/1/2/3/4.** Dados legados fora dessa tabela são preservados e pedem revisão do dado para calcular a PA; não se inventa um Domínio para d20.

O custo padrão por PA original está em função única, com exceção explícita por ritual. **Descarnar tem 23 PA e custo especial 4 PD**, embora a faixa padrão 21–25 custe 5 PD. Sua PA final no cenário de Liam é **23 − 3 − 2 = 18**, sem redução percentual e sem redução direta por NEX. Com Afinidade em Sangue, passa a **23 − 3 − 4 = 16**.

Braço de Sangue, Cicatrização, Resistência Elemental, benefícios por nível e Intercessão não foram preenchidos com valores inventados. Nenhuma ficha real recebeu poderes, marcas ou habilidades exclusivas.

## Plano incremental reaproveitando o sistema

| Entrega | Escopo concreto | Dependências / critérios |
| --- | --- | --- |
| **Esta: auditoria + Etapa 2 inicial** | Domínio, NEX, origem de PV/PD, oportunidades, sacrifícios, Favorito, Afinidade e consulta de Descarnar | Preservar legados; cálculo final 18; prévia/CAS; testes e mobile |
| **Etapa 3 — Conjuração** | Estado da conjuração e progresso por ação no mesmo payload; custo inicial único; DT 7; RA; decisão de Forçar após o resultado; efeito antecipado uma vez | Transação de ação: resultados → decisão de Forçar → confirmar ação. Só então decidir efeito antecipado/completo. Isso evita aplicar o antecipado antes de saber que Forçar concluiu na mesma rolagem. Interrupção/cancelamento e consequências sem efeitos definitivos continuam bloqueados |
| **Etapa 4 — Resolver compartilhado** | Modificadores tipados de Análise, Prontidão e Ímpeto no resolver comum; falha reconhecida; dados principais separados dos bônus | Análise e rerrolagens antes de resolver DT/RA/RB/Descontrole; bônus de total não aumentam PA salvo regra explícita. Homologar Pavor e crítico sem copiar lógica para outro motor |
| **Descontrole por cena** | Dados configuráveis de consequências; 1 marca máxima por rolagem; em 3 marcas, um evento e reset | Precisa da nova tabela d20: 1–17 negativos/perturbadores, 18–20 benefícios raros. Não recuperar Contenção nem reaproveitar efeitos antigos removidos |
| **Etapa 5 — Matias e playtest** | Habilidade exclusiva por ID de personagem, Conjuração Impetuosa 1/cena, Braço e encerramento voluntário; Retaliação pela evolução normal | Homologar PA 12 e efeito do Braço, dois testes numa ação Atacar com RB; custo de manutenção a partir do turno seguinte com origem “manutenção”, que não é dano para gatilhos. Fora de combate e efeito antecipado continuam pendentes |

Na Etapa 3, não haverá modos Seguro/Arriscado nem as antigas Liberação Incompleta, Sobrecarga de liberação ou Dados de Contenção. Crítico não pode somar RB novamente ao Forçar. A exceção com Pavor e duplo 1 permanece experimental até homologação.

A conjuração deverá registrar ID da ação/rolagem e efeitos já emitidos para que confirmar, reconectar ou repetir uma mensagem não cobre PD ou cause o mesmo dano novamente. O mesmo desenho vale para manutenção do Braço por turno. Esses identificadores e executores ainda não foram adicionados nesta entrega de progressão.

### Matriz dos cenários de aceitação

| Cenários da especificação | Situação nesta entrega |
| --- | --- |
| 1, com ajuste final de balanceamento | Validado: 23 PA original, Domínio 3, Favorito 2 → **18 PA final**, custo 4 PD |
| 2–6: ações, Forçar, Descontrole e consequências | Planejados para motor/integrações. Não executados nesta entrega |
| 7–10: Matias e manutenção | Reservados à Etapa 5; nenhuma atribuição em personagens reais |
| 11–12: NEX e Transcender sem cobrança duplicada | Implementados e testados; oportunidade guardada pode ser usada em nível posterior |
| 13: interlúdio luxuoso | Sem automação encontrada. Preservado o guia atual; valores de recuperação e consequências precisam de homologação antes de automatizar |
| 14: abrir/salvar legados com dados preservados | Testado por normalização, edição, CAS, progressão e suites anteriores |

## Guia curto de uso

1. Abra **Habilidades → Progressão paranormal** ou o mesmo comando no menu **⋮**.
2. Em uma ficha anterior, confirme se os ganhos de NEX já estão nos seus máximos. Revise e confirme; não é preciso preencher fórmulas.
3. Aprenda Descarnar. A consulta calcula Domínio e PA usando seu próprio dado de Ocultismo.
4. Se houver oportunidade, selecione Ritual Favorito e um ritual conhecido; confira o sacrifício antes de confirmar. Também pode deixar a oportunidade guardada.
5. Para aumentar NEX, informe o novo valor, revise e confirme. Consulte **De onde vêm meus PV e PD?** para ver as parcelas e o histórico para conferir as decisões anteriores.

A edição guiada de uma ficha pronta encaminha alterações de NEX para esse fluxo de prévia, evitando mudança silenciosa do número. A evolução de nível mantém sua distribuição anterior e avisa sobre oportunidades de Transcender guardadas.

## Validação

- **913 testes automatizados aprovados**: 887 anteriores + 26 desta entrega. Cálculo de PA/custo; Afinidade −4 total; ganho único de NEX; oportunidades guardadas; aquisição em nível posterior; sacrifício único; recursos atuais; dados legados; origens desconhecidas; edição guiada; preview/cancelar; CAS concorrente; offline/retry; troca de conta e importação/normalização.
- **Chrome real com dados e servidor CAS fictícios:** 390 px, ativação “já incluído”, aprendizado de Descarnar, aquisição de Favorito e PA 18; máximos 20 PV/25 PD → 20 PV/22 PD, atuais 12/10 preservados. Em 320 px, consulta sem overflow horizontal. Em 1200 px, NEX 30→50 mantendo nível 2, +4 máximos sem cura; Afinidade Sangue e PA 16; tabela de parcelas aberta e conferida.
- Somente metadados/agregados foram lidos no banco real. Nenhuma alteração de personagens ou campanhas. O teste da interface não utilizou autenticação ou banco de produção.
- Viewports de navegador não são aparelhos físicos. Android/PWA instalado, teclado virtual e iOS ainda precisam de homologação.
- Sem merge, publicação, deploy ou migração automática. As referências de assets da ficha sobem de 507 para 508 nas entradas existentes; isso não modifica transporte ou comportamento do Quadro, Cinematics, áudio, roteiro, LUME ou autenticação.

[Consulta de Descarnar no mobile](validation/op2-paranormal-01/descarnar-mobile.jpg) · [Painel no desktop](validation/op2-paranormal-01/progressao-desktop.jpg)
