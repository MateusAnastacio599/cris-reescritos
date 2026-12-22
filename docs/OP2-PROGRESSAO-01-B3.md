# OP2-PROGRESSÃO-01 · B3

## Base auditada e limites

PR #60 confirmado **integrado** em `main`, merge `911bfede506d287f6a9a3a92c0108f6c3c78cb34`. A branch B3 deriva desse commit. Mantém `character_sheets` (uma ficha por conta, `campaign_id`, JSONB, revisão), contratos B1/B2, histórico, autosave e journal local. Não cria ficha, construtor, tabela ou coluna adicional. Nenhum personagem real foi alterado e nenhuma migration foi aplicada ao Supabase remoto.

A leitura do schema real confirmou: edição de ficha pelo proprietário; leitura pelo mestre da campanha; administração de campanha por proprietário/GM; ausência de RPC anterior que grave fichas e zero contratos canônicos de vocação persistidos. O CAS existente evita revisão vencida, mas não impede cliente antigo com revisão atual de apagar dados desconhecidos. B3 acrescenta proteção no servidor antes de permitir associações.

Sem execução de combate, gastos automáticos, novas regras de NEX, rituais, B4 ou B5. As regras de Espadachim são adaptação da mesa, em playtest, não regras oficiais.

## Fonte única e versionamento

`quadro/sheet-vocations.js` define Espadachim **v1.1**, custos, requisitos e efeitos como dados. Seus marcos são exclusivamente nível 1 (Dança, Ofensiva e Defensiva) e nível 5 (Técnica); não consomem Treinamento. Não existe Ritmo Perfeito. A katana é proficiência derivada da associação ativa. Nível do personagem continua 1–10; o último marco da vocação é 5.

A associação canônica fica em `sheetExperience.contracts.vocation` (`schema:2`):

- `active`: ID estável, definição e versão, data real, nível na associação, aprovador, solicitação, marcos concedidos, escolhas e estado extensíveis.
- `history`: associações anteriores completas, escolhas, resoluções de origem, IDs desativados e datas.
- `sheetExperience.vocationId` é removido somente na conversão confirmada. Antes dela, continua sendo o campo tradicional existente.
- `sheetExperience.version:2` impede o normalizador antigo de interpretar a nova associação como ficha tradicional. O domínio de vocação fica fixado em `reescritos-vocations:1`; os demais domínios mantêm suas versões.

As habilidades usam aquisições B1/B2 (`nature:vocation`, `origin:automatic-milestone`) com `source.associationId` e `source.milestoneId`. IDs/chaves determinísticos e marcadores persistidos tornam concessões idempotentes. O servidor registra a data e nível **atuais**, inclusive associação inicial no nível 7. Não reconstitui datas anteriores. Campos desconhecidos permanecem no JSONB; versões não compreendidas bloqueiam edição sem converter os dados.

A arquitetura admite definições com recursos, escolhas e estados diferentes. Não exige posturas para outras vocações. Novas definições/versões precisam de catálogo revisado no servidor, cliente compatível e aprovação explícita da campanha; não são criadas pelo payload do jogador.

## Substituição e preservação

Na ficha, menu → **Vocação**. O jogador solicita uma definição aprovada; essa solicitação não concede benefícios nem representa aprovação. O mestre acessa o mesmo menu, libera novas associações para a campanha e revisa as solicitações.

A revisão apresenta benefícios anteriores e a prévia de PV/PD atuais/máximos e marcos elegíveis. A confirmação é uma operação separada, por revisão. Há uma única associação especializada ativa.

- Concessões comprovadas da associação anterior são desativadas, nunca apagadas.
- Treinamentos, recompensas e outras aquisições independentes permanecem ativos mesmo quando compartilham natureza ou catálogo com a vocação antiga.
- Origem legada/ambígua exige decisão e justificativa do mestre; não recebe origem histórica inventada.
- Escolhas, melhorias, textos e registros desativados ficam preservados e deixam de alimentar passivos/controles ativos.
- O servidor compara passivos de recursos antes/depois no mesmo nível e aplica somente a diferença aos máximos/atuais, com piso zero. Isso não recupera recursos gastos. Benefícios mantidos por aquisição independente não são removidos duas vezes.

**Limite seguro:** retirada de Dedicação ou Quebrar limites com alterações permanentes de perícias/atributos é bloqueada. Não há baseline confiável para desfazer esses ganhos automaticamente; precisam de reconciliação prévia específica. A confirmação não permite manter um benefício comprovadamente exclusivo apenas para acumular duas vocações.

A associação é solicitada após concluir a criação existente, inclusive no nível 1. Não acrescenta uma segunda seleção de vocação ao construtor. Edição guiada continua disponível e mostra a associação aprovada sem seletor tradicional conflitante.

## Segurança no servidor

Migration aditiva `20261221211328_op2_specialized_vocations_guard.sql`, gerada por `node tools/op2-vocations/generate.mjs` a partir do template e da definição compartilhada. O teste verifica igualdade byte a byte. Deve ser instalada como `postgres`, após revisão; esta entrega não a executa remotamente.

| Entrada | Autorização e função |
| --- | --- |
| `op2_vocation_capability` | Membro/proprietário; informa protocolo 2, existência do trigger e liberação da campanha |
| `op2_vocation_enable` | Proprietário/GM; libera novas associações e fixa a lista de definições/versões aprovadas |
| `op2_vocation_transition` | Prévia do próprio personagem ou pelo GM; confirmação exclusivamente pelo proprietário/GM da campanha |
| `op2_save_specialized_sheet` | Proprietário da ficha e membro da campanha; exige protocolo 2, revisão atual e projeção protegida intacta |

Funções públicas são invoker; implementações privadas definer verificam `auth.uid()` e vínculos reais, com `search_path` vazio, sem autoridade derivada de metadados do jogador. Anon/PUBLIC não executam entradas privadas. Não há service key no navegador. Não altera ACL global do schema privado, políticas do grimório ou RLS existente.

O trigger invoker bloqueia INSERT forjado e toda atualização/exclusão direta autenticada de ficha canônica, inclusive mudança de campanha/remoção do envelope. Apenas as funções autorizadas, executando como proprietário do banco, constroem a projeção especializada. Flags de sessão/GUC não autorizam a gravação. O backend valida protocolo, revisão, versão conhecida e associação mesmo quando o cliente ignora a interface. Remover/desabilitar o trigger invalida as operações de associação e salvamento especializado.

O salvamento normal compara associação, domínio, alias legado, habilidades gerenciadas e eventos de vocação; não aceita alteração desses dados pelo dono da ficha. Pode acrescentar somente os marcos de catálogo elegíveis na evolução. Revisão é verificada sob lock da linha, também contra valores nulos. Um cliente antigo com revisão atual continua bloqueado no caminho direto. Um cliente antigo com revisão vencida também não grava. O cliente novo nunca faz fallback do RPC para UPDATE direto.

**Ativação:** a interface permanece inativa sem handshake de proteção. Campanhas existentes ficam desligadas por padrão. Instalar a migration não converte fichas nem libera associações. Depois de homologar em Supabase de teste, instalar sob autorização e usar a liberação explícita do mestre. Suspender novas associações preserva as fichas já aprovadas e seu salvamento protegido. Não remover o trigger para fazer rollback de frontend; manter o protocolo de salvamento das fichas já convertidas.

**Exclusão:** fichas canônicas não podem ser apagadas pelo fluxo antigo; o botão é ocultado e o servidor bloqueia DELETE direto. Exportação/recuperação continuam disponíveis. Arquivamento autorizado com preservação de histórico exige entrega posterior.

## Concorrência e recuperação

O autosave existente continua serializado. A resposta autoritativa incorpora o marco nível 5 à ficha e ao rascunho pendente; o rebase preserva notas/edições mais recentes. Conflitos pausam a fila e preservam o journal; o usuário recarrega/reconcilia explicitamente. Aprovação pelo mestre incrementa a revisão, invalidando o rascunho anterior de outro dispositivo. O bridge captura usuário/campanha antes e depois das chamadas.

## Arquivos e pontos de extensão

- `quadro/sheet-vocations.js`, `sheet-vocation-ui.js`: catálogo, contratos/projeções e apresentação com componentes existentes.
- `sheet-contracts.js`, `sheet-vulcan.js`, `sheet-build.js`: compatibilidade, fonte canônica, passivos ativos e preservação de escolhas retiradas.
- `sheet-store.js`, `sheet-autosave.js`, `sheet-vulcan-ui.js`, `integration-bridge.js`: persistência guardada, rebase, solicitação/prévia/confirmação.
- Cópias em `campaign-director/integration-main` e `campaign-director/dist/cris`: mesmos módulos, com a diferença de caminho já existente no bridge.
- `tools/op2-vocations/`, migration, testes cliente/SQL e workflows: geração e regressões sem deploy.

B4/B5 ficam fora deste PR. Futuras mudanças de vocação usam a mesma associação, aquisições e histórico. Estado de combate, gasto de PD, posturas/rodadas, novas regras paranormais e integração do grimório precisam de entregas próprias.

## Homologação

Testes usam exclusivamente personagens fictícios. PostgreSQL é executado em PGlite isolado, com roles, `auth.uid()`, trigger, funções e RLS de fixture; não equivale à homologação de PostgREST/Supabase hospedado. UI usa JSDOM com o componente real e bridge simulado.

Comandos:

```sh
npm --prefix campaign-director run check
node --test --test-concurrency=2 campaign-director/tests/*.test.js
npm --prefix tools/op2-grimorio test
node campaign-director/scripts/check-integration.mjs
node campaign-director/scripts/build-pages-artifact.mjs
node campaign-director/scripts/verify-pages-artifact.mjs
node campaign-director/scripts/audit-pages-links.mjs
```

Resultados: **961 testes principais**, incluindo 13 regressões B3; **29 testes SQL/catálogo**, incluindo 17 de B3. Sintaxe/imports, integração, igualdade das cópias e pacote estático verificados. As URLs dos módulos da ficha foram atualizadas para `v=510` nas entradas existentes, para evitar misturar módulos novos com dependências antigas em cache; as alterações em entradas do Quadro/hub são exclusivamente essas referências. A primeira execução concorrente da suíte apresentou uma falha temporal no teste LIVE `manual recovery...` (estado encerrando/encerrado), sem alteração no módulo; a reexecução com concorrência limitada está registrada separadamente.

**Pendente:** homologação visual em navegador real desktop/mobile e Android/PWA. A tentativa anterior de prévia local foi bloqueada pela política de acesso do navegador; não foi contornada e esta entrega não declara homologação visual concluída. Também pendem teste de duas sessões reais de PostgREST e inspeção dos grants após instalar em Supabase isolado, antes de liberar em campanha real.

Roteiro manual: criar e concluir nível 1 → solicitar → GM prévia/confirmar → reabrir em outro dispositivo → evoluir 4→5 → confirmar marco único; repetir no nível 7; testar revisão vencida e cliente antigo com revisão atual; verificar notas, escolhas, recursos gastos e histórico; tentar confirmação como jogador/fora da campanha; conferir leitura mobile e retorno ao quadro. Não usar fichas reais para homologar.
