# B3-H · Auditoria, correção de segurança e parecer de liberação

## Parecer

**Não liberar ainda em campanha real.** A correção complementar passou em testes SQL isolados, mas não foi possível concluir a homologação com Auth/PostgREST real e navegador. Não houve migration remota, publicação, ativação de campanha nem alteração de personagens reais. O PR #61 permanece intocado.

## Estado efetivamente observado

- PR #61: integrado. Merge `8a459d025bae7e162c625a51ed68986075e8f142`; branch complementar deriva dessa `main`.
- Único projeto Supabase conectado: `zumrguvsihtuahunxuyq`, saudável, utilizado pelo aplicativo. Tratado como **produção**, nunca como homologação. Nenhuma branch de desenvolvimento/homologação listada.
- Ledger remoto termina em `20261221150441_op2_ritual_catalog`; `20261221211328_op2_specialized_vocations_guard` ausente.
- Confirmação independente por metadata: RPC capability e save ausentes, zero triggers B3, zero fichas canônicas especializadas e zero campanhas habilitadas.
- `character_sheets`: proprietário postgres, RLS habilitada e não forçada. Acesso de leitura por dono/mestre da campanha; escrita pelo dono membro da campanha. UPDATE concedido somente em `payload,revision`. As políticas dependem de `cris_private.can_access_campaign`.
- `cris_private`: proprietário postgres; authenticated tem USAGE, sem CREATE. Não foi localizada outra função de escrita em character_sheets no ambiente conectado.
- Não é possível atestar ambientes externos não conectados. Ausência no ledger e nas funções foi verificada somente no projeto identificado acima.

## Ambientes e evidências de limites

| Ambiente | O que foi feito | Resultado |
| --- | --- | --- |
| Produção conectada | Somente leitura de migrations, policies, grants, metadata e contagens agregadas; advisors | B3 ausente, vocações desligadas; nenhum DDL/DML |
| Homologação hospedada | Descoberta de projetos/branches | Nenhum projeto/branch isolado disponível; não foi criado recurso faturável |
| Local com Auth/PostgREST | Supabase CLI 3.7.0, diretório novo `/tmp/cris-b3h-isolated`, sem link remoto, native runtime, somente banco/Auth/REST | Início falhou ao baixar arquivos oficiais; `EAI_AGAIN` para github.com e supabase-cli-artifacts.s3.us-east-1.amazonaws.com, inclusive após configuração padrão de proxy. Nenhum banco/Auth/REST iniciou |
| SQL local | PGlite/PostgreSQL, roles fictícias, auth.uid simulado e DDL real de foundation/hub | Testes automatizados; **não equivale a Auth/PostgREST real** |
| Navegador | Prévia descartável do componente real com bridge simulado, servidor local | `ERR_CONNECTION_REFUSED`; observação recusada pela política de URL do browser. Sem contorno, captura visual ou validação desktop/mobile/PWA |

O CLI resolveu PostgreSQL 17.12, Auth 2.199 e REST 16.8 para o ambiente nativo, mas não conseguiu instalar os artefatos. Não confundir versões resolvidas com serviços executados. Produção usa PostgreSQL 17.11.

**Duas contas autenticadas reais de homologação: não executado.** GM, jogador e usuário de outra campanha são roles/identidades fictícias na simulação SQL; não sessões de Auth. Não foram criadas contas na produção.

## Defeito demonstrado e correção

Com a migration B3 original, desativar o trigger e executar UPDATE direto autenticado na revisão atual permitia substituir a ficha especializada pelo payload antigo. O teste novo falhou antes da correção: **uma linha alterada quando deveriam ser zero**. As RPCs já recusavam o trigger desativado, mas essa verificação não abrangia UPDATE direto.

A migration aditiva `20261222030224_op2_specialized_vocations_rls_guard.sql`, criada pelo CLI, acrescenta:

1. Predicado privado imutável/invoker `op2_legacy_sheet_writable(jsonb)`, sem acesso a tabelas, EXECUTE somente para authenticated; anon/PUBLIC revogados.
2. Três políticas **restritivas**, INSERT/UPDATE/DELETE. Elas intersectam as permissões de dono/campanha existentes; não substituem nem ampliam essas permissões.
3. UPDATE verifica tanto o registro anterior quanto o novo payload. DELETE protege o registro anterior; INSERT bloqueia payload especializado forjado. Leituras permanecem inalteradas.
4. Instalação exige postgres, a dependência B3 e RLS já habilitada; não atualiza fichas, revisões, configurações ou liberações.

O cliente antigo recebe zero registros em UPDATE/DELETE de ficha protegida; a tentativa não deve ser interpretada como salvamento. UPSERT também é recusado. Com trigger desligado, RLS mantém a barreira de escrita direta, enquanto capability sinaliza indisponibilidade e RPCs recusam novas operações. Com trigger ligado, ambas as barreiras se aplicam.

O proprietário postgres das RPCs continua autorizando e construindo concessões, bypassando RLS conforme o contrato B3. authenticated não pode trocar proprietário, desligar trigger/RLS ou editar as definições de funções. Desativar **ambas** as proteções por um administrador está fora dessa garantia; isso não é um procedimento de recuperação autorizado.

Nenhuma tabela, coluna, regra de combate, interface ou definição Espadachim foi alterada. Não se editou a migration original já integrada.

## Testes e segurança

A fixture anterior possuía grant UPDATE amplo e uma política simplificada. Foi substituída pelos **trechos reais dos arquivos** `backend/foundation.sql` (campanhas, membros, função de acesso e policies) e `backend/hub-integration.sql` (character_sheets, grants por coluna e policies). Isso exercita recursão de policies, leitura do GM e diferenças de permissões que o mock anterior não representava. `auth.uid()` continua simulado; o relatório não o chama de login real.

Cenários SQL cobertos: solicitação/payload pendente, aprovação versus jogador sem permissão, nível 1 e nível 7, evolução 4→5, idempotência, substituição, origem independente, recursos gastos, escolhas/histórico, reconciliação legada, versões incompatíveis, GM read sem escrita direta, isolamento de campanha, anon, payload/GUC forjado, CAS, instalação sem mutação, ausência de trigger, trigger desligado, DELETE, UPSERT e escrita tradicional. RLS e grants são inspecionados após a instalação local.

O teste de falha foi reproduzido antes do patch e passou depois. A suite completa aplica B3 seguida de B3-H antes das operações, verificando que os fluxos aprovados por RPC continuam funcionando sob as políticas restritivas.

**Resultados locais:** 961/961 testes principais; 36/36 testes SQL/catálogo (24 de vocações, incluindo 7 regressões B3-H, e 12 de catálogo). A consulta de preflight somente leitura também é executada nos testes, detectando policies ausentes e trigger desativado. O estado da CI consta na descrição do PR. Comandos reproduzíveis:

```sh
npm --prefix tools/op2-grimorio ci --ignore-scripts
npm --prefix tools/op2-grimorio test
npm --prefix campaign-director ci
npm --prefix campaign-director test
```

Advisors do **projeto conectado/produção, somente leitura**: aviso anterior de proteção contra senhas vazadas desativada; informações de RLS sem policy em tabelas privadas/fechadas, incluindo catálogo privado. Nenhuma correção fora de B3 foi aplicada. Referências: https://supabase.com/docs/guides/auth/password-security#password-strength-and-leaked-password-protection e https://supabase.com/docs/guides/database/database-linter?lint=0008_rls_enabled_no_policy . Esses resultados não são advisors pós-instalação em homologação: esse ambiente não iniciou.

## Instalação controlada — plano, não executado em produção

1. Provisionar homologação isolada, sem dados de campanhas reais, com Postgres 17, Auth e PostgREST acessíveis. Registrar versões e schemas expostos; não usar service role no navegador.
2. Instalar os pré-requisitos reais versionados, na ordem: foundation (`20261020114201`), contas (`20261020121716`), hub/fichas (`20261020123448`) e correção owner/workspace (`20261020123600`). Se reproduzir todo o aplicativo, aplicar as demais migrations utilizadas nessa instalação em ordem, inclusive catálogo privado `20261221150441`; não copiar dados privados. Os scripts legados correspondentes estão em backend/ e schema/; não aplicar só as duas migrations recentes sobre banco vazio.
3. Criar contas fictícias via Auth em homologação (GM e jogador, mais outra campanha/usuário para isolamento), campanha e fichas de teste. Capturar snapshots de payload/revisão/settings antes da instalação B3. Usar credenciais e tokens reais distintos emitidos pelo Auth, não JWT inventado nem role postgres.
4. Instalar `20261221211328` e **depois** `20261222030224`, ambas como postgres, pelo ledger de migrations. Conferir snapshots byte a byte/JSON, sem liberação automática.
5. Executar `tools/op2-vocations/verify-b3h.sql` e advisors locais/hospedados. Inspecionar owner, search_path, grants públicos/privados, RLS/policies e trigger. Todos os checks estruturais devem passar, mas isso sozinho não homologa Auth/PostgREST.
6. Publicar/servir cliente compatível **somente em homologação**. Executar as duas sessões reais: jogador solicita, GM revisa/prevê/confirma; tentar aprovar como jogador e acessar outra campanha. Verificar marcos, recursos gastos, legado e duplicações.
7. Via HTTP/PostgREST, reproduzir clientes antigos com revisão atual/vencida, forjas, RPC anon, alteração de marcos/associação, DELETE/UPSERT e ficha tradicional. Desativar o trigger **apenas em homologação**, repetir tentativas diretas e confirmar bloqueio por RLS/RPC; reativar e repetir checks. Não desligar RLS.
8. Validar desktop, mobile vertical, retorno ao Quadro, reabertura, autosave, múltiplas abas e PWA disponível. Registrar capturas e resultados; bridge fictício não comprova autorização real.
9. Após aceite humano dessa homologação, agendar a implantação de produção: snapshot/backup, duas migrations e preflight, cliente compatível e renovação das abas antigas, verificação de leitura/gravação com ficha fictícia autorizada e só então opt-in explícito de uma campanha pelo mestre. Este documento não autoriza a execução dessa etapa.

O código já integrado na main permanece em modo indisponível enquanto o backend não existe. Instalar backend primeiro, com campanhas desligadas, mantém clientes tradicionais funcionais. Sem evidência de Auth/REST/browser, a decisão é **NO-GO**, não ativação parcial.

## Recuperação sem perda de segurança

- Antes de converter qualquer ficha, criar backup verificável do banco e manter cliente compatível disponível. Conferir recuperação do backup em ambiente separado.
- Se houver problema, suspender **novas associações** com `op2_vocation_enable(campaign,false)` pelo GM autorizado. Isso não remove associações/histórico nem impede o salvamento protegido de fichas já convertidas.
- Manter as duas migrations, RLS, trigger e RPCs instalados. Não remover proteção, transformar ficha canônica em legado ou apagar metadados para acomodar um cliente antigo.
- Se for necessário voltar o frontend, usar um build que ainda compreenda protocolo 2 ou um modo somente leitura/exportação. Um build anterior à B3 não é rollback de escrita válido para fichas convertidas.
- Se o trigger estiver desligado, RLS bloqueia escrita direta; interromper operações, investigar e reativar o mesmo trigger por administrador autorizado. Depois executar preflight, testes autenticados e reconciliação dos rascunhos. Não usar UPDATE direto como recuperação.
- Preferir correção aditiva e roll-forward. Restauração de snapshot, se indispensável, deve ocorrer com gravações pausadas e comparação das revisões/eventos posteriores, sob autorização; não sobrescrever personagens reais automaticamente.
- A exclusão de fichas canônicas e a retirada de ganhos permanentes sem baseline continuam bloqueadas conforme B3. Não contornar esses limites nesta homologação.

## Pendências para GO

Auth/PostgREST real com duas contas e isolamento; advisors pós-instalação no ambiente de homologação; verificação HTTP dos clientes antigos e policies; inspeção visual real desktop/mobile e PWA; ensaio de recuperação e aprovação humana. B4/B5, rituais, poderes e automação de combate permanecem fora do escopo.
